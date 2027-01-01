// Poängblock med vändblad, som på en gammal analog tavla. Varje siffra är ett kort delat på mitten.
// När siffran ändras faller den övre halvan ner över den undre, och när poäng tas bort fälls den upp igen.
import { reduced } from './fx.js?v=20270101213510';

const digits = n => String(n).padStart(2, '0');
const half = (cls, d) => `<span class="${cls}"><b>${d}</b></span>`;

// Kortens färdiga läge. Minst två siffror: 00, 01 …
export const blocks = n => [...digits(n)].map(d => `<span class="digit">${half('top', d)}${half('bot', d)}</span>`).join('');

// Vänder korten i el, som redan visar siffran to, från siffran from
export function flipBlocks(el, from, to) {
  if (from === to || reduced()) return;
  const now = digits(to), was = digits(from).padStart(now.length, '0').slice(-now.length);
  el.querySelectorAll('.digit').forEach((card, i) => { if (was[i] !== now[i]) turn(card, was[i], now[i], to > from); });
}

function turn(card, was, now, down) {
  // Uppåt är samma rörelse baklänges: bladet ligger nere från början
  const [first, last] = down ? [was, now] : [now, was];
  card.querySelector('.top b').textContent = last;
  card.querySelector('.bot b').textContent = first;
  const leaf = document.createElement('span');
  leaf.className = 'leaf';
  leaf.innerHTML = half('top', first) + half('bot', last);
  card.append(leaf);
  const a = leaf.animate(down
    ? [{ transform: 'rotateX(0deg)', easing: 'cubic-bezier(.55, 0, .9, .6)' }, { transform: 'rotateX(-180deg)', offset: .68, easing: 'ease-out' },
      { transform: 'rotateX(-163deg)', offset: .82, easing: 'ease-in' }, { transform: 'rotateX(-180deg)' }]
    : [{ transform: 'rotateX(-180deg)', easing: 'cubic-bezier(.4, 0, .3, 1)' }, { transform: 'rotateX(0deg)' }],
  { duration: down ? 620 : 420, fill: 'both' });
  a.onfinish = () => {
    card.querySelectorAll('b').forEach(b => { b.textContent = now; });
    leaf.remove();
  };
}
