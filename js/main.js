// Startpunkt för spelledarens skärm: kopplar knappar och tangentbord till spelets funktioner.
import { state, load } from './state.js?v=20270101225004';
import { $, icon } from './utils.js?v=20270101225004';
import { render, hide, isOpen, final, box, overlay } from './ui.js?v=20270101225004';
import { addLek, undoLek, setupLek, addTeam, removeTeam, resetLek } from './lek.js?v=20270101225004';
import {
  initNetwork, act, followUp, minus, undoQuiz, startGame, nextSong, setupQuiz, namesQuiz,
  removePlayer, backToLobby, resetQuiz,
} from './quiz.js?v=20270101225004';
import { openSettings } from './settings.js?v=20270101225004';
import { pressHub, closeReveal, clickReveal, setTimer, stopWheel, askEndWheel, endWheel } from './wheel.js?v=20270101225004';
import { flip, askRestartDeck, restartDeck } from './deck.js?v=20270101225004';
import {
  openClue, showAnswer, answerJeopardy, closeClue, undoJeopardy, setupJeopardy,
  addJeopardyTeam, removeJeopardyTeam, resetJeopardy, showBuzzerCode,
} from './jeopardy.js?v=20270101225004';

import { startMind, goMind, swapTheme, undoMind, clickMind, pauseMind, resetMind, setMind, setupMind, adjustMind, mindToBoard } from './mind.js?v=20270101225004';
import {
  startSolo, goSolo, swapSolo, undoSolo, clickSolo, pauseSolo, resetSolo, setSolo, setupSolo, adjustSolo, moveSolo, soloToBoard,
} from './solo.js?v=20270101225004';

// Farliga knappar kräver två klick så att ingen nollställer av misstag
function sure(b) {
  if (b.dataset.sure) return true;
  b.dataset.sure = 1; b.classList.add('sure'); (b.querySelector('span') || b).textContent = 'Säker? Tryck igen';
  return false;
}

// Knappar i dialogrutan
box().addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.rm) return removePlayer(b.dataset.rm);
  if (b.dataset.fq) return followUp(b.dataset.fq);
  if (b.dataset.minus) { namesQuiz(); minus(b.dataset.minus); return setupQuiz(); }
  if (b.dataset.adj) { namesQuiz(); adjustMind(b.dataset.id, +b.dataset.adj); return setupMind(); }
  if (b.dataset.mind) { setMind(b.dataset.mind); openSettings(); return box().querySelector(`[data-mind="${b.dataset.mind}"]`).focus(); }
  if (b.dataset.solo) { setSolo(b.dataset.solo); openSettings(); return box().querySelector(`[data-solo="${b.dataset.solo}"]`).focus(); }
  if (b.dataset.tadj) { namesQuiz(); adjustSolo(b.dataset.id, +b.dataset.tadj); return setupSolo(); }
  if (b.dataset.t) { setTimer(+b.dataset.t); openSettings(); return box().querySelector(`[data-t="${b.dataset.t}"]`).focus(); }
  switch (b.dataset.act) {
    case 'takeOver': delete overlay().dataset.lock; hide(); return location.reload();
    case 'close': return hide();
    case 'final': return final();
    case 'addTeam': return state.mode === 'jeopardy' ? addJeopardyTeam() : addTeam();
    case 'rmTeam': return state.mode === 'jeopardy' ? removeJeopardyTeam() : removeTeam();
    case 'saveQuiz': namesQuiz(); hide(); return render();
    case 'lobby': namesQuiz(); return backToLobby();
    case 'setup': return state.mode === 'quiz' ? setupQuiz() : state.mode === 'jeopardy' ? setupJeopardy() : state.mode === 'mind' ? setupMind() : state.mode === 'solo' ? setupSolo() : setupLek();
    case 'askEndWheel': return askEndWheel();
    case 'askRestartDeck': return askRestartDeck();
    case 'fs': hide(); return fullscreen();
    case 'home': hide(); return home();
    case 'endWheel': return endWheel();
    case 'buzzerCode': return showBuzzerCode();
    case 'restartDeck': return restartDeck();
    case 'toBoard': return state.mode === 'solo' ? soloToBoard(b) : mindToBoard(b);
    case 'againMind': return resetMind();
    case 'againSolo': return resetSolo();
    case 'clearAll': if (!sure(b)) return; resetQuiz(); return state.mode === 'solo' ? resetSolo() : resetMind();
    case 'reset':
      if (!sure(b)) return;
      if (state.mode === 'mind') return resetMind();
      if (state.mode === 'solo') return resetSolo();
      if (state.mode === 'jeopardy') return resetJeopardy();
      return state.mode === 'quiz' ? resetQuiz() : resetLek();
  }
});

// Randomizer: egen tid för timern
box().addEventListener('change', e => { if (e.target.dataset.move) { namesQuiz(); moveSolo(e.target.dataset.move, e.target.value); return setupSolo(); } if (e.target.id === 'timerOwn') { setTimer(+e.target.value); openSettings(); } });
// Klick utanför rutan stänger den
overlay().addEventListener('click', e => { if (e.target === overlay() && !overlay().dataset.lock) hide(); });

