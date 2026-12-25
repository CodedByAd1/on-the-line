// Every object is built in code: no model files to download.
import * as THREE from './vendor/three.module.min.js';

export const RED = '#e5432a', CREAM = '#f6ecd6', INK = '#0f2b29', GOLD = '#efb02e', TEAL = '#1d7d76', KRAFT = '#c08a52';
const { PI } = Math;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Seeded, so the snow and the sea look the same on every visit.
let seed = 7;
export const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.paint = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; t.paint(); // again, when the language changes
  return t;
}
export function text(g, str, x, y, max, size, { weight = 600, color = INK, align = 'left', stretch = 'normal' } = {}) {
  g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  if ('fontStretch' in g) g.fontStretch = stretch;
  do g.font = `${weight} ${size}px "Anek Latin", sans-serif`; while (g.measureText(str).width > max && --size > 8);
  g.fillText(str, x, y + size * .06);
}

export const enamel = (o) => new THREE.MeshPhysicalMaterial({ roughness: .45, clearcoat: 1, clearcoatRoughness: .14, ...o });
export const steel = (o) => new THREE.MeshStandardMaterial({ color: '#dfe6e6', metalness: 1, roughness: .24, ...o });
export const matte = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids); return g; };

export function rr(w, h, r, tail) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y);
  if (tail) { s.lineTo(-x + r - .12, -y - .42); s.lineTo(-x + r + .55, -y); }
  s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5);
  return s;
}
export function slab(w, h, d, r, b = .03, tail) {
  const g = new THREE.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, Math.max(r - b, .01), tail), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 });
  return g.translate(0, 0, b - d / 2);
}
// A flat printed face whose texture fills it exactly.
export function face(w, h, r, map, o) {
  const g = new THREE.ShapeGeometry(rr(w, h, r), 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return mesh(g, enamel({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: .42, ...o }));
}
const tube = (pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 10);

/* ---------- the message ---------- */

const PX = 170; // texture pixels per unit
const printed = (w, h, r, bg, draw) => tex(w * PX, h * PX, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); draw(g, W, H); });

// One phrase of the message. Turn it over (rotation.x = PI) and it says what it means.
export function phrase(front, back, w, h, size, weight = 600) {
  const f = face(w, h, .1, printed(w, h, .1, '#fffdf6', (g, W, H) => {
    text(g, front, .13 * PX, H / 2, W - .26 * PX, size * PX, { weight });
  }));
  const b = face(w, h, .1, printed(w, h, .1, RED, (g, W, H) => {
    text(g, back, .13 * PX, H / 2, W - .26 * PX, size * PX * 1.06, { weight: 700, color: '#fff' });
  }));
  f.position.z = .075; b.position.z = -.075; b.rotation.x = PI; // any closer to the tin and the two flicker through each other on a phone
  const g = group(mesh(slab(w + .02, h + .02, .14, .11), enamel({ color: '#e9dcc0' })), f, b);
  g.userData = { w, h };
  return g;
}

export function board(w, h, row, words) { // row: how far down the sender sits
  const map = printed(w, h, .4, CREAM, (g, W, H) => {
    // chips in the paint, down to the tin
    for (let i = 0; i < 26; i++) {
      const side = i % 4, k = rnd();
      const x = side === 0 ? 0 : side === 1 ? W : k * W, y = side === 2 ? 0 : side === 3 ? H : k * H;
      g.fillStyle = i % 3 ? '#8d7a5e' : '#5a4a3a';
      g.beginPath();
      for (let a = 0; a < 7; a++) { const r = (.03 + rnd() * .06) * PX, t = a / 7 * PI * 2; g.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); }
      g.fill();
    }
    g.fillStyle = '#b9c9c2'; g.beginPath(); g.arc(.52 * PX, row * PX, .27 * PX, 0, 7); g.fill();
    g.fillStyle = CREAM; g.beginPath(); g.arc(.52 * PX, (row - .07) * PX, .1 * PX, 0, 7); g.fill();
    g.beginPath(); g.ellipse(.52 * PX, (row + .19) * PX, .17 * PX, .12 * PX, 0, PI, 0); g.fill();
    for (const [word, y, x = .3] of words) text(g, word, x * PX, y * PX, W / 2, .34 * PX);
  });
  const f = face(w - .06, h - .06, .38, map); f.position.z = .105; f.castShadow = false;
  return group(mesh(slab(w, h, .2, .42, .04, true), enamel({ color: CREAM })), f);
}

export function payButton(w, h, label) {
  const f = face(w - .06, h - .06, .2, printed(w, h, .2, RED, (g, W, H) => text(g, label, W / 2, H / 2, W * .9, .4 * PX, { weight: 700, color: '#fff', align: 'center' })));
  f.position.z = .115;
  const g = group(mesh(slab(w, h, .22, .22, .05), enamel({ color: RED })), f);
  g.userData = { w, h };
  return g;
}

/* ---------- the lure ---------- */

export function hook() {
  const g = new THREE.Group(), m = steel();
  for (let i = 0; i < 3; i++) {
    const a = group(
      mesh(tube([[0, .05, 0], [0, -.55, 0], [.05, -.84, 0], [.27, -.99, 0], [.48, -.84, 0], [.54, -.56, 0], [.52, -.38, 0]], .038, 60), m),
      mesh(new THREE.ConeGeometry(.04, .17, 10), m, .515, -.31, 0),
      mesh(new THREE.ConeGeometry(.03, .16, 8), m, .46, -.45, 0),
    );
    a.children[2].rotation.z = PI - .5;
    a.rotation.y = i * PI * 2 / 3 + .5;
    g.add(a);
  }
  g.add(mesh(new THREE.TorusGeometry(.1, .025, 10, 24), m, 0, .12, 0));
  const quill = new THREE.ConeGeometry(.05, .75, 5).translate(0, -.36, 0).scale(1, 1, .25), red = matte(RED, { side: THREE.DoubleSide });
  for (let i = 0; i < 18; i++) {
    const q = mesh(quill, red, 0, -.02, 0);
    q.rotation.set(0, i / 18 * PI * 2, .16 + rnd() * .26, 'YXZ'); q.scale.y = .7 + rnd() * .4; g.add(q);
  }
  return g;
}

