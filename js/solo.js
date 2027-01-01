// Solo: lagen får samma kategori och skriver så många svar de kan i mobilen. Alla i laget fyller på samma lista.
// Vid avslöjandet stryks allt som två lag har skrivit, och varje svar som laget är ensamt om ger 1 poäng.
// Spelarna är desamma som i Musikquiz (state.Q.p). Spelets namn står i TITLES i ui.js, GAMES i play.js och på rutan i index.html.
import { state, freshSolo, MAX_TEAMS } from './state.js?v=20270101225004';
import { $, esc, pop, setHTML, tidy, answerKey, capital, nextPrompt } from './utils.js?v=20270101225004';
import { render, renderSoon, show, hide } from './ui.js?v=20270101225004';
import { joinUrl, isOnline, send, onPhone } from './host.js?v=20270101225004';
import { avatarHTML } from './avatar.js?v=20270101225004';
import { renderLobby, qrSvg } from './quiz.js?v=20270101225004';
import { boardFits, addToBoard } from './lek.js?v=20270101225004';
import * as fx from './fx.js?v=20270101225004';
import { WORDS } from './words.js?v=20270101225004';

export const MAX_ANSWERS = 12; // per lag och kategori
const MAX_ANSWER = 30, MAX_WISH = 70, MAX_WISHES = 5, MAX_NAME = 16;
const DRAFT_WAIT = 700; // ms som mobilerna får på sig att skicka det som redan är skrivet
const NAMES = ['Soffan', 'Köket', 'Balkongen', 'Hallen', 'Badrummet', 'Garaget', 'Källaren', 'Vinden'];

const E = () => state.E;
const players = () => state.Q.p;
const player = id => players().find(p => p.id === id);
const team = id => E().teams.find(t => t.id === id);
const teamOf = pid => team(E().of[pid]);
const members = id => players().filter(p => E().of[p.id] === id);
const answers = id => E().ans[id] || [];
// De gröna figurerna syns inte bra mot spelets färg och får en annan här
const color = p => ({ '#5CC97B': '#15693F', '#2BB39A': '#8A5A3C' }[p.c] || p.c);
// Lag utan spelare syns inte, om de inte redan har poäng eller svar
const active = () => E().teams.filter(t => members(t.id).length || t.s || answers(t.id).length);
const ready = () => E().teams.filter(t => members(t.id).length).length >= 2;

/* ---------- Lag ---------- */
const freeName = () => NAMES.find(n => !E().teams.some(t => t.n === n)) || `Lag ${E().tn + 1}`;
const empty = () => E().teams.find(t => !members(t.id).length && !t.s && !answers(t.id).length);
const canAdd = () => E().teams.length < MAX_TEAMS || !!empty();
function addTeam(name) {
  const e = E();
  // Fullt: ett tomt lag får lämna plats
  if (e.teams.length >= MAX_TEAMS) { const t = empty(); if (!t) return null; e.teams.splice(e.teams.indexOf(t), 1); }
  const t = { id: `t${++e.tn}`, n: name, s: 0 };
  e.teams.push(t);
  return t;
}
onPhone('solo-team', (id, msg) => {
  if (!player(id) || !team(msg.team)) return;
  E().of[id] = msg.team;
  renderSoon();
});
onPhone('solo-new', (id, msg) => {
  const n = tidy(msg.name, MAX_NAME);
  if (!player(id) || !n) return;
  const same = E().teams.find(t => t.n.toLocaleLowerCase('sv') === n.toLocaleLowerCase('sv'));
  const t = same || addTeam(n);
  if (t) E().of[id] = t.id;
  renderSoon();
});

