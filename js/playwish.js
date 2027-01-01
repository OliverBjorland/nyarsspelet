// Önska ett tema eller en kategori i mobilen, när som helst. Samma skärm i alla spel som har önskningar.
import { $, tidy } from './utils.js?v=20270101225004';

const GAMES = {
  mind: { type: 'mind-wish', btn: 'Önska ett tema', title: 'Önska ett tema', hint: 'Ditt tema blandas in bland de andra. Välj något som har flera rimliga svar.', ph: 't.ex. Något man glömmer på festivalen', go: 'Skicka temat', now: 'Nytt tema på tv:n! Svara nu' },
  solo: { type: 'solo-wish', btn: 'Önska en kategori', title: 'Önska en kategori', hint: 'Din kategori blandas in bland de andra. Välj något som har många svar.', ph: 't.ex. Saker man glömmer på festivalen', go: 'Skicka kategorin', now: 'Ny kategori på tv:n! Skriv nu' },
};
let screen, send; // från play.js
let g = null, back = () => {};
export const wishing = () => !$('wish').classList.contains('hide');

export function initWish(o) { ({ screen, send } = o); }
// goBack ritar spelets egen skärm igen
export function setWish(game, goBack) {
  if (g === GAMES[game]) return;
  g = GAMES[game]; back = goBack;
  if (!g) return;
  $('wishTitle').textContent = g.title;
  $('wishHint').textContent = g.hint;
  $('wText').placeholder = g.ph;
  $('wText').setAttribute('aria-label', g.title);
  $('wishGo').textContent = g.go;
  wishBar();
}
// now = det är dags att svara på tv:n
export function wishBar(now = false) {
  if (!g) return;
  $('wishBtn').textContent = !wishing() ? g.btn : now ? g.now : 'Tillbaka';
  $('wishBtn').classList.toggle('primary', wishing() && now);
}
$('wishBtn').onclick = () => {
  if (wishing()) { back(); wishBar(); return; }
  $('wMsg').textContent = ''; screen('wish'); wishBar(); $('wText').focus();
};
$('wish').addEventListener('submit', e => {
  e.preventDefault();
  const text = tidy($('wText').value);
  if (!text) return;
  $('wMsg').textContent = send({ t: g.type, text }) ? 'Skickar…' : 'Ingen kontakt just nu. Försök igen om en stund.';
});
export function wished(msg) {
  $('wMsg').textContent = msg.text;
  if (msg.ok) $('wText').value = '';
}
