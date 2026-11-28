// Waken Dev storybook: the easter eggs on the home page's pop-up book.
// Click the meadow and the diver walks there; click him and he waves; butterflies take off when he comes near and one
// lands on his goggles; click a house and he walks in (the door swings on its hinge, the house shuffles, he comes out
// with the chapter's ticket); click the pond and a paper fish jumps; poke the rubber duck; press W A S D and the giant
// keycaps press down while he walks; the sticky notes on the desk flip up to show the chapter they are about.
// Second batch: click the sun and it spins on its stalk into dusk, then flips to its moon side for night (the windows
// light up, the butterflies go to sleep, fireflies come out), and back to day; shake a tree and a few leaves fall;
// the coffee mug steams; the cactus flowers.
// And a white bunny, free on the meadow: it hops where it likes, kicks up a happy twist now and then (and when you
// click it: paper hearts), bounds along beside the hero for a while when he comes near, and sleeps by a bush at night.
// Pull a carrot from the patch and the bunny comes running to eat it (it nibbles at the carrot tops on its own, too).
// And guest notes: the cork board behind the book shows the latest notes visitors left (a click opens the board); the
// mailbox by the pond takes a new one (he walks over, hands it in, the flag goes up until it is pinned up).
// Paper rules throughout: things turn on creases, flip and rise from below the page; nothing scales or fades in.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { cuts } from 'papercraft/lib/paper-life.js';

const INK = '#3b2a1e', RED = '#c84a35', CREAM = '#fbf3e0';
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
// a damped spring (sub-stepped): ~10 % overshoot, still in ~0.6 s; s = { x, v }
const spring = (s, to, dt, k = 170, c = 16) => { const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (k * (to - s.x) - c * s.v) * h; s.x += s.v * h; } return s.x; };

const HI = ["Hi, I'm Waken!", 'close(ch) only once.', 'It works on my desk.', 'Idempotency keys, always.', 'p99 < 20 ms. Promise.', 'Every ledger balances.'];
const QUACK = ['squeak!', 'squeak?', 'SQUEAK', 'squeak…', 'Have you tried explaining it to me?'];

