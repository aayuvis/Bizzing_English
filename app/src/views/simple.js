/* simple.js — the five-tab layout (owner, 24 Dec 2026: "Look at bizzingpath and new bizzing bee and make overall ui
   change"). Bizzing Bee's "Bee Simple" shape, in English's words and colours: Today · Learn · Review · Explore · Me — a bar
   on a phone, a rail from 900px. Any other screen (a stop, a story, a game, a tool, the Collection…) is drawn full
   screen in a FOCUS frame with ONE close button that returns to the tab it left — Bizzing Path's lesson frame.

   A second SHELL, not a second app: every tab reads the same household and every tap is an existing route, so locks,
   gates, the PIN, coins and mastery all stand. The original family-shell layout is kept on the device behind the
   grown-ups' switch and #/original (store.js device `layout: 'original'`); #/simple brings this one back.

   The look (styles/simple.css, scoped .ens): solid blocks, no borders or shadows, the numbers the biggest thing in a
   block, ONE accent button a screen (the next step), labels in sentence case, nothing under 13px. */

import { S, kid, isDark, save, render, setDevice, go } from '../app.js';
import { esc, icon, plural } from '../ui.js';
import { STRANDS, strand, level } from '../curriculum.js';
import { stopsOf, nextStep, frontStop } from '../next.js';
import { levelOpen, levelDone, goodDays, headline } from '../model.js';
import { learnedCount, masteredCount, due } from '../mastery.js';
import { STRAND_WORLD, plate, WORLDS } from '../worlds.js';
import { stars, lockSay } from './atlas.js';
import { avatarOf } from './pages.js';
import { bookOf } from './home.js';
import { storyCard } from './stories.js';
import { balance } from '../family.js';
import { todayMetrics, targets, fmtMins, ringsSVG, RING_COL, allClosed } from '../coach.js';
import { activityLog } from '../family.js';
import HOUR from '../data/hour-words.json';
import { WORKS } from '../data/library.js';
import { sfx } from '../sound.js';
import { hero, lookOf } from '../looks.js';
import '../../styles/looks.css';
import { EXPLORE_GAMES, EXPLORE_TOOLS } from '../data/explore.js';

/* ---------- the layout switch ---------- */
/* window.BZ_LAYOUT is a build's or a test's own choice ('original' | 'simple'), as Bee's SB_LAYOUT; else the device's */
export const simpleOn = () => ((typeof window !== 'undefined' && window.BZ_LAYOUT) || S.dev?.layout || 'simple') !== 'original';
export const TABS5 = [
  { id: 'today', label: 'Today', icon: 'sun', href: '#/home' },
  { id: 'learn', label: 'Learn', icon: 'map', href: '#/learn' },
  { id: 'review', label: 'Review', icon: 'check', href: '#/review' },
  { id: 'explore', label: 'Explore', icon: 'globe', href: '#/explore' },
  { id: 'me', label: 'Me', icon: 'user', href: '#/me' },
];
const TAB_ROUTE = { home: 'today', today: 'today', learn: 'learn', review: 'review', explore: 'explore', me: 'me' };
/* the tab a route IS (null: it is drawn in the focus frame) */
export const tabOf = (route) => TAB_ROUTE[route.name] ?? null;

/* ---------- small parts ---------- */
const A = (href, inner, cls = '', attrs = '') => `<a class="${cls}" href="${esc(href)}"${attrs}>${inner}</a>`;
const go1 = (label, href, ic = 'next') => A(href, `${icon(ic)}<span>${esc(label)}</span>`, 'ens-go');          // THE accent button
const go2 = (label, href, ic = '') => A(href, `${ic ? icon(ic) : ''}<span>${esc(label)}</span>`, 'ens-btn');   // a quiet one
const row = (href, ic, label, sub = '', attrs = '') => A(href, `${icon(ic)}<span class="ens-row-t">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${icon('next')}`, 'ens-row', attrs);
const tile = (href, pic, label, sub = '', attrs = '') => A(href, `<span class="ens-pic" style="background-image:url('${esc(pic)}')"></span><span class="ens-tile-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>`, 'ens-tile', attrs);
/* a game's tile IS the game: its colour and its character (Bee's play pictures), never a painting it no longer opens on */
const gtile = (id, href, label, sub) => A(href, `<span class="ens-pic lk-pic" data-look="${lookOf(id)}">${hero(id)}</span><span class="ens-tile-t"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>`, 'ens-tile', `data-game="${id}"`);
const stat = (n, label, href = '') => (href ? A(href, `<b>${n}</b><small>${esc(label)}</small>`, 'ens-stat') : `<div class="ens-stat"><b>${n}</b><small>${esc(label)}</small></div>`);
const head = (title, { hello = '', acts = '' } = {}) => `<header class="ens-head">${hello ? `<p class="ens-hello">${esc(hello)}</p>` : ''}<div class="ens-head-row"><h1>${esc(title)}</h1><div class="ens-head-acts">${acts}<a class="ens-ic" href="#/search" aria-label="Search any word, book or stop">${icon('search')}</a></div></div></header>`;
const sec = (title, inner, cls = '') => `<section class="ens-sec ${cls}"><h2>${esc(title)}</h2>${inner}</section>`;
const hourIdx = (n) => Math.floor(Date.now() / 36e5) % Math.max(1, n);

