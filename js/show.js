// Den stora showen: slumpade förlorar- och vinnaranimationer.
// attack(): den som kommer ikapp eller går om ledaren ger sig på ledaren (11 varianter).
// winFx(): den som får poäng firar (12 varianter).
// Allt räknas från var avatarerna står just nu, så det fungerar oavsett avstånd och placering.
import * as P from './props.js?v=20270101214500';
import { avEl, colEl } from './chart.js?v=20270101214500';
import * as fx from './fx.js?v=20270101214500';

const { rel, once, spawn, layer, headOf, reduced, rand } = fx;
const wait = ms => new Promise(r => setTimeout(r, ms));
const chartEl = () => document.getElementById('chart');
const W = () => layer().clientWidth, H = () => layer().clientHeight;

// Var en spelare står: avatar, huvud, händer och stapelns höjd
function geo(id) {
  const A = avEl(id);
  if (!A) return null;
  const a = rel(A), Hd = headOf(id), h = rel(Hd);
  const bar = colEl(id)?.querySelector('.sbar');
  const full = !A.classList.contains('head-only');
  const figTop = a.y + a.h - a.w * 0.8;
  return {
    A, a, h, Hd, full,
    c: { x: a.x + a.w / 2, y: a.y + a.h / 2 },
    hc: { x: h.x + h.w / 2, y: h.y + h.h / 2 },
    hand: side => full ? { x: a.x + a.w * (side > 0 ? 0.88 : 0.12), y: figTop + a.w * 0.42 } : { x: a.x + a.w * (side > 0 ? 1 : 0), y: a.y + a.h * 0.7 },
    feet: { x: a.x + a.w / 2, y: a.y + a.h },
    barH: bar?.offsetHeight || 80,
  };
}
// Åt vilket håll mitten av diagrammet ligger från en spelare
const toCenter = g => (g.c.x > W() / 2 ? -1 : 1);

// Bag-slumpning: alla varianter körs innan någon upprepas
const bags = {}, last = {};
function pick(key, list) {
  let b = bags[key];
  if (!b || !b.length || !b.every(x => list.includes(x))) {
    b = bags[key] = list.filter(x => x !== last[key]).sort(() => Math.random() - 0.5);
    if (last[key] && list.includes(last[key])) b.unshift(last[key]);
  }
  const x = b.pop();
  last[key] = x;
  return x;
}

