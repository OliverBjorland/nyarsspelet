// Jeopardy i mobilen: välj lag och tryck på den röda knappen.
import { $, esc, setHTML } from './utils.js?v=20270101225004';

let screen, send, session, pressOnWay, team, setTeam; // från play.js
let m = null; // senaste läget från tv:n
let pressed = null;
const key = () => `${m.clue} ${m.tried.length}`;

export function initJeopardy(o) { ({ screen, send, session, pressOnWay, team, setTeam } = o); }

export function drawJeopardy(msg) {
  if (msg) m = msg;
  const mine = m.teams[team()];
  $('me').innerHTML = mine ? `<b>${esc(mine.n)}</b><br><span class="pts">${mine.s < 0 ? '−' : ''}${Math.abs(mine.s)} p</span>` : '';
  if (!mine) {
    setHTML($('teamList'), m.teams.map((t, i) => `<button type="button" data-team="${i}">${esc(t.n)}</button>`).join(''));
    screen('pick');
    return;
  }
  const st = m.st !== 'open' ? m.st : m.buzz === team() ? 'answer' : m.tried.includes(team()) ? 'used' : m.buzz !== null ? 'locked' : 'open';
  if (st !== 'open') pressed = null;
  const sent = pressOnWay(pressed, key(), pressJeopardy);
  const btn = $('buzz'), was = btn.dataset.st;
  btn.dataset.st = st;
  btn.disabled = st !== 'open' || sent;
  btn.classList.toggle('first', st === 'answer');
  $('buzzLbl').textContent = { open: 'TRYCK', answer: 'ER TUR' }[st] || 'VÄNTA';
  $('song').textContent = m.clue;
  setHTML($('buzzText'), sent ? 'Skickat!' : {
    open: 'Tryck när ni kan svaret!',
    answer: 'Svara högt nu!',
    locked: `<b>${esc(m.teams[m.buzz]?.n ?? '')}</b> svarar.`,
    used: 'Ni har redan svarat på den här.',
    done: 'Vänta på nästa ruta.',
    wait: 'Vänta på nästa ruta.',
  }[st]);
  // Bara mellan rutorna, så att ingen byter lag av misstag mitt i en fråga
  $('change').classList.toggle('hide', m.st !== 'wait');
  screen('game');
  if (st === 'answer' && was !== 'answer') navigator.vibrate?.([80, 40, 80]);
}

export function pressJeopardy() {
  if (!send({ t: 'jeopardy-buzz', clue: m.clue })) return null;
  pressed = { key: key(), at: Date.now(), session: session() };
  return () => { if (document.body.dataset.mode === 'jeopardy') drawJeopardy(); };
}

$('teamList').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) { setTeam(+b.dataset.team); drawJeopardy(); }
});
$('change').onclick = () => { setTeam(null); drawJeopardy(); };
