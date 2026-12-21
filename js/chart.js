// Stapeldiagrammet på spelledarens skärm. En stapel per spelare i fast ordning.
// De tre som leder står med hela sin figur ovanpå stapeln, övriga visas med bara huvudet.
// Elementen återanvänds mellan omritningar så att animationer inte avbryts.
import { avatarHTML, CROWN } from './avatar.js?v=20261221113038';

const els = new Map(); // spelar-id -> element
const $cols = () => document.getElementById('cols');

export const colEl = id => els.get(id)?.col || null;
export const avEl = id => els.get(id)?.col.querySelector('.av') || null;
export const allAvatars = () => [...els.values()].map(e => e.col.querySelector('.av')).filter(Boolean);

function create(p) {
  const col = document.createElement('div');
  col.className = 'col';
  col.dataset.id = p.id;
  col.innerHTML = `<div class="col-top"><div class="crown">${CROWN}</div><div class="avwrap"></div></div>
    <div class="sbar"><span class="sbar-score"></span><span class="sbar-rank"></span></div>
    <div class="col-name"><span class="nm"></span><button class="minus-sm" data-minus="" aria-label="">−1</button></div>`;
  return {
    col,
    avwrap: col.querySelector('.avwrap'),
    bar: col.querySelector('.sbar'),
    score: col.querySelector('.sbar-score'),
    rank: col.querySelector('.sbar-rank'),
    name: col.querySelector('.nm'),
    minus: col.querySelector('.minus-sm'),
    sig: '',
  };
}

// players: i fast ordning. rank: id -> placering. place: funktion som gör "1:a" osv.
// hold: id -> poäng att visa tills vidare (anfallarens stapel stiger först när klubban slår)
export function renderChart({ players, rank, place, current, leaderId, hold = {} }) {
  const root = $cols();
  for (const [id, e] of els) if (!players.some(p => p.id === id)) { e.col.remove(); els.delete(id); }

  const H = root.clientHeight || 400;
  const W = root.clientWidth || 800;
  const colW = W / Math.max(players.length, 1);
  const avs = Math.round(Math.max(56, Math.min(150, colW * 0.8, H * 0.3)));
  root.style.setProperty('--avs', avs + 'px');
  const barMax = Math.max(60, H - avs * 1.55 - 64);
  const shown = p => (hold[p.id] ?? p.s);
  const max = Math.max(5, ...players.map(shown));

  players.forEach((p, i) => {
    let e = els.get(p.id);
    if (!e) { e = create(p); els.set(p.id, e); }
    if (root.children[i] !== e.col) root.insertBefore(e.col, root.children[i] || null);

    const top3 = p.s > 0 && rank[p.id] <= 3;
    const sig = `${p.face ? p.face.length + p.face.slice(-24) : 'x'}|${p.c}|${top3}`;
    if (e.sig !== sig) {
      const grew = e.sig && top3 && e.sig.endsWith('false');
      e.avwrap.innerHTML = avatarHTML({ face: p.face, color: p.c, cls: top3 ? 'idle' : 'head-only' });
      if (grew) e.avwrap.querySelector('.av').classList.add('fx-grow');
      e.sig = sig;
    }
    e.bar.style.height = Math.round(44 + (shown(p) / max) * (barMax - 44)) + 'px';
    e.bar.style.setProperty('--c', p.c);
    e.score.textContent = shown(p);
    e.rank.textContent = p.s > 0 ? place(rank[p.id]) : '';
    e.name.textContent = p.n;
    e.minus.dataset.minus = p.id;
    e.minus.setAttribute('aria-label', `Ta bort en poäng från ${p.n}`);
    e.col.classList.toggle('top3', top3);
    e.col.classList.toggle('lead', p.id === leaderId);
    e.col.classList.toggle('now', p.id === current);
    e.col.classList.toggle('off', !!p.offline);
  });
}

export function clearChart() { els.forEach(e => e.col.remove()); els.clear(); }