/* ---------- Today ---------- */
function todayTab() {
  const k = kid(), nx = nextStep(S.h, k), st = nx.stop, sd = st ? strand(st.strand) : null, lv = st ? level(st.strand, st.level) : null;
  const w = WORLDS.find((x) => x.id === (sd ? STRAND_WORLD[sd.id] : 'study')) || WORLDS[0];
  const what = st ? st.title : nx.kind === 'check' ? 'A quick check' : nx.kind === 'place' ? 'Find your starting place' : nx.kind === 'library' ? 'A story in the Library' : 'Your next step';
  const meta = st ? `${sd.title} · level ${st.level}${lv ? ` · ${lv.title}` : ''}` : nx.kind === 'check' ? `${plural((nx.ids || []).length || 1, 'stop')} to prove on a later day` : nx.kind === 'place' ? 'Words, sentences and a story, so your road begins in the right place' : '';
  const hero = `<article class="ens-hero" data-next><span class="ens-pic" style="background-image:url('${plate(w, isDark(), true)}')"></span>
    <div class="ens-hero-b"><p class="ens-kick">${nx.resume ? 'Finish what you started' : 'Up next'}</p><h2>${esc(what)}</h2>${meta ? `<p class="ens-meta">${esc(meta)}</p>` : ''}${go1(nx.resume ? 'Continue' : 'Start', '#/continue', 'play')}</div></article>`;
  const m = todayMetrics(k, activityLog()), t = targets(k);
  /* Bee's three rings stay the daily goal (owner, 10 Oct): no number inside a ring, the numbers beside it, and the card never calls time learning */
  const ln = (i, label, v, goal) => `<span class="ens-goal-r"><i style="background:${RING_COL[i][0]}"></i><b>${v}</b><small>${label} · goal ${goal}</small></span>`;
  const goal = `<a class="ens-goal" href="#/coach" data-coach-open data-goal>${ringsSVG(96, [m.pApp, m.pPrac, m.pWords])}<span class="ens-goal-b"><span class="ens-kick">Daily goal${allClosed(m) ? ' · all three closed' : ''}</span>${ln(0, 'App time', fmtMins(m.app), fmtMins(m.tApp))}${ln(1, 'Practise time', fmtMins(m.prac), fmtMins(m.tPrac))}${ln(2, 'Right answers', m.words, t.words)}<span class="ens-goal-go">Coach speaks ${icon('next')}</span></span></a>`;
  const p = bookOf(k), work = p && WORKS.find((x) => x.id === p.work);
  const story = p ? `<a class="ens-card ens-side" href="#/story/${p.id}"><span class="ens-pic" style="background-image:url('${storyCard(p.id)}')"></span><span class="ens-card-b"><small>A story from the classics</small><b>${esc(p.title)}</b><span class="ens-meta">${esc(work?.title || '')}${work?.author ? ` · ${esc(work.author)}` : ''}</span><span class="ens-btn">${icon('speaker')}<span>Listen</span></span></span></a>` : '';
  const words = Object.keys(HOUR).sort(), wd = words[hourIdx(words.length)];
  const word = wd ? `<a class="ens-card ens-word" href="#/word/${encodeURIComponent(wd)}"><small>Word of the hour</small><b class="ens-big-w">${esc(wd)}</b><span>${esc(HOUR[wd])}</span></a>` : '';
  return head('Today', { hello: `Hi, ${k.name}` }) + `<div class="ens-stack">${hero}${goal}${story}${word}</div>`;
}

