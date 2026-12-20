// Tokiga animationer på spelledarens skärm.
// Allt är CSS-animationer på avatarerna plus små tillfälliga element i #fx-lagret.
import { HAMMER, CROWN } from './avatar.js?v=20261220230031';
import { avEl, colEl, allAvatars } from './chart.js?v=20261220230031';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer = () => document.getElementById('fx');
const rand = (a, b) => a + Math.random() * (b - a);
const COLORS = ['#E2C27A', '#F4EEDF', '#E85D75', '#4FB3BF', '#7A6FF0', '#5CC97B', '#F2A541'];

// Position relativt diagrammet
function rel(el) {
  const r = el.getBoundingClientRect(), c = layer().getBoundingClientRect();
  return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
}
// Spelar en CSS-klass en gång
function once(el, cls, ms) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}
function spawn(html, cls, x, y, ms, parent = layer()) {
  const d = document.createElement('div');
  d.className = 'fx ' + cls;
  d.innerHTML = html;
  d.style.left = x + 'px';
  d.style.top = y + 'px';
  parent.append(d);
  setTimeout(() => d.remove(), ms);
  return d;
}
const headOf = id => avEl(id)?.querySelector('.av-head') || avEl(id);

/* ---------- +1: hopp ---------- */
export function hop(id) { if (!reduced()) once(avEl(id), 'fx-hop', 800); }

/* ---------- +3: volt och konfetti ---------- */
export function flip(id) {
  if (reduced()) return;
  once(avEl(id), 'fx-flip', 1100);
  const a = avEl(id);
  if (a) { const r = rel(a); confetti(r.x + r.w / 2, r.y + r.h * 0.3); }
}

export function confetti(x, y, n = 48, parent = layer()) {
  for (let i = 0; i < n; i++) {
    const d = spawn('', 'confetti', x, y, 2600, parent);
    d.style.setProperty('--dx', rand(-260, 260) + 'px');
    d.style.setProperty('--dy', rand(-260, -60) + 'px');
    d.style.setProperty('--r', rand(-720, 720) + 'deg');
    d.style.background = COLORS[i % COLORS.length];
    d.style.animationDelay = rand(0, 0.15) + 's';
    if (i % 3 === 0) d.style.borderRadius = '50%';
  }
}

/* ---------- Ny ledare: kronan dimper ner ---------- */
export function crownDrop(id) {
  if (reduced()) return;
  once(colEl(id)?.querySelector('.crown'), 'fx-drop', 1200);
}

/* ---------- Först på knappen: strålkastare ---------- */
export function spotlight(id) {
  const col = colEl(id);
  if (!col || reduced()) return;
  const r = rel(col);
  const s = spawn('', 'spot', r.x + r.w / 2, 0, 2400);
  s.style.height = layer().clientHeight + 'px';
  once(avEl(id), 'fx-zoom', 1400);
}

/* ---------- Vidare till nästa: regnmoln ---------- */
const CLOUD = `<svg viewBox="0 0 100 60"><path d="M22 50 Q4 50 6 36 Q8 22 24 24 Q28 6 48 8 Q66 8 70 24 Q90 20 94 36 Q96 50 78 50Z" fill="#9aa3b8" stroke="#5d6680" stroke-width="3"/></svg>
  <i style="left:24%"></i><i style="left:44%;animation-delay:.25s"></i><i style="left:64%;animation-delay:.12s"></i><i style="left:34%;animation-delay:.4s"></i><i style="left:56%;animation-delay:.55s"></i>`;
export function rain(id) {
  const h = headOf(id);
  if (!h || reduced()) return;
  const r = rel(h);
  const c = spawn(CLOUD, 'cloud', r.x + r.w / 2, r.y - r.w * 0.55, 2600);
  c.style.width = Math.max(60, r.w * 1.1) + 'px';
  once(avEl(id), 'fx-sad', 2600);
}

/* ---------- Lika i ledningen: knuffas ---------- */
export function shove(a, b) {
  if (reduced()) return;
  const ea = colEl(a), eb = colEl(b);
  if (!ea || !eb) return;
  const [left, right] = ea.compareDocumentPosition(eb) & Node.DOCUMENT_POSITION_FOLLOWING ? [a, b] : [b, a];
  once(avEl(left), 'fx-shove-l', 1600);
  once(avEl(right), 'fx-shove-r', 1600);
}

/* ---------- Ny låt: alla dansar ---------- */
export function danceAll() {
  if (reduced()) return;
  allAvatars().forEach(a => {
    a.style.setProperty('--dd', rand(0, 0.25) + 's');
    once(a, 'fx-dance', 2600);
  });
}

/* ---------- Sist: en ökenbuske rullar förbi ---------- */
const WEED = `<svg viewBox="0 0 60 60"><g fill="none" stroke="#b08a4a" stroke-width="3" stroke-linecap="round">
  <circle cx="30" cy="30" r="24"/><path d="M8 26 Q30 4 52 30 Q30 54 10 36 Q24 18 46 22 M14 44 Q30 30 44 48 M20 10 Q34 30 18 50"/></g></svg>`;
export function tumbleweed(id) {
  const col = colEl(id);
  if (!col || reduced()) return;
  const L = layer();
  const w = spawn(WEED, 'weed', L.clientWidth + 40, L.clientHeight - 70, 4200);
  w.style.setProperty('--dist', -(L.clientWidth + 140) + 'px');
  setTimeout(() => once(avEl(id), 'fx-shrug', 1600), 900);
}

/* ---------- Omkörning: klubban ---------- */
export function bonk(attacker, victim) {
  const A = avEl(attacker), V = avEl(victim), VH = headOf(victim);
  if (!A || !V || !VH || reduced()) { crownDrop(attacker); return; }
  const a = rel(A), v = rel(VH);
  const size = Math.max(70, v.w * 1.1);
  const x = v.x + v.w * 0.5 - size * 0.15, y = v.y - size * 0.95;
  const hm = spawn(HAMMER, 'hammer', x, y, 1500);
  hm.style.width = size + 'px';
  hm.style.setProperty('--fx', (a.x + a.w * 0.75 - x) + 'px');
  hm.style.setProperty('--fy', (a.y + a.h * 0.35 - y) + 'px');
  once(A, 'fx-windup', 1300);
  setTimeout(() => {
    once(V, 'fx-bonked', 1900);
    const p = spawn('BONK!', 'pow', v.x + v.w * 0.5, v.y - 10, 1100);
    p.style.fontSize = Math.max(22, v.w * 0.32) + 'px';
    for (let i = 0; i < 5; i++) {
      const st = spawn('★', 'star', v.x + v.w * 0.5, v.y + v.h * 0.1, 1500);
      st.style.setProperty('--a', (i * 72) + 'deg');
      st.style.setProperty('--rad', Math.max(30, v.w * 0.5) + 'px');
    }
  }, 820);
  setTimeout(() => { once(A, 'fx-cheer', 1400); crownDrop(attacker); }, 1300);
}

/* ---------- Prispall: fyrverkeri i slutet ---------- */
export function celebrate(container, seconds = 7) {
  if (reduced()) return;
  const end = Date.now() + seconds * 1000;
  const burst = () => {
    if (!container.isConnected || Date.now() > end) return;
    const w = container.clientWidth, h = container.clientHeight;
    confetti(rand(w * 0.15, w * 0.85), rand(h * 0.15, h * 0.45), 36, container);
    setTimeout(burst, rand(500, 900));
  };
  burst();
}
