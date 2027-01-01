// Snillen spekulerar: alla får samma tema och skriver i mobilen det de tror att flest andra skriver.
// Vid avslöjandet samlas de som tänkt lika under samma tankebubbla.
// Spelarna är desamma som i Musikquiz (state.Q.p), så ingen behöver gå med två gånger.
import { state, freshMind } from './state.js?v=20270101222105';
import { $, esc, randomInt, pop, setHTML } from './utils.js?v=20270101222105';
import { render, renderSoon, show, hide } from './ui.js?v=20270101222105';
import { joinUrl, isOnline, send, onPhone } from './host.js?v=20270101222105';
import { avatarHTML } from './avatar.js?v=20270101222105';
import { renderLobby, qrSvg } from './quiz.js?v=20270101222105';
import { boardFits, addToBoard } from './lek.js?v=20270101222105';
import * as fx from './fx.js?v=20270101222105';
import { PACKS } from './themes.js?v=20270101222105';

const MIN_PLAYERS = 2;
const MAX_ANSWER = 40, MAX_WISH = 70, MAX_WISHES = 5; // väntande önsketeman per spelare
const DRAFT_WAIT = 700; // ms som mobilerna får på sig att skicka det som redan är skrivet

const G = () => state.G;
const players = () => state.Q.p;
const player = id => players().find(p => p.id === id);
// Den turkosa figuren syns inte mot spelets färg och får en annan här
const color = p => (p.c === '#4FB3BF' ? '#8A5A3C' : p.c);
const clean = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/* ---------- Poäng ---------- */
// 1 poäng för varje annan med samma svar. Poängen räknas ut ur grupperna och
// läggs till först när man går vidare, så att spelledaren kan slå ihop och ångra fritt.
const groupOf = id => G().groups.find(g => g.ids.includes(id));
const gain = id => (G().phase === 'reveal' ? Math.max(0, (groupOf(id)?.ids.length || 0) - 1) : 0);
const total = id => (G().s[id] || 0) + gain(id);
const standings = () => players().map(p => ({ p, s: total(p.id) })).sort((a, b) => b.s - a.s)
  .map((x, i, all) => ({ ...x, rank: all.findIndex(y => y.s === x.s) + 1 }));

function commit() {
  for (const p of players()) { const d = gain(p.id); if (d) G().s[p.id] = (G().s[p.id] || 0) + d; }
}

/* ---------- Teman ---------- */
// Färdiga teman kommer inte tillbaka förrän alla har använts. Önsketeman kommer varannan gång.
function nextTheme() {
  const g = G();
  if (g.wish.length && !g.tema?.by) return g.wish.splice(randomInt(g.wish.length), 1)[0];
  const all = Object.keys(PACKS).filter(k => g.packs.includes(k)).flatMap(k => PACKS[k].themes);
  let left = all.filter(t => !g.used.includes(t));
  if (!left.length) {
    g.used = g.used.filter(t => !all.includes(t));
    left = all.filter(t => t !== g.tema?.t);
  }
  const t = left[randomInt(left.length)];
  g.used.push(t);
  return { t, by: null };
}

function startRound() {
  Object.assign(G(), { tema: nextTheme(), phase: 'write', ans: {}, groups: [], log: [], ends: Date.now() + G().secs * 1000, left: null });
  sel.clear();
  render();
  pop('catName');
}

export function startMind() {
  if (players().length < MIN_PLAYERS) return;
  Object.assign(G(), { s: {}, n: 1 });
  startRound();
}
export function swapTheme() { if (G().phase === 'write' || G().phase === 'closed') startRound(); }

/* ---------- Klockan ---------- */
const timeLeft = () => G().left ?? Math.max(0, G().ends - Date.now());
const paused = () => G().phase === 'write' && G().left !== null;

export function pauseMind() { if (G().phase === 'write' && !paused()) G().left = timeLeft(); }
function togglePause() {
  const g = G();
  if (g.phase !== 'write') return;
  if (paused()) { g.ends = Date.now() + g.left; g.left = null; } else pauseMind();
  render();
}
setInterval(() => {
  if (state.mode !== 'mind' || G().phase !== 'write' || paused()) return;
  if (timeLeft() <= 0) { G().phase = 'closed'; closedAt = Date.now(); render(); } else drawClock();
}, 200);

