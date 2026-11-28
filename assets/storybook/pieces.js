// Waken Dev / papercraft concepts: shared pieces for the three concept worlds.
//
// PAPER SPEC (shared; each scene.js adds its own GROUND / LAYOUT / LIGHT lines)
// BRIEF    Waken Dev, a backend-engineering blog (rate limiters, a neobank backend, LLM context compaction, MQTT
//          devices, Go / Rust, Emacs / tmux) turned into a pop-up storybook site. References from the owner (concept
//          kind, not papercraft): Zelda Minish Cap (bright GBA pastels, a tiny hero among giant everyday things),
//          Mario & Luigi Brothership (islands on a bright sea, connecting things), Pokemon Emerald (an overworld of
//          routes, tall grass, signposts, red / blue roofed towns). Taken: the cheerful bright palette, the high
//          overworld camera, chunky toy shapes, a chibi hero, routes + signs + islands. Never their characters, logos,
//          tiles or compositions. The hero is the author's own avatar: a diver in a black wetsuit with red sleeves.
// SUBJECT  every post series is a PLACE: Bucket Tower (token-bucket rate limiters), Fern Bank (the neobank backend),
//          the Compaction Library (structured context compaction), the Relay Mast (MQTT), the Tool Shed (Emacs, tmux).
// STOCK    smooth cardstock, quiet fibre; kraft backs.
// PALETTE  (derived, brighter than a storybook default, still matte paper): meadow ground #cfd894 / #b7c67a, sand path
//          #f1e1b4, lead family = roofs and landmarks: tomato #d9573f, cobalt #3f7cc4, teal #2f9c94, sunflower #f0bf45;
//          paper greens #6aa352 / #4f8a43 / #8dbb5e with red + cream fruit accents; ink #3b2a1e; shadow leak per world.
// LIGHT    key from the upper left (~55 deg off the camera axis, ~50 up), frontal fill ~0.27; shadow tint per world.
// LENS     long lens (template fov), pitch 50-54 (the overworld look), sharp band ~40 %, near pieces blurred.
// MOTION   hinge rise far-to-near with overshoot (harness); idle sway on foliage only.
// TYPES    trees: slotted crosses; houses + bank + library: box folds; landmarks with a round body (tower tank,
//          mast): slotted crosses; tall grass, bushes, flowers, rocks: single / layered cards; signs: single cards.
// BANNED   look.md section 12 + no Nintendo character, logo, tile set or recognisable building copied.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, crossCard } from 'papercraft/lib/paperkit-3d.js';

export const C = {
  ink: '#3b2a1e', cream: '#f6ecd2', core: '#fbf3e0',
  meadow: '#d3d9a0', meadowB: '#bcc68a', sand: '#f1e1b4', sandB: '#e2cb92',
  tomato: '#d9573f', cobalt: '#3f7cc4', teal: '#2f9c94', sun: '#f0bf45', plum: '#9a5a9e', coral: '#ef8a6a',
  leafA: '#6aa352', leafB: '#4f8a43', leafC: '#8dbb5e', grassDark: '#3f7a46', grassMid: '#5d9a4f', grassTip: '#a9cf6c',
  trunk: '#8a5232', wall: '#f3e4c4', wallB: '#ecd7ae', wood: '#b7773f', stone: '#b9b0a6', stoneB: '#9d93a3',
  water: '#5cc2c9', waterDeep: '#3a9db5', foam: '#f4f1e2',
  suit: '#2a2a33', suitRed: '#d23c33', skin: '#f2d2b0', hair: '#2b211c', lens: '#8fd3e8', fin: '#2f8fd0',
};
const D = P2.draw2;
export const shade = P2.shade, mix = P2.mix, rgba = P2.rgba;