/* ---------- Poäng ---------- */
// Ett svar stryks om det är underkänt, om ett annat lag har ett svar som betyder samma sak (samma k)
// eller om laget har skrivit samma sak två gånger.
function strikes() {
  const c = E().cards, has = {};
  for (const [tid, list] of Object.entries(c)) for (const x of list) if (!x.no) (has[x.k] ||= new Set()).add(tid);
  return Object.fromEntries(Object.entries(c).map(([tid, list]) => {
    const own = new Set();
    return [tid, list.map(x => { const off = x.no || has[x.k].size > 1 || own.has(x.k); if (!x.no) own.add(x.k); return off; })];
  }));
}
const gains = () => Object.fromEntries(Object.entries(strikes()).map(([tid, l]) => [tid, l.filter(off => !off).length]));
// Poängen läggs till först när man går vidare, så att spelledaren kan rätta och ångra fritt
const totals = () => { const g = E().phase === 'score' ? gains() : {}; return tid => (team(tid)?.s || 0) + (g[tid] || 0); };
function standings() {
  const total = totals();
  return active().map(t => ({ t, s: total(t.id) })).sort((a, b) => b.s - a.s).map((x, i, all) => ({ ...x, rank: all.findIndex(y => y.s === x.s) + 1 }));
}

/* ---------- Omgångar ---------- */
let seen = new Set(); // svar som redan tagits emot, om mobilen skickar samma igen
function startRound() {
  const e = E();
  Object.assign(e, { kat: nextPrompt(e, WORDS, e.kat), phase: 'write', ans: {}, cards: {}, log: [], ends: Date.now() + e.secs * 1000, left: null });
  seen = new Set(); sel.clear();
  render();
  pop('catName');
}
export function startSolo() {
  if (!ready()) return;
  E().teams.forEach(t => { t.s = 0; });
  E().n = 1;
  startRound();
}
export function swapSolo() { if (writing()) startRound(); }
const writing = () => E().phase === 'write' || E().phase === 'closed';

let closedAt = 0, waiting = false;
function reveal() {
  waiting = false;
  const e = E();
  if (e.phase !== 'closed') return;
  e.cards = Object.fromEntries(active().map(t => [t.id, answers(t.id).map(a => ({ t: capital(a.t), k: answerKey(a.t) }))]));
  Object.assign(e, { log: [], phase: 'reveal' });
  sel.clear();
  render();
}
// Den färgade knappen i menyraden: Avslöja, Visa poäng, Nästa omgång eller Visa resultat
export function goSolo() {
  const e = E();
  if (waiting) return;
  if (writing()) {
    if (e.phase === 'write') { e.phase = 'closed'; e.left = null; closedAt = Date.now(); render(); }
    waiting = true;
    setTimeout(reveal, Math.max(0, closedAt + DRAFT_WAIT - Date.now()));
  } else if (e.phase === 'reveal') { e.phase = 'score'; sel.clear(); render(); } else if (e.phase === 'score') {
    for (const [tid, d] of Object.entries(gains())) { const t = team(tid); if (t) t.s += d; }
    if (e.n < e.rounds) { e.n++; startRound(); } else { e.phase = 'end'; render(); finalSolo(); }
  } else if (e.phase === 'end') finalSolo();
}

/* ---------- Klockan ---------- */
const timeLeft = () => E().left ?? Math.max(0, E().ends - Date.now());
const paused = () => E().phase === 'write' && E().left !== null;
export function pauseSolo() { if (E().phase === 'write' && !paused()) E().left = timeLeft(); }
function togglePause() {
  const e = E();
  if (e.phase !== 'write') return;
  if (paused()) { e.ends = Date.now() + e.left; e.left = null; } else pauseSolo();
  render();
}
setInterval(() => {
  if (state.mode !== 'solo' || E().phase !== 'write' || paused()) return;
  if (timeLeft() <= 0) { E().phase = 'closed'; closedAt = Date.now(); render(); } else drawClock();
}, 200);
function drawClock() {
  const el = $('sClock');
  if (!el) return;
  const on = E().phase === 'write', ms = on ? timeLeft() : 0, s = Math.ceil(ms / 1000);
  el.style.setProperty('--p', 100 * ms / (E().secs * 1000));
  el.classList.toggle('last', on && s <= 5);
  el.classList.toggle('paused', paused());
  el.disabled = !on;
  $('sSec').textContent = s;
  const note = paused() ? 'Pausad. Tryck för att fortsätta' : on ? 'Tryck för att pausa' : 'Tiden är ute!';
  if ($('sNote').textContent !== note) $('sNote').textContent = note;
}

