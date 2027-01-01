// Speldata och sparande i webbläsaren (localStorage).
import { faceKey } from './utils.js?v=20270101225004';

export const MAX_TEAMS = 6;
export const MIN_TEAMS = 2;
export const MAX_PLAYERS = 30;

// Alla bokstäver på hjulet i Randomizer
export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ'];

// Nycklarna heter som i första versionen, så att sparade spel följer med
const KEY = 'nyarsleken-poang-v1';
const QKEY = 'nyarsspelet-quiz-v2';
const WKEY = 'nyarsspelet-hjul-v1';
const KKEY = 'nyarsspelet-kort-v1';
const JKEY = 'nyarsspelet-jeopardy-v1';
const GKEY = 'spelhubben-snillen-v1';
const EKEY = 'spelhubben-ensam-v1';
const FKEY = 'spelhubben-bilder-v1';
const MKEY = 'nyarsleken-mode-v1';

// Poängtavla: lag med namn (n) och poäng (t). log är poängen i den ordning de gavs, för Ångra.
export const freshLek = (names = ['Lag 1', 'Lag 2', 'Lag 3']) => ({ teams: names.map(n => ({ n, t: 0 })), log: [] });

// Musikquiz: spelare med id, namn (n) och poäng (s).
// phase = 'lobby' (QR-kod, spelare går med) eller 'game'
export const freshQuiz = () => ({ p: [], song: 1, log: [], phase: 'lobby', b: freshBuzz() });

// Läget för aktuell låt: kö av dem som tryckt, vilka som haft sin tur,
// vem som tagit titel respektive artist, när låten startade och hur snabbt var och en tryckte (ms)
export const freshBuzz = () => ({ queue: [], answered: [], title: null, artist: null, done: false, start: Date.now(), times: {} });

// Randomizer: om ett spel är igång, vilka bokstäver som redan kommit i det spelet
// och hur många sekunder timern går efter varje bokstav (0 = av)
export const freshWheel = () => ({ active: false, used: [], timer: 0 });

// Hur många i rummet: den blandade ordningen (nummer i CARDS) och vilken plats i den
// som ligger överst (0 = första). Tom ordning betyder att leken ska blandas.
export const freshDeck = () => ({ order: [], i: 0 });

// Jeopardy: lag med namn (n) och poäng (s), spelade rutor ('kategori-rad'), laget som väljer (turn)
// och den öppna rutan. log är tidigare lägen för Ångra.
export const freshJeopardy = names => ({ teams: names.map(n => ({ n, s: 0 })), used: [], turn: null, open: null, log: [] });

// Snillen spekulerar: phase = 'lobby' | 'write' | 'closed' (tiden ute) | 'reveal' | 'end'.
// n = temats nummer, tema = { t: texten, by: spelaren som önskade det }, ends = när tiden är slut,
// left = tid kvar i ms om klockan är pausad, ans = svar per spelare, groups = lika svar, s = poäng per spelare,
// wish = önsketeman som väntar, used = färdiga teman som redan varit med, log = tidigare grupper för Ångra
export const freshMind = () => ({
  phase: 'lobby', n: 0, rounds: 10, secs: 30, packs: ['vardag', 'fest'], tema: null, ends: 0, left: null,
  ans: {}, groups: [], s: {}, wish: [], used: [], log: [],
});

// Solo (lagen skriver svar som inget annat lag har): phase = 'lobby' | 'write' | 'closed' | 'reveal' | 'score' | 'end'.
// teams = lag med id, namn (n) och poäng (s), of = laget per spelare, kat = kategorin { t, by }, ends och left = klockan,
// ans = svar per lag { id, t }, cards = svaren efter avslöjandet { t, k: samma k betyder samma sak, no: underkänt },
// log = tidigare cards för Ångra. Resten som i Snillen spekulerar.
export const freshSolo = () => ({
  phase: 'lobby', n: 0, rounds: 5, secs: 45, packs: ['vardag', 'fest'], kat: null, ends: 0, left: null,
  teams: [{ id: 't1', n: 'Soffan', s: 0 }, { id: 't2', n: 'Köket', s: 0 }], of: {}, tn: 2,
  ans: {}, cards: {}, wish: [], used: [], log: [],
});

