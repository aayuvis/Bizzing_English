/* views/placement.js — "Find my starting place" (placement.js decides; this only draws and listens).
   #/place/first is the last step of the welcome, and Today's next step until it is done; #/place is the same check
   taken again by the child, which only moves a start forward; #/place/fresh is a fresh start the grown-up asked for
   (Grown-ups → Starting place), which may go down. Words, then sentences, then one or two passages.
   A right answer advances, a wrong one holds until "Got it" (the runner's rule); keys 1–4, 0 for "I don't know yet",
   Enter. Leaving keeps the check where it was for this visit. Nothing here pays a coin, counts a day's answers, adds
   to the mistakes deck or touches mastery. */

import '../../styles/placement.css';
import { S, kid, save, render } from '../app.js';
import { esc, icon, btn, link, mascot, pageHead } from '../ui.js';
import { check } from '../items.js';
import { loadLexicon } from '../lexicon.js';
import { loadPassages, passageText, work } from '../reading.js';
import { STRANDS, level } from '../curriculum.js';
import { planOpen } from '../model.js';
import { nextStep } from '../next.js';
import { newClimb, climbMark, climbStart, rangeOf, askItem, firstRung, readingPart, readingNext, applyPlace } from '../placement.js';
import { speak, stop as stopVoice } from '../voice.js';
import { sfx } from '../sound.js';

const PARTS = [['word', 'Words'], ['sentence', 'Sentences'], ['reading', 'Reading']];

export async function openPlace(mode = 'again') {
  const k = kid(); if (!k) return;
  const old = S.place; if (old && old.kid === k.id && old.mode === mode && old.phase !== 'done') return;   // left and come back: where it was
  const [lex] = await Promise.all([loadLexicon(), loadPassages()]);
  S.place = { kid: k.id, mode, lex, seed: `${k.id}:${k.place?.at || 0}`, phase: 'word', climb: newClimb(k.band), asked: {}, used: new Set(), n: 0, item: null, state: null, starts: {}, reads: [], read: null, result: null };
  ask();
}

/* the next question of the climb: the nth at its level (a level with nothing left to ask counts as not cleared) */
function ask() {
  const p = S.place, c = p.climb, key = p.phase + c.at, n = (p.asked[key] = (p.asked[key] ?? -1) + 1);
  p.item = askItem(p.phase, c.at, n, p.lex, p.seed, p.used); p.state = null; p.n++;
  if (!p.item) { climbMark(c, false); after(); return; }
  const k = kid(); if (k.prefs.readAloud) say();
}
function after() {
  const p = S.place, k = kid();
  if (!p.climb.over) { ask(); return; }
  p.starts[p.phase] = climbStart(p.climb);
  if (p.phase === 'word') { p.phase = 'sentence'; p.n = 0; p.climb = newClimb(k.band, Math.min(rangeOf(k.band).at, p.starts.word)); ask(); } else openRead(firstRung(p.starts.word, p.starts.sentence, k.band));
}
function openRead(rung) { const p = S.place; p.read = { ...readingPart(rung, p.seed), i: 0, right: 0 }; p.phase = 'passage'; p.item = null; p.state = null; }

function finish(start) {
  const p = S.place, k = kid();
  p.result = applyPlace(k, { ...p.starts, reading: start }, { exact: p.mode !== 'again' }); p.phase = 'done'; stopVoice();
  save();
}

