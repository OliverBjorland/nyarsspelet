// Spelarens mobil: skriv in namn, ta en selfie, anslut till spelledaren och tryck på den röda knappen.
import { avatarHTML, PALETTE } from './avatar.js?v=20270101213510';
import { initMind, drawMind, lobbyMind, wished } from './playmind.js?v=20270101213510';
import { startCamera, stopCamera, snap } from './selfie.js?v=20270101213510';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
const host = params.get('h');
const MEKEY = 'nyarsspelet-me';

// Samma id efter omladdning, så att poängen följer med
let me = null;
try { me = JSON.parse(localStorage.getItem(MEKEY)); } catch (e) { /* börja om */ }
if (!me || !me.id) me = { id: 'p' + Math.random().toString(36).slice(2, 10), name: '' };
// auto = spelaren har tryckt Gå med och ska anslutas igen av sig själv efter omladdning eller tappad kontakt
if (me.host !== host) me.auto = false;
const saveMe = () => { try { localStorage.setItem(MEKEY, JSON.stringify(me)); } catch (e) { /* ok */ } };

let peer = null, conn = null, retry = null, joined = false;

function screen(id) {
  ['join', 'cam', 'preview', 'info', 'game', 'mind', 'wish'].forEach(s => $(s).classList.toggle('hide', s !== id));
  $('wishBar').classList.toggle('hide', !(joined && game === 'mind' && ['info', 'mind', 'wish'].includes(id)));
  if (id !== 'cam') stopCamera();
}
// Samma sida används i flera spel. Spelledarens skärm talar om vilket som är igång.
const GAMES = { menu: 'Spelhubben', quiz: 'Musikquiz', mind: 'Snillen spekulerar' };
let game = '';
function setGame(g) {
  if (g === game || !GAMES[g]) return;
  game = g;
  document.body.dataset.mode = g;
  $('gameName').textContent = GAMES[g];
  document.title = GAMES[g];
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--game').trim();
}
const joinMsg = () => ({ t: 'join', id: me.id, name: me.name, face: me.face || null });
let myColor = PALETTE[0];
function info(title, text, rename = false, avatar = false) {
  $('infoAv').innerHTML = avatar ? avatarHTML({ face: me.face, color: myColor, cls: 'idle wave' }) : '';
  $('infoTitle').textContent = title;
  $('infoText').innerHTML = text;
  $('rename').classList.toggle('hide', !rename);
  screen('info');
}

/* ---------- Anslutning ---------- */
function connect() {
  clearTimeout(retry);
  if (!window.Peer) { info('Ingen anslutning', 'Kontrollera att mobilen har internet och ladda om sidan.'); return; }
  if (!peer || peer.destroyed) {
    peer = new window.Peer();
    peer.on('open', dial);
    peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    peer.on('error', err => {
      if (err.type === 'peer-unavailable') info('Hittar inte spelet', 'Spelledarens skärm verkar inte vara öppen. Försöker igen…');
      else info('Ansluter…', 'Tappade kontakten. Försöker igen…');
      later();
    });
    if (!joined) info('Ansluter…', 'Ett ögonblick.');
    return;
  }
  if (peer.open) dial();
}
function later() { clearTimeout(retry); retry = setTimeout(connect, 2500); }

function dial() {
  if (conn) { try { conn.close(); } catch (e) { /* ok */ } }
  const c = peer.connect(host, { reliable: true });
  conn = c;
  const timeout = setTimeout(() => { if (!c.open) later(); }, 8000);
  c.on('open', () => {
    clearTimeout(timeout);
    if (me.auto) c.send(joinMsg());
    else showJoin();
  });
  c.on('data', onMessage);
  c.on('close', () => {
    if (conn !== c) return;
    if (joined) info('Tappade kontakten', 'Försöker ansluta igen…');
    later();
  });
}