// An eye with a heavy lid. s is the side of the face it sits on.
function peeper(s, x, y, z, lid) {
  const e = group(
    mesh(new THREE.SphereGeometry(.23, 28, 20), enamel({ color: '#fbe9a6' })),
    mesh(new THREE.SphereGeometry(.15, 24, 16), enamel({ color: '#0b0f0f' }), 0, 0, .115),
    mesh(new THREE.SphereGeometry(.035, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff' }), .05, .07, .245),
  );
  const l = mesh(new THREE.SphereGeometry(.262, 28, 12, 0, PI * 2, 0, PI * .4), enamel({ color: lid, roughness: .6, side: THREE.DoubleSide }), x, y, z);
  e.position.set(x, y, z); l.rotation.set(.45, 0, s * .34);
  return [e, l];
}

// A parcel painted like an old fishing lure. Its eyes follow you.
export function parcel() {
  const g = group(
    mesh(slab(1.75, 1.25, 1.1, .16, .09), enamel({ color: KRAFT, roughness: .6 })),
    mesh(slab(.32, 1.29, 1.14, .1, .06), enamel({ color: '#ecd9ae' })),
  );
  const label = face(.56, .4, .04, tex(224, 160, (c, W, H) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, W, H); c.fillStyle = INK;
    for (let x = 18; x < W - 20; x += 5 + rnd() * 8) c.fillRect(x, 22, 1 + rnd() * 5, 76);
    text(c, 'Swiftparcel', W / 2, 128, W - 30, 34, { align: 'center', weight: 700 });
  }));
  label.position.set(.52, -.34, .56); label.rotation.z = -.07; g.add(label);

  g.eyes = [-1, 1].map((s) => { const [e, lid] = peeper(s, s * .46, .2, .5, '#8f5f31'); g.add(e, lid); return e; });
  g.blades = [-1, 1].map((s) => {
    const b = mesh(new THREE.SphereGeometry(1, 24, 16).scale(.17, .36, .025), steel({ color: '#f1c765', roughness: .18 }), s * 1.12, -.34, 0);
    const arm = mesh(tube([[s * .8, .15, 0], [s * 1.02, .18, 0], [s * 1.12, .05, 0]], .018, 16), steel());
    g.add(b, arm); return b;
  });
  g.add(mesh(new THREE.TorusGeometry(.1, .025, 10, 24), steel(), 0, .7, 0));
  g.tick = (time, you) => {
    g.blades.forEach((b, i) => { b.rotation.y = time * (i ? -2.4 : 2.1); });
    g.eyes.forEach((e) => e.lookAt(you.x, you.y, you.z + 2.2));
  };
  return g;
}

export function chain(links) {
  const g = new THREE.Group(), geo = new THREE.TorusGeometry(.065, .018, 8, 18).scale(.8, 1.15, 1), m = steel();
  for (let i = 0; i < links; i++) { const l = mesh(geo, m, 0, -.11 * i, 0); l.rotation.y = i % 2 * PI / 2 + .3; g.add(l); }
  return g;
}

// A wire arm. A bait hangs from its middle, clear of the line that goes on down from its far end, at x.
export function arm(x) {
  return group(
    mesh(tube([[x, -.15, -.25], [x * .94, -.02, -.23], [x * .5, .05, -.1], [0, 0, 0], [-Math.sign(x) * .3, -.09, .02]], .026, 48), steel()),
    mesh(new THREE.SphereGeometry(.08, 18, 14), enamel({ color: GOLD })),
    mesh(new THREE.TorusGeometry(.06, .018, 8, 20), steel(), x, -.2, -.25),
  );
}

/* ---------- the second lure: a code that promises money ---------- */

const coin = () => {
  const map = tex(256, 256, (g) => {
    g.fillStyle = '#eab33f'; g.fillRect(0, 0, 256, 256);
    g.lineWidth = 8; g.strokeStyle = '#a66d17'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
    text(g, '₹5', 128, 133, 170, 130, { weight: 700, color: '#8a5710', align: 'center' });
    text(g, '₹5', 124, 128, 170, 130, { weight: 700, color: '#fff2c4', align: 'center' });
  });
  const print = steel({ color: '#fff', map, metalness: .5, roughness: .35 });
  return [new THREE.CylinderGeometry(.3, .3, .05, 36).rotateX(PI / 2).rotateZ(PI / 2), [steel({ color: '#dba23a' }), print, print]];
};

// Small change, sinking past you through a box of water.
export function coins(n, w, h, d) {
  const m = new THREE.InstancedMesh(...coin(), n), o = new THREE.Object3D();
  const each = Array.from({ length: n }, () => [(rnd() - .5) * w, rnd(), (rnd() - .5) * d, rnd() * 7, .5 + rnd()]);
  m.tick = (time) => {
    each.forEach(([x, y, z, a, pace], i) => {
      const k = (y + time * .012 * pace) % 1; // 0 at the top, 1 at the bottom; they fade in and out by size
      o.position.set(x + Math.sin(time * .6 + a) * .3, h * (.5 - k), z); o.rotation.set(time * pace + a, time * .7 * pace + a * 2, a);
      o.scale.setScalar(Math.max(.001, Math.min(1, k * 12, (1 - k) * 12))); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  m.frustumCulled = false; return m;
}

// 25 rows of 25 tiles, one number per row. A phone pointed at it only reads: YOU NEVER SCAN TO GET PAID
const CODE = [0x1fc647f, 0x105e941, 0x175ef5d, 0x174015d, 0x174ef5d, 0x1049441, 0x1fd557f, 0x6e00, 0xec8d06, 0x13a7123, 0x3cc529, 0x1483ec5, 0xd46048, 0x59595b, 0xfc4050, 0x149d773, 0x6613f6, 0x18f19, 0x1fcb15b, 0x1056d10, 0x17443f7, 0x1751ca5, 0x175f682, 0x1056999, 0x1fca1cd];
const PALE = '#fff3d2';

// The light a bait gives off in the dark.
const halo = (scale) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: .34, map: tex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 63); r.addColorStop(0, '#fff'); r.addColorStop(.4, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }) }));
  s.scale.setScalar(scale); s.position.z = -1.2; return s;
};

