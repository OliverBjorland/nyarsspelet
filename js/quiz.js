// Musikquiz: spelarna går med via QR-kod och buzzar med en röd knapp i mobilen.
// Tv-sidan är spelledarens skärm: ställning, vem som svarar och poängknappar.
// Spelarkorten ligger i fast ordning (den ordning man gick med i).
import { state, MAX_PLAYERS, freshBuzz, freshQuiz } from './state.js?v=20261220224418';
import { $, esc, crown, pop, leaderScore } from './utils.js?v=20261220224418';
import { render, show, hide } from './ui.js?v=20261220224418';
import { startHost, joinUrl, netStatus, isOnline, send, kick } from './host.js?v=20261220224418';

const Q = () => state.Q;
const player = id => Q().p.find(p => p.id === id);

/* ---------- Nätverk ---------- */
export function initNetwork() {
  startHost({
    onJoin(id, name) {
      const p = player(id);
      if (p) { if (name) p.n = name; }
      else if (Q().p.length < MAX_PLAYERS) Q().p.push({ id, n: name || `Spelare ${Q().p.length + 1}`, s: 0 });
      else { send(id, { t: 'full' }); return; }
      render();
    },
    onBuzz(id) {
      const b = Q().b;
      if (Q().phase !== 'game' || b.done || b.queue.includes(id) || !player(id)) return;
      b.queue.push(id);
      b.times = b.times || {};
      b.times[id] = Date.now() - (b.start || Date.now());
      render();
      if (current() === id) pop('who');
    },
    onStatus() { if (state.mode === 'quiz') render(); else broadcast(); },
  });
}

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

// Reaktionstid sedan låten startades, t.ex. "1,2 s"
export const secs = ms => (ms == null ? '' : (ms / 1000).toFixed(1).replace('.', ',') + ' s');
const timeOf = id => secs(Q().b.times?.[id]);

/* ---------- Rita tv-skärmen ---------- */
export function renderQuiz() {
  const q = Q();
  const lobby = q.phase !== 'game';
  $('lobby').classList.toggle('hide', !lobby);
  $('stage').classList.toggle('hide', lobby);
  $('players').classList.toggle('hide', lobby);
  $('next').classList.toggle('hide', lobby);
  $('roundLbl').textContent = lobby ? 'Gå med' : 'Låt';
  $('catName').textContent = lobby ? `${q.p.length} spelare` : String(q.song);
  $('end').textContent = lobby ? 'Starta spelet' : 'Visa resultat';

  const { sorted, rank } = ranks();
  $('hist').innerHTML = lobby ? '' : sorted.filter(p => p.s > 0).slice(0, 3)
    .map((p, k) => `<span class="chip">${['Etta', 'Tvåa', 'Trea'][k]}: <b>${esc(p.n)}</b> ${p.s} p</span>`).join('');

  if (lobby) renderLobby(); else { renderStage(); renderCards(rank); }
  broadcast();
}

