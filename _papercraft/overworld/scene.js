// Concept 1, OVERWORLD: the blog's home page as an overworld town. The plaza is home; every route out of town leads to
// one post series (east: Bucket Tower / rate limiters; west: Fern Bank / the neobank backend; north: the Relay Mast /
// MQTT; north-west: the Compaction Library; south-east: the Tool Shed / Emacs + tmux). Tall grass on the routes, rows
// of round trees as the world's border, a pond, place names printed on the ground like a map.
// GROUND   spring meadow #cfd894 / #b7c67a with sand routes torn from pale paper, a sand plaza, grass ticks in drifts
// LAYOUT   plaza at (0, -9), hero in front of it; routes bend twice in frame; landmarks at the frame's edges
// LIGHT    clear day, key upper left; shadow leak a warm olive-amber #8a6a2c (green ground, warm sun)
// LIFE     butterflies at the flower beds, a flock of birds, cloud shadows
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from '../harness.js';
import { C, makeKit, shade, rgba } from '../common.js';

await document.fonts.load('700 30px "Fredoka"').catch(() => {});   // the ground prints its place names with it
const H = createHarness({ ground: C.meadowB, view: { pitch: 52, dist: 74, target: [0, 1.5, -12.5] }, bounds: { x0: -58, x1: 58, z0: -64, z1: 30 },
  light: { leak: '#8a6a2c', key: '#ffe4bc', fill: '#f4e6c8' }, lens: { haze: '#cdd59a', saturation: 1.0, greenDesat: 0.22, exposure: 0.84 }, subject: [2.4, -5.6] });
const K = makeKit(H, 7);
const { tree, bush, tallGrass, flowers, rock, fence, sign, lampPost, crate, house, bucketTower, relayMast, fernBank, library, bookStack, shed, wrench, diver, fountain, between } = K;

// ---- routes (leading lines): one spec drives the print and the placement ------------------------------------------
const R = {
  east: P2.pathLine([[4, -9], [11, -7.5], [17, -10.5], [24, -9], [40, -11]]),
  west: P2.pathLine([[-4, -8], [-10, -5.5], [-16, -7.5], [-24, -5], [-44, -6]]),
  north: P2.pathLine([[3, -14], [5.5, -20], [3.5, -26], [7, -33], [6, -50]]),
  nw: P2.pathLine([[-4, -13], [-8, -19], [-13, -22], [-17, -27]]),
  south: P2.pathLine([[0.5, -4], [-2, 2], [1.5, 8], [-1, 24]]),
  se: P2.pathLine([[4, -6], [10, -1], [16, 1.5]]),
};
const PLAZA = { x: 0, z: -9, r: 6 };
const pathDist = (x, z) => Math.min(...Object.values(R).map((r) => r.dist(x, z)), Math.hypot(x - PLAZA.x, z - PLAZA.z) - PLAZA.r + 1.6);
const POND = { x: 11.5, z: 6.5, rx: 4.6, rz: 2.7 };
const pondPts = (k = 1) => Array.from({ length: 36 }, (_, i) => { const a = i / 36 * Math.PI * 2, w = 1 + 0.08 * Math.sin(a * 3 + 1); return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w]; });
const inPond = (x, z, m = 0) => ((x - POND.x) / (POND.rx + m)) ** 2 + ((z - POND.z) / (POND.rz + m)) ** 2 < 1;
const LABELS = [   // place names printed on the page, like a map (diegetic, no floating UI)
  ['BUCKET TOWER', 20.5, -6.4], ['FERN BANK', -21.5, -2.6], ['RELAY MAST', 15.5, -23.2], ['COMPACTION LIBRARY', -17, -25.6], ['TOOL SHED', 21, 5.2], ['WAKEN TOWN', -0.5, -2.0],
];

