// Startpunkt för spelledarens skärm: kopplar knappar och tangentbord till spelets funktioner.
import { state, load } from './state.js?v=20261228021135';
import { $ } from './utils.js?v=20261228021135';
import { render, hide, isOpen, final, box } from './ui.js?v=20261228021135';
import { addLek, undoLek, pickCat, endRound, roundWon, setupLek, addTeam, removeTeam, resetLek } from './lek.js?v=20261228021135';
import {
  initNetwork, act, followUp, minus, undoQuiz, startGame, nextSong, setupQuiz, namesQuiz,
  removePlayer, backToLobby, resetQuiz,
} from './quiz.js?v=20261228021135';
import { pressHub, closeReveal, clickReveal, setTimer, stopWheel, askEndWheel, endWheel } from './wheel.js?v=20261228021135';
import { flip, askRestartDeck, restartDeck } from './deck.js?v=20261228021135';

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
    case 'addTeam': return addTeam();
    case 'rmTeam': return removeTeam();
    case 'saveQuiz': namesQuiz(); hide(); return render();
    case 'lobby': namesQuiz(); return backToLobby();
    case 'endWheel': return endWheel();
    case 'restartDeck': return restartDeck();
    case 'reset':
      // Kräver två klick så att ingen nollställer av misstag
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Säker? Klicka igen'; return; }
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

// Startskärm och verktygsrad
$('goLek').onclick = () => { state.mode = 'lek'; render(); if (!state.S.cat && !state.S.hist.length) setupLek(); };
$('goQuiz').onclick = () => { state.mode = 'quiz'; initNetwork(); render(); };
$('goWheel').onclick = () => { state.mode = 'wheel'; render(); $('hub').focus(); };
$('goDeck').onclick = () => { state.mode = 'deck'; render(); };
$('back').onclick = () => { stopWheel(); state.mode = 'menu'; render(); };
$('undo').onclick = () => { state.mode === 'lek' ? undoLek() : undoQuiz(); render(); };
$('setup').onclick = () => state.mode === 'quiz' ? setupQuiz() : setupLek();
$('end').onclick = () => {
  if (state.mode === 'lek') return endRound();
  if (state.mode === 'wheel') return askEndWheel();
  if (state.mode === 'deck') return askRestartDeck();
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
addEventListener('keydown', e => {
  if (isOpen()) { if (e.key === 'Escape') hide(); return; }
  if (state.mode === 'deck') {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); flip(1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); flip(-1); }
    return;
  }
  if (e.target.matches('input') || state.mode !== 'lek') return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= state.S.teams.length) { addLek(n - 1, e.shiftKey || e.altKey ? -1 : 1); return; }
  if (e.key === 'u' || e.key === 'U') $('undo').click();
});

load();
if (state.mode === 'quiz' || state.Q.p.length) initNetwork();
render();
