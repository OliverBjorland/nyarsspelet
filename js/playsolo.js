// Solo i mobilen: välj lag och fyll på lagets gemensamma lista med svar.
import { avatarHTML } from './avatar.js?v=20270101224353';
import { $, esc, setHTML, tidy, answerKey } from './utils.js?v=20270101224353';
import { wishing, wishBar } from './playwish.js?v=20270101224353';

let screen, send, busy, lobby; // från play.js
let m = null, look = {};
let round = '', buzzed = '';
let picking = false, naming = false; // byter lag, eller skriver namnet på ett nytt
let out = []; // svar som är på väg: { cid, text, at }
let gone = new Map(); // svar som tas bort: cid -> när
let end = 0;
let uniq = 0;
const key = () => `${m.n} ${m.kat}`;

export function initSolo(o) { ({ screen, send, busy, lobby } = o); }

export function drawSolo(msg, color, face) {
  m = msg; look = { color, face };
  if (key() !== round) { round = key(); out = []; gone = new Map(); $('sAns').value = ''; note(''); wishStart = ''; }
  end = performance.now() + m.left;
  if (m.st === 'closed') add(true); // tiden är ute: skicka det som redan är skrivet
  if (busy()) return;
  if (m.team) { if (!m.teams) picking = naming = false; } else if (!wishing()) picking = true;
  if (wishing()) { wishBar(m.st === 'write' && wishStart !== round); return; }
  paint();
  if (m.st === 'score' && m.gain && buzzed !== round) { buzzed = round; navigator.vibrate?.([60, 40, 60]); }
}
let wishStart = ''; // omgången som pågick när man började önska
export function backSolo() { if (m) paint(); else screen('info'); }
$('wishBtn').addEventListener('click', () => { if (wishing()) wishStart = round; });

const put = (id, text) => { $(id).textContent = text; $(id).classList.toggle('hide', !text); };
const sending = () => m.st === 'write' || m.st === 'closed';
function paint() {
  if (picking && m.teams) return paintTeams();
  if (m.st === 'lobby') return lobby(m);
  const write = m.st === 'write', open = m.st === 'reveal', score = m.st === 'score', fin = m.st === 'end';
  const you = m.alone ? 'Du' : 'Ni';
  put('sBig', score ? `+${m.gain}` : fin && m.rank ? `${m.rank}:${m.rank < 3 ? 'a' : 'e'}` : '');
  put('sTitle', write ? m.kat : m.st === 'closed' ? 'Tiden är ute!' : open ? 'Vilka svar klarar sig?'
    : fin ? (m.rank === 1 ? `${you} vann!` : 'Bra spelat!')
    : m.gain ? `${you} var ${m.alone ? 'ensam' : 'ensamma'} om ${m.gain} svar` : m.list.length ? 'Alla svar blev strukna' : `${you} hann inte svara`);
  put('sSub', write && m.by ? `Önskad kategori från ${m.by}` : m.st === 'closed' || open ? 'Titta på tv:n.' : fin ? `${m.score} poäng` : '');
  const list = sending() ? [...out.map(o => ({ id: o.cid, t: o.text, wait: 1 })).reverse(), ...m.list.filter(a => !gone.has(a.id) && !out.some(o => o.cid === a.id)).reverse()] : [...m.list].sort((a, b) => !!a.x - !!b.x);
  const full = list.length >= m.max;
  $('sForm').classList.toggle('hide', !write);
  $('sAns').disabled = $('sAdd').disabled = full;
  $('sAns').placeholder = full ? 'Listan är full' : 'Ett svar';
  $('sCount').classList.toggle('hide', !write);
  $('sCount').innerHTML = `<span>${m.alone ? 'Dina svar' : 'Lagets svar'}</span><span>${list.length} av ${m.max}</span>`;
  setHTML($('sList'), fin ? '' : list.map(a => sending() ? `<li class="${a.wait ? 'wait' : ''}"><span>${esc(a.t)}</span>${write && !a.wait ? `<button type="button" data-del="${esc(a.id)}" aria-label="Ta bort ${esc(a.t)}">✕</button>` : ''}</li>`
    : `<li class="${open ? 'o' : a.x ? 'x' : 'y'}"><span>${esc(a.t)}</span></li>`).join(''));
  setHTML($('sAv'), fin ? avatarHTML({ ...look }) : '');
  $('sBar').classList.toggle('hide', !write);
  $('sSwap').classList.toggle('hide', !score);
  $('sNote').classList.toggle('hide', !write);
  bar();
  screen('solo');
  wishBar();
}

