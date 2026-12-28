// Spelledarens facit till Jeopardy, för den egna mobilen.
import { CLUES } from './clues.js?v=20261228025817';
import { $, esc } from './utils.js?v=20261228025817';

$('nav').innerHTML = CLUES.map((c, i) => `<a href="#k${i}">${esc(c.name)}</a>`).join('');
$('list').innerHTML = CLUES.map((c, i) => `<section id="k${i}"><h2>${esc(c.name)}</h2>
  ${c.rows.map(([clue, answer], r) => `<div class="row"><b>${(r + 1) * 100}</b><div><strong>${esc(answer)}</strong><p>${esc(clue)}</p></div></div>`).join('')}</section>`).join('');
