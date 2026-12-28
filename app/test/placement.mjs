/* placement.mjs — "Find my starting place" (src/placement.js): its questions are fair (one right answer, not
   in the text, options distinct and never two that could both be right, no favourite slot), its scoring maps
   answers to levels sensibly, headStart honours the place, and placement never passes a stop, pays a coin or
   touches mastery. The checker itself is shown to catch a planted bad item before it is trusted. */
import { readFileSync } from 'node:fs';
import { T, tally } from './_mem.mjs';
import { keys, make, check, _test } from '../src/items.js';
import { ASK, RANGE, RUNGS, MAX_Q, READ_N, newClimb, climbMark, climbStart, askItem, rungsFor, firstRung, readingPart, readingNext, applyPlace, derive, gameLevel, passageOk, levelOf } from '../src/placement.js';
import { STRANDS } from '../src/curriculum.js';
import { newHousehold, newKid, addKid, levelOpen, headStart, strandOpen } from '../src/model.js';
import { nextStep, frontStop, stopsOf } from '../src/next.js';
import { feedPlace } from '../src/feed.js';
import { passage } from '../src/reading.js';
import { migrate, VERSION } from '../src/store.js';
import { makeBackup, KID_FIELDS } from '../src/backup.js';
import { kidSafe } from '../src/safe.js';
const { ok, done } = tally('placement');

const lex = JSON.parse(readFileSync(new URL('../public/data/bee-words.json', import.meta.url)));
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const inText = (needle, hay) => new RegExp(`(^| )${norm(needle).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`).test(norm(hay));
const { sameSense } = _test;

/* the fairness checker, one item → a list of faults */
function faults(it, { passage: isPassage = false } = {}) {
  const f = [];
  if (it.type !== 'mc' || it.options.length < (it.kind === 'conj' ? 3 : 4)) f.push('too few options');
  if (new Set(it.options.map(norm)).size !== it.options.length) f.push(`options repeat: ${it.options.join(' | ')}`);
  if (!check(it, it.answer) || it.options.some((_, i) => i !== it.answer && check(it, i))) f.push('not exactly one right option');
  const right = it.options[it.answer];
  if (!isPassage && !it.options.every((o) => inText(o, `${it.prompt} ${it.sub || ''}`)) && (inText(right, it.prompt) || inText(right, it.sub || ''))) f.push(`the answer "${right}" is in the question`);
  if (/Meaning$/.test(it.kind)) it.options.forEach((o, i) => { if (i !== it.answer && sameSense(o, right)) f.push(`"${o}" could also be right beside "${right}"`); });
  return f;
}

/* 0. the checker catches what it should (proved by breaking: a planted bad item must fail) */
const good = make('suffixMeaning', 'ful:0', { band: 3, lex });
ok('the checker passes a fair item', faults(good).length === 0);
ok('…and catches repeated options', faults({ ...good, options: [good.options[0], ...good.options.slice(0, 3)] }).length > 0);
ok('…and catches an answer in the question', faults({ ...good, prompt: `${good.prompt} (${good.options[good.answer]})` }).length > 0);
ok('…and catches two options that could both be right ("full of" beside "full of; like")', faults({ ...good, options: good.options.map((o, i) => (i === good.answer ? 'full of' : i === (good.answer + 1) % 4 ? 'full of; like' : o)) }).length > 0);