H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, ribbon, drifts, water }) => {
  washes([C.meadow, C.meadow, '#dbe3a8', C.meadowB, '#c4d184']);
  // routes: torn pale-sand strips with a worn centre and a greener fringe; the plaza a torn sand round
  for (const r of Object.values(R)) torn(bandOf(r.pts, 1.25), rgba('#cdbf7c', 0.35), 'rgba(0,0,0,0)');
  torn(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [PLAZA.x + Math.cos(a) * (PLAZA.r + 0.5), PLAZA.z + Math.sin(a) * (PLAZA.r * 0.8 + 0.5)]; }), rgba('#cdbf7c', 0.35), 'rgba(0,0,0,0)');
  for (const r of Object.values(R)) torn(bandOf(r.pts, 1.0), C.sand);
  torn(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [PLAZA.x + Math.cos(a) * PLAZA.r, PLAZA.z + Math.sin(a) * PLAZA.r * 0.8]; }), C.sand);
  // plaza paving: printed round stones in rings
  for (let ring = 1; ring < 5; ring++) for (let k = 0, n = ring * 9; k < n; k++) {
    const a = k / n * Math.PI * 2 + ring, rr = ring * 1.2, x = PLAZA.x + Math.cos(a) * rr, z = PLAZA.z + Math.sin(a) * rr * 0.8;
    g.fillStyle = rgba(shade(C.sand, -0.12), 0.55); g.beginPath(); g.ellipse(X(x), Z(z), 0.42 * ppu, 0.3 * ppu, a, 0, 7); g.fill();
    g.fillStyle = rgba('#fff8e6', 0.5); g.beginPath(); g.ellipse(X(x) - 0.06 * ppu, Z(z) - 0.06 * ppu, 0.3 * ppu, 0.18 * ppu, a, 0, 7); g.fill();
  }
  // the fountain's pool in the middle of the plaza
  water(Array.from({ length: 32 }, (_, i) => { const a = i / 32 * Math.PI * 2; return [Math.cos(a) * 2.7, -10 + Math.sin(a) * 2.1]; }), { colors: [C.water, C.waterDeep], rim: '#d9cfc0', edge: 'cut', marks: 'ripples', markColor: 'rgba(244,241,226,0.85)', density: 2 });
  // grit on the routes
  for (const r of Object.values(R)) for (const [x, z] of r.pts) for (let q = 0; q < 6; q++) {
    g.fillStyle = rnd() < 0.6 ? rgba(shade(C.sand, -0.3), 0.5) : rgba('#fff7e0', 0.7);
    g.beginPath(); g.arc(X(x + (rnd() - 0.5) * 2), Z(z + (rnd() - 0.5) * 0.8), (0.05 + rnd() * 0.06) * ppu, 0, 7); g.fill();
  }
  // the pond
  water(pondPts(), { colors: [C.water, C.waterDeep], rim: '#eee6c8', marks: 'ripples', markColor: 'rgba(244,241,226,0.85)', foam: 'rgba(244,241,226,0.7)' });
  // grass ticks and tiny four-petal flowers gathered in drifts
  drifts((x, y) => {
    if (rnd() < 0.78) { g.strokeStyle = rgba(rnd() < 0.5 ? '#7f9e4a' : '#98b45a', 0.8); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 4); g.stroke(); }
    else { g.fillStyle = [C.tomato, '#fbf3e0', C.sun][Math.floor(rnd() * 3)]; for (let q = 0; q < 4; q++) { const t = q / 4 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.7, 0, 7); g.fill(); } }
  }, { n: 12000 });
  // place names, printed in ink on the page
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [t, x, z] of LABELS) {
    g.font = `700 ${1.05 * ppu}px "Fredoka", "Trebuchet MS", sans-serif`;
    g.fillStyle = rgba('#fbf3e0', 0.75); g.fillText(t, X(x) + 0.08 * ppu, Z(z) + 0.08 * ppu);
    g.fillStyle = rgba(C.ink, 0.82); g.fillText(t, X(x), Z(z));
  }
}, { ppu: 26 });

// ---- landmarks, town and dressing ----------------------------------------------------------------------------------
const keep = [], mark = (x, z, r) => keep.push([x, z, r]);
const free = (x, z, m = 0) => pathDist(x, z) > 1.9 + m && !inPond(x, z, 1.2 + m) && keep.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + m);

