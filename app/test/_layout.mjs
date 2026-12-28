/* _layout.mjs — which layout a browser suite runs in. The suites written for the family shell test the ORIGINAL layout
   (kept behind the grown-ups' switch) unless LAYOUT=simple is set; test/simple-ui.mjs tests the five-tab layout, which
   every child opens. window.BZ_LAYOUT is read by views/simple.js simpleOn(). */
export const LAYOUT = process.env.LAYOUT === 'simple' ? 'simple' : 'original';
export async function layout(ctx, want = LAYOUT) { await ctx.addInitScript((L) => { window.BZ_LAYOUT = L; window.BZ_PLACE = 'skip'; }, want); return ctx; }   // BZ_PLACE: straight past the starting check (placement-ui.mjs and simple-ui.mjs take it)
import { checkShell, checkPageHead } from '../src/integration/shell-check.mjs';
/* the family-shell measures belong to the original layout; in the five-tab layout there is no family bar to measure */
export const shellCheck = (page, o) => (LAYOUT === 'original' ? checkShell(page, o) : Promise.resolve([]));
export const headCheck = (page, o) => (LAYOUT === 'original' ? checkPageHead(page, o) : Promise.resolve([]));
/* coins: the original shows them in the top bar's chip; the five-tab layout on Me — read the wallet itself there */
export const coinsOf = (page) => page.evaluate((orig) => { if (orig) return Number(document.querySelector('.bz-coins')?.textContent.replace(/[^\d]/g, '') || 0);
  try { const w = JSON.parse(localStorage.getItem('bizzing.wallet') || '{}'), n = (window.__bz?.S?.h?.kids || []).find((k) => k.id === window.__bz.S.h.active)?.name || ''; const k = (w.kids || {})[n.toLowerCase()]; return k?.coins || 0; } catch { return 0; } }, LAYOUT === 'original');