// Poängtavla: poängknappar på lagkorten
$('teams').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.p) addLek(+b.dataset.p, 1);
  if (b.dataset.m) addLek(+b.dataset.m, -1);
});

// Musikquiz: spelledarens knappar
$('stage').addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.a) act(b.dataset.a); });

// Staplarna räknas om när fönstret ändrar storlek
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (state.mode === 'quiz') render(); }, 150); });
$('start').onclick = () => (state.mode === 'mind' ? startMind() : state.mode === 'solo' ? startSolo() : startGame());

// Snillen spekulerar
$('mind').addEventListener('click', clickMind);
$('packs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = state.mode; (k === 'solo' ? setSolo : setMind)(b.dataset[k]); $('packs').querySelector(`[data-${k}="${b.dataset[k]}"]`).focus(); });
$('mindSwap').onclick = swapTheme;
$('mindGo').onclick = goMind;

// Solo
$('solo').addEventListener('click', clickSolo);
$('soloSwap').onclick = swapSolo;
$('soloGo').onclick = goSolo;

// Randomizer: mitten av hjulet, och klick var som helst för att stänga bokstaven
$('hub').onclick = pressHub;
$('reveal').onclick = clickReveal;
$('revealClose').onclick = closeReveal;

// Hur många i rummet: bläddra i kortleken
$('prevCard').onclick = () => flip(-1);
$('nextCard').onclick = () => flip(1);

// Jeopardy: rutorna, ledtråden och lagens Rätt/Fel
$('jBoard').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openClue(+b.dataset.c, +b.dataset.r); });
$('jShow').onclick = showAnswer;
$('jBack').onclick = closeClue;
$('jTeams').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) answerJeopardy(+(b.dataset.right ?? b.dataset.wrong), 'right' in b.dataset);
});

// Startskärm och menyrad
$('goLek').onclick = () => { state.mode = 'lek'; render(); if (!state.S.log.length && state.S.teams.every(t => !t.t)) setupLek(); };
$('goQuiz').onclick = () => { state.mode = 'quiz'; initNetwork(); render(); };
$('goWheel').onclick = () => { state.mode = 'wheel'; render(); $('hub').focus(); };
$('goDeck').onclick = () => { state.mode = 'deck'; render(); };
$('goJeopardy').onclick = () => { state.mode = 'jeopardy'; initNetwork(); render(); if (!state.J.used.length && !state.J.open) setupJeopardy(); };
$('goMind').onclick = () => { state.mode = 'mind'; initNetwork(); render(); };
$('goSolo').onclick = () => { state.mode = 'solo'; initNetwork(); render(); };
const home = () => { stopWheel(); pauseMind(); pauseSolo(); state.mode = 'menu'; render(); };
$('home').onclick = home;
$('gear').onclick = openSettings;
$('undo').onclick = () => { state.mode === 'lek' ? undoLek() : state.mode === 'jeopardy' ? undoJeopardy() : state.mode === 'mind' ? undoMind() : state.mode === 'solo' ? undoSolo() : undoQuiz(); render(); };
$('next').onclick = nextSong;
function fullscreen() {
  try {
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => {});
  } catch (e) { /* vissa webbläsare saknar helskärm */ }
}

// Tangentbord. Poängtavla: 1–6 ger poäng, Shift/Alt + siffra tar bort, U ångrar.
// Hur många i rummet: pilarna (eller en presentationskontroll) bläddrar.
// Jeopardy: 1–6 är rätt svar, Shift + siffra är fel svar, U ångrar och Esc går till spelplanen.
addEventListener('keydown', e => {
  if (isOpen()) { if (e.key === 'Escape' && !overlay().dataset.lock) hide(); return; }
  if (state.mode === 'deck') {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); flip(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); flip(-1); }
    return;
  }
  if (state.mode === 'jeopardy') {
    // e.code, eftersom Shift + siffra ger ett annat tecken i e.key
    const d = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (d) answerJeopardy(d[1] - 1, !e.shiftKey);
    if (e.key === 'Escape') closeClue();
    if (e.key === 'u' || e.key === 'U') $('undo').click();
    return;
  }
  if (e.target.matches('input') || state.mode !== 'lek') return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= state.S.teams.length) { addLek(n - 1, e.shiftKey || e.altKey ? -1 : 1); return; }
  if (e.key === 'u' || e.key === 'U') $('undo').click();
});

// Ikonerna på menyradens knappar
document.querySelectorAll('[data-icon]').forEach(b => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
document.querySelectorAll('[data-icon-end]').forEach(b => b.insertAdjacentHTML('beforeend', icon(b.dataset.iconEnd)));

load();
if (['quiz', 'jeopardy', 'mind', 'solo'].includes(state.mode) || state.Q.p.length) initNetwork();
render();