function drawClock() {
  const el = $('mClock');
  if (!el) return;
  const ms = G().phase === 'write' ? timeLeft() : 0, s = Math.ceil(ms / 1000);
  el.style.setProperty('--p', 100 * ms / (G().secs * 1000));
  el.classList.toggle('last', G().phase === 'write' && s <= 5);
  el.classList.toggle('paused', paused());
  el.disabled = G().phase !== 'write';
  $('mSec').textContent = s;
  const note = paused() ? 'Pausad. Tryck för att fortsätta' : G().phase === 'closed' ? 'Tiden är ute!' : 'Tryck för att pausa';
  if ($('mNote').textContent !== note) $('mNote').textContent = note;
}

/* ---------- Mobilerna ---------- */
onPhone('mind-answer', (id, msg) => {
  const g = G();
  if (!player(id) || !['write', 'closed'].includes(g.phase) || msg.n !== g.n || msg.tema !== g.tema.t) return;
  const text = clean(msg.text, MAX_ANSWER);
  if (!text) return;
  g.ans[id] = text;
  renderSoon();
});
onPhone('mind-wish', (id, msg) => {
  const g = G(), t = clean(msg.text, MAX_WISH);
  if (!player(id) || !t) return;
  const same = x => x.toLocaleLowerCase('sv') === t.toLocaleLowerCase('sv');
  let text = 'Tack! Ditt tema är med i spelet.';
  if (g.wish.filter(w => w.by === id).length >= MAX_WISHES) text = 'Du har redan fem teman som väntar. Försök igen när något har kommit upp.';
  else if (!g.wish.some(w => same(w.t))) g.wish.push({ t, by: id });
  send(id, { t: 'mind-wished', ok: text.startsWith('Tack'), text });
  if (state.mode === 'mind') renderSoon();
});

const answered = () => players().filter(p => G().ans[p.id]);
export function mindViews() {
  const g = G(), st = standings();
  const active = players().filter(p => isOnline(p.id) || g.ans[p.id]);
  return Object.fromEntries(st.map(({ p, s, rank }) => {
    const grp = g.phase === 'reveal' ? groupOf(p.id) : null;
    return [p.id, {
      t: 'mind', st: g.phase, name: p.n, color: color(p), score: s, rank, n: g.n, tema: g.tema?.t || '',
      by: g.tema?.by ? (g.tema.by === p.id ? 'dig' : player(g.tema.by)?.n || '') : '',
      left: g.phase === 'write' ? timeLeft() : 0, paused: paused(), ms: g.secs * 1000,
      mine: g.ans[p.id] || '', done: answered().length, all: active.length,
      gain: gain(p.id), word: grp?.t || '', mates: grp ? grp.ids.filter(id => id !== p.id).map(id => player(id)?.n || '') : [],
    }];
  }));
}

/* ---------- Avslöjande ---------- */
// Stora och små bokstäver, mellanslag, skiljetecken och "en/ett" framför ska inte skilja två svar åt
const keyOf = t => t.toLocaleLowerCase('sv').replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim().replace(/^(en|ett) (?=.)/, '') || t;
const label = t => t.charAt(0).toLocaleUpperCase('sv') + t.slice(1);
const bySize = (a, b) => b.ids.length - a.ids.length;

function makeGroups() {
  const m = new Map();
  for (const p of answered()) {
    const t = G().ans[p.id], k = keyOf(t);
    if (!m.has(k)) m.set(k, { t: label(t), ids: [] });
    m.get(k).ids.push(p.id);
  }
  return [...m.values()].sort(bySize);
}

let closedAt = 0, waiting = false;
function reveal() {
  waiting = false;
  if (G().phase !== 'closed') return;
  Object.assign(G(), { groups: makeGroups(), log: [], phase: 'reveal' });
  sel.clear();
  render();
}

// Den färgade knappen i menyraden: Avslöja, Nästa tema eller Visa resultat
export function goMind() {
  const g = G();
  if (waiting) return;
  if (g.phase === 'write' || g.phase === 'closed') {
    if (g.phase === 'write') { g.phase = 'closed'; g.left = null; closedAt = Date.now(); render(); }
    waiting = true;
    setTimeout(reveal, Math.max(0, closedAt + DRAFT_WAIT - Date.now()));
  } else if (g.phase === 'reveal') {
    commit();
    if (g.n < g.rounds) { g.n++; startRound(); } else { g.phase = 'end'; sel.clear(); render(); finalMind(); }
  } else if (g.phase === 'end') finalMind();
}

/* ---------- Slå ihop och stryk ---------- */
const sel = new Set(); // nummer på valda bubblor
const remember = () => G().log.push(JSON.stringify(G().groups));

