// Jeopardy: lagen väljer rutor på spelplanen, svarar och får plus- eller minuspoäng.
import { state, MAX_TEAMS, MIN_TEAMS, freshJeopardy } from './state.js?v=20261228025203';
import { $, esc, pop, leaderScore } from './utils.js?v=20261228025203';
import { render, show, hide } from './ui.js?v=20261228025203';
import { CLUES } from './clues.js?v=20261228025203';

const TOTAL = CLUES.reduce((n, c) => n + c.rows.length, 0);
const points = r => (r + 1) * 100;
const num = n => String(n).replace('-', '−');

export function renderJeopardy() {
  const J = state.J, o = J.open, left = TOTAL - J.used.length;
  $('jBoard').classList.toggle('hide', !!o);
  $('jClue').classList.toggle('hide', !o);
  if (o) renderClue(o); else renderBoard();
  const lead = leaderScore(J.teams.map(t => t.s));
  $('jTeams').innerHTML = J.teams.map((t, i) => {
    const off = !o || o.won !== null || o.tried.includes(i) ? ' disabled' : '';
    const note = o?.won === i ? 'Rätt svar' : o?.tried.includes(i) ? 'Fel svar' : !o && J.turn === i && left ? 'Väljer nästa ruta' : '';
    return `<article class="jteam${t.s === lead ? ' lead' : ''}">
      <h2>${esc(t.n)}</h2><div class="jscore" id="j${i}">${num(t.s)}</div><div class="jnote">${note}</div>
      ${o ? `<div class="jbtns"><button data-wrong="${i}"${off} aria-label="Fel svar från ${esc(t.n)}">Fel</button><button class="gold" data-right="${i}"${off} aria-label="Rätt svar från ${esc(t.n)}">Rätt</button></div>` : ''}</article>`;
  }).join('');
  $('roundLbl').textContent = o ? CLUES[o.c].name : 'Rutor kvar';
  $('catName').textContent = o ? `${points(o.r)} poäng` : `${left} av ${TOTAL}`;
  $('hist').innerHTML = '';
  $('undo').disabled = !J.log.length;
  $('end').textContent = 'Visa resultat';
}

function renderBoard() {
  // Rad för rad, så att tabb-ordningen följer spelplanen
  $('jBoard').innerHTML = CLUES.map(c => `<h2>${esc(c.name)}</h2>`).join('') +
    CLUES[0].rows.map((_, r) => CLUES.map((c, i) => {
      const used = state.J.used.includes(`${i}-${r}`);
      return `<button data-c="${i}" data-r="${r}"${used ? ' disabled' : ''} aria-label="${esc(c.name)} ${points(r)}${used ? ', spelad' : ''}">${used ? '' : points(r)}</button>`;
    }).join('')).join('');
}

function renderClue(o) {
  const [clue, answer] = CLUES[o.c].rows[o.r];
  $('jText').textContent = clue;
  $('jAnswer').textContent = o.shown ? answer : '';
  $('jShow').classList.toggle('hide', o.shown);
  $('jBack').classList.toggle('gold', o.shown);
}

// Sparar läget före varje steg så att Ångra kan gå tillbaka
function remember() {
  const { log, ...now } = state.J;
  log.push(JSON.stringify(now));
}

export function undoJeopardy() {
  const { log, teams } = state.J;
  if (!log.length) return;
  const before = JSON.parse(log.pop());
  // Lagnamn är ingen del av spelets gång och ångras inte
  before.teams.forEach((t, i) => { t.n = teams[i].n; });
  state.J = { ...before, log };
}

export function openClue(c, r) {
  if (state.J.open || state.J.used.includes(`${c}-${r}`)) return;
  remember();
  state.J.open = { c, r, shown: false, tried: [], won: null };
  render();
  $('jShow').focus();
}

export function showAnswer() {
  const o = state.J.open;
  if (!o || o.shown) return;
  remember();
  o.shown = true;
  render();
  $('jBack').focus();
}

// Rätt svar ger poängen och visar svaret. Fel svar drar av poängen, och de andra lagen får försöka.
export function answerJeopardy(i, right) {
  const J = state.J, o = J.open, t = J.teams[i];
  if (!o || !t || o.won !== null || o.tried.includes(i)) return;
  remember();
  t.s += right ? points(o.r) : -points(o.r);
  if (right) { o.won = i; o.shown = true; J.turn = i; } else o.tried.push(i);
  render();
  pop('j' + i);
  (o.shown ? $('jBack') : $('jShow')).focus();
}

// En ruta som öppnats av misstag går att spela igen
export function closeClue() {
  const J = state.J, o = J.open;
  if (!o) return;
  if (!o.shown && !o.tried.length) { undoJeopardy(); render(); return; }
  remember();
  J.used.push(`${o.c}-${o.r}`);
  J.open = null;
  render();
  if (J.used.length === TOTAL) finalJeopardy();
}

export function finalJeopardy() {
  const st = [...state.J.teams].sort((a, b) => b.s - a.s);
  const top = st.filter(t => t.s === st[0].s).map(t => esc(t.n));
  const title = top.length === 1 ? `<span class="win">${top[0]}</span> vinner Jeopardy!`
    : `Oavgjort mellan <span class="win">${top.slice(0, -1).join(', ')} och ${top.at(-1)}</span>`;
  show(`<div class="date">GOTT NYTT 2027</div><h2>${title}</h2>
  <div class="stand">${st.map(t => `<div><span>${st.findIndex(x => x.s === t.s) + 1}. ${esc(t.n)}</span><span>${num(t.s)} poäng</span></div>`).join('')}</div>
  <div class="row"><button data-act="close">Tillbaka till spelplanen</button><button data-act="reset">Nollställ och spela igen</button></div>`);
}

/* ---------- Lag och inställningar ---------- */
export function setupJeopardy() {
  const { teams } = state.J;
  show(`<h2>Lag i Jeopardy</h2>
  <form class="form" id="f">${teams.map((t, i) => `<label for="n${i}">Lag ${i + 1}</label><input id="n${i}" value="${esc(t.n)}" maxlength="24">`).join('')}
  <div class="row">${teams.length < MAX_TEAMS ? '<button type="button" data-act="addTeam">+ Lägg till lag</button>' : ''}${teams.length > MIN_TEAMS ? '<button type="button" data-act="rmTeam">− Ta bort sista laget</button>' : ''}</div>
  <div class="row"><button type="submit" class="gold">Spara</button><button type="button" data-act="close">Avbryt</button></div>
  <div class="row"><button type="button" data-act="reset">Nollställ Jeopardy</button></div></form>`);
  $('f').addEventListener('submit', e => { e.preventDefault(); readNames(); hide(); render(); });
}

function readNames() {
  state.J.teams.forEach((t, i) => { const el = $('n' + i); if (el) t.n = el.value.trim() || `Lag ${i + 1}`; });
}

// Antalet lag ändras: då går det inte längre att ångra till läget innan
export function addJeopardyTeam() {
  const J = state.J;
  if (J.teams.length >= MAX_TEAMS) return;
  readNames();
  J.teams.push({ n: `Lag ${J.teams.length + 1}`, s: 0 });
  J.log = [];
  render(); setupJeopardy();
}

export function removeJeopardyTeam() {
  const J = state.J;
  if (J.teams.length <= MIN_TEAMS) return;
  readNames();
  J.teams.pop();
  if (J.turn === J.teams.length) J.turn = null;
  J.log = [];
  render(); setupJeopardy();
}

// Lagen behåller sina namn
export function resetJeopardy() {
  state.J = freshJeopardy(state.J.teams.map(t => t.n));
  hide(); render();
}
