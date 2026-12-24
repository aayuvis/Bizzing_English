/* explore.js — Explore's doors (views/simple.js). */
/* Explore's doors, as small lists so the first screen does not carry the games' engines (hubs.js pulls games.js, its
   sentence pools and the forge: 7 KB over the 400 KB first-load line). test/simple.mjs holds them to CARDS, HUBS, GAMES
   and TOOLS, so they cannot drift. */
export const EXPLORE_GAMES = [
  ['inkwell', '#/inkwell', 'Inkwell Detective', 'Read like a detective', null],
  ['studio', '#/play/studio', 'Sentence Studio', 'Clause Builder · Comma Rush', 'scriptorium'],
  ['craft', '#/play/craft', 'Writer’s Craft', 'Figure Hunt · Rhetoric Duel', 'forum'],
  ['root', '#/play/root', 'Root Forge', 'Word parts into words', 'scriptorium'],
  ['ears', '#/ears', 'Story Ears', 'Listen, then answer', 'garden'],
];
export const EXPLORE_TOOLS = [['stage', '#/stage', 'The Stage', 'Speaking'], ['desk', '#/tools/desk', 'The Writing Desk', 'Writing'], ['vocab', '#/tools/vocab', 'Vocabulary', 'Meaning'],
  ['idioms', '#/tools/idioms', 'Idioms & Similes', 'Sayings'], ['typing', '#/tools/typing', 'Typing Trainer', 'Speed'], ['quotes', '#/tools/quotes', 'Quotes & Poems', 'Voices']];
