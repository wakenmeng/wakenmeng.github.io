// Waken Dev storybook: keep the home scene's printed cards between visits.
// The first visit prints every card as usual (~0.4 s on a laptop, ~1.5 s on a slow phone CPU); once the book is up,
// in idle time, each print (a PNG) and each traced outline (JSON) go into the browser's Cache Storage under this build
// of the site. The next visit with the same build and window size decodes them instead of printing (off the main
// thread, in parallel). A new build of the site, or a print the cache does not hold (another window size prints at
// another resolution), simply prints again and rewrites the cache. Nothing is ever downloaded for this.
import { setPaperCache } from 'papercraft/lib/paperkit-2d.js';

const NAME = 'waken-storybook-prints', META = '/__storybook/meta.json', P = '/__storybook/print/', G = '/__storybook/glow/';
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 200));

export async function openPrintCache(version) {
  if (!version || !('caches' in window) || !window.isSecureContext || !window.createImageBitmap) return null;
  const t0 = performance.now();
  let cache;
  try { cache = await caches.open(NAME); } catch { return null; }   // private windows and blocked storage: no cache
  // what this browser kept from the last visit: only if it was this build of the site
  const prints = new Map(), outlines = new Map();
  let meta = null;
  try { meta = await (await cache.match(META))?.json(); } catch { meta = null; }
  if (meta && meta.v === version) {
    for (const [k, v] of Object.entries(meta.outlines || {})) outlines.set(k, v);
    await Promise.all((meta.prints || []).map(async ([k, mean, glow]) => {
      try {
        const raw = { colorSpaceConversion: 'none' };   // the print's own pixels, untouched
        const bitmap = await createImageBitmap(await (await cache.match(P + encodeURIComponent(k))).blob(), raw);
        const g = glow ? await createImageBitmap(await (await cache.match(G + encodeURIComponent(k))).blob(), raw) : null;
        prints.set(k, { bitmap, mean, glow: g });
      } catch { /* a missing or broken entry: that card prints again */ }
    }));
  }
  const used = { prints: [], outlines: {} }, fresh = [];
  const trace = /[?&]cachedebug/.test(location.search) ? (window.__sbTrace = []) : null;   // ?cachedebug: every key asked, in order
  let i = 0, j = 0, hits = 0, misses = 0;
  setPaperCache({
    print: {
      key: (k) => `${i++}|${k}`,
      get: (k) => { trace?.push([k, prints.has(k), performance.now() | 0]); const e = prints.get(k); if (e) { hits++; used.prints.push([k, e.mean, !!e.glow]); } else misses++; return e || null; },
      put: (k, r) => { fresh.push([k, r]); used.prints.push([k, r.mean, !!r.glow]); },
    },
    outline: {
      key: (k) => `${j++}|${k}`,
      get: (k) => { const e = outlines.get(k); if (e) used.outlines[k] = e; return e || null; },
      put: (k, pts) => { used.outlines[k] = pts; fresh.push(null); },
    },
  });
  const loadMs = performance.now() - t0;
  return {
    stats: () => ({ hits, misses, loadMs: Math.round(loadMs), version }),
    /** After the build: stop caching, free the decoded prints, and (in idle time) write what was printed afresh. */
    finish() {
      setPaperCache(null);
      for (const e of prints.values()) { e.bitmap.close?.(); e.glow?.close?.(); }
      if (!fresh.length && meta && meta.v === version) return Promise.resolve();
      return new Promise((resolve) => idle(async () => {
        try {
          const todo = fresh.filter(Boolean);
          for (let n = 0; n < todo.length; n += 12) {           // a dozen PNGs at a time, between frames
            await Promise.all(todo.slice(n, n + 12).map(async ([k, r]) => {
              const png = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
              const put = async (base, c) => { const b = await png(c); if (b) await cache.put(base + encodeURIComponent(k), new Response(b, { headers: { 'content-type': 'image/png' } })); };
              await put(P, r.canvas); if (r.glow) await put(G, r.glow);
            }));
            await new Promise((ok) => idle(ok));
          }
          await cache.put(META, new Response(JSON.stringify({ v: version, prints: used.prints, outlines: used.outlines }), { headers: { 'content-type': 'application/json' } }));
          // drop what this build no longer uses (an older build, another window size)
          const keep = new Set([META, ...used.prints.flatMap(([k, , g]) => [P + encodeURIComponent(k), ...(g ? [G + encodeURIComponent(k)] : [])])]);
          for (const req of await cache.keys()) if (!keep.has(new URL(req.url).pathname)) await cache.delete(req);
        } catch { /* storage full or blocked: next visit prints again */ }
        resolve();
      }));
    },
  };
}
