// Shared by the cellar's games: a table with the jackpot jar in its title row, and the bet label.
import { h, coinIco } from '../dom.js';
import { createTable, fmt } from '../casino/kit.js';
import { jarEl } from './art.js';

export const xText = (x) => 'x' + x.toLocaleString('en-US');

/** A casino table plus the jar's running total. */
export function createGame(ctx, opts) {
  const t = createTable(ctx, opts);
  const total = h('span'), refresh = t.refresh;
  const pill = h('div', { class: 'jar-pill', role: 'img', 'aria-label': 'Jackpot jar' }, jarEl(0.7), total);
  t.el.classList.add('cellar', 'ce-game');
  t.el.querySelector('.cas-title').prepend(pill);
  t.refresh = () => { refresh(); total.textContent = fmt(ctx.jar()); };
  t.pill = pill;
  return t;
}
/** Two-line button label: a verb over the bet or prize it is about. */
export const label = (verb, coins) => [verb, coins == null ? null : h('small', {}, fmt(coins), ' ', coinIco())];
