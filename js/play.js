// Spelarens mobil, samma sida i alla spel. Spelledarens skärm talar om vilket spel som är igång.
// Musikquiz, Snillen spekulerar och Solo: namn och selfie. Jeopardy: välj lag. Sedan följer mobilen med mellan spelen.
import { avatarHTML, PALETTE } from './avatar.js?v=20270101224353';
import { initMind, drawMind, lobbyMind, backMind } from './playmind.js?v=20270101224353';
import { initSolo, drawSolo, backSolo, gotSolo } from './playsolo.js?v=20270101224353';
import { initWish, setWish, wishBar, wished } from './playwish.js?v=20270101224353';
import { initJeopardy, drawJeopardy, pressJeopardy } from './playjeopardy.js?v=20270101224353';
import { startCamera, stopCamera, snap } from './selfie.js?v=20270101224353';
import { startLink, resume, send, linked, session } from './link.js?v=20270101224353';
import { RELAY } from './relay.js?v=20270101224353';
import { $, esc, faceKey, setHTML } from './utils.js?v=20270101224353';

const params = new URLSearchParams(location.search);
const host = params.get('h');
const MEKEY = 'nyarsspelet-me';

// Samma id efter omladdning, så att poängen följer med
let me = null;
try { me = JSON.parse(localStorage.getItem(MEKEY)); } catch (e) { /* börja om */ }
if (!me || !me.id) me = { id: 'p' + Math.random().toString(36).slice(2, 10), name: '' };
// auto = spelaren har tryckt Gå med och ska vara med igen av sig själv efter omladdning eller tappad kontakt
if (me.host !== host) Object.assign(me, { auto: false, team: null, host });
const saveMe = () => { try { localStorage.setItem(MEKEY, JSON.stringify(me)); } catch (e) { /* ok */ } };

let joined = false; // med som spelare
let shown = '';
const SCREENS = ['join', 'cam', 'preview', 'info', 'game', 'mind', 'solo', 'soloTeam', 'wish', 'pick'];
// Mitt i namnet eller selfien: avbryt inte för att någon annan går med
const busy = () => ['join', 'cam', 'preview'].includes(shown);

function screen(id) {
  shown = id;
  SCREENS.forEach(s => $(s).classList.toggle('hide', s !== id));
  $('wishBar').classList.toggle('hide', !(joined && (game === 'mind' || game === 'solo') && ['info', 'mind', 'solo', 'wish'].includes(id)));
  $('teamBtn').classList.toggle('hide', !(joined && game === 'solo' && id === 'info'));
  if (id !== 'cam') stopCamera();
}
const GAMES = { menu: 'Spelhubben', quiz: 'Musikquiz', mind: 'Snillen spekulerar', solo: 'Udda fågel', jeopardy: 'Jeopardy' };
let game = '';
function setGame(g) {
  if (g === game || !GAMES[g]) return;
  game = g;
  document.body.dataset.mode = g;
  $('gameName').textContent = GAMES[g];
  document.title = GAMES[g];
  setWish(g, g === 'solo' ? backSolo : backMind);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--game').trim();
}
let myColor = PALETTE[0];
function info(title, text, { rename = false, avatar = false, again = false } = {}) {
  // Rita inte om i onödan, så att figuren kan fortsätta vinka
  setHTML($('infoAv'), avatar ? avatarHTML({ face: me.face, color: myColor, cls: 'idle wave' }) : '');
  $('infoTitle').textContent = title;
  $('infoText').textContent = text;
  $('rename').classList.toggle('hide', !rename);
  $('again').classList.toggle('hide', !again);
  if (shown !== 'info') screen('info');
}

/* ---------- Anslutning ---------- */
const hello = () => ({ t: 'hello', id: me.id, team: me.team ?? null, name: me.auto ? me.name : '', face: me.auto ? faceKey(me.face) : '' });
let waitingIn = false; // tryckte på Gå med medan vi anslöt
let net = 'off', lostAt = Date.now();
function onState(s) {
  if (s === 'on') lostAt = Date.now();
  else if (net === 'on') lostAt = Date.now() - 1200; // var vi inne syns bandet direkt
  net = s;
  if (s === 'on' && waitingIn) { waitingIn = false; send({ ...hello(), fresh: 1 }); }
  if (s === 'taken') { info('Spelet är öppet i en annan flik', 'Vill du spela här i stället?', { again: true }); $('net').classList.add('hide'); return; }
  drawNet();
}
// Ett band högst upp medan kontakten är borta. Skärmen under ligger kvar, så att man inte tappar bort sig.
function drawNet() {
  if (!host || net === 'taken') return;
  const ms = Date.now() - lostAt, off = net !== 'on';
  const text = net === 'nohost' && ms > 3000 ? 'Hittar inte spelet. Är Spelhubben öppen på tv:n?'
    : ms > 15000 ? (RELAY ? 'Ingen kontakt. Kolla att mobilen har internet.' : 'Ingen kontakt. Byt till samma wifi som datorn vid tv:n.')
    : 'Ansluter…';
  $('net').classList.toggle('hide', !(off && ms >= 1200));
  $('net').textContent = text;
  document.body.classList.toggle('off', off && ms >= 1200);
}
setInterval(() => { if (net !== 'on') drawNet(); }, 500);

