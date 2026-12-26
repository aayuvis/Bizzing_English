#!/usr/bin/env node
/* import-bee-quotes.mjs — Bee's quotations and its "Lines Worth Keeping" (poems, speeches, sonnets, haiku,
   limericks, prose), copied WHOLE into English (the owner, 26 Dec 2026: "copy the quotes and all the poems into
   English" — Bee's own copy is to be deleted, so this is their home now; the pinned commit stays in Bee's history).

     app/src/data/bee-quotes.json      every quotation with Bee's corrected credit, meaning and hard words
     app/src/data/bee-poems.json       every piece all three markets clear (CLAUDE.md rule 1)
     tools/texts/gated/bee-poems.json  the pieces they do not, each with the reason — never on the published site
     tools/bee-quote-credits.json      Bee's ledger of the credits it corrected on 25 Dec 2026, and why

   Both are shown ONLY in Tools → Quotes & Poems: never in LINES, the lines of the hour, the feed or a question.
     BEE_REPO=../Bizzing-Bee node tools/import-bee-quotes.mjs */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';
import { clearPiece } from '../app/src/poems.js';

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '..'), REPO = resolve(ROOT, process.env.BEE_REPO || '../Bizzing-Bee');
const COMMIT = '2b8cebfbf', FULL = execFileSync('git', ['-C', REPO, 'rev-parse', COMMIT]).toString().trim();
const FILES = ['quotes.js', 'quotes-lib.js', 'books/poem-chapters.js', 'tools/quotes/credits.json'], src = {}, win = {};
for (const f of FILES) src[f] = execFileSync('git', ['-C', REPO, 'show', `${FULL}:spellbound-app/${f}`], { maxBuffer: 1 << 28 }).toString();
for (const f of FILES.slice(0, 3)) vm.runInNewContext(src[f], { window: win });
const sha = (fs) => Object.fromEntries(fs.map((f) => [f, createHash('sha256').update(src[f]).digest('hex')]));
const out = (f, o) => writeFileSync(resolve(ROOT, f), JSON.stringify(o));

const seen = new Set(), quotes = win.SB_QUOTES.map((x) => ({ ...x, q: x.q.trim() })).filter((x) => x.q && !seen.has(x.q) && seen.add(x.q));
out('app/src/data/bee-quotes.json', { bee: FULL, sha256: sha(FILES.slice(0, 2)), quotes });

/* carried whole, with a note for grown-ups (rule 5): a named reviewer has not cleared them */
const NOTES = {
  'Hath not a Jew eyes?': 'Shylock is written with the prejudice against Jewish people of Shakespeare’s day. This speech is his answer to it, and it ends in revenge. Worth reading together.',
  'Ain’t I a Woman?': 'Sojourner Truth speaks of slavery and of losing her children to it. Her words were written down by someone else, years later, and historians doubt that they are exact.',
  'I will fight no more forever': 'A surrender after a war fought to remove the Nez Perce from their land; it speaks of children dying. An army officer wrote it down, so the exact words are uncertain.',
  'What to the Slave is the Fourth of July?': 'A furious speech about slavery, by a man who had been enslaved. It uses the word “savages”, as people then did.',
  'The Universal Prayer': 'Pope uses the word “savage” for people of other lands, as writers of his day did.',
};
/* Bee's title is the plant's old English name, which reads as another word to a child: the poem's own first line instead */
const TITLES = { 'Rape blossoms': 'Fields of yellow flowers' };
/* where Bee prints part of a poem under the whole poem's name, the page says so */
const PART = { 'If—': 'Eighteen lines of the poem, not all of it.', 'O Captain! My Captain!': 'The first of its three stanzas.' };
const slug = (s) => s.normalize('NFD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48).replace(/-$/, '');
const ids = new Set(), pieces = [], gated = [], sections = [];
for (const [sec, s] of Object.entries(win.SB_POEMS)) {
  sections.push({ id: sec, title: s.title, blurb: s.blurb });
  for (let i = 0; i < s.pieces.length; i++) {
    const p = s.pieces[i]; if (!p) throw new Error(`a hole in ${sec} at ${i}`);
    let id = slug(p.t); while (ids.has(id) || win.SB_POEMS[id]) id += '-2'; ids.add(id);
    const o = { id, sec, ...p, ...(TITLES[p.t] ? { t: TITLES[p.t], beeTitle: p.t } : {}), ...(PART[p.t] ? { part: PART[p.t] } : {}), ...(NOTES[p.t] ? { needsReview: true, reviewNote: NOTES[p.t] } : {}) };
    const why = clearPiece(p); if (why) gated.push({ ...o, held: why }); else pieces.push(o);
  }
}
for (const t of Object.keys({ ...NOTES, ...TITLES, ...PART })) if (![...pieces, ...gated].some((p) => p.t === t || p.beeTitle === t)) throw new Error(`no piece called ${t}`);
out('app/src/data/bee-poems.json', { bee: FULL, sha256: sha(FILES.slice(2, 3)), sections, pieces });
out('tools/texts/gated/bee-poems.json', { bee: FULL, pieces: gated });
writeFileSync(resolve(ROOT, 'tools/bee-quote-credits.json'), src[FILES[3]]);
console.log(`Bee ${COMMIT}: ${quotes.length} quotations (${quotes.filter((q) => q.hard?.length).length} with hard words); ${pieces.length} pieces served, ${gated.length} held:`);
for (const p of gated) console.log(`  ${p.t} — ${p.a.split(' (')[0]}: ${p.held}`);