/* 1. every question the climb can ask: 150 children, both roads, ten levels, three questions a level */
{ const slots = [0, 0, 0, 0]; let n = 0, bad = '';
  for (let s = 0; s < 150; s++) for (const sid of ['word', 'sentence']) {
    const used = new Set(), seen = new Set(), ans = new Set();
    for (let L = 1; L <= 10; L++) for (let q = 0; q < 3; q++) {
      const it = askItem(sid, L, q, lex, 'kid' + s, used); if (!it) { bad ||= `${sid} ${L}: no question ${q + 1} for seed ${s}`; continue; }
      n++; if (it.options.length === 4) slots[it.answer]++;
      const f = faults(it); if (f.length) bad ||= `${it.id}: ${f[0]}`;
      const r = norm(it.options[it.answer]); if (seen.has(it.id) || ans.has(r)) bad ||= `seed ${s}: ${it.id} or its answer comes twice`; seen.add(it.id); ans.add(r);
      if (it.level !== L || it.strand !== sid) bad ||= `${it.id}: not marked with its level`;
      if (it.kind === 'word2def') { const w = it.id.split(':')[1]; if (!kidSafe(w, lex.words[w][0])) bad ||= `${it.id}: not kidSafe`; }
    } }
  ok(`every question the check can ask is fair, new and on its level (${n} drawn)${bad ? ' — ' + bad : ''}`, !bad && n === 9000);
  ok(`no favourite answer slot (${slots.join('/')})`, slots.every((x) => x > n * 0.15 && x < n * 0.35)); }
for (const sid of ['word', 'sentence']) for (let L = 1; L <= 10; L++) { const level = STRANDS.find((s) => s.id === sid).levels[L - 1]; ok(`${sid} ${L}: its written questions come from that level's own stops`, ASK[sid][L].filter((x) => /^[ws]\d/.test(x)).every((id) => level.stops.some((st) => st.id === id))); }
ok('the same child on the same try gets the same question', askItem('word', 3, 0, lex, 'a').id === askItem('word', 3, 0, lex, 'a').id);
ok('another try draws different ones', [1, 3, 5, 7, 9].some((L) => askItem('word', L, 0, lex, 'a').id !== askItem('word', L, 0, lex, 'b').id));
ok('with no dictionary, level 2 still asks', askItem('word', 2, 0, null, 'a')?.options.length === 4);

/* every prefix, suffix and root meaning item in the engine: no wrong option that could also be right */
let senseBad = '';
for (const kind of ['prefixMeaning', 'suffixMeaning', 'rootMeaning']) for (const band of [1, 3]) for (const k of keys(kind, { band, lex })) { const f = faults(make(kind, k, { band, lex })); if (f.length) senseBad ||= `${kind}:${k}: ${f[0]}`; }
ok(`no prefix, suffix or root question offers two meanings that could both be right${senseBad ? ' — ' + senseBad : ''}`, !senseBad);

/* 2. the climb: it gets harder as a child gets things right, steps down when they do not, and always ends */
const run = (band, knows, at) => { const c = newClimb(band, at), path = [c.at]; while (!c.over) { climbMark(c, knows(c.at)); if (c.at !== path.at(-1) && !c.over) path.push(c.at); } return { c, path, start: climbStart(c) }; };
for (const b of [1, 2, 3]) {
  const { lo, hi } = RANGE[b];
  ok(`band ${b}: all right climbs to ${hi}, harder every time`, (() => { const r = run(b, () => true); return r.start === hi && r.path.every((x, i) => !i || x > r.path[i - 1]); })());
  ok(`band ${b}: all missed starts at ${lo}`, run(b, () => false).start === lo);
  let bad = ''; for (let t = lo; t <= hi; t++) for (let at = lo; at <= RANGE[b].at; at++) { const r = run(b, (L) => L < t, at); if (r.start !== t || r.c.n > MAX_Q) bad ||= `knows below ${t}, from ${at}: start ${r.start} after ${r.c.n}`; }
  ok(`band ${b}: a child who knows everything below a level starts exactly there, wherever the climb may begin${bad ? ' — ' + bad : ''}`, !bad);
}
ok('age matters: the same answers place an older child differently', run(1, () => true).start < run(2, () => true).start && run(2, () => true).start < run(3, () => true).start && run(1, () => false).start < run(3, () => false).start);
{ /* a noisy child — right 92% of the time below their level, 20% above it: within one level, nine times in ten */
  let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; let near = 0, n = 0, q = 0;
  for (const b of [1, 2, 3]) for (let t = RANGE[b].lo; t <= RANGE[b].hi; t++) for (let i = 0; i < 400; i++) { const r = run(b, (L) => rnd() < (L < t ? 0.92 : 0.2)); n++; q += r.c.n; if (Math.abs(r.start - t) <= 1) near++; }
  ok(`slips and lucky guesses still land within one level (${Math.round(100 * near / n)}%, ${(q / n).toFixed(1)} questions a part)`, near / n > 0.9 && q / n < 9); }