export function codePlate(back) {
  const N = CODE.length, S = .1, P = 40, SIDE = N * P, corners = [[3, 3], [21, 3], [3, 21]];
  const sheet = tex(SIDE * 2, SIDE, (g) => { // left half: the fronts of the tiles, right half: their backs
    for (let i = 0; i < N * N; i++) { const x = i % N, y = i / N | 0; g.fillStyle = CODE[y] >> (N - 1 - x) & 1 ? INK : PALE; g.fillRect(x * P, y * P, P, P); }
    g.fillStyle = PALE; for (const [x, y] of corners) g.fillRect((x - 1) * P, (y - 1) * P, 3 * P, 3 * P); // pupils go here
    g.fillStyle = '#bf3621'; g.fillRect(SIDE, 0, SIDE, SIDE); // darker than RED, because the tiles glow
    back.forEach((line, i) => text(g, line, SIDE * 1.5, SIDE * [.2, .49, .8][i], SIDE * .88, [170, 340, 150][i], { weight: 700, color: '#fff', align: 'center' }));
  });

  const geo = new THREE.BoxGeometry(S, S, .045), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), side = i >> 2; // 4 is the front, 5 the back, printed to read upright once it is turned
    uv.setXY(i, (side === 5 ? N + 1 - u : side === 4 ? u : .5) / N / 2, (side === 5 ? 1 - v : side === 4 ? v : .5) / N);
  }
  geo.setAttribute('cell', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * N * 2 }, (_, k) => { const i = k >> 1; return k % 2 ? (N - 1 - (i / N | 0)) / N : i % N / N / 2; }), 2));
  const paint = matte('#fff', { map: sheet, emissive: '#fff', emissiveMap: sheet, emissiveIntensity: .6 });
  paint.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cell;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv += cell; vEmissiveMapUv += cell;'); };
  const tiles = new THREE.InstancedMesh(geo, paint, N * N); tiles.castShadow = tiles.receiveShadow = true;

  const glow = halo(12), g = group(glow, tiles, mesh(slab(2.86, 2.86, .2, .24, .05), enamel({ color: GOLD })), mesh(slab(2.76, 2.76, .04, .2, .01), matte(PALE, { emissive: PALE, emissiveIntensity: .6 }), 0, 0, .11), mesh(slab(2.4, 2.4, .03, .02, .005), matte(INK), 0, 0, .125), mesh(new THREE.TorusGeometry(.1, .025, 10, 24), steel(), 0, 1.5, 0));
  g.userData = { w: N * S, h: N * S };
  const [disc, metal] = coin();
  const blades = [-1, 1].map((s) => { const b = mesh(disc, metal, s * 1.86, -.2, 0); g.add(b, mesh(tube([[s * 1.4, .4, 0], [s * 1.7, .46, 0], [s * 1.86, .1, 0]], .018, 16), steel())); return b; });
  // The three corner squares are eyes. Their pupils follow you, and shut when the tile under them turns.
  const pupils = corners.map(([x, y]) => {
    const p = group(mesh(slab(.29, .29, .05, .05, .015), enamel({ color: INK })), mesh(slab(.07, .07, .02, .02, .005), new THREE.MeshBasicMaterial({ color: '#fff' }), .075, .075, .028));
    p.home = V((x - 12) * S, (12 - y) * S, .24); p.tile = y * N + x; g.add(p); return p;
  });

  const due = new Float64Array(N * N).fill(Infinity), shown = new Float32Array(N * N).fill(-1), o = new THREE.Object3D(), gold = new THREE.Color('#ffc65c'), red = new THREE.Color(RED), eye = V(0, 0, 0);
  // Turns every tile within reach of (u, v), counted in tiles, and says how much of the code has been turned.
  g.turn = (u, v, reach, now, delay = 0) => {
    for (let i = 0; i < N * N; i++) { const d = Math.hypot(i % N + .5 - u * N, (i / N | 0) + .5 - v * N); if (d < reach) due[i] = Math.min(due[i], now + d * delay); }
    return due.filter((d) => d < Infinity).length / due.length;
  };
  g.reset = () => due.fill(Infinity);
  g.say = (words) => { back = words; sheet.paint(); };
  g.light = gold.clone(); // gold while it lies to you, red once you have seen the back
  g.tick = (time, you) => {
    blades.forEach((b, i) => { b.rotation.y = time * (i ? -1.6 : 1.4); });
    let sum = 0, moved = false;
    for (let i = 0; i < N * N; i++) {
      const k = Math.min(1, Math.max(0, (time - due[i]) / .5)); sum += k; if (k === shown[i]) continue;
      shown[i] = k; moved = true;
      o.position.set((i % N - 12) * S, (12 - (i / N | 0)) * S, .185 + Math.sin(k * PI) * .2); o.rotation.x = k * k * (3 - 2 * k) * PI; o.updateMatrix(); tiles.setMatrixAt(i, o.matrix);
    }
    if (moved) { const seen = sum / due.length; tiles.instanceMatrix.needsUpdate = true; glow.material.color.copy(g.light.copy(gold).lerp(red, seen)); glow.material.opacity = .34 + .26 * seen; }
    g.worldToLocal(eye.copy(you));
    for (const p of pupils) { p.position.copy(p.home); p.position.x += Math.max(-.045, Math.min(.045, (eye.x - p.home.x) * .02)); p.position.y += Math.max(-.045, Math.min(.045, (eye.y - p.home.y) * .02)); p.scale.setScalar(Math.max(.001, 1 - shown[p.tile] * 2)); }
  };
  return g;
}

/* ---------- the third lure: a voice on the phone ---------- */

// The last stretch of the line is a phone cord. It hangs down from its origin.
export function cord(length, mat) {
  const curl = Object.assign(new THREE.Curve(), { getPoint: (k, p = V(0, 0, 0)) => { const a = k * length * 5 * PI * 2, r = .17 * Math.min(1, k * 14, (1 - k) * 14); return p.set(Math.cos(a) * r, -k * length, Math.sin(a) * r); } });
  return mesh(new THREE.TubeGeometry(curl, Math.round(length * 75), .034, 6), mat);
}

// A phone handset with an OTP for teeth. Roll the six digits over and they say what the OTP does.
export function caller([digits, letters]) {
  const MINT = '#a5d8cb', R = .5, W = .5, N = 8, mint = enamel({ color: MINT }), dark = enamel({ color: '#5f9d92' });
  const handset = group(mesh(tube([[-1.36, -.12, 0], [-1.05, .2, 0], [-.4, .33, 0], [.4, .33, 0], [1.05, .2, 0], [1.36, -.12, 0]], .21, 48), mint), mesh(new THREE.TorusGeometry(.1, .025, 10, 24), steel(), 0, .62, 0));
  const eyes = [-1, 1].map((s) => {
    const cup = group(mesh(new THREE.CylinderGeometry(.33, .47, .42, 40), mint), mesh(new THREE.CylinderGeometry(.49, .46, .12, 40), dark, 0, -.26, 0)), [e, lid] = peeper(s, s * 1.36, -.2, .5, '#5f9d92');
    cup.position.set(s * 1.36, -.28, 0); handset.add(cup, e, lid); return e;
  });

  const mouth = group(mesh(slab(3.86, 1.16, .5, .3, .08), mint), mesh(slab(3.62, .94, .52, .16, .02), matte(INK)));
  const drums = [...digits].map((digit, i) => {
    const map = tex(1024, 164, (g, w, h) => { // unrolled: across is around the drum, so everything is drawn on its side
      g.fillStyle = PALE; g.fillRect(0, 0, w, h); g.fillStyle = '#bf3621'; g.fillRect(w * .27, 0, w * .46, h);
      for (let k = 0; k <= N; k++) {
        const say = k % N === 0 ? digit : k === N / 2 ? letters[i] : k === 1 || k === N - 1 ? String((+digit + k) % 10) : ''; if (!say) continue;
        g.save(); g.translate(w * k / N, h / 2); g.rotate(-PI / 2); text(g, say, 0, 0, h * .92, 150, { weight: 700, color: k === N / 2 ? '#fff' : INK, align: 'center' }); g.restore();
      }
    });
    const side = matte('#e9dcc0'), d = mesh(new THREE.CylinderGeometry(R, R, W, 48).rotateZ(-PI / 2), [matte('#fff', { map, emissive: '#fff', emissiveMap: map, emissiveIntensity: .6 }), side, side], (i - 2.5) * (W + .05) + (i > 2 ? .08 : -.08), 0, .02);
    mouth.add(d); return d;
  });
  mouth.userData = { w: 3.5, h: .9 };

  const glow = halo(11), rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 6, 72), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); r.position.z = -.7; return r; });
  const g = group(glow, ...rings, handset, mouth, ...[-1.36, 1.36].map((x) => { const c = chain(3); c.position.set(x, -.62, 0); return c; }));
  g.own = mouth;

  const due = Array(6).fill(Infinity), cold = new THREE.Color('#9fffe6'), red = new THREE.Color(RED);
  // Rolls the drum under u, or all of them, and says how much of the OTP has been rolled.
  g.turn = (u, v, reach, now, delay = 0) => {
    due.forEach((d, i) => { const far = Math.abs(i + .5 - u * 6); if (far < .5 || reach === Infinity) due[i] = Math.min(d, now + far * delay * 4); });
    return due.filter((d) => d < Infinity).length / 6;
  };
  g.reset = () => due.fill(Infinity);
  g.say = (words) => { [digits, letters] = words; for (const d of drums) d.material[0].map.paint(); };
  g.light = cold.clone();
  g.tick = (time, you, calm) => {
    let seen = 0;
    drums.forEach((d, i) => { const k = Math.min(1, Math.max(0, (time - due[i]) / .8)); seen += k / 6; d.rotation.x = (1 - (1 - k) ** 3) * -PI * 3; });
    const beat = time % 2.6, on = calm ? 0 : (beat < .45 || beat > .65 && beat < 1.1 ? 1 : 0) * (1 - seen); g.loud = on; // ring ring, and a rest
    handset.rotation.z = Math.sin(time * 46) * .028 * on; mouth.position.y = -1.34 - Math.abs(Math.sin(time * 17)) * .07 * on;
    g.light.copy(cold).lerp(red, seen); glow.material.color.copy(g.light); glow.material.opacity = .3 + .12 * on + .25 * seen;
    rings.forEach((r, i) => { const k = (calm ? .3 : time / 2.6) + i * .22, f = k % 1; r.scale.setScalar(1.5 + f * 2.6); r.material.color.copy(g.light); r.material.opacity = (1 - f) * .34 * (1 - seen); });
    eyes.forEach((e) => e.lookAt(you.x, you.y, you.z + 2.2));
  };
  return g;
}

