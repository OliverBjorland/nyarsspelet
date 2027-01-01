// Ritar om skärmen och sköter dialogrutan och slutskärmen.
import { state, save, MAX_PLAYERS } from './state.js?v=20270101225004';
import { $ } from './utils.js?v=20270101225004';
import { renderLek, finalLek } from './lek.js?v=20270101225004';
import { renderWheel } from './wheel.js?v=20270101225004';
import { renderDeck } from './deck.js?v=20270101225004';
import { renderJeopardy, jeopardyView, finalJeopardy } from './jeopardy.js?v=20270101225004';
import { renderMind, mindViews, finalMind } from './mind.js?v=20270101225004';
import { renderSolo, soloViews, finalSolo } from './solo.js?v=20270101225004';
import { renderQuiz, quizViews, finalQuiz } from './quiz.js?v=20270101225004';
import { online, sync } from './host.js?v=20270101225004';

const TITLES = {
  menu: 'Spelhubben', lek: 'Poängtavla', quiz: 'Musikquiz', wheel: 'Randomizer', deck: 'Hur många i rummet', jeopardy: 'Jeopardy',
  mind: 'Snillen spekulerar', solo: 'Udda fågel',
};

export function render() {
  const m = state.mode;
  $('menu').classList.toggle('hide', m !== 'menu');
  $('teams').classList.toggle('hide', m !== 'lek');
  $('wheel').classList.toggle('hide', m !== 'wheel');
  $('deck').classList.toggle('hide', m !== 'deck');
  $('jeopardy').classList.toggle('hide', m !== 'jeopardy');
  // Bara knapparna man spelar med. Resten ligger under kugghjulet (settings.js).
  const playing = m === 'quiz' && state.Q.phase === 'game';
  $('undo').classList.toggle('hide', !(m === 'lek' || m === 'jeopardy' || playing));
  ['prevCard', 'nextCard'].forEach(id => $(id).classList.toggle('hide', m !== 'deck'));
  if (m !== 'mind') ['mind', 'mindSwap', 'mindGo'].forEach(id => $(id).classList.add('hide'));
  if (m !== 'solo') ['solo', 'soloTeams', 'soloSwap', 'soloGo'].forEach(id => $(id).classList.add('hide'));
  if (m !== 'mind' && m !== 'solo') $('packs').classList.add('hide');
  $('gear').disabled = false;
  if (m !== 'quiz') ['lobby', 'stage', 'chart', 'next'].forEach(id => $(id).classList.add('hide'));
  $('bar').classList.toggle('hide', m === 'menu');
  $('home').disabled = m === 'menu';
  $('roundBox').classList.toggle('hide', m === 'menu');
  $('title').textContent = TITLES[m];
  document.title = m === 'menu' ? TITLES.menu : `${TITLES[m]} – ${TITLES.menu}`;
  // Spelets färg, se base.css
  document.body.dataset.mode = m;
  if (m === 'lek') renderLek();
  if (m === 'wheel') renderWheel();
  if (m === 'deck') renderDeck();
  if (m === 'jeopardy') renderJeopardy();
  if (m === 'quiz') renderQuiz();
  if (m === 'mind') renderMind();
  if (m === 'solo') renderSolo();
  syncPhones();
  save();
}

// Skickar läget till alla mobiler som är anslutna
export function syncPhones() {
  const m = state.mode, all = online();
  if (!all.length) return;
  if (m === 'jeopardy') { const v = jeopardyView(); all.forEach(c => sync(c.pid, v)); return; }
  const view = m === 'mind' ? mindViews() : m === 'solo' ? soloViews() : quizViews();
  const who = { t: 'who', g: ['mind', 'solo', 'quiz'].includes(m) ? m : 'menu', full: state.Q.p.length >= MAX_PLAYERS };
  all.forEach(c => sync(c.pid, view[c.pid] || who));
}

// För det som kommer från mobilerna. Kommer mycket på en gång ritas skärmen bara en gång,
// och aldrig mitt i ett klick, för då skulle knappen bytas ut under muspekaren.
let soon = null, downAt = 0;
const after = [];
addEventListener('pointerdown', () => { downAt = Date.now(); }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { downAt = 0; }), true);
export function renderSoon(fn) {
  if (fn) after.push(fn);
  soon ??= setTimeout(run);
}
function run() {
  if (downAt && Date.now() - downAt < 1500) { soon = setTimeout(run, 30); return; }
  soon = null;
  render();
  after.splice(0).forEach(f => f());
}

/* ---------- Dialogruta ---------- */
export const overlay = () => $('ov');
export const box = () => $('box');

export function show(html) {
  box().classList.remove('wide');
  box().innerHTML = html;
  overlay().classList.add('on');
  box().querySelector('button,input')?.focus();
}
export const hide = () => overlay().classList.remove('on');
export const isOpen = () => overlay().classList.contains('on');

/* ---------- Slutskärm ---------- */
export function final() {
  if (state.mode === 'quiz') return finalQuiz();
  if (state.mode === 'jeopardy') return finalJeopardy();
  if (state.mode === 'mind') return finalMind();
  if (state.mode === 'solo') return finalSolo();
  return finalLek();
}
