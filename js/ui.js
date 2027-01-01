// Ritar om skärmen och sköter dialogrutan och slutskärmen.
import { state, save } from './state.js?v=20270101213510';
import { $ } from './utils.js?v=20270101213510';
import { renderLek, finalLek } from './lek.js?v=20270101213510';
import { renderWheel } from './wheel.js?v=20270101213510';
import { renderDeck } from './deck.js?v=20270101213510';
import { renderJeopardy, broadcastJeopardy, finalJeopardy } from './jeopardy.js?v=20270101213510';
import { renderMind, finalMind } from './mind.js?v=20270101213510';
import { renderQuiz, broadcast, finalQuiz } from './quiz.js?v=20270101213510';

const TITLES = {
  menu: 'Spelhubben', lek: 'Poängtavla', quiz: 'Musikquiz', wheel: 'Randomizer', deck: 'Hur många i rummet', jeopardy: 'Jeopardy',
  mind: 'Snillen spekulerar',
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
  if (m !== 'mind') ['mind', 'packs', 'mindSwap', 'mindGo'].forEach(id => $(id).classList.add('hide'));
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
  broadcastJeopardy();
  if (m === 'quiz') renderQuiz(); else if (m === 'mind') renderMind(); else broadcast();
  save();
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
  return finalLek();
}
