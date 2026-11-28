// Concept 3, CONNECTED ISLES: the blog as an archipelago on a bright sea (the Brothership nod). Every post series is an
// island with its landmark; islands are linked by sea cables strung with buoys (MQTT, connectivity: the blog's own
// themes), paper boats ply between them, and the hero waits on the home island's jetty.
// GROUND   the sea printed into the page: turquoise washes, scalloped wave marks, pale shallows round every island;
//          islands are torn sand rims with a grass top (flat: height comes from the pieces, never a raised block)
// LAYOUT   Home isle front and centre with a jetty; Fern isle west, Bucket isle east, Library and Relay isles far;
//          islets with a palm or rocks; cables bend between them
// LIGHT    clear coastal light (the aquatic set): pale warm key, teal fill, deep teal shadows
// LIFE     gulls crossing, cloud shadows on the water, boats bobbing
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { platform } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from '../harness.js';
import { C, makeKit, shade, rgba } from '../common.js';

await document.fonts.load('700 30px "Fredoka"').catch(() => {});
const SEA = '#5fbfc6';
const H = createHarness({ ground: SEA, view: { pitch: 50, dist: 78, target: [4.5, 1.5, -12] }, bounds: { x0: -64, x1: 64, z0: -66, z1: 30 },
  light: { key: '#fbf1dc', fill: '#a9cfd6', leak: '#2f6f7c', sky: '#eaf6f2' }, lens: { haze: '#7fc0c4', greenDesat: 0.1, saturation: 1.0, exposure: 0.86 }, subject: [3, -2] });
const K = makeKit(H, 33);
const { tree, bush, flowers, rock, sign, house, bucketTower, relayMast, fernBank, library, bookStack, crate, diver, rnd, between } = K;

// islands: centre, radii, wobble seed; one spec drives the print and the placement
const ISLES = {
  home: { x: 0, z: -7.5, rx: 9.5, rz: 6.2, s: 1 }, fern: { x: -21, z: -12, rx: 7.2, rz: 4.8, s: 2 }, bucket: { x: 18, z: -14, rx: 6.6, rz: 4.6, s: 3 },
  library: { x: -12, z: -30, rx: 7, rz: 4.4, s: 4 }, relay: { x: 13, z: -31.5, rx: 5.6, rz: 3.8, s: 5 },
  i1: { x: -29, z: 3, rx: 3, rz: 2, s: 6 }, i2: { x: 28, z: 1, rx: 3.4, rz: 2.2, s: 7 }, i3: { x: 0, z: -22, rx: 2.6, rz: 1.8, s: 8 }, i4: { x: 31, z: -27, rx: 3.2, rz: 2.2, s: 9 }, i5: { x: -32, z: -22, rx: 3, rz: 2, s: 10 },
};
const outline = (I, k = 1) => Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2, w = 1 + 0.09 * Math.sin(a * 3 + I.s) + 0.06 * Math.sin(a * 5 + I.s * 2); return [I.x + Math.cos(a) * I.rx * k * w, I.z + Math.sin(a) * I.rz * k * w]; });
const inIsle = (x, z, k = 1) => Object.values(ISLES).some((I) => ((x - I.x) / (I.rx * k)) ** 2 + ((z - I.z) / (I.rz * k)) ** 2 < 1);
const onIsle = (I, x, z, k = 0.82) => ((x - I.x) / (I.rx * k)) ** 2 + ((z - I.z) / (I.rz * k)) ** 2 < 1;
const CABLES = [   // the sea cables between the islands (bent twice each)
  [[4, -3], [9.5, -6.5], [12.8, -12]], [[-5, -5], [-11, -8], [-15, -11]], [[0.5, -13], [1, -18], [0, -20.5]], [[1, -23.5], [6, -27], [9, -30]], [[-18, -15.5], [-16, -22], [-13, -26.5]], [[-1.5, -23], [-6, -26], [-7.5, -28]],
].map((c) => P2.pathLine(c));
const LABELS = [['HOME', 0, -1.4 + 3.6], ['FERN ISLE', -21, -5.8], ['BUCKET ISLE', 18, -8.1], ['LIBRARY ISLE', -12, -24.6], ['RELAY ISLE', 13, -26.6]];

