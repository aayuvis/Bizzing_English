/* placement-ui.mjs — "Find my starting place" in the BUILT app, under /Bizzing_English/ in Chromium, desktop 1280 and
   phone 390×844, light and dark. The check is the end of the welcome: taken by KEYBOARD (desktop) and by TAP (phone),
   left and come back to, it sets all seven roads and passes, pays and masters nothing. A six-year-old who knows none of
   it is done in a few questions; a twelve-year-old who knows it all reaches 10. No page errors, no 4xx, no third-party
   request, no sideways scroll. Run after `npm run build`. */
import { layout, shellCheck, headCheck, coinsOf, LAYOUT } from './_layout.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { checkPageHead } from '../src/integration/shell-check.mjs';

const BUILD = process.env.BZ_BUILD || new URL('../build', import.meta.url).pathname, SITE = '/tmp/bz-english-place-site' + (process.env.BZ_BUILD ? '-' + process.pid : ''), PORT = 8900 + Math.floor(Math.random() * 90);
if (!existsSync(BUILD)) { console.log('placement-ui: run `npm run build` first'); process.exit(1); }
rmSync(SITE, { recursive: true, force: true }); mkdirSync(SITE); symlinkSync(BUILD, SITE + '/Bizzing_English');
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const BASE = `http://127.0.0.1:${PORT}/Bizzing_English/`;
const EXE = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: EXE });
let fail = 0, n = 0; const ok = (m, c, x = '') => { n++; if (!c) { fail++; console.log('✗', m, x); } };
const ALLOWED = (u) => u.startsWith(`http://127.0.0.1:${PORT}/`) || u.startsWith('data:') || u.startsWith('blob:');

async function ctxFor({ phone = false, dark = false } = {}) {
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light' }); await layout(ctx); await ctx.addInitScript(() => { window.BZ_PLACE = 'take'; });
  const page = await ctx.newPage(); page.reqs = []; page.errs = [];
  page.on('request', (r) => page.reqs.push(r.url()));
  page.on('pageerror', (e) => page.errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
  page.on('response', (res) => { if (res.status() >= 400) page.errs.push(`${res.status()} ${res.url()}`); });
  return { ctx, page };
}
const kidOf = (page) => page.evaluate(() => { const S = window.__bz.S; return JSON.parse(JSON.stringify(S.h.kids.find((k) => k.id === S.h.active))); });
const place = (page) => page.evaluate(() => { const p = window.__bz.S.place; if (!p) return null; const it = p.phase === 'read' ? p.read.items[p.read.i] : p.item;
  return { phase: p.phase, n: it?.options.length, answer: it?.answer, level: p.climb.at, q: p.n, reads: p.reads.length, rung: p.read?.level, i: p.read?.i, done: !!p.state?.done, ok: !!p.state?.ok }; });
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth);
const emoji = (page) => page.evaluate(() => [...document.querySelectorAll('button, nav, h1, h2, h3, .btn, .bz-chip')].map((e) => e.textContent).join(' ').match(/\p{Extended_Pictographic}/gu) || []);

async function onboard(page, name, band, phone) {
  await page.goto(BASE); await page.waitForTimeout(600);
  const tap = (sel) => (phone ? page.tap(sel) : page.click(sel));
  await tap('[data-act=ob-start]');
  await page.fill('#obn', name); await tap('[data-act=ob-name]');
  await tap(`button:has-text("ages ${band}")`);
  await tap('[data-act=ob-face] >> nth=0');
}

/* answer the current question: `right` picks the item's own answer, otherwise the next option round */
async function answerOne(page, right, phone) {
  const s = await place(page); const i = right ? s.answer : (s.answer + 1) % s.n;
  if (phone) await page.tap(`.pl-item [data-act=pl-pick][data-arg="${i}"]`); else await page.keyboard.press(String(i + 1));
  await page.waitForTimeout(250);
  return s;
}
/* answer until the check is over; knows(phase, level) says whether this child gets it right */
async function take(page, knows, phone, { until = 'done' } = {}) {
  const seen = [];
  for (let g = 0; g < 45; g++) {
    const s = await place(page); if (s.phase === until || s.phase === 'done') break;
    if (s.phase === 'passage') { seen.push({ phase: 'passage', level: s.rung }); if (phone) await page.tap('[data-act=pl-read]'); else { await page.focus('body'); await page.keyboard.press('Enter'); } await page.waitForTimeout(250); continue; }
    const right = knows(s.phase, s.phase === 'read' ? s.rung : s.level, s); seen.push({ phase: s.phase, level: s.phase === 'read' ? s.rung : s.level, right });
    await answerOne(page, right, phone);
    if (!right) { if (phone) await page.tap('[data-act=pl-next]'); else await page.keyboard.press('Enter'); await page.waitForTimeout(200); } else await page.waitForTimeout(850);
  }
  return seen;
}
const clean = (tag, page) => { ok(`${tag}: no page errors or 4xx`, page.errs.length === 0, page.errs.slice(0, 3).join(' | ')); ok(`${tag}: no third-party requests`, page.reqs.every(ALLOWED), page.reqs.filter((u) => !ALLOWED(u)).slice(0, 3).join(' ')); };
const small = (page) => page.evaluate(() => [...document.querySelectorAll('.pl button, .pl a, .pl summary')].filter((e) => e.getBoundingClientRect().height && e.getBoundingClientRect().height < 39.5).map((e) => e.textContent.trim().slice(0, 20)));