/* ---------- Mobilerna ---------- */
const thisRound = msg => writing() && msg.n === E().n && msg.kat === E().kat.t;
onPhone('solo-add', (id, msg) => {
  const t = teamOf(id), text = tidy(msg.text, MAX_ANSWER), cid = tidy(msg.cid, 30);
  if (!player(id) || !t || !text || !cid || !thisRound(msg)) return;
  let no = '';
  if (!seen.has(cid)) {
    const list = E().ans[t.id] ||= [];
    if (list.some(a => answerKey(a.t) === answerKey(text))) { if (!list.some(a => a.id === cid)) no = `Ni har redan skrivit ${text}`; }
    else if (list.length >= MAX_ANSWERS) no = `Ni har redan ${MAX_ANSWERS} svar`;
    else { list.push({ id: cid, t: text }); renderSoon(); }
    seen.add(cid);
  }
  send(id, { t: 'solo-got', cid, no });
});
onPhone('solo-del', (id, msg) => {
  const t = teamOf(id);
  if (!player(id) || !t || !thisRound(msg)) return;
  E().ans[t.id] = answers(t.id).filter(a => a.id !== msg.cid);
  renderSoon();
});
onPhone('solo-wish', (id, msg) => {
  const e = E(), t = tidy(msg.text, MAX_WISH);
  if (!player(id) || !t) return;
  let text = 'Tack! Din kategori är med i spelet.';
  if (e.wish.filter(w => w.by === id).length >= MAX_WISHES) text = 'Du har redan fem kategorier som väntar. Försök igen när någon har kommit upp.';
  else if (!e.wish.some(w => w.t.toLocaleLowerCase('sv') === t.toLocaleLowerCase('sv'))) e.wish.push({ t, by: id });
  send(id, { t: 'wished', ok: text.startsWith('Tack'), text });
  if (state.mode === 'solo') renderSoon();
});

export function soloViews() {
  const e = E(), st = standings(), off = strikes(), g = gains(), open = ['reveal', 'score'].includes(e.phase);
  const pick = { teams: e.teams.map(t => ({ id: t.id, n: t.n, who: members(t.id).map(p => p.n) })), add: canAdd() ? freeName() : '' };
  return Object.fromEntries(players().map(p => {
    const t = teamOf(p.id), me = st.find(x => x.t.id === t?.id);
    return [p.id, {
      t: 'solo', st: e.phase, name: p.n, color: color(p), score: me?.s || 0, rank: me?.rank || 0,
      team: t?.id || '', tn: t?.n || '', alone: t ? members(t.id).length === 1 : false,
      ...(t && !['lobby', 'score', 'end'].includes(e.phase) ? {} : pick), // listan med lag behövs bara när man kan välja
      n: e.n, kat: e.kat?.t || '', by: e.kat?.by ? (e.kat.by === p.id ? 'dig' : player(e.kat.by)?.n || '') : '',
      left: e.phase === 'write' ? timeLeft() : 0, paused: paused(), ms: e.secs * 1000, max: MAX_ANSWERS,
      // Vad som blev struket syns i mobilen först när poängen visas, så att tv:n får avslöja det
      list: !t ? [] : open ? (e.cards[t.id] || []).map((c, i) => ({ t: c.t, x: e.phase === 'score' && off[t.id][i] })) : answers(t.id),
      gain: t && g[t.id] || 0,
    }];
  }));
}