H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, drifts }) => {
  washes(['#6cc8cc', '#55b4c0', '#7ad0cc', '#4aa8bc']);
  // wave marks across the open sea: little scallops in drifts, two tones
  drifts((x, y) => { g.strokeStyle = r() < 0.6 ? 'rgba(240,250,244,0.65)' : 'rgba(40,120,150,0.35)'; g.lineWidth = 0.13 * ppu; g.beginPath(); g.arc(x, y, 0.38 * ppu, Math.PI * 1.15, Math.PI * 1.85); g.arc(x + 0.7 * ppu, y, 0.38 * ppu, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }, { n: 9000, inside: 0.6, outside: 0.05 });
  // shallows, sand rims and grass tops (torn paper with pale fibrous edges)
  for (const I of Object.values(ISLES)) torn(outline(I, 1.35), 'rgba(150,222,214,0.55)', 'rgba(240,250,244,0.5)');
  for (const I of Object.values(ISLES)) torn(outline(I, 1.12), 'rgba(170,232,222,0.75)', 'rgba(255,255,248,0.6)');
  for (const I of Object.values(ISLES)) { torn(outline(I, 1.0), C.sand); torn(outline(I, 0.8), '#bfd48a', 'rgba(255,250,230,0.5)'); }
  for (const I of Object.values(ISLES)) for (let k = 0; k < I.rx * I.rz * 4; k++) {   // grass ticks and flower dots on the tops
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.74, x = I.x + Math.cos(a) * I.rx * d, z = I.z + Math.sin(a) * I.rz * d;
    if (r() < 0.8) { g.strokeStyle = rgba(r() < 0.5 ? '#7f9e4a' : '#98b45a', 0.8); g.lineWidth = 0.07 * ppu; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x) + (r() - 0.5) * 0.15 * ppu, Z(z) - 0.32 * ppu); g.stroke(); }
    else { g.fillStyle = [C.tomato, '#fbf3e0', C.sun][Math.floor(r() * 3)]; g.beginPath(); g.arc(X(x), Z(z), 0.12 * ppu, 0, 7); g.fill(); }
  }
  // sea cables: a dark cobalt cord with a pale highlight, under the surface where it meets the shore
  for (const c of CABLES) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = rgba('#235a7a', 0.25); g.lineWidth = 0.9 * ppu; g.beginPath(); c.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x) + 0.2 * ppu, Z(z) + 0.25 * ppu) : g.moveTo(X(x) + 0.2 * ppu, Z(z) + 0.25 * ppu))); g.stroke();
    g.strokeStyle = '#2d5f8e'; g.lineWidth = 0.42 * ppu; g.beginPath(); c.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke();
    g.strokeStyle = rgba('#cfe8f0', 0.7); g.lineWidth = 0.1 * ppu; g.setLineDash([0.5 * ppu, 0.4 * ppu]); g.beginPath(); c.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x) - 0.08 * ppu, Z(z) - 0.08 * ppu) : g.moveTo(X(x) - 0.08 * ppu, Z(z) - 0.08 * ppu))); g.stroke(); g.setLineDash([]);
  }
  // island names, printed on the sea like a chart
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [t, x, z] of LABELS) {
    g.font = `700 ${1.15 * ppu}px "Fredoka", "Trebuchet MS", sans-serif`;
    g.fillStyle = rgba('#eaf7f2', 0.85); g.fillText(t, X(x) + 0.09 * ppu, Z(z) + 0.09 * ppu);
    g.fillStyle = rgba('#1f3f52', 0.85); g.fillText(t, X(x), Z(z));
  }
}, { ppu: 26 });