const said = (it) => [it.prompt, it.sub, ...it.options.map((o, i) => `${i + 1}: ${o}.`)].filter(Boolean).join('. ').replace(/_{2,}/g, ' blank ').replace(/[“”"]/g, '');
const say = () => { const it = S.place?.item || cur(); if (it) { stopVoice(); speak(said(it)); } };
const cur = () => { const p = S.place; return !p ? null : p.phase === 'read' ? p.read.items[p.read.i] : p.item; };

const guide = (line, pose = 'think') => `<div class="pl-guide"><img src="${mascot(pose)}" alt=""><div class="bubble">${esc(line)}</div></div>`;
const partOf = (ph) => (ph === 'word' ? 0 : ph === 'sentence' ? 1 : ph === 'done' ? 3 : 2);
const parts = (ph) => `<ol class="pl-parts" aria-label="The three parts">${PARTS.map(([, l], i) => `<li class="${i < partOf(ph) ? 'done' : i === partOf(ph) ? 'here' : ''}"${i === partOf(ph) ? ' aria-current="step"' : ''}>${i < partOf(ph) ? icon('check') : ''}${l}</li>`).join('')}</ol>`;

function itemCard(it, lbl) {
  const p = S.place, st = p.state;
  const mark = (i) => (st?.done ? (i === it.answer ? ' right' : st.pick === i ? ' wrong' : '') : '');
  const opts = `<div class="opts" role="group" aria-label="Choices">${it.options.map((o, i) => `<button class="opt${mark(i)}" data-act="pl-pick" data-arg="${i}" ${st?.done ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>`;
  const fb = st?.done ? (st.ok ? `<div class="feedback ok pop" role="status"><div class="hd">${icon('check')}Right!</div></div>`
    : `<div class="feedback ${st.pick < 0 ? 'pl-told' : 'no'}" role="status"><div class="hd">${icon('lamp')}${st.pick < 0 ? 'Here it is' : 'Not this time'}</div><div>${esc(it.explain || `It is “${it.options[it.answer]}”.`)}</div><div>${btn('Got it', 'pl-next', { ic: 'next' })}</div></div>`)
    : `<div class="row pl-side">${btn('I don’t know yet', 'pl-pass', { cls: 'out' })}${btn('Hear it', 'pl-say', { cls: 'out', ic: 'speaker' })}</div>`;
  return `<div class="card item pl-item"><span class="kick">${esc(lbl)}</span>
    <p class="prompt${it.prompt.length > 60 ? ' big' : ''}">${esc(it.prompt)}</p>${it.sub ? `<p class="subp">${esc(it.sub)}</p>` : ''}${opts}${fb}</div>`;
}

function passageHTML(pass) {
  const t = passageText(pass.id)?.text || '';
  return `<article class="card pl-passage" aria-label="${esc(pass.title)}"><span class="kick">${esc(pass.title)} · ${esc(work(pass.work)?.author || '')}</span>
    ${t.split(/\n\s*\n/).map((para) => `<p>${esc(para.replace(/\s+/g, ' ').trim())}</p>`).join('')}</article>`;
}

function line(p) {
  if (p.phase === 'sentence' && p.n === 1) return 'Now sentences. Same again: easy ones first, then harder.';
  if (p.phase === 'word' && p.n === 1) return p.mode === 'again' ? 'Let’s see if your road should start further on. This only ever moves you forward.' : 'Let’s find where your road begins. The questions get harder as you go, so nobody knows them all.';
  return p.climb.won < p.climb.lo ? 'Take your time. If you don’t know one, just say so.' : 'You’re climbing. Here’s one a little further up.';
}

export function placeView() {
  const p = S.place, k = kid();
  const back = p?.mode === 'again' ? { label: 'My progress', href: '#/progress' } : p?.mode === 'fresh' ? { label: 'Grown-ups', href: '#/grownups' } : { label: 'Home', href: '#/home' };
  const head = pageHead({ title: 'Find my starting place', back });
  if (!p) return head;
  if (p.phase === 'word' || p.phase === 'sentence') return head + `<div class="pl">${parts(p.phase)}${guide(line(p), p.n === 1 ? 'wave' : 'think')}${itemCard(p.item, `Question ${p.n}`)}</div>`;
  if (p.phase === 'passage') return head + `<div class="pl">${parts(p.phase)}${guide(p.reads.length ? 'One more, and then we’re done.' : 'Now read this, as slowly as you like. Three questions come after.', 'point')}${passageHTML(p.read.passage)}
    <div class="row">${btn('I have read it', 'pl-read', { ic: 'next' })}</div></div>`;
  if (p.phase === 'read') return head + `<div class="pl">${parts(p.phase)}${itemCard(p.read.items[p.read.i], `The story · ${p.read.i + 1} of ${p.read.items.length}`)}
    <details class="pl-again"><summary>Read the story again</summary>${passageHTML(p.read.passage)}</details></div>`;
  const r = p.result, nx = nextStep(S.h, k), tile = (s) => { const l = level(s.id, r[s.id]); return `<div class="pl-road"><span class="pl-ic" style="--c:${s.colour}">${icon(s.icon)}</span><span><b>${esc(s.title)} ${r[s.id]}</b><small>${esc(l?.title || '')}</small></span></div>`; };
  const tested = STRANDS.filter((s) => p.starts[s.id] || s.id === 'reading'), rest = STRANDS.filter((s) => !tested.includes(s)), shut = STRANDS.filter((s) => !planOpen(S.h, s.id));
  return head + `<div class="pl pl-done">${guide(`${k.name}, I know where your road begins.`, 'cheer')}
    <div class="card pl-result" role="status"><h2>You’ll start here</h2><div class="pl-starts">${tested.map(tile).join('')}</div>
      <h3>And your other roads</h3><div class="pl-starts small">${rest.map(tile).join('')}</div>
      ${nx.stop ? `<p class="note">First up: <b>${esc(nx.stop.title)}</b>. Every earlier level is open too, whenever you want it.${shut.length ? ` ${shut.slice(0, -1).map((s) => s.title).join(', ')} and ${shut.at(-1).title} open with the family plan, at these levels.` : ''}</p>` : ''}
      <div class="row">${link('Start my journey', '#/continue', { ic: 'next' })}</div></div></div>`;
}

/* i: the option picked, or −1 for "I don't know yet" */
function answer(i) {
  const p = S.place, it = cur(); if (!p || !it || p.state?.done) return;
  const ok = i >= 0 && check(it, i);
  p.state = { done: true, ok, pick: i }; stopVoice();
  if (p.phase === 'read') { if (ok) p.read.right++; } else climbMark(p.climb, ok);
  sfx(ok ? 'right' : i < 0 ? 'tap' : 'wrong');
  if (ok) setTimeout(() => { if (S.place === p && p.state?.done && p.state.ok) advance(); }, 850);
  render();
  if (!ok) requestAnimationFrame(() => document.querySelector('[data-act=pl-next]')?.focus({ preventScroll: true }));
}

function advance() {
  const p = S.place; if (!p?.state?.done) return;
  p.state = null;
  if (p.phase === 'read') {
    if (++p.read.i >= p.read.items.length) { p.reads.push({ level: p.read.level, right: p.read.right }); const nx = readingNext(p.reads, kid().band); if (nx.next) openRead(nx.next); else finish(nx.start); top0(); } else if (kid().prefs.readAloud) say();
  } else { const ph = p.phase; after(); if (p.phase !== ph) top0(); }
  if (S.route.name === 'place') { render(); focusFirst(); }
}
const top0 = () => { if (S.route.name === 'place') window.scrollTo(0, 0); };

function focusFirst() { requestAnimationFrame(() => document.querySelector('.pl-item .opt:not([disabled]), .pl [data-act=pl-read], .pl-result a')?.focus({ preventScroll: true })); }

export const PLACE_ACTIONS = {
  'pl-pick': (a) => answer(+a),
  'pl-pass': () => answer(-1),
  'pl-say': () => say(),
  'pl-next': () => advance(),
  'pl-read': () => { const p = S.place; if (p?.phase !== 'passage') return; p.phase = 'read'; render(); window.scrollTo(0, 0); focusFirst(); if (kid().prefs.readAloud) say(); },
};

/* Keyboard: 1–4 choose, 0 is "I don't know yet"; Enter dismisses a wrong answer, or says the passage is read. */
export function placeKey(e) {
  const p = S.place; if (!p || S.route.name !== 'place') return false;
  const it = cur();
  if (it && !p.state?.done) {
    if (e.key === '0') { answer(-1); return true; }
    if (/^[1-9]$/.test(e.key) && +e.key <= it.options.length) { answer(+e.key - 1); return true; }
    return false;
  }
  if (e.key !== 'Enter' || /^(BUTTON|A)$/.test(e.target.tagName)) return false;
  if (it && p.state?.done && !p.state.ok) { advance(); return true; }
  if (p.phase === 'passage') { PLACE_ACTIONS['pl-read'](); return true; }
  return false;
}