/* ---------- Meddelanden från spelledarens skärm ---------- */
function onMessage(m) {
  if (m.t === 'face?') { send({ t: 'face', face: me.face || null }); return; }
  if (m.t === 'removed' || m.t === 'reset') {
    joined = false; me.auto = false; saveMe();
    showJoin(m.t === 'reset' ? 'Nytt spel!' : 'Du är inte med längre', 'Tryck på Nästa för att gå med igen.');
    return;
  }
  if (m.t === 'solo-got') { gotSolo(m); return; }
  if (m.t === 'wished') { wished(m); return; }
  if (m.t === 'jeopardy') {
    setGame('jeopardy');
    drawJeopardy(m);
    return;
  }
  if (m.t === 'who') return who(m);
  if (!['state', 'mind', 'solo'].includes(m.t)) return;
  joined = true;
  setGame(m.t === 'state' ? m.g : m.t);
  if (m.color) myColor = m.color;
  $('me').innerHTML = `<b>${esc(m.name)}</b><br><span class="pts">${m.tn ? esc(m.tn) + ', ' : ''}${m.score} p</span>${m.t === 'state' && m.rank ? ` · ${m.rank} plats` : ''}`;
  if (m.t === 'solo') { drawSolo(m, myColor, me.face); return; }
  if (m.st === 'lobby') {
    lobbyMind();
    if (busy() || (m.t === 'mind' && shown === 'wish')) return;
    info(`Hej ${m.name}!`, game === 'menu' ? 'Du är med. Vänta på nästa spel.' : 'Du är med. Spelet startar på tv:n.', { rename: true, avatar: true });
    if (game === 'mind') screen('info'); // visar knappen för önsketeman
    return;
  }
  if (m.t === 'mind') { drawMind(m, myColor, me.face); return; }
  drawQuiz(m);
}

// Skärmen känner inte igen mobilen som spelare
function who(m) {
  joined = false;
  $('me').innerHTML = '';
  if (me.auto && m.full) { setGame(m.g); info('Det är fullt', 'Spelet har redan så många spelare som får plats.'); return; }
  if (busy()) { if (m.g !== 'menu') setGame(m.g); return; }
  setGame(m.g);
  if (m.g === 'menu') info('Du är ansluten', 'Vänta på nästa spel.'); else showJoin();
}

/* ---------- Musikquiz ---------- */
// Ett tryck räknas som på väg i tre sekunder. Bröts kontakten just då skickas det en gång till.
function pressOnWay(p, key, again) {
  if (!p || p.key !== key || Date.now() - p.at > 8000) return false;
  if (p.session !== session()) { p.session = session(); p.at = Date.now(); again(); }
  return Date.now() - p.at < 3000;
}
let quiz = null, pressed = null;
function drawQuiz(m) {
  quiz = m;
  if (m.st !== 'open') pressed = null;
  // Trycket är på väg: visa inte en ny knapp bara för att någon annan hann gå med eller trycka
  const sent = pressOnWay(pressed, m.song, pressQuiz);
  screen('game');
  $('change').classList.add('hide');
  $('song').textContent = `Låt ${m.song}`;
  const btn = $('buzz'), txt = $('buzzText'), was = btn.dataset.st;
  btn.dataset.st = m.st;
  btn.classList.toggle('first', m.st === 'answer');
  btn.disabled = m.st !== 'open' || sent;
  $('buzzLbl').textContent = { open: 'TRYCK', answer: 'DIN TUR' }[m.st] || 'VÄNTA';
  const timed = m.order ? `Du tryckte som nummer <b>${m.order}</b>${m.time ? ` (${esc(m.time)})` : ''}.` : '';
  setHTML(txt, sent ? 'Skickat!' : {
    open: m.answering ? `<b>${esc(m.answering)}</b> svarar. Tryck för att stå på tur!` : 'Tryck när du kan låten!',
    answer: 'Svara högt nu!',
    queued: m.pos === 1 ? 'Du är näst på tur.' : `Du är nummer <b>${m.pos}</b> på tur.`,
    used: 'Du har redan svarat på den här låten.',
    done: `${timed ? timed + '<br>' : ''}Vänta på nästa låt.`,
  }[m.st] || '');
  if (m.st === 'answer' && was !== 'answer') navigator.vibrate?.([80, 40, 80]);
}