/* ---------- Learn: the road of one place at a time ---------- */
function learnTab() {
  const k = kid(), nx = nextStep(S.h, k);
  const sid = S.ensStrand && strand(S.ensStrand) ? S.ensStrand : nx.stop?.strand || 'word', s = strand(sid), lock = lockSay(k, s);
  const chips = `<nav class="ens-chips" aria-label="The seven places">${STRANDS.map((x) => { const l = lockSay(k, x); return `<a href="#/learn/${x.id}" class="ens-chip${x.id === sid ? ' on' : ''}" style="--c:${x.colour}"${x.id === sid ? ' aria-current="page"' : ''}><i></i>${esc(x.title)}${l ? icon('lock') : ''}</a>`; }).join('')}</nav>`;
  const all = stopsOf(sid), done = all.filter((x) => k.stops[x.id]?.passed).length, w = WORLDS.find((x) => x.id === STRAND_WORLD[sid]) || WORLDS[0];
  const banner = `<div class="ens-banner" style="background-image:url('${plate(w, isDark(), true)}')"><div><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></div><span class="ens-count"><b>${done}</b>/${all.length}</span></div>`;
  /* the stop to do now in this place: the journey's next step if it is here, else the first open one not passed */
  const now = nx.stop?.strand === sid ? nx.stop.id : (frontStop(S.h, k, sid)?.id || null);
  const nowLv = now ? all.find((x) => x.id === now).level : null, open = S.ensLv?.[sid];
  const levels = s.levels.map((L) => {
    const ls = all.filter((x) => x.level === L.n), d = levelDone(k, sid, L.n), op = !lock && levelOpen(k, sid, L.n), nd = ls.filter((x) => k.stops[x.id]?.passed).length;
    const expanded = open != null ? open === L.n : L.n === (nowLv || 1);
    const cells = expanded ? `<ol class="ens-cells">${ls.map((x) => { const r = k.stops[x.id], sc = stars(k, x), isNow = x.id === now, can = op || r?.passed;
      return `<li class="ens-cell${r?.passed ? ' done' : ''}${isNow ? ' now' : ''}${can ? '' : ' shut'}">${can ? `<a href="#/stop/${x.id}">` : '<span>'}<i class="ens-dot">${r?.passed ? icon('check') : can ? '' : icon('lock')}</i><span class="ens-cell-t"><b>${esc(x.title)}</b>${r?.passed ? `<small>${sc} star${sc === 1 ? '' : 's'}</small>` : `<small>${esc(x.iCan || '')}</small>`}</span>${isNow ? `<span class="ens-go ens-go-s">${icon('play')}<span>Start</span></span>` : ''}${isNow ? `<img class="ens-me" src="${avatarOf(k)}" alt="">` : ''}${can ? '</a>' : '</span>'}</li>`; }).join('')}</ol>` : '';
    return `<li class="ens-lv${d ? ' done' : ''}${op ? '' : ' shut'}${expanded ? ' open' : ''}"><button class="ens-lv-h" data-act="ens-lv" data-arg="${sid}|${L.n}" aria-expanded="${expanded}"><i class="ens-lv-n">${d ? icon('check') : L.n}</i><span><b>${esc(L.title)}</b><small>${ls.length ? `${nd} of ${ls.length}` : 'being written'}${op || d ? '' : ' · not open yet'}</small></span><span class="ens-chev">${icon('next')}</span></button>${cells}</li>`;
  }).join('');
  return head('Learn', { acts: `<a class="ens-pill" href="#/atlas">${icon('map')}<span>Map</span></a>` }) + `<div class="ens-stack">${chips}${banner}${lock ? `<p class="ens-note">${icon('lock')}<span>${esc(lock)}</span></p>` : ''}<ol class="ens-road">${levels}</ol></div>`;
}

/* ---------- Review ---------- */
function reviewTab() {
  const k = kid(), d = due(k), miss = [...new Set(k.misses.slice(-60).map((m) => m.stop))].filter((id) => STOPS_BY_ID().get(id)).slice(0, 5);
  const checkBlock = `<article class="ens-block ens-accent">${stat(d.length, d.length === 1 ? 'stop to prove on a later day' : 'stops to prove on a later day')}${d.length ? go1('Check', '#/practice/check', 'check') : `<p class="ens-meta">Nothing to prove today. A stop is ready to prove the day after you pass it.</p>`}</article>`;
  const slips = miss.length ? `<article class="ens-block">${stat(miss.length, miss.length === 1 ? 'place you slipped lately' : 'places you slipped lately')}<div class="ens-list">${miss.map((id) => { const x = STOPS_BY_ID().get(id); return row(`#/stop/${id}`, 'undo', x.title, `${strand(x.strand)?.title || ''} · level ${x.level}`); }).join('')}</div></article>` : '';
  return head('Review', { acts: `<a class="ens-pill" href="#/coach">${icon('bubble')}<span>Coach</span></a>` }) + `<div class="ens-stack">${checkBlock}${slips}
    <div class="ens-list">${row('#/practice', 'check', 'My mistakes deck', 'every slip, to go back over')}${row('#/library/words', 'bank', 'My word bank', plural(Object.keys(k.bank).length, 'word'))}${row('#/coach/days', 'clock', 'My last thirty days', 'the daily goal, day by day')}${row('#/coach', 'bubble', 'The Coach', 'what catches you, and the rule that beats it')}</div></div>`;
}
let _byId = null;
const STOPS_BY_ID = () => _byId || (_byId = new Map(STRANDS.flatMap((s) => stopsOf(s.id)).map((x) => [x.id, x])));

