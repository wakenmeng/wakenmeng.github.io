// Concept 2, DESK STORYBOOK: the blog is a pop-up storybook lying open on its author's desk, and the reader is tiny
// (the Minish nod): the left page is the table of contents printed in ink, the right page is the latest chapter
// popping up (Fern Bank, the Bucket Tower, a meadow with its hills and a sun on a paper stalk), the hero diver stands in
// it, and the desk around the book holds giant everyday things: a coffee mug, a rubber duck, W A S D keycaps, sticky
// notes.
// GROUND   a warm wooden desk (planks, grain) with the book printed on it: a red cloth cover, cream pages, the gutter
//          shading, a ribbon bookmark; the right page carries a printed meadow vignette the pop-ups stand on
// LAYOUT   book centred at (0, -12), 46 x 30 units; giant things at the frame's corners, blurred where near
// LIGHT    late-afternoon desk light (the golden set): warm low key from the upper left, long amber shadows
// LIFE     a few dust motes and paper butterflies over the pop-up meadow
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { prismFold, layeredCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from '../harness.js';
import { C, makeKit, shade, rgba, ICONS } from '../common.js';

await Promise.all(['700 30px "Fredoka"', '600 30px "Fredoka"', 'italic 400 30px "Literata"', '400 30px "Literata"'].map((f) => document.fonts.load(f).catch(() => {})));
const DESK = '#c39466';
const H = createHarness({ ground: DESK, view: { pitch: 50, dist: 84, target: [0, 1.5, -11] }, bounds: { x0: -62, x1: 62, z0: -62, z1: 30 },
  light: { leak: '#99582c', key: '#ffe2bc' }, lens: { focusBand: 0.36, haze: '#c99a64' }, subject: [10, -6.5] });
const K = makeKit(H, 21);
const { tree, bush, tallGrass, flowers, fence, sign, fernBank, bucketTower, diver, rnd } = K;

const BOOK = { x0: -23, x1: 23, z0: -27, z1: 3 }, COVER = 1.4, PIC = { x0: 2.2, x1: 21, z0: -25.2, z1: 0.8 };
const CHAPTERS = [
  ['Fern, a neobank backend', 'Nov 17'], ['Structured context compaction', 'Nov 5'], ['The rate limiter zoo', 'May 5'],
  ['Token bucket at 1M ops', 'Mar 30'], ['Benchmarking token buckets', 'Mar 26'], ['Devices that talk MQTT', 'Feb 8'], ['Closing a Go channel twice', 'Feb 4'],
];

H.printGround(({ g, W, H: Hh, ppu, X, Z, rnd: r }) => {
  // the desk: long planks along x, grain lines, a few knots, darker seams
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
  // sticky notes and a paper clip on the desk (flat things are printed)
  const note = (x, z, a, col, lines) => {
    g.save(); g.translate(X(x), Z(z)); g.rotate(a);
    g.fillStyle = rgba('#3a1a08', 0.25); g.fillRect(-3.3 * ppu + 0.25 * ppu, -3.3 * ppu + 0.35 * ppu, 6.6 * ppu, 6.6 * ppu);
    g.fillStyle = col; g.fillRect(-3.3 * ppu, -3.3 * ppu, 6.6 * ppu, 6.6 * ppu);
    g.fillStyle = rgba('#000', 0.06); g.fillRect(-3.3 * ppu, -3.3 * ppu, 6.6 * ppu, 1.1 * ppu);
    g.fillStyle = rgba(C.ink, 0.85); g.font = `600 ${0.95 * ppu}px "Fredoka", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
    lines.forEach((t, i) => g.fillText(t, -2.7 * ppu, (-1.4 + i * 1.3) * ppu));
    g.restore();
  };
  note(-31.6, -9, -0.12, '#f6d76a', ['TODO:', 'p99 < 20ms', '1M ops/s ✓']);
  note(-30.8, 0.5, 0.1, '#f2a7a0', ['close(ch)', 'only ONCE!']);
  note(30.4, -12.4, 0.08, '#a8d8c8', ['ship Fern', 'load test', 'Friday']);
  g.strokeStyle = '#9aa3ad'; g.lineWidth = 0.28 * ppu; g.lineCap = 'round';
  g.beginPath(); g.roundRect(X(-28.4), Z(-18), 1.6 * ppu, 4.6 * ppu, 0.8 * ppu); g.stroke(); g.beginPath(); g.roundRect(X(-28.0), Z(-17.4), 0.9 * ppu, 3.2 * ppu, 0.45 * ppu); g.stroke();
  // the book: its shadow on the desk, the red cloth cover, the page block, the gutter crease
  g.fillStyle = rgba('#3a1a08', 0.35); g.filter = `blur(${0.8 * ppu}px)`; g.fillRect(X(BOOK.x0 - COVER + 0.8), Z(BOOK.z0 - COVER + 0.9), (BOOK.x1 - BOOK.x0 + 2 * COVER) * ppu, (BOOK.z1 - BOOK.z0 + 2 * COVER) * ppu); g.filter = 'none';
  rect(BOOK.x0 - COVER, BOOK.z0 - COVER, BOOK.x1 + COVER, BOOK.z1 + COVER, '#9a3a2c');
  g.strokeStyle = rgba('#5a1a10', 0.7); g.lineWidth = 0.12 * ppu; g.strokeRect(X(BOOK.x0 - COVER), Z(BOOK.z0 - COVER), (BOOK.x1 - BOOK.x0 + 2 * COVER) * ppu, (BOOK.z1 - BOOK.z0 + 2 * COVER) * ppu);
  for (const [x0, x1, far] of [[BOOK.x0, -0.15, 0], [0.15, BOOK.x1, 1]]) {
    rect(x0, BOOK.z0, x1, BOOK.z1, '#f4ead2');
    // the page curls down into the gutter: a soft shade toward the fold, a light band where it turns to the key
    const gx = g.createLinearGradient(X(far ? x0 : x1), 0, X(far ? x0 + 4 : x1 - 4), 0);
    gx.addColorStop(0, rgba('#6a4020', 0.38)); gx.addColorStop(0.35, rgba('#6a4020', 0.12)); gx.addColorStop(1, rgba('#6a4020', 0));
    g.fillStyle = gx; g.fillRect(X(x0), Z(BOOK.z0), (x1 - x0) * ppu, (BOOK.z1 - BOOK.z0) * ppu);
    // the stacked page edges along the outer edges
    for (let k = 1; k < 5; k++) { g.strokeStyle = rgba('#b89c74', 0.5); g.lineWidth = 0.05 * ppu; g.beginPath(); const xo = far ? x1 + k * 0.08 : x0 - k * 0.08; g.moveTo(X(xo), Z(BOOK.z0)); g.lineTo(X(xo), Z(BOOK.z1)); g.stroke(); }
  }
  // the ribbon bookmark out of the gutter, over the bottom edge onto the desk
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
  // the picture's mask: clear the meadow outside a soft-cornered vignette (a hand-inked frame round it)
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.rect(X(pic.x0 - 0.5), Z(pic.z0 - 0.5), (pic.x1 - pic.x0 + 1) * ppu, (pic.z1 - pic.z0 + 1) * ppu); g.roundRect(X(pic.x0), Z(pic.z0), (pic.x1 - pic.x0) * ppu, (pic.z1 - pic.z0) * ppu, 1.6 * ppu); g.fill('evenodd'); g.restore();
  g.fillStyle = '#f4ead2'; g.globalCompositeOperation = 'destination-over'; g.fillRect(X(pic.x0 - 0.5), Z(pic.z0 - 0.5), (pic.x1 - pic.x0 + 1) * ppu, (pic.z1 - pic.z0 + 1) * ppu); g.globalCompositeOperation = 'source-over';
  g.strokeStyle = rgba(C.ink, 0.7); g.lineWidth = 0.1 * ppu; g.beginPath(); g.roundRect(X(pic.x0 - 0.3), Z(pic.z0 - 0.3), (pic.x1 - pic.x0 + 0.6) * ppu, (pic.z1 - pic.z0 + 0.6) * ppu, 1.8 * ppu); g.stroke();
  g.fillStyle = rgba(C.ink, 0.75); g.font = `italic 400 ${0.85 * ppu}px "Literata", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('Chapter 1 · Fern, a neobank backend', X((pic.x0 + pic.x1) / 2), Z(pic.z1 + 1.15));
  // the left page: title, a rule, the contents, a row of inked series icons
  const L = BOOK.x0 + 2.2, R = -2;
  g.textAlign = 'left'; g.fillStyle = rgba(C.ink, 0.7); g.font = `italic 400 ${0.9 * ppu}px "Literata", Georgia, serif`;
  g.fillText('a pop-up book of backend adventures', X(L), Z(-24.3));
  g.font = `700 ${3.3 * ppu}px "Fredoka", sans-serif`; g.fillStyle = '#c84a35'; g.fillText('Waken Dev', X(L) + 0.1 * ppu, Z(-21.2) + 0.12 * ppu);
  g.fillStyle = C.ink; g.globalAlpha = 0.9; g.fillText('Waken Dev', X(L), Z(-21.2)); g.globalAlpha = 1;
  g.strokeStyle = rgba(C.ink, 0.55); g.lineWidth = 0.08 * ppu; g.beginPath(); for (let x = L; x <= R; x += 0.25) (x === L ? g.moveTo : g.lineTo).call(g, X(x), Z(-18.9 + Math.sin(x * 1.3) * 0.12)); g.stroke();
  g.font = `600 ${1.05 * ppu}px "Fredoka", sans-serif`; g.fillStyle = '#c84a35'; g.fillText('CONTENTS', X(L), Z(-17.3));
  CHAPTERS.forEach(([t, d], i) => {
    const z = -15.2 + i * 1.85;
    g.fillStyle = rgba(C.ink, 0.92); g.font = `600 ${0.92 * ppu}px "Fredoka", sans-serif`; g.textAlign = 'left'; g.fillText(`${i + 1}`, X(L), Z(z));
    g.font = `400 ${0.92 * ppu}px "Literata", Georgia, serif`; g.fillText(t, X(L + 1.3), Z(z));
    const tw = g.measureText(t).width / ppu;
    g.textAlign = 'right'; g.font = `italic 400 ${0.82 * ppu}px "Literata", Georgia, serif`; g.fillStyle = rgba(C.ink, 0.75); g.fillText(d, X(R), Z(z));
    g.fillStyle = rgba(C.ink, 0.45); for (let x = L + 1.3 + tw + 0.5; x < R - 3.2; x += 0.45) { g.beginPath(); g.arc(X(x), Z(z + 0.2), 0.055 * ppu, 0, 7); g.fill(); }
  });
  // series icons, printed like little woodcuts, along the foot of the page
  const ink = (c, how) => (how === 'print' ? shade(c, -0.25) : c);
  ['bucket', 'fern', 'book', 'antenna', 'gear'].forEach((k, i) => {
    g.save(); g.translate(X(L + 1.2 + i * 3.8), Z(-0.6)); g.scale(ppu, -ppu); ICONS[k](g, ink, 0, 0, 0.75); g.restore();
  });
}, { ppu: 30 });

// ---- the page-block edges (a book has thickness): low strips along the near edge of each half -------------------
const pageEdge = (P) => { const { box, g } = P; P.fill('#efe2c4'); P.draw(() => { g.strokeStyle = rgba('#a88c64', 0.6); g.lineWidth = 0.025; for (let y = box.y0 + 0.08; y < box.y1; y += 0.11) { g.beginPath(); g.moveTo(box.x0, y); g.lineTo(box.x1, y); g.stroke(); } }); P.innerShade('#6a4020', { alpha: 0.3, blurPx: 4 }); };
for (const x of [-11.5, 11.5]) H.popup(P2.shape.rect(23, 0.9), pageEdge, { x, z: BOOK.z1 + 0.05, yaw: 0, level: true });

// ---- the pop-up chapter on the right page ----------------------------------------------------------------------------
// the backdrop: three nested hill cards stepped lighter toward the front, and a sun on a paper stalk behind them
const hillPaint = (col) => (P) => { const { box } = P; P.gradient(shade(col, 0.12), shade(col, -0.12), 0); P.felt(0.3); P.layer((gg) => { for (let i = 0; i < 10; i++) { gg.beginPath(); gg.arc(box.x0 + rnd() * box.w, box.y0 + (0.2 + rnd() * 0.5) * box.h, box.h * 0.09, 0, 7); gg.fill(); } }, shade(col, 0.18), { lip: 0.8 }); P.marks('tick', { color: shade(col, -0.3), alpha: 0.35, size: 0.06, density: 0.6 }); P.innerShade(shade(col, -0.6), { alpha: 0.3, blurPx: 10 }); };
H.popup(P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: 7.6, rx: 2.1, ry: 2.1, lobes: 12, depth: 0.22, spiky: true, stalk: { w: 0.35, base: 0 } }), rnd),
  (P) => { const { box } = P; P.fill(C.sun); P.layer((gg) => { gg.beginPath(); gg.arc((box.x0 + box.x1) / 2, box.y1 - box.w * 0.5, box.w * 0.3, 0, 7); gg.fill(); }, shade(C.sun, 0.15), { lip: 1 }); P.layer((gg) => { gg.fillRect(-0.18, box.y0 - 1, 0.36, box.h * 0.7); }, '#c49a5a', { lip: 0.5 }); P.innerShade('#8a5a10', { alpha: 0.3, blurPx: 8 }); },
  { x: 16.5, z: -24.3, yaw: 0 });