/* ---------- Rätta ---------- */
const sel = new Set(); // valda lappar: 'lag/nummer'
const picked = () => [...sel].map(s => { const [tid, i] = s.split('/'); return { tid, i: +i, c: E().cards[tid]?.[i] }; }).filter(x => x.c);
const change = fn => { E().log.push(JSON.stringify(E().cards)); fn(); sel.clear(); render(); };
let uniq = 0;
// Samma sak: allt som betydde samma som någon av de valda får gemensamt k
function same() {
  const ks = new Set(picked().map(x => x.c.k)), k = picked()[0].c.k;
  change(() => { for (const x of picked()) x.c.no = false; for (const l of Object.values(E().cards)) for (const c of l) if (ks.has(c.k)) c.k = k; });
}
const reject = () => change(() => picked().forEach(x => { x.c.no = true; }));
const approve = () => change(() => picked().forEach(x => { x.c.no = false; x.c.k = `${x.c.k}#${Date.now()}${uniq++}`; }));
export function undoSolo() {
  const e = E();
  if (e.phase === 'score') { e.phase = 'reveal'; return; }
  const l = e.phase === 'reveal' && e.log.pop();
  if (l) { e.cards = JSON.parse(l); sel.clear(); }
}
export function clickSolo(ev) {
  const b = ev.target.closest('button');
  if (!b) return;
  if (b.id === 'sClock') return togglePause();
  if (b.dataset.c) { sel.has(b.dataset.c) ? sel.delete(b.dataset.c) : sel.add(b.dataset.c); return render(); }
  ({ same, reject, approve, clear: () => { sel.clear(); render(); } })[b.dataset.m]?.();
}
function toolbar(off) {
  const p = picked();
  if (!p.length) return Object.values(E().cards).some(l => l.length) ? '<p class="mhint">Tryck på ett svar för att underkänna det, eller på två som betyder samma sak.</p>' : '';
  const teams = new Set(p.map(x => x.tid)).size, struck = p.every(x => off[x.tid][x.i]);
  const main = p.length === 1 ? (struck ? '<button class="m1" data-m="approve">Godkänn svaret</button>' : '<button class="m1" data-m="reject">Underkänn svaret</button>')
    : `<button class="m1" data-m="same">Samma sak, ${teams === 1 ? 'räkna ett' : p.length === 2 ? 'stryk båda' : 'stryk alla'}</button><button data-m="reject">Underkänn ${p.length === 2 ? 'båda' : 'alla'}</button>`;
  return `<div class="mtools">${main}<button data-m="clear">Avbryt</button></div>`;
}

/* ---------- Tv-skärmen ---------- */
let drawn = ''; // det som ritats, så att skärmen inte ritas om (och animeras) i onödan
let stage = ''; // vilket läge som senast ritades
let before = {}; // vad som var struket då

export function renderSolo() {
  const e = E();
  if (!players().length) e.phase = 'lobby';
  const ph = e.phase, lobby = ph === 'lobby', write = writing();
  $('lobby').classList.toggle('hide', !lobby);
  $('solo').classList.toggle('hide', lobby);
  $('packs').classList.toggle('hide', !lobby);
  $('soloTeams').classList.toggle('hide', !lobby);
  $('soloSwap').classList.toggle('hide', !write);
  $('undo').classList.toggle('hide', write || lobby || ph === 'end');
  $('undo').disabled = ph === 'reveal' && !e.log.length;
  $('soloGo').classList.toggle('hide', lobby);
  $('soloGo').querySelector('span').textContent = write ? 'Avslöja' : ph === 'reveal' ? 'Visa poäng' : ph === 'score' && e.n < e.rounds ? 'Nästa omgång' : 'Visa resultat';
  $('soloGo').classList.toggle('ready', ph === 'closed');
  $('roundLbl').textContent = lobby ? '' : 'Omgång';
  $('catName').textContent = lobby ? '' : `${e.n} av ${e.rounds}`;
  $('hist').innerHTML = e.wish.length ? `<span class="chip"><b>${e.wish.length}</b> ${e.wish.length === 1 ? 'önskad kategori' : 'önskade kategorier'} väntar</span>` : '';
  if (lobby) {
    renderLobby({ url: joinUrl('solo'), hint: 'Välj lag i mobilen. Alla i laget skriver i samma lista.', ready: ready(), wait: 'Väntar på två lag' });
    setHTML($('packs'), packPicker());
    if (setHTML($('soloTeams'), lobbyTeams())) fitLobby();
    drawn = stage = '';
  } else if (write) drawWrite();
  else drawCards();
}
const figure = p => avatarHTML({ face: p.face, color: color(p) });
function lobbyTeams() {
  const col = (name, ps) => `<div class="lt"><h3>${name}</h3><div>${ps.map(p => `<span class="lp${isOnline(p.id) ? '' : ' off'}">${figure(p)}<span class="lpn">${esc(p.n)}</span></span>`).join('')}</div></div>`;
  const none = players().filter(p => !teamOf(p.id)), on = E().teams.filter(t => members(t.id).length);
  return on.map(t => col(esc(t.n), members(t.id))).join('') + (none.length ? col('Väljer lag…', none) : '') || '<span class="muted">Inga spelare ännu</span>';
}