/** Kit bound to one harness + one seeded stream. Every function returns the popup handle(s). */
export function makeKit(H, seed = 1) {
  const rnd = P2.rng(seed), between = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];
  const pop = (pts, paint, o) => H.popup(pts, paint, o);

  // ---- foliage ----------------------------------------------------------------------------------------------------
  // a chunky round fruit tree (slotted cross): lobed crown on a short trunk; layered leaf clusters in 3 greens, fruit
  const crownPaint = ({ leaf, fruit = null, trunk = C.trunk }) => (P) => {
    const { box, g } = P, cx = (box.x0 + box.x1) / 2;
    P.gradient(shade(leaf, 0.12), shade(leaf, -0.12), 0.5);
    P.felt(0.35);
    // trunk printed in the stalk zone
    P.layer((gg) => { gg.fillRect(cx - box.w * 0.07, box.y0 - 1, box.w * 0.14, box.h * 0.36); }, trunk, { lip: 0.8 });
    // leaf clusters: two layers of fat rounded blobs (darker back row, lighter front row), then the highlight row
    const blob = (gg, x, y, r) => { gg.beginPath(); gg.arc(x, y, r, 0, Math.PI * 2); gg.fill(); };
    const crown = { x0: box.x0 + box.w * 0.08, x1: box.x1 - box.w * 0.08, y0: box.y0 + box.h * 0.34, y1: box.y1 - box.h * 0.06 };
    for (const [col, k, rr] of [[shade(leaf, -0.2), 14, 0.13], [shade(leaf, 0.08), 11, 0.12], [shade(leaf, 0.3), 7, 0.085]]) {
      P.layer((gg) => { for (let i = 0; i < k; i++) blob(gg, crown.x0 + P.r() * (crown.x1 - crown.x0), crown.y0 + (0.15 + P.r() * 0.8) * (crown.y1 - crown.y0), box.w * rr * (0.8 + P.r() * 0.4)); }, col, { lip: 0.9 });
    }
    if (fruit) P.layer((gg) => { for (let i = 0; i < 9; i++) blob(gg, crown.x0 + (0.1 + P.r() * 0.8) * (crown.x1 - crown.x0), crown.y0 + (0.2 + P.r() * 0.7) * (crown.y1 - crown.y0), box.w * 0.035); }, fruit, { lip: 1.2, depth: 0.8 });
    P.innerShade(shade(leaf, -0.6), { alpha: 0.35, blurPx: 10 });
  };
  function tree(x, z, { s = 1, leaf = pick([C.leafA, C.leafB, C.leafC]), fruit = pick([C.tomato, C.cream, C.sun, null]), sway = 0.5 } = {}) {
    const h = between(6.4, 7.6) * s, w = h * between(0.74, 0.84);
    const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: w / 2, ry: h * 0.38, lobes: 6 + Math.floor(rnd() * 3), depth: 0.1, stalk: { w: w * 0.16, base: 0 } }), rnd);
    return pop(pts, crownPaint({ leaf, fruit }), { x, z, cross: true, sway, solid: 0.6 * s });
  }
  // a round shrub: 2 layered mounds with flowers dotted on the front one
  function bush(x, z, { s = 1, leaf = pick([C.leafA, C.leafB]), flower = pick([C.tomato, C.cream, C.sun, C.coral]) } = {}) {
    const w = between(3.6, 4.6) * s;
    const back = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.6, lobes: 5, depth: 0.2 }), rnd);
    const front = P2.roughen(P2.shape.mound(rnd, { w: w * 0.76, h: w * 0.42, lobes: 4, depth: 0.18 }), rnd);
    const paint = (col, dots) => (P) => {
      const { box } = P; P.gradient(shade(col, 0.1), shade(col, -0.16), 0.4); P.felt(0.3);
      P.layer((gg) => { for (let i = 0; i < 9; i++) { gg.beginPath(); gg.arc(box.x0 + P.r() * box.w, box.y0 + (0.35 + P.r() * 0.6) * box.h, box.w * 0.11, 0, 7); gg.fill(); } }, shade(col, 0.2), { lip: 0.9 });
      if (dots) P.layer((gg) => { for (let i = 0; i < 7; i++) { const fx = box.x0 + (0.12 + P.r() * 0.76) * box.w, fy = box.y0 + (0.3 + P.r() * 0.55) * box.h, r = box.w * 0.045; for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2; gg.beginPath(); gg.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.8, 0, 7); gg.fill(); } } }, dots, { lip: 1, depth: 0.8 });
      P.innerShade(shade(col, -0.6), { alpha: 0.35, blurPx: 8 });
    };
    const node = layeredCard([{ pts: back, paint: paint(shade(leaf, -0.12), null) }, { pts: front, paint: paint(shade(leaf, 0.1), flower), z: 0.45 }], H.cardOpts(x, z, s));
    return pop(null, null, { node, height: w * 0.6, x, z, yaw: null, sway: 0.4, solid: 0.5 * s });
  }
  // tall grass (the overworld nod): a patch of zig-zag blade cards in 2-3 rows, dark base, light tips
  const grassPts = (w, h) => { const n = 6, p = [[w / 2, 0]]; for (let i = n; i >= 0; i--) { const x = -w / 2 + (i / n) * w; p.push([x, i % 2 ? h * 0.5 : h * (0.9 + rnd() * 0.14)]); } p.push([-w / 2, 0]); return p; };
  const grassPaint = (P) => {
    const { box } = P; P.gradient(C.grassMid, C.grassDark, 0); P.felt(0.3);
    P.layer((gg) => { const n = 3; for (let i = 0; i < n; i++) { const cx = box.x0 + (i + 0.5) / n * box.w; gg.beginPath(); gg.moveTo(cx - box.w * 0.13, box.y0 + box.h * 0.35); gg.lineTo(cx, box.y1 + 1); gg.lineTo(cx + box.w * 0.13, box.y0 + box.h * 0.35); gg.closePath(); gg.fill(); } }, C.grassTip, { lip: 0.8, shadow: 0.9 });
    P.marks('tick', { color: shade(C.grassDark, -0.3), alpha: 0.5, size: 0.4, density: 0.7, region: { ...box, y1: box.y0 + box.h * 0.55 } });
    P.innerShade('#1c3a1c', { alpha: 0.3, blurPx: 6 });
  };
  function tallGrass(x, z, { cols = 3, rows = 2, s = 1 } = {}) {
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const w = 2.2 * s, h = 2.1 * s * between(0.9, 1.1);
      out.push(pop(grassPts(w, h), grassPaint, { x: x + (c - (cols - 1) / 2) * w * 0.95 + (r % 2) * 0.7, z: z + r * 1.25, yaw: (rnd() - 0.5) * 0.3, sway: 0.7 }));
    }
    return out;
  }
  function flowers(x, z, { col = pick([C.tomato, C.sun, C.cream, C.plum]), s = 1 } = {}) {
    const w = between(2.4, 3) * s;
    const pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.42, lobes: 6, depth: 0.25 }), rnd);
    return pop(pts, (P) => {
      const { box } = P; P.gradient(C.leafC, C.leafB, 0); P.felt(0.3);
      P.layer((gg) => { for (let i = 0; i < 6; i++) { const fx = box.x0 + (0.1 + i / 6 * 0.85) * box.w, fy = box.y0 + (0.45 + P.r() * 0.35) * box.h, r = box.h * 0.17; for (let q = 0; q < 5; q++) { const a = q / 5 * Math.PI * 2; gg.beginPath(); gg.arc(fx + Math.cos(a) * r * 0.7, fy + Math.sin(a) * r * 0.7, r * 0.55, 0, 7); gg.fill(); } } }, col, { lip: 1 });
      P.layer((gg) => { for (let i = 0; i < 6; i++) { gg.beginPath(); gg.arc(box.x0 + (0.1 + i / 6 * 0.85) * box.w, box.y0 + 0.6 * box.h, box.h * 0.07, 0, 7); gg.fill(); } }, col === C.sun ? C.tomato : C.sun, { lip: 0.6, depth: 0.6 });
    }, { x, z, sway: 0.5 });
  }
  function rock(x, z, { s = 1, col = pick([C.stone, C.stoneB]) } = {}) {
    const w = between(2.4, 3.4) * s;
    const pts = P2.roughen(P2.shape.mound(rnd, { w, h: w * 0.55, lobes: 3, depth: 0.12 }), rnd);
    return pop(pts, (P) => {
      const { box } = P; P.gradient(shade(col, 0.16), shade(col, -0.18), 0.6); P.felt(0.4);
      P.layer((gg) => { gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.55, box.y1); gg.lineTo(box.x1, box.y0 + box.h * 0.4); gg.lineTo(box.x1, box.y0); gg.lineTo(box.x0 + box.w * 0.45, box.y0); gg.closePath(); gg.fill(); }, shade(col, -0.14), { lip: 0.7 });
      P.layer((gg) => { gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.32, box.y0 + box.h * 0.62, box.w * 0.16, box.h * 0.12, -0.3, 0, 7); gg.fill(); }, shade(col, 0.32), { lip: 0.6, shadow: 0.5 });
      P.innerShade(shade(col, -0.6), { alpha: 0.35, blurPx: 8 });
    }, { x, z, solid: 0.5 * s });
  }
  // a cream picket fence (towns in the reference games wear white fences): pickets with pointed tops and two rails
  function fence(x, z, { w = 6, yaw = 0, col = '#f4ead2' } = {}) {
    const n = Math.round(w / 0.8), pts = P2.fromDrawing((g) => {
      for (let i = 0; i < n; i++) { const px = -w / 2 + (i + 0.5) * (w / n); D.poly(g, [[px - 0.22, 0], [px + 0.22, 0], [px + 0.22, 1.5], [px, 1.85], [px - 0.22, 1.5]]); }
      D.rect(g, -w / 2, 0.45, w, 0.24); D.rect(g, -w / 2, 1.1, w, 0.24);
    }, { w: w + 0.2, h: 2, name: 'fence' });
    return pop(pts, (P) => { P.gradient(shade(col, 0.04), shade(col, -0.12), 0); P.marks('hatch', { color: shade(col, -0.3), alpha: 0.18, size: 0.08, angle: 0.02 }); P.innerShade('#5a4430', { alpha: 0.3, blurPx: 5 }); }, { x, z, yaw });
  }
  // a signpost with a printed icon (no text: icons read at any size)
  function sign(x, z, icon, { yaw = null, col = C.wood } = {}) {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(shade(col, -0.2)); D.rect(g, -0.13, 0, 0.26, 1.6, 0.04);
      g.fillStyle = ink(col); D.rect(g, -0.95, 1.25, 1.9, 1.15, 0.12);
      g.fillStyle = ink(shade(col, 0.28)); D.rect(g, -0.8, 1.38, 1.6, 0.89, 0.08);
      ICONS[icon]?.(g, ink, 0, 1.82, 0.36);
    }, { w: 2.1, h: 2.5, name: 'sign' });
    return pop(pts, paint, { x, z, yaw, solid: 0.3 });
  }
  function lampPost(x, z, { col = C.cobalt } = {}) {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(shade(col, -0.25)); D.rect(g, -0.32, 0, 0.64, 0.3, 0.06); D.rect(g, -0.1, 0.2, 0.2, 2.6);
      g.fillStyle = ink(col); D.poly(g, [[-0.42, 3.4], [0.42, 3.4], [0, 3.85]]); D.rect(g, -0.32, 2.7, 0.64, 0.75, 0.06);
      g.fillStyle = ink('#ffd77a'); D.rect(g, -0.2, 2.82, 0.4, 0.5, 0.04);
    }, { w: 1, h: 4, name: 'lamp' });
    return pop(pts, paint, { x, z, solid: 0.3 });
  }
  function crate(x, z, { s = 1, col = C.wood, mark = null } = {}) {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(col); D.rect(g, -0.8, 0, 1.6, 1.5, 0.06);
      g.fillStyle = ink(shade(col, -0.18), 'print'); for (const y of [0.45, 0.95]) D.rect(g, -0.8, y, 1.6, 0.06);
      g.fillStyle = ink(shade(col, 0.22)); D.rect(g, -0.62, 0.15, 0.2, 1.2, 0.03); D.rect(g, 0.42, 0.15, 0.2, 1.2, 0.03);
      if (mark) ICONS[mark](g, ink, 0, 0.75, 0.32);
    }, { w: 1.8, h: 1.6, name: 'crate' });
    return pop(pts, paint, { x, z, scale: s, solid: 0.45 });
  }

  // ---- buildings: box folds with this world's prints ---------------------------------------------------------------
  const wallPaint = ({ wall = C.wall, trim = C.wood, door = null, windows = 2, shutters = C.teal, emblem = null, columns = false }) => (P) => {
    const { box, g } = P, W = box.w, Hh = box.h;
    P.gradient(shade(wall, 0.06), shade(wall, -0.08), 0); P.felt(0.3);
    P.marks('brick', { color: shade(wall, -0.25), alpha: 0.18, size: 0.07 });
    P.parts((gg, ink) => {
      gg.fillStyle = ink(shade(trim, -0.1)); gg.fillRect(box.x0 - 0.1, box.y0, W + 0.2, Hh * 0.08);          // plinth
      if (columns) { gg.fillStyle = ink('#f7efdc'); for (let i = 0; i < 4; i++) gg.fillRect(box.x0 + W * (0.12 + i * 0.23), box.y0 + Hh * 0.08, W * 0.08, Hh * 0.72); gg.fillStyle = ink(shade(wall, 0.12)); gg.fillRect(box.x0, box.y0 + Hh * 0.8, W, Hh * 0.1); }
      const wy = box.y0 + Hh * 0.5;
      for (let i = 0; i < windows; i++) {
        const wx = box.x0 + W * (windows === 1 ? 0.5 : 0.2 + i * (0.6 / Math.max(1, windows - 1))) - (door && windows > 1 && Math.abs(i - (windows - 1) / 2) < 0.6 ? 0 : 0);
        if (door && Math.abs(wx - (box.x0 + W / 2)) < W * 0.15) continue;
        gg.fillStyle = ink(shutters); gg.fillRect(wx - W * 0.12, wy - Hh * 0.02, W * 0.24, Hh * 0.3);
        gg.fillStyle = ink(trim); gg.fillRect(wx - W * 0.08, wy, W * 0.16, Hh * 0.26);
        gg.fillStyle = ink('#9fd4e6'); gg.fillRect(wx - W * 0.065, wy + Hh * 0.02, W * 0.13, Hh * 0.22);
        P.glow((gc) => gc.fillRect(wx - W * 0.065, wy + Hh * 0.02, W * 0.13, Hh * 0.22));   // the pane lights up at night (H.glowing)
        gg.fillStyle = ink(trim, 'print'); gg.fillRect(wx - W * 0.006, wy + Hh * 0.02, W * 0.012, Hh * 0.22); gg.fillRect(wx - W * 0.065, wy + Hh * 0.12, W * 0.13, Hh * 0.012);
        gg.fillStyle = ink(C.tomato); gg.fillRect(wx - W * 0.09, wy - Hh * 0.06, W * 0.18, Hh * 0.05);   // a flower box
      }
      if (door) {
        gg.fillStyle = ink(shade(trim, -0.15)); gg.beginPath(); gg.roundRect(box.x0 + W / 2 - W * 0.12, box.y0 + Hh * 0.06, W * 0.24, Hh * 0.52, [W * 0.12, W * 0.12, 0, 0]); gg.fill();
        gg.fillStyle = ink(door); gg.beginPath(); gg.roundRect(box.x0 + W / 2 - W * 0.095, box.y0 + Hh * 0.08, W * 0.19, Hh * 0.46, [W * 0.095, W * 0.095, 0, 0]); gg.fill();
        gg.fillStyle = ink(C.sun, 'print'); gg.beginPath(); gg.arc(box.x0 + W / 2 + W * 0.05, box.y0 + Hh * 0.28, W * 0.015, 0, 7); gg.fill();
      }
      if (emblem) ICONS[emblem](gg, ink, box.x0 + W / 2, box.y0 + Hh * (door ? 0.8 : 0.62), Math.min(W, Hh) * 0.13);
    });
    P.innerShade('#4a2c18', { alpha: 0.3, blurPx: 10 });
  };
  const roofPaint = (col) => (P) => {
    const { box } = P; P.fill(shade(col, -0.18));
    const rows = 5, rh = box.h / rows;
    for (let r = 0; r < rows; r++) P.layer((gg) => {        // shingle rows, top row first (lowest layer), scalloped lower edges
      const y = box.y0 + r * rh, n = Math.ceil(box.w / (rh * 1.1)) + 1;
      gg.beginPath(); gg.moveTo(box.x0 - 1, box.y1 + 1); gg.lineTo(box.x0 - 1, y + rh * 0.4);
      for (let i = 0; i <= n; i++) { const x = box.x0 + (i + (r % 2) * 0.5) * rh * 1.1; gg.arc(x, y + rh * 0.4, rh * 0.55, Math.PI, 0, false); }
      gg.lineTo(box.x1 + 1, box.y1 + 1); gg.closePath(); gg.fill();
    }, shade(col, (rows - r) * 0.035 - 0.05), { lip: 0.8, shadow: 0.9 });
    P.innerShade(shade(col, -0.6), { alpha: 0.25, blurPx: 8 });
  };
  function house(x, z, { w = 5, d = 4, wallH = 3.4, roofH = 2.4, roof = C.tomato, wall = C.wall, shutters = C.teal, door = C.cobalt, emblem = null, columns = false, windows = 2, yaw = 0, chimney = true , solid = null } = {}) {
    const node = boxFold({ w, d, wallH, roofH, paper: H.paper, seed: Math.floor(rnd() * 1000), print: H.cardOpts(x, z), paints: {
      front: wallPaint({ wall, door, windows, shutters, emblem, columns }), gable: wallPaint({ wall: shade(wall, -0.04), windows: 1, shutters }), roof: roofPaint(roof) } });
    if (chimney) {
      const cw = w * 0.14, chH = roofH * 0.7;
      const ch = makeCard(P2.shape.rect(cw, chH), { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', seed: 7, folds: ['bottom'], pxPerUnit: 48, paint: (P) => { P.gradient('#c8705a', '#9a4c3c', 0.4); P.marks('brick', { color: '#5a2a1c', alpha: 0.45, size: 0.14 }); P.draw((gg) => { gg.fillStyle = '#5a3426'; gg.fillRect(P.box.x0 - 1, P.box.y1 - P.box.h * 0.14, P.box.w + 2, P.box.h * 0.2); }); } });
      ch.position.set(w * 0.26, -roofH * 0.2, 0); node.userData.ridge.add(ch);
      node.userData.chimneyTop = { object: ch, offset: [0, chH * 1.02, 0] };
    }
    const h = pop(null, null, { node, height: wallH + roofH, x, z, yaw, solid: solid ?? Math.max(w, d) * 0.55 });
    h.node = node; return h;
  }

  // ---- landmarks (one per post series) -------------------------------------------------------------------------
  // Bucket Tower: a water-tower tank of staves and hoops on stilts, a coin-token sign; tokens drip from the spout
  function bucketTower(x, z, { s = 1 } = {}) {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink('#7a4e2e'); for (const lx of [-1.5, -0.55, 0.55, 1.5]) D.poly(g, [[lx - 0.16, 0], [lx + 0.16, 0], [lx * 0.82 + 0.13, 4.2], [lx * 0.82 - 0.13, 4.2]]);
      g.fillStyle = ink(shade('#7a4e2e', 0.15)); D.rect(g, -1.7, 1.9, 3.4, 0.22, 0.05); D.rect(g, -1.55, 3.3, 3.1, 0.22, 0.05);
      g.fillStyle = ink(C.cobalt); D.rect(g, -2.1, 4.0, 4.2, 3.6, 0.5);
      g.fillStyle = ink(shade(C.cobalt, 0.2), 'print'); for (let i = 0; i < 7; i++) D.rect(g, -1.95 + i * 0.6, 4.15, 0.07, 3.3);
      g.fillStyle = ink('#3a4a5a'); for (const y of [4.45, 5.75, 7.0]) D.rect(g, -2.15, y, 4.3, 0.2, 0.05);
      g.fillStyle = ink(C.tomato); D.poly(g, [[-2.45, 7.5], [2.45, 7.5], [0.25, 9.0], [-0.25, 9.0]]);
      g.fillStyle = ink(C.sun); D.ell(g, 0, 9.05, 0.26, 0.26);
      g.fillStyle = ink(C.sun); D.ell(g, 0, 5.9, 0.95, 0.95);
      g.fillStyle = ink(shade(C.sun, -0.25), 'print'); D.ell(g, 0, 5.9, 0.7, 0.7);
      g.fillStyle = ink('#fff2c8', 'print'); D.rect(g, -0.12, 5.45, 0.24, 0.9, 0.05); D.rect(g, -0.4, 5.78, 0.8, 0.24, 0.05);
      g.fillStyle = ink('#6b7d8c'); D.rect(g, 1.9, 4.6, 0.9, 0.28, 0.08); D.rect(g, 2.55, 3.9, 0.28, 0.9, 0.08);
    }, { w: 6.2, h: 9.6, name: 'bucket tower' });
    const h = pop(pts, paint, { x, z, cross: true, scale: s, solid: 1.6 });
    return h;
  }
  // Relay Mast: a red/cream lattice mast with dish and blinking tip, guy-line card skirts (slotted cross)
  function relayMast(x, z, { s = 1 } = {}) {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(shade(C.stoneB, -0.1)); D.rect(g, -1.4, 0, 2.8, 0.6, 0.1);
      for (let i = 0; i < 6; i++) { g.fillStyle = ink(i % 2 ? C.cream : C.tomato); const y = 0.5 + i * 1.5, w0 = 1.1 - i * 0.14, w1 = 1.1 - (i + 1) * 0.14; D.poly(g, [[-w0, y], [w0, y], [w1, y + 1.55], [-w1, y + 1.55]]); }
      g.fillStyle = ink(shade(C.tomato, -0.3), 'print'); for (let i = 0; i < 6; i++) { const y = 0.6 + i * 1.5; D.poly(g, [[-0.9 + i * 0.12, y], [-0.75 + i * 0.12, y], [0.8 - i * 0.12, y + 1.35], [0.65 - i * 0.12, y + 1.35]]); }
      g.fillStyle = ink(C.stone); D.ell(g, 0.95, 6.3, 0.75, 0.9, -0.3);
      g.fillStyle = ink(shade(C.stone, 0.25), 'print'); D.ell(g, 0.88, 6.35, 0.5, 0.65, -0.3);
      g.fillStyle = ink('#555'); D.rect(g, -0.06, 9.4, 0.12, 1.2);
      g.fillStyle = ink(C.sun); D.ell(g, 0, 10.7, 0.28, 0.28);
    }, { w: 3.8, h: 11.2, name: 'relay mast' });
    return pop(pts, paint, { x, z, cross: true, scale: s, solid: 1.2 });
  }
  // Fern Bank: a little column-fronted bank (box fold) with a fern emblem on its pediment
  function fernBank(x, z, o = {}) { return house(x, z, { w: 6.2, d: 4.6, wallH: 3.9, roofH: 2.0, roof: C.teal, wall: '#f4ead6', door: shade(C.teal, -0.2), emblem: 'fern', columns: true, windows: 0, chimney: false, ...o }); }
  // Compaction Library: tall box fold, book-spine stained windows, and a stack of fat books beside it
  function library(x, z, o = {}) { return house(x, z, { w: 5.6, d: 4.4, wallH: 4.6, roofH: 2.6, roof: C.plum, wall: '#efd9b4', door: C.tomato, emblem: 'book', windows: 2, shutters: C.sun, chimney: false, ...o }); }
  function bookStack(x, z, { s = 1 } = {}) {
    const cols = [C.tomato, C.cobalt, C.sun, C.teal, C.plum];
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      let y = 0; for (let i = 0; i < 5; i++) { const th = 0.5 + (i % 2) * 0.12, w = 2.6 - i * 0.18 + (i % 2) * 0.25, off = (i % 3 - 1) * 0.18; g.fillStyle = ink(cols[i]); D.rect(g, -w / 2 + off, y, w, th, 0.06); g.fillStyle = ink('#f3e6c8', 'print'); D.rect(g, -w / 2 + off + 0.15, y + th * 0.38, w - 0.3, th * 0.16); y += th; }
    }, { w: 3.2, h: 3, name: 'books' });
    return pop(pts, paint, { x, z, scale: s, solid: 0.6 });
  }
  // Tool Shed: a small box fold with a giant wrench card leaning beside it
  function shed(x, z, o = {}) { return house(x, z, { w: 3.8, d: 3.2, wallH: 2.6, roofH: 1.7, roof: C.sun, wall: '#e9d2a8', door: C.tomato, emblem: 'gear', windows: 1, shutters: C.cobalt, chimney: false, ...o }); }
  function wrench(x, z, { s = 1 } = {}) {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink('#8f9aa6'); D.rect(g, -0.28, 0, 0.56, 3.4, 0.2); D.ell(g, 0, 3.8, 0.85, 0.85);
      g.fillStyle = ink(C.tomato); D.rect(g, -0.32, 0.2, 0.64, 1.6, 0.25);
      g.fillStyle = ink(shade('#8f9aa6', 0.3), 'print'); D.rect(g, -0.06, 2.0, 0.12, 1.3);
    }, { w: 1.9, h: 4.8, name: 'wrench' });
    return pop(pts, paint, { x, z, scale: s });
  }

  // a plaza fountain's centrepiece (slotted cross): a fat stone bowl on a pedestal, a smaller bowl, a water crown;
  // its pool is printed into the page by the scene
  function fountain(x, z, { s = 1 } = {}) {
    const stone = '#d8d1c4';
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(shade(stone, -0.1)); D.rect(g, -0.55, 0, 1.1, 1.9, 0.12);
      g.fillStyle = ink(stone); D.poly(g, [[-2.1, 1.9], [2.1, 1.9], [1.5, 1.1], [-1.5, 1.1]]);
      g.fillStyle = ink('#8fd6e0'); D.ell(g, 0, 2.6, 1.5, 0.9); D.ell(g, 0, 3.4, 0.9, 0.9); D.ell(g, 0, 4.2, 0.5, 0.6);
      g.fillStyle = ink('#d8f2f2'); D.ell(g, -0.3, 3.5, 0.35, 0.45); D.ell(g, -0.15, 4.35, 0.2, 0.25);
      g.fillStyle = ink(shade(stone, 0.12)); D.rect(g, -2.2, 1.75, 4.4, 0.35, 0.15);
      g.fillStyle = ink(C.cobalt, 'print'); D.rect(g, -1.4, 1.3, 2.8, 0.14, 0.05);
    }, { w: 4.8, h: 5, name: 'fountain' });
    return pop(pts, paint, { x, z, scale: s, solid: 1.8 });
  }

  // ---- the hero: the author as a chibi paper diver (a 3D model of front + profile T cards) ------------------------
  function diver(x, z, { scale = 1.25 } = {}) {
    const THREE = H.THREE, gRoot = new THREE.Group(), body = new THREE.Group(); gRoot.add(body);
    const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;
    const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
      const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 72, seed, back, folds: [], geomPts: cut });
      m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
    };
    const ext = ([pts]) => pts.reduce((e, [px, py]) => ({ x0: Math.min(e.x0, px), x1: Math.max(e.x1, px), y0: Math.min(e.y0, py), y1: Math.max(e.y1, py) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
    const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
    const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
      const out = [], ok = (p) => s * (p[k] - v) >= 0;
      poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
      return out;
    }, pts);
    const plain = (c) => (P) => { P.gradient(shade(c, 0.08), shade(c, -0.1), 0.5); P.felt(0.3); P.innerShade(shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
    const Z = { goggles: 0.16, face: 0.08, suit: 0, legs: -0.16 };
    // torso: a short chubby wetsuit with red side panels and a cream zip line
    const torsoFront = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(C.suit); D.rect(gg, -0.4, 0, 0.8, 0.95, 0.26);
      gg.fillStyle = ink(C.suitRed); D.rect(gg, -0.4, 0.12, 0.16, 0.7, 0.07); D.rect(gg, 0.24, 0.12, 0.16, 0.7, 0.07);
      gg.fillStyle = ink('#e9e3d4', 'print'); D.rect(gg, -0.015, 0.25, 0.03, 0.62);
      gg.fillStyle = ink(C.sun, 'print'); D.ell(gg, 0, 0.86, 0.04, 0.04);
    }, { w: 0.9, h: 1.0, name: 'suit' });
    const torsoY = 0.62, tx = ext(torsoFront), torsoTop = torsoY + tx.y1;
    card(torsoFront, 401, { y: torsoY, z: Z.suit, back: plain(C.suit), name: 'suit' });
    const torsoSidePiece = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(shade(C.suit, 0.06)); D.rect(gg, -0.26, 0, 0.52, 0.92, 0.2); gg.fillStyle = ink(C.suitRed); D.rect(gg, -0.08, 0.1, 0.16, 0.74, 0.06); }, { w: 0.6, h: 1.0, name: 'suit side' });
    const TORSO = 0.36, torsoSideZ = behind(torsoSidePiece, Z.suit), torsoBack = Z.suit - T / 2 - GAP - TORSO;
    card(torsoSidePiece, 402, { y: torsoY + 0.02, z: torsoSideZ, ry: PROFILE, name: 'suit side', cut: band(torsoSidePiece[0], torsoBack - torsoSideZ, 9, 0) });
    // legs: short black legs with blue fins (front + profile per leg)
    const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.suit); D.rect(gg, -0.12, 0.16, 0.24, 0.56, 0.06); gg.fillStyle = ink(C.fin); D.rect(gg, -0.17, 0, 0.34, 0.22, 0.07); }, { w: 0.4, h: 0.8, name: `leg ${i}` });
    const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(shade(C.suit, 0.06)); D.rect(gg, -0.12, 0.16, 0.24, 0.56, 0.06); gg.fillStyle = ink(C.fin); D.poly(gg, [[-0.14, 0], [0.5, 0], [0.5, 0.08], [0.1, 0.24], [-0.14, 0.24]]); }, { w: 1.1, h: 0.8, name: `leg ${i} side` });
    const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
    const legs = [-hipX, hipX].map((lx, i) => {
      const hip = new THREE.Group(); hip.position.set(lx, 0.74, Z.legs); body.add(hip);
      const side = legSide(i);
      card(legFront(i), 410 + i, { y: -0.74, parent: hip, name: `leg ${i}` });
      card(side, 420 + i, { y: -0.74, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
      return hip;
    });
    // the big chibi head: face (eyes, cheeks, smile, black hair fringe); goggles pushed up in front of it
    const face = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(C.hair); D.ell(gg, 0, 0.6, 0.62, 0.6);
      gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.5, 0.55, 0.5);
      gg.fillStyle = ink(C.hair); D.poly(gg, [[-0.56, 0.72], [-0.3, 0.95], [0.1, 0.88], [0.4, 1.0], [0.58, 0.7], [0.4, 0.82], [0.05, 0.74], [-0.3, 0.8]]);
      gg.fillStyle = ink('#22160e', 'print'); D.ell(gg, -0.19, 0.48, 0.065, 0.095); D.ell(gg, 0.19, 0.48, 0.065, 0.095);
      gg.fillStyle = ink('#fff8e8', 'print'); D.ell(gg, -0.17, 0.52, 0.022, 0.03); D.ell(gg, 0.21, 0.52, 0.022, 0.03);
      gg.fillStyle = ink('#ec8f7a', 'print'); D.ell(gg, -0.33, 0.33, 0.08, 0.05); D.ell(gg, 0.33, 0.33, 0.08, 0.05);
      gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.08, 0.24, 0.16, 0.035, 0.017);
    }, { w: 1.3, h: 1.25, name: 'face' });
    const headY = torsoTop - 0.08;
    card(face, 404, { y: headY, z: Z.face, back: plain(C.hair), name: 'face' });
    const goggles = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink('#3b3f48'); D.rect(gg, -0.6, 0.06, 1.2, 0.13, 0.06);
      gg.fillStyle = ink('#59606c'); D.rect(gg, -0.42, 0, 0.84, 0.3, 0.12);
      gg.fillStyle = ink(C.lens); D.rect(gg, -0.36, 0.05, 0.33, 0.2, 0.08); D.rect(gg, 0.03, 0.05, 0.33, 0.2, 0.08);
      gg.fillStyle = ink('#eaf8fb', 'print'); D.rect(gg, -0.3, 0.17, 0.12, 0.04, 0.02); D.rect(gg, 0.09, 0.17, 0.12, 0.04, 0.02);
    }, { w: 1.3, h: 0.34, name: 'goggles' });
    card(goggles, 406, { y: headY + 0.86, z: Z.goggles, name: 'goggles' });
    const headSide = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(C.hair); D.ell(gg, -0.06, 0.6, 0.56, 0.58);
      gg.fillStyle = ink(shade(C.skin, -0.04)); D.ell(gg, 0.1, 0.48, 0.42, 0.44);
      gg.fillStyle = ink('#22160e', 'print'); D.ell(gg, 0.36, 0.48, 0.04, 0.08);
      gg.fillStyle = ink(C.sun); D.rect(gg, -0.48, 0.2, 0.1, 0.9, 0.05);        // the snorkel on the side of the head
      gg.fillStyle = ink(C.tomato); D.rect(gg, -0.5, 1.02, 0.14, 0.14, 0.04);
    }, { w: 1.3, h: 1.25, name: 'head side' });
    const headSideZ = behind(headSide, Z.face);
    card(headSide, 405, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side', cut: band(headSide[0], torsoTop + GAP - headY, 9) });
    // arms: black with a red stripe, skin hands; beside the body on shoulder pivots
    const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.11, 0.12, 0.22, 0.56, 0.1); gg.fillStyle = ink(C.suitRed); D.rect(gg, -0.11, 0.3, 0.22, 0.1, 0.03); gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.09, 0.1, 0.09); }, { w: 0.3, h: 0.75, name });
    const shoulderX = tx.x1 + ext(armArt(C.suit, 'arm')).x1 + SIDE;
    const arms = [-shoulderX, shoulderX].map((sx, i) => {
      const sh = new THREE.Group(); sh.position.set(sx, torsoTop - 0.12, Z.suit); body.add(sh);
      const side = armArt(shade(C.suit, 0.06), `arm ${i} side`);
      card(armArt(C.suit, `arm ${i}`), 430 + i, { y: -0.68, parent: sh, name: `arm ${i}` });
      card(side, 440 + i, { y: -0.68, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
      sh.rotation.z = (i ? 1 : -1) * 0.12;
      return sh;
    });
    const legLen = 0.9, stepLen = 1.0, R = stepLen / (2 * legLen);
    const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
    // a cartoon paper-doll gait: the legs and arms swing on their creases, the body bobs twice a stride and rocks from
    // side to side (a rotation about the feet, never a stretch); wave(ms) raises one arm and waves it for a while
    let waveUntil = 0;
    gRoot.userData.wave = (ms = 1800) => { waveUntil = performance.now() + ms; };
    gRoot.userData.top = 2.75;   // the top of his head, in model units (times the popup scale)
    gRoot.userData.stride = (walked, gait) => {
      const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
      legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.9; arms[1].rotation.x = l1 * 0.9;
      body.position.y = Math.abs(Math.sin(ph)) * 0.075 * gait;
      body.rotation.z = Math.sin(ph) * 0.07 * gait;
      const w = waveUntil - performance.now();
      if (w > 0) { const k = Math.min(1, w / 250, (1800 - w) / 200 + 0.2); arms[1].rotation.x = 0; arms[1].rotation.z = 0.12 + (2.35 + 0.3 * Math.sin(performance.now() / 95)) * Math.max(0, k); }
      else arms[1].rotation.z = 0.12;
    };
    const h = H.popup(null, null, { node: gRoot, height: 2.9, x, z, sway: 0.15, scale });
    H.setHero(h, { stride: gRoot.userData.stride });
    return h;
  }

  return { rnd, between, pick, fountain, tree, bush, tallGrass, flowers, rock, fence, sign, lampPost, crate, house, bucketTower, relayMast, fernBank, library, bookStack, shed, wrench, diver, crownPaint, grassPaint, roofPaint, wallPaint };
}

