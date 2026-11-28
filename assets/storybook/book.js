// Waken Dev storybook: the home page's pop-up book on the desk (from the "Desk Storybook" concept in _papercraft/).
// The book is printed into the desk sheet. The table of contents is printed onto the LEFT page as its own canvas
// texture (drawn by WebGL, lit with the page, never clipped by a browser compositor), read from the HTML contents in
// the page, which stay in the DOM for screen readers, keyboards and search engines; pointer clicks on the printed page
// are raycast back to those links.
// The RIGHT page pops up the latest chapter's place (its series landmark, from _data/series.yml) with the hero diver.
// Narrow windows (phones, side panes) and no-WebGL fall back to the contents in normal page flow under the scene.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold, paperMaterial, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from 'papercraft/harness.js';
import { C, makeKit, shade, rgba, ICONS } from 'papercraft/pieces.js';
import { openPrintCache } from 'papercraft/print-cache.js';
import { setupFun } from 'papercraft/fun.js';

performance.mark('sb:module');
const DATA = JSON.parse(document.getElementById('book-data')?.textContent || '{}');
const body = document.body;
await Promise.all(['700 30px "Fredoka"', '600 30px "Fredoka"'].map((f) => document.fonts.load(f).catch(() => {})));
performance.mark('sb:fonts');
const printCache = await openPrintCache(DATA.v);   // repeat visits: the cards printed last time, decoded instead of printed
performance.mark('sb:cache');