// Många lag och spelare: figurerna krymper tills hela väntrummet syns, och till sist står bara namnen kvar
function fitLobby() {
  const el = $('soloTeams'), doc = document.documentElement, small = matchMedia('(max-width: 900px)').matches;
  const over = () => !small && doc.scrollHeight > innerHeight + 1;
  let k = 1;
  el.classList.remove('names');
  el.style.setProperty('--k', k);
  while (k > .45 && over()) el.style.setProperty('--k', k -= .1);
  el.classList.toggle('names', over());
}

const byLine = () => (E().kat.by ? `Önskad kategori från ${esc(player(E().kat.by)?.n || 'någon som har lämnat')}` : '');
const roster = () => active().map(t => `${t.id}|${t.n}|${members(t.id).map(p => p.id + p.n + (p.face?.length || 0))}`).join();
// Lapparna ligger lite huller om buller, men lika varje gång de ritas
const tilt = (c, i) => `--x:${[-5, 6, 0, -8, 7, -3, 4, -6][(c * 3 + i) % 8] / 17}em;--r:${[-.7, .5, -.3, .8, -.5, .6][(c + i) % 6]}deg`;
const column = (t, c, { stack = '', cls = '', plus = '' } = {}) => `<div class="t ${cls}" data-t="${esc(t.id)}">${plus}<div class="stack">${stack}</div><div class="tray"><span>${esc(t.n)}</span><i></i></div>
  <div class="crew" style="--n:${members(t.id).length || 1}">${members(t.id).map(p => `<div data-pid="${esc(p.id)}">${figure(p)}</div>`).join('')}</div></div>`;
const count = (tid, text) => { const i = $('solo').querySelector(`[data-t="${CSS.escape(tid)}"] .tray i`); if (i.textContent !== text) i.textContent = text; };
const scene = (top, cols, cls = '') => `<div class="scene ${cls}" style="--t:${active().length}"><div class="mtop">${top}</div><div class="cols">${cols}</div></div>`;

function drawWrite() {
  const e = E(), sig = JSON.stringify(['write', e.n, e.kat, roster()]);
  let size = false;
  if (sig !== drawn) {
    drawn = sig; stage = 'write'; size = true;
    $('solo').innerHTML = scene(`<div><div class="mlbl">${byLine() || 'Skriv det som inget annat lag skriver'}</div><p class="theme${e.kat.t.length > 42 ? ' long' : ''}">${esc(e.kat.t)}</p></div>
      <div class="mclock"><button id="sClock" class="clk" aria-describedby="sNote"><span id="sSec"></span></button><div id="sNote" class="clknote"></div></div>`, active().map((t, c) => column(t, c)).join(''), 'blank');
  }
  active().forEach((t, c) => {
    const stack = $('solo').querySelector(`[data-t="${CSS.escape(t.id)}"] .stack`), n = answers(t.id).length;
    while (stack.children.length > n) { stack.lastChild.remove(); size = true; }
    while (stack.children.length < n) { stack.insertAdjacentHTML('beforeend', `<div class="s drop" style="${tilt(c, stack.children.length)}"></div>`); size = true; }
    count(t.id, `${n} svar`);
  });
  $('solo').querySelectorAll('[data-pid]').forEach(el => el.classList.toggle('off', !isOnline(el.dataset.pid)));
  drawClock();
  if (size) fit();
}