/* ---------- the fourth lure: a job that is not there ---------- */

// A briefcase with an offer letter on its lid. Undo both latches and the lid drops like a jaw, with nothing behind it but teeth.
export function jobCase([[title, ...small], back]) {
  const W = 2.7, H = 1.8, D = .4, blue = enamel({ color: '#5180d0' }), trim = enamel({ color: '#2f4a80' }), brass = enamel({ color: GOLD }), print = { clearcoat: 0, roughness: 1 }, bone = enamel({ color: PALE });
  const rim = rr(W - .06, H - .06, .2); rim.holes.push(rr(W - .28, H - .28, .12));
  const wall = new THREE.ExtrudeGeometry(rim, { depth: D - .06, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, .03);
  const half = () => group(mesh(wall, blue), mesh(slab(W - .1, H - .1, .06, .18, .02), blue, 0, 0, D - .05)); // open towards the seam, at z 0
  const teeth = (y, z) => {
    const m = new THREE.InstancedMesh(new THREE.ConeGeometry(.085, .25, 12).rotateX(PI), bone, 11), at = new THREE.Matrix4();
    for (let i = 0; i < 11; i++) m.setMatrixAt(i, at.makeTranslation((i - 5) * .215, 0, 0));
    m.castShadow = m.receiveShadow = true; m.position.set(0, y, z); return m;
  };

  const shell = half(); shell.rotation.y = PI;
  const inside = face(W - .28, H - .28, .12, printed(W - .28, H - .28, .12, '#bf3621', (g, w, h) => back.forEach((line, i) => text(g, line, w / 2, h * [.36, .68][i], w * .9, [.34, .66][i] * PX, { weight: 700, color: '#fff', align: 'center' }))), { ...print, emissiveIntensity: .6 });
  inside.position.z = .09 - D;
  const eyes = [-1, 1].map((s) => { const [e, lid] = peeper(s, s * .82, H / 2 + .25, -.14, '#2f4a80'); return [e, lid]; });

  const letter = face(2.1, 1.2, .04, printed(2.1, 1.2, .04, '#fffdf6', (g, w, h) => {
    text(g, title, w / 2, h * .27, w * .9, .42 * PX, { weight: 700, align: 'center' });
    g.fillStyle = GOLD; g.fillRect(w * .3, h * .465, w * .4, .02 * PX);
    small.forEach((line, i) => text(g, line, w / 2, h * (.62 + i * .245), w * .9, .245 * PX, { align: 'center' }));
  }), print);
  letter.position.set(0, -.13, D + .012); letter.rotation.z = -.015;
  const flaps = [-1, 1].map((s) => { const f = group(mesh(slab(.2, .24, .05, .05, .015), brass, 0, -.1, 0)); f.position.set(s * .92, H / 2 - .1, D + .06); return f; });
  const bite = teeth(H / 2 - .2, -.02), lower = mesh(slab(W - .28, H - .28, .02, .12, .005), matte('#bf3621', { emissive: '#bf3621', emissiveIntensity: .4 }), 0, 0, D - .1);
  bite.rotation.x = PI / 2;
  const lid = group(half(), lower, letter, bite, ...flaps, ...[-1, 1].map((s) => mesh(slab(.32, .2, .05, .05, .015), brass, s * .92, H / 2 - .17, D + .01))), jaw = group(lid);
  lid.position.y = H / 2; jaw.position.y = -H / 2; jaw.traverse((o) => { o.castShadow = false; }); // once open, it would darken the message

  const glow = halo(12), g = group(glow, shell, inside, teeth(H / 2 - .25, -.1), jaw, ...eyes.flat(),
    mesh(tube([[-.36, -.04, 0], [-.36, .2, 0], [-.22, .33, 0], [.22, .33, 0], [.36, .2, 0], [.36, -.04, 0]], .055), trim, 0, H / 2, -.08), mesh(new THREE.TorusGeometry(.1, .025, 10, 24), steel(), 0, H / 2 + .43, -.04));
  g.userData = { w: W, h: H };

  const due = [Infinity, Infinity], gold = new THREE.Color('#ffc65c'), red = new THREE.Color(RED);
  // Undoes the latch you pass over, or both, and says whether the case is free to open.
  g.turn = (u, v, reach, now, delay = 0) => {
    due.forEach((d, i) => { if (reach === Infinity || Math.abs(u - [.16, .84][i]) < .14) due[i] = Math.min(d, now + i * delay * 5); });
    return due.every((d) => d < Infinity) ? 1 : 0;
  };
  g.reset = () => due.fill(Infinity);
  g.say = (words) => { [[title, ...small], back] = words; for (const f of [inside, letter]) f.material.map.paint(); };
  g.light = gold.clone();
  g.tick = (time, you, calm) => {
    const past = (from, sec) => Math.min(1, Math.max(0, (time - from) / sec));
    flaps.forEach((f, i) => { f.rotation.x = -2.5 * past(due[i], .14); });
    const k = past(Math.max(...due) + .15, .9), open = 1 - Math.abs(Math.cos(k * PI * 2.5)) * (1 - k) ** 3; // falls, and bounces twice
    jaw.rotation.x = open * 1.6 + (calm ? 0 : (1 - open) * (.03 + Math.sin(time * 2.2) * .03)); // shut, it breathes
    glow.material.color.copy(g.light.copy(gold).lerp(red, open)); glow.material.opacity = .3 + .26 * open;
    for (const [e] of eyes) e.lookAt(you.x, you.y, you.z + 2.2);
  };
  return g;
}

/* ---------- the last lure: a voice you love, copied ---------- */

// A cassette with eyes for reels. The bars of the voice are on slats, like an old billboard: slide across and they turn to show what it is.
export function cassette([label, back]) {
  const W = 3, H = 2.3, N = 20, S = .128, TALL = .76, pink = enamel({ color: '#eaa0a6' }), trim = enamel({ color: '#8f4658' }), ivory = enamel({ color: PALE });
  const paper = face(W - .36, 1.2, .12, printed(W - .36, 1.2, .12, CREAM, (g, w, h) => {
    [[.36, TEAL], [.48, GOLD], [.6, '#e0884a']].forEach(([y, color]) => { g.fillStyle = color; g.fillRect(0, h * y, w, h * .12); });
    g.fillStyle = INK; g.beginPath(); g.roundRect(w * .12, h * .32, w * .76, h * .56, h * .28); g.fill();
    text(g, label, w / 2, h * .17, w * .9, .29 * PX, { weight: 700, align: 'center' });
  }), { clearcoat: 0, roughness: 1 });
  paper.position.set(0, .45, .262);

  const reels = [-1, 1].map((s) => { const r = group(mesh(new THREE.TorusGeometry(.31, .04, 10, 36), ivory), ...Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4, c = mesh(new THREE.BoxGeometry(.09, .09, .06), ivory, Math.cos(a) * .36, Math.sin(a) * .36, 0); c.rotation.z = a; return c; })); r.position.set(s * .7, .3, .3); return r; });
  const eyes = [-1, 1].map((s) => peeper(s, s * .7, .3, .33, '#8f4658'));

  const rim = rr(N * S + .16, TALL + .14, .1); rim.holes.push(rr(N * S + .03, TALL + .03, .04));
  const sheet = tex(N * S * PX * 2, TALL * PX, (g, w, h) => { // left half: the fronts of the slats, right half: their backs
    g.fillStyle = INK; g.fillRect(0, 0, w / 2, h); g.fillStyle = '#bf3621'; g.fillRect(w / 2, 0, w / 2, h);
    text(g, back, w * .75, h / 2, w * .45, .7 * PX, { weight: 700, color: '#fff', align: 'center' });
  });
  const paint = matte('#fff', { map: sheet, emissive: '#fff', emissiveMap: sheet, emissiveIntensity: .6 }), sound = new THREE.MeshBasicMaterial({ color: '#ffd9c4' }), bar = new THREE.BoxGeometry(.07, 1, .02);
  const slats = Array.from({ length: N }, (_, i) => {
    const geo = new THREE.BoxGeometry(S - .008, TALL, .04), uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, k >> 2 === 5 ? .5 + (i + uv.getX(k)) / N / 2 : .25); // 5 is the back
    const s = mesh(geo, paint, (i - (N - 1) / 2) * S, 0, .36), b = new THREE.Mesh(bar, sound); b.position.z = .03; s.castShadow = false; s.add(b); return s;
  });
  const voice = group(mesh(new THREE.ExtrudeGeometry(rim, { depth: .13, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 8 }), trim, 0, 0, .25), mesh(slab(N * S + .06, TALL + .06, .03, .05, .005), matte(INK), 0, 0, .26), ...slats);
  voice.position.y = -.63; voice.userData = { w: N * S, h: TALL };

  const glow = halo(12), g = group(glow, mesh(slab(W, H, .5, .24, .06), pink), paper, ...reels, ...eyes.flat(), voice, mesh(new THREE.TorusGeometry(.1, .025, 10, 24), steel(), 0, H / 2 + .1, 0));
  g.own = voice;

  const due = Array(N).fill(Infinity), warm = new THREE.Color('#ff9478'), red = new THREE.Color(RED);
  // Turns the slats near u, or all of them, and says how much of the voice has been turned.
  g.turn = (u, v, reach, now, delay = 0) => {
    due.forEach((d, i) => { const far = Math.abs(i + .5 - u * N); if (far < 1.6 || reach === Infinity) due[i] = Math.min(d, now + far * delay); });
    return due.filter((d) => d < Infinity).length / N;
  };
  g.reset = () => due.fill(Infinity);
  g.say = (words) => { [label, back] = words; paper.material.map.paint(); sheet.paint(); };
  g.light = warm.clone();
  g.tick = (time, you, calm) => {
    const at = calm ? 1 : time, loud = .3 + .7 * Math.abs(Math.sin(at * 2.3) * Math.sin(at * .9 + 1)); // it speaks in bursts, like someone crying
    let seen = 0;
    slats.forEach((s, i) => {
      const k = Math.min(1, Math.max(0, (time - due[i]) / .5)); seen += k / N; s.rotation.y = k * k * (3 - 2 * k) * PI;
      s.children[0].scale.y = .06 + .6 * loud * Math.abs(Math.sin(i * 1.3 + at * 7) * Math.sin(i * .55 + at * 3)) ** .6 * Math.sin((i + .5) / N * PI);
    });
    g.loud = loud * (1 - seen);
    reels.forEach((r) => { r.rotation.z = calm ? 0 : -time * 1.1; });
    g.light.copy(warm).lerp(red, seen); glow.material.color.copy(g.light); glow.material.opacity = .24 + (calm ? 0 : .08 * loud) + .26 * seen;
    for (const [e] of eyes) e.lookAt(you.x, you.y, you.z + 2.2);
  };
  return g;
}