H.stack(11.6, -22.5, [0, 1, 2].map((k) => ({ pts: P2.roughen(P2.shape.hill(rnd, { w: 18.6 - k * 1.6, h: 5.6 - k * 1.4, bumps: 2 + k }), rnd), paint: hillPaint(shade('#6f9f55', -0.12 + k * 0.12)), d: k * 0.9, dx: (k - 1) * 0.8 })), { yaw: 0 });
// the chapter's places and its meadow
fernBank(7.2, -15.5, { yaw: 0.12 });
bucketTower(17.6, -15.2, { s: 0.85 });
sign(12.4, -11.5, 'fern');
for (const [x, z, s] of [[3.6, -19.5, 0.8], [20, -20, 0.85], [19.2, -9.8, 0.75], [3.8, -7.2, 0.8]]) tree(x, z, { s });
bush(14.5, -18.4, { s: 0.75 }); bush(4.8, -11.5, { s: 0.7 }); bush(20.2, -2.5, { s: 0.7 });
flowers(6.2, -3.2, { s: 0.8 }); flowers(14.8, -7.6, { s: 0.8, col: C.tomato }); flowers(11.6, -21, { s: 0.7, col: C.cream });
tallGrass(15.2, -1.6, { cols: 2, rows: 1, s: 0.8 }); tallGrass(5, -1.2, { cols: 2, rows: 1, s: 0.75 });
fence(4.6, -14.1, { w: 3.6, yaw: 0.12 });
diver(10.2, -6.2, { scale: 1.3 });

