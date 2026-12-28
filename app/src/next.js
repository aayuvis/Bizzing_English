/* next.js — THE next step. Home's Continue, #/continue and the end of the welcome all ask nextStep();
   nothing else decides (Finance and India each had two "next" functions that disagreed).
   0. a new child's starting place, until the check is done (placement.js): it decides everything after it
   1. an unfinished stop — an abandoned lesson comes back, never skipped (trap 10)
   2. a spaced check that is due (learning is proved on a later day)
   3. the next stop in the open strands, Word and Sentence first, the least-advanced strand first.
   A placed road is walked from its place. If the place proves too high — the check at that level missed twice — the road
   looks one level lower first, and comes back (`stuck`). When everything from the place up is done, what is below it. */

import { STRANDS } from './curriculum.js';
import { strandOpen, planOpen, levelOpen, headStart, placed } from './model.js';
import { due } from './mastery.js';
import { readingStops, bookStops } from './reading.js';

export function stopsOf(sid) {
  if (sid === 'reading') return [...readingStops(), ...bookStops()];
  const s = STRANDS.find((x) => x.id === sid);
  return s.levels.flatMap((l) => l.stops.map((st) => ({ ...st, strand: sid, level: l.n })));
}

/* a stop at the placed level whose check was missed twice: the place was a little high for this child */
const stuck = (k, st) => placed(k, st.strand) && st.level > 1 && st.level === headStart(k, st.strand) && !k.stops[st.id]?.passed && (k.stops[st.id]?.tries || 0) >= 2;
/* where a road's next stop is looked for: a placed road starts at its place; otherwise the band's start (at most 3), and Reading from its first level */
const floorOf = (k, sid) => (placed(k, sid) ? headStart(k, sid) - (stopsOf(sid).some((st) => stuck(k, st)) ? 1 : 0) : Math.min(headStart(k, sid), 3) - (sid === 'reading' ? 9 : 0));
/* the next stop on ONE road, or null: from its floor up, then anything open below it. In a level, stops for the child's own age first (Reading only: the other roads' order is the teaching order) */
export function frontStop(h, k, sid) {
  if (!strandOpen(k, sid) || !planOpen(h, sid)) return null;
  const age = (st) => (sid === 'reading' && placed(k, sid) && st.band ? Math.abs(st.band - k.band) : 0);
  const todo = stopsOf(sid).filter((st) => levelOpen(k, sid, st.level) && (!st.band || st.band <= k.band + 1) && !k.stops[st.id]?.passed).sort((a, b) => a.level - b.level || age(a) - age(b)), f = floorOf(k, sid);
  return todo.find((st) => st.level >= f) || (placed(k, sid) ? todo[0] : null) || null;
}

export function nextStep(h, k) {
  if (!k) return { kind: 'welcome', href: '#/welcome', title: 'Start' };
  if (k.placeDue && !k.place) return { kind: 'place', href: '#/place/first', title: 'Find your starting place' };
  const all = STRANDS.flatMap((s) => stopsOf(s.id));
  const open = (st) => strandOpen(k, st.strand) && planOpen(h, st.strand) && levelOpen(k, st.strand, st.level) && (!st.band || st.band <= k.band + 1);
  const unfinished = all.filter((st) => k.stops[st.id]?.step && !k.stops[st.id]?.passed && open(st) && !(stuck(k, st) && frontStop(h, k, st.strand)?.level < st.level)).sort((a, b) => (k.stops[b.id].at || 0) - (k.stops[a.id].at || 0))[0];
  if (unfinished) return { kind: 'stop', stop: unfinished, resume: true, href: `#/stop/${unfinished.id}` };
  const d = due(k);
  if (d.length >= 2 || (d.length && Object.keys(k.stops).length > 6)) return { kind: 'check', ids: d, href: '#/practice/check' };
  const fronts = STRANDS.map((s) => ({ s, st: frontStop(h, k, s.id) })).filter((x) => x.st).map(({ s, st }) => ({ st, done: stopsOf(s.id).filter((x) => k.stops[x.id]?.passed).length, n: s.n }));
  if (!fronts.length) return { kind: 'library', href: '#/library', title: 'Every open stop is done' };
  const word = fronts.filter((f) => f.n <= 2);
  const pool = word.length && word.reduce((a, f) => a + f.done, 0) < 4 ? word : fronts;
  pool.sort((a, b) => a.done - b.done || a.n - b.n);
  return { kind: 'stop', stop: pool[0].st, href: `#/stop/${pool[0].st.id}` };
}