// town: home (the biggest house), two neighbours with red and sunflower roofs, a picket fence, lamps
{ const h = house(-3.5, -18, { w: 7.4, d: 4.8, wallH: 4, roofH: 2.8, roof: C.cobalt, door: C.tomato, emblem: 'home', windows: 3, shutters: C.teal }); mark(-3.5, -18, 5.2); }
house(-12.5, -12.5, { w: 5, roof: C.tomato, door: C.teal, yaw: 0.22 }); mark(-12.5, -12.5, 4);
house(10, -16.5, { w: 5.2, roof: C.sun, door: C.cobalt, shutters: C.tomato, yaw: -0.2 }); mark(10, -16.5, 4);
fence(-12.5, -8.6, { w: 4.8, yaw: 0.22 }); fence(10.5, -12.8, { w: 4.4, yaw: -0.2 }); mark(-12.5, -8.6, 2.4); mark(10.5, -12.8, 2.4);
lampPost(5.2, -5.6); lampPost(-5.4, -12.6); mark(5.2, -5.6, 1); mark(-5.4, -12.6, 1);
flowers(-9.8, -8.3, { col: C.tomato }); flowers(-15.2, -9.2, { col: C.sun }); flowers(7.6, -12.6, { col: C.plum }); flowers(13.2, -13.4, { col: C.cream });
mark(-9.8, -8.3, 1.4); mark(-15.2, -9.2, 1.4); mark(7.6, -12.6, 1.4); mark(13.2, -13.4, 1.4);

// town greenery: trees between the houses, hedges of bushes and flower beds along the plaza and the routes
for (const [x, z] of [[-8.5, -16.5], [5.5, -22.5], [15.5, -19.5], [-17.5, -16.5], [-0.5, -23.5], [-23.5, -16]]) if (free(x, z, 0.6)) { tree(x, z); mark(x, z, 2.4); }
for (const [x, z, k] of [[-3.5, -13.8, 'b'], [3.4, -13.9, 'f'], [-6.8, -5.4, 'f'], [6.4, -8.6, 'b'], [-15.8, -14.8, 'b'], [-9.8, -14.6, 'f'], [7.2, -18.6, 'b'], [13.2, -19.2, 'f'], [-1.2, -0.6, 'f'], [3.8, -1.2, 'b'], [-13.8, -3.2, 'b'], [-25.6, -7.8, 'f'], [-17.6, -8.6, 'r'], [26.5, -11.5, 'b'], [13.6, -6.2, 'r'], [9.5, -4.8, 'f'], [-3, -27, 'b'], [10, -24.5, 'f'], [18.5, -9.2, 'f'], [-11.5, -23.8, 'r']])
  if (free(x, z, 0.2)) { ({ b: () => bush(x, z), f: () => flowers(x, z), r: () => rock(x, z) })[k](); mark(x, z, 1.5); }

// the series landmarks, each at the end of its route, with a signpost at the fork
bucketTower(21, -14.5, { s: 1.05 }); mark(21, -14.5, 3.8);
crate(24.6, -13.2, { mark: 'coin' }); crate(17.8, -13.4, { s: 0.85, col: shade(C.wood, -0.1), mark: 'coin' }); mark(24.6, -13.2, 1.2); mark(17.8, -13.4, 1.2);
sign(8.6, -11.4, 'bucket'); mark(8.6, -11.4, 1);
fernBank(-21.5, -10.5, { yaw: 0.15 }); mark(-21.5, -10.5, 5);
sign(-8.4, -3.6, 'fern'); mark(-8.4, -3.6, 1);
relayMast(13.5, -28, { s: 1.0 }); mark(13.5, -28, 3);
sign(7.6, -19.5, 'antenna'); mark(7.6, -19.5, 1);
library(-15.5, -31, { yaw: 0.25 }); bookStack(-10.6, -29.6, { s: 1 }); mark(-15.5, -31, 5); mark(-10.6, -29.6, 1.8);
sign(-9.6, -21.5, 'book'); mark(-9.6, -21.5, 1);
shed(21.5, 0.8, { yaw: -0.25 }); wrench(24.6, 1.6, { s: 1 }); crate(18.2, 3.2, { s: 0.8, mark: 'gear' }); mark(21.5, 0.8, 3.6); mark(24.6, 1.6, 1.2); mark(18.2, 3.2, 1);
sign(15.8, -1.6, 'gear'); mark(15.8, -1.6, 1);

