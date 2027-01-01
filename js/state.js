// Speldata och sparande i webbläsaren (localStorage).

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

// Ett gemensamt objekt så att alla moduler ser samma data.
// S = Poängtavla, Q = Musikquiz, W = Randomizer, K = Hur många i rummet, J = Jeopardy, G = Snillen spekulerar,
// mode = 'menu' | 'lek' | 'quiz' | 'wheel' | 'deck' | 'jeopardy' | 'mind'
export const state = { S: null, Q: null, W: null, K: null, J: null, G: null, mode: 'menu' };

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state.S));
    localStorage.setItem(QKEY, JSON.stringify(state.Q));
    localStorage.setItem(WKEY, JSON.stringify(state.W));
    localStorage.setItem(KKEY, JSON.stringify(state.K));
    localStorage.setItem(JKEY, JSON.stringify(state.J));
    localStorage.setItem(GKEY, JSON.stringify(state.G));
    localStorage.setItem(MKEY, state.mode);
  } catch (e) { /* privat läge eller fullt minne: spelet fungerar ändå */ }
}

export function load() {
  let S = null, Q = null, W = null, K = null, J = null, G = null, mode = null;
  try {
    S = JSON.parse(localStorage.getItem(KEY));
    Q = JSON.parse(localStorage.getItem(QKEY));
    W = JSON.parse(localStorage.getItem(WKEY));
    K = JSON.parse(localStorage.getItem(KKEY));
    J = JSON.parse(localStorage.getItem(JKEY));
    G = JSON.parse(localStorage.getItem(GKEY));
    mode = localStorage.getItem(MKEY);
  } catch (e) { /* trasig data: börja om */ }
  state.S = S && Array.isArray(S.teams) && Array.isArray(S.log) ? S : freshLek();
  state.Q = Q && Q.p && Q.b ? Q : freshQuiz();
  state.W = W && Array.isArray(W.used) ? W : freshWheel();
  state.K = K && Array.isArray(K.order) && Number.isInteger(K.i) && K.i >= 0 ? K : freshDeck();
  // Första gången spelar samma lag som på poängtavlan
  state.J = J && Array.isArray(J.teams) && Array.isArray(J.used) && Array.isArray(J.log) ? J : freshJeopardy(state.S.teams.map(t => t.n));
  state.G = G && Array.isArray(G.groups) && Array.isArray(G.wish) && Array.isArray(G.used) && G.ans && G.s ? { ...freshMind(), ...G } : freshMind();
  state.mode = ['menu', 'lek', 'quiz', 'wheel', 'deck', 'jeopardy', 'mind'].includes(mode) ? mode : 'menu';
}