function drawCards() {
  const e = E(), open = e.phase === 'reveal', off = strikes(), g = gains();
  const sig = JSON.stringify([e.phase, e.n, e.cards, [...sel], roster()]);
  if (sig === drawn) return;
  const first = open && stage === 'write', falls = !open && stage === 'reveal' && !fx.reduced();
  const from = falls ? [...$('solo').querySelectorAll('[data-c]')].map(el => ({ el, c: el.dataset.c, r: el.getBoundingClientRect() })) : [];
  drawn = sig; stage = open ? 'reveal' : 'score';
  const best = Math.max(0, ...Object.values(g));
  // Avslöjandet: lapparna vänds nerifrån och upp, sedan stryks svaren ett och ett
  const rows = Math.max(0, ...Object.values(e.cards).map(l => l.length)), keys = [...new Set(Object.entries(e.cards).flatMap(([tid, l]) => l.filter((_, i) => off[tid][i]).map(c => c.k)))];
  const step = Math.min(380, 3200 / (keys.length || 1)), flipped = rows * 70 + 700;
  const card = (t, c) => (x, i) => {
    const id = `${t.id}/${i}`, x1 = off[t.id][i];
    const fresh = x1 && open && (first || !before[id]);
    const style = `${tilt(c, i)}${first ? `;--f:${i * 70 + c * 40}ms` : ''}${fresh ? `;--d:${first ? flipped + keys.indexOf(x.k) * step : 0}ms` : ''}`;
    return `<button class="s${x1 ? ' x' : ''}${fresh ? ' strike' : ''}${first ? ' turn' : ''}${sel.has(id) ? ' sel' : ''}" data-c="${esc(id)}" aria-pressed="${sel.has(id)}"${open ? '' : ' disabled'} style="${style}"><span>${esc(x.t)}</span></button>`;
  };
  const late = first ? flipped + keys.length * step + 200 : 0;
  const cols = active().map((t, c) => {
    const list = (e.cards[t.id] || []).map(card(t, c)).filter((_, i) => open || !off[t.id][i]), win = !open && best > 0 && g[t.id] === best;
    return column(t, c, { stack: list.join(''), cls: win ? 'win' : '', plus: open ? '' : `<div class="plus">+${g[t.id] || 0}</div>` });
  }).join('');
  $('solo').innerHTML = scene(`<div><div class="mlbl">${byLine() || 'Kategori'}</div><p class="theme small">${esc(e.kat.t)}</p></div>${open ? toolbar(off) : ''}`, cols, open ? 'cards' : 'score');
  const total = totals();
  for (const t of active()) count(t.id, open ? `${g[t.id] || 0} kvar` : `${total(t.id)} poäng`);
  if (late) $('solo').querySelectorAll('.tray i').forEach(i => i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: late, fill: 'backwards' }));
  before = Object.fromEntries(Object.entries(off).flatMap(([tid, l]) => l.map((v, i) => [`${tid}/${i}`, v])));
  fit();
  if (falls) fall(from);
}

