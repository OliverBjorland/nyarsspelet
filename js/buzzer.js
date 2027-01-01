// Lagens mobil i Jeopardy: välj lag och tryck på den röda knappen. Ansluter till spelledarens skärm.
import { $, esc } from './utils.js?v=20270101213000';

const host = new URLSearchParams(location.search).get('h');
const KEY = 'nyarsspelet-buzzer';

// Samma id och lag efter omladdning
let me = null;
try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* börja om */ }
if (!me?.id || me.host !== host) me = { id: 'b' + Math.random().toString(36).slice(2, 12), host, team: null };
const saveMe = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* ok */ } };

let peer = null, conn = null, retry = null, last = null;

function screen(id) { ['pick', 'info', 'game'].forEach(s => $(s).classList.toggle('hide', s !== id)); }
function info(title, text) {
  $('infoTitle').textContent = title;
  $('infoText').textContent = text;
  screen('info');
}

/* ---------- Anslutning ---------- */
function later() { clearTimeout(retry); retry = setTimeout(connect, 2500); }

function connect() {
  clearTimeout(retry);
  if (!window.Peer) { info('Ingen anslutning', 'Kontrollera att mobilen har internet och ladda om sidan.'); return; }
  if (peer && !peer.destroyed) {
    if (peer.open) dial(); else later();
    return;
  }
  peer = new window.Peer();
  peer.on('open', dial);
  peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
  peer.on('error', err => {
    if (err.type === 'peer-unavailable') info('Hittar inte spelet', 'Spelledarens skärm verkar inte vara öppen. Försöker igen…');
    else if (!conn?.open) info('Ansluter…', 'Tappade kontakten. Försöker igen…');
    later();
  });
}

function dial() {
  if (conn?.open) return;
  const c = conn = peer.connect(host, { reliable: true });
  const timeout = setTimeout(() => { if (!c.open) later(); }, 8000);
  c.on('open', () => { clearTimeout(timeout); join(); });
  c.on('data', m => { if (m?.t === 'jeopardy') { last = m; draw(); } });
  c.on('close', () => {
    if (conn !== c) return;
    info('Tappade kontakten', 'Försöker ansluta igen…');
    later();
  });
}
const join = () => conn?.open && conn.send({ t: 'jeopardy-join', id: me.id, team: me.team });

/* ---------- Skärmen ---------- */
function draw() {
  const m = last;
  if (!m) return;
  const team = m.teams[me.team];
  $('me').innerHTML = team ? `<b>${esc(team.n)}</b><br><span class="pts">${team.s < 0 ? '−' : ''}${Math.abs(team.s)} p</span>` : '';
  if (!team) {
    $('teamList').innerHTML = m.teams.map((t, i) => `<button type="button" data-team="${i}">${esc(t.n)}</button>`).join('');
    screen('pick');
    return;
  }
  const mine = m.buzz === me.team;
  const st = m.st !== 'open' ? m.st : mine ? 'answer' : m.tried.includes(me.team) ? 'used' : m.buzz !== null ? 'locked' : 'open';
  const btn = $('buzz'), was = btn.dataset.st;
  btn.dataset.st = st;
  btn.disabled = st !== 'open';
  btn.classList.toggle('first', st === 'answer');
  $('buzzLbl').textContent = st === 'answer' ? 'ER TUR' : 'TRYCK';
  $('round').textContent = m.clue;
  $('buzzText').innerHTML = {
    open: 'Tryck först när ni kan svaret!',
    answer: 'Ni var först! Svara högt nu.',
    locked: `<b>${esc(m.teams[m.buzz]?.n ?? '')}</b> svarar.`,
    used: 'Ni har redan svarat på den här.',
    done: 'Rutan är klar.',
    wait: 'Vänta på nästa ruta.',
  }[st];
  screen('game');
  if (st === 'answer' && was !== 'answer') navigator.vibrate?.([80, 40, 80]);
}

$('teamList').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  me.team = +b.dataset.team;
  saveMe(); keepAwake(); join(); draw();
});
$('change').onclick = () => { me.team = null; saveMe(); join(); draw(); };

// pointerdown är snabbare än click på mobilen
$('buzz').addEventListener('pointerdown', e => {
  e.preventDefault();
  if ($('buzz').disabled || !conn?.open) return;
  conn.send({ t: 'jeopardy-buzz' });
  $('buzz').disabled = true;
  $('buzzText').textContent = 'Skickat!';
  navigator.vibrate?.(40);
});

// Håll skärmen tänd, och anslut igen när mobilen väcks
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch (e) { /* stöds inte */ } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  keepAwake();
  if (host && !conn?.open) connect();
});

if (!host) info('Skanna QR-koden', 'Öppna den här sidan genom att skanna QR-koden på spelledarens skärm.');
else connect();