/* ---------- Gemensamma effekter ---------- */
function prop(html, x, y, w, ms, cls = '') {
  const d = spawn(html, 'prop ' + cls, x, y, ms);
  d.style.width = w + 'px';
  return d;
}
function shake(big) { once(chartEl(), big ? 'fx-shake-big' : 'fx-shake', big ? 900 : 600); }
function flash(color = '#fff') {
  const f = spawn('', 'flash', 0, 0, 320);
  f.style.width = W() + 'px'; f.style.height = H() + 'px'; f.style.background = color;
}
function pow(word, x, y, size) {
  const p = spawn(`<span>${word}</span>`, 'pow2', x, y, 1400);
  p.style.fontSize = Math.max(30, Math.min(86, size)) + 'px';
  return p;
}
function word(text, x, y, size, cls = 'say') {
  const p = spawn(text, cls, x, y, 1500);
  p.style.fontSize = Math.max(16, size) + 'px';
  return p;
}
function stars(x, y, r, n = 7) {
  for (let i = 0; i < n; i++) {
    const st = spawn('★', 'star', x, y, 2200);
    st.style.setProperty('--a', (i * 360 / n) + 'deg');
    st.style.setProperty('--rad', Math.max(30, r) + 'px');
    st.style.animationDuration = '2.2s';
  }
}
function puff(x, y, size, n = 5, color) {
  for (let i = 0; i < n; i++) {
    const d = spawn('', 'puff', x + rand(-size, size) * 0.5, y + rand(-size, size) * 0.2, 1300);
    d.style.width = d.style.height = rand(size * 0.4, size * 0.8) + 'px';
    if (color) d.style.background = color;
    d.style.setProperty('--dx', rand(-size, size) + 'px');
    d.style.setProperty('--dy', rand(-size * 1.2, -size * 0.3) + 'px');
    d.style.animationDelay = rand(0, 0.2) + 's';
  }
}
function plaster(id, delay) {
  setTimeout(() => {
    const av = avEl(id);
    if (!av) return;
    const pl = document.createElement('div');
    pl.className = 'plaster';
    pl.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><g transform="rotate(-30 30 30)"><rect x="4" y="22" width="52" height="16" rx="8" fill="#f3d3b0" stroke="#b88b5e" stroke-width="2"/><rect x="22" y="22" width="16" height="16" fill="#e8bf94"/></g><g transform="rotate(40 30 30)"><rect x="4" y="22" width="52" height="16" rx="8" fill="#f3d3b0" stroke="#b88b5e" stroke-width="2"/><rect x="22" y="22" width="16" height="16" fill="#e8bf94"/></g></svg>`;
    av.append(pl);
    setTimeout(() => pl.remove(), 9000);
  }, delay);
}
// Flyger ett element längs en båge från P0 till P2
function arc(el, P0, P2, ms, { lift = 120, spin = 0, scale = [1, 1] } = {}) {
  const C = { x: (P0.x + P2.x) / 2, y: Math.min(P0.y, P2.y) - lift };
  return new Promise(res => {
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), u = 1 - k;
      el.style.left = (u * u * P0.x + 2 * u * k * C.x + k * k * P2.x) + 'px';
      el.style.top = (u * u * P0.y + 2 * u * k * C.y + k * k * P2.y) + 'px';
      el.style.transform = `rotate(${spin * k}deg) scale(${scale[0] + (scale[1] - scale[0]) * k})`;
      if (k < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
// En pose på avataren (armar, huvud) via CSS-klass
function pose(id, cls, ms) { once(avEl(id), cls, ms); }

// Ledaren åker av stapeln, ligger knockad en stund och reser sig med ett plåster
function knockOut(id, kind = 'pancake', { dir, char = false, power = 1 } = {}) {
  const g = geo(id);
  if (!g) return;
  const d = dir || toCenter(g), w = g.a.w, fall = g.barH + 4;
  const dx = d * w * 0.5;
  const lie = `translate(${dx}px, ${fall}px) rotate(${d * 90}deg)`;
  const intro = {
    pancake: [{ transform: 'none' }, { transform: 'scale(1.7,.22)', offset: 0.06 }, { transform: 'scale(1.5,.3)', offset: 0.16 },
      { transform: `translateY(-50%) rotate(${d * 140}deg) scale(.9,1.1)`, offset: 0.28 }],
    fling: [{ transform: 'none' }, { transform: `translate(${-d * 8}px,0) scale(1.25,.75)`, offset: 0.04 },
      { transform: `translate(${d * w * 0.6 * power}px,${-g.a.h * 1.3 * power}px) rotate(${d * 420}deg)`, offset: 0.18 },
      { transform: `translate(${d * w * 0.8 * power}px,${-g.a.h * 0.5 * power}px) rotate(${d * 700}deg)`, offset: 0.28 }],
    slip: [{ transform: 'none' }, { transform: `translateY(-25%) rotate(${-d * 25}deg)`, offset: 0.06 },
      { transform: `translateY(-70%) rotate(${-d * 170}deg)`, offset: 0.18 }, { transform: `translateY(-30%) rotate(${-d * 260}deg)`, offset: 0.28 }],
    shock: [{ transform: 'none' }, { transform: 'scale(1.1) translateX(-5%)', offset: 0.03 }, { transform: 'scale(1.1) translateX(5%)', offset: 0.06 },
      { transform: 'scale(1.1) translateX(-5%)', offset: 0.09 }, { transform: 'scale(1.1) translateX(5%)', offset: 0.12 },
      { transform: `translateY(-35%) rotate(${d * 70}deg)`, offset: 0.28 }],
  }[kind];
  const frames = [...intro,
    { transform: lie, offset: 0.4 },
    { transform: `translate(${dx}px, ${fall - 16}px) rotate(${d * 82}deg)`, offset: 0.45 },
    { transform: lie, offset: 0.5 },
    { transform: lie, offset: 0.8 },
    { transform: `translateY(-22%) rotate(${-d * 10}deg)`, offset: 0.92 },
    { transform: 'none' }];
  g.A.animate(frames, { duration: 3400, easing: 'cubic-bezier(.45,0,.35,1)' });
  if (char) {
    once(g.A, 'fx-char', 3600);
    puff(g.hc.x, g.h.y, w * 0.6, 6, '#555b6e');
  }
  setTimeout(() => {
    const ko = spawn('K.O.', 'ko', g.c.x + dx * 1.4, g.feet.y + g.barH * 0.45, 1500);
    ko.style.fontSize = Math.max(18, w * 0.25) + 'px';
  }, 1500);
  plaster(id, 3450);
}

/* ================= FÖRLORARANIMATIONER ================= */
const ATTACKS = {
  // 1. Gummiarmen med klubban
  arm(att, vic, impact) {
    return new Promise(res => { fx.bonk(att, vic, { onImpact: impact }); setTimeout(res, 2300); });
  },

  // 2. Röd knapp och atombomb
  async nuke(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const dir = V.c.x >= A.c.x ? 1 : -1, s = Math.max(56, A.a.w * 0.5);
    const bx = A.c.x + dir * A.a.w * 0.62, by = A.feet.y - s * 0.4;
    const btn = prop(P.BUTTON, bx, by, s, 2000, 'c btn');
    btn.animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    word('!', A.c.x, A.a.y - 8, A.a.w * 0.45, 'exclaim');
    await wait(520);
    pose(att, 'fx-press', 700);
    await wait(260);
    btn.classList.add('pressed');
    word('KLICK', bx, by - s * 0.5, s * 0.32);
    const siren = spawn('', 'siren', 0, 0, 1300);
    siren.style.width = W() + 'px'; siren.style.height = H() + 'px';
    const bw = Math.max(46, V.h.w * 0.6);
    const bomb = prop(P.BOMB, V.hc.x, -bw * 2.2, bw, 1400, 'cb');
    pose(vic, 'fx-lookup', 1300);
    await bomb.animate([{ top: -bw * 0.5 + 'px' }, { top: V.h.y + V.h.h * 0.3 + 'px' }], { duration: 1000, easing: 'cubic-bezier(.55,0,1,.6)', fill: 'forwards' }).finished;
    bomb.remove();
    impact();
    flash(); setTimeout(() => flash('#ffd27a'), 150);
    shake(true);
    const mw = Math.max(170, V.a.w * 2.6);
    const m = prop(P.MUSHROOM, V.hc.x, V.feet.y + 6, mw, 2600, 'mush');
    m.animate([{ transform: 'scale(.05)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.25 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.6 }, { transform: 'scale(1.15) translateY(-12%)', opacity: 0 }],
      { duration: 2600, easing: 'ease-out', fill: 'forwards' });
    pow('KA-BOOOOM!', V.hc.x, V.feet.y - mw * 1.0, V.a.w * 0.6);
    knockOut(vic, 'fling', { char: true, power: 1.2 });
    await wait(1500);
  },

  // 3. Fjärrstyrd bulldozer
  async dozer(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const side = A.c.x <= W() / 2 ? 1 : -1;
    const hand = A.hand(side);
    const rc = prop(P.REMOTE, hand.x, hand.y, Math.max(26, A.a.w * 0.24), 3200, 'c remote');
    rc.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.3)' }, { transform: 'none' }], { duration: 300 });
    pose(att, 'fx-wiggle', 2600);
    await wait(400);
    const from = V.c.x > W() / 2 ? 1 : -1; // kommer från närmaste kanten och knuffar in mot mitten
    const dw = Math.max(260, V.a.w * 2.9);
    const ground = H() - 4;
    const dz = prop(`<div class="${from > 0 ? 'flipx' : ''}">${P.DOZER}</div>`, from > 0 ? W() + dw : -dw, ground, dw, 3800, 'cb dozer');
    const hitX = V.c.x + from * (V.a.w * 0.35 + dw * 0.45);
    await dz.animate([{ left: (from > 0 ? W() + dw : -dw) + 'px' }, { left: hitX + 'px' }], { duration: 1300, easing: 'cubic-bezier(.5,0,.9,.7)', fill: 'forwards' }).finished;
    impact();
    shake(true);
    pow('KRASCH!', V.hc.x, V.h.y, V.a.w * 0.6);
    puff(hitX - from * dw * 0.4, ground - 20, dw * 0.35, 8, '#b9a27a');
    colEl(vic)?.querySelector('.sbar')?.animate([{ transform: 'none' }, { transform: `rotate(${-from * 16}deg)` }, { transform: `rotate(${from * 6}deg)` }, { transform: `rotate(${-from * 3}deg)` }, { transform: 'none' }], { duration: 800, easing: 'ease-out' });
    knockOut(vic, 'fling', { dir: -from });
    await dz.animate([{ left: hitX + 'px' }, { left: (hitX - from * 30) + 'px', offset: 0.15 }, { left: (from > 0 ? W() + dw : -dw) + 'px' }], { duration: 1400, delay: 500, easing: 'ease-in', fill: 'forwards' }).finished;
  },

  // 4. Rivningskula
  async wreck(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const dir = V.c.x >= A.c.x ? 1 : -1, s = Math.max(40, A.a.w * 0.36);
    const lv = prop(P.LEVER, A.c.x + dir * A.a.w * 0.6, A.feet.y - s * 0.6, s, 2600, 'c lever');
    pose(att, 'fx-press', 700);
    await wait(250);
    lv.querySelector('.stick').animate([{ transform: 'rotate(-35deg)' }, { transform: 'rotate(40deg)' }], { duration: 250, fill: 'forwards' });
    const d = toCenter(V);
    const pivotY = -Math.max(140, V.a.h * 0.9);
    const len = V.hc.y - pivotY, br = Math.max(34, V.h.w * 0.55);
    const wr = spawn(`<div class="chain" style="height:${len}px"></div><div class="wball" style="top:${len - br}px;left:${-br}px;width:${br * 2}px;height:${br * 2}px"></div>`, 'wreck', V.hc.x, pivotY, 3200);
    const swing = wr.animate([
      { transform: `rotate(${-d * 80}deg)`, opacity: 0 }, { transform: `rotate(${-d * 70}deg)`, opacity: 1, offset: 0.1 },
      { transform: 'rotate(0deg)', offset: 0.55, easing: 'ease-out' }, { transform: `rotate(${d * 26}deg)`, offset: 0.72, easing: 'ease-in-out' },
      { transform: `rotate(${-d * 8}deg)`, offset: 0.88 }, { transform: 'rotate(0deg)' }], { duration: 1900, easing: 'ease-in', fill: 'forwards' });
    await wait(1900 * 0.55);
    impact();
    shake(true);
    pow('KABLAM!', V.hc.x, V.h.y, V.a.w * 0.6);
    stars(V.hc.x, V.hc.y, V.h.w * 0.6);
    knockOut(vic, 'fling', { dir: d, power: 1.3 });
    await swing.finished;
    await wr.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-len - 200}px)` }], { duration: 500, easing: 'ease-in', fill: 'forwards' }).finished;
  },

  // 5. Städ från himlen
  async anvil(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    pose(att, 'fx-point-up', 1800);
    word('Titta upp!', A.c.x, A.a.y - 6, A.a.w * 0.18);
    const aw = Math.max(80, V.a.w * 1.05);
    const sh = spawn('', 'shadow', V.hc.x, V.h.y - 4, 1300);
    sh.style.width = aw + 'px';
    await wait(500);
    word('fiiiiuuuu…', V.hc.x + aw * 0.6, V.h.y - aw * 1.1, V.a.w * 0.16);
    pose(vic, 'fx-lookup', 900);
    const an = prop(P.ANVIL, V.hc.x, -aw, aw, 3200, 'cb');
    await an.animate([{ top: -aw * 0.2 + 'px' }, { top: V.h.y + 'px' }], { duration: 800, easing: 'cubic-bezier(.6,0,1,.7)', fill: 'forwards' }).finished;
    impact();
    shake(true);
    pow('KLONK!', V.hc.x, V.h.y - aw * 0.4, V.a.w * 0.6);
    const squashTop = V.feet.y - V.a.h * 0.22;
    an.animate([{ top: V.h.y + 'px' }, { top: squashTop + 'px', offset: 0.1 }, { top: squashTop + 'px', offset: 0.55 },
      { top: squashTop - 30 + 'px', transform: `rotate(${toCenter(V) * 30}deg)`, offset: 0.7, opacity: 1 },
      { top: V.feet.y + V.barH + 'px', left: V.hc.x - toCenter(V) * aw + 'px', transform: `rotate(${toCenter(V) * -80}deg)`, opacity: 0 }],
    { duration: 2200, easing: 'ease-in', fill: 'forwards' });
    V.A.animate([{ transform: 'none' }, { transform: 'scale(1.6,.2)', offset: 0.08 }, { transform: 'scale(1.6,.2)', offset: 0.5 },
      { transform: 'scale(.8,1.45)', offset: 0.62 }, { transform: 'scale(1.15,.9)', offset: 0.74 }, { transform: 'scale(.95,1.05)', offset: 0.86 }, { transform: 'none' }],
    { duration: 2400, easing: 'ease-out' });
    setTimeout(() => stars(V.hc.x, V.h.y, V.h.w * 0.6), 1300);
    plaster(vic, 2400);
    await wait(2000);
  },

  // 6. UFO som rövar bort ledaren
  async ufo(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    pose(att, 'wave', 2600);
    word('Hämta!', A.c.x, A.a.y - 6, A.a.w * 0.18);
    const uw = Math.max(130, V.a.w * 1.5);
    const from = V.c.x > W() / 2 ? 1 : -1;
    const top = Math.max(-uw * 0.2, V.a.y - V.a.h * 0.9);
    const u = prop(P.UFO, 0, 0, uw, 4400, 'c ufo');
    await arc(u, { x: from > 0 ? W() + uw : -uw, y: -uw }, { x: V.hc.x, y: top }, 900, { lift: 40 });
    const beam = spawn('', 'beam', V.hc.x, top + uw * 0.2, 1700);
    beam.style.width = V.a.w * 1.7 + 'px';
    beam.style.height = (V.feet.y - top - uw * 0.2) + 'px';
    impact();
    pow('BZZZT!', V.hc.x + from * uw * 0.7, top + uw * 0.5, V.a.w * 0.45);
    const up = V.A.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-8%) rotate(-10deg)', offset: 0.2 },
      { transform: `translateY(${-(V.feet.y - top - uw * 0.1)}px) rotate(540deg) scale(.15)`, opacity: 0.2 }], { duration: 1400, easing: 'ease-in', fill: 'forwards' });
    await up.finished;
    beam.remove();
    await arc(u, { x: V.hc.x, y: top }, { x: V.hc.x - from * W() * 0.6, y: -uw * 2.5 }, 600, { lift: 10, scale: [1, 0.3] });
    u.remove();
    await wait(500);
    up.cancel();
    V.A.animate([{ transform: `translateY(${-(V.feet.y + 160)}px) rotate(-200deg)` }, { transform: 'translateY(0) rotate(0)', offset: 0.45, easing: 'ease-out' },
      { transform: 'scale(1.5,.4)', offset: 0.55 }, { transform: 'scale(.9,1.2)', offset: 0.7 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in' });
    await wait(500);
    pow('PLOFS!', V.hc.x, V.h.y, V.a.w * 0.5);
    shake();
    puff(V.feet.x, V.feet.y, V.a.w * 0.6, 6, '#b9a27a');
    stars(V.hc.x, V.h.y + V.h.h * 0.2, V.h.w * 0.6);
    plaster(vic, 700);
    await wait(700);
  },

  // 7. Blixten
  async zap(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    pose(att, 'fx-cast', 2400);
    for (let i = 0; i < 2; i++) { const hd = A.hand(i ? 1 : -1); fx.confetti(hd.x, hd.y, 10); }
    const dim = spawn('', 'dim', 0, 0, 2600);
    dim.style.width = W() + 'px'; dim.style.height = H() + 'px';
    const cw = Math.max(110, V.a.w * 1.5);
    const cy = V.h.y - cw * 0.55;
    const cl = prop(P.STORM, V.hc.x, cy, cw, 2600, 'c storm');
    cl.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1 }, { transform: 'none' }], { duration: 500 });
    pose(vic, 'fx-lookup', 1200);
    await wait(900);
    const bolt = spawn(P.BOLT, 'bolt', V.hc.x, cy + cw * 0.15, 900);
    bolt.style.width = Math.max(30, V.h.w * 0.45) + 'px';
    bolt.style.height = (V.hc.y - cy - cw * 0.15) + 'px';
    flash('#dbe8ff'); setTimeout(() => flash('#dbe8ff'), 180); setTimeout(() => flash('#fff'), 360);
    impact();
    shake();
    once(V.A, 'fx-xray', 800);
    pow('BZZZAP!', V.hc.x + V.a.w * 0.6, V.h.y, V.a.w * 0.55);
    await wait(700);
    knockOut(vic, 'shock', { char: true });
    await wait(1500);
  },

  // 8. Jättefingret som knäpper iväg ledaren
  async flick(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const d = toCenter(V);
    pose(att, A.c.x < V.c.x ? 'fx-point-r' : 'fx-point-l', 2000);
    word('Den där!', A.c.x, A.a.y - 6, A.a.w * 0.18);
    const hw = Math.max(190, V.a.w * 2.4);
    const fromX = d > 0 ? -hw : W() + hw;
    const atX = V.hc.x - d * (V.h.w * 0.5 + hw * 0.5);
    const hand = prop(`<div class="${d > 0 ? '' : 'flipx'}">${P.HAND}</div>`, fromX, V.hc.y, hw, 3000, 'c hand');
    await hand.animate([{ left: fromX + 'px' }, { left: atX + 'px' }], { duration: 700, easing: 'cubic-bezier(.2,1.3,.5,1)', fill: 'forwards' }).finished;
    await wait(350);
    hand.classList.add('is-flicked');
    impact();
    shake();
    pow('SCHNIPP!', V.hc.x, V.h.y, V.a.w * 0.6);
    knockOut(vic, 'fling', { dir: d, power: 1.7 });
    await wait(400);
    await hand.animate([{ left: atX + 'px' }, { left: fromX + 'px' }], { duration: 600, easing: 'ease-in', fill: 'forwards' }).finished;
    await wait(800);
  },

  // 9. Kanonen
  async cannon(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const dir = V.c.x >= A.c.x ? 1 : -1, cw = Math.max(80, A.a.w * 0.8);
    const cx = A.c.x + dir * A.a.w * 0.7, cy = A.feet.y - cw * 0.35;
    const cn = prop(`<div class="${dir > 0 ? '' : 'flipx'}">${P.CANNON}</div>`, cx, cy, cw, 3400, 'c cannon');
    cn.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 350 });
    const spark = spawn('', 'spark', cx - dir * cw * 0.42, cy - cw * 0.22, 900);
    await wait(950);
    spark.remove();
    cn.animate([{ transform: 'none' }, { transform: `translateX(${-dir * 16}px) rotate(${-dir * 8}deg)` }, { transform: 'none' }], { duration: 400 });
    const mx = cx + dir * cw * 0.48, my = cy - cw * 0.12;
    puff(mx, my, cw * 0.5, 7, '#d6d9e2');
    word('BUM!', mx, my - cw * 0.3, cw * 0.3, 'exclaim');
    const ball = prop(P.BALL, mx, my, Math.max(26, V.h.w * 0.4), 1200, 'c');
    const dist = Math.abs(V.hc.x - mx);
    await arc(ball, { x: mx, y: my }, V.hc, Math.min(900, 380 + dist * 0.5), { lift: Math.max(120, dist * 0.35), spin: dir * 720 });
    ball.remove();
    impact();
    shake(true);
    pow('PANG!', V.hc.x, V.h.y, V.a.w * 0.6);
    knockOut(vic, 'fling', { dir: dir * (Math.abs(V.c.x + dir * 200 - W() / 2) < W() / 2 ? 1 : -1), power: 1.2 });
    await wait(1400);
  },

  // 10. Bananskalet
  async banana(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const dir = V.c.x >= A.c.x ? 1 : -1;
    pose(att, dir > 0 ? 'fx-throw-r' : 'fx-throw-l', 900);
    await wait(320);
    const hd = A.hand(dir);
    const peel = prop(P.BANANA, hd.x, hd.y, Math.max(40, V.a.w * 0.5), 3600, 'c');
    const dist = Math.abs(V.c.x - hd.x);
    await arc(peel, hd, { x: V.feet.x + dir * V.a.w * 0.1, y: V.feet.y - V.a.w * 0.12 }, Math.min(1000, 450 + dist * 0.5), { lift: Math.max(120, dist * 0.3), spin: dir * 1080 });
    word('hehe', A.c.x, A.a.y - 6, A.a.w * 0.18);
    pose(vic, 'fx-walk', 600);
    await wait(600);
    impact();
    pow('HOPPSAN!', V.hc.x, V.h.y, V.a.w * 0.5);
    knockOut(vic, 'slip');
    peel.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 2600, fill: 'forwards' });
    await wait(1700);
  },

  // 11. Gräddtårta i ansiktet
  async pie(att, vic, impact) {
    const A = geo(att), V = geo(vic);
    const dir = V.c.x >= A.c.x ? 1 : -1;
    pose(att, dir > 0 ? 'fx-throw-r' : 'fx-throw-l', 900);
    await wait(320);
    const hd = A.hand(dir);
    const pie = prop(P.PIE, hd.x, hd.y, Math.max(50, V.h.w * 0.8), 1600, 'c');
    const dist = Math.abs(V.hc.x - hd.x);
    await arc(pie, hd, V.hc, Math.min(1000, 420 + dist * 0.5), { lift: Math.max(100, dist * 0.3), spin: dir * 360, scale: [0.8, 1.3] });
    pie.remove();
    impact();
    pow('SPLAT!', V.hc.x, V.h.y, V.a.w * 0.55);
    const sp = document.createElement('div');
    sp.className = 'splat';
    sp.innerHTML = P.SPLAT + '<i></i><i></i><i></i>';
    V.Hd.append(sp);
    setTimeout(() => sp.classList.add('drip'), 1800);
    setTimeout(() => sp.remove(), 4200);
    V.A.animate([{ transform: 'none' }, { transform: `translateX(${dir * 10}%) rotate(${dir * 14}deg)`, offset: 0.1 },
      { transform: `rotate(${-dir * 8}deg)`, offset: 0.3 }, { transform: `rotate(${dir * 6}deg)`, offset: 0.5 }, { transform: `rotate(${-dir * 4}deg)`, offset: 0.7 }, { transform: 'none' }],
    { duration: 1800, easing: 'ease-in-out' });
    word('hahaha!', A.c.x, A.a.y - 6, A.a.w * 0.2);
    await wait(1800);
  },
};

