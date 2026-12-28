/* simple-ui.mjs — the five-tab layout every child opens (views/simple.js, styles/simple.css; owner, 24 Dec 2026), in the
   BUILT app in Chromium at its real sub-path, phone 390 and desktop 1280, light and dark.

   From the welcome: the first stop opens in the FOCUS frame with exactly one way out (the X; no family bar, no page-head
   back pill), and the X returns to the tab it left. Each of the five tabs: its title, at most ONE accent button, no
   sideways scroll, no word cut off in a block, phone targets ≥ 44 px, no emoji in a control or a heading, and EVERY link
   on it opens a real screen (never the "not here" page) with no page error and no 4xx. Learn's place chips change the
   road and a level opens and closes. A swipe on a phone and ← → on a keyboard turn the tabs; Esc closes the frame. The
   sample (?demo) opens on Today. #/original brings back the family shell, #/simple this layout. Nothing is requested
   from anywhere but this site (and Bizzing Bee's clips, which the privacy page names).

   Run after a build:  npm run build && node test/simple-ui.mjs   (SHOTS=<dir> saves screenshots) */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, symlinkSync, rmSync } from 'node:fs';

const BUILD = process.env.BZ_BUILD || new URL('../build', import.meta.url).pathname, SITE = '/tmp/bz-english-simple-' + process.pid, PORT = 8600 + Math.floor(Math.random() * 90);
if (!existsSync(BUILD)) { console.log('simple-ui: run `npm run build` first'); process.exit(1); }
rmSync(SITE, { recursive: true, force: true }); mkdirSync(SITE); symlinkSync(BUILD, SITE + '/Bizzing_English');
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
process.on('exit', () => srv.kill());
const BASE = `http://127.0.0.1:${PORT}/Bizzing_English/`;
for (let t = 0; t < 100; t++) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 100)); }
const SHOTS = process.env.SHOTS || null; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const EXE = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(existsSync);
const browser = await chromium.launch({ executablePath: EXE });
let fail = 0, n = 0; const ok = (m, c, x = '') => { n++; if (!c) { fail++; console.log('✗', m, x); } else if (process.env.VERBOSE) console.log('✓', m); };
const ALLOWED = (u) => u.startsWith(`http://127.0.0.1:${PORT}/`) || u.startsWith('data:') || u.startsWith('blob:');
const BEE_AUDIO = 'https://raw.githubusercontent.com/aayuvis/Bizzing-Bee/main/spellbound-app/voice/w/';
const TABS = [['today', 'Today', '#/home'], ['learn', 'Learn', '#/learn'], ['review', 'Review', '#/review'], ['explore', 'Explore', '#/explore'], ['me', 'Me', '#/me']];

async function ctxFor({ phone = false, dark = false } = {}) {
  const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(() => { window.BZ_PLACE = 'skip'; });   // past the starting check (placement-ui.mjs takes it)
  const page = await ctx.newPage(); page.reqs = []; page.errs = [];
  page.on('request', (r) => page.reqs.push(r.url()));
  page.on('pageerror', (e) => page.errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
  page.on('response', (res) => { if (res.status() >= 400) page.errs.push(`${res.status()} ${res.url()}`); });
  await page.route((u) => u.href.startsWith(BEE_AUDIO), (r) => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: Buffer.alloc(0) }));
  return { ctx, page };
}
const wait = (p, ms = 300) => p.waitForTimeout(ms);
const go = async (p, hash) => { if (await p.$('.sheet')) { await p.keyboard.press('Escape'); await wait(p, 150); } await p.evaluate((h) => { location.hash = h; }, hash); await wait(p, 500); };
const where = (p) => p.evaluate(() => ({ hash: location.hash, frame: document.querySelector('[data-ens]')?.dataset.ens || null, tab: document.querySelector('.ens-tab[aria-current]')?.dataset.tab || null }));
async function makeKid(page, band = '8–10') {
  await page.goto(BASE); await wait(page, 600);
  await page.click('[data-act=ob-start]'); await page.fill('#obn', 'Mira'); await page.click('[data-act=ob-name]');
  await page.click(`button:has-text("ages ${band}")`); await page.click('[data-act=ob-face] >> nth=0'); await page.click('[data-act=ob-go]'); await wait(page, 900);
}
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }); };

