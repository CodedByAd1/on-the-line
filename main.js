import * as THREE from './vendor/three.module.min.js';
import * as M from './models.js';
import { WORDS, start, next } from './rig.js';
import { sound } from './sound.js';

const $ = (s) => document.querySelector(s), body = document.body;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const low = Math.min(innerWidth, innerHeight) < 600;
const fill = (list, lines) => list.replaceChildren(...lines.map((l) => { const li = document.createElement('li'); li.textContent = l; return li; }));

/* ---------- two languages ---------- */

const plain = [...document.querySelectorAll('[data-w]')], english = Object.fromEntries(plain.map((e) => [e.dataset.w, e.textContent]));
let lang, SCAMS, ui, page, retell; // retell: puts the words of the scams up again, once there are some
async function speak(to) {
  if (to === 'hi') await Promise.all([600, 700].map((w) => document.fonts.load(`${w} 40px "Anek Latin"`, 'क'))).catch(() => {}); // the letters painted in 3D cannot wait for it. Offline, the system's own will do
  lang = to; ({ scams: SCAMS, ui, page = english } = WORDS[to]);
  document.documentElement.lang = to; document.title = ui.title;
  for (const e of plain) e.textContent = page[e.dataset.w];
  fill($('#baits'), SCAMS.map((s) => s.name));
  const other = to === 'en' ? 'hi' : 'en'; $('#lang').lang = other; $('#lang').textContent = WORDS[other].name; $('#lang').onclick = () => speak(other);
  try { localStorage.line = to; } catch { /* private window */ }
  retell?.();
}
await speak((() => { try { const l = localStorage.line; if (l in WORDS) return l; } catch { /* private window */ } return navigator.language.startsWith('hi') ? 'hi' : 'en'; })());

const about = $('#about');
$('#more').onclick = () => about.showModal(); $('#less').onclick = () => about.close();
about.onclick = (e) => { if (e.target === about) about.close(); }; // a press outside the card