// ---- pieces of this world: palms, boats, buoys, a jetty ---------------------------------------------------------
const D = P2.draw2;
const palm = (x, z, { s = 1 } = {}) => {
  const lean = between(-0.5, 0.5), h = between(6.4, 7.6);
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    const top = [lean * 2.2, h];
    for (let i = 0; i < 7; i++) { const t0 = i / 7, t1 = (i + 1) / 7, x0 = lean * 2.2 * t0 * t0, x1 = lean * 2.2 * t1 * t1; g.fillStyle = ink(i % 2 ? '#9a6a3e' : '#b07a48'); D.poly(g, [[x0 - 0.36 + t0 * 0.1, h * t0], [x0 + 0.36 - t0 * 0.1, h * t0], [x1 + 0.3 - t1 * 0.1, h * t1 + 0.1], [x1 - 0.3 + t1 * 0.1, h * t1 + 0.1]]); }
    for (const [a, l, col] of [[2.9, 3.0, '#4f8a43'], [0.25, 3.0, '#4f8a43'], [2.3, 3.2, '#6aa352'], [0.85, 3.2, '#6aa352'], [1.57, 2.2, '#8dbb5e'], [3.4, 2.4, '#6aa352'], [-0.25, 2.4, '#6aa352']]) {
      g.fillStyle = ink(col); const cx = top[0] + Math.cos(a) * l * 0.5, cy = top[1] + Math.sin(a) * l * 0.5 - (Math.abs(Math.cos(a)) > 0.5 ? 0.6 : 0); D.ell(g, cx, cy, l * 0.55, 0.5, a);
    }
    g.fillStyle = ink('#7a4a26'); D.ell(g, top[0] - 0.3, top[1] - 0.35, 0.3, 0.3); D.ell(g, top[0] + 0.3, top[1] - 0.4, 0.3, 0.3);
  }, { w: 9, h: h + 3, name: 'palm' });
  return H.popup(pts, paint, { x, z, cross: true, scale: s, sway: 0.6, solid: 0.4 });
};
const boat = (x, z, { col = C.tomato, sail = C.cream, s = 1, yaw = null } = {}) => {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(col); D.poly(g, [[-2.2, 0.9], [2.4, 0.9], [1.6, 0], [-1.6, 0]]);
    g.fillStyle = ink('#fbf3e0', 'print'); D.rect(g, -2.0, 0.55, 4.2, 0.14);
    g.fillStyle = ink('#7a4e2e'); D.rect(g, -0.08, 0.8, 0.16, 3.6);
    g.fillStyle = ink(sail); D.poly(g, [[0.12, 1.1], [0.12, 4.2], [2.0, 1.2]]); D.poly(g, [[-0.12, 1.4], [-0.12, 3.8], [-1.5, 1.5]]);
    g.fillStyle = ink(C.cobalt, 'print'); D.poly(g, [[0.12, 2.1], [0.12, 2.5], [1.4, 1.8], [1.6, 1.5]]);
    g.fillStyle = ink(C.sun); D.poly(g, [[0.08, 4.3], [0.9, 4.1], [0.08, 3.9]]);
  }, { w: 5, h: 4.6, name: 'boat' });
  return H.popup(pts, paint, { x, z, scale: s, yaw, sway: 0.4 });
};
const buoy = (x, z) => {
  const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink(C.tomato); D.ell(g, 0, 0.45, 0.5, 0.5); g.fillStyle = ink('#fbf3e0'); D.rect(g, -0.5, 0.35, 1.0, 0.22, 0.05); g.fillStyle = ink('#3b3f48'); D.rect(g, -0.06, 0.8, 0.12, 0.55); g.fillStyle = ink(C.sun); D.ell(g, 0, 1.4, 0.14, 0.14); }, { w: 1.4, h: 1.9, name: 'buoy' });
  return H.popup(pts, paint, { x, z, sway: 0.3 });
};