/* ---------- Explore: a place for everything ---------- */
const wpic = (id) => plate(WORLDS.find((w) => w.id === id) || WORLDS[0], isDark(), true);
function exploreTab() {
  const feedOff = !!S.h.parent.feedOff;
  const games = EXPLORE_GAMES.map(([id, href, name, sub, world]) => lookOf(id) ? gtile(id, href, name, sub) : tile(href, world ? wpic(world) : `art/inkwell/agency${isDark() ? '-night' : ''}-720.webp`, name, sub, `data-game="${id}"`)).join('')
    + gtile('podium', '#/stage/podium', 'The Podium', 'Speak against the rivals');
  const lib = [['#/library', 'art/story/aesop-hare-tortoise-card.webp', 'Stories', 'told scene by scene'], ['#/library/books', 'art/book/alice-1-card.webp', 'Whole books', 'a chapter a night'],
    ['#/library/myths', wpic('forum'), 'Greek myths', 'and the words they gave us'], ['#/library/poems', wpic('lakeside'), 'Poems', 'to hear and to say'], ['#/library/authors', wpic('study'), 'Authors', 'deep dives'], ['#/library/speeches', wpic('playhouse'), 'Speeches', 'the art of them']]
    .map(([h, p, l, s]) => tile(h, p, l, s)).join('');
  const tools = EXPLORE_TOOLS.map(([id, href, title, kick]) => tile(href, `art/tool-${id}-card.webp`, title, kick)).join('');
  return head('Explore') + `<div class="ens-stack"><div class="ens-list">${row('#/search', 'search', 'Look up any word')}${feedOff ? '' : row('#/feed', 'feed', 'My Feed', 'cards picked for you today')}</div>
    ${sec('Games', `<div class="ens-grid">${games}</div>`)}${sec('Library', `<div class="ens-grid">${lib}</div>`)}${sec('Tools', `<div class="ens-grid">${tools}</div>`)}</div>`;
}

/* ---------- Me ---------- */
function meTab() {
  const k = kid(), bal = balance(k.name);
  const card = `<article class="ens-me-card"><img class="ens-av" src="${avatarOf(k)}" alt="" data-act="av-deck" role="button" tabindex="0" aria-label="My avatar cards"><div><h2>${esc(k.name)}</h2><p class="ens-meta">${esc(headline(k) || 'Just starting')}</p></div><a class="ens-coins" href="#/shop">${icon('coin')}<b>${bal}</b></a></article>`;
  const stats = `<div class="ens-stats">${stat(goodDays(k, 7), 'good days in the last 7')}${stat(learnedCount(k), 'things learned')}${stat(masteredCount(k), 'mastered')}</div>`;
  const mine = `<div class="ens-list">${row('#/progress', 'path', 'My progress', 'the seven places, level by level')}${row('#/collection/medals', 'medal', 'Collections', 'medals, avatars and worlds')}${row('#/collection', 'star', 'Avatars')}${row('#/shop', 'bag', 'Shop')}${row('#/log', 'book', 'Reading log')}${row('#/recordings', 'mic', 'My recordings', 'numbers only — no sound is kept')}</div>`;
  const set = `<div class="ens-list">${row('#/settings', 'settings', 'Sound, look and comfort')}${row('#/grownups', 'lock', 'Grown-ups', 'behind the PIN')}<button class="ens-row" data-act="kid-sheet">${icon('user')}<span class="ens-row-t">Switch child</span>${icon('next')}</button>${row('#/help', 'help', 'Help')}${row('#/privacy', 'shield', 'Privacy')}${row('https://aayuvis.github.io/Bizzing_Schedule/', 'hive', 'Back to the Hive')}</div>`;
  return head('Me') + `<div class="ens-stack">${card}${stats}${sec('My things', mine)}${sec('Settings', set)}</div>`;
}

