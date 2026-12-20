// Tokiga animationer på spelledarens skärm.
// Allt är CSS-animationer på avatarerna plus små tillfälliga element i #fx-lagret.
import { HAMMER, CROWN } from './avatar.js?v=20261220234534';
import { avEl, colEl, allAvatars } from './chart.js?v=20261220234534';

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const layer = () => document.getElementById('fx');
export const rand = (a, b) => a + Math.random() * (b - a);
const COLORS = ['#E2C27A', '#F4EEDF', '#E85D75', '#4FB3BF', '#7A6FF0', '#5CC97B', '#F2A541'];

// Position relativt diagrammet
export function rel(el) {
  const r = el.getBoundingClientRect(), c = layer().getBoundingClientRect();
  return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
}
// Spelar en CSS-klass en gång
export function once(el, cls, ms) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}
export function spawn(html, cls, x, y, ms, parent = layer()) {
  const d = document.createElement('div');
  d.className = 'fx ' + cls;
  d.innerHTML = html;
  d.style.left = x + 'px';
  d.style.top = y + 'px';
  parent.append(d);
  setTimeout(() => d.remove(), ms);
  return d;
}
export const headOf = id => avEl(id)?.querySelector('.av-head') || avEl(id);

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

/* ---------- Omkörning: gummiarm med klubba ----------
   Den som kommer ikapp eller går om ledaren får en jättelång gummiarm som sträcker sig
   i en båge över diagrammet, oavsett hur långt bort ledaren står, och bankar ledaren i huvudet.
   Ledaren blir platt som en pannkaka, trillar av stapeln och reser sig med ett plåster.
   onImpact anropas i smällögonblicket (då får anfallarens stapel stiga). */
const SVGNS = 'http://www.w3.org/2000/svg';
const WORDS = ['BONK!', 'PANG!', 'SMACK!', 'KA-BOOM!', 'BOING!', 'KLONK!'];
const ease = {
  outBack: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2),
  inOut: t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  in: t => t * t * t,
};
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
// Del av en kvadratisk Bézierkurva från start till parameter t
function partial(S, C, E, t) {
  const c1 = lerp(S, C, t), c2 = lerp(C, E, t), end = lerp(c1, c2, t);
  return { c: c1, end };
}
const PLASTER = `<svg viewBox="0 0 60 60" aria-hidden="true"><g transform="rotate(-30 30 30)"><rect x="4" y="22" width="52" height="16" rx="8" fill="#f3d3b0" stroke="#b88b5e" stroke-width="2"/><rect x="22" y="22" width="16" height="16" fill="#e8bf94"/></g><g transform="rotate(40 30 30)"><rect x="4" y="22" width="52" height="16" rx="8" fill="#f3d3b0" stroke="#b88b5e" stroke-width="2"/><rect x="22" y="22" width="16" height="16" fill="#e8bf94"/></g></svg>`;