export function setupFun(H, o) {
  const THREE = H.THREE, scene = H.scene, cam = H.camera, PC = () => window.__papercraft;
  const { heroHandle, walkRect, pond, houses, duck, keycaps, notes, flowers, sun, trees = [], mug, cactus, life, carrots } = o;   // and board, mailbox (guest notes)
  const hero = heroHandle.group, heroNode = heroHandle.pivot.children[0];
  const TOP = (heroNode.userData.top || 2.75) * heroNode.scale.x;
  const targets = [];
  const tag = (obj, fun) => { obj.userData.fun = fun; targets.push(obj); };
  const untag = (obj) => { const i = targets.indexOf(obj); if (i >= 0) targets.splice(i, 1); };
  let time = 0;
  const timers = [];
  const after = (sec, fn) => timers.push([time + sec, fn]);
  const yawTo = (p) => Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
  const canvasTex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = H.renderer.capabilities.getMaxAnisotropy(); return t; };

  // ---- walking where you click ------------------------------------------------------------------------------------
  const inWalk = (x, z) => x > walkRect.x0 && x < walkRect.x1 && z > walkRect.z0 && z < walkRect.z1;
  const inPond = (x, z, k = 1) => ((x - pond.x) / (pond.rx * k)) ** 2 + ((z - pond.z) / (pond.rz * k)) ** 2 < 1;
  H.walk.block((x, z) => inPond(x, z, 1.08));
  let goal = null, arrive = null, lastD = 1e9, stuckT = 0, busy = false;
  // the click mark: a hand-inked dashed ring with a small cross, printed flat on the page (paper-ui: the one fade allowed)
  const mark = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.strokeStyle = INK; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const a0 = i / 9 * Math.PI * 2 + 0.1, a1 = a0 + Math.PI * 2 / 9 * 0.6; g.lineWidth = 10 + (i % 3) * 3; g.beginPath(); g.arc(128, 128, 96 + (i % 2) * 5, a0, a1); g.stroke(); }
    g.lineWidth = 11; g.beginPath(); g.moveTo(108, 108); g.lineTo(148, 148); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(148, 108); g.lineTo(108, 148); g.stroke();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.025; m.renderOrder = 2; scene.add(m);
    return { m, on: false };
  })();
  function walkTo(x, z, then = null) {
    if (busy) return;
    goal = { x, z }; arrive = then; lastD = 1e9; stuckT = 0;
    mark.m.position.set(x, 0.025, z); mark.m.rotation.z = Math.random() * 6.28; mark.on = true;
  }
  const stop = () => { goal = null; arrive = null; mark.on = false; PC()?.steer(null); };

  // ---- paper speech bubbles: a card on a hinge above someone, rising from flat and folding back down ----------------
  const bubbles = [];
  function bubble(text, anchor, { link = null, ms = 2600 } = {}) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), F = 46, pad = 28, maxW = 520;
    g.font = `600 ${F}px "Fredoka", sans-serif`;
    const words = text.split(' '), lines = [''];
    for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (g.measureText(t).width > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; }
    const tw = Math.max(...lines.map((l) => g.measureText(l).width)), W = Math.ceil(tw + pad * 2), Hb = Math.ceil(lines.length * F * 1.18 + pad * 1.5), tail = 30;
    c.width = W + 12; c.height = Hb + tail + 12;
    g.translate(6, 6); g.lineJoin = 'round';
    g.fillStyle = 'rgba(60,32,14,0.25)'; g.beginPath(); g.roundRect(5, 7, W, Hb, 22); g.fill();
    const shape = () => { g.beginPath(); g.roundRect(0, 0, W, Hb, 22); g.moveTo(W * 0.3, Hb - 2); g.lineTo(W * 0.24, Hb + tail); g.lineTo(W * 0.44, Hb - 2); };
    g.fillStyle = CREAM; shape(); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; shape(); g.stroke();
    g.fillStyle = CREAM; g.fillRect(W * 0.3 + 3, Hb - 6, W * 0.14 - 6, 8);
    g.font = `600 ${F}px "Fredoka", sans-serif`; g.fillStyle = link ? RED : INK; g.textBaseline = 'top';
    lines.forEach((l, i) => g.fillText(l, pad, pad * 0.75 + i * F * 1.18));
    if (link) { g.fillRect(pad, pad * 0.75 + lines.length * F * 1.18 - 6, tw, 4); }
    const S = 1 / 78, geo = new THREE.PlaneGeometry(c.width * S, c.height * S); geo.translate(-c.width * S * 0.27, c.height * S / 2, 0);
    const mat = paperMaterial({ map: canvasTex(c) }); mat.transparent = true; mat.alphaTest = 0.4;
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
    const pivot = new THREE.Group(); pivot.add(mesh); scene.add(pivot);
    const b = { pivot, mesh, anchor, fold: { x: -Math.PI / 2, v: 0 }, until: time + ms / 1000, link };
    if (link) tag(mesh, { kind: 'bubble', link });
    bubbles.push(b);
    return b;
  }
  const heroAnchor = () => new THREE.Vector3(hero.position.x + 0.5, hero.position.y + TOP + 0.35, hero.position.z);
  let hiN = 0;
  function heroHi() {
    if (busy || !hero.visible) return;
    stop(); H.face(yawTo(hero.position)); heroNode.userData.wave?.(1900);
    for (const b of bubbles) if (b.anchor === heroAnchor) b.until = time;   // one bubble at a time
    bubble(HI[hiN++ % HI.length], heroAnchor, { ms: 2400 });
  }

  // ---- butterflies that notice him: take off, circle him, one lands on his goggles, then back to the flowers -------
  const wingGeo = (mirror) => { const g = new THREE.ShapeGeometry(new THREE.Shape(cuts.wing().map(([x, y]) => new THREE.Vector2(mirror ? -x : x, y)))); g.rotateX(-Math.PI / 2); return g; };
  const flies = flowers.slice(0, 2).map(([hx, hz], i) => {
    const g = new THREE.Group(), mat = paperMaterial({ color: ['#f0bf45', '#ef8a6a'][i], side: THREE.DoubleSide });
    const a = new THREE.Mesh(wingGeo(false), mat), b = new THREE.Mesh(wingGeo(true), mat);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.6), paperMaterial({ color: INK }));
    a.castShadow = b.castShadow = true; g.add(a, b, body); g.scale.setScalar(0.6); scene.add(g);
    return { g, a, b, home: [hx, hz], ph: i * 2.3, mode: 'rest', t0: 0, from: new THREE.Vector3(), cool: 0, prev: new THREE.Vector3(), lander: false };
  });
  const restAt = (f, t) => new THREE.Vector3(f.home[0] + 0.5 * Math.sin(t * 0.7 + f.ph), 1.0 + 0.25 * Math.sin(t * 1.9 + f.ph), f.home[1] + 0.4 * Math.cos(t * 0.55 + f.ph));
  const headTop = () => new THREE.Vector3(hero.position.x, hero.position.y + TOP + 0.12, hero.position.z);
  function updateFlies(dt) {
    const asleep = nightK() > 0.6;
    for (const f of flies) {
      f.g.visible = !asleep;
      if (asleep) { f.mode = 'rest'; continue; }
      f.cool -= dt;
      const p = new THREE.Vector3(), e = time - f.t0;
      let flap = 0.25 + 0.95 * Math.abs(Math.sin(time * 10 + f.ph));
      const near = hero.visible && Math.hypot(hero.position.x - f.home[0], hero.position.z - f.home[1]) < 2.8;
      if (f.mode === 'rest' && near && f.cool <= 0) {
        f.mode = 'startle'; f.t0 = time; f.from.copy(f.g.position);
        f.lander = !flies.some((q) => q !== f && (q.lander && q.mode !== 'rest'));
      }
      if (f.mode === 'rest') p.copy(restAt(f, time));
      else if (f.mode === 'startle') {
        const ang = f.ph + e * 4.2, orbit = new THREE.Vector3(hero.position.x + Math.cos(ang) * 1.7, 2.6 + 0.5 * Math.sin(e * 6), hero.position.z + Math.sin(ang) * 1.7);
        p.lerpVectors(f.from, orbit, ease(e / 0.5)); flap = 0.3 + 1.1 * Math.abs(Math.sin(time * 15 + f.ph));
        if (e > 1.5) { f.mode = f.lander ? 'land' : 'back'; f.t0 = time; f.from.copy(f.g.position); }
      } else if (f.mode === 'land') {
        const s = ease(e / 0.9); p.lerpVectors(f.from, headTop(), s); p.y += Math.sin(Math.PI * s) * 0.6;
        if (e > 0.9) { f.mode = 'perch'; f.t0 = time; }
      } else if (f.mode === 'perch') {
        p.copy(headTop()); flap = 0.12 + 0.55 * Math.max(0, Math.sin(time * 2.6)) ** 4;
        if (e > 5 || !hero.visible) { f.mode = 'back'; f.t0 = time; f.from.copy(f.g.position); }
      } else if (f.mode === 'back') {
        const s = ease(e / 1.6), to = restAt(f, time); p.lerpVectors(f.from, to, s); p.y += Math.sin(Math.PI * s) * 1.2;
        if (e > 1.6) { f.mode = 'rest'; f.cool = 6; f.lander = false; }
      }
      const vx = p.x - f.prev.x, vz = p.z - f.prev.z;
      if (f.mode === 'perch') f.g.rotation.y += (yawTo(p) - f.g.rotation.y) * 0.05;
      else if (Math.hypot(vx, vz) > 1e-4) f.g.rotation.y = Math.atan2(vx, vz);
      f.prev.copy(p); f.g.position.copy(p);
      f.a.rotation.z = flap; f.b.rotation.z = -flap;
    }
  }

  // ---- houses: the door is a card on a hinge in front of a dark doorway; he walks in, the house shuffles ----------
  const arch = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, h - w / 2); s.absarc(w / 2, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 16); };
  houses.forEach((hs, i) => {
    tag(hs.handle.group, { kind: 'house', i });
    if (hs.visit) return;   // a landmark without a door (a tower, a mast): he walks up to it and looks
    const front = hs.node.userData.parts.front, dw = hs.w * 0.19, dh = hs.wallH * 0.46, y0 = hs.wallH * 0.08;
    const hole = new THREE.Mesh(arch(dw, dh), paperMaterial({ color: '#2a1810' })); hole.position.set(-dw / 2, y0, 0.07); front.add(hole);
    const hinge = new THREE.Group(); hinge.position.set(-dw / 2, y0, 0.11); front.add(hinge);
    const leaf = new THREE.Mesh(arch(dw, dh), paperMaterial({ color: hs.door, side: THREE.DoubleSide })); leaf.castShadow = true; hinge.add(leaf);
    const knob = new THREE.Mesh(new THREE.CircleGeometry(dw * 0.07, 12), paperMaterial({ color: '#f0bf45' })); knob.position.set(dw * 0.8, dh * 0.42, 0.02); leaf.add(knob);
    Object.assign(hs, { hinge, door: { x: 0, v: 0 }, open: 0, wobbleT: null });
    // his walk: the footprint behind the front wall is solid (a round solid would keep him from the door)
    const c = Math.cos(hs.yaw), s = Math.sin(hs.yaw);
    H.walk.block((x, z) => { const dx = x - hs.x, dz = z - hs.z, u = c * dx - s * dz, v = s * dx + c * dz; return Math.abs(u) < hs.w / 2 + 0.25 && v < 0.3 && v > -hs.d - 0.3; });
  });
  let inside = null;
  function enterHouse(i) {
    if (busy || !hero.visible) return;
    const hs = houses[i], s = Math.sin(hs.yaw), c = Math.cos(hs.yaw);
    const ticket = () => { if (hs.link) bubble(`Chapter ${hs.link.n} · ${hs.link.title} ▸`, heroAnchor, { link: hs.link.url, ms: 7000 }); };
    if (hs.visit) {   // no door: walk up, look up at it, turn back with the chapter's ticket
      walkTo(hs.x + s * hs.visit, hs.z + c * hs.visit, () => { busy = true; H.face(hs.yaw + Math.PI); after(1.1, () => { H.face(hs.yaw); }); after(1.5, () => { busy = false; ticket(); }); });
      return;
    }
    walkTo(hs.x + s * 1.25, hs.z + c * 1.25, () => {
      busy = true; inside = hs; H.face(hs.yaw + Math.PI);
      after(0.35, () => { hs.open = 1; });
      after(0.85, () => { hero.visible = false; });
      after(1.05, () => { hs.open = 0; });
      after(1.25, () => { hs.wobbleT = time; });
      after(2.75, () => { hs.open = 1; });
      after(2.95, () => { hero.visible = true; H.face(hs.yaw); });
      after(3.45, () => { hs.open = 0; busy = false; inside = null; ticket(); });
    });
  }
  function leaveHouse() {   // a key pressed while he is inside: he comes straight out
    if (!inside) return;
    timers.length = 0; inside.open = 0; hero.visible = true; busy = false; inside = null;
  }

  // ---- the pond: a paper fish leaps out of the printed water (it rises from below the page) and splashes ---------
  const [fishPts, fishPaint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#ef8a3c'); P2.draw2.ell(g, 0, 0.5, 0.9, 0.42); P2.draw2.poly(g, [[-0.7, 0.5], [-1.35, 0.95], [-1.25, 0.5], [-1.35, 0.05]]);
    g.fillStyle = ink('#f7c25a'); P2.draw2.ell(g, 0.1, 0.38, 0.5, 0.2);
    g.fillStyle = ink('#d9573f'); P2.draw2.poly(g, [[-0.15, 0.86], [0.3, 1.05], [0.35, 0.85]]);
    g.fillStyle = ink('#2a1a10', 'print'); P2.draw2.ell(g, 0.58, 0.6, 0.08, 0.09);
  }, { w: 2.9, h: 1.2, name: 'fish' });
  const fish = makeCard(fishPts, { paint: fishPaint, paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 72, back: 'mirror', folds: [], seed: 77 });
  fish.castShadow = true; fish.visible = false; scene.add(fish);
  const drops = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), paperMaterial({ color: '#dff3f2', side: THREE.DoubleSide })); m.visible = false; m.userData.v = new THREE.Vector3(); scene.add(m); return m; });
  let fishT = null, splashed = 0;
  function splash(x, z) {
    let n = 0;
    for (const d of drops) { if (d.visible || n >= 6) continue; n++; d.visible = true; d.position.set(x + (Math.random() - 0.5) * 0.5, 0.05, z + (Math.random() - 0.5) * 0.3); d.userData.v.set((Math.random() - 0.5) * 3, 3.5 + Math.random() * 2.5, (Math.random() - 0.5) * 1.2); }
  }
  function jump() {
    if (fishT !== null) return;
    fishT = time; splashed = 0;
    if (!busy && hero.visible && !goal) H.face(Math.atan2(pond.x - hero.position.x, pond.z - hero.position.z));
  }
  function updatePond(dt) {
    if (fishT !== null) {
      const s = (time - fishT) / 1.2, L = 2.8, A = 3.6;
      if (s >= 1) { fish.visible = false; fishT = null; }
      else {
        fish.visible = true;
        fish.position.set(pond.x - L / 2 + L * s, -1.0 + A * Math.sin(Math.PI * s), pond.z + 0.1);
        fish.rotation.set(0, 0, Math.atan2(A * Math.PI * Math.cos(Math.PI * s), L));
        if (splashed === 0 && s > 0.09) { splash(pond.x - L / 2 + L * 0.09, pond.z); splashed = 1; }
        if (splashed === 1 && s > 0.91) { splash(pond.x - L / 2 + L * 0.91, pond.z); splashed = 2; }
      }
    }
    for (const d of drops) {
      if (!d.visible) continue;
      d.userData.v.y -= 16 * dt; d.position.addScaledVector(d.userData.v, dt); d.quaternion.copy(cam.quaternion);
      if (d.position.y < 0) d.visible = false;
    }
  }

  // ---- the rubber duck: poke it and it rocks on its base; the fifth poke is a debugging tip ---------------------
  let duckT = null, quackN = 0;
  const duckNode = duck.pivot.children[0], duckTop = () => new THREE.Vector3(duck.group.position.x - 5, 8.2, duck.group.position.z + 1);
  tag(duck.group, { kind: 'duck' });
  function quack() {
    duckT = time;
    for (const b of bubbles) if (b.anchor === duckTop) b.until = time;
    bubble(QUACK[quackN++ % QUACK.length], duckTop, { ms: quackN % QUACK.length === 0 ? 3600 : 1300 });
  }

  // ---- W A S D: the giant keycaps press down with the real keys (the harness walks him with the same keys) -------
  const down = new Set();
  const KEY = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D' };
  addEventListener('keydown', (e) => { if (!KEY[e.code] || e.metaKey || e.ctrlKey || e.altKey || e.target?.closest?.('input, textarea, select, [contenteditable], dialog[open]')) return; down.add(KEY[e.code]); stop(); leaveHouse(); closeNotes(); });
  addEventListener('keyup', (e) => { if (KEY[e.code]) down.delete(KEY[e.code]); });
  addEventListener('blur', () => down.clear());
  const caps = Object.entries(keycaps).map(([l, h]) => ({ l, h, s: { x: 0, v: 0 } }));

  // ---- sticky notes: lying on the desk; a click flips one up on its top edge to show the chapter it is about -----
  const noteFront = (n) => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = n.color; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, 0, 512, 86);
    g.fillStyle = 'rgba(59,42,30,0.88)'; g.font = '600 74px "Fredoka", sans-serif'; g.textBaseline = 'middle';
    n.lines.forEach((t, i) => g.fillText(t, 46, 150 + i * 100));
    return c;
  };
  const noteBack = (n) => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    g.fillStyle = P2.mix(n.color, '#fff8ea', 0.45); g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(59,42,30,0.35)'; g.lineWidth = 3; g.setLineDash([12, 10]); g.strokeRect(22, 22, 468, 468); g.setLineDash([]);
    g.textBaseline = 'top';
    if (n.link && n.link.title) {
      g.fillStyle = RED; g.font = '600 40px "Fredoka", sans-serif'; g.fillText(`CHAPTER ${n.link.n}`, 46, 52);
      g.fillStyle = INK; g.font = '600 52px "Literata", Georgia, serif';
      const words = n.link.title.split(' '), lines = [''];
      for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (g.measureText(t).width > 420 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; }
      lines.slice(0, 4).forEach((l, i) => g.fillText(l, 46, 118 + i * 66));
      g.fillStyle = RED; g.font = '600 46px "Fredoka", sans-serif'; g.fillText('read it ▸', 46, 420);
    }
    return c;
  };
  let openNote = -1;
  const pads = notes.map((n, i) => {
    const grp = new THREE.Group(); grp.position.set(n.x, 0.03, n.z); grp.rotation.y = -n.a;
    const pivot = new THREE.Group(); pivot.position.z = -3.3; grp.add(pivot);
    const mk = (canvas, up) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), paperMaterial({ map: canvasTex(canvas) })); m.rotation.x = up ? -Math.PI / 2 : Math.PI / 2; m.position.set(0, up ? 0.004 : -0.004, 3.3); m.castShadow = true; m.receiveShadow = true; pivot.add(m); return m; };
    mk(noteFront(n), true); mk(noteBack(n), false);
    scene.add(grp); tag(grp, { kind: 'note', i });
    return { grp, pivot, s: { x: 0, v: 0 }, n };
  });
  function closeNotes() { openNote = -1; }
  function noteClick(i) {
    if (openNote === i) { const l = notes[i].link; if (l && l.url) location.href = l.url; else openNote = -1; return; }
    openNote = i;
  }

  // ---- the sun: day -> dusk (one full turn on its stalk) -> night (half a turn more: the moon on its back) -> day ----
  const MOODS = ['day', 'dusk', 'night'], NIGHT = { day: 0, dusk: 0.45, night: 1 };
  const nightK = () => NIGHT[H.mood] ?? 0;
  const sunNode = sun.pivot.children[0], spin = { from: 0, to: 0, t0: -9, d: 1.5 };
  tag(sun.group, { kind: 'sun' });
  function nextMood() {
    const i = (MOODS.indexOf(H.mood) + 1) % MOODS.length, name = MOODS[i < 0 ? 0 : i];
    spin.from = sunNode.rotation.y; spin.to = spin.from + (name === 'dusk' ? Math.PI * 2 : Math.PI); spin.t0 = time;
    H.setMood(name, 1.8); life?.setNight(NIGHT[name]);
  }

  // ---- trees: a click shakes one from its trunk and a few paper leaves drift down, rest on the page, and go ------
  const leafGeo = (() => { const g = new THREE.ShapeGeometry(new THREE.Shape(cuts.leaf().map(([x, y]) => new THREE.Vector2(x, y)))); g.center(); return g; })();
  const leafMats = ['#8dbb5e', '#f0bf45', '#d9573f', '#6aa352'].map((c) => paperMaterial({ color: c, side: THREE.DoubleSide }));
  const leaves = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(leafGeo, leafMats[0]); m.visible = false; m.castShadow = true; m.scale.setScalar(1.1); m.userData = { t: 0, x0: 0, z0: 0, ph: 0, rest: -1 }; scene.add(m); return m; });
  trees.forEach((tr, i) => { tag(tr.handle.group, { kind: 'tree', i }); tr.shakeT = null; });
  function shake(i) {
    const tr = trees[i]; tr.shakeT = time;
    let n = 0;
    for (const m of leaves) {
      if (m.visible || n >= 5) continue; n++;
      Object.assign(m.userData, { t: 0, x0: tr.x + (Math.random() - 0.5) * 3.4 * tr.s, z0: tr.z + 0.6 + Math.random() * 1.4, y0: (4.2 + Math.random() * 1.6) * tr.s, ph: Math.random() * 6.28, rest: -1, delay: n * 0.12 });
      m.material = leafMats[Math.floor(Math.random() * leafMats.length)]; m.scale.setScalar(1.1); m.visible = true; m.position.set(m.userData.x0, m.userData.y0, m.userData.z0);
    }
  }
  function updateTrees(dt) {
    for (const tr of trees) {
      if (tr.shakeT === null) continue;
      const e = time - tr.shakeT, node = tr.handle.pivot.children[0];
      node.rotation.z = e < 1.4 ? 0.1 * Math.sin(e * 17) * Math.exp(-e * 2.6) : 0;
      if (e >= 1.4) tr.shakeT = null;
    }
    for (const m of leaves) {
      if (!m.visible) continue;
      const u = m.userData; u.t += dt;
      if (u.t < u.delay) continue;
      const t = u.t - u.delay;
      if (u.rest < 0) {   // falling: a slow sideways flutter, rocking face-up as creased paper does
        const y = u.y0 - 1.3 * t;
        m.position.set(u.x0 + Math.sin(t * 2.3 + u.ph) * 0.7, Math.max(0.03, y), u.z0 + Math.cos(t * 1.7 + u.ph) * 0.3);
        m.rotation.set(-Math.PI / 2 + 0.6 * Math.sin(t * 3.1 + u.ph), 0, t * 1.4 + u.ph);
        if (y <= 0.03) { u.rest = t; m.rotation.set(-Math.PI / 2, 0, m.rotation.z); }
      } else {             // on the page a while, then shrinks away (the one shrink allowed: a piece leaving)
        const k = t - u.rest;
        if (k > 2.6) { const s2 = Math.max(0, 1 - (k - 2.6) / 0.4); m.scale.setScalar(1.1 * s2); if (s2 <= 0) m.visible = false; }
      }
    }
  }

  // ---- the coffee mug: paper steam curls (a disc with a spiral cut) rise from the coffee, turning, and go -------------
  const curlGeo = (() => { const g = new THREE.ShapeGeometry(new THREE.Shape(cuts.curl().map(([x, y]) => new THREE.Vector2(x, y)))); return g; })();
  const steamMat = paperMaterial({ color: '#f4ead8', side: THREE.DoubleSide });
  const puffs = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(curlGeo, steamMat); m.visible = false; m.userData = { t: 0 }; scene.add(m); return m; });
  for (const h of mug?.handles || []) tag(h.group, { kind: 'mug' });
  function steam() {
    let n = 0;
    for (const m of puffs) { if (m.visible || n >= 3) continue; m.userData = { t: -n * 0.45, ph: Math.random() * 6.28, dx: (Math.random() - 0.5) * 1.2 }; m.visible = true; m.scale.setScalar(0.001); n++; }
  }
  function updateSteam(dt) {
    const [mx, my, mz] = mug?.top || [0, 0, 0];
    for (const m of puffs) {
      if (!m.visible) continue;
      const u = m.userData; u.t += dt;
      if (u.t < 0) { m.scale.setScalar(0.001); continue; }
      const t = u.t, L = 2.6, k = t / L;
      m.position.set(mx + u.dx + Math.sin(t * 2 + u.ph) * 0.5, my + 0.3 + t * 2.1, mz);
      m.rotation.set(0, yawTo(m.position), t * 1.2 + u.ph);
      m.scale.setScalar(1.5 * Math.min(1, t / 0.12) * (k > 0.8 ? Math.max(0, 1 - (k - 0.8) / 0.2) : 1));   // grows from the cup's lip, shrinks away at the end
      if (k >= 1) m.visible = false;
    }
  }

  // ---- the cactus: a bud of six paper petals that opens on a click, holds, and closes again ------------------------
  const bloom = (() => {
    if (!cactus?.handle) return null;
    const g = new THREE.Group(); g.position.set(...cactus.top); g.scale.setScalar(cactus.scale || 1); scene.add(g);
    const petal = new THREE.Shape(); petal.moveTo(0, 0); petal.bezierCurveTo(0.42, 0.25, 0.38, 1.0, 0, 1.25); petal.bezierCurveTo(-0.38, 1.0, -0.42, 0.25, 0, 0);
    const pg = new THREE.ShapeGeometry(petal, 12), pm = paperMaterial({ color: '#ef8aa0', side: THREE.DoubleSide }), pm2 = paperMaterial({ color: '#f6b3c1', side: THREE.DoubleSide });
    const ps = Array.from({ length: 6 }, (_, i) => { const yaw = new THREE.Group(); yaw.rotation.y = i * Math.PI / 3; const m = new THREE.Mesh(pg, i % 2 ? pm : pm2); m.castShadow = true; m.rotation.x = 0.12; yaw.add(m); g.add(yaw); return { m, s: { x: 0.12, v: 0 } }; });
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), paperMaterial({ color: '#f0bf45' })); eye.rotation.x = -Math.PI / 2; eye.position.y = 0.12; g.add(eye);
    tag(cactus.handle.group, { kind: 'cactus' });
    return { ps, until: -1 };
  })();
  const flower = () => { if (bloom) bloom.until = time + 6; };

  // ---- the carrot patch: a click pulls a carrot (the top comes away, the whole carrot flies out and lands by the bed);
  // the bunny comes to eat it; the top grows back a while later ----------------------------------------------------
  const carrotList = carrots?.list || [], patch = carrots?.patch;
  carrotList.forEach((c, i) => tag(c.handle.group, { kind: 'carrot', i }));
  const pulled = (() => {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      const D2 = P2.draw2;
      g.fillStyle = ink('#4f8a43'); D2.ell(g, -0.14, 1.72, 0.09, 0.42, 0.38); D2.ell(g, 0.15, 1.7, 0.09, 0.4, -0.42);
      g.fillStyle = ink('#7fb35a'); D2.ell(g, 0, 1.85, 0.1, 0.52, 0);
      g.fillStyle = ink('#ef7a2a'); D2.poly(g, [[-0.27, 1.28], [0.27, 1.28], [0.04, 0.02], [-0.04, 0.02]]); D2.ell(g, 0, 1.28, 0.27, 0.1);
      g.fillStyle = ink('#c85a1a', 'print'); for (const y of [0.45, 0.75, 1.05]) D2.rect(g, -0.13 + y * 0.05, y, 0.16, 0.025);
    }, { w: 1.2, h: 2.4, name: 'pulled carrot' });
    const card = makeCard(pts, { paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.05, pxPerUnit: 80, back: 'mirror', folds: [], seed: 93 });
    card.castShadow = true; card.visible = false; scene.add(card);
    return card;
  })();
  let snack = null;   // { i, x, z, lx, lz, t, phase: 'pull' | 'lying' | 'eaten', eat }
  function pull(i) {
    const c = carrotList[i];
    if (snack || !c || !c.handle.group.visible) return;
    c.handle.group.visible = false;                                   // the top comes away with the carrot
    const lx = c.x + (Math.random() - 0.5) * 1.4, lz = patch.z1 + 0.9 + Math.random() * 0.5;
    snack = { i, x: c.x, z: c.z, lx, lz, t: 0, phase: 'pull', eat: 0, rz: (Math.random() - 0.5) * 1.2 };
    pulled.visible = true; pulled.scale.setScalar(1);
  }
  function updateCarrots(dt) {
    if (!snack) return;
    const s = snack; s.t += dt;
    if (s.phase === 'pull') {
      if (s.t < 0.45) { const u = ease(s.t / 0.45); pulled.position.set(s.x, -2.1 + 3.4 * u, s.z); pulled.rotation.set(0, yawTo(pulled.position), Math.sin(s.t * 30) * 0.12 * (1 - u)); }   // out of the soil
      else {                                                                                                         // over and down beside the bed
        const u = Math.min(1, (s.t - 0.45) / 0.6), e = ease(u);
        pulled.position.set(s.x + (s.lx - s.x) * e, 1.3 * (1 - e) + Math.sin(Math.PI * u) * 1.1 + 0.03 * e, s.z + (s.lz - s.z) * e);
        pulled.rotation.set(-Math.PI / 2 * e, 0, s.rz * e + u * Math.PI * 0.6 * (1 - e));
        if (u >= 1) { s.phase = 'lying'; pulled.position.y = 0.03; }
      }
    } else if (s.phase === 'eaten') {
      pulled.scale.setScalar(Math.max(0.001, 1 - s.eat));
      if (s.eat >= 1) {
        pulled.visible = false; const c = carrotList[s.i]; snack = null;
        after(9, () => { c.handle.reset(0); c.handle.group.visible = true; c.handle.set(1, 0); });   // it grows back: the top rises again
      }
    }
  }

  // ---- the bunny: a white paper card that hops on its own, flips to face the way it goes, binkies when happy -------
  const bunny = (() => {
    // a sitting rabbit seen from the side: round haunch, chest, the head right on it (no neck), two tall upright ears,
    // a long flat hind foot, a cotton tail, whiskers; a little sunny flower behind the ear
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      const D2 = P2.draw2;
      g.fillStyle = ink('#e4dfe8'); D2.ell(g, 0.34, 1.88, 0.13, 0.5, 0.2);                                          // the far ear, a shade darker
      g.fillStyle = ink('#fbf7ee');
      D2.ell(g, -0.28, 0.56, 0.6, 0.56); D2.ell(g, 0.2, 0.62, 0.44, 0.5); D2.ell(g, 0.52, 1.2, 0.4, 0.37);       // haunch, chest, head
      D2.ell(g, 0.56, 1.95, 0.14, 0.56, 0.06); D2.ell(g, -0.88, 0.52, 0.21, 0.21);                                 // near ear, cotton tail
      D2.ell(g, -0.05, 0.08, 0.52, 0.1); D2.ell(g, 0.52, 0.1, 0.14, 0.1);                                           // long hind foot, front paw
      g.fillStyle = ink('#ece5ef'); D2.ell(g, -0.3, 0.5, 0.38, 0.34);                                               // the haunch's lilac paper layer
      g.fillStyle = ink('#f4b6c4'); D2.ell(g, 0.57, 1.98, 0.065, 0.38, 0.06);                                       // the inner ear
      g.fillStyle = ink('#2a1a10', 'print'); D2.ell(g, 0.67, 1.27, 0.065, 0.075);
      g.fillStyle = ink('#fff8ee', 'print'); D2.ell(g, 0.685, 1.3, 0.022, 0.024);
      g.fillStyle = ink('#f08aa0', 'print'); D2.ell(g, 0.9, 1.15, 0.05, 0.04); D2.ell(g, 0.66, 1.1, 0.075, 0.045);   // nose, cheek
      g.strokeStyle = ink('#9a8a82', 'print'); g.lineWidth = 0.018;
      for (const [x1, y1] of [[1.1, 1.2], [1.12, 1.12], [1.08, 1.04]]) { g.beginPath(); g.moveTo(0.86, 1.13); g.lineTo(x1, y1); g.stroke(); }
      g.fillStyle = ink('#f0bf45'); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; D2.ell(g, 0.36 + Math.cos(a) * 0.11, 1.5 + Math.sin(a) * 0.11, 0.075, 0.075); }
      g.fillStyle = ink('#d9573f'); D2.ell(g, 0.36, 1.5, 0.055, 0.055);
    }, { w: 2.4, h: 2.7, name: 'bunny' });
    const card = makeCard(pts, { paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.07, pxPerUnit: 80, back: 'mirror', folds: [], seed: 91 });
    card.castShadow = true;
    const g = new THREE.Group(), yawG = new THREE.Group(), tilt = new THREE.Group();
    g.add(yawG); yawG.add(tilt); tilt.add(card); tilt.scale.setScalar(1.15); scene.add(g);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.4, 1.6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 1.6; g.add(hit);   // a generous, invisible click target
    const b = { g, yawG, tilt, x: 13.6, z: -19.7, face: 1, rise: { x: -1.5, v: 0 }, yaw: { x: 0, v: 0 }, mode: 'hide', t: 0, hop: null, target: null, pause: 0, cool: 3, followUntil: 0, binkyT: -9, spin: 0, zT: 0 };
    g.position.set(b.x, 0, b.z);
    tag(g, { kind: 'bunny' });
    return b;
  })();
  const hearts = Array.from({ length: 6 }, () => {
    const sh = new THREE.Shape(); sh.moveTo(0, -0.3); sh.bezierCurveTo(-0.45, 0.05, -0.3, 0.42, 0, 0.18); sh.bezierCurveTo(0.3, 0.42, 0.45, 0.05, 0, -0.3);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), paperMaterial({ color: '#f08aa0', side: THREE.DoubleSide })); m.visible = false; m.userData = { t: 0 }; scene.add(m); return m;
  });
  const bunnyFree = (x, z, m = 0.9) => inWalk(x, z) && H.walk.surface(x, z) && !inPond(x, z, 1.25) && Math.hypot(x - hero.position.x, z - hero.position.z) > m
    && H.walk.surface(x + 0.5, z) && H.walk.surface(x - 0.5, z) && H.walk.surface(x, z + 0.4) && H.walk.surface(x, z - 0.4);
  function bunnyTarget() {
    if (patch && Math.random() < 0.3) for (let k = 0; k < 12; k++) {   // a nibble at the carrot tops, at the bed's front edge
      const x = patch.x0 + 0.4 + Math.random() * (patch.x1 - patch.x0 - 0.8), z = patch.z1 + 0.6;
      if (bunnyFree(x, z) && Math.hypot(x - bunny.x, z - bunny.z) > 1.5) return { x, z, nibble: true };
    }
    for (let k = 0; k < 40; k++) {
      const x = walkRect.x0 + 0.8 + Math.random() * (walkRect.x1 - walkRect.x0 - 1.6), z = walkRect.z0 + 0.8 + Math.random() * (walkRect.z1 - walkRect.z0 - 1.6);
      if (bunnyFree(x, z) && Math.hypot(x - bunny.x, z - bunny.z) > 2.5) return { x, z };
    }
    return { x: bunny.x, z: bunny.z };
  }
  const SLEEP_AT = [4.9, -9.6];   // by the bush near the fence
  // the carrot bed is the one big thing in its way: a hop straight through it goes round it instead, down a side lane
  const crossesPatch = (ax, az, bx, bz, m = 0.8) => {
    if (!patch) return false;
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (x > patch.x0 - m && x < patch.x1 + m && z > patch.z0 - m && z < patch.z1 + m) return true; }
    return false;
  };
  function routeTo(t) {
    if (!crossesPatch(bunny.x, bunny.z, t.x, t.z)) return [];
    const m = 1.1, cx = (patch.x0 + patch.x1) / 2, lane = (bunny.x + t.x) / 2 < cx ? patch.x0 - m : patch.x1 + m;
    const clampZ = (z) => Math.min(patch.z1 + m, Math.max(patch.z0 - m, z));
    return [{ x: lane, z: clampZ(bunny.z) }, { x: lane, z: clampZ(t.z) }];
  }
  function binky(withHearts) {
    if (bunny.hop || time - bunny.binkyT < 0.9) return;
    bunny.binkyT = time;
    if (withHearts) { let n = 0; for (const m of hearts) { if (m.visible || n >= 3) continue; m.visible = true; m.userData = { t: -n * 0.12, dx: (n - 1) * 0.5, ph: Math.random() * 6 }; m.scale.setScalar(0.001); n++; } }
  }
  function pokeBunny() {
    if (bunny.mode === 'sleep') { bubble(['z z z…', 'five more minutes…', 'mmh… sunshine later'][Math.floor(Math.random() * 3)], bunnyAnchor, { ms: 1800 }); bunny.binkyT = time - 0.45; return; }
    if (bunny.mode === 'hide') return;
    binky(true);
  }
  const bunnyAnchor = () => new THREE.Vector3(bunny.x + 0.3, 3.6, bunny.z);
  function updateBunny(dt) {
    const b = bunny, night = nightK() > 0.6;
    b.cool -= dt; b.t += dt;
    if (b.mode === 'hide') { if (time > 3.2) { b.mode = 'roam'; b.target = bunnyTarget(); b.pause = 0; } }
    else if (night && !['sleep', 'bed', 'eat'].includes(b.mode)) { b.mode = 'bed'; b.target = { x: SLEEP_AT[0], z: SLEEP_AT[1] }; }
    else if (!night && (b.mode === 'sleep' || b.mode === 'bed')) { b.mode = 'roam'; b.target = bunnyTarget(); binky(true); }
    if (snack && snack.phase === 'lying' && !night && ['roam', 'follow'].includes(b.mode)) {   // a carrot! it comes running
      const side = b.x >= snack.lx ? 1 : -1; b.mode = 'snack'; b.target = { x: snack.lx + side * 1.25, z: snack.lz + 0.15 }; b.pause = 0;
    }
    if (b.mode === 'eat') {
      snack.eat = Math.min(1, (time - b.eatT) / 2.0);
      if (snack.eat >= 1) { b.mode = 'roam'; b.target = bunnyTarget(); b.pause = 0.4; binky(true); }
    }
    const heroD = Math.hypot(hero.position.x - b.x, hero.position.z - b.z);
    if (b.mode === 'roam' && hero.visible && heroD < 2.6 && b.cool <= 0) { b.mode = 'follow'; b.followUntil = time + 5; b.cool = 12; binky(true); }
    if (b.mode === 'snack') { b.snackT = (b.snackT || 0) + dt; if (b.snackT > 8) { b.snackT = 0; b.mode = 'roam'; b.target = bunnyTarget(); } } else b.snackT = 0;
    if (b.mode === 'follow') {
      if (time > b.followUntil) { b.mode = 'roam'; b.target = bunnyTarget(); }
      else { const sd = (b.x < hero.position.x ? -1 : 1); b.target = { x: hero.position.x + sd * 2.0, z: hero.position.z + 0.6 }; }
    }
    // hops toward the target, a short pause between them; a long sit (and sometimes a binky) at the end
    const busyJump = time - b.binkyT < 0.75;
    if (!b.hop && !busyJump && b.mode !== 'sleep' && b.mode !== 'hide' && b.mode !== 'eat') {
      b.pause -= dt;
      if (b.pause <= 0 && b.target) {
        if (b.routeFor !== b.target) { b.route = routeTo(b.target); b.routeFor = b.target; }
        while (b.route.length && Math.hypot(b.route[0].x - b.x, b.route[0].z - b.z) < 0.45) b.route.shift();
        const goal = b.route.length ? b.route[0] : b.target;
        const dx = goal.x - b.x, dz = goal.z - b.z, d = Math.hypot(dx, dz);
        if (d < 0.35 && !b.route.length) {
          if (b.mode === 'bed') { b.mode = 'sleep'; b.zT = time + 1; }
          else if (b.mode === 'snack' && snack) {                     // at the carrot: face it and eat
            const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), sx = (snack.lx - b.x) * right.x + (snack.lz - b.z) * right.z;
            b.face = sx >= 0 ? 1 : -1; b.mode = 'eat'; b.eatT = time; snack.phase = 'eaten';
          }
          else if (b.mode === 'snack') { b.mode = 'roam'; b.target = bunnyTarget(); }
          else if (b.mode === 'roam') {
            const nib = b.target.nibble; b.target = bunnyTarget(); b.pause = 0.8 + Math.random() * 2.6;
            if (nib) { b.nibbleUntil = time + 1.6; b.pause = Math.max(b.pause, 1.8); } else if (Math.random() < 0.3) binky(false);
          }
          else b.pause = 0.25;
        } else {
          const fast = b.mode === 'follow' || b.mode === 'snack', st = Math.min(fast ? 1.5 : 1.15, d);
          let x1 = b.x + dx / d * st, z1 = b.z + dz / d * st, ok = false;
          for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {   // straight there, else hop round whatever is in the way
            const a = Math.atan2(dz, dx) + turn, tx = b.x + Math.cos(a) * st, tz = b.z + Math.sin(a) * st;
            if (bunnyFree(tx, tz, b.mode === 'follow' ? 1.1 : 0.9)) { x1 = tx; z1 = tz; ok = true; break; }
          }
          if (ok) {
            b.hop = { x0: b.x, z0: b.z, x1, z1, t: 0, d: fast ? 0.26 : 0.32, h: 0.45 + Math.random() * 0.2 };
            const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), sx = (x1 - b.x) * right.x + (z1 - b.z) * right.z;
            if (Math.abs(sx) > 0.05) b.face = sx > 0 ? 1 : -1;
          } else if (fast) b.pause = 0.3;
          else { b.target = bunnyTarget(); b.pause = 0.2; }
        }
      }
    }
    let y = 0, tilt = 0;
    if (b.hop) {
      const h = b.hop; h.t += dt; const u = Math.min(1, h.t / h.d);
      b.x = h.x0 + (h.x1 - h.x0) * u; b.z = h.z0 + (h.z1 - h.z0) * u; y = Math.sin(Math.PI * u) * h.h; tilt = 0.45 * (0.5 - u);
      if (u >= 1) { b.hop = null; b.pause = b.mode === 'follow' || b.mode === 'snack' ? 0.04 : 0.06 + Math.random() * 0.12; }
    }
    const bj = (time - b.binkyT) / 0.75;
    let spin = 0;
    if (bj >= 0 && bj < 1) { y = Math.max(y, Math.sin(Math.PI * bj) * 1.5); spin = ease(bj) * Math.PI * 2; tilt = 0.35 * Math.sin(bj * Math.PI * 2); }
    if (b.mode === 'eat' || time < (b.nibbleUntil || 0)) tilt = -0.26 + 0.1 * Math.sin(time * 17);   // nibbling: the nose down, bobbing
    if (b.mode === 'sleep') { tilt = -0.12; if (time > b.zT) { bubble('z z z', bunnyAnchor, { ms: 1500 }); b.zT = time + 4.5; } }
    // face the camera, mirrored to the way it hops (a quick turn on the spot, never left edge-on)
    const base = yawTo(new THREE.Vector3(b.x, 0, b.z)), want = base + (b.face > 0 ? 0 : Math.PI);
    let cur = b.yaw.x; if (Math.abs(want - cur) > Math.PI) cur += Math.sign(want - cur) * Math.PI * 2; b.yaw.x = cur;
    b.g.position.set(b.x, y, b.z); b.yawG.rotation.y = spring(b.yaw, want, dt, 260, 28) + spin; b.tilt.rotation.z = tilt;
    b.g.rotation.x = spring(b.rise, time > 1.1 ? 0 : -1.5, dt, 160, 14);   // it stands up off the page with the rest of the book, behind a bush
    for (const m of hearts) {
      if (!m.visible) continue;
      const u = m.userData; u.t += dt; if (u.t < 0) continue;
      const k = u.t / 1.3;
      m.position.set(b.x + u.dx + Math.sin(u.t * 4 + u.ph) * 0.2, 3.0 + u.t * 1.6, b.z); m.rotation.set(0, yawTo(m.position), Math.sin(u.t * 3 + u.ph) * 0.3);
      m.scale.setScalar(Math.min(1, u.t / 0.12) * (k > 0.75 ? Math.max(0, 1 - (k - 0.75) / 0.25) : 1));
      if (k >= 1) m.visible = false;
    }
  }

  // ---- guest notes (notes.js): a click on the cork board opens the board, on the mailbox a fresh note (and he walks
  // over to it); a note posted from there goes in the mailbox: he hands it in, the envelope slips in, the flag goes up.
  // The flag stays up while the visitor's note waits to be read; once it is pinned up he says so ---------------------
  const { board, mailbox } = o, sbNotes = () => window.sbNotes;
  if (board) tag(board.handle.group, { kind: 'board' });
  let flag = null, envelope = null, envT = null, mailPending = false;
  const flagS = { x: Math.PI / 2, v: 0 };
  let flagWant = (sbNotes()?.state.mine.length || 0) > 0;
  if (mailbox) {
    tag(mailbox.handle.group, { kind: 'mailbox' });
    const [fp, fpaint] = P2.drawnPiece((g, ink) => { const D2 = P2.draw2; g.fillStyle = ink('#4a3426'); D2.rect(g, -0.05, 0, 0.1, 0.92); g.fillStyle = ink('#f0bf45'); D2.rect(g, -0.05, 0.56, 0.48, 0.36, 0.04); }, { w: 1.0, h: 1.0, name: 'mail flag' });
    flag = makeCard(fp, { paint: fpaint, paper: H.paper, thickness: 0.04, edgeWidth: 0.03, pxPerUnit: 90, back: 'mirror', folds: [], seed: 95 });
    flag.position.set(-0.66, 2.42, 0.07); flag.castShadow = true; mailbox.handle.pivot.children[0].add(flag);
    const [ep, epaint] = P2.drawnPiece((g, ink) => { const D2 = P2.draw2; g.fillStyle = ink('#fbf3e0'); D2.rect(g, -0.5, 0, 1.0, 0.66, 0.03);
      g.fillStyle = ink('#c9b48e', 'print'); D2.poly(g, [[-0.5, 0.66], [0, 0.28], [0.5, 0.66], [0.44, 0.66], [0, 0.34], [-0.44, 0.66]]);
      g.fillStyle = ink('#c84a35', 'print'); D2.rect(g, 0.24, 0.42, 0.18, 0.16); }, { w: 1.1, h: 0.75, name: 'envelope' });
    envelope = makeCard(ep, { paint: epaint, paper: H.paper, thickness: 0.03, edgeWidth: 0.03, pxPerUnit: 90, back: 'mirror', folds: [], seed: 96 });
    envelope.castShadow = true; envelope.visible = false; scene.add(envelope);
  }
  const mailFront = () => ({ x: mailbox.x - 2.0, z: mailbox.z - 0.6 });   // beside it, on the path
  const mailDoor = () => { const yaw = mailbox.handle.group.rotation.y, d = 0.75 * mailbox.scale; return new THREE.Vector3(mailbox.x + Math.cos(yaw) * d, 2.45 * mailbox.scale, mailbox.z - Math.sin(yaw) * d); };
  function toMailbox(then) {   // he goes over (if he can); whatever happens, `then` runs once
    let done = false; const go = () => { if (!done) { done = true; H.face(Math.atan2(mailbox.x - hero.position.x, mailbox.z - hero.position.z)); then?.(); } };
    if (!busy && hero.visible) { const f = mailFront(); walkTo(f.x, f.z, go); after(3.2, go); } else go();
  }
  function postIt() {   // the envelope from his hands to the mailbox's door, the flag up
    if (!envelope) return;
    envT = time; envelope.userData.from = new THREE.Vector3(hero.position.x + 0.3, hero.position.y + TOP * 0.55, hero.position.z + 0.2);
    envelope.visible = true; envelope.scale.setScalar(1);
  }
  function updateMail(dt) {
    if (flag) flag.rotation.z = -spring(flagS, flagWant ? 0 : Math.PI / 2, dt, 110, 10);
    if (envT === null) return;
    const u = Math.min(1, (time - envT) / 0.75), to = mailDoor(), from = envelope.userData.from;
    envelope.position.lerpVectors(from, to, ease(u)); envelope.position.y += Math.sin(Math.PI * u) * 1.1;
    envelope.rotation.set(0, yawTo(envelope.position), Math.sin(u * 9) * 0.2 * (1 - u));
    if (u > 0.8) envelope.scale.setScalar(Math.max(0.001, 1 - (u - 0.8) / 0.2));   // into the box (the one shrink: a piece leaving)
    if (u >= 1) { envelope.visible = false; envT = null; flagWant = true; bubble('Posted! ✉', heroAnchor, { ms: 2200 }); }
  }
  function openBoard() { sbNotes()?.open('wall'); }
  function openMailbox() { sbNotes()?.open('write'); if (!busy && hero.visible) toMailbox(null); }
  addEventListener('sb:notes-closed', (e) => { if (e.detail?.posted && mailbox && !mailPending) { mailPending = true; after(0.35, () => toMailbox(() => after(0.25, () => { mailPending = false; postIt(); }))); } });
  const onNotes = (d = {}) => {
    if (envT === null && !mailPending) flagWant = (d.mine || []).length > 0;
    if (board && (d.pinnedNow || []).length) after(Math.max(0, 3.5 - time), () => { if (busy || !hero.visible) return; H.face(yawTo(hero.position)); heroNode.userData.wave?.(1600);
      bubble(d.pinnedNow.length > 1 ? 'Your notes are up on the board! ★' : 'Your note is up on the board! ★', heroAnchor, { ms: 4200 }); });
  };
  addEventListener('sb:notes', (e) => onNotes(e.detail));
  if (sbNotes()?.state.loaded) onNotes(sbNotes().state);   // they came in before the scene was up

  // ---- the clock --------------------------------------------------------------------------------------------------
  H.onStep((_, dt) => {
    time += dt;
    for (let k = timers.length - 1; k >= 0; k--) if (timers[k][0] <= time) { const fn = timers[k][1]; timers.splice(k, 1); fn(); }
    if (goal) {
      const p = hero.position, dx = goal.x - p.x, dz = goal.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { const f = arrive; stop(); f && f(); }
      else { PC()?.steer(dx, dz); stuckT = d > lastD - 0.003 ? stuckT + dt : 0; lastD = d; if (stuckT > 0.45) stop(); }
    }
    const mo = mark.m.material; mo.opacity += ((mark.on ? 0.55 : 0) - mo.opacity) * (1 - Math.exp(-dt * (mark.on ? 20 : 3)));
    for (const b of bubbles) {
      const open = time < b.until, a = spring(b.fold, open ? -0.32 : -Math.PI / 2, dt, 150, 15);
      b.pivot.position.copy(b.anchor()); b.pivot.rotation.set(0, yawTo(b.pivot.position), 0); b.mesh.rotation.x = a;
      if (!open && a < -1.5) { scene.remove(b.pivot); untag(b.mesh); b.dead = true; }
    }
    for (let k = bubbles.length - 1; k >= 0; k--) if (bubbles[k].dead) bubbles.splice(k, 1);
    updateFlies(dt);
    for (const hs of houses) {
      if (hs.visit) continue;
      hs.hinge.rotation.y = -spring(hs.door, hs.open ? 1.85 : 0, dt);
      if (hs.wobbleT !== null) { const e = time - hs.wobbleT; hs.node.rotation.z = e < 1.4 ? 0.03 * Math.sin(e * 23) * (1 - e / 1.4) : 0; if (e >= 1.4) hs.wobbleT = null; }
    }
    updatePond(dt);
    if (duckT !== null) { const e = time - duckT; duckNode.rotation.z = e < 1.6 ? 0.2 * Math.sin(e * 15) * Math.exp(-e * 2.8) : 0; if (e >= 1.6) duckT = null; }
    for (const c of caps) c.h.pivot.position.y = spring(c.s, down.has(c.l) ? -1.0 : 0, dt, 400, 26);
    { const u = Math.min(1, (time - spin.t0) / spin.d); sunNode.rotation.y = spin.from + (spin.to - spin.from) * (1 - (1 - u) ** 3); }
    updateTrees(dt); updateSteam(dt); updateBunny(dt); updateCarrots(dt); updateMail(dt);
    if (bloom) bloom.ps.forEach((p, i) => { p.m.rotation.x = spring(p.s, time < bloom.until ? 1.15 : 0.12, dt, 120 - i * 6, 11); });
    pads.forEach((p, i) => { p.pivot.rotation.x = -spring(p.s, openNote === i ? 1.85 : 0, dt, 120, 13); });
  });

  // ---- the pointer: what is under it, and what a click on it does -------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), gp = new THREE.Vector3();
  tag(hero, { kind: 'hero' });
  function hit(e, canvas) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    for (const h of ray.intersectObjects(targets, true)) {
      let ob = h.object, hidden = false;
      while (ob && !ob.userData.fun) { if (ob.visible === false) hidden = true; ob = ob.parent; }
      if (!ob || hidden || ob.visible === false) continue;
      return ob.userData.fun;
    }
    if (ray.ray.intersectPlane(ground, gp)) {
      if (inPond(gp.x, gp.z)) return { kind: 'pond' };
      if (patch && gp.x > patch.x0 && gp.x < patch.x1 && gp.z > patch.z0 && gp.z < patch.z1) {   // anywhere on the bed: the nearest carrot still in it
        let best = -1, bd = 1e9;
        carrotList.forEach((c, i) => { const d = Math.hypot(c.x - gp.x, c.z - gp.z); if (c.handle.group.visible && d < bd) { bd = d; best = i; } });
        return best >= 0 ? { kind: 'carrot', i: best } : null;
      }
      if (inWalk(gp.x, gp.z)) return { kind: 'walk', x: gp.x, z: gp.z };
    }
    return null;
  }
  function act(f) {
    if (f.kind !== 'note') closeNotes();
    if (f.kind === 'walk') walkTo(f.x, f.z);
    else if (f.kind === 'hero') heroHi();
    else if (f.kind === 'house') enterHouse(f.i);
    else if (f.kind === 'pond') jump();
    else if (f.kind === 'duck') quack();
    else if (f.kind === 'note') noteClick(f.i);
    else if (f.kind === 'sun') nextMood();
    else if (f.kind === 'tree') shake(f.i);
    else if (f.kind === 'mug') steam();
    else if (f.kind === 'cactus') flower();
    else if (f.kind === 'bunny') pokeBunny();
    else if (f.kind === 'carrot') pull(f.i);
    else if (f.kind === 'board') openBoard();
    else if (f.kind === 'mailbox') openMailbox();
    else if (f.kind === 'bubble' && f.link) location.href = f.link;
  }
  // a peek for tests and the console: window.__storybook.fun.debug()
  const debug = () => ({ snack: snack && { phase: snack.phase, lx: +snack.lx.toFixed(1), lz: +snack.lz.toFixed(1), eat: +snack.eat.toFixed(2) },
    bunny: { mode: bunny.mode, x: +bunny.x.toFixed(1), z: +bunny.z.toFixed(1), target: bunny.target && { x: +bunny.target.x.toFixed(1), z: +bunny.target.z.toFixed(1) }, route: (bunny.route || []).map((w) => [+w.x.toFixed(1), +w.z.toFixed(1)]), pause: +(bunny.pause || 0).toFixed(2) } });
  return { hit, act, closeNotes, debug };
}
