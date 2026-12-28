// Små hjälpfunktioner som används i hela appen.

export const $ = id => document.getElementById(id);

// Skyddar mot att lagnamn med < > & förstör sidan
export const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const crown = '<svg class="crown" width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-label="Leder"><path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z"/></svg>';

// Liten "studs" på en siffra när den ändras
export function pop(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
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