/* ---------- you, the tin fish ---------- */

export function tinFish() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 40, 28), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slim = x < 0 ? 1 + x * .38 : 1 - x * x * .1;
    uv.setXY(i, (x + 1) / 2, (y + 1) / 2);
    p.setXYZ(i, x * .62, y * .37 * slim, z * .21 * slim);
  }
  geo.computeVertexNormals();
  const paint = tex(1024, 512, (c, W, H) => {
    const s = c.createLinearGradient(0, 0, 0, H);
    s.addColorStop(0, TEAL); s.addColorStop(.24, TEAL); s.addColorStop(.27, GOLD); s.addColorStop(.62, GOLD); s.addColorStop(.72, CREAM); s.addColorStop(1, CREAM);
    c.fillStyle = s; c.fillRect(0, 0, W, H);
    c.lineWidth = 6; c.strokeStyle = 'rgba(168,92,16,.55)';
    for (let r = 0; r < 6; r++) for (let x = 0; x < 11; x++) { c.beginPath(); c.arc(130 + x * 52 + r % 2 * 26, 150 + r * 36, 26, -PI / 2, PI / 2); c.stroke(); }
    c.fillStyle = GOLD; c.beginPath(); c.moveTo(760, 138); c.quadraticCurveTo(690, 260, 770, 372); c.lineTo(W, 372); c.lineTo(W, 138); c.fill();
    c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(760, 120); c.quadraticCurveTo(690, 260, 770, 385); c.stroke();
    c.fillStyle = 'rgba(229,110,60,.55)'; c.beginPath(); c.arc(835, 330, 34, 0, 7); c.fill();
  });
  g.add(mesh(geo, enamel({ map: paint, emissive: '#fff', emissiveMap: paint, emissiveIntensity: .12 })));
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.SphereGeometry(.095, 20, 16), enamel({ color: '#fffdf6' }), .34, .1, s * .145));
    g.add(mesh(new THREE.SphereGeometry(.056, 18, 14), enamel({ color: '#0b0f0f' }), .36, .1, s * .2));
  }
  const lips = mesh(new THREE.TorusGeometry(.05, .024, 10, 20), enamel({ color: CREAM }), .605, -.03, 0); lips.rotation.y = PI / 2; g.add(lips);

  const fin = (pts, color) => {
    const s = new THREE.Shape(); s.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i += 2) s.quadraticCurveTo(...pts[i], ...pts[i + 1]);
    return mesh(new THREE.ExtrudeGeometry(s, { depth: .015, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 }).translate(0, 0, -.0075), enamel({ color }));
  };
  const dorsal = fin([[-.3, 0], [-.22, .3], [.02, .2], [.16, .14], [.2, 0], [0, .05], [-.3, 0]], CREAM); dorsal.position.set(0, .31, 0); g.add(dorsal);
  g.tail = group(fin([[0, .05], [-.2, .12], [-.44, .36], [-.3, .02], [-.44, -.34], [-.2, -.12], [0, -.05], [.02, 0], [0, .05]], CREAM), mesh(new THREE.CylinderGeometry(.03, .03, .2, 12), steel({ color: '#d9a441' })));
  g.tail.position.x = -.56; g.add(g.tail);
  g.fins = [-1, 1].map((s) => { const f = fin([[0, 0], [-.1, .1], [-.3, .04], [-.3, -.1], [-.2, -.14], [-.06, -.1], [0, 0]], CREAM); f.position.set(.12, -.08, s * .19); f.rotation.set(s * .5, s * .5, 0); g.add(f); return f; });
  g.traverse((o) => { o.frustumCulled = false; });
  return g;
}