/* what a tab must hold to: the measures run on the live page */
const measure = (phone) => {
  const root = document.querySelector('.ens'), main = document.querySelector('.ens-main');
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const cut = [...root.querySelectorAll('.ens-row-t, .ens-tile-t b, .ens-tile-t small, .ens-stat b, .ens-stat small, .ens-cell-t b, .ens-lv-h b, .ens-hero h2, .ens-card b, h1, .ens-chip')]
    .filter((e) => vis(e) && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible' || e.getBoundingClientRect().right > innerWidth + 1)).map((e) => e.textContent.trim().slice(0, 30));
  const small = phone ? [...root.querySelectorAll('a, button')].filter((e) => vis(e) && !e.closest('.ens-chips') && e.getBoundingClientRect().height < 43.5).map((e) => (e.textContent.trim() || e.getAttribute('aria-label') || e.className).slice(0, 30)) : [];
  const emoji = [...root.querySelectorAll('a, button, h1, h2, h3')].map((e) => e.textContent).join(' ').match(/\p{Extended_Pictographic}/gu) || [];
  return { h1: root.querySelector('h1')?.textContent.trim(), gos: [...root.querySelectorAll('.ens-go')].filter(vis).length, scrollX: document.documentElement.scrollWidth - innerWidth, cut, small, emoji: emoji.join(''),
    links: [...main.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute('href')), oops: /That page is not here/.test(document.body.innerText) };
};

for (const phone of [false, true]) for (const dark of [false, true]) {
  const tag = `${phone ? 'phone' : 'desktop'} ${dark ? 'dark' : 'light'}`;
  const { ctx, page } = await ctxFor({ phone, dark });
  await makeKid(page);
  /* 1. the welcome ends in the first stop, in the focus frame with one way out */
  let w = await where(page);
  ok(`${tag}: the welcome ends inside a stop, drawn in the focus frame`, /^#\/stop\//.test(w.hash) && w.frame === 'focus', JSON.stringify(w));
  const outs = await page.evaluate(() => ({ x: document.querySelectorAll('[data-ens-close]').length, back: [...document.querySelectorAll('.bz-back')].filter((e) => getComputedStyle(e).display !== 'none').length, shell: !!document.querySelector('.bz-hdr, .bz-tabbar') }));
  ok(`${tag}: the frame has ONE close, no page-head back pill and no family bar`, outs.x === 1 && outs.back === 0 && !outs.shell, JSON.stringify(outs));
  await shot(page, `${phone ? 'phone' : 'desk'}-${dark ? 'dark' : 'light'}-frame`);
  await page.click('[data-ens-close]'); await wait(page, 500); w = await where(page);
  ok(`${tag}: the X returns to the tab it left (Today)`, w.frame === 'tabs' && w.tab === 'today', JSON.stringify(w));
  { const g = await page.evaluate(() => { const e = document.querySelector('.ens-goal'); return e && { text: e.innerText.replace(/\s+/g, ' '), rings: e.querySelectorAll('svg.bz-rings circle').length, coach: e.getAttribute('href') }; });
    ok(`${tag}: Today keeps Bee's three rings as the daily goal, and they open the Coach`, !!g && /App time[\s\S]*Practise time[\s\S]*Right answers/.test(g.text) && g.rings >= 3 && g.coach === '#/coach' && !/learn/i.test(g.text), JSON.stringify(g)); }

  /* 2. every tab, and every link on it */
  const seen = new Set();
  for (const [id, label, href] of TABS) {
    if (phone) await page.tap(`.ens-tab[data-tab=${id}]`); else await page.click(`.ens-tab[data-tab=${id}]`); await wait(page, 500);
    w = await where(page); const m = await page.evaluate(measure, phone);
    ok(`${tag} ${label}: the tab opens with its title`, w.frame === 'tabs' && w.tab === id && m.h1 === label && w.hash === href, JSON.stringify({ w, h1: m.h1 }));
    ok(`${tag} ${label}: every picture on it loads (no 404)`, !page.errs.length, page.errs.slice(0, 3).join(' '));
    ok(`${tag} ${label}: at most one accent button`, m.gos <= 1, String(m.gos));
    ok(`${tag} ${label}: no sideways scroll`, m.scrollX <= 0, String(m.scrollX));
    ok(`${tag} ${label}: no words cut off or running off the screen`, !m.cut.length, m.cut.join(' | '));
    ok(`${tag} ${label}: every target at least 44 px on a phone`, !m.small.length, m.small.join(' | '));
    ok(`${tag} ${label}: no emoji in a control or a heading`, !m.emoji, m.emoji);
    await shot(page, `${phone ? 'phone' : 'desk'}-${dark ? 'dark' : 'light'}-${id}`);
    /* each link once per run (desktop light walks them all; the others walk their own tab's first few) */
    const todo = [...new Set(m.links)].filter((l) => !seen.has(l) && !/^#\/(home|learn|review|explore|me)$/.test(l)).slice(0, !phone && !dark ? 80 : 6);
    const bad = [];
    for (const l of todo) {
      seen.add(l); page.errs.length = 0; await go(page, l); await wait(page, 250);
      const r = await page.evaluate(() => ({ oops: /That page is not here|That place is not on the map|No such/.test(document.body.innerText), frame: document.querySelector('[data-ens]')?.dataset.ens, len: document.body.innerText.length }));
      if (r.oops || !r.frame || r.len < 40 || page.errs.length) bad.push(`${l} ${JSON.stringify(r)} ${page.errs.slice(0, 2).join(' ')}`);
      await go(page, href);
    }
    ok(`${tag} ${label}: every link on the tab opens a real screen (${todo.length} walked)`, !bad.length, bad.slice(0, 4).join('\n   '));
  }

  /* 3. Learn: the chips change the road; a level opens and closes */
  await go(page, '#/learn/sentence');
  const ban = await page.evaluate(() => document.querySelector('.ens-banner b')?.textContent);
  ok(`${tag}: Learn's chip opens a place's road (Sentence)`, ban === 'Sentence', ban);
  const lv0 = await page.getAttribute('.ens-lv-h >> nth=1', 'aria-expanded');
  await page.click('.ens-lv-h >> nth=1'); await wait(page, 300);
  const lv1 = await page.getAttribute('.ens-lv-h >> nth=1', 'aria-expanded');
  ok(`${tag}: a level opens and closes on its header`, lv0 !== lv1, `${lv0} → ${lv1}`);
  await go(page, '#/learn/word');

  /* 4. swipe (phone) and arrows (desktop) turn the tabs; Esc closes a frame */
  await go(page, '#/home');
  if (phone) {
    const box = await page.$eval('.ens-main', (e) => { const r = e.getBoundingClientRect(); return { y: Math.min(r.top + 300, innerHeight - 200) }; });
    await page.evaluate(({ y }) => { const el = document.querySelector('.ens-main'), opt = (x) => ({ bubbles: true, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true });
      el.dispatchEvent(new PointerEvent('pointerdown', opt(320))); el.dispatchEvent(new PointerEvent('pointerup', opt(120))); }, box);
    await wait(page, 500); w = await where(page);
    ok(`${tag}: a swipe to the left turns Today into Learn`, w.tab === 'learn', JSON.stringify(w));
  } else {
    await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('ArrowRight'); await wait(page, 500); w = await where(page);
    ok(`${tag}: → turns Today into Learn`, w.tab === 'learn', JSON.stringify(w));
    await page.keyboard.press('ArrowLeft'); await wait(page, 500); w = await where(page);
    ok(`${tag}: ← turns it back`, w.tab === 'today', JSON.stringify(w));
  }
  await go(page, '#/explore'); await go(page, '#/library'); await page.keyboard.press('Escape'); await wait(page, 500); w = await where(page);
  ok(`${tag}: Esc closes a frame to the tab it came from (Explore)`, w.frame === 'tabs' && w.tab === 'explore', JSON.stringify(w));

  /* 5. Today's one button is the next step */
  await go(page, '#/home'); await page.click('.ens-hero .ens-go'); await wait(page, 700); w = await where(page);
  ok(`${tag}: Today's button opens the next step in the frame`, w.frame === 'focus' && /^#\/(stop|story|whole|practice|stage|desk)/.test(w.hash), JSON.stringify(w));

  /* 6. the original layout is a tap away, and back */
  await go(page, '#/original'); await wait(page, 300);
  const orig = await page.evaluate(() => ({ shell: !!document.querySelector('.bz-hdr'), ens: !!document.querySelector('.ens') }));
  ok(`${tag}: #/original brings back the family shell`, orig.shell && !orig.ens, JSON.stringify(orig));
  await go(page, '#/simple'); await wait(page, 300); w = await where(page);
  ok(`${tag}: #/simple returns to the five tabs`, w.frame === 'tabs' && w.tab === 'today', JSON.stringify(w));

  /* 7. privacy and health */
  ok(`${tag}: nothing requested from anywhere but this site and Bee's clips`, page.reqs.every((u) => ALLOWED(u) || u.startsWith(BEE_AUDIO)), page.reqs.filter((u) => !ALLOWED(u) && !u.startsWith(BEE_AUDIO)).slice(0, 3).join(' '));
  await ctx.close();
}

/* 8. the sample opens on Today */
{ const { ctx, page } = await ctxFor({ phone: true }); await page.goto(BASE + '?demo'); await wait(page, 1200);
  const w = await where(page), h1 = await page.evaluate(() => document.querySelector('.ens h1')?.textContent);
  ok('the sample (?demo) opens on Today, in the five tabs', w.frame === 'tabs' && w.tab === 'today' && h1 === 'Today', JSON.stringify({ w, h1 }));
  ok('the sample: no page errors', !page.errs.length, page.errs.slice(0, 3).join(' '));
  await ctx.close(); }

/* ---------- the games' one look: a colour and a character each, one way out, the character covering nothing ---------- */
for (const phone of [true, false]) {
  const grounds = {};
  for (const dark of [false, true]) {
    const { ctx, page } = await ctxFor({ phone, dark }), tag = `${phone ? 'phone' : 'desktop'} ${dark ? 'dusk' : 'light'}`;
    await page.goto(BASE + '?demo'); await page.waitForSelector('.ens');
    for (const [id, hash] of [['studio', '#/play/studio'], ['builder', '#/play/studio/builder'], ['rush', '#/play/studio/rush'], ['figure', '#/play/craft/figure'], ['duel', '#/play/craft/duel'], ['root', '#/play/root'], ['ears', '#/ears'], ['podium', '#/stage/podium']]) {
      await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForSelector('.ens-focus[data-look] :is(.stg, .se-stage)[data-look]', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(500);
      const look = () => page.evaluate(() => {
        const f = document.querySelector('.ens-focus'), st = f?.querySelector(':is(.stg, .se-stage)[data-look]'); if (!st) return { missing: true };
        const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0, box = (e) => e.getBoundingClientRect();
        const w = [...st.querySelectorAll('.lk-watch')].find(vis), b = w && box(w);
        const hit = b ? [...st.querySelectorAll('.stg-main > *, .stg-tray button, .stg-ctl > *')].filter(vis).some((e) => { const r = box(e); return r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1; }) : false;
        const m = st.querySelector('.stg-main');
        return { ground: getComputedStyle(f).backgroundColor, same: f.dataset.look === st.dataset.look, hero: [...st.querySelectorAll('.lk-hero')].some((e) => e.complete && e.naturalWidth > 0), outs: [...document.querySelectorAll('[data-ens-close], .bz-back')].filter(vis).length, hit, side: document.documentElement.scrollWidth > innerWidth + 1, page: document.documentElement.scrollHeight - innerHeight, inner: m ? m.scrollHeight - m.clientHeight : 0 };
      });
      const L = await look(); grounds[`${id}${dark ? ' dusk' : ''}`] = L.ground;
      ok(`${tag} look ${id}: its colour fills the frame, its character is on it, one way out, nothing scrolls`, !L.missing && L.same && L.hero && L.outs === 1 && !L.side && L.page <= 1 && L.inner <= 1, JSON.stringify(L));
      if (['builder', 'rush', 'figure', 'duel', 'root'].includes(id)) {
        await page.click('[data-act=game-start]').catch(() => {}); await page.waitForSelector('.stg-play', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(400);
        const P = await look(); ok(`${tag} look ${id}, in play: the character covers no word and no button`, !P.missing && !P.hit && !P.side && P.outs === 1, JSON.stringify(P));
        if (id === 'builder') {   // the words grow after they were measured, as a late font does: the character moves out of the way
          await page.evaluate(() => { const e = document.querySelector('.stg .prompt'); e.style.setProperty('font-size', '46px', 'important'); }); await page.waitForTimeout(250);
          const Q = await look(); ok(`${tag} look ${id}: when the words grow the character still covers nothing`, !Q.hit, JSON.stringify(Q)); }
      }
    }
    if (!dark && !phone) { await page.evaluate(() => { location.hash = '#/play/studio/builder'; }); await page.waitForTimeout(500); await page.click('[data-ens-close]'); await page.waitForTimeout(400); ok('the X in a hub\'s mode goes to its hub', (await page.evaluate(() => location.hash)) === '#/play/studio'); }
    ok(`${tag} look: no page error, no 4xx`, !page.errs.length, page.errs.slice(0, 3).join(' '));
    await ctx.close();
  }
  const day = ['studio', 'figure', 'root', 'ears', 'podium'];
  ok(`${phone ? 'phone' : 'desktop'}: five looks, five colours by day and five others at dusk`, new Set([...day, ...day.map((x) => x + ' dusk')].map((x) => grounds[x])).size === 10, JSON.stringify(grounds));
}

await browser.close(); srv.kill();
console.log(fail ? `simple-ui: ${fail} FAILED of ${n}` : `simple-ui: all ${n} passed`);
process.exit(fail ? 1 : 0);
