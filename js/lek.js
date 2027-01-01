// Poängtavla: lag med poäng, inget mer. Passar till vilken lek som helst.
import { state, MAX_TEAMS, MIN_TEAMS, freshLek } from './state.js?v=20270101224353';
import { $, esc, crown, leaderScore } from './utils.js?v=20270101224353';
import { render, show, hide } from './ui.js?v=20270101224353';
import { blocks, flipBlocks } from './flip.js?v=20270101224353';

let shown = []; // poängen som syns nu, så att bara ändrade siffror vänds

export function renderLek() {
  const { teams, log } = state.S;
  const lead = leaderScore(teams.map(t => t.t));
  const max = Math.max(...teams.map(t => t.t));
  $('teams').dataset.n = teams.length;
  $('teams').innerHTML = teams.map((t, i) => `<article class="team${t.t === lead ? ' lead' : ''}">${crown}
    <h2>${esc(t.n)}</h2><div class="score" id="s${i}" role="img" aria-label="${t.t} poäng" style="--n:${Math.max(2, String(t.t).length)}">${blocks(t.t)}</div>
    <div class="btns"><button class="minus" data-m="${i}" aria-label="Ta bort poäng från ${esc(t.n)}">−1</button><button class="plus primary" data-p="${i}" aria-label="Ge poäng till ${esc(t.n)}">+1</button></div></article>`).join('');
  $('roundLbl').textContent = max > 0 ? (lead === null ? 'Ställning' : 'Leder') : '';
  $('catName').textContent = max > 0 ? (lead === null ? 'Lika i topp' : teams.find(t => t.t === lead).n) : '';
  $('undo').disabled = !log.length;
  $('hist').innerHTML = '';
  teams.forEach((t, i) => { if (i in shown) flipBlocks($('s' + i), shown[i], t.t); });
  shown = teams.map(t => t.t);
}

export function addLek(i, d) {
  const t = state.S.teams[i];
  if (!t || (d < 0 && t.t <= 0)) return;
  t.t += d;
  state.S.log.push([i, d]);
  render();
}

export function undoLek() {
  const l = state.S.log.pop();
  if (l && state.S.teams[l[0]]) state.S.teams[l[0]].t -= l[1];
}

/* ---------- Resultat från andra spel ---------- */
// Lag med samma namn får poängen på sitt kort, övriga läggs till. En orörd tavla (Lag 1, Lag 2 …) byts ut.
const same = (a, b) => a.trim().toLocaleLowerCase('sv') === b.trim().toLocaleLowerCase('sv');
const keep = () => state.S.teams.filter(t => t.t > 0 || !/^Lag \d$/.test(t.n));
export const boardFits = names => keep().length + names.filter(n => !keep().some(t => same(t.n, n))).length <= MAX_TEAMS;
export function addToBoard(list) {
  const S = state.S, teams = keep();
  if (!boardFits(list.map(([n]) => n))) return;
  for (const [n, pts] of list) {
    const t = teams.find(x => same(x.n, n));
    if (t) t.t += pts; else teams.push({ n, t: pts });
  }
  S.teams = teams;
  while (S.teams.length < MIN_TEAMS) S.teams.push({ n: `Lag ${S.teams.length + 1}`, t: 0 });
  S.log = [];
  shown = [];
  render();
}

/* ---------- Slutskärm ---------- */
export function finalLek() {
  const st = [...state.S.teams].sort((a, b) => b.t - a.t);
  const top = st.filter(t => t.t === st[0].t).map(t => esc(t.n));
  const title = top.length === 1 ? `<span class="win">${top[0]}</span> vinner!`
    : `Oavgjort mellan <span class="win">${top.slice(0, -1).join(', ')} och ${top.at(-1)}</span>`;
  show(`<h2>${title}</h2>
  <div class="stand">${st.map(t => `<div${t.t === st[0].t ? ' class="top"' : ''}><span>${st.findIndex(x => x.t === t.t) + 1}. ${esc(t.n)}</span><span>${t.t} poäng</span></div>`).join('')}</div>
  <div class="row"><button data-act="close">Tillbaka till tavlan</button><button data-act="reset">Nollställ och spela igen</button></div>`);
}

/* ---------- Inställningar ---------- */
export function setupLek() {
  const { teams } = state.S;
  show(`<h2>Vilka lag är med?</h2>
  <form class="form" id="f">${teams.map((t, i) => `<label for="n${i}">Lag ${i + 1}</label><input id="n${i}" value="${esc(t.n)}" maxlength="24">`).join('')}
  <div class="row">${teams.length < MAX_TEAMS ? '<button type="button" data-act="addTeam">+ Lägg till lag</button>' : ''}${teams.length > MIN_TEAMS ? '<button type="button" data-act="rmTeam">− Ta bort sista laget</button>' : ''}</div>
  <div class="row"><button type="submit" class="primary">Spara</button><button type="button" data-act="close">Avbryt</button></div></form>`);
  $('f').addEventListener('submit', e => {
    e.preventDefault();
    namesLek(); hide(); render();
  });
}

function namesLek() {
  state.S.teams.forEach((t, i) => { const el = $('n' + i); if (el) t.n = el.value.trim() || `Lag ${i + 1}`; });
}

export function addTeam() {
  const { teams } = state.S;
  if (teams.length >= MAX_TEAMS) return;
  namesLek();
  teams.push({ n: `Lag ${teams.length + 1}`, t: 0 });
  render(); setupLek();
}

export function removeTeam() {
  const S = state.S;
  if (S.teams.length <= MIN_TEAMS) return;
  namesLek();
  S.teams.pop();
  S.log = S.log.filter(([i]) => i < S.teams.length);
  render(); setupLek();
}

// Lagen behåller sina namn
export function resetLek() {
  state.S = freshLek(state.S.teams.map(t => t.n));
  hide(); render();
}