// tall grass on the routes' shoulders (the overworld nod)
for (const [x, z, c, r] of [[12.5, -3.2, 3, 2], [-19.5, 0.5, 3, 2], [0.5, -26.5, 2, 2], [-25, -18, 3, 2], [27, -22, 2, 2], [-4.5, 4.8, 2, 1]]) { tallGrass(x, z, { cols: c, rows: r }); mark(x, z + 0.8, c * 1.4 + 0.6); }

// the hero, in front of the plaza, facing the camera
diver(2.4, -5.6, { scale: 1.4 }); mark(2.4, -5.6, 1.6);
fountain(0, -10.4, { s: 1.15 }); mark(0, -10, 3);

// the border: neat rows of round trees across the top and down both sides (staggered, every tree a variant)
for (let row = 0; row < 3; row++) for (let x = -46; x <= 46; x += 5.4) { const z = -38 - row * 4.6 + (Math.round(x) % 2) * 0.8; if (free(x, z, 0.5)) tree(x + (row % 2) * 2.7, z, { s: between(0.95, 1.1) }); }
for (const sd of [-1, 1]) for (let z = -33; z < 22; z += 4.8) for (let col = 0; col < 3; col++) { const x = sd * (31 + col * 4.8) + (z % 2) * 0.5; if (free(x, z, 0.5)) tree(x, z + (col % 2) * 2.4, { s: between(0.95, 1.1) }); }
// scattered trees, bushes, flowers and rocks in groups across the meadow (seeded, kept off the routes)
const rnd = K.rnd;
const groups = [[-17, -22], [-25, -26], [18, -24], [24, -30], [-6, -28], [0, -33], [-27, 3], [-17, 8], [-9, 11], [7, 13], [16, 10], [26, 9], [27, -4], [-28, -12], [-1, -21], [12, -34], [-20, -35], [21, -37], [-11, 4], [5, 3], [-5, -38]];
for (const [gx, gz] of groups) {
  const kinds = ['tree', 'bush', 'flowers', 'rock', 'bush', 'flowers'].sort(() => rnd() - 0.5).slice(0, 3 + Math.floor(rnd() * 3));
  kinds.forEach((k, i) => {
    const a = i * 2.1 + rnd(), d = i ? 1.8 + rnd() * 1.6 : 0, x = gx + Math.cos(a) * d * 1.3, z = gz + Math.sin(a) * d;
    if (!free(x, z, k === 'tree' ? 1.2 : 0.4)) return;
    ({ tree: () => tree(x, z), bush: () => bush(x, z), flowers: () => flowers(x, z), rock: () => rock(x, z) })[k]();
    mark(x, z, k === 'tree' ? 2.6 : 1.4);
  });
}
// reeds and rocks at the pond; big blurred foreground pieces along the bottom edge (the miniature cue)
for (const [x, z] of [[7.2, 7], [16, 5.2], [14.5, 9.4]]) { if (free(x, z)) { bush(x, z, { s: 0.8 }); mark(x, z, 1.6); } }
rock(8.5, 3.9, { s: 0.7 });
for (const [x, z, s] of [[-20, 17, 1.3], [-8, 19, 1.25], [6, 18.5, 1.35], [19, 17.5, 1.25], [-27, 13, 1.2], [28, 14, 1.2]]) tree(x, z, { s });
for (const [x, z] of [[-14, 15], [-2, 15.5], [12, 15], [24, 13.5]]) bush(x, z, { s: 1.2 });

// ---- life ------------------------------------------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 5, wind: [0.9, 0.4] });
life.flyers({ count: 9, colors: ['#fff6e0', C.sun, C.coral, '#9fd4e6'], anchors: [[-9.8, -8.3], [-15.2, -9.2], [7.6, -12.6], [13.2, -13.4], [5, 3], [-11, 4]], roam: 1.4 });
life.flock({ size: 5, height: 3.6, colors: ['#f6f1e6', '#e9e2d4'] });
life.cloudShadows({ count: 3 });
life.reset(H.target);
H.onStep((t, dt) => life.update(dt, H.target));
H.onRestart(() => life.reset(H.target));

H.start();