// ---- the giant desk things (the Minish nod): mug, rubber duck, W A S D keycaps -------------------------------------
const roundFoot = (r, n = 14) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 - Math.PI / n + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r + r]; }).reverse();
{ // the mug: a 14-sided prism fold, cobalt glaze with cream dots and a sunflower band, coffee printed on its lid
  const glaze = (P) => { const { box } = P; P.gradient(shade(C.cobalt, 0.08), shade(C.cobalt, -0.12), 0); P.layer((gg) => { gg.fillRect(box.x0 - 1, box.y0 + box.h * 0.78, box.w + 2, box.h * 0.08); }, C.sun, { lip: 0.8 }); P.layer((gg) => { for (let i = 0; i < 4; i++) { gg.beginPath(); gg.arc(box.x0 + box.w * (0.2 + (i % 2) * 0.5), box.y0 + box.h * (0.18 + i * 0.15), box.w * 0.16, 0, 7); gg.fill(); } }, C.cream, { lip: 0.8 }); P.innerShade('#1a2a50', { alpha: 0.3, blurPx: 8 }); };
  const coffee = (P) => { const { box, g } = P; P.fill('#5a3420'); P.layer((gg) => { gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.36, box.h * 0.36, 0, 0, 7); gg.fill(); }, '#8a5a38', { lip: 0.6 }); P.draw(() => { g.strokeStyle = '#e8d2b0'; g.lineWidth = box.w * 0.03; g.beginPath(); for (let a = 0; a < 9; a += 0.2) { const rr = 0.4 + a * 0.32; g.lineTo((box.x0 + box.x1) / 2 + Math.cos(a) * rr, (box.y0 + box.y1) / 2 + Math.sin(a) * rr); } g.stroke(); }); };
  const node = prismFold(roundFoot(5.2), { h: 11, roof: 'flat', paper: H.paper, seed: 5, paints: { wall: glaze, roof: coffee }, print: H.cardOpts(-31, -33) });
  H.popup(null, null, { node, height: 11, x: -31, z: -29.5, solid: 5 });
  const [hp, hpaint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.cobalt); g.beginPath(); g.arc(0, 5.2, 3, -Math.PI / 2, Math.PI / 2, true); g.arc(0, 5.2, 1.7, Math.PI / 2, -Math.PI / 2, false); g.closePath(); g.fill(); }, { w: 7, h: 8.6, name: 'handle' });
  H.popup(hp, hpaint, { x: -35.6, z: -34.6, yaw: 0.1 });
}
{ // the rubber duck (rubber-duck debugging): a slotted cross, chunky and yellow
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#f2c23a'); D(g).ell(0, 2.4, 4.2, 2.4); D(g).ell(1.6, 5.6, 2.4, 2.3); D(g).poly([[-4.2, 3.4], [-5.0, 5.4], [-3.0, 3.8]]);
    g.fillStyle = ink('#f7d860'); D(g).ell(-0.6, 3.0, 2.2, 1.2, -0.3);
    g.fillStyle = ink('#ef7a2a'); D(g).poly([[3.6, 5.2], [5.6, 5.0], [5.4, 4.2], [3.6, 4.4]]);
    g.fillStyle = ink('#2a1a10', 'print'); D(g).ell(2.4, 6.3, 0.32, 0.4);
    g.fillStyle = ink('#fff6e0', 'print'); D(g).ell(2.5, 6.45, 0.1, 0.12);
  }, { w: 11.4, h: 8.2, name: 'duck' });
  H.popup(pts, paint, { x: 31.5, z: -20, cross: true, scale: 0.9, solid: 3.5 });
}
{ // W A S D keycaps: cream prism folds with inked letters on their lids, W in tomato
  const keyWall = (col) => (P) => { P.gradient(shade(col, 0.06), shade(col, -0.16), 0); P.felt(0.25); P.innerShade('#4a3420', { alpha: 0.3, blurPx: 6 }); };
  const keyTop = (col, letter) => (P) => { const { box, g } = P; P.fill(shade(col, 0.06)); P.layer((gg) => { gg.beginPath(); gg.roundRect(box.x0 + box.w * 0.1, box.y0 + box.h * 0.1, box.w * 0.8, box.h * 0.8, box.w * 0.12); gg.fill(); }, shade(col, 0.12), { lip: 0.9, shadow: 0.6 });
    P.draw(() => { g.save(); g.translate((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2); g.scale(1, -1); g.font = `700 ${box.h * 0.48}px "Fredoka", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col === C.tomato ? '#fbf3e0' : C.ink; g.fillText(letter, 0, 0); g.restore(); }); };
  for (const [l, x, z, col] of [['W', 31.8, -4.6, C.tomato], ['A', 27.6, 1.0, '#efe4cc'], ['S', 33.2, 1.2, '#efe4cc'], ['D', 38.8, 1.4, '#efe4cc']]) {
    const s = 5.2, node = prismFold([[-s / 2, 0], [s / 2, 0], [s / 2, -s], [-s / 2, -s]], { h: 2.8, roof: 'flat', paper: H.paper, seed: l.charCodeAt(0), paints: { wall: keyWall(col), roof: keyTop(col, l) }, print: H.cardOpts(x, z) });
    H.popup(null, null, { node, height: 2.8, x, z: z + s / 2, yaw: 0.08, solid: 2.6 });
  }
}
// a potted cactus at the far right edge of the desk, and big blurred pencils standing in a cup at the near left
{ const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#c8603e'); D(g).poly([[-2.2, 0], [2.2, 0], [2.7, 3], [-2.7, 3]]); g.fillStyle = ink(shade('#c8603e', 0.15)); D(g).rect(-2.9, 2.8, 5.8, 0.8, 0.2); g.fillStyle = ink('#5f9a55'); D(g).rect(-0.9, 3.4, 1.8, 6, 0.9); D(g).rect(-2.6, 5.4, 1.2, 2.6, 0.6); D(g).rect(-2.6, 5.4, 2.2, 0.9, 0.45); D(g).rect(1.3, 6.6, 1.1, 2.2, 0.55); D(g).rect(0.5, 6.6, 1.9, 0.8, 0.4); g.fillStyle = ink('#ef8aa0'); D(g).ell(0, 9.6, 0.7, 0.5); g.fillStyle = ink('#3f7a46', 'print'); for (let y = 4; y < 9; y += 0.8) D(g).rect(-0.08, y, 0.16, 0.4); }, { w: 6.4, h: 10.4, name: 'cactus' });
  H.popup(pts, paint, { x: 35, z: -31, cross: true }); }
{ const node = prismFold(roundFoot(3.4, 10), { h: 7.5, roof: 'none', paper: H.paper, seed: 9, paints: { wall: (P) => { P.gradient('#e8d8b8', '#c9b48e', 0); P.marks('stripe', { color: C.teal, alpha: 0.7, size: 0.12 }); P.innerShade('#4a3420', { alpha: 0.3, blurPx: 6 }); } }, print: H.cardOpts(-30, 10) });
  H.popup(null, null, { node, height: 7.5, x: -30.5, z: 11.5, solid: 3 });
  const pencil = (col, len, lean) => P2.drawnPiece((g, ink) => { g.fillStyle = ink(col); D(g).rect(-0.55, 0, 1.1, len); g.fillStyle = ink('#e9c89a'); D(g).poly([[-0.55, len], [0.55, len], [0, len + 1.6]]); g.fillStyle = ink('#3a3036'); D(g).poly([[-0.2, len + 1.0], [0.2, len + 1.0], [0, len + 1.6]]); g.fillStyle = ink(shade(col, -0.18), 'print'); D(g).rect(-0.1, 0, 0.2, len); }, { w: 1.4, h: len + 1.8, name: 'pencil' });
  for (const [col, len, dx] of [[C.sun, 12, -1.4], [C.tomato, 10.5, 0.2], [C.teal, 11.4, 1.6]]) { const [pp, pa] = pencil(col, len); H.popup(pp, pa, { x: -30.5 + dx, z: 9.5, yaw: 0.05 }); }
}

const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 3, wind: [0.9, 0.3] });
life.flyers({ count: 5, colors: ['#fff6e0', C.sun, C.coral], anchors: [[6.2, -3.2], [14.8, -7.6], [11.6, -21]], roam: 1.2 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));
H.start();

function D(g) { const d = P2.draw2; return { ell: (...a) => d.ell(g, ...a), rect: (...a) => d.rect(g, ...a), poly: (...a) => d.poly(g, ...a) }; }
