// Ritar om skärmen och sköter dialogrutan och slutskärmen.
import { state, save } from './state.js?v=20261228025817';
import { $, esc } from './utils.js?v=20261228025817';
import { renderLek } from './lek.js?v=20261228025817';
import { renderWheel } from './wheel.js?v=20261228025817';
import { renderDeck } from './deck.js?v=20261228025817';
import { renderJeopardy, broadcastJeopardy, finalJeopardy } from './jeopardy.js?v=20261228025817';
import { renderQuiz, broadcast, finalQuiz } from './quiz.js?v=20261228025817';

export function render() {
  const m = state.mode;
  $('menu').classList.toggle('hide', m !== 'menu');
  $('teams').classList.toggle('hide', m !== 'lek');
  $('wheel').classList.toggle('hide', m !== 'wheel');
  $('deck').classList.toggle('hide', m !== 'deck');
  $('jeopardy').classList.toggle('hide', m !== 'jeopardy');
  ['undo', 'setup'].forEach(id => $(id).classList.toggle('hide', m === 'wheel' || m === 'deck'));
  if (m !== 'wheel') { $('end').classList.remove('hide'); $('end').disabled = false; }
  if (m !== 'jeopardy') $('undo').disabled = false;
  if (m !== 'quiz') ['lobby', 'stage', 'chart', 'next'].forEach(id => $(id).classList.add('hide'));
  $('bar').classList.toggle('hide', m === 'menu');
  $('roundBox').classList.toggle('hide', m === 'menu');
  $('title').textContent = m === 'quiz' ? 'Musikquiz' : m === 'lek' ? 'Nyårsleken' : m === 'wheel' ? 'Randomizer' : m === 'deck' ? 'Hur många i rummet' : m === 'jeopardy' ? 'Jeopardy' : 'Nyårsafton';
  if (m === 'lek') renderLek();
  if (m === 'wheel') renderWheel();
  if (m === 'deck') renderDeck();
  if (m === 'jeopardy') renderJeopardy();
  broadcastJeopardy();
  if (m === 'quiz') renderQuiz(); else broadcast();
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

/* ---------- Slutskärm (båda lägena) ---------- */
export function final() {
  if (state.mode === 'quiz') return finalQuiz();
  if (state.mode === 'jeopardy') return finalJeopardy();
  const quiz = false;
  const list = quiz ? state.Q.p.map(p => ({ n: p.n, t: p.s })) : state.S.teams.map(t => ({ n: t.n, t: t.t }));
  const st = list.sort((a, b) => b.t - a.t);
  if (!st.length) { hide(); return; }
  show(`<div class="date">GOTT NYTT 2027</div><h2><span class="win">${esc(st[0].n)}</span> vinner ${quiz ? 'musikquizet' : 'Nyårsleken'}!</h2>
  <div class="stand">${st.map((t, i) => `<div><span>${i + 1}. ${esc(t.n)}</span><span>${t.t} poäng</span></div>`).join('')}</div>
  <div class="row"><button data-act="close">Tillbaka till tavlan</button><button data-act="reset">Nollställ och spela igen</button></div>`);
}