function bar() {
  if (m?.st !== 'write') return;
  const left = m.paused ? m.left : Math.max(0, end - performance.now());
  $('sBar').firstElementChild.style.width = `${Math.min(100, 100 * left / m.ms)}%`;
}
setInterval(bar, 200);

/* ---------- Svaren ---------- */
let noteAt = 0;
function note(text) { $('sNote').textContent = text; noteAt = Date.now(); }
function add(last) {
  const text = tidy($('sAns').value, 30);
  if (!text || !m.team) return;
  $('sAns').value = '';
  const has = [...m.list.filter(a => !gone.has(a.id)).map(a => a.t), ...out.map(o => o.text)];
  if (has.some(t => answerKey(t) === answerKey(text))) { note(`${m.alone ? 'Du' : 'Ni'} har redan skrivit ${text}`); return; }
  if (has.length >= m.max) return;
  const o = { cid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + uniq++, text, at: 0 };
  out.push(o);
  push(o);
  if (!last) note('');
}
function push(o) { if (send({ t: 'solo-add', n: m.n, kat: m.kat, cid: o.cid, text: o.text })) o.at = Date.now(); }
// Det som inte har kommit fram skickas igen, till exempel om kontakten bröts
setInterval(() => {
  if (!m || !sending()) return;
  for (const o of out) if (Date.now() - o.at > 1500) push(o);
  for (const [cid, at] of gone) if (!m.list.some(a => a.id === cid)) gone.delete(cid); else if (Date.now() - at > 1500) { remove(cid); }
  if ($('sNote').textContent && Date.now() - noteAt > 4000) note('');
}, 500);
const remove = cid => { gone.set(cid, Date.now()); send({ t: 'solo-del', n: m.n, kat: m.kat, cid }); };
// Tv:n har tagit emot svaret, eller sagt nej till det
export function gotSolo(msg) {
  const o = out.find(x => x.cid === msg.cid);
  if (!o) return;
  out = out.filter(x => x !== o);
  if (msg.no) note(msg.no); else if (!m.list.some(a => a.id === o.cid)) m.list.push({ id: o.cid, t: o.text });
  if (shownSolo()) paint();
}
const shownSolo = () => !$('solo').classList.contains('hide');
$('sForm').addEventListener('submit', e => { e.preventDefault(); add(); paint(); $('sAns').focus(); });
// Tangentbordet ska ligga kvar uppe när man trycker på Lägg till
$('sAdd').addEventListener('pointerdown', e => e.preventDefault());
$('sList').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) { remove(b.dataset.del); paint(); } });

/* ---------- Lag ---------- */
function paintTeams() {
  $('sNew').classList.toggle('hide', !naming);
  $('sPick').classList.toggle('hide', naming);
  if (!naming) {
    setHTML($('sTeams'), m.teams.map(t => `<button type="button" data-team="${esc(t.id)}"${t.id === m.team ? ' aria-pressed="true"' : ''}><b>${esc(t.n)}</b><small>${t.who.length ? esc(t.who.join(', ')) : 'Ingen än'}</small></button>`).join(''));
    $('sNewBtn').classList.toggle('hide', !m.add);
  }
  screen('soloTeam');
}
$('sTeams').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  picking = false;
  send({ t: 'solo-team', team: b.dataset.team });
  // Visa valet direkt, tv:n svarar strax med resten
  m.team = b.dataset.team; m.tn = m.teams.find(t => t.id === m.team).n;
  paint();
});
$('sNewBtn').onclick = () => { naming = true; $('sName').value = m.add; paintTeams(); $('sName').select(); };
$('sBack').onclick = () => { naming = false; paintTeams(); };
$('sNew').addEventListener('submit', e => {
  e.preventDefault();
  const name = tidy($('sName').value, 16);
  if (!name || !send({ t: 'solo-new', name })) return;
  picking = naming = false;
  m.team = m.team || 'new'; m.tn = name;
  paint();
});
export function swapTeam() { if (m?.teams) { picking = true; paint(); } }
$('sSwap').onclick = $('teamBtn').onclick = swapTeam;
