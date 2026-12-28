// Startpunkt för spelledarens skärm: kopplar knappar och tangentbord till spelets funktioner.
import { state, load } from './state.js?v=20261228025817';
import { $ } from './utils.js?v=20261228025817';
import { render, hide, isOpen, final, box } from './ui.js?v=20261228025817';
import { addLek, undoLek, pickCat, endRound, roundWon, setupLek, addTeam, removeTeam, resetLek } from './lek.js?v=20261228025817';
import {
  initNetwork, act, followUp, minus, undoQuiz, startGame, nextSong, setupQuiz, namesQuiz,
  removePlayer, backToLobby, resetQuiz,
} from './quiz.js?v=20261228025817';
import { pressHub, closeReveal, clickReveal, setTimer, stopWheel, askEndWheel, endWheel } from './wheel.js?v=20261228025817';
import { flip, askRestartDeck, restartDeck } from './deck.js?v=20261228025817';
import {
  openClue, showAnswer, answerJeopardy, closeClue, undoJeopardy, setupJeopardy,
  addJeopardyTeam, removeJeopardyTeam, resetJeopardy, showBuzzerCode,
} from './jeopardy.js?v=20261228025817';

// Knappar i dialogrutan
box().addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.cat) return pickCat(b.dataset.cat);
  if (b.dataset.win) return roundWon(b.dataset.win);
  if (b.dataset.rm) return removePlayer(b.dataset.rm);
  if (b.dataset.fq) return followUp(b.dataset.fq);
  switch (b.dataset.act) {
    case 'close': return hide();
    case 'final': return final();
    case 'addTeam': return state.mode === 'jeopardy' ? addJeopardyTeam() : addTeam();
    case 'rmTeam': return state.mode === 'jeopardy' ? removeJeopardyTeam() : removeTeam();
    case 'saveQuiz': namesQuiz(); hide(); return render();
    case 'lobby': namesQuiz(); return backToLobby();
    case 'endWheel': return endWheel();
    case 'buzzerCode': return showBuzzerCode();
    case 'restartDeck': return restartDeck();
    case 'reset':
      // Kräver två klick så att ingen nollställer av misstag
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Säker? Klicka igen'; return; }
      if (state.mode === 'jeopardy') return resetJeopardy();
      return state.mode === 'quiz' ? resetQuiz() : resetLek();
  }
});

// Nyårsleken: poängknappar på lagkorten
$('teams').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.p) addLek(+b.dataset.p, 1);
  if (b.dataset.m) addLek(+b.dataset.m, -1);
});

// Musikquiz: spelledarens knappar och −1 på spelarkorten
$('stage').addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.a) act(b.dataset.a); });
$('chart').addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.minus) minus(b.dataset.minus); });

// Staplarna räknas om när fönstret ändrar storlek
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (state.mode === 'quiz') render(); }, 150); });
$('start').onclick = startGame;

// Randomizer: mitten av hjulet, och klick var som helst för att stänga bokstaven
$('hub').onclick = pressHub;
$('reveal').onclick = clickReveal;
$('revealClose').onclick = closeReveal;
$('timerPick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTimer(+b.dataset.t); });
$('timerOwn').onchange = e => setTimer(+e.target.value);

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

// Startskärm och verktygsrad
$('goLek').onclick = () => { state.mode = 'lek'; render(); if (!state.S.cat && !state.S.hist.length) setupLek(); };
$('goQuiz').onclick = () => { state.mode = 'quiz'; initNetwork(); render(); };
$('goWheel').onclick = () => { state.mode = 'wheel'; render(); $('hub').focus(); };
$('goDeck').onclick = () => { state.mode = 'deck'; render(); };
$('goJeopardy').onclick = () => { state.mode = 'jeopardy'; initNetwork(); render(); if (!state.J.used.length && !state.J.open) setupJeopardy(); };
$('back').onclick = () => { stopWheel(); state.mode = 'menu'; render(); };
$('undo').onclick = () => { state.mode === 'lek' ? undoLek() : state.mode === 'jeopardy' ? undoJeopardy() : undoQuiz(); render(); };
$('setup').onclick = () => state.mode === 'quiz' ? setupQuiz() : state.mode === 'jeopardy' ? setupJeopardy() : setupLek();
$('end').onclick = () => {
  if (state.mode === 'lek') return endRound();
  if (state.mode === 'wheel') return askEndWheel();
  if (state.mode === 'deck') return askRestartDeck();
  if (state.mode === 'jeopardy') return final();
  return state.Q.phase === 'game' ? final() : startGame();
};
$('next').onclick = nextSong;
$('fs').onclick = () => {
  try {
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => {});
  } catch (e) { /* vissa webbläsare saknar helskärm */ }
};

// Tangentbord. Nyårsleken: 1–6 ger poäng, Shift/Alt + siffra tar bort, U ångrar.
// Hur många i rummet: pilarna (eller en presentationskontroll) bläddrar.
// Jeopardy: 1–6 är rätt svar, Shift + siffra är fel svar, U ångrar och Esc går till spelplanen.
addEventListener('keydown', e => {
  if (isOpen()) { if (e.key === 'Escape') hide(); return; }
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

load();
if (state.mode === 'quiz' || state.mode === 'jeopardy' || state.Q.p.length) initNetwork();
render();