const DESK = '#c39466';
// a window narrower than 16:9 (a 16:10 laptop, 4:3) keeps the 16:9 width of desk in view: the camera backs off a little
const deskFit = (a) => (a >= 1.15 && a < 16 / 9 ? Math.min(1.25, (16 / 9) / a) : 1);
const H = createHarness({ ground: DESK, view: { pitch: 50, dist: 84 * deskFit(innerWidth / Math.max(1, innerHeight)), target: [0, 1.5, -11], closer: 2.1 }, bounds: { x0: -62, x1: 62, z0: -62, z1: 30 },
  // the cost per frame, tuned down from the template's defaults: fewer soft-shadow and lens-blur samples, 2x MSAA, a
  // 2048 shadow map, at most 1.5 device pixels per CSS pixel (the lens blur hides the rest)
  prCap: 1.5, light: { leak: '#99582c', key: '#ffe2bc', mapSize: 2048, blockerSamples: 8, filterSamples: 12 },
  lens: { focusBand: 0.64, ramp: 0.3, maxBlur: 12, nearGain: 1.2, haze: '#c99a64', taps: 24, msaa: 2 }, focus: [0, 0, -12], subject: [11.5, -11],   // a wide sharp band: the page carries text
  // the hero walks (fun.js): W A S D or a click on the meadow; the view stays on the book while he does
  dayGlow: 0, play: true, walkKeys: { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, holdCamera: true, walkArea: { x0: 3.0, x1: 20.2, z0: -20.6, z1: 0.2 } });
const K = makeKit(H, 21);
const { tree, bush, tallGrass, flowers, fence, sign, crate, fernBank, bucketTower, library, bookStack, relayMast, shed, wrench, diver, rnd } = K;
const D = (g) => { const d = P2.draw2; return { ell: (...a) => d.ell(g, ...a), rect: (...a) => d.rect(g, ...a), poly: (...a) => d.poly(g, ...a) }; };
performance.mark('sb:harness');

const BOOK = { x0: -23, x1: 23, z0: -27, z1: 3 }, COVER = 1.4, PIC = { x0: 2.2, x1: 21, z0: -25.2, z1: 0.8 };
const PATCH = { x0: 13.2, x1: 17.4, z0: -12.7, z1: -9.3 };   // the carrot patch on the meadow (fun.js: pull one, the bunny eats it)
// the printed sheets on the pages: x0, x1, z0 (far), z1 (near) in world units
const SHEETS = { left: { x0: -22.4, x1: -0.9, z0: -26.6, z1: 2.6 }, caption: { x0: 2.2, x1: 21, z0: 1.0, z1: 2.8 } };
// the sticky notes on the desk (cards that flip up in fun.js), each about a chapter (DATA.noteLinks, from the layout)
const NOTES = [
  { x: -31.6, z: -9, a: -0.12, color: '#f6d76a', lines: ['TODO:', 'p99 < 20ms', '1M ops/s ✓'] },
  { x: -30.8, z: 0.5, a: 0.1, color: '#f2a7a0', lines: ['close(ch)', 'only ONCE!'] },
  { x: 30.4, z: -12.4, a: 0.08, color: '#a8d8c8', lines: ['ship it', 'load test', 'Friday'] },
].map((n, i) => ({ ...n, link: (DATA.noteLinks || [])[i] || null }));

H.printGround(({ g, W, ppu, X, Z, rnd: r }) => {
  // the desk: long planks along x, grain lines, darker seams
  for (let z = H.bounds.z0, i = 0; z < H.bounds.z1; z += 7.2, i++) {
    g.fillStyle = shade(DESK, [0, -0.05, 0.04, -0.02][i % 4]); g.fillRect(0, Z(z), W, 7.2 * ppu);
    g.fillStyle = rgba('#4a2a14', 0.45); g.fillRect(0, Z(z) - 0.08 * ppu, W, 0.16 * ppu);
    for (let k = 0; k < 26; k++) {
      const zz = z + 0.4 + r() * 6.4, x0 = r() * W, len = (6 + r() * 30) * ppu;
      g.strokeStyle = rgba(r() < 0.6 ? '#7a4a26' : '#e0b07a', 0.22 + r() * 0.18); g.lineWidth = (0.05 + r() * 0.08) * ppu;
      g.beginPath(); g.moveTo(x0, Z(zz)); g.bezierCurveTo(x0 + len * 0.3, Z(zz) + (r() - 0.5) * ppu, x0 + len * 0.7, Z(zz) + (r() - 0.5) * ppu, x0 + len, Z(zz) + (r() - 0.5) * 0.6 * ppu); g.stroke();
    }
  }
  const rect = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu); };
  // a paper clip on the desk (flat things are printed; the sticky notes are cards of their own: fun.js)
  g.strokeStyle = '#9aa3ad'; g.lineWidth = 0.28 * ppu; g.lineCap = 'round';
  g.beginPath(); g.roundRect(X(-27.6), Z(-27.5), 1.6 * ppu, 4.6 * ppu, 0.8 * ppu); g.stroke(); g.beginPath(); g.roundRect(X(-27.2), Z(-26.9), 0.9 * ppu, 3.2 * ppu, 0.45 * ppu); g.stroke();
  // the book: its shadow on the desk, the red cloth cover, two pages curling into the gutter, the stacked page edges
  g.fillStyle = rgba('#3a1a08', 0.35); g.filter = `blur(${0.8 * ppu}px)`; g.fillRect(X(BOOK.x0 - COVER + 0.8), Z(BOOK.z0 - COVER + 0.9), (BOOK.x1 - BOOK.x0 + 2 * COVER) * ppu, (BOOK.z1 - BOOK.z0 + 2 * COVER) * ppu); g.filter = 'none';
  rect(BOOK.x0 - COVER, BOOK.z0 - COVER, BOOK.x1 + COVER, BOOK.z1 + COVER, '#9a3a2c');
  g.strokeStyle = rgba('#5a1a10', 0.7); g.lineWidth = 0.12 * ppu; g.strokeRect(X(BOOK.x0 - COVER), Z(BOOK.z0 - COVER), (BOOK.x1 - BOOK.x0 + 2 * COVER) * ppu, (BOOK.z1 - BOOK.z0 + 2 * COVER) * ppu);
  for (const [x0, x1, far] of [[BOOK.x0, -0.15, 0], [0.15, BOOK.x1, 1]]) {
    rect(x0, BOOK.z0, x1, BOOK.z1, '#f4ead2');
    const gx = g.createLinearGradient(X(far ? x0 : x1), 0, X(far ? x0 + 4 : x1 - 4), 0);
    gx.addColorStop(0, rgba('#6a4020', 0.38)); gx.addColorStop(0.35, rgba('#6a4020', 0.12)); gx.addColorStop(1, rgba('#6a4020', 0));
    g.fillStyle = gx; g.fillRect(X(x0), Z(BOOK.z0), (x1 - x0) * ppu, (BOOK.z1 - BOOK.z0) * ppu);
    for (let k = 1; k < 5; k++) { g.strokeStyle = rgba('#b89c74', 0.5); g.lineWidth = 0.05 * ppu; g.beginPath(); const xo = far ? x1 + k * 0.08 : x0 - k * 0.08; g.moveTo(X(xo), Z(BOOK.z0)); g.lineTo(X(xo), Z(BOOK.z1)); g.stroke(); }
  }
  g.fillStyle = '#c8452d'; g.beginPath(); g.moveTo(X(-0.5), Z(BOOK.z0 + 1)); g.lineTo(X(0.7), Z(BOOK.z0 + 1)); g.lineTo(X(1.9), Z(BOOK.z1 + 4.2)); g.lineTo(X(1.2), Z(BOOK.z1 + 3.6)); g.lineTo(X(0.6), Z(BOOK.z1 + 4.4)); g.closePath(); g.fill();
  // the right page: a printed meadow picture inside an inked frame, a sand path through it, a pond
  const pic = PIC;
  rect(pic.x0, pic.z0, pic.x1, pic.z1, '#cfd99c');
  for (let k = 0; k < 90; k++) { const x = pic.x0 + r() * (pic.x1 - pic.x0), z = pic.z0 + r() * (pic.z1 - pic.z0), rr = (1 + r() * 3) * ppu; const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rr); gr.addColorStop(0, rgba(r() < 0.5 ? '#bccb82' : '#dfe6b0', 0.5)); gr.addColorStop(1, rgba('#cfd99c', 0)); g.fillStyle = gr; g.fillRect(X(x) - rr, Z(z) - rr, 2 * rr, 2 * rr); }
  const path = P2.pathLine([[11, 1.5], [9.5, -4], [12.5, -9], [8, -13.5], [10.5, -19], [7, -26]]);
  g.strokeStyle = C.sand; g.lineWidth = 2.0 * ppu; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); path.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
  g.strokeStyle = rgba('#fff8e4', 0.7); g.lineWidth = 0.18 * ppu; g.setLineDash([0.6 * ppu, 0.5 * ppu]); g.stroke(); g.setLineDash([]);
  g.fillStyle = C.water; g.beginPath(); g.ellipse(X(17), Z(-4), 2.8 * ppu, 1.7 * ppu, 0.1, 0, 7); g.fill(); g.strokeStyle = '#eee6c8'; g.lineWidth = 0.25 * ppu; g.stroke();
  for (let k = 0; k < 400; k++) { const x = pic.x0 + r() * (pic.x1 - pic.x0), z = pic.z0 + r() * (pic.z1 - pic.z0); if (path.dist(x, z) < 1.3) continue; g.strokeStyle = rgba(r() < 0.5 ? '#7f9e4a' : '#98b45a', 0.7); g.lineWidth = 0.06 * ppu; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x) + (r() - 0.5) * 0.2 * ppu, Z(z) - 0.3 * ppu); g.stroke(); }
  // the carrot patch: a bed of tilled soil with three furrows, a soft shadow, a pale torn rim
  { const P = PATCH, w = (P.x1 - P.x0) * ppu, d = (P.z1 - P.z0) * ppu;
    g.fillStyle = rgba('#4a2a12', 0.25); g.beginPath(); g.roundRect(X(P.x0) + 0.15 * ppu, Z(P.z0) + 0.22 * ppu, w, d, 0.7 * ppu); g.fill();
    g.fillStyle = '#9a6a44'; g.beginPath(); g.roundRect(X(P.x0), Z(P.z0), w, d, 0.7 * ppu); g.fill();
    g.strokeStyle = 'rgba(250,240,220,0.55)'; g.lineWidth = 0.12 * ppu; g.stroke();
    for (const z of [-12.0, -11.0, -10.0]) {
      g.fillStyle = '#76492c'; g.beginPath(); g.roundRect(X(P.x0 + 0.3), Z(z) - 0.2 * ppu, w - 0.6 * ppu, 0.4 * ppu, 0.2 * ppu); g.fill();
      g.fillStyle = 'rgba(214,170,120,0.55)'; g.fillRect(X(P.x0 + 0.45), Z(z) - 0.3 * ppu, w - 0.9 * ppu, 0.06 * ppu);
    }
    for (let k = 0; k < 90; k++) { g.fillStyle = r() < 0.5 ? 'rgba(60,35,18,0.5)' : 'rgba(225,185,135,0.55)'; g.beginPath(); g.arc(X(P.x0 + 0.2 + r() * (P.x1 - P.x0 - 0.4)), Z(P.z0 + 0.2 + r() * (P.z1 - P.z0 - 0.4)), (0.035 + r() * 0.05) * ppu, 0, 7); g.fill(); }
  }
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.rect(X(pic.x0 - 0.5), Z(pic.z0 - 0.5), (pic.x1 - pic.x0 + 1) * ppu, (pic.z1 - pic.z0 + 1) * ppu); g.roundRect(X(pic.x0), Z(pic.z0), (pic.x1 - pic.x0) * ppu, (pic.z1 - pic.z0) * ppu, 1.6 * ppu); g.fill('evenodd'); g.restore();
  g.fillStyle = '#f4ead2'; g.globalCompositeOperation = 'destination-over'; g.fillRect(X(pic.x0 - 0.5), Z(pic.z0 - 0.5), (pic.x1 - pic.x0 + 1) * ppu, (pic.z1 - pic.z0 + 1) * ppu); g.globalCompositeOperation = 'source-over';
  g.strokeStyle = rgba(C.ink, 0.7); g.lineWidth = 0.1 * ppu; g.beginPath(); g.roundRect(X(pic.x0 - 0.3), Z(pic.z0 - 0.3), (pic.x1 - pic.x0 + 0.6) * ppu, (pic.z1 - pic.z0 + 0.6) * ppu, 1.8 * ppu); g.stroke();
  // a faint ruled margin on the left page (the HTML contents sit on it)
  g.strokeStyle = rgba('#c8452d', 0.25); g.lineWidth = 0.06 * ppu; g.beginPath(); g.moveTo(X(-20.6), Z(BOOK.z0 + 0.6)); g.lineTo(X(-20.6), Z(BOOK.z1 - 0.6)); g.stroke();
}, { ppu: 30 });
performance.mark('sb:ground');

// the page-block edges: low strips along the near edge of each half (a book has thickness)
const pageEdge = (P) => { const { box, g } = P; P.fill('#efe2c4'); P.draw(() => { g.strokeStyle = rgba('#a88c64', 0.6); g.lineWidth = 0.025; for (let y = box.y0 + 0.08; y < box.y1; y += 0.11) { g.beginPath(); g.moveTo(box.x0, y); g.lineTo(box.x1, y); g.stroke(); } }); P.innerShade('#6a4020', { alpha: 0.3, blurPx: 4 }); };
for (const x of [-11.5, 11.5]) H.popup(P2.shape.rect(23, 0.9), pageEdge, { x, z: BOOK.z1 + 0.05, yaw: 0, level: true });

