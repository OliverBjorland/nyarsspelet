// Små hjälpfunktioner som används i hela appen.

export const $ = id => document.getElementById(id);

// Skyddar mot att lagnamn med < > & förstör sidan
export const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const crown = '<svg class="crown" width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-label="Leder"><path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z"/></svg>';

// Ikoner till knapparna, ritade i samma stil
const ICONS = {
  gear: '<path d="M10.3 3h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L1.4 15.3v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z" transform="translate(.9 -.7) scale(.925)"/><circle cx="12" cy="12" r="3.2"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  undo: '<path d="M8 4L3.5 8.5 8 13M4 8.5h10a6 6 0 0 1 0 12H8"/>',
  left: '<path d="M20 12H4M10.500 5.500L4 12l6.500 6.500"/>',
  right: '<path d="M4 12h16M13.500 5.500L20 12l-6.500 6.500"/>',
  people: '<circle cx="9" cy="8" r="4"/><path d="M2 20.500c0-4 3-6.500 7-6.500s7 2.500 7 6.500M16 4.300a4 4 0 0 1 0 7.400M18.500 14.600c2.200.9 3.500 3 3.500 5.900"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v1.500A4 4 0 0 0 7 10.500M17 5h4v1.500a4 4 0 0 1-4 4M12 14v6M7.500 20.500h9"/>',
  restart: '<path d="M20 12a8 8 0 1 1-2.600-5.900M20 3v5h-5"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v.01M21 17.500V21h-3.500M14 21v-.01"/>',
  expand: '<path d="M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6"/>',
  shrink: '<path d="M3 9h6V3M21 9h-6V3M3 15h6v6M21 15h-6v6"/>',
  home: '<path d="M3 3h7.500v7.500H3zM13.500 3H21v7.500h-7.500zM3 13.500h7.500V21H3zM13.500 13.500H21V21h-7.500z"/>',
};
export const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

// Liten "studs" på en siffra när den ändras
export function pop(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
}

// Kort kännetecken för en selfie, så att mobilen bara behöver skicka bilden när den är ny
export const faceKey = face => (face ? face.length + face.slice(-16) : '');

// Ritar bara om när något har ändrats. Annars kan en knapp bytas ut precis när man trycker på den.
export function setHTML(el, html) {
  if (el.__html === html) return false;
  el.innerHTML = html;
  el.__html = html;
  return true;
}

// Lagets eller spelarens poäng räknas bara som ledning om någon är ensam bäst och har mer än 0
export function leaderScore(scores) {
  const max = Math.max(0, ...scores);
  return max > 0 && scores.filter(s => s === max).length === 1 ? max : null;
}

// Slumptal 0 till n−1 där alla är lika troliga
export function randomInt(n) {
  const limit = Math.floor(2 ** 32 / n) * n;
  const a = new Uint32Array(1);
  do crypto.getRandomValues(a); while (a[0] >= limit);
  return a[0] % n;
}

// Text från mobilerna: inga dubbla mellanslag och inte för lång
export const tidy = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
// Stora och små bokstäver, mellanslag, skiljetecken och "en/ett" framför ska inte skilja två svar åt
export const answerKey = t => t.toLocaleLowerCase('sv').replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim().replace(/^(en|ett) (?=.)/, '') || t;
export const capital = t => t.charAt(0).toLocaleUpperCase('sv') + t.slice(1);

// Nästa tema eller kategori: { t: texten, by: spelaren som önskade }. De färdiga kommer inte tillbaka
// förrän alla har använts, och ett önskat kommer högst varannan gång.
// g = spelets läge med wish, used och packs. now = det som visas just nu.
export function nextPrompt(g, packs, now) {
  if (g.wish.length && !now?.by) return g.wish.splice(randomInt(g.wish.length), 1)[0];
  const all = Object.keys(packs).filter(k => g.packs.includes(k)).flatMap(k => packs[k].themes);
  let left = all.filter(t => !g.used.includes(t));
  if (!left.length) {
    g.used = g.used.filter(t => !all.includes(t));
    left = all.filter(t => t !== now?.t);
  }
  const t = left[randomInt(left.length)];
  g.used.push(t);
  return { t, by: null };
}