function merge() {
  const g = G(), pick = [...sel].sort((a, b) => a - b).map(i => g.groups[i]);
  if (pick.length < 2) return;
  remember();
  const one = { t: pick[0].t, ids: pick.flatMap(x => x.ids) };
  g.groups = [one, ...g.groups.filter(x => !pick.includes(x))].sort(bySize);
  sel.clear(); render();
}
function strike() {
  remember();
  G().groups = G().groups.filter((_, i) => !sel.has(i));
  sel.clear(); render();
}
export function undoMind() {
  const l = G().phase === 'reveal' && G().log.pop();
  if (l) { G().groups = JSON.parse(l); sel.clear(); }
}

export function clickMind(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'mClock') return togglePause();
  if (b.dataset.g) { const i = +b.dataset.g; sel.has(i) ? sel.delete(i) : sel.add(i); return render(); }
  if (b.dataset.m === 'merge') merge();
  if (b.dataset.m === 'strike') strike();
  if (b.dataset.m === 'clear') { sel.clear(); render(); }
}

/* ---------- Tv-skärmen ---------- */
let drawn = ''; // det som ritats, så att skärmen inte ritas om (och animeras) i onödan
let drawnGroups = '';

export function renderMind() {
  const g = G();
  if (!players().length) g.phase = 'lobby';
  const ph = g.phase, lobby = ph === 'lobby', write = ph === 'write' || ph === 'closed';
  $('lobby').classList.toggle('hide', !lobby);
  $('mind').classList.toggle('hide', lobby);
  $('packs').classList.toggle('hide', !lobby);
  $('mindSwap').classList.toggle('hide', !write);
  $('undo').classList.toggle('hide', write || lobby);
  $('undo').disabled = ph !== 'reveal' || !g.log.length;
  $('mindGo').classList.toggle('hide', lobby);
  $('mindGo').querySelector('span').textContent = write ? 'Avslöja' : ph === 'reveal' && g.n < g.rounds ? 'Nästa tema' : 'Visa resultat';
  $('roundLbl').textContent = lobby ? '' : 'Tema';
  $('catName').textContent = lobby ? '' : `${g.n} av ${g.rounds}`;
  $('hist').innerHTML = g.wish.length ? `<span class="chip"><b>${g.wish.length}</b> ${g.wish.length === 1 ? 'önsketema' : 'önsketeman'} väntar</span>` : '';
  if (lobby) {
    renderLobby({ url: joinUrl('mind'), hint: 'Skriv svaren i mobilen. Där kan du också önska teman.', min: MIN_PLAYERS });
    setHTML($('packs'), packPicker());
    drawn = '';
  } else if (write) drawAsk();
  else drawReveal();
}

const person = (p, extra = '') => `<div class="mp" data-pid="${esc(p.id)}">${extra}<div class="mav">${avatarHTML({ face: p.face, color: color(p) })}</div><b>${esc(p.n)}</b>`;
const byLine = () => (G().tema.by ? `Önsketema från ${esc(player(G().tema.by)?.n || 'någon som har lämnat')}` : '');
const roster = () => players().map(p => `${p.id}|${p.n}|${p.face?.length || 0}`).join();

function drawAsk() {
  const g = G(), sig = JSON.stringify(['ask', g.n, g.tema, roster()]);
  if (sig !== drawn) {
    drawn = sig;
    $('mind').innerHTML = `<div class="scene ask"><div class="mtop"><div><div class="mlbl">${byLine() || 'Skriv det du tror att flest andra skriver'}</div><p class="theme${g.tema.t.length > 42 ? ' long' : ''}">${esc(g.tema.t)}</p></div>
      <div class="mclock"><button id="mClock" aria-describedby="mNote"><span id="mSec"></span></button><div id="mNote"></div></div></div>
      <div class="folk">${players().map(p => `${person(p, '<div class="th"><span>✓</span></div>')}<i></i></div>`).join('')}</div></div>`;
  }
  const fresh = !$('mSec').textContent;
  for (const p of players()) {
    const el = $('mind').querySelector(`[data-pid="${CSS.escape(p.id)}"]`);
    el.classList.toggle('done', !!g.ans[p.id]);
    el.classList.toggle('off', !isOnline(p.id));
    el.querySelector('i').textContent = `${total(p.id)} p`;
  }
  const on = players().filter(p => isOnline(p.id));
  $('mindGo').classList.toggle('ready', g.phase === 'closed' || (on.length > 0 && on.every(p => g.ans[p.id])));
  drawClock();
  if (fresh) fit();
}

