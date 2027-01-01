// Randomizer: ett lyckohjul med alla svenska bokstäver.
// Samma bokstav kan bara komma en gång per spel. Bokstäverna göms när hjulet snurrar,
// och bokstaven visas först när hjulet stannat och nedräkningen 3, 2, 1 är klar.
import { state, LETTERS, freshWheel } from './state.js?v=20270101224353';
import { $, randomInt } from './utils.js?v=20270101224353';
import { render, show, hide } from './ui.js?v=20270101224353';
import { confetti, reduced } from './fx.js?v=20270101224353';

const N = LETTERS.length;
const SLICE = 360 / N;
const COLORS = ['#2456E6', '#C92A63', '#0E7A55', '#6A3FC8'];

// idle = redo, spin = snurrar, count = räknar ner, shown = bokstaven visas
let phase = 'idle';
let angle = 0;
let clock = null; // timern som går medan bokstaven visas
let run = 0; // höjs när ett snurr avbryts, så att gamla timers inte gör något

const busy = () => phase === 'spin' || phase === 'count';
const wait = ms => new Promise(ok => setTimeout(ok, ms));

/* ---------- Rita hjulet ---------- */
const point = (deg, r) => {
  const a = (deg - 90) * Math.PI / 180;
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};
const slicePath = i =>
  `M0 0 L${point((i - .5) * SLICE, 96)} A96 96 0 0 1 ${point((i + .5) * SLICE, 96)}Z`;
// Sista fältet får en egen färg i ordningen så att det inte blir likadant som det första bredvid
const color = i => COLORS[i === N - 1 ? 1 : i % COLORS.length];

function draw() {
  if ($('wheelSvg').childElementCount) return;
  $('wheelSvg').innerHTML = `
    <g id="wheelColors">${LETTERS.map((_, i) => `<path d="${slicePath(i)}" fill="${color(i)}"/>`).join('')}</g>
    <g id="wheelLetters">${LETTERS.map((l, i) => `<g data-l="${l}"><path d="${slicePath(i)}"/><text transform="rotate(${i * SLICE}) translate(0 -78)">${l}</text></g>`).join('')}</g>
    <circle r="96"/>`;
}

function turn(deg) {
  angle = deg;
  $('wheelSvg').style.transform = `rotate(${deg}deg)`;
}

export function renderWheel() {
  draw();
  const W = state.W, last = W.used.at(-1), full = W.used.length === N;
  $('wheel').classList.toggle('blank', busy());
  $('wheelLetters').querySelectorAll('g').forEach(g => g.classList.toggle('used', W.used.includes(g.dataset.l)));

  $('hub').textContent = !W.active ? 'Starta' : busy() ? '' : full ? 'Slut' : 'Snurra';
  $('hub').setAttribute('aria-label', !W.active ? 'Starta spelet' : busy() ? 'Hjulet snurrar' : full ? 'Alla bokstäver är dragna' : 'Snurra hjulet');
  $('hub').disabled = busy() || full;

  $('roundLbl').textContent = !W.active ? 'Nytt spel' : busy() ? `Bokstav ${W.used.length + 1} av ${N}` : W.used.length ? `Bokstav ${W.used.length} av ${N}` : 'Spelet är igång';
  $('catName').textContent = !W.active ? `${N} bokstäver` : busy() ? '?' : last || 'Snurra hjulet';
  $('hist').innerHTML = !W.active ? '<span class="muted">Tryck på Starta i mitten av hjulet</span>'
    : full ? '<span class="muted">Alla bokstäver är dragna. Börja om under kugghjulet.</span>'
      : '';
  $('gear').disabled = busy();
}

/* ---------- Dra en bokstav ---------- */
// Ren slump ger ofta grannar på hjulet, och det känns inte slumpmässigt. Därför sprids dragen:
// minst fyra steg från förra bokstaven, och helst inte fler än tre dragna bredvid varandra.
// När det finns för få bokstäver kvar släpps reglerna, så att ingen kan räkna ut nästa.
const MIN_STEPS = 4, MAX_RUN = 3, MIN_CHOICES = 5;

export function pickLetter(used) {
  const at = l => LETTERS.indexOf(l);
  const taken = new Set(used.map(at));
  const left = LETTERS.filter(l => !used.includes(l));
  const steps = l => { const d = Math.abs(at(l) - at(used.at(-1))); return Math.min(d, N - d); };
  const run = l => {
    let n = 1;
    for (const way of [1, -1]) for (let i = at(l) + way; taken.has((i + N) % N) && n < N; i += way) n++;
    return n;
  };
  const far = used.length ? left.filter(l => steps(l) >= MIN_STEPS) : left;
  const spread = far.filter(l => run(l) <= MAX_RUN);
  const from = [spread, far, left].find(a => a.length >= MIN_CHOICES) || left;
  return from[randomInt(from.length)];
}

/* ---------- Snurra ---------- */
export function pressHub() {
  if (busy() || phase === 'shown') return;
  if (!state.W.active) {
    state.W = { ...freshWheel(), active: true, timer: timer() };
    render();
    $('hub').focus();
    return;
  }
  spin();
}