// De strukna lapparna trillar ner bakom kanten, och de som är kvar sjunker ihop till en ny hög
function fall(from) {
  const box = $('solo').firstElementChild, b = box.getBoundingClientRect();
  from.forEach(({ el, c, r }, i) => {
    const now = box.querySelector(`[data-c="${CSS.escape(c)}"]`);
    if (now) {
      const q = now.getBoundingClientRect();
      now.animate([{ transform: `translate(${r.left - q.left}px, ${r.top - q.top}px) scale(${r.width / q.width}, ${r.height / q.height})` }, { transform: 'translateX(var(--x)) rotate(var(--r))' }], { duration: 600, delay: 450, fill: 'backwards', easing: 'cubic-bezier(.4, 0, .2, 1)' });
      return;
    }
    el.removeAttribute('data-c'); el.disabled = true; el.classList.add('ghost'); el.classList.remove('strike', 'turn');
    Object.assign(el.style, { left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px`, fontSize: getComputedStyle(el).fontSize });
    box.append(el);
    el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${b.height}px) rotate(${i % 2 ? 24 : -20}deg)`, opacity: .9 }], { duration: 800, delay: (i % 5) * 50, fill: 'both', easing: 'cubic-bezier(.5, 0, .9, .6)' }).onfinish = () => el.remove();
  });
  box.querySelectorAll('.plus').forEach(el => el.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.15)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 1050, fill: 'backwards' }));
}

// Krymper lappar och figurer tills allt får plats, och sedan texten på långa svar
function fit() {
  const el = $('solo').firstElementChild;
  if (!el) return;
  const small = matchMedia('(max-width: 900px)').matches;
  let k = 1;
  el.style.setProperty('--u', small ? '7.5px' : `${Math.min(el.clientWidth / 100, el.clientHeight * .0217)}px`);
  el.style.setProperty('--k', k);
  const cols = el.querySelector('.cols'), tops = [...cols.children];
  const over = () => tops.some(t => t.scrollHeight > cols.clientHeight + 1);
  while (!small && k > .4 && over()) el.style.setProperty('--k', k -= .04);
  const spans = [...el.querySelectorAll('.s span')].map(s => [s, s.scrollWidth, s.parentElement.clientWidth * .94]);
  for (const [s, w, max] of spans) s.style.fontSize = w > max ? `${Math.max(.5, max / w)}em` : '';
}
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (state.mode === 'solo') { fit(); fitLobby(); } }, 150); });

/* ---------- Slutskärm ---------- */
let added = false;
export function finalSolo() {
  const st = standings();
  if (!st.length) return hide();
  added = false;
  const top = st.filter(x => x.rank === 1).map(x => `<span class="win">${esc(x.t.n)}</span>`), end = E().phase === 'end';
  const names = top.length > 1 ? `${top.slice(0, -1).join(', ')} och ${top.at(-1)}` : top[0];
  const step = (x, cls) => x ? `<div class="step ${cls}"><div class="crew3">${members(x.t.id).slice(0, 4).map(figure).join('')}</div><div class="pname">${esc(x.t.n)}</div><div class="ppts">${x.s} poäng</div><div class="block">${x.rank}</div></div>` : '';
  const fits = boardFits(st.map(x => x.t.n));
  show(`${end ? '<div class="celebrate" id="celebrate"></div>' : ''}
  <h2>${st[0].s === 0 ? 'Ingen har fått poäng än' : end ? `${names} ${top.length > 1 ? 'delar segern' : 'vinner'}!` : `${names} leder`}</h2>
  <div class="podium">${step(st[1], 'second')}${step(st[0], 'first')}${step(st[2], 'third')}</div>
  ${st.length > 3 ? `<div class="stand rest">${st.slice(3).map(x => `<div><span>${x.rank}. ${esc(x.t.n)}</span><span>${x.s} poäng</span></div>`).join('')}</div>` : ''}
  <div class="row"><button data-act="close">Tillbaka</button>${end ? `<button data-act="toBoard"${fits ? '' : ' disabled'}>${fits ? 'Lägg till på Poängtavlan' : 'Poängtavlan rymmer bara sex'}</button><button class="primary" data-act="againSolo">Spela igen</button>` : ''}</div>`);
  $('box').classList.add('wide');
  if (end && st[0].s > 0) fx.celebrate($('celebrate'));
}
export function soloToBoard(btn) {
  if (added) return;
  added = true;
  addToBoard(standings().map(x => [x.t.n, x.s]));
  btn.disabled = true;
  btn.textContent = 'Tillagt på Poängtavlan';
}
// Lag, spelare, inställningar och önskade kategorier följer med till nästa spel
export function resetSolo() {
  const { packs, secs, rounds, used, wish, teams, of, tn } = E();
  state.E = { ...freshSolo(), packs, secs, rounds, used, wish, tn, teams: teams.map(t => ({ ...t, s: 0 })), of: Object.fromEntries(Object.entries(of).filter(([id]) => player(id))) };
  sel.clear(); hide(); render();
}