function drawReveal() {
  const g = G(), groups = JSON.stringify(g.groups), sig = JSON.stringify([g.phase, g.n, groups, [...sel], roster()]);
  $('mindGo').classList.remove('ready');
  if (sig === drawn) return;
  const first = drawn.startsWith('["ask"'), moved = first || (drawn && groups !== drawnGroups);
  const from = moved ? places() : null;
  drawn = sig; drawnGroups = groups;
  const none = players().filter(p => !groupOf(p.id));
  const pick = [...sel].sort((a, b) => a - b).map(i => g.groups[i]);
  const open = g.phase === 'reveal';
  const tools = pick.length ? `<div class="mtools">${pick.length > 1 ? `<button class="m1" data-m="merge">Slå ihop till ”${esc(pick[0].t)}”</button>` : ''}<button data-m="strike">${pick.length > 1 ? 'Stryk svaren' : 'Stryk svaret'}</button><button data-m="clear">Avbryt</button></div>`
    : open && g.groups.length > 1 ? '<p class="mhint">Betyder två bubblor samma sak? Tryck på dem för att slå ihop.</p>' : '';
  const max = g.groups[0]?.ids.length || 0;
  const bubble = (x, i) => {
    const n = x.ids.length, cls = n === 1 ? 'solo' : n === max ? 'big' : '';
    return `<div class="g ${cls}${sel.has(i) ? ' sel' : ''}"><button class="th${x.t.length > 16 ? ' long' : ''}" data-g="${i}" aria-pressed="${sel.has(i)}"${open ? '' : ' disabled'}><span>${esc(x.t)}</span></button>
      <div class="ps">${x.ids.map(player).filter(Boolean).map(p => `${person(p)}</div>`).join('')}</div>
      <div class="pt">${n > 1 ? `+${n - 1} var` : 'Ensam, 0 p'}</div></div>`;
  };
  $('mind').innerHTML = `<div class="scene"><div class="mtop"><div><div class="mlbl">${byLine() || 'Tema'}</div><p class="theme small">${esc(g.tema.t)}</p></div>${tools}</div>
    <div class="groups">${g.groups.map(bubble).join('') || '<p class="theme small">Inga svar den här gången.</p>'}</div>
    ${none.length ? `<div class="none"><span>Utan poäng den här gången:</span>${none.map(p => `<b>${esc(p.n)}</b>`).join('')}</div>` : ''}</div>`;
  fit();
  if (from) animate(from, first);
}

// Krymper figurer och bubblor tills allt får plats, hur många som än är med
function fit() {
  const el = $('mind').firstElementChild;
  if (!el) return;
  const small = matchMedia('(max-width: 900px)').matches;
  let k = 1;
  el.style.setProperty('--u', small ? '7.5px' : `${Math.min(el.clientWidth / 100, el.clientHeight * .0217)}px`);
  el.style.setProperty('--k', k);
  while (!small && k > .28 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) el.style.setProperty('--k', k -= .04);
}
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (state.mode === 'mind') fit(); }, 150); });

/* ---------- Animation: figurerna går till sin bubbla, sedan öppnas bubblorna ---------- */
const places = () => new Map([...$('mind').querySelectorAll('[data-pid]')].map(e => [e.dataset.pid, e.querySelector('.mav').getBoundingClientRect()]));
function animate(from, first) {
  if (fx.reduced()) return;
  const walk = first ? 1000 : 600;
  for (const e of $('mind').querySelectorAll('[data-pid]')) {
    const a = from.get(e.dataset.pid), el = e.querySelector('.mav'), b = el.getBoundingClientRect();
    if (!a || !b.width) continue;
    el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: walk, easing: 'cubic-bezier(.45, 0, .2, 1)' });
  }
  if (!first) return;
  // Minsta gruppen först och den största sist
  const gs = [...$('mind').querySelectorAll('.g')].reverse(), step = Math.min(450, 2700 / gs.length);
  gs.forEach((g, i) => {
    const delay = walk + 150 + i * step;
    g.querySelector('.th').animate([{ transform: 'scale(0)' }, { transform: 'scale(1.08)', offset: .7 }, { transform: 'none' }], { duration: 420, delay, fill: 'backwards', easing: 'ease-out' });
    g.querySelector('.pt').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: delay + 300, fill: 'backwards' });
  });
}