/* three children at once: an eight-year-old who knows words to 4, sentences to 2 and reads well; a six-year-old who says "I don't know yet"; a twelve-year-old who knows it all */
async function mid(phone, dark) {
  const tag = `${phone ? 'phone' : 'desktop'} ${dark ? 'dark' : 'light'}`, W = phone ? 390 : 1280, { ctx, page } = await ctxFor({ phone, dark });
  await onboard(page, 'Tara', '8–10', phone);
  ok(`${tag}: the welcome has one way on, the check`, (await page.locator('.ob-choose .btn').count()) === 1 && (await page.locator('[data-act=ob-go]').textContent()).includes('Find my starting place'));
  ok(`${tag}: the face step does not scroll sideways`, (await wide(page)) <= W);
  if (phone) await page.tap('[data-act=ob-go]'); else await page.click('[data-act=ob-go]');
  await page.waitForTimeout(1200);
  ok(`${tag}: the check opens with an easy question`, /#\/place\/first$/.test(page.url()) && (await place(page))?.phase === 'word' && (await place(page)).level === 2, page.url());
  const ph = await headCheck(page, { phone }); ok(`${tag}: the check's page head matches the family's`, ph.length === 0, ph.join('; '));
  ok(`${tag}: nothing scrolls sideways or is too small to tap, and no emoji`, (await wide(page)) <= W && (await emoji(page)).length === 0 && (await small(page)).length === 0, JSON.stringify(await small(page)));
  /* a wrong answer holds, and explains */
  await answerOne(page, false, phone); await page.waitForTimeout(1300);
  ok(`${tag}: a wrong answer holds until it is dismissed, and says what is right`, (await place(page)).done && await page.locator('[data-act=pl-next]').isVisible() && (await page.locator('.feedback').innerText()).length > 25);
  if (phone) await page.tap('[data-act=pl-next]'); else await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  /* leave in the middle: it is Today's next step, and it is where it was */
  const mid0 = await place(page); await page.evaluate(() => { location.hash = '#/home'; }); await page.waitForTimeout(500);
  ok(`${tag}: left early, Today says to find the starting place`, /Find your starting place/.test(await page.evaluate(() => document.body.innerText)));
  await page.evaluate(() => { location.hash = '#/continue'; }); await page.waitForTimeout(600);
  ok(`${tag}: …and Continue goes back to the same question`, /#\/place\/first$/.test(page.url()) && JSON.stringify(await place(page)) === JSON.stringify(mid0));
  const seen = await take(page, (p, L, s) => (p === 'word' ? L < 5 : p === 'sentence' ? L < 3 : L <= 3 || s.i === 0), phone);
  const w = seen.filter((x) => x.phase === 'word').map((x) => x.level); ok(`${tag}: the questions climb as she gets them right (${w.join(' ')})`, Math.max(...w) >= 5 && w[0] === 2);
  const k = await kidOf(page), t = await page.evaluate(() => document.body.innerText);
  ok(`${tag}: her starts are what she showed, on all seven roads (${JSON.stringify(k.place)})`, k.place?.word === 5 && k.place.sentence === 3 && k.place.reading === 4 && k.place.writing === 2 && k.place.speaking === 3 && k.place.language === 3 && k.place.band === 2 && !k.placeDue);
  ok(`${tag}: the result names every road and what is first`, /You’ll start here/.test(t) && /Word 5/.test(t) && /Sentence 3/.test(t) && /Reading 4/.test(t) && /Speaking 3/.test(t) && /First up/.test(t) && (await wide(page)) <= W);
  ok(`${tag}: it passed no stop, paid nothing, touched no mastery and counted nothing`, Object.keys(k.stops).length === 0 && Object.keys(k.mastery).length === 0 && k.misses.length === 0 && !Object.values(k.days).some((d) => d.answers || d.right)
    && await page.evaluate(() => !(JSON.parse(localStorage.getItem('bizzing.wallet') || '{}').kids?.tara?.coins > 0)));
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pl-${phone ? 'p' : 'd'}${dark ? 'd' : 'l'}.png`, fullPage: true });
  if (phone) await page.tap('.pl-result a'); else await page.click('.pl-result a'); await page.waitForTimeout(900);
  ok(`${tag}: Start my journey goes to a Word 5 stop`, /#\/stop\/w5-/.test(page.url()), page.url());
  /* the child's own retake: all missed, and nothing moves down */
  await page.evaluate(() => { location.hash = '#/place'; }); await page.waitForTimeout(900); await take(page, () => false, phone);
  const k2 = await kidOf(page); ok(`${tag}: taken again, a start never goes down`, k2.place.word === 5 && k2.place.reading === 4 && k2.place.sentence === 3, JSON.stringify(k2.place));
  clean(tag, page); await ctx.close();
}
async function young() {
  const { ctx, page } = await ctxFor({ phone: true }); await onboard(page, 'Omar', '6–7', true); await page.tap('[data-act=ob-go]'); await page.waitForTimeout(1200);
  let n = 0, top = 0;
  for (let g = 0; g < 40; g++) { const s = await place(page); if (s.phase === 'done') break; if (s.phase === 'passage') { await page.tap('[data-act=pl-read]'); await page.waitForTimeout(200); continue; } n++; top = Math.max(top, s.phase === 'read' ? s.rung : s.level); await page.tap('[data-act=pl-pass]'); await page.waitForTimeout(150); ok('six: "I don’t know yet" shows the answer kindly', /Here it is/.test(await page.locator('.feedback').innerText())); await page.tap('[data-act=pl-next]'); await page.waitForTimeout(150); }
  const k = await kidOf(page); ok(`six: not knowing is short (${n} questions, never past level ${top}) and starts at 1 everywhere`, n <= 7 && top === 1 && ['word', 'sentence', 'reading', 'writing', 'language'].every((s) => k.place[s] === 1), JSON.stringify(k.place));
  await page.tap('.pl-result a'); await page.waitForTimeout(800); ok('six: the journey starts at Word 1', /#\/stop\/w1-/.test(page.url()), page.url()); clean('six', page); await ctx.close();
}
async function old() {
  const { ctx, page } = await ctxFor(); await onboard(page, 'Zara', '11–14', false); await page.click('[data-act=ob-go]'); await page.waitForTimeout(1200);
  const seen = await take(page, () => true, false), k = await kidOf(page);
  ok(`twelve, all right: Word, Sentence and Reading 10, in ${seen.filter((x) => x.phase !== 'passage').length} questions`, k.place.word === 10 && k.place.sentence === 10 && k.place.reading === 10 && seen.length < 32, JSON.stringify(k.place));
  await page.click('.pl-result a'); await page.waitForTimeout(800); ok('twelve: the journey starts at Word 10', /#\/stop\/w10-/.test(page.url()), page.url());
  /* the grown-up can see it, and ask for a fresh one */
  await page.evaluate(() => { location.hash = '#/grownups'; }); await page.waitForTimeout(500); for (const d of '12341234') { await page.keyboard.press(d); await page.waitForTimeout(80); } await page.waitForTimeout(500);
  ok('grown-ups: the starting place is shown', /Starting place/.test(await page.evaluate(() => document.body.innerText)) && /Word 10/.test(await page.locator('[data-place]').innerText().catch(() => '')));
  if (await page.$('[data-act=kid-place]')) { await page.click('[data-act=kid-place]'); await page.waitForTimeout(900); await take(page, () => false, false); const k2 = await kidOf(page); ok('grown-ups: a fresh check may go down', k2.place.word === 2 && k2.place.reading === 2, JSON.stringify(k2.place)); }
  clean('twelve', page); await ctx.close();
}
await Promise.all([mid(false, false), mid(false, true), mid(true, false), mid(true, true), young(), old()]);

await browser.close(); srv.kill();
if (fail) { console.log(`placement-ui: ${fail} FAILED of ${n}`); process.exit(1); }
console.log(`placement-ui: all ${n} passed`);