/* ---------- things on the ice ---------- */

export const PHONE = { w: 2.2, h: 4.6, r: .36 };

export function phoneFrame() {
  const ring = rr(PHONE.w + .22, PHONE.h + .22, PHONE.r + .1); ring.holes.push(rr(PHONE.w, PHONE.h, PHONE.r));
  const wall = rr(PHONE.w + .1, PHONE.h + .1, PHONE.r + .05); wall.holes.push(rr(PHONE.w, PHONE.h, PHONE.r));
  const g = group(
    mesh(new THREE.ExtrudeGeometry(ring, { depth: .1, bevelSize: .03, bevelThickness: .03, bevelSegments: 4, curveSegments: 16 }), enamel({ color: '#161b1d', roughness: .3, metalness: .3 })),
    mesh(new THREE.ExtrudeGeometry(wall, { depth: 1.6, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -1.6), matte('#8fc3cb', { roughness: .4 })),
  );
  g.rotation.x = -PI / 2;
  g.add(mesh(slab(.5, .13, .06, .06, .02), enamel({ color: '#0b0e0f' }), 0, PHONE.h / 2 - .22, .02));
  g.add(mesh(slab(.06, .5, .1, .03, .02), enamel({ color: '#161b1d' }), PHONE.w / 2 + .15, .7, .04));
  return g;
}

// App icons as chips of ice floating on the screen.
export function chips() {
  const glyphs = [
    (c) => { c.beginPath(); c.roundRect(42, 48, 116, 82, 30); c.moveTo(62, 118); c.lineTo(54, 158); c.lineTo(100, 126); c.fill(); },
    (c) => { c.beginPath(); c.roundRect(40, 62, 120, 84, 18); c.roundRect(76, 46, 48, 30, 10); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(100, 104, 27, 0, 7); c.fill(); },
    (c) => { c.beginPath(); c.arc(100, 84, 40, PI * .9, PI * 2.1); c.lineTo(100, 164); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(100, 82, 15, 0, 7); c.fill(); },
    (c) => { c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.arc(100, 100, 50, 0, 7); c.moveTo(100, 70); c.lineTo(100, 102); c.lineTo(122, 112); c.stroke(); },
  ];
  return [[-.5, 1.1], [.55, 1.35], [.62, .35], [-.62, -1.6]].map(([x, z], i) => {
    const map = tex(200, 200, (c, W, H) => {
      const ink = document.createElement('canvas'); ink.width = ink.height = 200; const k = ink.getContext('2d'); k.fillStyle = k.strokeStyle = '#1b5c5e'; glyphs[i](k);
      c.fillStyle = '#eaf6f6'; c.fillRect(0, 0, W, H); c.drawImage(ink, 0, 0);
    });
    const f = face(.5, .5, .13, map, { emissiveIntensity: 0 }); f.position.z = .061;
    const g = group(mesh(slab(.54, .54, .12, .15, .04), enamel({ color: '#dcf0f1', roughness: .25 })), f);
    if (!i) {
      const badge = face(.24, .24, .119, tex(96, 96, (c) => { c.fillStyle = RED; c.fillRect(0, 0, 96, 96); text(c, '1', 48, 48, 90, 66, { weight: 700, color: '#fff', align: 'center' }); }), { emissiveIntensity: .1 });
      badge.position.set(.23, .23, .09); g.add(badge);
    }
    g.rotation.set(-PI / 2, 0, (i - 1.5) * .16); g.position.set(x, -.1, z);
    return g;
  });
}

// The stool, still warm: whoever sits here works with a headset on.
export function stool() {
  const g = new THREE.Group(), wood = matte('#a8733f', { roughness: .6 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * PI * 2 + .4, leg = mesh(new THREE.CylinderGeometry(.05, .045, 1.2, 12), wood, Math.cos(a) * .24, .44, Math.sin(a) * .24);
    leg.quaternion.setFromUnitVectors(V(0, 1, 0), V(Math.cos(a) * -.42, 1, Math.sin(a) * -.42).normalize()); g.add(leg);
  }
  const seat = mesh(new THREE.SphereGeometry(.62, 40, 12, 0, PI * 2, PI * .5, PI * .5).scale(1, .22, 1), matte(RED, { side: THREE.DoubleSide }), 0, 1.16, 0);
  g.add(seat, mesh(new THREE.TorusGeometry(.61, .035, 10, 48).rotateX(PI / 2), wood, 0, 1.16, 0));
  const black = enamel({ color: '#1b2022', roughness: .5 }), foam = matte('#3a4245');
  const set = group(mesh(new THREE.TorusGeometry(.34, .035, 12, 40, PI), black), mesh(tube([[-.34, -.05, .06], [-.36, -.2, .25], [-.2, -.26, .44]], .016, 20), black), mesh(new THREE.SphereGeometry(.05, 14, 10), foam, -.2, -.26, .45));
  for (const s of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(.15, .15, .09, 28).rotateZ(PI / 2), black, s * .35, -.05, 0), pad = mesh(new THREE.TorusGeometry(.1, .05, 12, 28).rotateY(PI / 2), foam, s * .29, -.05, 0);
    set.add(cup, pad);
  }
  set.position.set(.02, 1.2, .05); set.rotation.set(-1.25, .1, .5); g.add(set);
  return g;
}

export const ROD_TIP = [-.1, 2.75, .75];
export function rod(base) {
  const [bx, by, bz] = base, [tx, ty, tz] = ROD_TIP;
  const at = (k, lift) => [bx + (tx - bx) * k, by + (ty - by) * k + lift, bz + (tz - bz) * k];
  const g = group(
    mesh(tube([at(0, 0), at(.35, .16), at(.7, .2), at(1, 0)], .028, 50), enamel({ color: '#23302f' })),
    mesh(tube([at(-.16, -.09), at(-.05, -.02), at(.1, .05)], .075, 20), matte('#d3a06a')),
  );
  for (const k of [.4, .7, 1]) g.add(mesh(new THREE.TorusGeometry(.05, .012, 8, 18), steel(), ...at(k, k === 1 ? 0 : .13)));
  const reel = group(mesh(new THREE.CylinderGeometry(.2, .2, .13, 32), enamel({ color: RED })), mesh(new THREE.TorusGeometry(.2, .03, 10, 36).rotateX(PI / 2), steel(), 0, .07, 0), mesh(new THREE.TorusGeometry(.2, .03, 10, 36).rotateX(PI / 2), steel(), 0, -.07, 0), mesh(tube([[0, .08, 0], [.13, .13, 0], [.14, .24, 0]], .02, 12), steel()));
  reel.position.set(...at(.14, -.16)); reel.rotation.set(1.3, 0, .5); g.add(reel);
  const stick = matte('#6f4a2b'), fork = at(.2, 0);
  g.add(mesh(tube([[fork[0], -.3, fork[2]], [fork[0], fork[1] - .22, fork[2]], [fork[0] - .02, fork[1] + .18, fork[2] - .16]], .045, 20), stick), mesh(tube([[fork[0], fork[1] - .24, fork[2]], [fork[0] + .03, fork[1] - .02, fork[2] + .12], [fork[0] + .02, fork[1] + .16, fork[2] + .17]], .038, 16), stick));
  return g;
}

/* ---------- snow, with the title dug into it ---------- */

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const X = Math.floor(x), Z = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - X), v = s(z - Z);
  return (hash(X, Z) * (1 - u) + hash(X + 1, Z) * u) * (1 - v) + (hash(X, Z + 1) * (1 - u) + hash(X + 1, Z + 1) * u) * v - .5;
}
const smooth = THREE.MathUtils.smoothstep;
const phoneDist = (x, z) => { const qx = Math.abs(x) - PHONE.w / 2 + PHONE.r, qz = Math.abs(z) - PHONE.h / 2 + PHONE.r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - PHONE.r; };
const drift = (x, z, detail = 0) => {
  const far = Math.hypot(x, z);
  return (noise(x * .28 + 9, z * .28) * .55 + noise(x * .9, z * .9 + 4) * .12 * detail) * smooth(phoneDist(x, z), .1, 3) + noise(x * .07, z * .07) * 5 * smooth(far, 14, 45);
};

