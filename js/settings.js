// Kugghjulet: allt som inte behövs medan man spelar ligger i den här panelen.
// Varje rad har ett data-act som main.js tar hand om.
import { state } from './state.js?v=20270101225004';
import { show } from './ui.js?v=20270101225004';
import { icon } from './utils.js?v=20270101225004';
import { mindSettings } from './mind.js?v=20270101225004';
import { soloSettings } from './solo.js?v=20270101225004';
import { timerPicker, wheelStarted } from './wheel.js?v=20270101225004';

const row = (act, ic, label, { off = false, cls = '' } = {}) =>
  `<button data-act="${act}" class="${cls}"${off ? ' disabled' : ''}>${icon(ic)}<span>${label}</span></button>`;

// Rader för spelet som är igång: inställningar först, sedan avsluta och börja om
function rows() {
  const quizOn = state.Q.phase === 'game';
  return {
    lek: () => row('setup', 'people', 'Lag och namn') + row('final', 'trophy', 'Visa resultat') + row('reset', 'restart', 'Nollställ poängen'),
    quiz: () => row('setup', 'people', quizOn ? 'Spelare, poäng och QR-kod' : 'Spelare')
      + (quizOn ? row('final', 'trophy', 'Visa resultat') : '') + row('reset', 'restart', 'Nollställ quizet och ta bort alla spelare'),
    wheel: () => row('askEndWheel', 'restart', 'Avsluta spelet och nollställ bokstäverna', { off: !wheelStarted() }),
    deck: () => row('askRestartDeck', 'restart', 'Blanda om och börja om', { off: state.K.i === 0 }),
    jeopardy: () => row('setup', 'people', 'Lag och namn') + row('buzzerCode', 'qr', 'QR-kod till mobilerna')
      + row('final', 'trophy', 'Visa resultat') + row('reset', 'restart', 'Nollställ Jeopardy'),
    mind: () => row('setup', 'people', 'Spelare, poäng och QR-kod') + (state.G.phase === 'lobby' ? '' : row('final', 'trophy', 'Visa ställningen') + row('reset', 'restart', 'Nollställ och börja om'))
      + row('clearAll', 'close', 'Ta bort alla spelare och deras bilder'),
    solo: () => row('setup', 'people', 'Lag, spelare och QR-kod') + (state.E.phase === 'lobby' ? '' : row('final', 'trophy', 'Visa ställningen') + row('reset', 'restart', 'Nollställ och börja om'))
      + row('clearAll', 'close', 'Ta bort alla spelare och deras bilder'),
  }[state.mode]();
}

export function openSettings() {
  const full = !!document.fullscreenElement;
  show(`<div class="set-head"><h2>Inställningar</h2><button data-act="close" class="iconbtn" aria-label="Stäng">${icon('close')}</button></div>
  ${state.mode === 'wheel' ? timerPicker() : state.mode === 'mind' ? mindSettings() : state.mode === 'solo' ? soloSettings() : ''}
  <div class="set-rows">${rows()}</div>
  <div class="set-rows">${row('fs', full ? 'shrink' : 'expand', full ? 'Avsluta helskärm' : 'Helskärm')}${row('home', 'home', 'Byt spel')}</div>`);
}