export function tabView(tab) {
  return tab === 'learn' ? learnTab() : tab === 'review' ? reviewTab() : tab === 'explore' ? exploreTab() : tab === 'me' ? meTab() : todayTab();
}

/* ---------- the frame ---------- */
export function simpleShell({ tab, content, inRun = false }) {
  const look = isDark() ? 'dusk' : 'light';
  if (tab) {
    S.ensTab = tab;
    const tabs = TABS5.map((t) => `<a class="ens-tab${t.id === tab ? ' on' : ''}" href="${t.href}" data-tab="${t.id}"${t.id === tab ? ' aria-current="page"' : ''}>${icon(t.icon)}<span>${t.label}</span></a>`).join('');
    return `<div class="ens" data-ens-look="${look}" data-ens="tabs"><nav class="ens-rail" aria-label="Bizzing English"><a class="ens-brand" href="#/home"><img src="mascot/head.webp" alt=""><span><b>Bizzing</b> English</span></a><div class="ens-tabs">${tabs}</div></nav>
      <main class="ens-main bz-content" id="main" tabindex="-1" data-ens-swipe>${content}</main></div>`;
  }
  /* in a hub's mode the X goes to the hub, as Bee's does; everywhere else to the tab it left */
  const [, hubId, mode] = S.route.name === 'play' ? S.route.parts : [], hub = mode && EXPLORE_GAMES.find((g) => g[0] === hubId);
  const back = hub ? { href: `#/play/${hubId}`, label: hub[2] } : TABS5.find((t) => t.id === (S.ensTab || 'today')) || TABS5[0];
  /* a game's colour fills the whole screen: the frame wears the look of the stage inside it */
  const look5 = content.match(/<section class="(?:stg|se-stage)[^"]*"[^>]*? data-look="(\w+)"/)?.[1] || '';
  return `<div class="ens ens-focus" data-ens-look="${look}"${look5 ? ` data-look="${look5}"` : ''} data-ens="focus"><header class="ens-fbar${inRun ? ' run' : ''}"><a class="ens-x" href="${back.href}" data-ens-close aria-label="Close — back to ${back.label}">${icon('close')}</a><span class="ens-fback">${esc(back.label)}</span></header>
    <main class="ens-fmain bz-content" id="main" tabindex="-1">${content}</main></div>`;
}

/* ---------- swipe across the tabs; ← → from a keyboard ---------- */
function stepTab(d) { const i = TABS5.findIndex((t) => t.id === S.ensTab); const n = TABS5[(i + d + TABS5.length) % TABS5.length]; if (n) { sfx('tap'); go(n.href); } }
if (typeof document !== 'undefined') {
  let sw = null;
  document.addEventListener('pointerdown', (e) => { const m = e.target.closest?.('[data-ens-swipe]'); sw = m && simpleOn() && !e.target.closest('.ens-chips, input, textarea, button, [role=slider]') && e.clientX > 24 && e.clientX < innerWidth - 24 ? { x: e.clientX, y: e.clientY, t: Date.now() } : null; }, { passive: true });
  document.addEventListener('pointerup', (e) => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, dt = Date.now() - sw.t; sw = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && dt < 700) stepTab(dx < 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('keydown', (e) => {
    if (!simpleOn() || S.sheet || e.altKey || e.ctrlKey || e.metaKey) return;
    const onTabs = !!document.querySelector('[data-ens="tabs"]'), inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (onTabs && !inField && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest?.('.ens-chips')) { e.preventDefault(); stepTab(e.key === 'ArrowRight' ? 1 : -1); }
    else if (!onTabs && e.key === 'Escape' && !inField && !S.run && document.querySelector('[data-ens-close]')) { e.preventDefault(); document.querySelector('[data-ens-close]').click(); }
  });
}

export const SIMPLE_ACTIONS = {
  'ens-lv': (a) => { const [sid, n] = String(a).split('|'); S.ensLv = { ...(S.ensLv || {}) }; S.ensLv[sid] = document.querySelector(`[data-act=ens-lv][data-arg="${a}"]`)?.getAttribute('aria-expanded') === 'true' ? 0 : +n;   // what is on screen: the level open by itself closes at the first tap
    sfx('tap'); render(); },
  'layout-toggle': () => { setDevice({ layout: S.dev.layout === 'original' ? 'simple' : 'original' }); render(); },
  'layout-original': () => { setDevice({ layout: 'original' }); go('#/home'); },
  'layout-simple': () => { setDevice({ layout: 'simple' }); go('#/home'); },
};