function qrSvg(text) {
  if (!window.qrcode) return '';
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

function statusText() {
  return { online: '', connecting: 'Ansluter till nätet…', offline: 'Ingen internetanslutning. Telefonerna kan inte gå med just nu.', off: '' }[netStatus()];
}

function renderLobby() {
  const url = joinUrl();
  const qr = $('qr');
  if (qr.dataset.url !== url) { qr.innerHTML = qrSvg(url); qr.dataset.url = url; }
  $('joinUrl').textContent = url.replace(/^https?:\/\//, '');
  $('netStatus').textContent = statusText();
  $('joined').innerHTML = Q().p.length
    ? Q().p.map(p => `<span class="pchip${isOnline(p.id) ? '' : ' off'}">${esc(p.n)}</span>`).join('')
    : '<span class="muted">Inga spelare ännu</span>';
  $('start').disabled = !Q().p.length;
}

function renderStage() {
  const b = Q().b, cur = current(), q = Q();
  const name = id => esc(player(id)?.n || '');
  const part = (label, by) => `<span class="part${by ? ' done' : ''}">${label}${by ? ` ✓ <b>${name(by)}</b>` : ''}</span>`;
  const parts = `<div class="parts">${part('Titel', b.title)}${part('Artist', b.artist)}</div>`;
  // Tryckordning för alla som tryckt på den här låten, med reaktionstid
  const order = b.queue.filter(id => player(id));
  const queueHtml = order.length ? `<ol class="order">${order.map(id => `<li class="${id === cur ? 'cur' : b.answered.includes(id) ? 'used' : ''}"><b>${name(id)}</b> ${timeOf(id)}</li>`).join('')}</ol>` : '';

  let html;
  if (!q.p.length) {
    html = `<div class="lbl">Inga spelare</div><div class="msg">Tryck på <b>Inställningar</b> och visa QR-koden.</div>`;
  } else if (b.done) {
    html = `<div class="lbl">Låt ${q.song}</div><div class="msg">Klart! Tryck på <b>Nästa låt</b>.</div>${parts}${queueHtml}`;
  } else if (cur) {
    const p = player(cur);
    const claimedNow = b.title === cur || b.artist === cur;
    html = `<div class="lbl">Svarar nu</div><div class="who" id="who">${esc(p.n)}</div><div class="time">tryckte efter ${timeOf(cur)}</div>${parts}
      <div class="actions">
        <button class="gold" data-a="title"${b.title ? ' disabled' : ''}>Rätt titel<small>+${b.artist === cur ? 2 : 1}</small></button>
        <button class="gold" data-a="artist"${b.artist ? ' disabled' : ''}>Rätt artist<small>+${b.title === cur ? 2 : 1}</small></button>
        <button class="two" data-a="both"${b.title || b.artist || claimedNow ? ' disabled' : ''}>Båda rätt<small>+3</small></button>
        <button class="pass" data-a="pass">Vidare till nästa →</button>
      </div>${queueHtml}`;
  } else {
    const left = q.p.filter(p => !b.queue.includes(p.id)).length;
    html = `<div class="lbl">Låt ${q.song}</div><div class="msg pulse">${left ? 'Vem trycker först?' : 'Alla har svarat. Tryck på <b>Nästa låt</b>.'}</div>${parts}${queueHtml}`;
  }
  $('stage').innerHTML = html;
  $('stage').classList.toggle('live', !!cur);
}

function renderCards(rank) {
  const q = Q(), cur = current();
  const lead = leaderScore(q.p.map(p => p.s));
  $('players').innerHTML = q.p.map(p => `<article class="team pl${p.s === lead ? ' lead' : ''}${p.id === cur ? ' now' : ''}${isOnline(p.id) ? '' : ' off'}">${crown}
    <div class="rank">${p.s > 0 ? place(rank[p.id]) : ''}</div>
    <h2>${esc(p.n)}</h2><div class="score" id="q-${esc(p.id)}">${p.s}</div>
    <button class="minus-sm" data-minus="${esc(p.id)}" aria-label="Ta bort en poäng från ${esc(p.n)}">−1</button></article>`).join('');
}

/* ---------- Skicka läget till varje telefon ---------- */
export function broadcast() {
  const q = Q(), b = q.b, cur = current();
  const { rank } = ranks();
  for (const p of q.p) {
    let st;
    if (q.phase !== 'game') st = 'lobby';
    else if (b.done) st = 'done';
    else if (p.id === cur) st = 'answer';
    else if (b.answered.includes(p.id)) st = 'used';
    else if (b.queue.includes(p.id)) st = 'queued';
    else st = 'open';
    send(p.id, {
      t: 'state', st, song: q.song, name: p.n, score: p.s,
      rank: p.s > 0 ? place(rank[p.id]) : '', pos: waiting().indexOf(p.id) + 1,
      order: b.queue.indexOf(p.id) + 1, time: timeOf(p.id),
      answering: cur ? player(cur).n : '',
    });
  }
}

/* ---------- Spelledarens knappar ---------- */
function give(id, d, claims = []) {
  const p = player(id);
  if (!p) return;
  p.s += d;
  Q().log.push({ id, d, claims });
  if (d > 0) setTimeout(() => pop('q-' + id));
}

export function act(a) {
  const b = Q().b, cur = current();
  if (!cur) return;
  if (a === 'title' && !b.title) { give(cur, b.artist === cur ? 2 : 1, ['title']); b.title = cur; }
  else if (a === 'artist' && !b.artist) { give(cur, b.title === cur ? 2 : 1, ['artist']); b.artist = cur; }
  else if (a === 'both' && !b.title && !b.artist) { give(cur, 3, ['title', 'artist']); b.title = b.artist = cur; }
  else if (a === 'pass') b.answered.push(cur);
  if (b.title && b.artist) b.done = true;
  render();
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
}

export function nextSong() {
  Q().song++;
  Q().b = freshBuzz();
  render();
  pop('catName');
}

/* ---------- Inställningar ---------- */
export function setupQuiz() {
  const q = Q();
  show(`<h2>Spelare</h2><div class="sub">Fler kan gå med när som helst genom att skanna koden.</div>
  <div class="qrsmall">${qrSvg(joinUrl())}</div>
  <div class="form">${q.p.map(p => `<div class="prow"><input data-name="${esc(p.id)}" value="${esc(p.n)}" maxlength="20" aria-label="Namn"><button type="button" data-rm="${esc(p.id)}" aria-label="Ta bort ${esc(p.n)}">✕</button></div>`).join('') || '<div class="sub">Inga spelare ännu.</div>'}</div>
  <div class="row"><button class="gold" data-act="saveQuiz">Klar</button>${q.phase === 'game' ? '<button data-act="lobby">Tillbaka till QR-koden</button>' : ''}</div>
  <div class="row"><button data-act="reset">Nollställ quizet (alla spelare tas bort)</button></div>`);
}

export function namesQuiz() {
  document.querySelectorAll('#box [data-name]').forEach(el => {
    const p = player(el.dataset.name);
    if (p) p.n = el.value.trim().slice(0, 20) || p.n;
  });
}

export function removePlayer(id) {
  namesQuiz();
  Q().p = Q().p.filter(p => p.id !== id);
  Q().log = Q().log.filter(l => l.id !== id);
  kick(id);
  render(); setupQuiz();
}

export function backToLobby() { Q().phase = 'lobby'; hide(); render(); }

// Nollställer allt: alla spelare tas bort och quizet går tillbaka till QR-skärmen.
// Telefonerna som fortfarande är anslutna får skriva in sitt namn igen för att vara med.
export function resetQuiz() {
  Q().p.forEach(p => send(p.id, { t: 'reset' }));
  state.Q = freshQuiz();
  render(); hide();
}