// ---- the pop-up chapter on the right page ------------------------------------------------------------------------
const hillPaint = (col) => (P) => { const { box } = P; P.gradient(shade(col, 0.12), shade(col, -0.12), 0); P.felt(0.3); P.layer((gg) => { for (let i = 0; i < 10; i++) { gg.beginPath(); gg.arc(box.x0 + P.r() * box.w, box.y0 + (0.2 + P.r() * 0.5) * box.h, box.h * 0.09, 0, 7); gg.fill(); } }, shade(col, 0.18), { lip: 0.8 }); P.marks('tick', { color: shade(col, -0.3), alpha: 0.35, size: 0.06, density: 0.6 }); P.innerShade(shade(col, -0.6), { alpha: 0.3, blurPx: 10 }); };
// the sun on its paper stalk; a moon is printed on its back (fun.js spins it round on the stalk for dusk and night)
const SUN = (() => {
  const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: 7.6, rx: 2.1, ry: 2.1, lobes: 12, depth: 0.22, spiky: true, stalk: { w: 0.35, base: 0 } }), rnd);
  const stalk = (P) => P.layer((gg) => { gg.fillRect(-0.18, P.box.y0 - 1, 0.36, P.box.h * 0.7); }, '#c49a5a', { lip: 0.5 });
  const sun = (P) => { const { box } = P; P.fill(C.sun); P.layer((gg) => { gg.beginPath(); gg.arc((box.x0 + box.x1) / 2, box.y1 - box.w * 0.5, box.w * 0.3, 0, 7); gg.fill(); }, shade(C.sun, 0.15), { lip: 1 }); stalk(P); P.innerShade('#8a5a10', { alpha: 0.3, blurPx: 8 }); };
  const moon = (P) => { const { box } = P, cx = (box.x0 + box.x1) / 2, cy = box.y1 - box.w * 0.5;
    P.fill('#2f3f6e'); P.layer((gg) => { gg.beginPath(); gg.arc(cx, cy, box.w * 0.3, 0, 7); gg.arc(cx + box.w * 0.13, cy + box.w * 0.08, box.w * 0.25, 0, 7, true); gg.fill(); }, '#f6ecd2', { lip: 1 });
    P.layer((gg) => { for (const [dx, dy, r] of [[-0.3, 0.25, 0.05], [0.28, -0.22, 0.04], [0.33, 0.3, 0.03]]) { gg.beginPath(); gg.arc(cx + dx * box.w, cy + dy * box.w, r * box.w, 0, 7); gg.fill(); } }, '#ffe08a', { lip: 0.6 });
    stalk(P); P.innerShade('#0e1630', { alpha: 0.35, blurPx: 8 }); };
  const node = makeCard(pts, { ...H.cardOpts(16.5, -24.3), paint: sun, back: moon, backRes: 1, folds: ['bottom'] });
  return H.popup(null, null, { node, height: 9.7, x: 16.5, z: -24.3, yaw: 0 });
})();
H.stack(11.6, -22.5, [0, 1, 2].map((k) => ({ pts: P2.roughen(P2.shape.hill(rnd, { w: 18.6 - k * 1.6, h: 5.6 - k * 1.4, bumps: 2 + k }), rnd), paint: hillPaint(shade('#6f9f55', -0.12 + k * 0.12)), d: k * 0.9, dx: (k - 1) * 0.8 })), { yaw: 0 });
// the featured series' landmark front and centre, a second series' landmark beside it, smaller
// each returns what fun.js needs to walk the hero in: a house (box fold: a door he can enter) or a landmark he visits
const houseInfo = (handle, x, z, o) => (H.glowing(handle.group), { handle, node: handle.node, x, z, yaw: o.yaw, w: o.w, d: o.d, wallH: o.wallH, door: o.door });
const LANDMARK = {
  fern: (x, z, s) => { const o = { yaw: 0.12, w: 6.2 * s, d: 4.6 * s, wallH: 3.9 * s, roofH: 2.0 * s, door: shade(C.teal, -0.2), solid: 0 }; return houseInfo(fernBank(x, z, o), x, z, o); },
  bucket: (x, z, s) => { const h = bucketTower(x, z, { s: 0.95 * s }); crate(x + 3 * s, z + 1.6, { s: 0.7 * s, mark: 'coin' }); return { handle: h, x, z, yaw: 0, visit: 2.4 * s }; },
  library: (x, z, s) => { const o = { yaw: 0.12, w: 5.6 * s, d: 4.4 * s, wallH: 4.6 * s, roofH: 2.6 * s, door: C.tomato, solid: 0 }; const h = library(x, z, o); bookStack(x + 4 * s, z + 1.6, { s: 0.7 * s }); return houseInfo(h, x, z, o); },
  relay: (x, z, s) => ({ handle: relayMast(x, z, { s: 0.8 * s }), x, z, yaw: 0, visit: 2.0 * s }),
  shed: (x, z, s) => { const o = { yaw: 0.1, w: 3.8 * s, d: 3.2 * s, wallH: 2.6 * s, roofH: 1.7 * s, door: C.tomato, solid: 0 }; const h = shed(x, z, o); wrench(x + 3 * s, z + 1, { s: 0.8 * s }); return houseInfo(h, x, z, o); },
};
const featured = LANDMARK[DATA.featured] ? DATA.featured : 'fern';
const second = LANDMARK[DATA.second] && DATA.second !== featured ? DATA.second : (featured === 'bucket' ? 'fern' : 'bucket');
const PLACES = [{ ...LANDMARK[featured](7.4, -15.6, 1), link: DATA.links?.featured || null }, { ...LANDMARK[second](17.6, -15.4, 0.82), link: DATA.links?.second || null }];
sign(12.6, -11.4, { fern: 'fern', bucket: 'bucket', library: 'book', relay: 'antenna', shed: 'gear' }[featured]);
const TREES = [[3.6, -19.8, 0.8], [20.2, -20.4, 0.8], [19.2, -9.8, 0.75], [3.8, -7.2, 0.8]].map(([x, z, s]) => ({ handle: tree(x, z, { s }), x, z, s }));
bush(14.2, -18.6, { s: 0.7 }); bush(4.8, -11.5, { s: 0.7 }); bush(20.2, -2.5, { s: 0.7 });
flowers(6.2, -3.2, { s: 0.8 }); flowers(14.8, -7.6, { s: 0.8, col: C.tomato }); flowers(11.4, -21.2, { s: 0.7, col: C.cream });
tallGrass(15.2, -1.6, { cols: 2, rows: 1, s: 0.8 }); tallGrass(5, -1.2, { cols: 2, rows: 1, s: 0.75 });
fence(4.6, -12.2, { w: 3.4, yaw: 0.12 });
// carrot tops in three rows: feathery greens on an orange shoulder that peeks out of the soil
const carrotTop = (k) => P2.drawnPiece((g, ink) => {
  // a storybook carrot: a fat orange shoulder well out of the soil (narrowing into it), rings, a few short greens on top
  const D2 = P2.draw2, lean = [-0.06, 0.04, 0.1, -0.02][k % 4];
  g.fillStyle = ink('#4f8a43'); D2.ell(g, -0.2 + lean, 1.08, 0.1, 0.36, 0.5); D2.ell(g, 0.22 + lean, 1.06, 0.1, 0.34, -0.55);
  g.fillStyle = ink('#7fb85a'); D2.ell(g, 0.02 + lean, 1.18, 0.12, 0.44, -0.05);
  g.fillStyle = ink('#f07a22'); D2.poly(g, [[-0.15, 0], [0.15, 0], [0.34, 0.74], [-0.34, 0.74]]); D2.ell(g, 0, 0.74, 0.34, 0.12);
  g.fillStyle = ink('#ffa24a'); D2.poly(g, [[-0.27, 0.66], [-0.12, 0.66], [-0.05, 0.12], [-0.11, 0.1]]);    // the lit side
  g.fillStyle = ink('#b84e10', 'print'); for (const [y, w] of [[0.22, 0.13], [0.4, 0.18], [0.57, 0.22]]) D2.rect(g, -w + 0.06, y, w, 0.03);
  g.fillStyle = ink('#5a9a48', 'print'); D2.ell(g, 0, 0.8, 0.12, 0.05);
}, { w: 1.1, h: 1.7, name: 'carrot top' });
const CARROTS = [];
[-12.0, -11.0, -10.0].forEach((z, row) => { for (let c = 0; c < 4; c++) { if (row === 1 && c === 3) continue; const x = 13.75 + c * 1.1 + (row % 2) * 0.3, [pts, paint] = carrotTop(row * 4 + c);
  CARROTS.push({ handle: H.popup(pts, paint, { x, z, sway: 0.35, scale: 1.0 + ((row + c) % 3) * 0.08 }), x, z }); } });
