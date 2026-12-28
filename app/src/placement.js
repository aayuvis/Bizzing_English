/* placement.js — "Find my starting place": the check every new child takes at the end of the welcome (owner, 28 Dec
   2026: "a placement test in the beginning with progressive hard questions… the level along with the age group should
   define where the kids start and their journey from there on"). Pure: no DOM.

   THREE PARTS. Words and Sentences are each a CLIMB through their own road's ten levels, asked with that level's own
   questions (items.js, the written stops); then Reading: one or two held passages, read on screen, three questions each.

   THE CLIMB (newClimb, climbMark). At a level a child gets up to three questions: two right clears it, two missed does
   not ("I don't know yet" is a miss, so nobody has to guess). Cleared, it goes up two levels; not cleared, down — until
   the line between what is known and what is not is found, or MAX_Q questions are asked. The START is the first level
   not cleared: where there is something to learn.

   AGE AND LEVEL TOGETHER. The band sets where the climb begins and how far it can go (RANGE), so the questions are fair
   for the age; the answers set the level inside it. A six-year-old can reach level 5, a nine-year-old 8, a twelve-year-
   old 10; a twelve-year-old who misses everything starts at 2, never on rhymes.

   READING. The first passage is picked from how the other two parts went; three of three goes up a rung, two of three
   stays, fewer goes down a rung.

   THE OTHER FOUR ROADS are not tested (writing and speaking are never marked by a program), so they start a little
   BELOW what was shown (derive): Writing under Sentence and Reading, Speaking and Literature under Reading, Language
   under Word.

   It writes k.place = { word … language, band, at }, which model.headStart reads to open levels and next.js to choose
   the journey; and it sets the level the word and sentence games begin at, where the child has never played them.
   What it never does: mark a stop passed, pay a coin, touch mastery (mastery.js is the only door), count a day's
   answers or add to the mistakes deck. Taken again by the child it only moves a start forward; only the grown-ups'
   page can ask for a fresh start that may go down — and even then nothing passed is lost. */

import { make, keys, passageItems } from './items.js';
import { rng, shuffle } from './rand.js';
import { passage, levelOf, shippable } from './reading.js';
import { bandStart, headStart } from './model.js';
import { STRANDS } from './curriculum.js';
import { AUTHORED } from './authored.js';
import { kidSafe } from './safe.js';

export const RANGE = { 1: { lo: 1, at: 1, hi: 5 }, 2: { lo: 1, at: 2, hi: 8 }, 3: { lo: 2, at: 4, hi: 10 } };
export const rangeOf = (band) => RANGE[band] || RANGE[2];
export const STEP = 2, NEED = 2, MAX_Q = 12, READ_N = 3, MAX_PASSAGES = 2, DERIVED_CAP = 6;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/* ---------- the climb ---------- */
/* won: the highest level cleared (or one below the range); lost: the lowest not cleared (or one above it) */
export function newClimb(band, at) { const r = rangeOf(band); return { lo: r.lo, hi: r.hi, won: r.lo - 1, lost: r.hi + 1, at: clamp(at ?? r.at, r.lo, r.hi), right: 0, wrong: 0, n: 0, over: false }; }
export function climbMark(c, ok) {
  if (c.over) return c;
  c.n++; if (ok) c.right++; else c.wrong++;
  const cleared = c.right >= NEED, failed = c.wrong >= NEED;
  if (cleared) c.won = Math.max(c.won, c.at); else if (failed) c.lost = Math.min(c.lost, c.at);
  if (cleared || failed) {
    c.right = c.wrong = 0;
    if (c.won + 1 >= c.lost) c.over = true;
    else c.at = cleared ? Math.min(c.at + STEP, c.lost - 1) : Math.max(c.at - STEP, c.won + 1);
  }
  if (c.n >= MAX_Q) c.over = true;
  return c;
}
export const climbStart = (c) => clamp(c.won + 1, c.lo, c.hi);