export const ATTACK_NAMES = Object.keys(ATTACKS);

// onImpact körs i smällögonblicket (då stiger anfallarens stapel); den körs alltid till slut, även om något går fel
export function attack(att, vic, onImpact, name) {
  let done = false;
  const impact = () => { if (!done) { done = true; onImpact?.(); } };
  const safety = setTimeout(impact, 6000);
  if (reduced() || !geo(att) || !geo(vic)) { impact(); fx.crownDrop(att); return; }
  name = name || pick('attack', ATTACK_NAMES);
  Promise.resolve().then(() => ATTACKS[name](att, vic, impact))
    .catch(e => console.error('Animation', name, e))
    .finally(() => {
      impact();
      clearTimeout(safety);
      if (name !== 'arm') { pose(att, 'fx-cheer', 1400); fx.crownDrop(att); }
    });
}

/* ================= VINNARANIMATIONER ================= */
// body: kräver hel figur (armar), annars hoppas den över för spelare som bara visas med huvudet
const WINS = {
  hop: { small: true, run: id => fx.hop(id) },
  flip: { big: true, run: id => fx.flip(id) },

  dab: { small: true, body: true, async run(id) {
    const g = geo(id);
    const d = Math.random() < 0.5 ? 1 : -1;
    pose(id, d > 0 ? 'fx-dab-r' : 'fx-dab-l', 1700);
    await wait(250);
    word('DAB!', g.c.x + d * g.a.w * 0.7, g.a.y + g.a.h * 0.2, g.a.w * 0.3, 'exclaim');
    fx.confetti(g.c.x + d * g.a.w * 0.6, g.a.y + g.a.h * 0.25, 16);
  } },

  muscles: { small: true, body: true, async run(id) {
    const g = geo(id);
    pose(id, 'fx-flex', 1900);
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const m = spawn('💪', 'emoji', g.c.x + rand(-g.a.w, g.a.w) * 0.7, g.a.y + rand(0, g.a.h * 0.5), 1400);
        m.style.fontSize = g.a.w * 0.28 + 'px';
      }, i * 260);
    }
    word('STARK!', g.c.x, g.a.y - 6, g.a.w * 0.22, 'exclaim');
  } },

  shades: { small: true, async run(id) {
    const g = geo(id);
    const sw = g.h.w * 0.92;
    const s = prop(P.SHADES, g.hc.x, -sw, sw, 900, 'c');
    await s.animate([{ top: -sw + 'px', transform: 'rotate(-30deg)' }, { top: g.h.y + g.h.h * 0.42 + 'px', transform: 'rotate(0)' }], { duration: 750, easing: 'cubic-bezier(.3,1.3,.6,1)', fill: 'forwards' }).finished;
    s.remove();
    const on = document.createElement('div');
    on.className = 'shades-on';
    on.innerHTML = P.SHADES;
    avEl(id)?.append(on);
    pose(id, 'fx-cool', 2000);
    word('😎 COOL', g.c.x, g.a.y - 6, g.a.w * 0.2);
    setTimeout(() => on.classList.add('off'), 2100);
    setTimeout(() => on.remove(), 2500);
  } },

  tornado: { small: true, async run(id) {
    const g = geo(id);
    pose(id, 'fx-tornado', 2200);
    const sw = spawn('<i></i><i></i><i></i>', 'swirl', g.c.x, g.c.y, 1500);
    sw.style.width = g.a.w * 1.5 + 'px'; sw.style.height = g.a.h * 1.1 + 'px';
    await wait(1400);
    stars(g.hc.x, g.h.y, g.h.w * 0.5, 5);
  } },

  disco: { big: true, async run(id) {
    const g = geo(id);
    const bw = Math.max(60, g.a.w * 0.6);
    const by = Math.max(bw * 0.6, g.a.y - g.a.h * 0.45);
    const ball = spawn(`<div class="string"></div>${P.DISCO}`, 'discoball', g.c.x, by, 3600);
    ball.style.width = bw + 'px';
    ball.querySelector('.string').style.height = Math.max(0, by) + 'px';
    ball.animate([{ transform: `translateY(${-by - bw * 2}px)` }, { transform: 'none', offset: 0.18, easing: 'cubic-bezier(.3,1.4,.6,1)' }, { transform: 'none', offset: 0.85 }, { transform: `translateY(${-by - bw * 2}px)` }],
      { duration: 3600, easing: 'ease-in' });
    await wait(500);
    const lights = spawn('<div class="beams"></div><div class="dots"></div>', 'disco', 0, 0, 2800);
    lights.style.width = W() + 'px'; lights.style.height = H() + 'px';
    lights.style.setProperty('--bx', g.c.x + 'px'); lights.style.setProperty('--by', by + 'px');
    pose(id, 'fx-disco', 2800);
    word('DISCO!', g.c.x, by - bw * 0.7, bw * 0.4, 'exclaim');
  } },

  guitar: { big: true, body: true, async run(id) {
    const g = geo(id);
    const gt = document.createElement('div');
    gt.className = 'guitar';
    gt.innerHTML = P.GUITAR;
    avEl(id)?.append(gt);
    pose(id, 'fx-rock', 2600);
    const head = { x: g.a.x + g.a.w * 1.15, y: g.a.y + g.a.h * 0.55 };
    for (let i = 0; i < 9; i++) {
      setTimeout(() => {
        const n = spawn(i % 2 ? '♪' : '♫', 'note', g.c.x + rand(-0.2, 0.6) * g.a.w, g.a.y + g.a.h * 0.5, 1600);
        n.style.fontSize = g.a.w * rand(0.18, 0.3) + 'px';
        n.style.setProperty('--dx', rand(-80, 80) + 'px');
      }, i * 230);
    }
    setTimeout(() => {
      for (let i = 0; i < 3; i++) {
        const f = prop(P.FLAME, head.x + i * g.a.w * 0.1, head.y, g.a.w * 0.28, 1300, 'cb flame');
        f.style.animationDelay = i * 0.12 + 's';
      }
      word('SOLO!', g.c.x, g.a.y - 6, g.a.w * 0.24, 'exclaim');
    }, 600);
    setTimeout(() => gt.remove(), 2700);
  } },

  jetpack: { big: true, async run(id) {
    const g = geo(id);
    const fl = document.createElement('div');
    fl.className = 'jet';
    fl.innerHTML = P.FLAME + P.FLAME;
    avEl(id)?.append(fl);
    const up = Math.min(g.a.y + g.a.h * 0.6, H() * 0.75);
    avEl(id)?.animate([{ transform: 'none' }, { transform: 'scale(1.15,.85)', offset: 0.1 }, { transform: `translateY(${-up}px) rotate(-12deg)`, offset: 0.35, easing: 'ease-in-out' },
      { transform: `translateY(${-up * 0.9}px) rotate(370deg)`, offset: 0.55 }, { transform: `translateY(${-up}px) rotate(352deg)`, offset: 0.68, easing: 'ease-in' },
      { transform: 'translateY(0) rotate(360deg) scale(1.2,.8)', offset: 0.9 }, { transform: 'rotate(360deg)' }], { duration: 2800, easing: 'ease-out' });
    const trail = setInterval(() => { const a = avEl(id); if (!a) return; const r = rel(a); puff(r.x + r.w / 2, r.y + r.h, r.w * 0.3, 2, '#e8e2d0'); }, 110);
    setTimeout(() => clearInterval(trail), 2300);
    word('WHOOOSH!', g.c.x, g.a.y - up * 0.6, g.a.w * 0.24, 'exclaim');
    setTimeout(() => fl.remove(), 2600);
    await wait(2500);
    puff(g.feet.x, g.feet.y, g.a.w * 0.6, 6, '#b9a27a');
  } },

  breakdance: { big: true, async run(id) {
    const g = geo(id);
    pose(id, 'fx-headspin', 2600);
    const sw = spawn('<i></i><i></i><i></i>', 'swirl low', g.c.x, g.a.y + g.a.h * 0.45, 1700);
    sw.style.width = g.a.w * 1.6 + 'px'; sw.style.height = g.a.h * 0.6 + 'px';
    sw.style.animationDelay = '.5s';
    word('BREAKDANCE!', g.c.x, g.a.y - 6, g.a.w * 0.2, 'exclaim');
  } },

  champagne: { big: true, async run(id) {
    const g = geo(id);
    const d = g.c.x > W() / 2 ? -1 : 1;
    const bt = document.createElement('div');
    bt.className = 'bottle ' + (d > 0 ? 'r' : 'l');
    bt.innerHTML = P.BOTTLE;
    avEl(id)?.append(bt);
    pose(id, 'fx-shake-bottle', 900);
    await wait(900);
    const mouth = { x: g.c.x + d * g.a.w * 0.62, y: g.a.y + g.a.h * 0.28 };
    word('POP!', mouth.x, mouth.y - 20, g.a.w * 0.26, 'exclaim');
    const cork = prop(P.CORK, mouth.x, mouth.y, Math.max(14, g.a.w * 0.12), 1200, 'c');
    arc(cork, mouth, { x: mouth.x + d * 160, y: -120 }, 900, { lift: 260, spin: 900 });
    for (let i = 0; i < 70; i++) {
      const f = spawn('', 'foam', mouth.x, mouth.y, 1600);
      const ang = (-70 + rand(-25, 25)) * Math.PI / 180, sp = rand(120, 360);
      f.style.setProperty('--dx', d * Math.cos(ang) * sp + 'px');
      f.style.setProperty('--dy', Math.sin(ang) * sp + 'px');
      f.style.animationDelay = rand(0, 0.9) + 's';
      f.style.width = f.style.height = rand(6, 14) + 'px';
    }
    pose(id, 'fx-cheer', 1400);
    setTimeout(() => bt.remove(), 2200);
  } },

  fireworks: { big: true, async run(id) {
    const g = geo(id);
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const to = { x: g.c.x + rand(-1.6, 1.6) * g.a.w, y: Math.max(30, g.a.y - rand(0.4, 1.1) * g.a.h) };
        const r = spawn('', 'rocket', g.hc.x, g.a.y, 900);
        arc(r, { x: g.hc.x, y: g.a.y }, to, 600, { lift: 20 }).then(() => {
          r.remove();
          fx.confetti(to.x, to.y, 40);
          const b = spawn('', 'burst', to.x, to.y, 700);
          b.style.width = b.style.height = g.a.w * 1.2 + 'px';
          b.style.setProperty('--col', ['#FFE46B', '#ff5d8f', '#5CC97B', '#4FB3BF'][i]);
        });
      }, i * 380);
    }
    pose(id, 'fx-cheer', 1400);
    word('JIPPII!', g.c.x, g.a.y - 6, g.a.w * 0.24, 'exclaim');
  } },
};

export const WIN_NAMES = Object.keys(WINS);

export function winFx(id, pts, name) {
  if (reduced()) return;
  const g = geo(id);
  if (!g) return;
  if (!name) {
    const list = WIN_NAMES.filter(n => (pts >= 2 ? WINS[n].big : WINS[n].small) && (g.full || !WINS[n].body));
    name = pick(pts >= 2 ? 'big' + g.full : 'small' + g.full, list);
  }
  Promise.resolve().then(() => WINS[name].run(id)).catch(e => console.error('Animation', name, e));
}
