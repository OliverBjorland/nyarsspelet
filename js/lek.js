// Nyårsleken: lag mot lag, vinnaren av omgången väljer nästa kategori.
import { state, CATS, MAX_TEAMS, MIN_TEAMS, freshLek } from './state.js?v=20261220231405';
import { $, esc, crown, pop, leaderScore } from './utils.js?v=20261220231405';
import { render, show, hide, final } from './ui.js?v=20261220231405';

export function renderLek() {
  const S = state.S;
  const lead = leaderScore(S.teams.map(t => t.t));
  $('teams').innerHTML = S.teams.map((t, i) => `<article class="team${t.t === lead ? ' lead' : ''}">${crown}
    <h2>${esc(t.n)}</h2><div class="score" id="s${i}">${t.t}</div>
    <div class="rs">Den här omgången: <b>${t.r}</b></div>
    <div class="btns"><button class="minus" data-m="${i}" aria-label="Ta bort poäng från ${esc(t.n)}">−1</button><button class="plus gold" data-p="${i}">+1 poäng</button></div>
    <div class="key">Tangent ${i + 1}</div></article>`).join('');
  $('roundLbl').textContent = `Omgång ${S.round}`;
  $('catName').textContent = S.cat || 'Välj kategori';
  $('end').textContent = S.cat ? 'Avsluta omgång' : 'Välj kategori';
  $('hist').innerHTML = S.hist.map(h => `<span class="chip">${h.round}. ${esc(h.cat)} · <b>${esc(h.win)}</b></span>`).join('');
}

export function addLek(i, d) {
  const t = state.S.teams[i];
  if (!t || (d < 0 && t.t <= 0)) return;
  t.t += d; t.r += d;
  state.S.log.push([i, d]);
  render();
  if (d > 0) pop('s' + i);
}

export function undoLek() {
  const l = state.S.log.pop();
  if (!l) return;
  state.S.teams[l[0]].t -= l[1];
  state.S.teams[l[0]].r -= l[1];
}

/* ---------- Kategorier och omgångar ---------- */
export function catPicker(title, sub) {
  show(`<h2>${title}</h2><div class="sub">${sub}</div>
  <div class="cats">${CATS.map(c => `<button data-cat="${esc(c)}"${state.S.played.includes(c) ? ' disabled' : ''}>${esc(c)}</button>`).join('')}</div>
  <div class="row"><button data-act="final">Avsluta leken</button><button data-act="close">Stäng</button></div>`);
}

const firstCat = () => catPicker('Välj första kategorin', 'Lekledaren väljer vilken omgång ni börjar med.');

export function pickCat(c) {
  const S = state.S;
  S.cat = c; S.started = true;
  S.teams.forEach(t => t.r = 0);
  S.log = [];
  hide(); render();
}

export function endRound() {
  const S = state.S;
  if (!S.cat) { firstCat(); return; }
  const max = Math.max(...S.teams.map(t => t.r));
  const top = S.teams.filter(t => t.r === max);
  if (top.length === 1) roundWon(top[0].n);
  else show(`<h2>Oavgjort!</h2><div class="sub">${top.map(t => esc(t.n)).join(' och ')} fick lika många poäng (${max}) den här omgången. Vem vann utslagsfrågan?</div>
    <div class="row">${top.map(t => `<button class="gold" data-win="${esc(t.n)}">${esc(t.n)}</button>`).join('')}</div>
    <div class="row"><button data-act="close">Fortsätt omgången</button></div>`);
}

export function roundWon(name) {
  const S = state.S;
  S.hist.push({ round: S.round, cat: S.cat, win: name });
  S.played.push(S.cat);
  S.round++; S.cat = null; S.started = false;
  S.teams.forEach(t => t.r = 0);
  S.log = [];
  render();
  if (CATS.every(c => S.played.includes(c))) { final(); return; }
  catPicker(`<span class="win">${esc(name)}</span> vann omgången!`, `${esc(name)} får välja nästa kategori.`);
}

/* ---------- Inställningar ---------- */
export function setupLek() {
  const S = state.S;
  show(`<h2>Lag &amp; inställningar</h2>
  <form class="form" id="f">${S.teams.map((t, i) => `<label for="n${i}">Lag ${i + 1}</label><input id="n${i}" value="${esc(t.n)}" maxlength="24">`).join('')}
  <div class="row"><button type="button" data-act="addTeam">+ Lägg till lag</button>${S.teams.length > MIN_TEAMS ? '<button type="button" data-act="rmTeam">− Ta bort sista laget</button>' : ''}</div>
  <div class="row"><button type="submit" class="gold">Spara</button><button type="button" data-act="close">Avbryt</button></div>
  <div class="row"><button type="button" data-act="reset">Nollställ hela leken</button></div></form>`);
  $('f').addEventListener('submit', e => {
    e.preventDefault();
    namesLek(); hide(); render();
    if (!S.cat) firstCat();
  });
}

export function namesLek() {
  state.S.teams.forEach((t, i) => { const el = $('n' + i); if (el) t.n = el.value.trim() || `Lag ${i + 1}`; });
}

export function addTeam() {
  if (state.S.teams.length >= MAX_TEAMS) return;
  namesLek();
  state.S.teams.push({ n: `Lag ${state.S.teams.length + 1}`, t: 0, r: 0 });
  render(); setupLek();
}

export function removeTeam() {
  if (state.S.teams.length <= MIN_TEAMS) return;
  namesLek();
  state.S.teams.pop();
  render(); setupLek();
}

export function resetLek() {
  state.S = freshLek();
  render(); hide(); setupLek();
}