/* ---------- Meddelanden från spelledaren ---------- */
function onMessage(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'removed') { joined = false; me.auto = false; saveMe(); conn?.close(); conn = null; info('Du har tagits bort', 'Spelledaren tog bort dig från spelet.', true); return; }
  if (m.t === 'reset') { joined = false; me.auto = false; saveMe(); showJoin('Nytt spel!', 'Tryck på Gå med för att vara med igen.'); return; }
  if (m.t === 'full') { info('Fullt', 'Spelet har redan max antal spelare.'); return; }
  if (m.t === 'mind-wished') { wished(m); return; }
  if (m.t !== 'state' && m.t !== 'mind') return;
  joined = true;
  setGame(m.t === 'mind' ? 'mind' : m.g || 'quiz');
  if (m.color) myColor = m.color;
  $('me').innerHTML = `<b>${esc(m.name)}</b><br><span class="pts">${m.score} p</span>${m.t === 'state' && m.rank ? ` · ${m.rank} plats` : ''}`;

  if (m.st === 'lobby') {
    lobbyMind();
    // Rita inte om avataren i onödan, så att den kan fortsätta vinka
    if (m.t === 'mind' && !$('wish').classList.contains('hide')) return; // mitt i ett önsketema
    const key = `${game} ${m.name}`;
    if ($('info').classList.contains('hide') || $('infoTitle').dataset.lobby !== key) {
      info(`Hej ${esc(m.name)}!`, 'Du är med. Titta på den stora skärmen och vänta tills spelledaren startar spelet.', true, true);
      $('infoTitle').dataset.lobby = key;
    }
    return;
  }
  $('infoTitle').dataset.lobby = '';
  if (m.t === 'mind') { drawMind(m, myColor, me.face); return; }

  screen('game');
  $('song').textContent = `Låt ${m.song}`;
  const btn = $('buzz'), txt = $('buzzText'), lbl = $('buzzLbl');
  btn.classList.toggle('first', m.st === 'answer');
  btn.disabled = m.st !== 'open';
  lbl.textContent = m.st === 'answer' ? 'DIN TUR' : 'TRYCK';
  // Hur snabbt man tryckte: "Du tryckte näst först", "Du tryckte som nummer 3" …
  const pressed = m.order === 1 ? 'Du tryckte först' : m.order === 2 ? 'Du tryckte näst först' : `Du tryckte som nummer <b>${m.order}</b>`;
  const timed = m.order ? `${pressed}${m.time ? ` (${esc(m.time)})` : ''}.` : '';
  txt.innerHTML = {
    open: m.answering ? `<b>${esc(m.answering)}</b> svarar. Tryck för att stå på tur!` : 'Tryck först när du kan låten!',
    answer: `Du var först${m.time ? ` (${esc(m.time)})` : ''}! Svara högt nu.`,
    queued: `${timed}<br>${m.pos === 1 ? 'Du är näst på tur.' : `Du står på tur som nummer <b>${m.pos}</b>.`}`,
    used: `${timed}<br>Du har svarat på den här låten.`,
    done: `${timed ? timed + '<br>' : ''}Låten är klar. Vänta på nästa.`,
  }[m.st] || '';
  if (m.st === 'answer' && navigator.vibrate) navigator.vibrate([80, 40, 80]);
}

/* ---------- Röda knappen ---------- */
// pointerdown är snabbare än click på mobilen
$('buzz').addEventListener('pointerdown', e => {
  e.preventDefault();
  const btn = $('buzz');
  if (btn.disabled || !conn?.open) return;
  conn.send({ t: 'buzz' });
  btn.disabled = true;
  $('buzzText').textContent = 'Skickat!';
  if (navigator.vibrate) navigator.vibrate(40);
});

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
  $('camHelp').classList.add('hide');
  $('snap').disabled = true;
  try {
    await startCamera($('video'));
    $('snap').disabled = false;
  } catch (e) {
    $('camMsg').textContent = 'Kameran gick inte att öppna. Tillåt kameran för den här sidan och försök igen, eller fortsätt med en tecknad figur.';
    $('camHelp').classList.remove('hide');
  }
}
$('snap').onclick = async () => {
  $('snap').disabled = true;
  $('camMsg').textContent = 'Klipper ut ansiktet…';
  try {
    me.face = await snap($('video'));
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
  me.auto = true; me.host = host; saveMe();
  if (conn?.open) conn.send(joinMsg());
  else connect();
};
$('rename').onclick = () => showJoin();

// Håll skärmen tänd medan man spelar
async function keepAwake() { try { await navigator.wakeLock?.request('screen'); } catch (e) { /* stöds inte */ } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  keepAwake();
  if (me.auto && !conn?.open) connect();
});

/* ---------- Start ---------- */
setGame(params.get('g') || 'quiz');
initMind({ screen, send: m => { if (!conn?.open) return false; conn.send(m); return true; } });
if (!host) info('Skanna QR-koden', 'Öppna den här sidan genom att skanna QR-koden på spelledarens skärm.');
else if (me.auto) { keepAwake(); connect(); }
else showJoin();