H.walk.block((x, z) => x > PATCH.x0 - 0.15 && x < PATCH.x1 + 0.15 && z > PATCH.z0 - 0.15 && z < PATCH.z1 + 0.15);   // he walks round the bed
const heroHandle = diver(10.2, -6.2, { scale: 1.3 });

// ---- the giant desk things: mug, rubber duck, W A S D keycaps, a cactus, a pencil cup -----------------------------
let DUCK = null, CACTUS = null; const KEYCAPS = {}, MUG = { handles: [], top: [-29.5, 9.2, -21.6] };
const roundFoot = (r, n = 14) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 - Math.PI / n + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r + r]; }).reverse();
{
  const glaze = (P) => { const { box } = P; P.gradient(shade(C.cobalt, 0.08), shade(C.cobalt, -0.12), 0); P.layer((gg) => { gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.78, box.w + 2, box.h * 0.08); }, C.sun, { lip: 0.8 }); P.layer((gg) => { for (let i = 0; i < 4; i++) { gg.beginPath(); gg.arc(box.x0 + box.w * (0.2 + (i % 2) * 0.5), box.y0 + box.h * (0.18 + i * 0.15), box.w * 0.16, 0, 7); gg.fill(); } }, C.cream, { lip: 0.8 }); P.innerShade('#1a2a50', { alpha: 0.3, blurPx: 8 }); };
  const coffee = (P) => { const { box, g } = P; P.fill('#5a3420'); P.layer((gg) => { gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.36, box.h * 0.36, 0, 0, 7); gg.fill(); }, '#8a5a38', { lip: 0.6 }); P.draw(() => { g.strokeStyle = '#e8d2b0'; g.lineWidth = box.w * 0.03; g.beginPath(); for (let a = 0; a < 9; a += 0.2) { const rr = 0.4 + a * 0.32; g.lineTo((box.x0 + box.x1) / 2 + Math.cos(a) * rr, (box.y0 + box.y1) / 2 + Math.sin(a) * rr); } g.stroke(); }); };
  const node = prismFold(roundFoot(4.3), { h: 9, roof: 'flat', paper: H.paper, seed: 5, paints: { wall: glaze, roof: coffee }, print: H.cardOpts(-29.5, -21) });
  MUG.handles.push(H.popup(null, null, { node, height: 9, x: -29.5, z: -17.3, solid: 4.2 }));
  const [hp, hpaint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.cobalt); g.beginPath(); g.arc(0, 5.2, 3, -Math.PI / 2, Math.PI / 2, true); g.arc(0, 5.2, 1.7, Math.PI / 2, -Math.PI / 2, false); g.closePath(); g.fill(); }, { w: 7, h: 8.6, name: 'handle' });
  MUG.handles.push(H.popup(hp, hpaint, { x: -33.3, z: -21.5, yaw: 0.1, scale: 0.82 }));
}
{
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#f2c23a'); D(g).ell(0, 2.4, 4.2, 2.4); D(g).ell(1.6, 5.6, 2.4, 2.3); D(g).poly([[-4.2, 3.4], [-5.0, 5.4], [-3.0, 3.8]]);
    g.fillStyle = ink('#f7d860'); D(g).ell(-0.6, 3.0, 2.2, 1.2, -0.3);
    g.fillStyle = ink('#ef7a2a'); D(g).poly([[3.6, 5.2], [5.6, 5.0], [5.4, 4.2], [3.6, 4.4]]);
    g.fillStyle = ink('#2a1a10', 'print'); D(g).ell(2.4, 6.3, 0.32, 0.4);
    g.fillStyle = ink('#fff6e0', 'print'); D(g).ell(2.5, 6.45, 0.1, 0.12);
  }, { w: 11.4, h: 8.2, name: 'duck' });
  DUCK = H.popup(pts, paint, { x: 33.5, z: -24.5, cross: true, scale: 0.9, solid: 3.5 });
}
{
  const keyWall = (col) => (P) => { P.gradient(shade(col, 0.06), shade(col, -0.16), 0); P.felt(0.25); P.innerShade('#4a3420', { alpha: 0.3, blurPx: 6 }); };
  const keyTop = (col, letter) => (P) => { const { box, g } = P; P.fill(shade(col, 0.06)); P.layer((gg) => { gg.beginPath(); gg.roundRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.1, box.w * 0.8, box.h * 0.8, box.w * 0.12); gg.fill(); }, shade(col, 0.12), { lip: 0.9, shadow: 0.6 });
    P.draw(() => { g.save(); g.translate((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2); g.scale(1, -1); g.font = `700 ${box.h * 0.48}px "Fredoka", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col === C.tomato ? '#fbf3e0' : C.ink; g.fillText(letter, 0, 0); g.restore(); }); };
  for (const [l, x, z, col] of [['W', 31.8, -4.6, C.tomato], ['A', 27.6, 1.0, '#efe4cc'], ['S', 33.2, 1.2, '#efe4cc'], ['D', 38.8, 1.4, '#efe4cc']]) {
    const s = 5.2, node = prismFold([[-s / 2, 0], [s / 2, 0], [s / 2, -s], [-s / 2, -s]], { h: 2.8, roof: 'flat', paper: H.paper, seed: l.charCodeAt(0), paints: { wall: keyWall(col), roof: keyTop(col, l) }, print: H.cardOpts(x, z) });
    KEYCAPS[l] = H.popup(null, null, { node, height: 2.8, x, z: z + s / 2, yaw: 0.08, solid: 2.6 });
  }
}
{ const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#c8603e'); D(g).poly([[-2.2, 0], [2.2, 0], [2.7, 3], [-2.7, 3]]); g.fillStyle = ink(shade('#c8603e', 0.15)); D(g).rect(-2.9, 2.8, 5.8, 0.8, 0.2); g.fillStyle = ink('#5f9a55'); D(g).rect(-0.9, 3.4, 1.8, 6, 0.9); D(g).rect(-2.6, 5.4, 1.2, 2.6, 0.6); D(g).rect(-2.6, 5.4, 2.2, 0.9, 0.45); D(g).rect(1.3, 6.6, 1.1, 2.2, 0.55); D(g).rect(0.5, 6.6, 1.9, 0.8, 0.4); g.fillStyle = ink('#ef8aa0'); D(g).ell(0, 9.6, 0.7, 0.5); g.fillStyle = ink('#3f7a46', 'print'); for (let y = 4; y < 9; y += 0.8) D(g).rect(-0.08, y, 0.16, 0.4); }, { w: 6.4, h: 10.4, name: 'cactus' });
  CACTUS = H.popup(pts, paint, { x: -17, z: -31, cross: true, scale: 0.85 }); }
{ const node = prismFold(roundFoot(3.4, 10), { h: 7.5, roof: 'none', paper: H.paper, seed: 9, paints: { wall: (P) => { P.gradient('#e8d8b8', '#c9b48e', 0); P.marks('stripe', { color: C.teal, alpha: 0.7, size: 0.12 }); P.innerShade('#4a3420', { alpha: 0.3, blurPx: 6 }); } }, print: H.cardOpts(-30, 10) });
  H.popup(null, null, { node, height: 7.5, x: -32.5, z: 12.5, solid: 3 });
  const pencil = (col, len) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(col); D(g).rect(-0.55, 0, 1.1, len); g.fillStyle = ink('#e9c89a'); D(g).poly([[-0.55, len], [0.55, len], [0, len + 1.6]]); g.fillStyle = ink('#3a3036'); D(g).poly([[-0.2, len + 1.0], [0.2, len + 1.0], [0, len + 1.6]]); g.fillStyle = ink(shade(col, -0.18), 'print'); D(g).rect(-0.1, 0, 0.2, len); }, { w: 1.4, h: len + 1.8, name: 'pencil' });
  for (const [col, len, dx] of [[C.sun, 12, -1.4], [C.tomato, 10.5, 0.2], [C.teal, 11.4, 1.6]]) { const [pp, pa] = pencil(col, len); H.popup(pp, pa, { x: -32.5 + dx, z: 10.5, yaw: 0.05 }); }
}

// ---- guest notes (notes.js): a cork board behind the book with the latest pinned notes, a mailbox in the meadow -----
// Only on a page that carries the notes (window.sbNotes). The board is printed like any card; the notes on it change
// between visits, so they are drawn at run time onto a sheet over the cork (never through the print cache). A click on
// the board opens the board, on the mailbox a fresh note (fun.js).
let BOARD = null, MAILBOX = null;
if (window.sbNotes) {
  const B = { w: 12.6, h: 6.8, leg: 0.8, inset: 0.5 };
  const [bp, bpaint] = P2.drawnPiece((g, ink) => {
    const D2 = P2.draw2, r = P2.rng(41);
    g.fillStyle = ink('#8e5f36'); D2.rect(g, -B.w / 2 + 1.4, 0, 0.6, B.leg + 0.6); D2.rect(g, B.w / 2 - 2.0, 0, 0.6, B.leg + 0.6);   // two legs
    g.fillStyle = ink('#b07a48'); D2.rect(g, -B.w / 2, B.leg, B.w, B.h, 0.3);                                                       // the frame
    g.fillStyle = ink('#9a6a3e', 'print'); for (let k = 0; k < 7; k++) D2.rect(g, -B.w / 2 + 0.2 + r() * (B.w - 3), B.leg + (k % 2 ? B.h - 0.32 : 0.14), 1 + r() * 2, 0.05);
    g.fillStyle = ink('#c79058', 'print'); D2.rect(g, -B.w / 2 + B.inset, B.leg + B.inset, B.w - 2 * B.inset, B.h - 2 * B.inset, 0.12);   // cork
    for (let k = 0; k < 420; k++) { g.fillStyle = ink(r() < 0.5 ? '#a8723f' : '#dcae78', 'print'); D2.ell(g, -B.w / 2 + B.inset + 0.08 + r() * (B.w - 2 * B.inset - 0.16), B.leg + B.inset + 0.08 + r() * (B.h - 2 * B.inset - 0.16), 0.03 + r() * 0.04, 0.03 + r() * 0.04); }
  }, { w: B.w + 0.4, h: B.leg + B.h + 0.4, name: 'notice board' });
  const handle = H.popup(bp, bpaint, { x: 1.5, z: -30.6, yaw: 0 });
  // it leans back on its legs, toward the eye, as far as it stands up (folded flat, it lies flat like everything else)
  const card = handle.pivot.children[0]; H.onStep(() => { card.rotation.x = -0.22 * Math.min(1, Math.max(0, handle.p)); });
  // the notes: a transparent sheet over the cork, 100 px a unit
  const CW = B.w - 2 * B.inset, CH = B.h - 2 * B.inset, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.round(CW * 100); c.height = Math.round(CH * 100);
  const tex = new H.THREE.CanvasTexture(c); tex.colorSpace = H.THREE.SRGBColorSpace; tex.anisotropy = H.renderer.capabilities.getMaxAnisotropy();
  const mat = paperMaterial({ map: tex }); mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -2;
  const sheet = new H.THREE.Mesh(new H.THREE.PlaneGeometry(CW, CH), mat);
  sheet.position.set(0, B.leg + B.h / 2, 0.06); sheet.receiveShadow = true; card.add(sheet);
  const hash = (s) => { let x = 2166136261; for (const ch of String(s)) x = Math.imul(x ^ ch.codePointAt(0), 16777619) >>> 0; return x; };
  const wrapLines = (text, maxW, maxLines) => {   // by width, at spaces where there are some (and anywhere in CJK)
    const out = []; let line = '', cut = false;
    for (const ch of String(text).replace(/\s+/g, ' ')) {
      if (g.measureText(line + ch).width <= maxW) { line += ch; continue; }
      if (out.length === maxLines - 1) { cut = true; break; }
      const sp = line.lastIndexOf(' ');
      if (sp > 0 && ch !== ' ') { out.push(line.slice(0, sp)); line = line.slice(sp + 1) + ch; } else { out.push(line); line = ch === ' ' ? '' : ch; }
    }
    if (cut) { while (line && g.measureText(line + '…').width > maxW) line = line.slice(0, -1); line = line.trimEnd() + '…'; }
    if (line) out.push(line);
    return out;
  };
  const pin = (x, y) => { const gr = g.createRadialGradient(x - 4, y - 4, 1, x, y, 11); gr.addColorStop(0, '#f6a090'); gr.addColorStop(0.55, '#c84a35'); gr.addColorStop(1, '#7a2414');
    g.fillStyle = 'rgba(50,26,10,0.45)'; g.beginPath(); g.arc(x + 3, y + 5, 10, 0, 7); g.fill(); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); };
  const draw = (notes = []) => {
    g.clearRect(0, 0, c.width, c.height);
    // the label: a cream strip pinned across the top
    g.save(); g.translate(c.width / 2, 50); g.rotate(-0.012);
    g.shadowColor = 'rgba(50,26,10,0.4)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.fillStyle = '#fbf3e0'; g.fillRect(-250, -40, 500, 80); g.shadowColor = 'transparent';
    g.fillStyle = '#c84a35'; g.font = '600 50px "Fredoka", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '6px'; g.fillText('GUEST NOTES', 0, 3); g.letterSpacing = '0px';
    g.restore(); pin(c.width / 2 - 228, 24); pin(c.width / 2 + 228, 22);
    const list = notes.length ? notes.slice(0, 6) : [{ id: 'be-first', body: 'Be the first to leave a note! The mailbox is in the meadow.', color: 'yellow' }];
    const S = 205, cols = 3, gx = (c.width - cols * S) / (cols + 1), top = 116, gy = (c.height - top - 2 * S) / 3;
    list.forEach((n, i) => {
      const hh = hash(n.id), x = gx + (i % cols) * (S + gx) + S / 2 + ((hh % 17) - 8), y = top + gy + Math.floor(i / cols) * (S + gy) + S / 2 + (((hh >>> 6) % 11) - 5);
      g.save(); g.translate(x, y); g.rotate((((hh >>> 11) % 100) / 100 - 0.5) * 0.18);
      g.shadowColor = 'rgba(50,26,10,0.42)'; g.shadowBlur = 12; g.shadowOffsetX = 3; g.shadowOffsetY = 7;
      g.fillStyle = window.sbNotes.colors[n.color] || window.sbNotes.colors.yellow; g.fillRect(-S / 2, -S / 2, S, S); g.shadowColor = 'transparent';
      g.fillStyle = 'rgba(60,30,10,0.06)'; g.fillRect(-S / 2, -S / 2, S, 28);
      g.fillStyle = 'rgba(59,42,30,0.9)'; g.font = '600 25px "Fredoka", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
      wrapLines(n.body, S - 30, n.name ? 4 : 5).forEach((l, k) => g.fillText(l, -S / 2 + 15, -S / 2 + 38 + k * 30));
      if (n.name) { g.font = 'italic 400 20px "Literata", Georgia, serif'; g.fillStyle = 'rgba(90,70,54,0.85)'; g.fillText(wrapLines(`— ${n.name}`, S - 30, 1)[0] || '', -S / 2 + 15, S / 2 - 34); }
      g.restore(); pin(x, y - S / 2 + 14);
    });
    tex.needsUpdate = true;
  };
  addEventListener('sb:notes', (e) => draw(e.detail.notes));
  BOARD = { handle, draw };
  // the mailbox: side on, by the path where it comes into the meadow; its flag (fun.js) is up while the visitor's own
  // note waits to be read
  const [mp, mpaint] = P2.drawnPiece((g2, ink) => {
    const D2 = P2.draw2;
    g2.fillStyle = ink('#8e5f36'); D2.rect(g2, -0.17, 0, 0.34, 2.0);                                  // the post
    g2.fillStyle = ink('#6e4426', 'print'); D2.rect(g2, -0.17, 1.1, 0.34, 0.05); D2.rect(g2, -0.17, 0.45, 0.34, 0.04);
    g2.fillStyle = ink('#d9573f'); D2.rect(g2, -0.85, 1.85, 1.7, 1.15, 0.52);                        // the box, side on
    g2.fillStyle = ink('#b8432e', 'print'); D2.rect(g2, -0.85, 1.85, 1.7, 0.24, 0.12);               // its darker foot
    g2.fillStyle = ink('#ef7a5e', 'print'); D2.rect(g2, -0.6, 2.8, 1.15, 0.07, 0.03);                // a lit edge along the top
    g2.fillStyle = ink('#7a2a1a', 'print'); D2.rect(g2, 0.6, 1.92, 0.05, 0.98);                       // the door seam
    g2.fillStyle = ink('#f0bf45', 'print'); D2.ell(g2, 0.72, 2.42, 0.07, 0.07);                       // the latch
  }, { w: 2.0, h: 3.2, name: 'mailbox' });
  const MX = 13.2, MZ = -0.7, ms = 1.4;
  const mh = H.popup(mp, mpaint, { x: MX, z: MZ, yaw: Math.atan2(H.camera.position.x - MX, H.camera.position.z - MZ), scale: ms, solid: 0.5 });
  MAILBOX = { handle: mh, x: MX, z: MZ, scale: ms };
}

const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 3, wind: [0.9, 0.3] });
life.flyers({ count: 16, colors: ['#fff2a0', '#ffd75a'], glow: 2.2, size: 0.08, anchors: [[6, -4], [12, -8], [16, -3], [9, -12], [15, -12], [6, -15]], roam: 1.3, height: [0.3, 1.1], day: 0, night: 1 });   // fireflies, only at night
life.flyers({ count: 3, colors: ['#fff6e0', C.sun, C.coral], anchors: [[6.2, -3.2], [14.8, -7.6], [11.4, -21.2]], roam: 1.2 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));
performance.mark('sb:pieces');
// H.start() waits for the contents to be printed (end of file): the first frame already shows them

// ---- the contents, printed on the left page ---------------------------------------------------------------------
// Read from the HTML contents (the same links, in the same order), drawn into a canvas in page units (PX per unit),
// laid on the page as a lit, transparent plane a hair above it. Hover, focus and leaf turns redraw the canvas.
const THREE = H.THREE, canvas = H.renderer.domElement;
canvas.classList.add('book-canvas');
const PX = 84;
const INK = '#3b2a1e', INK2 = '#5a4636', RED = '#c84a35';
const html = {
  items: [...document.querySelectorAll('#left-sheet .chapters li')].map((li) => {
    const a = li.querySelector('a');
    return { no: li.querySelector('.no')?.textContent.trim(), title: a.textContent.trim(), href: a.href, date: li.querySelector('time')?.textContent.trim(), color: li.style.getPropertyValue('--c') || RED, leaf: +li.dataset.leaf, a };
  }),
  kicker: document.querySelector('#left-sheet .kicker')?.textContent.trim() || '',
  byline: document.querySelector('#left-sheet .byline')?.textContent.trim() || '',
  icons: [...document.querySelectorAll('#left-sheet .series-row a')].map((a) => ({ href: a.href, key: (a.hash || '').slice(1), title: a.title, a })),
  caption: document.getElementById('caption-sheet'),
};
const LEAVES = Math.max(1, Math.max(...html.items.map((i) => i.leaf)) + 1);
const ICON_FOR = { bucket: 'bucket', fern: 'fern', library: 'book', relay: 'antenna', shed: 'gear' };
const roman = (k) => ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'][k] || String(k + 1);

function printedSheet(S) {
  const w = S.x1 - S.x0, d = S.z1 - S.z0, c = document.createElement('canvas');
  c.width = Math.round(w * PX); c.height = Math.round(d * PX);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = H.renderer.capabilities.getMaxAnisotropy();
  const mat = paperMaterial({ map: tex }); mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2; mesh.position.set((S.x0 + S.x1) / 2, 0.012, (S.z0 + S.z1) / 2); mesh.receiveShadow = true; mesh.renderOrder = 1;
  H.scene.add(mesh);
  return { c, g: c.getContext('2d'), tex, mesh, hits: [] };
}
const left = printedSheet(SHEETS.left), cap = printedSheet(SHEETS.caption);
const state = { leaf: 0, hover: null, focus: null };

const font = (wt, size, fam, italic = false) => `${italic ? 'italic ' : ''}${wt} ${Math.round(size * PX)}px ${fam === 'd' ? '"Fredoka", "Trebuchet MS", sans-serif' : '"Literata", Georgia, serif'}`;
function wrap2(g, text, maxW) {   // at most two lines, the second ellipsised
  const words = text.split(/\s+/), lines = [''];
  for (const w of words) {
    const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
    if (g.measureText(t).width <= maxW || !lines[lines.length - 1]) lines[lines.length - 1] = t;
    else if (lines.length < 2) lines.push(w);
    else { lines[1] += ' ' + w; }
  }
  if (lines[1] && g.measureText(lines[1]).width > maxW) { let t = lines[1]; while (t && g.measureText(t + '…').width > maxW) t = t.slice(0, -1); lines[1] = t.trimEnd() + '…'; }
  return lines;
}
const same = (a, b) => a && b && a.kind === b.kind && a.i === b.i;

function drawLeft() {
  const { c, g } = left, u = PX, W = c.width;
  g.clearRect(0, 0, W, c.height); left.hits = [];
  const L = 2.1 * u, R = W - 1.3 * u;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.fillStyle = INK2; g.font = font(400, 0.78, 'b', true); g.fillText(html.kicker, L, 1.9 * u);
  // the title: ink with a red offset print, "Dev" in red with an ink offset
  g.font = font(700, 3.1, 'd'); const t1 = 'Waken ', t1w = g.measureText(t1).width, off = 0.07 * u;
  g.fillStyle = 'rgba(200,74,53,0.55)'; g.fillText(t1, L + off, 5.0 * u + off); g.fillStyle = INK; g.fillText(t1, L, 5.0 * u);
  g.fillStyle = 'rgba(59,42,30,0.5)'; g.fillText('Dev', L + t1w + off, 5.0 * u + off); g.fillStyle = RED; g.fillText('Dev', L + t1w, 5.0 * u);
  g.fillStyle = INK2; g.font = font(400, 0.66, 'b', true); g.fillText(html.byline, L, 6.05 * u);
  g.strokeStyle = 'rgba(59,42,30,0.5)'; g.lineWidth = 0.035 * u; g.beginPath();
  for (let x = L; x <= R; x += 0.1 * u) (x === L ? g.moveTo : g.lineTo).call(g, x, 6.55 * u + Math.sin((x - L) / u * 4) * 0.08 * u); g.stroke();
  g.fillStyle = RED; g.font = font(600, 0.92, 'd'); g.letterSpacing = `${0.13 * u}px`; g.fillText('CONTENTS', L, 7.95 * u); g.letterSpacing = '0px';
  g.textAlign = 'right'; g.fillStyle = INK2; g.font = font(400, 0.6, 'b', true); g.fillText(`page ${roman(state.leaf)} of ${roman(LEAVES - 1)}`, R, 7.95 * u); g.textAlign = 'left';
  // the chapters on this leaf: number, title (two lines at most), date, a dotted rule
  let y = 8.5 * u;
  html.items.forEach((it, i) => {
    if (it.leaf !== state.leaf) return;
    g.font = font(400, 0.78, 'b'); const lines = wrap2(g, it.title, R - L - 1.4 * u - 3.1 * u);
    const h = (0.52 + lines.length * 0.95) * u, hot = same(state.hover, { kind: 'item', i }) || same(state.focus, { kind: 'item', i });
    g.fillStyle = it.color; g.font = font(600, 0.78, 'd'); g.fillText(it.no, L, y + 1.0 * u);
    g.fillStyle = hot ? RED : INK; g.font = font(400, 0.78, 'b');
    lines.forEach((ln, k) => { g.fillText(ln, L + 1.4 * u, y + (1.0 + k * 0.95) * u); if (hot) { const lw = g.measureText(ln).width; g.fillRect(L + 1.4 * u, y + (1.0 + k * 0.95) * u + 0.12 * u, lw, 0.045 * u); } });
    g.textAlign = 'right'; g.fillStyle = INK2; g.font = font(400, 0.64, 'b', true); g.fillText(it.date, R, y + 1.0 * u); g.textAlign = 'left';
    g.fillStyle = 'rgba(74,44,30,0.4)'; for (let x = L; x < R; x += 0.16 * u) g.fillRect(x, y + h - 0.02 * u, 0.05 * u, 0.05 * u);
    if (same(state.focus, { kind: 'item', i })) { g.setLineDash([0.15 * u, 0.1 * u]); g.strokeStyle = INK; g.lineWidth = 0.04 * u; g.strokeRect(L - 0.25 * u, y + 0.1 * u, R - L + 0.5 * u, h - 0.15 * u); g.setLineDash([]); }
    left.hits.push({ kind: 'item', i, x0: L - 0.2 * u, x1: R + 0.2 * u, y0: y, y1: y + h, href: it.href });
    y += h;
  });
  // leaf turns and the series icons along the foot of the page
  const navY = c.height - 2.75 * u;
  g.font = font(600, 0.66, 'd');
  for (const [kind, label, x, align, on] of [['newer', '‹ newer', L, 'left', state.leaf > 0], ['older', 'older ›', R, 'right', state.leaf < LEAVES - 1]]) {
    const hot = same(state.hover, { kind }) || same(state.focus, { kind });
    g.textAlign = align; g.globalAlpha = on ? 1 : 0.3; g.fillStyle = RED; g.fillText(label, x, navY);
    const lw = g.measureText(label).width, x0 = align === 'left' ? x : x - lw;
    if (hot && on) g.fillRect(x0, navY + 0.12 * u, lw, 0.045 * u);
    g.globalAlpha = 1; if (on) left.hits.push({ kind, i: 0, x0: x0 - 0.3 * u, x1: x0 + lw + 0.3 * u, y0: navY - 0.8 * u, y1: navY + 0.4 * u });
  }
  g.textAlign = 'left';
  const ink = (col, how) => (how === 'print' ? shade(col, -0.25) : col);
  html.icons.forEach((ic, i) => {
    const cx = L + 0.6 * u + i * (R - L - 1.2 * u) / Math.max(1, html.icons.length - 1), cy = c.height - 1.25 * u, hot = same(state.hover, { kind: 'icon', i }) || same(state.focus, { kind: 'icon', i });
    g.save(); g.translate(cx, cy - (hot ? 0.15 * u : 0)); g.scale(u, -u); ICONS[ICON_FOR[ic.key] || 'gear'](g, ink, 0, 0, 0.62); g.restore();
    left.hits.push({ kind: 'icon', i, x0: cx - 0.8 * u, x1: cx + 0.8 * u, y0: cy - 0.8 * u, y1: cy + 0.8 * u, href: ic.href });
  });
  left.tex.needsUpdate = true;
}
function drawCaption() {
  const { c, g } = cap, u = PX, el = html.caption;
  g.clearRect(0, 0, c.width, c.height); cap.hits = [];
  if (!el) return;
  const hot = same(state.hover, { kind: 'caption' }) || same(state.focus, { kind: 'caption' });
  const lbl = 'LATEST', cy = c.height / 2;
  g.font = font(600, 0.55, 'd'); g.letterSpacing = `${0.08 * u}px`; const lw = g.measureText(lbl).width + 0.6 * u;
  g.fillStyle = RED; g.beginPath(); g.roundRect(0.3 * u, cy - 0.42 * u, lw, 0.84 * u, 0.1 * u); g.fill();
  g.fillStyle = '#fbf3e0'; g.textBaseline = 'middle'; g.fillText(lbl, 0.6 * u, cy + 0.03 * u); g.letterSpacing = '0px';
  const em = el.querySelector('em')?.textContent.trim() || '', pre = el.textContent.replace('Latest', '').replace(em, '').replace('▸', '').trim();
  let x = 0.3 * u + lw + 0.35 * u;
  g.fillStyle = INK2; g.font = font(400, 0.72, 'b', true); g.fillText(pre + ' ', x, cy); x += g.measureText(pre + ' ').width;
  g.fillStyle = hot ? RED : INK; g.font = font(600, 0.72, 'b'); let t = em; const max = c.width - x - 1.3 * u;
  if (g.measureText(t).width > max) { while (t && g.measureText(t.trimEnd() + '…').width > max) t = t.slice(0, -1); t = t.trimEnd() + '…'; }
  g.fillText(t, x, cy); if (hot) g.fillRect(x, cy + 0.42 * u, g.measureText(t).width, 0.045 * u);
  g.fillStyle = RED; g.font = font(600, 0.72, 'd'); g.fillText('▸', c.width - 0.8 * u, cy);
  g.textBaseline = 'alphabetic';
  cap.hits.push({ kind: 'caption', i: 0, x0: 0, x1: c.width, y0: 0, y1: c.height, href: el.href });
  cap.tex.needsUpdate = true;
}
const redraw = () => { drawLeft(); drawCaption(); };
await Promise.all(['400 30px "Literata"', 'italic 400 30px "Literata"', '600 30px "Literata"', '600 30px "Fredoka"', '700 30px "Fredoka"'].map((f) => document.fonts.load(f).catch(() => {})));
redraw();
document.fonts.addEventListener?.('loadingdone', redraw);
performance.mark('sb:contents');

// the easter eggs (fun.js): walking, waving, butterflies, doors, the fish, the duck, the keycaps, the notes
const fun = setupFun(H, { heroHandle, walkRect: { x0: 3.0, x1: 20.2, z0: -20.6, z1: 0.6 }, pond: { x: 17, z: -4, rx: 2.8, rz: 1.7 },
  houses: PLACES, duck: DUCK, keycaps: KEYCAPS, notes: NOTES, flowers: [[6.2, -3.2], [14.8, -7.6]],
  sun: SUN, trees: TREES, mug: MUG, cactus: { handle: CACTUS, top: [-17, 8.4, -31], scale: 0.85 }, life, carrots: { list: CARROTS, patch: PATCH },
  board: BOARD, mailbox: MAILBOX });
if (BOARD) BOARD.draw(window.sbNotes.state.notes);   // the notes may have come in before the scene was up

// leaves: the HTML contents own the leaf (window.sbContents, inline in the home layout); the print follows it
addEventListener('sb:leaf', (e) => { state.leaf = e.detail; redraw(); });
state.leaf = window.sbContents?.leaf ?? 0;
const turn = (d) => (window.sbContents ? window.sbContents.show(state.leaf + d) : (state.leaf = Math.max(0, Math.min(LEAVES - 1, state.leaf + d)), redraw()));

// pointer: raycast onto the printed sheets; a press on a link never reaches the harness (no fold, no drag)
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitAt(e) {
  const r = canvas.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return null;
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, H.camera);
  for (const sheet of [left, cap]) {
    const [hit] = ray.intersectObject(sheet.mesh);
    if (!hit) continue;
    const px = hit.uv.x * sheet.c.width, py = (1 - hit.uv.y) * sheet.c.height;
    return sheet.hits.find((h) => px >= h.x0 && px <= h.x1 && py >= h.y0 && py <= h.y1) || null;
  }
  return null;
}
let pressed = null;
const onTop = (e) => e.target === canvas;
document.addEventListener('pointermove', (e) => {
  if (!onTop(e) || e.buttons) return;
  const h = hitAt(e), was = state.hover;
  if (!same(h, was)) { state.hover = h; redraw(); }
  canvas.style.cursor = h || fun.hit(e, canvas) ? 'pointer' : '';
}, true);
document.addEventListener('pointerdown', (e) => {
  if (!onTop(e)) return;
  const h = hitAt(e) || fun.hit(e, canvas);   // a link on a page, else the scene's own things (fun.js)
  if (h) { pressed = { ...h, sx: e.clientX, sy: e.clientY }; e.stopPropagation(); }   // capture phase: the harness's own listener never sees it
  else fun.closeNotes();
}, true);
document.addEventListener('pointerup', (e) => {
  if (!pressed) return;
  const p = pressed; pressed = null; e.stopPropagation();
  if (!onTop(e) || Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) return;
  if (p.kind === 'newer') turn(-1); else if (p.kind === 'older') turn(1);
  else if (p.href) location.href = p.href;
  else fun.act(p);
}, true);
canvas.addEventListener('pointerleave', () => { canvas.style.cursor = ''; if (state.hover) { state.hover = null; redraw(); } });
// keyboard: the HTML links keep the focus; the printed page shows where it is
document.getElementById('book-overlay')?.addEventListener('focusin', (e) => {
  const it = html.items.findIndex((x) => x.a === e.target), ic = html.icons.findIndex((x) => x.a === e.target);
  state.focus = it >= 0 ? { kind: 'item', i: it } : ic >= 0 ? { kind: 'icon', i: ic } : e.target === html.caption ? { kind: 'caption', i: 0 }
    : e.target.dataset?.turn ? { kind: e.target.dataset.turn === '-1' ? 'newer' : 'older', i: 0 } : null;
  if (it >= 0 && html.items[it].leaf !== state.leaf) turn(html.items[it].leaf - state.leaf); else redraw();
});
document.getElementById('book-overlay')?.addEventListener('focusout', () => { state.focus = null; redraw(); });

// narrow windows (phones, side panes): the contents read in normal page flow under the scene
let narrow = null;
function fit() {
  const isNarrow = canvas.clientWidth / Math.max(1, canvas.clientHeight) < 1.15 || canvas.clientWidth < 760;
  if (isNarrow !== narrow) { narrow = isNarrow; body.classList.toggle('book-narrow', narrow); }
  H.view.dist = 84 * deskFit(innerWidth / Math.max(1, innerHeight));
}
H.start();
addEventListener('resize', fit); fit();

// ---- keep it smooth and cool: 30 fps when nobody is touching it, paused off screen, and a step down in resolution
// on a machine that cannot hold the frame rate (measured here, in this browser, not guessed) ----------------------
{
  const PR = [1.5, 1.25, 1.0];
  let step = 0, lastInput = performance.now(), capped = false, slow = 0, win = { t0: performance.now() + 3000, n: 0, capped: false };
  const setCap = (c) => { if (c !== capped) { capped = c; H.setMaxFps(c ? 30 : 0); win = { t0: performance.now(), n: 0, capped: c }; } };
  const poke = () => { lastInput = performance.now(); setCap(false); };
  for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(t, poke, { passive: true });
  H.onFrame = (now) => {
    if (now - lastInput > 4000) setCap(true);                                       // idle: half the frames
    if (now < win.t0) return;                                                        // the first seconds: the build settles
    win.n++;
    const el = now - win.t0;
    if (el < 1500) return;
    const fps = win.n / el * 1000, want = win.capped ? 30 : 60;                      // a 120 Hz screen still only needs 60
    slow = fps < want * 0.8 ? slow + 1 : 0;
    if (slow >= 2 && step < PR.length - 1) { step++; H.setPixelRatio(PR[step]); slow = 0; console.info(`storybook: dropping frames (${fps.toFixed(0)} fps), rendering at ${PR[step]}x`); }
    win = { t0: now, n: 0, capped: win.capped };
  };
  // off screen (a phone scrolled down to the contents): stop drawing; a hidden tab stops by itself
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => H.pause(!e.isIntersecting)).observe(canvas);
  window.__storybook = { ...(window.__storybook || {}), quality: () => ({ pixelRatio: PR[step], fpsCap: capped ? 30 : 'none' }) };
}
performance.mark('sb:started');
body.classList.add('book-live');   // the HTML contents step out of sight, the loading note goes (storybook.css)
window.__storybook = { ...(window.__storybook || {}), cache: printCache && printCache.stats(), fun };
printCache?.finish();   // idle time: keep this visit's fresh prints for the next one