/* ---------- the questions ---------- */
/* what each level asks: an engine kind, or a written stop's id */
export const ASK = {
  word: { 1: ['rhyme', 'oddrime', 'rhyme'], 2: ['w2-opposite', 'word2def', 'w2-opposite'], 3: ['prefixMeaning'], 4: ['suffixMeaning'], 5: ['rootMeaning', 'rootFind'], 6: ['w6-families', 'w6-build'], 7: ['w7-myth-heroes', 'w7-myth-story-inside'], 8: ['w8-formal', 'w8-purpose'], 9: ['w9-strength', 'w9-feeling'], 10: ['w10-meanings', 'w10-clues'] },
  sentence: { 1: ['which:tapNouns', 'which:tapVerb'], 2: ['subject', 's2-tense', 's2-agree'], 3: ['clause'], 4: ['conj'], 5: ['s5-apostrophe', 's5-speech'], 6: ['s6-join', 's6-fold'], 7: ['s7-name', 's7-vary'], 8: ['s8-spot', 's8-fix'], 9: ['s9-spot', 's9-effect'], 10: ['s10-meet', 's10-check'] },
};
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const DEF = 0, Y = 3;
const BE = /^(is|are|was|were|am|be|been|being|has|have|had|do|does|did|can|will|may)$/i;