/* ---------- Slutskärm ---------- */
let added = false;
export function finalMind() {
  const st = standings();
  if (!st.length) return hide();
  added = false;
  const top = st.filter(x => x.rank === 1).map(x => `<span class="win">${esc(x.p.n)}</span>`);
  const names = top.length > 1 ? `${top.slice(0, -1).join(', ')} och ${top.at(-1)}` : top[0];
  const end = G().phase === 'end';
  const step = (x, cls) => x ? `<div class="step ${cls}">${avatarHTML({ face: x.p.face, color: color(x.p) })}<div class="pname">${esc(x.p.n)}</div><div class="ppts">${x.s} poäng</div><div class="block">${x.rank}</div></div>` : '';
  const fits = boardFits(st.map(x => x.p.n));
  show(`${end ? '<div class="celebrate" id="celebrate"></div>' : ''}
  <h2>${st[0].s === 0 ? 'Ingen har fått poäng än' : end ? `${names} ${top.length > 1 ? 'delar segern' : 'vinner'}!` : `${names} leder`}</h2>
  <div class="podium">${step(st[1], 'second')}${step(st[0], 'first')}${step(st[2], 'third')}</div>
  ${st.length > 3 ? `<div class="stand rest">${st.slice(3).map(x => `<div><span>${x.rank}. ${esc(x.p.n)}</span><span>${x.s} poäng</span></div>`).join('')}</div>` : ''}
  <div class="row"><button data-act="close">Tillbaka</button>${end ? `<button data-act="toBoard"${fits ? '' : ' disabled'}>${fits ? 'Lägg till på Poängtavlan' : 'Poängtavlan rymmer bara sex'}</button><button class="primary" data-act="againMind">Spela igen</button>` : ''}</div>`);
  $('box').classList.add('wide');
  if (end && st[0].s > 0) fx.celebrate($('celebrate'));
}
export function mindToBoard(btn) {
  if (added) return;
  added = true;
  addToBoard(standings().map(x => [x.p.n, x.s]));
  btn.disabled = true;
  btn.textContent = 'Tillagt på Poängtavlan';
}

// Spelare, inställningar och önsketeman följer med till nästa spel
export function resetMind() {
  const { packs, secs, rounds, used, wish } = G();
  state.G = { ...freshMind(), packs, secs, rounds, used, wish };
  sel.clear(); hide(); render();
}

/* ---------- Inställningar ---------- */
const choice = (key, val, text, on) => `<button type="button" data-mind="${key}:${val}" aria-pressed="${on}">${text}</button>`;
const packPicker = () => {
  const p = G().packs, now = p.length > 1 ? 'alla' : p[0];
  return `<h3>Teman</h3><div class="times">${Object.entries(PACKS).map(([k, x]) => choice('packs', k, x.name, now === k)).join('')}${choice('packs', 'alla', 'Båda', now === 'alla')}</div>`;
};
export const mindSettings = () => `<div class="picks">${packPicker()}
  <h3>Tid per tema</h3><div class="times">${[20, 30, 45, 60].map(s => choice('secs', s, `${s} s`, G().secs === s)).join('')}</div>
  <h3>Antal teman</h3><div class="times">${[5, 10, 15, 20].map(n => choice('rounds', n, n, G().rounds === n)).join('')}</div></div>`;

export function setMind(text) {
  const [key, val] = text.split(':'), g = G();
  if (key === 'packs') g.packs = val === 'alla' ? Object.keys(PACKS) : [val];
  if (key === 'secs') g.secs = +val; // gäller från nästa tema
  if (key === 'rounds') g.rounds = Math.max(+val, g.n);
  render();
}

export function setupMind() {
  show(`<h2>Spelare</h2><div class="sub">Fler kan gå med när som helst genom att skanna koden.</div>
  <div class="qrsmall">${qrSvg(joinUrl('mind'))}</div>
  <div class="form">${players().map(p => `<div class="prow"><input data-name="${esc(p.id)}" value="${esc(p.n)}" maxlength="20" aria-label="Namn"><b>${total(p.id)} p</b><button type="button" data-adj="-1" data-id="${esc(p.id)}" aria-label="Ta bort en poäng från ${esc(p.n)}"${G().s[p.id] > 0 ? '' : ' disabled'}>−1</button><button type="button" data-adj="1" data-id="${esc(p.id)}" aria-label="Ge en poäng till ${esc(p.n)}">+1</button><button type="button" data-rm="${esc(p.id)}" aria-label="Ta bort ${esc(p.n)}">✕</button></div>`).join('') || '<div class="sub">Inga spelare ännu.</div>'}</div>
  <div class="row"><button class="primary" data-act="saveQuiz">Klar</button></div>`);
}
export function adjustMind(id, d) { G().s[id] = Math.max(0, (G().s[id] || 0) + d); render(); }
