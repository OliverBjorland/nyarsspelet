// Musikquiz: spelarna går med via QR-kod, tar en selfie och buzzar med en röd knapp i mobilen.
// Spelledarens skärm visar vem som svarar, poängknapparna och ett stapeldiagram med avatarer.
// Staplarna ligger i fast ordning (den ordning man gick med i).
import { state, MAX_PLAYERS, freshBuzz, freshQuiz } from './state.js?v=20270101225004';
import { $, esc, pop, leaderScore, faceKey, setHTML } from './utils.js?v=20270101225004';
import { render, renderSoon, show, hide, box, isOpen, overlay } from './ui.js?v=20270101225004';
import { startHost, joinUrl, netStatus, isOnline, send, kick, onPhone } from './host.js?v=20270101225004';
import { avatarHTML, PALETTE } from './avatar.js?v=20270101225004';
import { renderChart, clearChart } from './chart.js?v=20270101225004';
import * as fx from './fx.js?v=20270101225004';
import { setupMind } from './mind.js?v=20270101225004';
import { setupSolo, namesSolo } from './solo.js?v=20270101225004';
import { attack, winFx } from './show.js?v=20270101225004';

const Q = () => state.Q;
// Under en omkörning visas anfallarens gamla poäng och den gamla ledaren tills klubban slår
const hold = {};
let holdLeader = null;
const player = id => Q().p.find(p => p.id === id);

/* ---------- Nätverk ---------- */
export function initNetwork() {
  startHost({
    // En mobil har anslutit. Har den ett namn är den med som spelare, annars väljer den lag eller skriver sitt namn.
    onHello(id, { name, face, fresh }) {
      let p = player(id);
      // Borttagen medan mobilen var utan kontakt: den kommer inte tillbaka förrän personen själv trycker Gå med
      const out = Q().out ||= [];
      if (fresh) Q().out = out.filter(x => x !== id);
      else if (name && !p && out.includes(id)) { kick(id); name = ''; }
      if (name) {
        if (!p && Q().p.length < MAX_PLAYERS) {
          const cn = Q().cn = (Q().cn || 0) + 1;
          p = { id, n: name, s: 0, face: null, c: PALETTE[(cn - 1) % PALETTE.length] };
          Q().p.push(p);
        }
        if (p) {
          p.n = name;
          if (!face) p.face = null; else if (face !== faceKey(p.face)) send(id, { t: 'face?' });
        }
      }
      renderSoon(refreshPlayers);
    },
    onStatus: () => renderSoon(),
    onTaken() {
      show('<h2>Spelhubben är öppen i en annan flik</h2><div class="row"><button class="primary" data-act="takeOver">Spela här i stället</button></div>');
      overlay().dataset.lock = 1;
    },
  });
}
// Selfien: en liten JPEG som data-URL. Skickas bara när den är ny.
onPhone('face', (id, { face }) => {
  const p = player(id);
  if (!p || typeof face !== 'string' || face.length > 120000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(face)) return;
  p.face = face;
  renderSoon();
});
onPhone('buzz', (id, { song }) => {
  const b = Q().b;
  if (state.mode !== 'quiz' || Q().phase !== 'game' || song !== Q().song || b.done || b.queue.includes(id) || !player(id)) return;
  const before = current();
  b.queue.push(id);
  b.times = b.times || {};
  b.times[id] = Date.now() - (b.start || Date.now());
  renderSoon(() => { if (!before && current() === id) { pop('who'); fx.spotlight(id); } });
});
// Listan med spelare under kugghjulet fylls på medan den är öppen, men inte mitt i ett namn
function refreshPlayers() {
  if (!isOpen() || !box().querySelector('[data-act=saveQuiz]') || document.activeElement?.matches('#box input, #box select')) return;
  namesQuiz();
  setup();
}
// Spelarna är gemensamma, men varje spel har sin egen lista under kugghjulet
const setup = () => (state.mode === 'mind' ? setupMind() : state.mode === 'solo' ? setupSolo() : setupQuiz());