// ---- the islands' landmarks and dressing --------------------------------------------------------------------------
const keep = [], mark = (x, z, r) => keep.push([x, z, r]);
const free = (I, x, z, m = 0) => onIsle(I, x, z) && keep.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + m);
house(-2.5, -9.5, { w: 6.6, d: 4.6, wallH: 3.8, roofH: 2.6, roof: C.cobalt, door: C.tomato, emblem: 'home', windows: 3 }); mark(-2.5, -9.5, 5);
fernBank(-21, -13.2, { yaw: 0.18 }); mark(-21, -13.2, 4.6);
bucketTower(18.5, -15.5, { s: 0.95 }); crate(21.6, -12.6, { mark: 'coin' }); crate(15, -12, { s: 0.8, mark: 'coin' }); mark(18.5, -15.5, 3.4); mark(21.6, -12.6, 1.2); mark(15, -12, 1.2);
library(-12, -31, { yaw: 0.2 }); bookStack(-7.4, -29, { s: 0.9 }); mark(-12, -31, 4.5); mark(-7.4, -29, 1.6);
relayMast(13, -32, {}); mark(13, -32, 2.4);
sign(4.6, -6.4, 'home'); mark(4.6, -6.4, 1);
// the home jetty: a plank deck on posts out over the water, a boat moored at its end, the hero on the shore by it
{
  const node = platform({ w: 2.6, d: 6.4, h: 0.7, paper: H.paper, seed: 17, print: H.cardOpts(5.5, 2), paints: {
    face: (P) => { P.fill('#8a5a34'); P.marks('panel', { color: '#5a3418', alpha: 0.4, size: 0.4 }); },
    deck: (P) => { P.gradient('#c99a62', '#a87a48', 0); P.marks('stripe', { color: '#7a4e2e', alpha: 0.45, size: 0.1 }); P.innerShade('#4a2c18', { alpha: 0.3, blurPx: 6 }); },
    support: (P) => P.fill('#7a4e2e') } });
  H.popup(null, null, { node, height: 0.7, x: 6.2, z: 4.6, yaw: 0, level: true });
}
boat(10, 4.2, { col: C.tomato, s: 1.05 });
boat(-9, 4.5, { col: C.cobalt, sail: '#f6e2a0', s: 0.95 }); boat(25, -22, { col: C.teal, s: 0.9 }); boat(-27, -4.5, { col: C.sun, sail: C.cream, s: 0.85 });
diver(3.4, -2.6, { scale: 1.35 }); mark(3.4, -2.6, 1.6);
// buoys along the cables
for (const c of CABLES) { const n = c.pts.length; for (const t of [0.35, 0.7]) { const [x, z] = c.pts[Math.floor(t * (n - 1))]; if (!inIsle(x, z, 1.15)) buoy(x, z); } }
// dressing on every island: palms, trees, bushes, flowers, rocks at the shore
const dress = (I, kinds) => kinds.forEach((k) => {
  for (let tries = 0; tries < 30; tries++) {
    const a = rnd() * 6.283, d = 0.35 + rnd() * 0.6, x = I.x + Math.cos(a) * I.rx * d, z = I.z + Math.sin(a) * I.rz * d;
    if (!free(I, x, z, k === 'palm' || k === 'tree' ? 0.8 : 0.2)) continue;
    ({ palm: () => palm(x, z), tree: () => tree(x, z, { s: 0.9 }), bush: () => bush(x, z, { s: 0.85 }), flowers: () => flowers(x, z, { s: 0.85 }), rock: () => rock(x, z, { s: 0.8 }) })[k]();
    mark(x, z, k === 'palm' || k === 'tree' ? 2.2 : 1.3); return;
  }
});
dress(ISLES.home, ['palm', 'tree', 'bush', 'flowers', 'flowers', 'rock', 'bush', 'palm']);
dress(ISLES.fern, ['palm', 'palm', 'bush', 'flowers', 'rock']);
dress(ISLES.bucket, ['palm', 'bush', 'flowers', 'rock']);
dress(ISLES.library, ['tree', 'tree', 'bush', 'flowers']);
dress(ISLES.relay, ['palm', 'bush', 'rock']);
for (const k of ['i1', 'i2', 'i3', 'i4', 'i5']) { const I = ISLES[k]; palm(I.x - 0.4, I.z - 0.2, { s: 0.85 }); rock(I.x + 1.3, I.z + 0.6, { s: 0.6 }); }
// big blurred sea rocks at the near edge (the miniature cue)
for (const [x, z, s] of [[-22, 16, 1.7], [-8, 18, 1.5], [17, 17.5, 1.6], [30, 13, 1.4]]) rock(x, z, { s });

const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 9, wind: [0.9, 0.35] });
life.flock({ size: 6, height: 3.8, colors: ['#fbf8f0', '#e8eef0'] });
life.flock({ size: 4, height: 3.2, colors: ['#fbf8f0', '#e8eef0'] });
life.cloudShadows({ count: 4 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));
H.start();
