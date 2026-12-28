// Hur många i rummet: en kortlek med påståenden som spelledaren bläddrar i.
import { state } from './state.js?v=20261228020946';
import { $, esc } from './utils.js?v=20261228020946';
import { render, show, hide } from './ui.js?v=20261228020946';
import { reduced } from './fx.js?v=20261228020946';
import { CARDS } from './cards.js?v=20261228020946';

const LAST = CARDS.length - 1;

const face = i => `<div class="kicker">Hur många i rummet</div><p>${esc(CARDS[i])}</p><div class="num">${i + 1}</div>`;

export function renderDeck() {
  const i = state.K.i = Math.min(state.K.i, LAST);
  $('card').innerHTML = face(i);
  // Leken blir tunnare mot slutet
  $('pile').querySelectorAll('.under').forEach((el, n) => el.classList.toggle('hide', n >= LAST - i));
  $('prevCard').disabled = i === 0;
  $('nextCard').disabled = i === LAST;
  $('roundLbl').textContent = 'Kort';
  $('catName').textContent = `${i + 1} av ${CARDS.length}`;
  $('hist').innerHTML = i === LAST ? '<span class="muted">Det var sista kortet.</span>' : '';
  $('end').textContent = 'Börja om';
  $('end').disabled = i === 0;
}

// Nästa: det gamla kortet flyger av högen. Föregående: det kommer tillbaka ovanpå.
export function flip(step) {
  const from = state.K.i, to = from + step;
  if (to < 0 || to > LAST) return;
  $('pile').querySelectorAll('.fly').forEach(el => el.remove());
  const old = $('card').cloneNode(true);
  state.K.i = to;
  render();
  if (reduced()) return;
  old.removeAttribute('id');
  old.removeAttribute('aria-live');
  old.setAttribute('aria-hidden', 'true');
  if (step < 0) {
    // Kortet man lämnar ligger kvar under medan det föregående glider in
    old.className = 'card fly rest';
    $('pile').insertBefore(old, $('card'));
    $('card').className = 'card';
    void $('card').offsetWidth;
    $('card').className = 'card in';
  } else {
    old.className = 'card fly out';
    $('card').className = 'card';
    $('pile').append(old);
  }
  setTimeout(() => old.remove(), 450);
}

export function askRestartDeck() {
  show(`<h2>Börja om?</h2><div class="sub">Då hamnar ni på kort 1 igen.</div>
  <div class="row"><button data-act="close">Fortsätt spela</button><button class="gold" data-act="restartDeck">Börja om</button></div>`);
}

export function restartDeck() {
  state.K.i = 0;
  hide(); render();
}