function blur(src, w, h, r) {
  let a = src;
  for (let pass = 0; pass < 2; pass++) for (const [n, m, sn, sm] of [[w, h, 1, w], [h, w, w, 1]]) {
    const b = new Float32Array(a.length);
    for (let j = 0; j < m; j++) { let sum = 0; for (let i = -r; i < n + r; i++) { if (i + r < n) sum += a[j * sm + (i + r) * sn]; if (i - r - 1 >= 0) sum -= a[j * sm + (i - r - 1) * sn]; if (i >= 0 && i < n) b[j * sm + i * sn] = sum / (2 * r + 1); } }
    a = b;
  }
  return a;
}

const AREA = { x: -8, z: -8, w: 16, d: 13 };
export function snow(title, low) {
  const P = 48, W = AREA.w * P, H = AREA.d * P;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.setTransform(P, 0, 0, P, -AREA.x * P, -AREA.z * P);
  if ('fontStretch' in g) g.fontStretch = 'expanded';
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.textAlign = title.align; g.font = `700 ${title.size}px "Anek Latin", sans-serif`;
  title.lines.forEach((l, i) => g.fillText(l, title.x, title.z + (i - 1) * title.size * title.lead));
  // boot prints, walking away from the stool
  for (let i = 0; i < 9; i++) {
    g.save(); g.translate(3.1 + i * .42 + (i % 2) * .34, -3.6 - i * .5 + (i % 2) * .22); g.rotate(.7); g.globalAlpha = .75;
    g.beginPath(); g.ellipse(0, -.14, .13, .2, 0, 0, 7); g.ellipse(0, .2, .1, .11, 0, 0, 7); g.fill(); g.restore();
  }
  const px = g.getImageData(0, 0, W, H).data, mask = new Float32Array(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4] / 255;
  const cut = blur(mask, W, H, 2), lip = blur(mask, W, H, 6);
  const dug = (x, z) => {
    const fx = (x - AREA.x) * P, fz = (z - AREA.z) * P, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return 0;
    const u = fx - i, v = fz - j, k = j * W + i, mix = (m) => (m[k] * (1 - u) + m[k + 1] * u) * (1 - v) + (m[k + W] * (1 - u) + m[k + W + 1] * u) * v;
    const c = mix(cut); return -.34 * c + .2 * Math.max(0, mix(lip) - c);
  };
  const height = (x, z) => {
    const d = phoneDist(x, z);
    if (d < .1) return -1.2;
    // the fine detail fades out before the edge, where the plain snow takes over
    const fine = smooth(Math.min(x - AREA.x, AREA.x + AREA.w - x, z - AREA.z, AREA.z + AREA.d - z), .3, 4);
    return drift(x, z, fine) + .1 * Math.exp(-(((d - .3) / .17) ** 2)) + dug(x, z) + noise(x * 5, z * 5) * .018 * fine;
  };
  const bump = tex(256, 256, (k) => { const im = k.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 150 + rnd() * 105; im.data.set([v, v, v, 255], i * 4); } k.putImageData(im, 0, 0); });
  bump.colorSpace = THREE.NoColorSpace; bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  const sheet = (w, d, cx, cz, nx, nz, f, rep) => {
    const geo = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-PI / 2).translate(cx, 0, cz), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i)));
    geo.computeVertexNormals();
    const b = bump.clone(); b.repeat.set(w * rep, d * rep);
    const m = mesh(geo, new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: .82, bumpMap: b, bumpScale: .6 })); return m;
  };
  const step = low ? .05 : .031;
  const near = sheet(AREA.w, AREA.d, AREA.x + AREA.w / 2, AREA.z + AREA.d / 2, Math.round(AREA.w / step), Math.round(AREA.d / step), height, .5);
  const inside = (x, z) => x > AREA.x + 1 && x < AREA.x + AREA.w - 1 && z > AREA.z + 1 && z < AREA.z + AREA.d - 1;
  const far = sheet(170, 170, 0, 0, 170, 170, (x, z) => drift(x, z) - (inside(x, z) ? 1.5 : .03), .5);
  return group(near, far);
}