/* ---------- Inställningar ---------- */
const choice = (key, val, text, on) => `<button type="button" data-solo="${key}:${val}" aria-pressed="${on}">${text}</button>`;
const packPicker = () => {
  const p = E().packs, now = p.length > 1 ? 'alla' : p[0];
  return `<h3>Kategorier</h3><div class="times">${Object.entries(WORDS).map(([k, x]) => choice('packs', k, x.name, now === k)).join('')}${choice('packs', 'alla', 'Båda', now === 'alla')}</div>`;
};
export const soloSettings = () => `<div class="picks">${packPicker()}
  <h3>Tid per omgång</h3><div class="times">${[30, 45, 60, 90].map(s => choice('secs', s, `${s} s`, E().secs === s)).join('')}</div>
  <h3>Antal omgångar</h3><div class="times">${[3, 5, 7, 10].map(n => choice('rounds', n, n, E().rounds === n)).join('')}</div></div>`;
export function setSolo(text) {
  const [key, val] = text.split(':'), e = E();
  if (key === 'packs') e.packs = val === 'alla' ? Object.keys(WORDS) : [val];
  if (key === 'secs') e.secs = +val; // gäller från nästa omgång
  if (key === 'rounds') e.rounds = Math.max(+val, e.n);
  render();
}

export function setupSolo() {
  const total = totals(), e = E();
  const options = p => `<option value="">Inget lag</option>${e.teams.map(t => `<option value="${esc(t.id)}"${e.of[p.id] === t.id ? ' selected' : ''}>${esc(t.n)}</option>`).join('')}${canAdd() ? '<option value="new">Nytt lag</option>' : ''}`;
  show(`<h2>Lag och spelare</h2><div class="sub">Fler kan gå med när som helst genom att skanna koden.</div>
  <div class="qrsmall">${qrSvg(joinUrl('solo'))}</div>
  <div class="form"><h3>Lag</h3>${e.teams.map(t => `<div class="prow"><input data-tname="${esc(t.id)}" value="${esc(t.n)}" maxlength="${MAX_NAME}" aria-label="Lagets namn"><b>${total(t.id)} p</b><button type="button" data-tadj="-1" data-id="${esc(t.id)}" aria-label="Ta bort en poäng från ${esc(t.n)}"${t.s > 0 ? '' : ' disabled'}>−1</button><button type="button" data-tadj="1" data-id="${esc(t.id)}" aria-label="Ge en poäng till ${esc(t.n)}">+1</button></div>`).join('')}</div>
  <div class="form"><h3>Spelare</h3>${players().map(p => `<div class="prow"><input data-name="${esc(p.id)}" value="${esc(p.n)}" maxlength="20" aria-label="Namn"><select data-move="${esc(p.id)}" aria-label="Lag för ${esc(p.n)}">${options(p)}</select><button type="button" data-rm="${esc(p.id)}" aria-label="Ta bort ${esc(p.n)}">✕</button></div>`).join('') || '<div class="sub">Inga spelare ännu.</div>'}</div>
  <div class="row"><button class="primary" data-act="saveQuiz">Klar</button></div>`);
}
export function namesSolo() {
  document.querySelectorAll('#box [data-tname]').forEach(el => { const t = team(el.dataset.tname); if (t) t.n = tidy(el.value, MAX_NAME) || t.n; });
}
export function adjustSolo(id, d) { const t = team(id); if (t) t.s = Math.max(0, t.s + d); render(); }
export function moveSolo(pid, to) {
  const t = to === 'new' ? addTeam(freeName())?.id : to;
  if (t) E().of[pid] = t; else delete E().of[pid];
  render();
}