async function spin() {
  const letter = pickLetter(state.W.used);
  if (!letter) return;
  const me = ++run;
  phase = 'spin';
  render();

  await rotateTo(LETTERS.indexOf(letter), me);
  if (me !== run) return;
  await wait(600);
  if (me !== run) return;

  phase = 'count';
  $('reveal').className = 'on';
  for (const n of [3, 2, 1]) {
    $('revealBox').innerHTML = `<div class="count">${n}</div>`;
    await wait(1000);
    if (me !== run) return;
  }

  phase = 'shown';
  state.W.used.push(letter);
  render();
  $('reveal').className = timer() ? 'on done timed' : 'on done';
  $('revealBox').innerHTML = `<div class="letter">${letter}</div>`;
  puff();
  $('revealClose').focus();
  if (timer()) startTimer(timer(), me);
}

/* ---------- Timer ---------- */
const timer = () => state.W.timer || 0;
const clockText = s => (s < 60 ? String(s) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);

export const wheelStarted = () => state.W.active;

// Valet av timer visas under kugghjulet
const TIMES = [[0, 'Av'], [10, '10 s'], [20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '1 min']];
export function timerPicker() {
  const own = TIMES.some(([s]) => s === timer()) ? '' : timer();
  return `<div id="timerPick" role="group" aria-labelledby="timerLbl"><h3 id="timerLbl">Timer</h3>
    <div class="times">${TIMES.map(([s, l]) => `<button data-t="${s}" aria-pressed="${s === timer()}">${l}</button>`).join('')}</div>
    <label for="timerOwn">Egen tid i sekunder</label>
    <input id="timerOwn" type="number" inputmode="numeric" min="1" max="600" placeholder="t.ex. 25" value="${own}"></div>`;
}

export function setTimer(s) {
  if (busy()) return;
  state.W.timer = Math.min(600, Math.max(0, Math.round(s) || 0));
  render();
}

// Tiden visas direkt men börjar gå först 1 sekund efter att bokstaven blivit synlig
async function startTimer(seconds, me) {
  $('countdown').textContent = clockText(seconds);
  await wait(1000);
  if (me !== run) return;
  const end = performance.now() + seconds * 1000;
  clock = setInterval(() => {
    const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
    $('countdown').textContent = left ? clockText(left) : 'Tiden är slut!';
    $('countdown').classList.toggle('last', left > 0 && left <= 5);
    if (left) return;
    clearInterval(clock);
    $('reveal').className = 'on done timed timeup';
  }, 50);
}

function clearReveal() {
  run++;
  clearInterval(clock);
  phase = 'idle';
  $('reveal').className = '';
  $('revealBox').innerHTML = '';
  $('countdown').textContent = '';
  $('countdown').className = '';
}

// Snurrar tills bokstaven med nummer i står under pilen, någonstans inom sitt fält
function rotateTo(i, me) {
  const from = angle % 360;
  const stop = -i * SLICE + (Math.random() - .5) * SLICE * .7;
  const turns = reduced() ? 2 : 7 + randomInt(3);
  const to = from + turns * 360 + (((stop - from) % 360) + 360) % 360;
  const ms = reduced() ? 2500 : 5500 + Math.random() * 1500;
  const start = performance.now();
  let shifted = false;
  return new Promise(ok => {
    const step = now => {
      if (me !== run) return ok();
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      turn(from + (to - from) * (1 - (1 - t) ** 3.2));
      // Färgerna byter plats i farten, så att ingen kan räkna ut bokstaven från färgerna
      if (!shifted && t > .1) {
        shifted = true;
        $('wheelColors').setAttribute('transform', `rotate(${randomInt(N) * SLICE})`);
      }
      if (t < 1) requestAnimationFrame(step); else ok();
    };
    requestAnimationFrame(step);
  });
}

function puff() {
  if (reduced()) return;
  const box = $('revealBox');
  for (let i = 0; i < 16; i++) {
    const d = document.createElement('div');
    d.className = 'smoke';
    d.style.setProperty('--a', `${i * 22.5}deg`);
    d.style.setProperty('--d', `${22 + Math.random() * 16}vmin`);
    box.append(d);
    setTimeout(() => d.remove(), 1300);
  }
  confetti(box.clientWidth / 2, box.clientHeight / 2, 60, box);
}

export function closeReveal() {
  if (phase !== 'shown') return;
  clearReveal();
  render();
  $('hub').focus();
}

// Klick var som helst stänger bokstaven, men inte medan timern går (då gäller bara knappen)
export function clickReveal(e) {
  const running = $('reveal').classList.contains('timed') && !$('reveal').classList.contains('timeup');
  if (e.target !== $('revealClose') && !running) closeReveal();
}

// När man lämnar hjulet mitt i ett snurr räknas inte den bokstaven, eftersom ingen har sett den
export function stopWheel() {
  clearReveal();
}

/* ---------- Avsluta spelet ---------- */
export function askEndWheel() {
  show(`<h2>Avsluta spelet?</h2><div class="sub">Då nollställs bokstäverna, och alla ${N} kan komma igen i nästa spel.</div>
  <div class="row"><button data-act="close">Fortsätt spela</button><button class="primary" data-act="endWheel">Avsluta spelet</button></div>`);
}

export function endWheel() {
  stopWheel();
  state.W = { ...freshWheel(), timer: timer() };
  hide(); render();
  $('hub').focus();
}