// Ett gemensamt objekt så att alla moduler ser samma data.
// S = Poängtavla, Q = Musikquiz, W = Randomizer, K = Hur många i rummet, J = Jeopardy, G = Snillen spekulerar,
// E = Solo, mode = 'menu' eller något av spelen i MODES
export const state = { S: null, Q: null, W: null, K: null, J: null, G: null, E: null, mode: 'menu' };
const MODES = ['menu', 'lek', 'quiz', 'wheel', 'deck', 'jeopardy', 'mind', 'solo'];

// Skriver bara det som har ändrats sedan sist. Selfierna är stora och ligger för sig,
// så att varje poäng och tryck går fort att spara.
const written = {};
function put(key, text) {
  if (written[key] === text) return;
  localStorage.setItem(key, text);
  written[key] = text;
}
let facesSig = '';
export function save() {
  const { S, Q, W, K, J, G, E, mode } = state;
  try {
    put(KEY, JSON.stringify(S));
    put(QKEY, JSON.stringify({ ...Q, p: Q.p.map(({ face, ...p }) => p) }));
    put(WKEY, JSON.stringify(W));
    put(KKEY, JSON.stringify(K));
    put(JKEY, JSON.stringify(J));
    put(GKEY, JSON.stringify(G));
    put(EKEY, JSON.stringify(E));
    put(MKEY, mode);
    const sig = Q.p.map(p => p.id + faceKey(p.face)).join();
    if (sig !== facesSig) {
      localStorage.setItem(FKEY, JSON.stringify(Object.fromEntries(Q.p.filter(p => p.face).map(p => [p.id, p.face]))));
      facesSig = sig;
    }
  } catch (e) { /* privat läge eller fullt minne: spelet fungerar ändå */ }
}

export function load() {
  let S = null, Q = null, W = null, K = null, J = null, G = null, E = null, mode = null, faces = null;
  try {
    S = JSON.parse(localStorage.getItem(KEY));
    Q = JSON.parse(localStorage.getItem(QKEY));
    W = JSON.parse(localStorage.getItem(WKEY));
    K = JSON.parse(localStorage.getItem(KKEY));
    J = JSON.parse(localStorage.getItem(JKEY));
    G = JSON.parse(localStorage.getItem(GKEY));
    E = JSON.parse(localStorage.getItem(EKEY));
    mode = localStorage.getItem(MKEY);
    faces = JSON.parse(localStorage.getItem(FKEY));
  } catch (e) { /* trasig data: börja om */ }
  state.S = S && Array.isArray(S.teams) && Array.isArray(S.log) ? S : freshLek();
  state.Q = Q && Q.p && Q.b ? Q : freshQuiz();
  for (const p of state.Q.p) p.face ??= faces?.[p.id] ?? null;
  state.W = W && Array.isArray(W.used) ? W : freshWheel();
  state.K = K && Array.isArray(K.order) && Number.isInteger(K.i) && K.i >= 0 ? K : freshDeck();
  // Första gången spelar samma lag som på poängtavlan
  state.J = J && Array.isArray(J.teams) && Array.isArray(J.used) && Array.isArray(J.log) ? J : freshJeopardy(state.S.teams.map(t => t.n));
  state.G = G && Array.isArray(G.groups) && Array.isArray(G.wish) && Array.isArray(G.used) && G.ans && G.s ? { ...freshMind(), ...G } : freshMind();
  state.E = E && Array.isArray(E.teams) && Array.isArray(E.wish) && Array.isArray(E.used) && E.of && E.ans && E.cards ? { ...freshSolo(), ...E } : freshSolo();
  state.mode = MODES.includes(mode) ? mode : 'menu';
}
