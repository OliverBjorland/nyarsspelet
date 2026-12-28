// Speldata och sparande i webbläsaren (localStorage).
// Nyårslekens nycklar är desamma som i den ursprungliga poängtavlan.

export const CATS = ['Mat & dryck', 'Väder & natur', 'Siffror', 'Prylar & teknik', 'Färger', 'Djur'];
export const MAX_TEAMS = 6;
export const MIN_TEAMS = 2;
export const MAX_PLAYERS = 30;

// Alla bokstäver på hjulet i Randomizer
export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ'];

const KEY = 'nyarsleken-poang-v1';
const QKEY = 'nyarsspelet-quiz-v2';
const WKEY = 'nyarsspelet-hjul-v1';
const KKEY = 'nyarsspelet-kort-v1';
const JKEY = 'nyarsspelet-jeopardy-v1';
const MKEY = 'nyarsleken-mode-v1';

// Nyårsleken: lag med totalpoäng (t) och poäng i aktuell omgång (r)
export const freshLek = () => ({
  teams: [{ n: 'Lag 1', t: 0, r: 0 }, { n: 'Lag 2', t: 0, r: 0 }, { n: 'Lag 3', t: 0, r: 0 }],
  cat: null, round: 1, played: [], hist: [], log: [], started: false,
});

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

// Ett gemensamt objekt så att alla moduler ser samma data.
// S = Nyårsleken, Q = Musikquiz, W = Randomizer, K = Hur många i rummet, J = Jeopardy,
// mode = 'menu' | 'lek' | 'quiz' | 'wheel' | 'deck' | 'jeopardy'
export const state = { S: null, Q: null, W: null, K: null, J: null, mode: 'menu' };

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state.S));
    localStorage.setItem(QKEY, JSON.stringify(state.Q));
    localStorage.setItem(WKEY, JSON.stringify(state.W));
    localStorage.setItem(KKEY, JSON.stringify(state.K));
    localStorage.setItem(JKEY, JSON.stringify(state.J));
    localStorage.setItem(MKEY, state.mode);
  } catch (e) { /* privat läge eller fullt minne: spelet fungerar ändå */ }
}

export function load() {
  let S = null, Q = null, W = null, K = null, J = null, mode = null;
  try {
    S = JSON.parse(localStorage.getItem(KEY));
    Q = JSON.parse(localStorage.getItem(QKEY));
    W = JSON.parse(localStorage.getItem(WKEY));
    K = JSON.parse(localStorage.getItem(KKEY));
    J = JSON.parse(localStorage.getItem(JKEY));
    mode = localStorage.getItem(MKEY);
  } catch (e) { /* trasig data: börja om */ }
  state.S = S && S.teams ? S : freshLek();
  state.Q = Q && Q.p && Q.b ? Q : freshQuiz();
  state.W = W && Array.isArray(W.used) ? W : freshWheel();
  state.K = K && Array.isArray(K.order) && Number.isInteger(K.i) && K.i >= 0 ? K : freshDeck();
  // Första gången spelar samma lag som i Nyårsleken
  state.J = J && Array.isArray(J.teams) && Array.isArray(J.used) && Array.isArray(J.log) ? J : freshJeopardy(state.S.teams.map(t => t.n));
  state.mode = ['menu', 'lek', 'quiz', 'wheel', 'deck', 'jeopardy'].includes(mode) ? mode : 'menu';
}