export function spruces(n) {
  const g = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 3.4, 7).translate(0, 1.7, 0), matte('#5f8583'), n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = -1.65 + rnd() * 5, r = 34 + rnd() * 22, // none on the left, where the words go
      s = .45 + rnd() * .7, x = Math.cos(a) * r, z = Math.sin(a) * r;
    o.position.set(x, drift(x, z) - .4, z); o.scale.set(s, s * (1 + rnd() * .5), s); o.updateMatrix(); g.setMatrixAt(i, o.matrix);
  }
  return g;
}

/* ---------- water and light ---------- */

// A tileable sum of waves, as a normal map.
export function ripples(size = 256, count = 14) {
  const waves = Array.from({ length: count }, () => [Math.round(rnd() * 12 - 6), Math.round(rnd() * 12 - 6), rnd() * 7, .4 + rnd()]);
  const t = tex(size, size, (g) => {
    const im = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let dx = 0, dy = 0;
      for (const [a, b, ph, amp] of waves) { const s = Math.cos((a * x + b * y) / size * PI * 2 + ph) * amp / count; dx += a * s; dy += b * s; }
      im.data.set([128 + dx * 60, 128 + dy * 60, 255, 255], (y * size + x) * 4);
    }
    g.putImageData(im, 0, 0);
  });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// The light a phone-shaped hole throws down into the sea.
export function shaft(depth) {
  const g = new THREE.Group(), N = 72, M = 14, out = rr(PHONE.w * 1.5, PHONE.h * 1.5, PHONE.r * 1.5).getSpacedPoints(N);
  for (const [k, power] of [[1, .016], [.78, .018], [.55, .02], [.3, .022]]) {
    const pos = [], col = [], idx = [], streak = Array.from({ length: N + 1 }, (_, i) => .35 + .65 * Math.abs(Math.sin(i * .9 + k * 9) * Math.sin(i * .37 + k * 5)));
    for (let j = 0; j <= M; j++) { const v = j / M, s = k * (1 + v * 2.6); for (let i = 0; i <= N; i++) { const p = out[i % N]; pos.push(p.x * s, -v * depth, p.y * s); const a = power * (1 - v) ** 1.15 * streak[i % N]; col.push(a * .7, a * 1.1, a * 1.12); } }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true })));
  }
  return g;
}

export function dome(top, mid, low, radius = 90) {
  const geo = new THREE.SphereGeometry(radius, 24, 32), p = geo.attributes.position, col = [], a = new THREE.Color(top), b = new THREE.Color(mid), c = new THREE.Color(low), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / radius; k.copy(b).lerp(y > 0 ? a : c, Math.min(1, Math.abs(y) * 1.6)); col.push(k.r, k.g, k.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; m.frustumCulled = false;
  return m;
}

export function dust(n, spread, size, ring) {
  const pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) pos.set([(rnd() - .5) * spread[0], (rnd() - .5) * spread[1], (rnd() - .5) * spread[2]], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const map = tex(64, 64, (g) => {
    const s = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    if (ring) { s.addColorStop(0, 'rgba(255,255,255,.12)'); s.addColorStop(.72, 'rgba(255,255,255,.2)'); s.addColorStop(.88, 'rgba(255,255,255,.95)'); s.addColorStop(1, 'rgba(255,255,255,0)'); } else { s.addColorStop(0, '#fff'); s.addColorStop(1, 'rgba(255,255,255,0)'); }
    g.fillStyle = s; g.fillRect(0, 0, 64, 64);
    if (ring) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(23, 21, 5, 0, 7); g.fill(); }
  });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map, size, transparent: true, depthWrite: false, color: '#cfeee6', opacity: ring ? .9 : .55 })); pts.frustumCulled = false;
  return pts;
}

// The window of light in the ice, seen from below.
export function skylight() {
  const g = new THREE.Group();
  const ice = mesh(new THREE.PlaneGeometry(120, 120).rotateX(PI / 2), new THREE.MeshBasicMaterial({ map: tex(512, 512, (c) => {
    const s = c.createRadialGradient(256, 256, 4, 256, 256, 250); s.addColorStop(0, '#9fe0d6'); s.addColorStop(.09, '#4fa79f'); s.addColorStop(.25, '#1c625d'); s.addColorStop(1, '#0a2b2a'); c.fillStyle = s; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = 'rgba(200,245,238,.12)'; for (let i = 0; i < 40; i++) { c.lineWidth = rnd() * 1.4; let x = rnd() * 512, y = rnd() * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 6; k++) c.lineTo(x += (rnd() - .5) * 70, y += (rnd() - .5) * 70); c.stroke(); }
    const fade = c.createRadialGradient(256, 256, 90, 256, 256, 252); fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); // no edge to see from deep down
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = fade; c.fillRect(0, 0, 512, 512);
  }), transparent: true, depthWrite: false }));
  ice.renderOrder = -1; ice.castShadow = false; ice.position.y = .05; g.add(ice);
  const w = PHONE.w * 1.5, h = PHONE.h * 1.5, pane = face(w, h, PHONE.r * 1.5, tex(256, 536, (c, W, H) => {
    const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#ffffff'); s.addColorStop(1, '#d6fbf2'); c.fillStyle = s; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(70,150,145,.55)'; for (const [x, z] of [[-.5, 1.1], [.55, 1.35], [.62, .35], [-.62, -1.6]]) { c.beginPath(); c.roundRect((x / PHONE.w + .5) * W - 30, (z / PHONE.h + .5) * H - 30, 60, 60, 16); c.fill(); }
  }));
  pane.material = new THREE.MeshBasicMaterial({ map: pane.material.map, side: THREE.DoubleSide, fog: false }); pane.castShadow = false; pane.rotation.x = PI / 2; g.add(pane);
  return g;
}

// Reflections for glossy paint: a dark room with one phone-shaped window.
export function glossRoom(renderer, sky, floor, windowPower, warm) {
  const s = new THREE.Scene(); s.add(dome(sky, floor, floor, 20));
  const lamp = (w, h, color, power, x, y, z) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(rr(w, h, w * .16)), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(5, 10, '#f2fffb', windowPower, 2, 11, 5); lamp(3, 8, warm, windowPower * .35, -12, 2, 5);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
}