const renderer = (() => { try { return new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' }); } catch { return null; } })();
if (renderer) await build();
else { // no 3D here, so the advice for every scam reads as a page
  body.className = 'flat'; $('#panel').hidden = false;
  retell = () => $('#panel').replaceChildren(...SCAMS.map(({ name, free }) => {
    const [section, h, p, ol] = ['section', 'h2', 'p', 'ol'].map((n) => document.createElement(n));
    h.textContent = name; p.textContent = free.when; fill(ol, free.list); section.append(h, p, ol); return section;
  }));
  retell();
}

async function build() {
  // The title and the message are painted onto textures, so the font has to be here first.
  await Promise.all(['700 40px "Anek Latin"', '600 40px "Anek Latin"'].map((f) => document.fonts.load(f, 'A₹')));

  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const camera = new THREE.PerspectiveCamera(34, 1, .05, 220);
  const DIVE = .4; // how far down the page the camera meets the water
  const wide = () => innerWidth > innerHeight;

  /* ---------- on the ice ---------- */

  const ice = new THREE.Scene();
  ice.fog = new THREE.Fog('#dfe6ee', 24, 78);
  ice.environment = M.glossRoom(renderer, '#a9c6de', '#f2f0ec', 2.2, '#ffd3a1'); ice.environmentIntensity = .4;
  ice.add(M.dome('#8fb4d2', '#f3e7dc', '#dfe6ee'), new THREE.HemisphereLight('#9fc0e6', '#e6edf6', 1.05));
  const sun = new THREE.DirectionalLight('#ffd6a8', 3.7);
  sun.position.set(-9, 4.9, -5.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); sun.shadow.normalBias = .03; sun.shadow.radius = 5;
  ice.add(sun);

  const waves = M.ripples();
  const water = M.mesh(new THREE.PlaneGeometry(M.PHONE.w + .1, M.PHONE.h + .1).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#07504e', roughness: .05, normalMap: waves, normalScale: new THREE.Vector2(.5, .5), envMapIntensity: 2.4, transparent: true, opacity: .62 }), 0, -.17, 0);
  water.castShadow = false;
  const chips = M.chips(), seat = M.stool();
  seat.position.set(2.75, 0, -2.5); seat.rotation.y = -.5;
  const bottom = M.mesh(new THREE.PlaneGeometry(M.PHONE.w + .1, M.PHONE.h + .1).rotateX(-Math.PI / 2), M.matte('#0a4644'), 0, -1.55, 0);
  ice.add(bottom, water, M.phoneFrame(), ...chips, seat, M.rod([2.45, 1.0, -1.2]), M.spruces(90));

  const lineMat = new THREE.MeshStandardMaterial({ color: M.RED, roughness: .5, emissive: M.RED, emissiveIntensity: .25 });
  const string = (r) => M.mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, -.5, 0), lineMat); // hangs down from its origin; scale.y is its length
  const iceLine = string(.014); iceLine.position.set(...M.ROD_TIP); ice.add(iceLine);
  const rings = [0, 1].map(() => { const r = M.mesh(new THREE.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c9ebe8', transparent: true, depthWrite: false }), M.ROD_TIP[0], -.155, M.ROD_TIP[2]); r.castShadow = false; ice.add(r); return r; });

  // Nothing out here moves enough to redraw the shadows, except the fish once it is caught.
  sun.shadow.autoUpdate = false;
  let ground, laid;
  function layIce() {
    const w = wide(); if (laid === lang + w) return;
    laid = lang + w;
    if (ground) { ice.remove(ground); ground.traverse((o) => o.geometry?.dispose()); }
    ground = M.snow({ lines: ui.dug, lead: lang === 'hi' ? 1 : .84, ...w ? { align: 'left', size: 2.02, x: -7.3, z: 1.8 } : { align: 'center', size: 1.55, x: -.25, z: -3.05 } }, low);
    ice.add(ground); sun.shadow.needsUpdate = true;
  }

  /* ---------- in the sea ---------- */

  const sea = new THREE.Scene(), D1 = -25, D2 = -52, D3 = -80, D4 = -108, D5 = -136, X2 = -1.55; // the parcel hangs at D1, the code at D2 and a little to the left, the phone at D3, the job at D4, the voice at D5
  sea.fog = new THREE.FogExp2('#0b4a47', .024);
  sea.environment = M.glossRoom(renderer, '#1c7a74', '#03191a', 5, '#ffcf9a'); sea.environmentIntensity = .55;
  const deepDome = M.dome('#1a7770', '#0a4442', '#021313'); sea.add(deepDome, M.skylight(), M.shaft(34));
  const sky = new THREE.HemisphereLight('#a5efe2', '#0a3331', 1.1); sea.add(sky);
  const key = new THREE.SpotLight('#ffedcf', 1150, 40, .42, .7); // this one and the rim light move to whichever bait is near
  key.castShadow = true; key.shadow.mapSize.setScalar(low ? 1024 : 2048); key.shadow.normalBias = .02; key.shadow.radius = 4; sea.add(key, key.target);
  const rim = new THREE.PointLight('#7ff5e0', 90, 24); sea.add(rim);
  const near = new THREE.PointLight('#e8fff8', 30, 14); sea.add(near); // travels with the camera
  const motes = M.dust(low ? 500 : 1300, [34, 44, 26], .07), bubbles = M.dust(low ? 90 : 170, [7, 12, 7], .26, true);
  for (const y of [-44, -72, -100, -128]) { const m = motes.clone(false); m.position.y = y; motes.add(m); }
  motes.position.y = -17; sea.add(motes, bubbles);
  const coins = M.coins(low ? 26 : 40, 12, 15, 11); coins.position.y = D1 - 17; coins.tick(0); sea.add(coins);

  const mainLine = string(.02), behindWords = new THREE.Group(); mainLine.position.y = 3; sea.add(mainLine, behindWords);
  for (const [x, z, y] of [[-3.5, -13, -9], [11, -13, -17], [-14, -16, -21], [-4.9, -14, -21.5], [6.9, -9, -31], [15, -20, -10]]) {
    const l = string(.03), lure = new THREE.Group(); l.position.set(x, 1, z); l.scale.y = 1 - y;
    const bait = M.mesh(new THREE.SphereGeometry(.42, 20, 14).scale(.8, 1.5, .8), M.enamel({ color: ['#d9a52c', '#c9bfa4', '#3b8f88'][Math.abs(x * 2) % 3 | 0] }), 0, -.6, 0), h = M.hook(); h.position.y = -1.25; h.scale.setScalar(.8);
    lure.add(bait, h); lure.position.set(x, y, z); (x === -14 || x === -4.9 ? behindWords : sea).add(l, lure);
  }

  // Everything tied to the main line. It ends in a wire arm: a bait hangs from the middle, and the line goes on down from the far end to the next one.
  const rope = new THREE.Group(), TOP = 2.54 - D1; sea.add(rope);

  const hang = (length, curly) => { if (curly) return M.cord(length, lineMat); const s = string(.02); s.scale.y = length; return s; };

  // Each bait is a lure, a message and a hook. own: the sign that is part of the lure itself. Its origin is where it is tied on, and every height here is measured from there.
  // mid: where the camera settles, on wide and on tall screens. cord: how much of the line down to it is curly. script: what is written on the lure, out of everything the scam says.
  const rigs = [
    { x: 0, y: D1, mid: [-3.3, -3.3], tie: .46, make: M.parcel, script: () => {}, lureY: -.82, links: 5, linkY: -1.42, boardY: -3.95, boardH: 4.3, sender: .53, bait: [-1.4, .84], perch: [1.75, -.55] },
    { x: X2, y: D2, mid: [-3.6, -3.25], tie: .3, own: 'code', make: M.codePlate, script: (s) => s.signs.code.back, lureY: -1.62, links: 3, linkY: -3.02, boardY: -4.9, boardH: 3.26, sender: .48, bait: [-1.02, .78], perch: [1.9, -3.1] },
    { x: 0, y: D3, mid: [-3.35, -2.8], tie: .62, cord: 9, own: 'otp', make: M.caller, script: (s) => s.lure, lureY: -.72, links: 3, linkY: -2.68, boardY: -4.55, boardH: 3.26, sender: .48, bait: [-1.02, .78], perch: [1.95, -3.15] },
    { x: -2.2, y: D4, mid: [-3.45, -3.05], tie: .34, own: 'offer', make: M.jobCase, script: (s) => [s.lure, s.signs.offer.back], lureY: -1.45, links: 4, linkY: -2.42, boardY: -4.5, boardH: 3.26, sender: .48, bait: [-1.02, .78], perch: [1.95, -3.1] },
    { x: 0, y: D5, mid: [-3.45, -3.05], tie: .34, own: 'voice', make: M.cassette, script: (s) => [s.lure, s.signs.voice.back], lureY: -1.37, links: 3, linkY: -2.56, boardY: -4.5, boardH: 3.26, sender: .48, bait: [-1.02, .78], perch: [1.95, -3.1] },
  ];
  rigs.forEach((r, i) => {
    r.lure = r.make(r.script(SCAMS[i])); r.g = new THREE.Group(); r.g.position.set(r.x, r.y, 0); rope.add(r.g); r.drop = r.tilt = 0; r.spots = {}; // drop: how far it has sunk. tilt: how far you have looked away since
    r.lure.position.y = r.lureY;
    r.stub = hang(r.tie + .05, r.cord); r.stub.position.y = r.tie;
    for (const x of [-.6, .6]) { const c = M.chain(r.links); c.position.set(x, r.linkY, 0); r.g.add(c); }
    r.barb = M.hook(); r.barb.scale.setScalar(1.15); r.barb.position.set(.9, r.boardY - r.boardH / 2 - .12, 0);
    r.g.add(r.lure, r.stub, r.barb);
    if (r.own) { const piece = r.lure.own ?? r.lure; piece.rest = piece.lift = 0; r.spots[r.own] = { piece }; }
    const to = rigs[i + 1]; if (!to) return;
    const { cord = 0 } = to;
    r.arm = M.arm(to.x - r.x); r.arm.position.set(r.x, r.y + r.tie, 0);
    r.len = r.y + r.tie - .2 - to.y - to.tie; r.low = new THREE.Group(); r.low.position.set(to.x, 0, -.25); r.low.rotation.x = -.25 / r.len;
    r.low.add(hang(r.len - cord));
    if (cord) { const c = hang(cord, true); c.position.y = cord - r.len; r.low.add(c); }
    rope.add(r.arm, r.low);
  });

  // The messages, in the language of the moment. What you have found stays found.
  function dress() {
    rigs.forEach((r, i) => {
      const { signs, decoy, bait, words, rows } = SCAMS[i], msg = new THREE.Group(), here = i === state.scam;
      r.msg?.traverse(({ geometry, material }) => { geometry?.dispose(); material?.map?.dispose(); material?.dispose(); }); r.msg?.removeFromParent();
      r.msg = msg; r.g.add(msg); msg.position.y = r.boardY; msg.add(M.board(4.9, r.boardH, r.sender, words));
      const place = (id, piece, x, y) => { piece.position.set(x + piece.userData.w / 2, y, .17); piece.rest = .17; piece.lift = 0; msg.add(piece); (r.spots[id] ??= {}).piece = piece; };
      for (const [id, x, y, ...rest] of rows) {
        const s = signs[id] ?? decoy; place(id, M.phrase(s.front, s.back, ...rest), x, y);
        if (here && isOpen(id)) r.spots[id].piece.rotation.x = Math.PI;
      }
      place('bait', M.payButton(4.34, r.bait[1], bait), -2.17, r.bait[0]);
    });
  }

  const fish = M.tinFish(); fish.scale.setScalar(1.15); fish.position.set(1, 3, 3); sea.add(fish);

  /* ---------- layout ---------- */

  let icePath, seaPath, deepPaths, lost, play;
  const introLift = () => wide() ? .07 : .15; // how far the opening sits above the middle, to leave room for the words under it
  const path = (keys) => { const p = new THREE.CatmullRomCurve3(keys.map((k) => V(...k[0]))), l = new THREE.CatmullRomCurve3(keys.map((k) => V(...k[1]))); return (s) => ({ p: p.getPoint(s), l: l.getPoint(s) }); };
  function layout() {
    const W = innerWidth, H = innerHeight, a = W / H, w = wide();
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 2 : 1.75)); renderer.setSize(W, H, false);
    camera.aspect = a;
    layIce();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = (bw, bh, fw, fh) => Math.max(bh / (2 * tan * fh), bw / (2 * tan * a * fw));
    const d0 = w ? dist(14.4, 8, 1, 1) : dist(5.1, 12, 1, 1);
    icePath = path(w ? [
      [[-2.1, d0 * .8, d0 * .62], [-2, 0, -.15]],
      [[-1.5, 2.5, 5.4], [-.15, 1.3, -2.4]],
      [[.9, 4.4, 5.2], [0, .3, .1]],
      [[.1, 2.3, 1.7], [0, -.6, .2]],
      [[0, -.12, .35], [0, -3, .25]],
    ] : [
      [[.2, d0 * .86, d0 * .5 - 1.1], [.2, 0, -1.5]],
      [[1.6, 2.9, 6.2], [1.75, 1.75, -2.4]],
      [[.7, 5.6, 6.4], [0, .2, .1]],
      [[.1, 2.8, 1.9], [0, -.6, .2]],
      [[0, -.12, .35], [0, -3, .25]],
    ]);
    const d = w ? dist(5.6, 8.5, .58, .97) : dist(5.15, 7.4, .98, .62), side = w ? 1 : .45, aside = w ? 0 : .6; // aside: on a tall screen, keeps the line to the right of the captions
    for (const r of rigs) { const y = r.y + r.mid[w ? 0 : 1]; r.home = { p: V(r.x, y, d), l: V(r.x, y, 0) }; }
    const one = rigs[0].home;
    seaPath = path([
      [[.4, -.9, 3.6], [0, -7, 0]],
      [[4.6 * side, -7.5, 8.5], [0, -4.2, 0]],
      [[-1.5 * side, -14, 12], [w ? -2 : 0, -15.5, 0]],
      [[-2.5 * side, -20, 12], [0, D1 + 1.5, 0]],
      [one.p, one.l],
    ]);
    // From each bait down to the next, swinging round the line. peek: where you look once a bait is gone.
    deepPaths = rigs.slice(1).map((b, i) => {
      const a = rigs[i], s = Math.sign(a.x - b.x);
      a.peek = { p: V(a.x + 1.2 * s, a.y - 1, 9), l: V(b.x, a.y - (w ? 16 : 24), 1.5) }; // on a tall screen the next bait has to clear the panel
      return path([
        [a.peek.p, a.peek.l],
        [[a.x + 2.4 * side * s, a.y - 9, 8.5], [b.x - aside, a.y - 18, .5]],
        [[b.x - 2.8 * side * s, b.y + 10, 10], [b.x - aside, b.y + 4.5, 0]],
        [[b.x - 1.6 * side * s, b.y + 3, 11.5], [b.x, b.y - 1.5, 0]],
        [b.home.p, b.home.l],
      ]);
    });
    if (w) { // the introduction starts right under the title
      const { p, l } = icePath(0); camera.position.copy(p); camera.lookAt(l); camera.setViewOffset(W, H, 0, H * introLift(), W, H); camera.updateMatrixWorld();
      const [x, y] = toScreen(V(-7.25, 0, 2.35)); $('#intro').style.cssText = `left:${Math.max(24, x).toFixed()}px;top:${y.toFixed()}px`;
    } else $('#intro').style.cssText = '';
    lost = w ? { p: V(-1.2, 1.7, 7.6), l: V(.75, 1.25, -.4) } : { p: V(-.6, 2.3, 11), l: V(.55, 1.2, -.4) };
    const away = rigs.at(-1).peek = w ? { p: V(1, D1 + 3, 13), l: V(0, D1 + 7.5, 0) } : { p: V(.5, D1 + 3, 17), l: V(0, D1 + 7, 0) }; // after the last one, up to the light
    coins.position.x = X2 + (w ? 5.5 : 1);
    play = rigs.map((r) => r.low ? V(r.x - .3, r.y - 9.5, 4.6) : V(w ? .6 : 0, away.l.y + .7, 3.5)); // where the fish swims about once each bait is gone
  }

  /* ---------- the story ---------- */

  let state = start(), rig = rigs[0], arrived = false, moving = false, aloft = false, led = false; // aloft: hooked and hauled up onto the ice. led: a button took you off, so the focus goes to #skip once that is back
  const isOpen = (id) => state.found.includes(id) || (id === 'decoy' && state.phase === 'cut');
  let yank = 0, snap = 0, dash = null, side = -1; // snap: the cut line flying back up
  let depth = 0; // how many stretches of page there are below the parcel: one more for each bait you get past
  const stretch = () => depth && $('#deeper').offsetHeight / depth, topOf = (n) => $('#track').offsetHeight + (n - 1) * stretch();
  const dig = (n) => { depth = n; $('#deeper').style.height = `${n * 360}vh`; };
  const tweens = new Set();
  const tween = (sec, fn, ease = (k) => k * k * (3 - 2 * k)) => new Promise((done) => tweens.add({ t: 0, sec: calm ? Math.min(sec, .01) : sec, fn, ease, done }));
  const wait = (sec) => new Promise((done) => tweens.add({ t: 0, sec, fn() {}, ease: (k) => k, done }));

  const panel = $('#panel');
  function show(name) {
    panel.hidden = !name; if (!name) return;
    for (const s of panel.children) s.hidden = s.dataset.panel !== name;
    panel.scrollTop = 0;
  }
  const focusPanel = () => panel.querySelector('section:not([hidden]) h2').focus({ preventScroll: true });
  let said = null; // the part whose explanation is showing
  function explain(id) {
    const { signs, decoy } = SCAMS[state.scam], { front, why } = signs[said = id] ?? decoy, s = document.createElement('strong'), p = document.createElement('span');
    s.textContent = front; p.textContent = why; $('#why').replaceChildren(s, p);
  }
  function refresh() {
    const { signs, decoy, bait, title, lead, cut } = SCAMS[state.scam], found = state.phase === 'cut', n = state.found.length;
    $('[data-panel=look] h2').textContent = found ? ui.reread : title;
    $('#lead').textContent = found ? cut.how : lead;
    $('#count').textContent = found || !n ? '' : ui.found(n, Object.keys(signs).length);
    $('#cut').hidden = !found;
    for (const id in rig.spots) {
      const s = id === 'bait' ? { front: bait } : signs[id] ?? decoy;
      rig.spots[id].el.setAttribute('aria-label', isOpen(id) ? ui.means(s.front, [].concat(s.back).join(' ')) : s.front);
    }
    rig.spots.bait.el.hidden = found;
  }
  function load() { // the words and buttons of the bait the line has led you to
    const { cut, hooked } = SCAMS[state.scam]; rig = rigs[state.scam];
    $('#spots').replaceChildren(...Object.values(rig.spots).map((s) => s.el));
    $('#cut').textContent = cut.button; $('#why').replaceChildren(); said = null;
    $('#what').textContent = hooked.what; fill($('#lost'), hooked.list);
    refresh();
  }
  const gone = () => stop <= state.scam || state.phase === 'free'; // the bait at this stop has been cut
  function advise() {
    const { free } = SCAMS[stop - 1], last = stop === SCAMS.length;
    $('[data-panel=free] h2').textContent = free.title; $('#when').textContent = free.when; fill($('#advice'), free.list);
    $('#down').hidden = last; $('#again').hidden = !last; $('#copy').className = last ? 'solid' : 'plain';
    show('free');
  }

  retell = () => {
    const id = said;
    rigs.forEach((r, i) => r.lure.say?.(r.script(SCAMS[i]))); dress(); layIce(); load();
    if (id) explain(id);
    if (!panel.hidden && !$('[data-panel=free]').hidden) advise();
  };

  const flip = (piece, to) => { const from = piece.rotation.x; return tween(.55, (k) => { piece.rotation.x = lerp(from, to, k); piece.position.z = piece.rest + Math.sin(k * Math.PI) * .55; }); };
  const at = (piece, z = .9) => piece.getWorldPosition(V()).add(V(-.75, 0, z));
  // The code turns over tile by tile, and the OTP digit by digit: a few at a time as you rub, then the rest in a wave.
  let rubbed = 0;
  const rub = (u, v, reach, delay) => { const k = rig.lure.turn(u, v, reach, calm ? -Infinity : time, calm ? 0 : delay); if (k !== rubbed && reach < Infinity) sound.play('tick'); return rubbed = k; };

  async function touch(id, u = .5, v = .5) {
    if (moving) return;
    if (id === 'bait') return bite();
    const { decoy } = SCAMS[state.scam], { piece } = rig.spots[id];
    explain(id);
    const was = state; state = next(state, id);
    if (state === was) { // the decoy, or a part already turned over
      sound.play('dull'); if (id === 'decoy') tween(.4, (k) => { piece.rotation.z = Math.sin(k * Math.PI * 4) * .02 * (1 - k); });
      return;
    }
    dash = at(piece); await wait(.2); dash = null;
    refresh(); sound.play(id !== rig.own ? 'turn' : id === 'offer' ? 'thud' : 'wave'); sound.play('found', state.found.length);
    if (id === rig.own) { rub(u, v, Infinity, .03); await wait(calm ? .01 : 1.2); } else await flip(piece, Math.PI);
    if (state.phase === 'cut') { lock(true); await wait(.35); if (decoy) flip(rig.spots.decoy.piece, Math.PI); }
  }

  async function bite() {
    const was = state; state = next(state, 'bait'); if (state === was) return;
    moving = true; lock(true); $('#spots').hidden = true; show(null);
    dash = rig.barb.getWorldPosition(V()).add(V(.45, -1.0, .15)); await wait(.55); sound.play('bite');
    await tween(.18, (k) => { rig.g.rotation.x = -k * .08; });
    await tween(1.15, (k) => { yank = k * 26; }, (k) => k * k * k);
    aloft = true; dash = null; veil = 1;
    show('hooked'); focusPanel(); moving = false;
  }
  async function retry() {
    state = next(state, 'retry'); aloft = false; hung.visible = false; sun.shadow.needsUpdate = true; veil = 1; yank = 0; rig.g.rotation.x = 0;
    sea.add(fish); fish.position.copy(rig.home.l).add(V(-3.2, 1, 1)); lock(false);
    $('#spots').hidden = false; refresh(); show('look'); focusPanel();
  }
  async function cutLine() {
    const was = state; state = next(state, 'cut'); if (state === was) return;
    const r = rig, last = r === rigs.at(-1);
    moving = true; $('#spots').hidden = true; show(null);
    r.stub.visible = false; sound.play('cut'); if (last) sound.play('rise');
    tween(2.6, (k) => { r.drop = k; }, (k) => k * k);
    if (last) tween(1.3, (k) => { snap = k; }, (k) => k * k);
    else tween(1.4, (k) => { r.arm.rotation.z = Math.sin(k * Math.PI * 6) * .15 * (1 - k); }, (k) => k); // only the bait's own line is cut
    await wait(last ? .7 : .5);
    await tween(last ? 3 : 2.2, (k) => { r.tilt = k; });
    if (!last) { dig(state.scam + 1); lock(false); }
    scrollTo(0, topOf(state.scam + 1)); // you may have scrolled off before the page was locked
    advise(); focusPanel(); moving = false; sound.play('free', last);
  }
  function again() {
    state = next(state, 'again'); snap = 0; dig(0);
    for (const r of rigs) { r.drop = r.tilt = 0; r.stub.visible = true; r.lure.reset?.(); for (const id in r.spots) r.spots[id].piece.rotation.x = 0; }
    arrived = false; show(null); load(); lock(false); scrollTo(0, 0); t = 0; veil = 1; led = true;
  }
  const lock = (on) => body.classList.toggle('locked', on);

  dress();
  for (const { spots, own } of rigs) for (const id in spots) {
    const s = spots[id], el = s.el = document.createElement('button');
    el.onclick = () => touch(id);
    el.onpointerenter = el.onfocus = () => { s.piece.lift = .1; };
    el.onpointerleave = el.onblur = () => { s.piece.lift = 0; };
    if (id === own) {
      el.className = 'rub';
      el.onpointermove = (e) => {
        const b = el.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height;
        if (state.phase === 'look' && !moving && !state.found.includes(id) && rub(u, v, 2.6, 0) > .4) touch(id, u, v);
      };
    }
  }
  $('#sound').onclick = (e) => { const on = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); sound.play('found', 3); };
  const glide = (top) => scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
  $('#skip').onclick = () => glide(body.scrollHeight);
  $('#down').onclick = () => { led = true; glide(topOf(stop) + innerHeight * .8); };
  $('#cut').onclick = cutLine; $('#retry').onclick = retry; $('#again').onclick = again;
  $('#copy').onclick = async (e) => {
    const b = e.currentTarget, msg = [$('#when').textContent, ...[...$('#advice').children].map((li, i) => `${i + 1}. ${li.textContent}`)].join('\n');
    try { await navigator.clipboard.writeText(msg); b.textContent = ui.copied; } catch { b.textContent = ui.blocked; getSelection().selectAllChildren($('#advice')); }
    setTimeout(() => { b.textContent = page.copy; }, 2500);
  };

  /* ---------- pointer ---------- */

  const mouse = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 0, 1), -.4), aim = V();
  let prev = null;
  const toScreen = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  addEventListener('pointerdown', (e) => { prev = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { prev = null; });
  addEventListener('pointermove', (e) => {
    mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
    if (!prev || state.phase !== 'cut' || moving) return;
    const [x, y] = toScreen(rig.g.localToWorld(V(0, -.15, 0)));
    if ((prev[0] - x) * (e.clientX - x) < 0 && Math.max(prev[1], e.clientY) < y) cutLine();
    prev = [e.clientX, e.clientY];
  });
  // Stops a cutting drag from being taken as a scroll on phones.
  addEventListener('touchmove', (e) => { if (state.phase === 'cut' && !e.target.closest('#panel')) e.preventDefault(); }, { passive: false });

  /* ---------- every frame ---------- */

  let wasIce = true, t = 0, stop = 1, time = 0, last = performance.now(), veil = 0; // stop: the bait you are nearest, counted from 1
  const heading = V(1, -.2, 0), speed = V(), up = V(0, 1, 0), basis = new THREE.Matrix4(), turn = new THREE.Quaternion();
  const captions = [...document.querySelectorAll('[data-from]')].map((el) => [el, +el.dataset.from, +el.dataset.to]);
  const pose = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), l: a.l.clone().lerp(b.l, k) });
  const follow = (k, dt) => calm ? 1 : 1 - Math.exp(-dt * k);

  // The veil hides the cut between the two scenes, like the splash would.
  const curtain = document.createElement('div');
  curtain.style.cssText = 'position:fixed;inset:0;background:#0d4a47;pointer-events:none;opacity:0'; $('#view').after(curtain);

  function swim(dt) {
    fish.tail.rotation.y = Math.sin(time * 9) * (aloft ? .75 : .42);
    fish.fins.forEach((f, i) => { f.rotation.x = (i ? 1 : -1) * (.5 + Math.sin(time * 5 + i) * .3); });
    if (aloft) {
      fish.position.set(M.ROD_TIP[0] + .03, 1.62 + Math.sin(time * 1.4) * .02, M.ROD_TIP[2]);
      fish.rotation.set(0, Math.sin(time * 1.1) * .5 + .4, Math.PI / 2 + Math.sin(time * 2.3) * .1, 'YXZ'); return;
    }
    if (t < DIVE) { // already in there, under the screen
      const a = time * .55; fish.position.set(Math.cos(a) * .5, -.85, Math.sin(a) * 1.35); fish.rotation.set(0, Math.atan2(-Math.cos(a) * 1.35, -Math.sin(a) * .5), 0); return;
    }
    const before = fish.position.clone(), look = V(), w = wide();
    let goal;
    if (yank) { rig.barb.getWorldPosition(fish.position).add(V(.3, -1.35, .15)); fish.rotation.set(0, .3, Math.PI / 2 - .2); return; }
    if (dash) { goal = dash; look.copy(dash).sub(fish.position); }
    else if (arrived && gone()) { const a = time * 1.6, r = rigs[stop - 1]; goal = V(Math.cos(a) * (w ? 2 : 1), Math.sin(a * .5) * .6, Math.sin(a) * (w ? 1.6 : .8)).add(r.home.l.clone().setZ(2.5).lerp(play[stop - 1], r.tilt)); look.set(-Math.sin(a), .35, Math.cos(a) * .8); }
    else if (arrived) {
      ray.setFromCamera(mouse, camera); if (!ray.ray.intersectPlane(plane, aim)) aim.set(rig.x, rig.home.l.y, .4);
      if (Math.abs(aim.x - rig.x) > (w ? 2.3 : 0)) side = Math.sign(aim.x - rig.x); // on a wide screen it only crosses over once you point past the board
      const s = !w && rig.own ? 1 : side, m = rig.home.l.y; // on a tall one it would hide one of the lure's eyes from the left
      goal = V(rig.x + s * (w ? 3.15 : rig.perch[0]), (w ? clamp(aim.y, m - 3.4, m + 3) : rig.y + rig.perch[1]) + Math.sin(time * 1.3) * .08, .9);
      look.copy(aim).sub(goal); if (w) look.x = -s * Math.max(1.4, Math.abs(look.x)); else look.set(-s, clamp(look.y * .2, -.5, .3), .2);
    } else {
      const f = camera.getWorldDirection(V()), r = f.clone().cross(up).normalize();
      goal = camera.position.clone().addScaledVector(f, 6.5).addScaledVector(r, (w ? 1.5 : .55) + Math.sin(time * .7) * .25).add(V(0, -.5 + Math.sin(time * 1.1) * .15, 0));
      look.set(-.9, -.28, .35).addScaledVector(speed, .25);
    }
    fish.position.lerp(goal, follow(dash ? 14 : rigs.at(-1).tilt % 1 ? 18 : 3.2, dt)); // racing the camera up, it has to keep pace
    if (dt) speed.lerp(fish.position.clone().sub(before).divideScalar(dt), .1).clampLength(0, 6);
    look.normalize(); look.y = clamp(look.y, -.7, .7); heading.lerp(look, follow(6, dt)); if (heading.lengthSq() < .05) heading.set(0, 0, 1);
    const x = heading.clone().normalize(), z = x.clone().cross(up).normalize(), y = z.clone().cross(x);
    fish.quaternion.slerp(turn.setFromRotationMatrix(basis.makeBasis(x, y, z)), follow(9, dt));
  }

  function frame(now) {
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; time += dt;
    for (const w of [...tweens]) { w.t += dt; const k = Math.min(1, w.t / w.sec); w.fn(w.ease(k)); if (k === 1) { tweens.delete(w); w.done(); } }

    // t counts baits: 0 is the ice, 1 the parcel, 2 the code, 3 the phone, 4 the job, 5 the voice. Each stretch of page is only there once the bait above it is gone.
    const A = $('#track').offsetHeight, goal = Math.min(1, scrollY / A) + (depth && clamp((scrollY - A) / stretch(), 0, depth));
    const looking = state.phase === 'look', free = state.phase === 'free';
    if ((looking || free) && !moving) { t += (goal - t) * follow(4.5, dt); if (Math.abs(goal - t) < .0004) t = goal; }
    stop = Math.max(1, Math.round(t)); const onIce = aloft || t < DIVE, near01 = 1 - smoothstep(Math.abs(t - stop), .005, .12);

    const here = stop <= state.scam + 1 && t > stop - .015 && t < stop + .05 && Math.abs(goal - t) < .1; // at a bait, and staying
    if (here !== arrived && (looking || free) && !moving) { arrived = here; $('#spots').hidden = !here || gone(); refresh(); if (here && gone()) advise(); else show(here ? 'look' : null); }
    if (free && !moving && t > state.scam + 1.05) { state = next(state, 'down'); arrived = false; show(null); load(); } // the line has led you on
    for (const [el, a, b] of captions) el.classList.toggle('on', !aloft && t > a && t < b);
    $('#skip').hidden = aloft || !panel.hidden || state.phase !== 'look' || t > state.scam + .78; // gone by the time the message is in view
    if (led && !$('#skip').hidden) { led = false; $('#skip').focus({ preventScroll: true }); }
    body.classList.toggle('above', onIce); body.classList.toggle('under', !onIce);

    // camera
    const leg = Math.max(0, Math.ceil(t) - 1), at = rigs[leg]; // the stretch you are on, and the bait at its end
    let c = aloft ? lost : onIce ? icePath(clamp(t / DIVE, 0, 1)) : leg ? deepPaths[leg - 1](t - leg) : seaPath(clamp((t - DIVE) / (1 - DIVE), 0, 1));
    if (!onIce && at.tilt) c = pose(c, at.peek, at.tilt * smoothstep(t, leg + .8, leg + .98));
    camera.position.copy(c.p); camera.position.y += yank * (aloft ? 0 : .94);
    if (!calm) { camera.position.x += Math.sin(time * .35) * .05 + mouse.x * (arrived ? .12 : .22) * (t < .3 || !onIce ? 1 : 0); camera.position.y += Math.sin(time * .5) * .04; }
    camera.lookAt(c.l.x, c.l.y + yank * (aloft ? 0 : .94), c.l.z);
    const push = aloft ? 1 : near01, W = innerWidth, H = innerHeight;
    const lift = onIce && !aloft ? introLift() * (1 - smoothstep(t, .02, .09)) : 0;
    camera.setViewOffset(W, H, wide() ? -W * .19 * push : 0, (wide() ? 0 : H * (aloft ? .2 : .18) * push) + H * lift, W, H);
    camera.updateMatrixWorld();

    if (onIce) {
      if (aloft) sun.shadow.needsUpdate = true;
      waves.offset.set(time * .012, time * .018);
      chips.forEach((c, i) => { c.position.y = -.1 + Math.sin(time * .9 + i * 2) * .018; c.rotation.x = -Math.PI / 2 + Math.sin(time * .7 + i) * .03; });
      rings.forEach((r, i) => { const k = (time * .35 + i * .5) % 1; r.scale.setScalar(.05 + k * .75); r.material.opacity = (1 - k) * .5; r.visible = !aloft; });
      iceLine.scale.y = aloft ? .5 : 4.25; hung.visible = aloft;
    } else {
      const down = -camera.position.y, deep = clamp((down - 34) / 18, 0, 1), dim = lerp(1, .42, clamp(down / 34, 0, 1)) * lerp(1, .45, deep);
      sea.fog.color.set('#0d5652').multiplyScalar(dim); deepDome.material.color.setScalar(dim); deepDome.position.copy(camera.position);
      sky.intensity = lerp(1.1, .5, deep); sea.environmentIntensity = lerp(.55, .3, deep);
      const lit = rigs[stop - 1], { light } = lit.lure; // every bait but the parcel gives off its own light
      key.intensity = lerp(1150, 900, deep); key.position.set(lit.x - 4.5, lit.y + 9, 11); key.target.position.set(lit.x, lit.y - 3.2, 0);
      if (light) { rim.color.copy(light); rim.intensity = 14; rim.position.set(lit.x, lit.y - 1.2, 3); } else { rim.color.set('#7ff5e0'); rim.intensity = 90; rim.position.set(3.5, D1 + 3, -4); }
      near.position.copy(camera.position).add(V(-1.5, 1.5, -1));
      motes.rotation.y = time * .008; motes.position.y = -17 + Math.sin(time * .1) * .6;
      bubbles.position.set(0, -6 + (time * 1.1) % 3 + yank, 0);
      coins.tick(calm ? 0 : time); behindWords.visible = !rigs.at(-1).tilt; // one would cross the last list, the other looks like the line you just cut
      let left = (1 - snap) * rigs.reduce((sum, r) => sum + (r.len ?? 0), TOP); // how much line there still is
      mainLine.scale.y = Math.max(.01, Math.min(TOP - yank, left)); left -= TOP; rope.position.y = yank;
      for (const { x, y, tie, arm, low, len } of rigs) if (arm) {
        arm.visible = low.visible = left > 0; low.scale.y = clamp(left / len, .001, 1); left -= len;
        low.position.y = y + tie - .2 + (low.position.x - x) * Math.sin(arm.rotation.z);
      }
      for (const { g, y, drop, lure } of rigs) {
        g.visible = drop < 1; g.position.y = y - drop * 26; g.position.z = -drop * 6;
        g.rotation.z = Math.sin(time * .55) * .014 + drop * .9; g.rotation.y = Math.sin(time * .4) * .035 + drop * 1.2;
        lure.tick(time, fish.position, calm);
      }
      for (const id in rig.spots) { const { piece } = rig.spots[id]; if (Math.abs(piece.position.z - piece.rest) < .12) piece.position.z += (piece.rest + piece.lift - piece.position.z) * follow(14, dt); }
    }
    if (fish.parent !== (onIce ? ice : sea)) { (onIce ? ice : sea).add(fish); fish.position.copy(camera.position).add(V(0, 0, -3)); }
    fish.scale.setScalar(onIce && !aloft ? .62 : 1.15);
    swim(dt);
    renderer.render(onIce ? ice : sea, camera);

    if (onIce !== wasIce) { wasIce = onIce; sound.play('splash'); }
    const { own, lure, drop } = rigs[stop - 1], heard = onIce || drop ? 0 : (lure.loud ?? 0) * (1 - smoothstep(Math.abs(t - stop), .1, .4));
    sound.tick({ time, ice: onIce, deep: clamp(-camera.position.y / 130, 0, 1), light: rigs.at(-1).tilt > .5, ring: own === 'otp' ? heard : 0, voice: own === 'voice' ? heard : 0 });

    veil = Math.max(0, veil - dt * 2.2);
    curtain.style.opacity = Math.max(veil, 1 - smoothstep(Math.abs(t - DIVE), .004, .035));

    if (arrived && !$('#spots').hidden) for (const id in rig.spots) {
      const { piece, el } = rig.spots[id], { w, h } = piece.userData, o = piece.position;
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const [x, y] = toScreen(piece.parent.localToWorld(V(o.x + sx * w / 2, o.y + sy * h / 2, .3))); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const hh = Math.max(44, y1 - y0);
      el.style.cssText = `transform:translate(${x0.toFixed(1)}px,${((y0 + y1 - hh) / 2).toFixed(1)}px);width:${(x1 - x0).toFixed(1)}px;height:${hh.toFixed(1)}px`;
    }
  }

  const hung = M.hook(); hung.scale.setScalar(.62); hung.position.set(M.ROD_TIP[0], 2.24, M.ROD_TIP[2]); ice.add(hung);
  hung.visible = false; iceLine.scale.y = 4.25; // as they stand when the shadows are drawn

  layout(); addEventListener('resize', layout); load();
  // Draw every stop once now, so the dive does not stutter while shaders compile.
  for (const [s, y, look] of [...rigs.map((r) => [sea, r.y - 3.5, r.y - 3.5]), [ice, 6, 0]]) { camera.position.set(0, y, 14); camera.lookAt(0, look, 0); renderer.render(s, camera); }
  renderer.setAnimationLoop(frame);
  body.classList.add('ready');
}
