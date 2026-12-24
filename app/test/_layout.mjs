/* _layout.mjs — which layout a browser suite runs in. The suites written for the family shell test the ORIGINAL layout
   (kept behind the grown-ups' switch) unless LAYOUT=simple is set; test/simple-ui.mjs tests the five-tab layout, which
   every child opens. window.BZ_LAYOUT is read by views/simple.js simpleOn(). */
export const LAYOUT = process.env.LAYOUT === 'simple' ? 'simple' : 'original';
export async function layout(ctx, want = LAYOUT) { await ctx.addInitScript((L) => { window.BZ_LAYOUT = L; }, want); return ctx; }
