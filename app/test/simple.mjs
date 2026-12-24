/* simple.mjs — the five-tab layout's lists (views/simple.js) agree with the app's own: every Play card is a door on
   Explore, with its hub's name, world and modes; every tool is a door, by its own route and title. Explore keeps small
   copies so the first screen stays under its budget; this is what stops them drifting. */
import { EXPLORE_GAMES, EXPLORE_TOOLS } from '../src/data/explore.js';
import { CARDS, HUBS } from '../src/hubs.js';
import { GAMES } from '../src/games.js';
import { TOOLS } from '../src/tools.js';
let fail = 0, n = 0; const ok = (m, c, x = '') => { n++; if (!c) { fail++; console.log('✗', m, x); } };
ok('Explore has a door for every Play card, in the same order', EXPLORE_GAMES.map((g) => g[0]).join() === CARDS.join(), EXPLORE_GAMES.map((g) => g[0]).join());
for (const [id, href, name, sub, world] of EXPLORE_GAMES) {
  if (HUBS[id]) ok(`${id}: the hub's name, world and modes`, name === HUBS[id].name && world === HUBS[id].world && sub === HUBS[id].modes.map((m) => GAMES[m].name).join(' · ') && href === `#/play/${id}`, JSON.stringify({ name, world, sub }));
  else if (GAMES[id]) ok(`${id}: the game's name and world`, name === GAMES[id].name && world === GAMES[id].world && href === `#/play/${id}`, JSON.stringify({ name, world }));
}
ok('Explore has a door for every tool, with its route and title', EXPLORE_TOOLS.length === TOOLS.length && TOOLS.every((t, i) => EXPLORE_TOOLS[i][0] === t.id && EXPLORE_TOOLS[i][1] === t.href && EXPLORE_TOOLS[i][2] === t.title && EXPLORE_TOOLS[i][3] === t.kick));
console.log(fail ? `simple: ${fail} FAILED of ${n}` : `simple: all ${n} passed`);
process.exit(fail ? 1 : 0);