// ---- printed icons (sign boards, emblems, crates): drawn with the parts' ink(), centred at (x, y), size r ---------
export const ICONS = {
  bucket: (g, ink, x, y, r) => { g.fillStyle = ink(C.cobalt); D.poly(g, [[x - r, y + r * 0.7], [x + r, y + r * 0.7], [x + r * 0.7, y - r * 0.8], [x - r * 0.7, y - r * 0.8]]); g.fillStyle = ink(C.sun, 'print'); D.ell(g, x, y + r * 0.95, r * 0.32, r * 0.32); D.ell(g, x + r * 0.5, y + r * 1.15, r * 0.24, r * 0.24); },
  coin: (g, ink, x, y, r) => { g.fillStyle = ink(C.sun); D.ell(g, x, y, r, r); g.fillStyle = ink(shade(C.sun, -0.3), 'print'); D.rect(g, x - r * 0.12, y - r * 0.55, r * 0.24, r * 1.1); },
  fern: (g, ink, x, y, r) => { g.fillStyle = ink('#3f8a4a'); D.rect(g, x - r * 0.06, y - r, r * 0.12, r * 1.9); for (let i = 0; i < 4; i++) { const yy = y - r * 0.7 + i * r * 0.42, l = r * (0.9 - i * 0.17); D.ell(g, x - l * 0.55, yy + r * 0.08, l * 0.55, r * 0.13, 0.5); D.ell(g, x + l * 0.55, yy + r * 0.08, l * 0.55, r * 0.13, -0.5); } },
  book: (g, ink, x, y, r) => { g.fillStyle = ink(C.tomato); D.poly(g, [[x - r * 1.1, y - r * 0.6], [x, y - r * 0.8], [x + r * 1.1, y - r * 0.6], [x + r * 1.1, y + r * 0.7], [x, y + r * 0.5], [x - r * 1.1, y + r * 0.7]]); g.fillStyle = ink('#fbf3e0'); D.poly(g, [[x - r * 0.95, y - r * 0.45], [x - r * 0.05, y - r * 0.62], [x - r * 0.05, y + r * 0.42], [x - r * 0.95, y + r * 0.58]]); D.poly(g, [[x + r * 0.95, y - r * 0.45], [x + r * 0.05, y - r * 0.62], [x + r * 0.05, y + r * 0.42], [x + r * 0.95, y + r * 0.58]]); },
  antenna: (g, ink, x, y, r) => { g.fillStyle = ink(C.tomato); D.poly(g, [[x - r * 0.5, y - r], [x + r * 0.5, y - r], [x + r * 0.08, y + r * 0.6], [x - r * 0.08, y + r * 0.6]]); g.fillStyle = ink(C.sun); D.ell(g, x, y + r * 0.75, r * 0.22, r * 0.22); g.strokeStyle = C.cobalt; g.lineWidth = r * 0.14; g.beginPath(); g.arc(x, y + r * 0.75, r * 0.55, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(x, y + r * 0.75, r * 0.55, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); },
  gear: (g, ink, x, y, r) => { g.fillStyle = ink('#8f9aa6'); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * 0.75 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.fillStyle = ink(C.cream); D.ell(g, x, y, r * 0.32, r * 0.32); },
  home: (g, ink, x, y, r) => { g.fillStyle = ink(C.tomato); D.poly(g, [[x - r, y], [x, y + r * 0.9], [x + r, y]]); g.fillStyle = ink(C.cream); D.rect(g, x - r * 0.7, y - r * 0.85, r * 1.4, r * 0.9); g.fillStyle = ink(C.cobalt, 'print'); D.rect(g, x - r * 0.2, y - r * 0.85, r * 0.4, r * 0.55); },
};