/* 3. reading */
for (const [L, ids] of Object.entries(RUNGS)) for (const id of ids) { const p = passage(id); ok(`${id}: held in all three markets, not awaiting review, on Reading level ${L}, ${READ_N} fair questions`, passageOk(p) && levelOf(p) === +L);
  for (const s of ['a', 'b', 'c']) { const r = readingPart(+L, s); ok(`…and asks ${READ_N} of its own`, r.items.length === READ_N && r.items.every((it) => faults(it, { passage: true }).length === 0) && new Set(r.items.map((x) => x.id)).size === READ_N); } }
ok('a passage is never above the age’s range', [1, 2, 3].every((b) => rungsFor(b).every((n) => n <= RANGE[b].hi)) && firstRung(10, 10, 1) === 5 && firstRung(1, 1, 1) === 1 && firstRung(6, 7, 3) === 6);
const R = (level, right) => ({ level, right });
ok('three of three reads a harder one; fewer than two, an easier one; two settles it', readingNext([R(3, 3)], 2).next === 5 && readingNext([R(3, 1)], 2).next === 2 && readingNext([R(3, 2)], 2).start === 3);
ok('never more than two passages', [0, 1, 2, 3].every((a) => [0, 1, 2, 3].every((b) => readingNext([R(3, a), R(5, b)], 2).start)));
ok('the second passage refines the first', readingNext([R(3, 3), R(5, 0)], 2).start === 4 && readingNext([R(3, 3), R(5, 3)], 2).start === 6 && readingNext([R(3, 0), R(2, 3)], 2).start === 3 && readingNext([R(3, 0), R(2, 0)], 2).start === 1);
ok('at the ends there is nothing further to read', readingNext([R(5, 3)], 1).start === 5 && readingNext([R(1, 0)], 1).start === 1);

/* 4. the result sets every road */
const res = { word: 7, sentence: 5, reading: 6 }, d = derive(res, 2);
ok(`the four roads nobody is tested on start a little below (${JSON.stringify(d)})`, d.writing === 4 && d.speaking === 5 && d.literature === 5 && d.language === 5 && STRANDS.every((s) => d[s.id] >= 1));
const fam = { parent: { plan: 'family' }, kids: [] }, k1 = newKid('Ira', 2, 'x'); k1.placeDue = true;
ok('until the check is done, it is the next step', nextStep(fam, k1).href === '#/place/first');
const before = JSON.stringify({ ...k1, place: 0, placeDue: 0, games: 0 }), wallet0 = localStorage.getItem('bizzing.wallet'), act0 = localStorage.getItem('bizzing.activity');
applyPlace(k1, res, { exact: true, now: T });
ok('the place holds all seven roads, the band and the day', STRANDS.every((s) => k1.place[s.id] === d[s.id]) && k1.place.band === 2 && k1.place.at === T && !k1.placeDue);
ok('it passes no stop, pays nothing, touches no mastery, mistakes or days', JSON.stringify({ ...k1, place: 0, placeDue: 0, games: 0 }) === before && localStorage.getItem('bizzing.wallet') === wallet0 && localStorage.getItem('bizzing.activity') === act0);
ok('each road opens up to its start and no further', STRANDS.every((s) => levelOpen(k1, s.id, d[s.id]) && (d[s.id] === 10 || !levelOpen(k1, s.id, d[s.id] + 1))));
ok('a road that waits on another opens when the place is past it', strandOpen(k1, 'writing') && strandOpen(k1, 'language') && !strandOpen(newKid('N', 1, 'x'), 'writing'));
ok('the journey starts at the place, on every road', STRANDS.every((s) => frontStop(fam, k1, s.id)?.level === d[s.id]) && nextStep(fam, k1).stop.strand === 'word' && nextStep(fam, k1).stop.level === 7);
ok('the feed reads the placed level', feedPlace(fam, k1).level === 7);
ok('two children of one age, two places, two journeys', (() => { const a = newKid('A', 2, 'x'), b = newKid('B', 2, 'x'); applyPlace(a, { word: 1, sentence: 1, reading: 1 }, { exact: true }); applyPlace(b, { word: 6, sentence: 4, reading: 5 }, { exact: true }); return nextStep(fam, a).stop.level === 1 && nextStep(fam, b).stop.level === 6; })());
ok('one place, two ages: the first story suits the age', (() => { const a = newKid('A', 2, 'x'), b = newKid('B', 3, 'x'), q = { word: 5, sentence: 5, reading: 5 }; applyPlace(a, q, { exact: true }); applyPlace(b, q, { exact: true }); return frontStop(fam, a, 'reading').band === 2 && frontStop(fam, b, 'reading').band === 3; })());
ok('games never played begin at the child’s level; a played one keeps its own', k1.games.root.level === gameLevel(7) && k1.games.builder.level === 3 && (() => { const k = newKid('G', 2, 'x'); k.games.root = { level: 2, plays: 3 }; applyPlace(k, res); return k.games.root.level === 2; })());