/* "Which word is the noun?" from the tap stops' own sentences: one right word in the line, three others from it */
function which(kind, key, ctx) {
  const it = make(kind, key, ctx), verb = kind === 'tapVerb'; if (it.answer.length !== 1) return null;
  const right = it.tokens[it.answer[0]]; if (verb && BE.test(right)) return null;
  const seen = new Set([norm(right)]), rest = it.tokens.filter((t, i) => !it.punct?.[i] && !it.answer.includes(i) && /^[A-Za-z']{2,}$/.test(t) && !BE.test(t) && !seen.has(norm(t)) && seen.add(norm(t)));
  if (rest.length < 3 || it.tokens.filter((t) => norm(t) === norm(right)).length > 1) return null;
  const R = rng('which:' + kind + key), options = shuffle(R, [right, ...shuffle(R, rest).slice(0, 3)]);
  return { id: `which:${kind}:${key}`, kind: 'which', type: 'mc', prompt: `Which word is the ${verb ? 'verb, the doing word' : 'noun, the name of a person, place or thing'}?`, sub: it.tokens.join(' ').replace(/ ([.,!?;:])/g, '$1'), options, answer: options.indexOf(right), select: true, explain: `“${right}” is the ${verb ? 'verb: it is what happens' : 'noun: it names something'}.` };
}
/* one clause among three phrases (the Phrase or clause? bank: two choices would be half a guess) */
function clause(key, ctx) {
  const all = keys('phraseClause', ctx).map((k) => make('phraseClause', k, ctx)), me = all.find((x) => x.id === 'phraseClause:' + key); if (!me || me.answer !== 1) return null;
  const R = rng('clause:' + key), options = shuffle(R, [me.prompt, ...shuffle(R, all.filter((x) => x.answer === 0).map((x) => x.prompt)).slice(0, 3)]);
  return { id: 'clause:' + key, kind: 'clause', type: 'mc', prompt: 'Which one is a clause? A clause has somebody or something doing something.', options, answer: options.indexOf(me.prompt), explain: `“${me.prompt}” has a subject and a verb, so it is a clause. The others are phrases.` };
}
const rightOf = (it) => norm(it.options[it.answer]);

/* The nth question (0, 1, 2) at a level of a road. `used` collects ids, answers and subjects so nothing repeats in one check. */
export function askItem(sid, level, n, lex, seed = '', used = new Set()) {
  const list = ASK[sid][level]; let kind = list[n % list.length]; const ctx = { band: 3, lex };
  if (kind === 'word2def' && !lex?.pools?.def?.length) kind = 'w2-opposite';
  let ks, mk;
  if (AUTHORED.has(kind)) { const c = { ...ctx, stop: kind }; ks = keys('authored', c); mk = (k) => make('authored', k, c); }
  else if (kind.startsWith('which:')) { const w = kind.slice(6); ks = keys(w, ctx); mk = (k) => which(w, k, ctx); }
  else if (kind === 'clause') { ks = keys('phraseClause', ctx); mk = (k) => clause(k, ctx); }
  else {
    ks = keys(kind, kind === 'word2def' ? { ...ctx, band: 1 } : ctx); mk = (k) => make(kind, k, ctx);
    if (kind === 'word2def') {   // a plain headword: no plurals; one of Bee's year-1 words
      const L = lex.words;
      ks = ks.filter((w) => L[w][Y] === 1 && w.length >= 4 && w.length <= 8 && kidSafe(w, L[w][DEF]) && /^[a-z]+$/.test(w) && !/s$/.test(w));
    }
  }
  const sub = (k) => (/Meaning$|^rootFind$/.test(kind) ? kind.slice(0, 4) + ':' + String(k).split(':')[0] : kind + ':' + k);
  for (const k of shuffle(rng(`place:${seed}:${sid}:${level}:${n}`), ks)) {
    if (used.has(sub(k))) continue;
    const it = mk(k); if (!it || it.options.length < 3 || used.has('=' + rightOf(it))) continue;
    used.add(sub(k)); used.add('=' + rightOf(it));
    return { ...it, strand: sid, level };
  }
  return null;
}

/* ---------- reading ---------- */
/* two short held passages a rung (test/placement.mjs: shipped in all three markets, no review pending, on that level) */
export const RUNGS = { 1: ['aesop-hare-tortoise', 'aesop-lion-mouse'], 2: ['grimm-old-man', 'grimm-elves'], 3: ['jungle-mowgli', 'secretgarden-door'], 5: ['justso-camel', 'dragons-book-beasts'], 6: ['saki-window', 'carol-scrooge'], 9: ['bacon-studies', 'faraday-cup'] };
export const rungsFor = (band) => { const r = rangeOf(band); return Object.keys(RUNGS).map(Number).filter((n) => n <= r.hi && (n >= r.lo)); };
export const firstRung = (word, sentence, band) => { const want = Math.floor((word + sentence) / 2), rs = rungsFor(band); return rs.filter((n) => n <= want).at(-1) || rs[0]; };
export function readingPart(rung, seed = '') {
  const p = passage(shuffle(rng('place-read:' + seed + rung), RUNGS[rung])[0]), items = passageItems(p), qs = p.questions;
  /* the first two that ask what happened, then the first that asks why */
  const lit = qs.map((q, i) => (q.depth === 'literal' ? i : -1)).filter((i) => i >= 0).slice(0, 2), inf = qs.findIndex((q) => q.depth !== 'literal'), pick = [...lit, inf].filter((i) => i >= 0);
  for (let j = 0; pick.length < READ_N && j < qs.length; j++) if (!pick.includes(j)) pick.push(j);
  return { level: rung, passage: p, items: pick.slice(0, READ_N).map((i) => items[i]) };
}
/* reads: [{ level, right }] in the order read → { next: rung } to read another, or { start } */
export function readingNext(reads, band) {
  const { lo, hi } = rangeOf(band), rs = rungsFor(band), a = reads[0], last = reads.at(-1), i = rs.indexOf(last.level);
  if (reads.length < MAX_PASSAGES && last.right !== READ_N - 1) { const n = rs[i + (last.right >= READ_N ? 1 : -1)]; if (n) return { next: n }; }
  const own = last.right >= READ_N ? last.level + 1 : last.right === READ_N - 1 ? last.level : last.level - 1;
  if (reads.length === 1) return { start: clamp(own, lo, hi) };
  /* the second passage only refines the first: never past the rung that was missed, never below the one that was cleared */
  return { start: clamp(last.level > a.level ? Math.max(own, a.level + 1) : Math.min(own, a.level), lo, hi) };
}
export const passageOk = (p) => !!p && shippable(p) && !p.needsReview && (p.questions || []).length >= READ_N;
export { levelOf };

/* ---------- the result ---------- */
export function derive({ word, sentence, reading }, band) {
  const { lo } = rangeOf(band), d = (n) => clamp(n, lo, DERIVED_CAP);
  return { word, sentence, reading, writing: d(Math.min(sentence, reading) - 1), speaking: d(reading - 1), literature: d(reading - 1), language: d(word - 2) };
}
/* which game a road's start sets, and at what level (1–5), if it has never been played */
export const GAME_ROAD = { builder: 'sentence', rush: 'sentence', root: 'word', figure: 'literature', duel: 'literature' };
export const gameLevel = (start) => clamp(Math.ceil(start / 2), 1, 5);

/* Write the result. exact (straight after the welcome, or a fresh start asked for by the grown-up): the start is what
   the check showed. Otherwise it only moves forward: never below the start the child already has. */
export function applyPlace(k, res, { exact = false, now = Date.now() } = {}) {
  const all = derive(res, k.band), place = { at: now, band: k.band };
  for (const s of STRANDS) place[s.id] = clamp(exact ? all[s.id] : Math.max(headStart(k, s.id), all[s.id]), 1, 10);
  k.place = place; delete k.placeDue;
  for (const [g, sid] of Object.entries(GAME_ROAD)) if (!k.games[g]?.plays) k.games[g] = { best: 0, plays: 0, pick: null, ...(k.games[g] || {}), level: gameLevel(place[sid]) };
  return place;
}
export { bandStart };
