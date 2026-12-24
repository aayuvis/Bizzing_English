/* looks.js — THE GAMES' ONE LOOK (owner, 24 Dec 2026: "apply Bee's games look to English's games"; Bizzing Bee's
   saga2.js LOOKS). One solid bright colour and one character a game. The colour lives in styles/looks.css under
   [data-look="<look>"], light and dusk, and nowhere else; this table names which look a game wears and who stands on it.
   A hub's modes share its colour and each keeps its own character. The characters are the app's own avatars.
   Inkwell Detective is not here on purpose: it is a painted comic with its own cast (owner, 8 and 10 Oct).
   A new game is one row here and one colour row in looks.css (each mode); test/games.mjs holds the two together. */
export const LOOKS = {
  studio: ['studio', 'scribecat'], builder: ['studio', 'swordrabbit'], rush: ['studio', 'hare'],
  craft: ['craft', 'lyrebird'], figure: ['craft', 'magnicat'], duel: ['craft', 'goat'],
  root: ['root', 'pressbeetle'], ears: ['ears', 'fieldmouse'], podium: ['podium', 'parakeet'],
};
/* a stage's id carries its game: 'title-builder', 'hub-studio', 'podium-plan' … */
export const gameOfStage = (id) => { const s = String(id || ''); return /^podium/.test(s) ? 'podium' : s.replace(/^(title|between|done|hub|book)-/, ''); };
export const lookOf = (id) => LOOKS[gameOfStage(id)]?.[0] || '';
export const heroSrc = (id) => { const h = LOOKS[gameOfStage(id)]?.[1]; return h ? `avatars/${h}.webp` : ''; };
export const hero = (id, cls = '') => { const s = heroSrc(id); return s ? `<img class="lk-hero${cls ? ' ' + cls : ''}" src="${s}" alt="" width="256" height="256" decoding="async" draggable="false">` : ''; };
