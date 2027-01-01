// Snillen spekulerar i mobilen: skriv svaret, se vilka som tänkte lika och önska teman.
import { avatarHTML } from './avatar.js?v=20270101220656';
import { $ } from './utils.js?v=20270101220656';

const clean = s => s.replace(/\s+/g, ' ').trim();
let screen, send; // från play.js
let m = null, look = {}; // senaste läget från tv:n, och den egna figuren
let round = '', editing = false, buzzed = '';
let sent = null; // { key, text, at } svaret som skickats härifrån
const wishing = () => !$('wish').classList.contains('hide');
let end = 0; // när tiden är slut, enligt mobilens egen klocka

export function initMind(o) { ({ screen, send } = o); }

export function drawMind(msg, color, face) {
  m = msg; look = { color, face };
  const key = `${m.n} ${m.tema}`;
  // Svaret kan vara på väg, eller ha försvunnit när kontakten bröts. Då skickas det igen.
  if (sent && sent.key === key && m.mine !== sent.text && ['write', 'closed'].includes(m.st)) {
    if (Date.now() - sent.at > 1500 && post(sent.text)) sent.at = Date.now();
    m.mine = sent.text;
  }
  if (key !== round) { round = key; editing = false; $('mAns').value = m.mine; }
  end = performance.now() + m.left;
  // Tiden är ute: skicka det som redan är skrivet
  if (m.st === 'closed') submit();
  if (wishing()) wishBar(); else paint();
  if (m.st === 'reveal' && m.gain && buzzed !== key) { buzzed = key; navigator.vibrate?.([60, 40, 60]); }
}

// Väntrummet sköts av play.js
export function lobbyMind() { m = null; round = ''; if (wishing()) wishBar(); }

const put = (id, text) => { $(id).textContent = text; $(id).classList.toggle('hide', !text); };
function paint() {
  const write = m.st === 'write', form = write && (!m.mine || editing);
  const res = m.st === 'reveal', fin = m.st === 'end';
  put('mBig', res ? (m.gain ? `+${m.gain}` : '0') : fin ? `${m.rank}:${m.rank < 3 ? 'a' : 'e'}` : '');
  put('mTitle', form ? m.tema : write ? 'Skickat!' : m.st === 'closed' ? 'Tiden är ute!'
    : fin ? (m.rank === 1 ? 'Du vann!' : 'Bra spelat!')
    : !m.mine ? 'Du hann inte svara' : !m.word ? 'Ditt svar gav inga poäng' : m.gain ? `Ni var ${m.mates.length + 1} som tänkte lika!` : 'Du var ensam om den tanken');
  put('mSub', form ? (m.by ? `Önsketema från ${m.by}. ` : '') + 'Vad tror du att flest andra skriver?' : write ? `Håll det hemligt. ${m.done} av ${m.all} är klara.` : m.st === 'closed' ? 'Titta på tv:n.' : fin ? `${m.score} poäng` : '');
  $('mForm').classList.toggle('hide', !form);
  put('mBub', form || fin ? '' : m.word || m.mine);
  $('mBub').classList.toggle('same', res && m.gain > 0);
  const av = form ? '' : avatarHTML({ ...look });
  if ($('mAv').dataset.k !== av.length + look.color + form) { $('mAv').dataset.k = av.length + look.color + form; $('mAv').innerHTML = av; }
  put('mWho', res && m.mates.length ? `Du, ${m.mates.length > 1 ? m.mates.slice(0, -1).join(', ') + ' och ' : 'och '}${m.mates.at(-1)}`.replace('Du, och', 'Du och') : '');
  $('mEdit').classList.toggle('hide', !(write && m.mine && !editing));
  $('mBar').classList.toggle('hide', !write);
  bar();
  $('wishBtn').textContent = 'Önska ett tema';
  $('wishBtn').classList.remove('primary');
  screen('mind');
}

function bar() {
  if (m?.st !== 'write') return;
  const left = m.paused ? m.left : Math.max(0, end - performance.now());
  $('mBar').firstElementChild.style.width = `${Math.min(100, 100 * left / m.ms)}%`;
}
setInterval(bar, 200);

/* ---------- Svaret ---------- */
// Skickar bara om något är skrivet och det inte redan är skickat
function submit() {
  const text = clean($('mAns').value);
  if (!text || text === m.mine) return !!text;
  sent = { key: round, text, at: post(text) ? Date.now() : 0 };
  return true;
}
const post = text => send({ t: 'mind-answer', n: m.n, tema: m.tema, text });
$('mForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!submit()) return;
  m.mine = clean($('mAns').value);
  editing = false;
  $('mAns').blur();
  paint();
});
$('mEdit').onclick = () => { editing = true; $('mAns').value = m.mine; paint(); $('mAns').focus(); };

/* ---------- Önsketeman ---------- */
function wishBar() {
  const now = m?.st === 'write' && !m.mine;
  $('wishBtn').textContent = now ? 'Nytt tema på tv:n! Svara nu' : 'Tillbaka';
  $('wishBtn').classList.toggle('primary', now);
}
$('wishBtn').onclick = () => {
  if (!wishing()) { $('wMsg').textContent = ''; wishBar(); screen('wish'); $('wText').focus(); } else if (m) paint(); else screen('info');
};
$('wish').addEventListener('submit', e => {
  e.preventDefault();
  const text = clean($('wText').value);
  if (!text) return;
  $('wMsg').textContent = send({ t: 'mind-wish', text }) ? 'Skickar…' : 'Ingen kontakt just nu. Försök igen om en stund.';
});
export function wished(msg) {
  $('wMsg').textContent = msg.text;
  if (msg.ok) $('wText').value = '';
}