/* ---------- Turordning ---------- */
// Den som svarar nu: först i kön av dem som inte redan haft sin tur
export function current() {
  const b = Q().b;
  if (b.done) return null;
  return b.queue.find(id => !b.answered.includes(id) && player(id)) || null;
}
const waiting = () => {
  const b = Q().b, cur = current();
  return b.queue.filter(id => id !== cur && !b.answered.includes(id) && player(id));
};

// Placering per spelare (lika poäng ger samma placering)
function ranks() {
  const sorted = [...Q().p].sort((a, b) => b.s - a.s);
  const rank = {};
  let last = null, r = 0;
  sorted.forEach((p, k) => { if (p.s !== last) { r = k + 1; last = p.s; } rank[p.id] = r; });
  return { sorted, rank };
}
const place = r => r + (r <= 2 ? ':a' : ':e');

// Vem leder ensam, och vilka delar ledningen
function standings() {
  const lead = leaderScore(Q().p.map(p => p.s));
  const max = Math.max(0, ...Q().p.map(p => p.s));
  return {
    leader: lead != null ? Q().p.find(p => p.s === lead).id : null,
    tied: max > 0 ? Q().p.filter(p => p.s === max).map(p => p.id) : [],
  };
}

// Reaktionstid sedan låten startades, t.ex. "1,2 s"
export const secs = ms => (ms == null ? '' : (ms / 1000).toFixed(1).replace('.', ',') + ' s');
const timeOf = id => secs(Q().b.times?.[id]);

/* ---------- Rita spelledarens skärm ---------- */
export function renderQuiz() {
  const q = Q();
  const lobby = q.phase !== 'game';
  $('lobby').classList.toggle('hide', !lobby);
  $('stage').classList.toggle('hide', lobby);
  $('chart').classList.toggle('hide', lobby);
  $('next').classList.toggle('hide', lobby);
  $('roundLbl').textContent = lobby ? 'Gå med' : 'Låt';
  $('catName').textContent = lobby ? `${q.p.length} spelare` : String(q.song);
  $('undo').disabled = !q.log.length;

  const { rank } = ranks();
  $('hist').innerHTML = '';

  if (lobby) renderLobby();
  else {
    renderStage();
    renderChart({
      players: q.p.map(p => ({ ...p, offline: !isOnline(p.id) })),
      rank, place, current: current(), leaderId: holdLeader || standings().leader, hold,
    });
  }
}