/* ---------- Röda knappen ---------- */
// pointerdown är snabbare än click på mobilen
$('buzz').addEventListener('pointerdown', e => {
  e.preventDefault();
  const btn = $('buzz');
  if (btn.disabled || !linked()) return;
  const redraw = game === 'jeopardy' ? pressJeopardy() : pressQuiz();
  if (!redraw) return;
  btn.disabled = true;
  $('buzzText').__html = null;
  $('buzzText').textContent = 'Skickat!';
  navigator.vibrate?.(40);
  // Kom trycket aldrig fram får man knappen tillbaka
  setTimeout(redraw, 3050);
});
function pressQuiz() {
  if (!send({ t: 'buzz', song: quiz.song })) return null;
  pressed = { key: quiz.song, at: Date.now(), session: session() };
  return () => { if (game === 'quiz' && shown === 'game' && quiz.st === 'open') drawQuiz(quiz); };
}

/* ---------- Namn ---------- */
function showJoin(title = 'Vad heter du?', hint = '') {
  $('joinTitle').textContent = title;
  $('joinHint').textContent = hint;
  $('name').value = me.name || '';
  $('me').innerHTML = '';
  screen('join');
  $('name').focus();
}
$('join').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('name').value.trim().slice(0, 20);
  if (!v) return;
  me.name = v; saveMe();
  keepAwake();
  // Har man redan tagit en bild får man se den och kan välja att ta om
  if (me.face !== undefined) showPreview(); else openCamera();
});

/* ---------- Selfie ---------- */
async function openCamera() {
  screen('cam');
  $('camMsg').textContent = '';
  $('camRetry').classList.add('hide');
  $('snap').classList.remove('hide');
  $('snap').disabled = true;
  try {
    await startCamera($('video'));
    if (shown !== 'cam') { stopCamera(); return; } // hoppade över medan kameran startade
    $('snap').disabled = false;
  } catch (e) {
    $('camMsg').textContent = 'Kameran gick inte att öppna. Tillåt kameran och försök igen, eller hoppa över bilden.';
    $('snap').classList.add('hide');
    $('camRetry').classList.remove('hide');
  }
}
$('snap').onclick = async () => {
  $('snap').disabled = true;
  $('camMsg').textContent = 'Klipper ut ansiktet…';
  try {
    const face = await snap($('video'));
    if (shown !== 'cam') return;
    me.face = face;
    saveMe();
    showPreview();
  } catch (e) {
    $('camMsg').textContent = 'Det gick inte att ta bilden. Försök igen.';
    $('snap').disabled = false;
  }
};
$('camRetry').onclick = openCamera;
$('noCam').onclick = () => { me.face = null; saveMe(); showPreview(); };

function showPreview() {
  $('avPrev').innerHTML = avatarHTML({ face: me.face, color: myColor, cls: 'idle wave' });
  $('retake').textContent = me.face ? 'Ta om bilden' : 'Ta en selfie';
  screen('preview');
}
$('retake').onclick = openCamera;
$('useFace').onclick = () => {
  me.auto = true; saveMe();
  info('Ansluter…', 'Ett ögonblick.');
  waitingIn = !send({ ...hello(), fresh: 1 }); // utan kontakt just nu skickas det så fort vi är inne
};
$('rename').onclick = () => showJoin();
$('again').onclick = () => { info('Ansluter…', 'Ett ögonblick.'); lostAt = Date.now(); net = 'off'; resume(); };

// Håll skärmen tänd medan man spelar
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch (e) { /* stöds inte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

/* ---------- Start ---------- */
const first = params.get('g') || 'quiz';
setGame(first);
initMind({ screen, send });
initWish({ screen, send });
initSolo({
  screen, send, busy,
  lobby(m) { info(`Hej ${m.name}!`, `Du är med i ${m.tn}. Spelet startar på tv:n.`, { rename: true, avatar: true }); screen('info'); wishBar(); },
});
initJeopardy({
  screen, send, session, pressOnWay,
  team: () => me.team,
  setTeam: i => { me.team = i; saveMe(); keepAwake(); send({ t: 'team', team: i }); },
});
if (!host) info('Skanna QR-koden', 'Öppna den här sidan genom att skanna QR-koden på tv:n.');
else {
  if (me.auto || first === 'jeopardy') { keepAwake(); info('Ansluter…', 'Ett ögonblick.'); } else showJoin();
  // Ansluter redan medan man skriver namnet, så att man är inne direkt när man är klar
  startLink({ host, hello, onMessage, onState });
}
