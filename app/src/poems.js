/* poems.js — "Poems & speeches" in Tools → Quotes & Poems: Bizzing Bee's Lines Worth Keeping, copied here on
   26 Dec 2026 (tools/import-bee-quotes.mjs; data/bee-poems.json, loaded on demand). Whole pieces to read, hear and
   learn from: never the line of the hour, the feed or a question, which stay held-text only (CLAUDE.md rule 2). */

/* the shelves, the poems first */
export const POEM_SHELVES = { byheart: 'Poems by heart', speeches: 'Speeches', epics: 'Epics', sonnets: 'Sonnets', haiku: 'Haiku', limericks: 'Limericks', prose: 'Great prose' };

/* CLAUDE.md rule 1, from the piece's own dates: '' when all three markets clear it, else the reason it is held.
   US: published by 1930. UK/EU: the author and translator dead 70 years (by 1955). India: 60 years (by 1965). */
export function clearPiece(p) {
  const year = +(String(p.y).match(/\d{4}/) || [])[0] || 0, deaths = [...String(p.a).matchAll(/[–-](\d{4})\)/g)].map((m) => +m[1]);
  if (!year) return 'no publication date or author on record';
  if (!deaths.length) return 'no author’s dates on record';
  const last = Math.max(...deaths), why = [];
  if (year > 1930) why.push(`published ${year}: after 1930`);
  if (last > 1955) why.push(`died ${last}: in copyright in the UK until the end of ${last + 70}`);
  return why.join('; ');
}
export const poemShelf = (P, sec) => P.pieces.filter((p) => p.sec === sec);
/* a haiku is the Japanese in our letters, a gap, then plain English: the voice reads the English */
export const spoken = (p) => (p.kind === 'haiku' ? p.lines.slice(p.lines.indexOf('') + 1) : p.lines).filter(Boolean).map((l) => l.trim()).join('\n');