export function qrSvg(text) {
  if (!window.qrcode) return '';
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

function statusText() {
  return { online: '', connecting: 'Ansluter till nätet…', offline: 'Ingen internetanslutning. Telefonerna kan inte gå med just nu.', off: '' }[netStatus()];
}

// Spelarna i väntrummet visas som vinkande avatarer. Befintliga ritas inte om, så att nya syns.
const lobbyEls = new Map();
// Snillen spekulerar har samma väntrum, med egen adress och text
export function renderLobby({ url = joinUrl(), hint = 'Mobilen blir din röda knapp.', min = 1, ready = Q().p.length >= min, wait = 'Väntar på fler spelare' } = {}) {
  $('lobbyHint').textContent = hint;
  const qr = $('qr');
  if (qr.dataset.url !== url) { qr.innerHTML = qrSvg(url); qr.dataset.url = url; }
  $('joinUrl').textContent = url.replace(/^https?:\/\//, '');
  $('netStatus').textContent = statusText();
  const box = $('joined');
  const ps = Q().p;
  box.querySelector('.muted')?.remove();
  for (const [id, el] of lobbyEls) if (!ps.some(p => p.id === id) || !box.contains(el)) { el.remove(); lobbyEls.delete(id); }
  ps.forEach((p, i) => {
    let el = lobbyEls.get(p.id);
    const sig = `${p.face ? p.face.length : 'x'}|${p.c}`;
    if (!el) { el = document.createElement('div'); el.className = 'lp'; lobbyEls.set(p.id, el); }
    if (el.dataset.sig !== sig) {
      el.innerHTML = `${avatarHTML({ face: p.face, color: p.c, cls: 'idle wave' })}<span class="lpn"></span>`;
      el.dataset.sig = sig;
    }
    el.querySelector('.lpn').textContent = p.n;
    el.classList.toggle('off', !isOnline(p.id));
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
  });
  if (!ps.length) box.innerHTML = '<span class="muted">Inga spelare ännu</span>';
  $('start').disabled = !ready;
  $('start').textContent = ready ? 'Starta spelet' : ps.length ? wait : 'Väntar på spelare';
}

function renderStage() {
  const b = Q().b, cur = current(), q = Q();
  const name = id => esc(player(id)?.n || '');
  const part = (label, by) => `<span class="part${by ? ' done' : ''}">${label}${by ? ` ✓ <b>${name(by)}</b>` : ''}</span>`;
  const parts = `<div class="parts">${part('Titel', b.title)}${part('Artist', b.artist)}</div>`;
  // Tryckordning för alla som tryckt på den här låten, med reaktionstid
  const order = b.queue.filter(id => player(id));
  const queueHtml = order.length ? `<ol class="order">${order.map(id => `<li class="${id === cur ? 'cur' : b.answered.includes(id) ? 'used' : ''}"><b>${name(id)}</b> ${timeOf(id)}</li>`).join('')}</ol>` : '';

  // Följdfråga: spelledaren kan ge +1 hur många gånger som helst under låten
  const followBtn = `<button class="follow" data-a="follow">Följdfråga<small>+1, välj vem</small></button>`;
  let info, actions = '';
  if (!q.p.length) {
    info = `<div class="lbl">Inga spelare</div><div class="msg">Öppna <b>kugghjulet</b> och välj Spelare för att visa QR-koden.</div>`;
  } else if (b.done) {
    info = `<div class="lbl">Låt ${q.song}</div><div class="msg">Klart! Tryck på <b>Nästa låt</b>.</div>${parts}${queueHtml}`;
  } else if (cur) {
    const claimedNow = b.title === cur || b.artist === cur;
    info = `<div class="lbl">Svarar nu</div><div class="who" id="who">${name(cur)}</div><div class="time">tryckte efter ${timeOf(cur)}</div>${parts}${queueHtml}`;
    actions = `<div class="actions">
        <button class="primary" data-a="title"${b.title ? ' disabled' : ''}>Rätt titel<small>+${b.artist === cur ? 2 : 1}</small></button>
        <button class="primary" data-a="artist"${b.artist ? ' disabled' : ''}>Rätt artist<small>+${b.title === cur ? 2 : 1}</small></button>
        <button class="two" data-a="both"${b.title || b.artist || claimedNow ? ' disabled' : ''}>Båda<small>+3</small></button>
        <button class="pass" data-a="pass">Fel svar</button>
        ${followBtn}
      </div>`;
  } else {
    const left = q.p.filter(p => !b.queue.includes(p.id)).length;
    info = `<div class="lbl">Låt ${q.song}</div><div class="msg pulse">${left ? 'Vem trycker först?' : 'Alla har svarat. Tryck på <b>Nästa låt</b>.'}</div>${parts}${queueHtml}`;
  }
  if (q.p.length && !actions) actions = `<div class="actions one">${followBtn}</div>`;
  setHTML($('stage'), `<div class="st-info">${info}</div>${actions}`);
  $('stage').classList.toggle('live', !!cur);
}

/* ---------- Läget till varje mobil ---------- */
export function quizViews() {
  const q = Q(), b = q.b, cur = current(), here = state.mode === 'quiz', wait = waiting();
  const { rank } = ranks();
  return Object.fromEntries(q.p.map(p => {
    let st;
    if (q.phase !== 'game' || !here) st = 'lobby';
    else if (b.done) st = 'done';
    else if (p.id === cur) st = 'answer';
    else if (b.answered.includes(p.id)) st = 'used';
    else if (b.queue.includes(p.id)) st = 'queued';
    else st = 'open';
    return [p.id, {
      t: 'state', g: here ? 'quiz' : 'menu', st, song: q.song, name: p.n, score: p.s, color: p.c,
      rank: p.s > 0 ? place(rank[p.id]) : '', pos: wait.indexOf(p.id) + 1,
      order: b.queue.indexOf(p.id) + 1, time: timeOf(p.id),
      answering: cur ? player(cur).n : '',
    }];
  }));
}

/* ---------- Spelledarens knappar ---------- */
function give(id, d, claims = []) {
  const p = player(id);
  if (!p) return;
  p.s += d;
  Q().log.push({ id, d, claims });
}

// Animationer efter att poäng delats ut
function scoreFx(id, pts, before) {
  if (pts) winFx(id, pts);
  const after = standings();
  if (after.leader && after.leader !== before.leader) {
    if (before.leader) setTimeout(() => attack(after.leader, before.leader), 450);
    else setTimeout(() => fx.crownDrop(after.leader), 300);
  } else if (!after.leader && after.tied.length >= 2 && before.leader) {
    setTimeout(() => fx.shove(after.tied[0], after.tied[1]), 450);
  }
}

// Poäng med animation: kommer man ikapp eller går om den som ledde ensam blir det en attack
function award(id, pts, before, apply) {
  const victim = pts && before.leader && before.leader !== id && player(id).s >= player(before.leader).s ? before.leader : null;
  if (victim) { hold[id] = player(id).s - pts; holdLeader = victim; }
  apply?.();
  render();
  if (victim) attack(id, victim, () => { delete hold[id]; holdLeader = null; render(); });
  else if (pts) scoreFx(id, pts, before);
}

// Följdfråga: välj vem som svarade rätt. Den som svarar nu (eller tog poäng senast) står först.
function followPicker() {
  const b = Q().b, cur = current();
  const lastLog = [...Q().log].reverse().find(l => l.d > 0);
  const likely = cur || b.artist || b.title || lastLog?.id || null;
  const ps = [...Q().p].sort((x, y) => (y.id === likely) - (x.id === likely));
  show(`<h2>Rätt på följdfråga</h2><div class="sub">Vem svarade rätt? Personen får 1 poäng.</div>
  <div class="fq">${ps.map(p => `<button data-fq="${esc(p.id)}" class="${p.id === likely ? 'likely' : ''}">${avatarHTML({ face: p.face, color: p.c, cls: 'idle' })}<span>${esc(p.n)}</span><small>${p.s} p</small></button>`).join('')}</div>
  <div class="row"><button data-act="close">Avbryt</button></div>`);
  box().classList.add('wide');
}

export function followUp(id) {
  const p = player(id);
  if (!p) return;
  hide();
  const before = standings();
  give(id, 1, []);
  award(id, 1, before);
}

export function act(a) {
  if (a === 'follow') { if (Q().p.length) followPicker(); return; }
  const b = Q().b, cur = current();
  if (!cur) return;
  const before = standings();
  let pts = 0;
  if (a === 'title' && !b.title) { pts = b.artist === cur ? 2 : 1; give(cur, pts, ['title']); b.title = cur; }
  else if (a === 'artist' && !b.artist) { pts = b.title === cur ? 2 : 1; give(cur, pts, ['artist']); b.artist = cur; }
  else if (a === 'both' && !b.title && !b.artist) { pts = 3; give(cur, 3, ['title', 'artist']); b.title = b.artist = cur; }
  else if (a === 'pass') { fx.rain(cur); b.answered.push(cur); }
  if (b.title && b.artist) b.done = true;
  award(cur, pts, before);
  // Nästa i kön får strålkastaren
  const next = current();
  if (a === 'pass' && next) setTimeout(() => fx.spotlight(next), 300);
}

export function minus(id) {
  const p = player(id);
  if (!p || p.s <= 0) return;
  give(id, -1);
  render();
}

export function undoQuiz() {
  const l = Q().log.pop();
  if (!l) return;
  const p = player(l.id);
  if (p) p.s -= l.d;
  const b = Q().b;
  for (const c of l.claims || []) if (b[c] === l.id) { b[c] = null; b.done = false; }
}

export function startGame() {
  if (!Q().p.length) return;
  Q().phase = 'game';
  Q().b = freshBuzz();
  render();
  setTimeout(fx.danceAll, 200);
}

export function nextSong() {
  Q().song++;
  Q().b = freshBuzz();
  render();
  pop('catName');
  fx.danceAll();
  // Ibland rullar en ökenbuske förbi den som ligger ensam sist
  const ps = Q().p;
  if (ps.length >= 3 && Math.random() < 0.4) {
    const min = Math.min(...ps.map(p => p.s)), max = Math.max(...ps.map(p => p.s));
    const last = ps.filter(p => p.s === min);
    if (last.length === 1 && max > min) setTimeout(() => fx.tumbleweed(last[0].id), 2700);
  }
}

/* ---------- Slutskärm med prispall ---------- */
export function finalQuiz() {
  const st = [...Q().p].sort((a, b) => b.s - a.s);
  if (!st.length) { hide(); return; }
  const step = (p, cls, n) => p ? `<div class="step ${cls}">${avatarHTML({ face: p.face, color: p.c })}<div class="pname">${esc(p.n)}</div><div class="ppts">${p.s} poäng</div><div class="block">${n}</div></div>` : '';
  show(`<div class="celebrate" id="celebrate"></div>
  <h2><span class="win">${esc(st[0].n)}</span> vinner musikquizet!</h2>
  <div class="podium">${step(st[1], 'second', 2)}${step(st[0], 'first', 1)}${step(st[2], 'third', 3)}</div>
  ${st.length > 3 ? `<div class="stand rest">${st.slice(3).map((p, i) => `<div><span>${i + 4}. ${esc(p.n)}</span><span>${p.s} poäng</span></div>`).join('')}</div>` : ''}
  <div class="row"><button data-act="close">Tillbaka till tavlan</button><button data-act="reset">Nollställ och spela igen</button></div>`);
  $('box').classList.add('wide');
  fx.celebrate($('celebrate'));
}

/* ---------- Inställningar ---------- */
export function setupQuiz() {
  const q = Q();
  show(`<h2>Spelare</h2><div class="sub">Fler kan gå med när som helst genom att skanna koden.</div>
  <div class="qrsmall">${qrSvg(joinUrl())}</div>
  <div class="form">${q.p.map(p => `<div class="prow"><input data-name="${esc(p.id)}" value="${esc(p.n)}" maxlength="20" aria-label="Namn"><b>${p.s} p</b><button type="button" data-minus="${esc(p.id)}" aria-label="Ta bort en poäng från ${esc(p.n)}"${p.s > 0 ? '' : ' disabled'}>−1</button><button type="button" data-rm="${esc(p.id)}" aria-label="Ta bort ${esc(p.n)}">✕</button></div>`).join('') || '<div class="sub">Inga spelare ännu.</div>'}</div>
  <div class="row"><button class="primary" data-act="saveQuiz">Klar</button>${q.phase === 'game' ? '<button data-act="lobby">Tillbaka till QR-koden</button>' : ''}</div>`);
}

export function namesQuiz() {
  document.querySelectorAll('#box [data-name]').forEach(el => {
    const p = player(el.dataset.name);
    if (p) p.n = el.value.trim().slice(0, 20) || p.n;
  });
  namesSolo();
}

export function removePlayer(id) {
  namesQuiz();
  Q().p = Q().p.filter(p => p.id !== id);
  (Q().out ||= []).push(id);
  Q().log = Q().log.filter(l => l.id !== id);
  kick(id);
  render();
  setup();
}

export function backToLobby() { Q().phase = 'lobby'; hide(); render(); }

// Nollställer allt: alla spelare och deras bilder tas bort och quizet går tillbaka till QR-skärmen.
// Telefonerna som fortfarande är anslutna får trycka Gå med igen för att vara med.
export function resetQuiz() {
  const out = [...(Q().out || []), ...Q().p.map(p => p.id)].slice(-200);
  Q().p.forEach(p => send(p.id, { t: 'reset' }));
  state.Q = { ...freshQuiz(), out };
  clearChart();
  render(); hide();
}
