/* _png.mjs — a minimal PNG reader for the contrast check (8-bit RGB/RGBA, the kind Chromium writes). */
import { inflateSync } from 'node:zlib';
export function PNG(buf) {
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pr = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      out[y * stride + x] = (line[x] + pr) & 255;
    }
  }
  const pixels = []; for (let i = 0; i < out.length; i += bpp) pixels.push([out[i], out[i + 1], out[i + 2]]);
  return { w, h, pixels };
}

/* T14: the largest single region of one colour (the rule's own words: no flat-colour REGION over 6%), and the share of pure white and black.
   A game's ground is one solid colour by design (src/looks.js): the grain and the honeycomb are what keep it from being a flat region. */
export function flatness(buf) {
  const { w, h, pixels } = PNG(buf), N = w * h; let white = 0, black = 0;
  const key = new Int32Array(N); for (let i = 0; i < N; i++) { const [r, g, b] = pixels[i]; key[i] = (r << 16) | (g << 8) | b; if (r >= 250 && g >= 250 && b >= 250) white++; if (r <= 5 && g <= 5 && b <= 5) black++; }
  const seen = new Uint8Array(N), stack = new Int32Array(N); let biggest = 0;
  for (let s = 0; s < N; s++) {
    if (seen[s]) continue; let top = 0, size = 0; stack[top++] = s; seen[s] = 1; const k = key[s];
    while (top) { const p = stack[--top]; size++; const x = p % w, y = (p / w) | 0;
      if (x > 0 && !seen[p - 1] && key[p - 1] === k) { seen[p - 1] = 1; stack[top++] = p - 1; }
      if (x < w - 1 && !seen[p + 1] && key[p + 1] === k) { seen[p + 1] = 1; stack[top++] = p + 1; }
      if (y > 0 && !seen[p - w] && key[p - w] === k) { seen[p - w] = 1; stack[top++] = p - w; }
      if (y < h - 1 && !seen[p + w] && key[p + w] === k) { seen[p + w] = 1; stack[top++] = p + w; } }
    if (size > biggest) biggest = size;
  }
  return { flat: biggest / N, white: white / N, black: black / N };
}