/* 5. the journey from there on: too high is noticed, and nothing below is out of reach */
{ const id = frontStop(fam, k1, 'word').id; k1.stops[id] = { step: 1, tries: 1, at: T };
  ok('one missed check: the same stop comes back', nextStep(fam, k1).stop.id === id);
  k1.stops[id].tries = 2; ok('missed twice at the start: the road looks one level lower first', nextStep(fam, k1).stop.level === 6 && frontStop(fam, k1, 'word').level === 6);
  for (const st of stopsOf('word').filter((x) => x.level === 6)) k1.stops[st.id] = { passed: true, at: T };
  ok('…and comes back to it after', frontStop(fam, k1, 'word').id === id); }
{ const k = newKid('Top', 3, 'x'); applyPlace(k, { word: 10, sentence: 10, reading: 10 }, { exact: true }); for (const st of stopsOf('word').filter((x) => x.level === 10)) k.stops[st.id] = { passed: true };
  ok('everything from the place up is done: the road goes back for what is below', frontStop(fam, k, 'word')?.level === 1); }

/* 6. taken again */
const k3 = newKid('Sam', 2, 'x'); k3.place = { word: 4, reading: 3, at: T };   // a place from the old check: two roads
ok('a place from the first version still holds, and its other roads keep the age’s start', headStart(k3, 'word') === 4 && headStart(k3, 'sentence') === 2);
applyPlace(k3, { word: 2, sentence: 1, reading: 5 });
ok('the child’s own retake never lowers a start, and can raise one', k3.place.word === 4 && k3.place.reading === 5 && k3.place.sentence === 2);
applyPlace(k3, { word: 2, sentence: 1, reading: 1 }, { exact: true }); ok('a fresh start from the grown-ups’ page may go down', k3.place.word === 2 && k3.place.reading === 1);
ok('a place is held to 1–10', headStart({ band: 1, place: { word: 19 } }, 'word') === 10 && headStart({ band: 3, place: { word: 0 } }, 'word') === 1);
{ const k0 = newKid('Bo', 2, 'x'); ok('a child already here with no place is not sent to the check', nextStep(fam, k0).stop?.level === 2); }

/* 7. the store and the backup */
const old = migrate({ v: 2, parent: { plan: 'free' }, kids: [{ id: 'a', stops: {}, reading: {}, writing: {} }] });
ok('store v2 → v3 gives every child an empty place', VERSION >= 3 && old.v === VERSION && old.kids[0].place === null);
ok('a backup carries the place (progress, not a name)', KID_FIELDS.includes('place') && makeBackup({ v: 3, parent: {}, kids: [k3] }).kids[0].place.word === 2);
ok('a new child has no place until the check is taken', newKid('Z', 2, 'x').place === null);

done();