export function bonk(attacker, victim, { onImpact } = {}) {
  const A = avEl(attacker), V = avEl(victim), VH = headOf(victim);
  const done = () => { onImpact?.(); onImpact = null; };
  if (!A || !V || !VH || reduced()) { done(); crownDrop(attacker); return; }

  const L = layer();
  const chart = document.getElementById('chart');
  const a = rel(A), vh = rel(VH);
  const dir = vh.x + vh.w / 2 >= a.x + a.w / 2 ? 1 : -1; // åt vilket håll ledaren står
  const color = getComputedStyle(A).getPropertyValue('--c').trim() || '#E2C27A';
  const len = Math.max(90, Math.min(190, vh.w * 1.5)); // klubbans längd
  const thick = Math.max(10, a.w * 0.12);

  // Axeln på anfallaren och handens mål snett ovanför ledarens huvud
  const S = { x: a.x + a.w * (dir > 0 ? 0.72 : 0.28), y: a.y + a.h * 0.56 };
  const head = { x: vh.x + vh.w / 2, y: vh.y + vh.h * 0.3 };
  const H = { x: head.x - dir * len * 0.75, y: head.y - len * 0.55 };
  const dist = Math.hypot(H.x - S.x, H.y - S.y);
  const C = { x: (S.x + H.x) / 2, y: Math.min(S.y, H.y) - Math.max(140, dist * 0.45) };

  // Armen ritas som SVG över hela diagrammet
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.classList.add('fx', 'arm');
  svg.setAttribute('width', L.clientWidth);
  svg.setAttribute('height', L.clientHeight);
  svg.style.left = '0px'; svg.style.top = '0px';
  const outline = document.createElementNS(SVGNS, 'path');
  const fill = document.createElementNS(SVGNS, 'path');
  const sleeve = document.createElementNS(SVGNS, 'circle');
  const hand = document.createElementNS(SVGNS, 'circle');
  outline.setAttribute('stroke', 'rgba(0,0,0,.45)'); outline.setAttribute('stroke-width', thick + 5);
  fill.setAttribute('stroke', color); fill.setAttribute('stroke-width', thick);
  [outline, fill].forEach(p => { p.setAttribute('fill', 'none'); p.setAttribute('stroke-linecap', 'round'); });
  sleeve.setAttribute('r', thick * 0.9); sleeve.setAttribute('fill', color);
  hand.setAttribute('r', thick * 0.85); hand.setAttribute('fill', '#F2C9A0'); hand.setAttribute('stroke', 'rgba(0,0,0,.35)'); hand.setAttribute('stroke-width', 2);
  sleeve.setAttribute('cx', S.x); sleeve.setAttribute('cy', S.y);
  svg.append(outline, fill, sleeve);
  L.append(svg);

  const hm = document.createElement('div');
  hm.className = 'fx hammer2';
  hm.innerHTML = HAMMER;
  hm.style.width = hm.style.height = len + 'px';
  L.append(hm);
  svg.append(hand);

  const raised = -dir * 25, back = -dir * 70, smash = dir * 126;
  const place = (p, angle, wob = 0) => {
    hm.style.left = (p.x - len / 2) + 'px';
    hm.style.top = (p.y - len * 0.967) + 'px';
    hm.style.transform = `rotate(${angle + wob}deg)`;
    hand.setAttribute('cx', p.x); hand.setAttribute('cy', p.y);
  };
  const drawArm = (t, wobble = 0) => {
    const Cw = { x: C.x + Math.sin(wobble) * 30, y: C.y + Math.cos(wobble * 1.3) * 22 };
    const { c, end } = partial(S, Cw, H, Math.max(0.001, t));
    const d = `M${S.x},${S.y} Q${c.x},${c.y} ${end.x},${end.y}`;
    outline.setAttribute('d', d); fill.setAttribute('d', d);
    return end;
  };

  const stretchCls = dir > 0 ? 'fx-stretch-r' : 'fx-stretch-l';
  A.classList.add(stretchCls);
  once(A, 'fx-windup2', 900);
  const ex = spawn('!', 'exclaim', a.x + a.w / 2, a.y - 10, 900);
  ex.style.fontSize = Math.max(28, a.w * 0.45) + 'px';
  const v0 = rel(V);
  const bar = colEl(victim)?.querySelector('.sbar');
  V.style.setProperty('--fall', ((bar?.offsetHeight || 80) + 6) + 'px');
  // Ledaren trillar in mot mitten av diagrammet, så att ingen ramlar ut över kanten
  const fdir = v0.x + v0.w / 2 > L.clientWidth / 2 ? -1 : 1;
  V.style.setProperty('--dir', fdir);

  const T = { windup: 350, stretch: 700, aim: 160, smash: 110, hold: 420, retract: 520 };
  const t0 = performance.now();
  let impacted = false;
  const frame = now => {
    const t = now - t0;
    let p;
    if (t < T.windup) {
      // Armen kryper ut lite och darrar
      p = drawArm(0.04 + 0.03 * Math.sin(t / 30));
      place(p, raised);
    } else if (t < T.windup + T.stretch) {
      const k = (t - T.windup) / T.stretch;
      p = drawArm(ease.outBack(k), k * 9);
      place(p, raised, Math.sin(k * 20) * 18 * (1 - k));
    } else if (t < T.windup + T.stretch + T.aim) {
      const k = (t - T.windup - T.stretch) / T.aim;
      p = drawArm(1);
      place(p, raised + (back - raised) * ease.inOut(k));
    } else if (t < T.windup + T.stretch + T.aim + T.smash) {
      const k = (t - T.windup - T.stretch - T.aim) / T.smash;
      p = drawArm(1);
      place(p, back + (smash - back) * ease.in(k));
    } else if (t < T.windup + T.stretch + T.aim + T.smash + T.hold) {
      if (!impacted) { impacted = true; impact(); }
      const k = (t - T.windup - T.stretch - T.aim - T.smash) / T.hold;
      p = drawArm(1, Math.sin(k * 30) * 0.15);
      place(p, smash - dir * Math.abs(Math.sin(k * 14)) * 14 * (1 - k));
    } else if (t < T.windup + T.stretch + T.aim + T.smash + T.hold + T.retract) {
      const k = (t - T.windup - T.stretch - T.aim - T.smash - T.hold) / T.retract;
      // Armen åker tillbaka som ett gummiband
      p = drawArm(1 - ease.in(k), k * 6);
      place(p, smash + (raised - smash) * k);
      hm.style.opacity = String(1 - k * 0.6);
    } else {
      svg.remove(); hm.remove();
      A.classList.remove(stretchCls);
      once(A, 'fx-cheer', 1400);
      crownDrop(attacker);
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  function impact() {
    done();
    once(chart, 'fx-shake', 600);
    const fl = spawn('', 'flash', 0, 0, 300);
    fl.style.width = L.clientWidth + 'px'; fl.style.height = L.clientHeight + 'px';
    const w = WORDS[Math.floor(Math.random() * WORDS.length)];
    const p = spawn(`<span>${w}</span>`, 'pow2', head.x, vh.y, 1400);
    p.style.fontSize = Math.max(34, Math.min(80, vh.w * 0.6)) + 'px';
    for (let i = 0; i < 7; i++) {
      const st = spawn('★', 'star', head.x, vh.y + vh.h * 0.2, 2200);
      st.style.setProperty('--a', (i * 51) + 'deg');
      st.style.setProperty('--rad', Math.max(34, vh.w * 0.6) + 'px');
      st.style.animationDuration = '2.2s';
    }
    // Pannkaka, sedan trillar ledaren av stapeln, ligger kvar en stund och reser sig
    once(V, 'fx-pancake', 520);
    setTimeout(() => {
      once(V, 'fx-ko', 2700);
      setTimeout(() => {
        const ko = spawn('K.O.', 'ko', v0.x + v0.w / 2 + fdir * v0.w * 0.4, v0.y + (bar?.offsetHeight || 80) - 10, 1500);
        ko.style.fontSize = Math.max(18, v0.w * 0.25) + 'px';
      }, 700);
    }, 500);
    setTimeout(() => {
      const av = avEl(victim);
      if (!av) return;
      const pl = document.createElement('div');
      pl.className = 'plaster';
      pl.innerHTML = PLASTER;
      av.append(pl);
      setTimeout(() => pl.remove(), 9000);
    }, 3000);
  }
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
