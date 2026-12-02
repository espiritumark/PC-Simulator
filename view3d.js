/* PC Builder Lab - optional 3D view (Three.js r147, bundled in /lib). Mirrors game state; game.js owns the rules. */
(() => {
'use strict';
const U = 40, wx = x => (x - 400) / U, wy = y => (300 - y) / U;       // board px -> world units
const DEPTH = { mobo: .12, cpu: .15, cooler: 1.1, ram: 1.1, m2: .08, gpu: 1.5, psu: 2.2, sata: 1.2, atx: .15, cpuPwr: .15, pcie: .15, sataCable: .15, video: .15, pcCord: .15, monCord: .15, fan: .8, kbd: .3, mouse: .4 };
const BASE = { mobo: 0, psu: 0, sata: 0, cpu: .12, cooler: .27, ram: .12, m2: .12, gpu: .12, atx: .12, cpuPwr: .12, pcie: .12, sataCable: 0, video: .12, pcCord: 0, monCord: 0, fan: 0, kbd: 0, mouse: 0 };
const CABLE_COL = { atx: 0xeab308, cpuPwr: 0xf97316, pcie: 0xef4444, sataCable: 0x38bdf8, videoGpu: 0xa3e635, videoMobo: 0xa3e635, pcCord: 0xe5e7eb, monCord: 0x9ca3af };
const STRIP = { x: 3.2, y: -7.7, z: 7.4 };                         // wall power strip on the floor in front of the case
const SOCKET_X = { pcCord: -1.9, monCord: 1.9 };
const MON = { x: 18.4, y: -7.6, z: .3 };                          // monitor group origin (stands on the desk beside the case)
const CAM_TARGET = new (typeof THREE !== 'undefined' ? THREE.Vector3 : Object)(7.4, -.3, 0);

let R, scene, cam, ctrl, root, host, glow, ok = false, visible = false, dirty = true, power = 'off', prev = {}, last = 0, placed = false, touched = false;
const fans = [], hotMats = [], anims = [], mats = {}, texs = {}, screwWorld = {};
const T = typeof THREE !== 'undefined';
const bladeMat = T ? new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x000000, roughness: .4 }) : null;
const ledMat = T ? new THREE.MeshBasicMaterial({ color: 0x475569 }) : null;
const rgbMat = T ? new THREE.MeshBasicMaterial({ color: 0x64748b }) : null;
const api = { onPick: null, filter: null };
let CG = null, SCL = 1;                                              // CG = the case group (scaled per case model)
const CASE_SCALE = { 'case-itx': .72, 'case-matx': .86, 'case-atx': 1, 'r-case-full': 1.14, 'r-case-mid': 1, 'r-case-micro': .86, 'r-case-sff': .64 };
const PIV = T ? new THREE.Vector3(0, -7.75, 0) : null;
const cw = v => v.clone().sub(PIV).multiplyScalar(SCL).add(PIV);      // case-local point -> world

const M = (c, o = {}) => { const k = c + JSON.stringify(o); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .25 }, o))); };
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z + d / 2); return m; }
function label(text, w, h, color = '#e2e8f0') {
  const key = text + color;
  if (!texs[key]) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = color; x.font = 'bold 44px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34, 246);
    texs[key] = new THREE.CanvasTexture(c);
  }
  const pw = Math.min(w, h * 4), m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pw / 4), new THREE.MeshBasicMaterial({ map: texs[key], transparent: true, depthWrite: false }));
  m.material.userData.own = true; m.raycast = () => {}; return m;
}
function screenMat(kind) {
  const key = 'scr-' + kind;
  if (!mats[key]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; const x = c.getContext('2d');
    if (kind === 'on') {
      const g = x.createLinearGradient(0, 0, 512, 288); g.addColorStop(0, '#1d4ed8'); g.addColorStop(1, '#38bdf8'); x.fillStyle = g; x.fillRect(0, 0, 512, 288);
      x.fillStyle = '#e0f2fe'; x.fillRect(40, 30, 190, 120); x.fillStyle = '#93c5fd'; x.fillRect(250, 60, 200, 100); x.fillStyle = '#0f172a'; x.fillRect(0, 258, 512, 30);
      x.fillStyle = '#fff'; x.font = 'bold 34px system-ui'; x.textAlign = 'center'; x.fillText('✔ System booted', 256, 225);
    } else if (kind === 'partial') {
      x.fillStyle = '#05070b'; x.fillRect(0, 0, 512, 288); x.fillStyle = '#f87171'; x.font = 'bold 44px system-ui'; x.textAlign = 'center'; x.fillText('NO SIGNAL', 256, 160);
    } else { x.fillStyle = '#05070b'; x.fillRect(0, 0, 512, 288); x.fillStyle = '#f59e0b'; x.fillRect(250, 268, 12, 6); }
    mats[key] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
  }
  return mats[key];
}
function fan(r, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * .08, 6, 24), rgbMat));
  const sp = new THREE.Group();
  for (let i = 0; i < 7; i++) { const a = new THREE.Group(); a.rotation.z = i / 7 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(r * .8, r * .3, .03), bladeMat); b.position.x = r * .5; b.rotation.x = .5; a.add(b); sp.add(a); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .22, r * .22, .06, 12), M(0x38bdf8)); hub.rotation.x = Math.PI / 2; sp.add(hub);
  g.add(sp); fans.push(sp); return g;
}
function screws(g, id, w, h, top, S) {
  const n = SCREWS[id]; if (!n) return;
  const a = w / 2 - .18, b = h / 2 - .18;
  const pts = id === 'gpu' ? [[-w / 2 + .35, 0], [a, 0]] : id === 'm2' ? [[a, 0]] : id === 'sata' ? [[-w / 2 + .2, 0], [w / 2 - .2, 0]] : [[-a, b], [a, b], [-a, -b], [a, -b]];
  g.userData.scr = [];
  pts.slice(0, n).forEach(([x, y], i) => {
    const t = (S.turns[id] || [])[i] || 0, sg = new THREE.Group();
    sg.position.set(x, y, top + .03 - t * .012); sg.rotation.z = t * 2.1;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .05, 10), t >= TURNS ? M(0xe2e8f0, { metalness: .8 }) : ledOrange); m.rotation.x = Math.PI / 2; m.raycast = () => {};
    const sl = new THREE.Mesh(new THREE.BoxGeometry(.2, .035, .03), darkMat); sl.position.z = .03; sl.raycast = () => {};
    sg.add(m); sg.add(sl); g.add(sg); g.userData.scr.push({ key: id + ':' + i, x, y, z: top + .05 });
  });
}
const darkMat = T ? new THREE.MeshBasicMaterial({ color: 0x0f172a }) : null;
const ledOrange = T ? new THREE.MeshBasicMaterial({ color: 0xf59e0b }) : null;

function build(id, p, w, h, S) {
  const g = new THREE.Group(), cat = p.cat; let top = DEPTH[cat] || .1;
  switch (cat) {
    case 'mobo': {
      const X = v => -w / 2 + v / 330 * w, Y = v => h / 2 - v / 400 * h, SX = v => v / 330 * w, SY = v => v / 400 * h;
      g.add(box(w, h, .12, M(0x166534)));
      const dec = (x, y, ww, hh, c) => g.add(box(SX(ww), SY(hh), .03, M(c), X(x) + SX(ww) / 2, Y(y) - SY(hh) / 2, .12));
      dec(70, 60, 80, 80, 0x052e16); dec(244, 40, 14, 130, 0x052e16); dec(276, 40, 14, 130, 0x052e16); dec(70, 195, 100, 22, 0x052e16);
      dec(15, 268, 300, 10, 0x052e16); dec(302, 175, 22, 64, 0x0f172a); dec(90, 8, 70, 16, 0x0f172a); dec(250, 340, 60, 48, 0x14532d);
      if (power === 'on') g.add(box(SX(300), .05, .05, rgbMat, 0, -h / 2 + .12, .15));
      const l = label(p.tag, SX(150), SY(24), '#bbf7d0'); l.position.set(X(115), Y(372), .16); g.add(l); break;
    }
    case 'cpu': {
      g.add(box(w, h, .15, M(0xcbd5e1))); g.add(box(w * .7, h * .7, .02, M(0x94a3b8), 0, 0, .15));
      const l = label(p.real ? p.tag : 'CPU', w * .8, h * .3, '#0f172a'); l.position.z = .18; g.add(l); break;
    }
    case 'cooler': {
      const dz = p.spec.height / 60; top = dz; g.add(box(w, h, .2, M(0x334155)));
      for (let i = 0; i < 9; i++) g.add(box(w * .07, h * .94, dz - .2, M(0x64748b), -w * .4 + i * w * .1, 0, .2));
      g.add(box(w * .96, h * .96, .04, M(0x0f172a), 0, 0, dz - .02)); g.add(fan(Math.min(w, h) * .38, 0, 0, dz + .04)); break;
    }
    case 'ram': {
      g.add(box(w * .5, h, 1.0, M(0x0f3d2e)));                                   // thin green PCB standing up from the board
      g.add(box(w * .5, h * .94, .1, M(0xeab308), 0, 0, 0));                      // gold contacts
      g.add(box(w, h * .96, .56, M(0x1e3a8a), 0, 0, .42));                        // heat spreader on the upper half
      for (let i = 0; i < 4; i++) g.add(box(w * .6, h * .1, .02, M(0x0f172a), 0, h * (.33 - i * .2), .98));
      if (power === 'on') g.add(box(w * .5, h * .8, .05, rgbMat, 0, 0, .98));
      const l = label(p.tag, h * .5, w * .8, '#bfdbfe'); l.rotation.z = -Math.PI / 2; l.position.set(0, -h * .1, 1.0); g.add(l); break;
    }
    case 'gpu': {
      g.add(box(w, h, 1.5, M(0x334155))); g.add(box(w * .98, h * .98, .05, M(0x0f172a), 0, 0, 1.5));
      g.add(box(w * .03, h * 1.15, .9, M(0xcbd5e1), -w / 2, 0, 0));
      if (power === 'on') g.add(box(w * .9, .05, .05, rgbMat, 0, h / 2 - .02, 1.55));
      g.add(fan(h * .36, -w * .2, 0, 1.56)); g.add(fan(h * .36, w * .1, 0, 1.56));
      const l = label('GPU ' + p.tag, w * .22, h * .5, '#cbd5e1'); l.position.set(w * .36, 0, 1.56); g.add(l); break;
    }
    case 'm2': {
      g.add(box(w, h, .08, M(0x7c3aed))); g.add(box(w * .25, h * .8, .05, M(0x0f172a), -w * .2, 0, .08)); g.add(box(w * .25, h * .8, .05, M(0x0f172a), w * .1, 0, .08));
      const l = label(p.real ? 'NVMe' : 'M.2', w * .2, h * .8, '#ede9fe'); l.position.set(w * .38, 0, .15); g.add(l); break;
    }
    case 'sata': {
      g.add(box(w, h, 1.2, M(0x475569))); g.add(box(w * .8, h * .4, .04, M(0x94a3b8), 0, h * .12, 1.2));
      const l = label('SATA DRIVE', w * .7, h * .3, '#0f172a'); l.position.set(0, h * .12, 1.25); g.add(l); break;
    }
    case 'fan': {
      g.add(box(w, h, .7, M(0x1e293b)));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(box(.2, .2, .1, M(0x64748b), a * (w / 2 - .25), b * (h / 2 - .25), .7)));
      g.add(fan(Math.min(w, h) * .4, 0, 0, .74));
      const exh = id === 'fan1', am = new THREE.MeshBasicMaterial({ color: exh ? 0xfb923c : 0x38bdf8 }); am.userData.own = true;
      const ar = new THREE.Mesh(new THREE.ConeGeometry(.28, .7, 10), am); ar.rotation.z = Math.PI / 2; ar.position.set(0, h * .5 + .3, .95); ar.raycast = () => {}; g.add(ar);
      const l = label(exh ? 'REAR: air OUT' : 'FRONT: air IN', w * 1.3, h * .2, exh ? '#fdba74' : '#7dd3fc'); l.position.set(0, -h * .62, .3); g.add(l); break;
    }
    case 'psu': {
      g.add(box(w, h, 2.2, M(0x1f2937)));
      for (let i = 0; i < 5; i++) g.add(box(w * .22, .05, .02, M(0x0b1220), -w / 2 + .9 + i * .24 * 0, h * (.36 - i * .1), 2.2));
      { const dn = S.orient.psu === 'down', good = S.orient.psu === psuNeed(S.slots), fy = dn ? -h / 2 : h / 2, fx = -w / 2 + 1.3;
        const ff = fan(.75, fx, fy + (dn ? -.03 : .03), 1.1); ff.rotation.x = Math.PI / 2; g.add(ff);
        const am = new THREE.MeshBasicMaterial({ color: good ? 0x22d3ee : 0xf87171 }); am.userData.own = true;
        const ar = new THREE.Mesh(new THREE.ConeGeometry(.3, .8, 10), am); ar.position.set(fx, fy + (dn ? -.7 : .7), 1.1); ar.rotation.z = dn ? 0 : Math.PI; ar.raycast = () => {}; g.add(ar); }
      const l = label(`${p.spec.watts} W`, w * .4, h * .3, '#fbbf24'); l.position.set(w * .15, h * .22, 2.25); g.add(l);
      if (p.real) { const nm = label(p.tag, w * .5, h * .2, '#cbd5e1'); nm.position.set(w * .15, -h * .3, 2.25); g.add(nm); }
      const dir = S.orient.psu, o = label(`${p.spec.ff ? p.spec.ff + ' · ' : ''}fan ${dir === 'down' ? '▼ down' : '▲ up'}`, w * .5, h * .2, '#94a3b8'); o.position.set(w * .15, -h * .02, 2.25); g.add(o); break;
    }
    default: { // cable connector
      g.add(box(w, h, .15, M(CABLE_COL[id] || 0xa3e635, { metalness: 0 })));
      if (cat === 'video' || cat === 'pcCord' || cat === 'monCord') { const l = label(cat === 'video' ? 'HDMI' : 'AC', w * .9, h * .5, '#0f172a'); l.position.z = .17; g.add(l); }
      else { const tall = h > w; for (let i = 0; i < (tall ? 6 : 4); i++) g.add(box(tall ? w * .6 : w * .12, tall ? h * .09 : h * .6, .04, M(0x0f172a), tall ? 0 : -w * .35 + i * w * .23, tall ? h * (.38 - i * .15) : 0, .15)); }
    }
  }
  screws(g, id, w, h, top, S);
  return g;
}

function buildCase(p, S) {
  const g = new THREE.Group(), fr = M(0x334155), W = 18.5, H = 14, D = 5.0;
  g.add(box(W, H, .15, M(0x0f172a), 0, 0, -.15));
  g.add(box(W, H, .06, M(0x0b1220), 0, 0, -1.05)); g.add(box(W, .1, .9, M(0x1e293b), 0, H / 2, -1.05)); g.add(box(W, .1, .9, M(0x1e293b), 0, -H / 2, -1.05));   // rear cover: cable space behind the tray
  g.add(box(W, .3, D, fr, 0, H / 2, -.15)); g.add(box(W, .3, D, fr, 0, -H / 2, -.15));
  g.add(box(.3, H, D, fr, -W / 2, 0, -.15)); g.add(box(.3, H, D, M(0x7aa7d8, { transparent: true, opacity: .2, depthWrite: false, roughness: .2 }), W / 2, 0, -.15));
  g.add(box(1.4, .3, 3, M(0x1e293b), -7, -H / 2 - .3, -.15)); g.add(box(1.4, .3, 3, M(0x1e293b), 7, -H / 2 - .3, -.15));
  const led = new THREE.Mesh(new THREE.BoxGeometry(W - .8, .08, .08), ledMat); led.position.set(0, H / 2 - .25, D - .4); g.add(led);
  const closed = !!(S && S.panel);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: closed ? 0x5a8fd8 : 0x8ec8ff, transparent: true, opacity: closed ? .28 : .04, depthWrite: false }));
  glass.material.userData.own = true; glass.position.z = D - .1; if (closed) glass.userData.slot = 'panel'; else glass.raycast = () => {}; g.add(glass);
  const l = label(p.name, 4.5, 1.1, '#475569'); l.position.set(6.3, -6.4, .01); g.add(l);
  if (p.spec.psuVent === 'bottom') for (let i = 0; i < 4; i++) g.add(box(5.2, .02, .12, M(0x050a14), -5.4, -H / 2 + .16, .3 + i * .6));   // floor vent under the PSU
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .15, 16), M(0x94a3b8)); pb.rotation.x = Math.PI / 2; pb.position.set(W / 2 - 1.2, H / 2, D - .1); pb.raycast = () => {}; g.add(pb);
  g.userData.slot = 'case'; return g;
}
function buildMonitor() {
  const g = new THREE.Group(), body = M(0x111827);
  g.add(box(4, .15, 2.2, body, 0, .075, -1.1)); g.add(box(.5, 2.55, .4, body, 0, 1.425, -.2));
  g.add(box(10.5, 6.2, .5, body, 0, 5.8, -.25));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.7), screenMat(power === 'on' ? 'on' : power === 'partial' ? 'partial' : 'off')); scr.position.set(0, 5.8, .27); g.add(scr);
  return g;
}
function buildStrip(S) {
  const g = new THREE.Group(); g.position.set(STRIP.x, STRIP.y, STRIP.z);
  g.add(box(8.4, .5, 1.6, M(0xd1d5db), 0, 0, -.8));
  const t = label('WALL SOCKET', 4.4, 1.1, '#475569'); t.rotation.x = -Math.PI / 2; t.position.set(0, .52, -.6); g.add(t);
  WALL_SLOTS.forEach(c => { if (!S.slots[c]) g.add(box(1.5, .06, .9, M(0x374151), SOCKET_X[c], .5, -.45)); });
  return g;
}
const PER = { kbd: { x: MON.x - .4, z: 6.0, w: 6.2, h: 2.4 }, mouse: { x: MON.x + 5.6, z: 6.3, w: 1.4, h: 2.2 } };
const RX = -9.47;                                                     // x of the outside of the case's rear (left) wall
const SIDE_FAN = { fan1: -1, fan2: 1, fan3: 1, fan4: 1 };             // fans mount on the side walls: rear (left) and front (right)
function periph(id, S, d, hot) {
  const sl = S.slots, q = PER[id], pid = sl[id], ur = usbRect(id), ey = wy(ur.y + ur.h / 2), zc = .3, ox = cw(V(RX - 2.6, 0, 0)).x;
  if (pid) {
    const g = new THREE.Group(); g.position.set(q.x, -7.75, q.z); g.userData.slot = id;
    if (id === 'kbd') {
      g.add(box(q.w, .28, q.h, M(0x111827), 0, .14, -q.h));
      for (let r = 0; r < 3; r++) for (let c = 0; c < 13; c++) g.add(box(.36, .12, .38, M(0x334155), -q.w / 2 + .45 + c * .43, .34, -q.h + .3 + r * .5));
      g.add(box(2.6, .12, .38, M(0x334155), 0, .34, -q.h + .3 + 3 * .5)); g.add(box(.18, .1, .06, power === 'on' ? M(0x22c55e) : M(0x475569), q.w / 2 - .5, .3, -q.h + .12));
    } else {
      g.add(box(q.w, .4, q.h, M(0x1f2937), 0, .2, -q.h));
      g.add(box(.04, .02, q.h * .42, M(0x64748b), 0, .42, -q.h * .95)); g.add(box(.1, .05, .35, M(0x38bdf8), 0, .43, -q.h * .78));
    }
    root.add(g);
    const plugged = S.usb[id], lane = id === 'kbd' ? 5.6 : 6.0, col = 0x6b7280;
    if (plugged) {
      root.add(cable([V(q.x, -7.6, q.z - q.h), V(q.x - 3, -7.5, lane), V(0, -7.5, lane), V(ox, -7.5, lane - .4), cw(V(RX - 2.6, -6.2, zc + 1.4)), cw(V(RX - 1.7, ey - 1, zc + .3)), cw(V(RX - .9, ey, zc)), cw(V(RX - .4, ey, zc))], col, id));
      const hd = new THREE.Group(); hd.position.set(RX - .08, ey, zc); hd.rotation.y = -Math.PI / 2; hd.userData.slot = 'usb:' + id;
      hd.add(box(.5, .4, .3, M(0xcbd5e1))); hd.add(box(.35, .15, .08, M(0x2563eb), 0, 0, .3)); CG.add(hd);
    } else {
      root.add(cable([V(q.x, -7.6, q.z - q.h), V(q.x - 1.5, -7.5, lane - .5), V(q.x - 2.4, -7.45, lane - 1.0)], col, id));
      const hd = new THREE.Group(); hd.position.set(q.x - 2.9, -7.6, lane - 1.5); hd.userData.slot = id;
      hd.add(box(.9, .3, .6, M(0xcbd5e1), 0, .15, 0)); hd.add(box(.6, .1, .3, M(0x2563eb), 0, .3, .05)); root.add(hd);
      const pp = placeholder('usb:' + id, .8, .5, .4, true, '', 0xf59e0b); pp.rotation.y = -Math.PI / 2; pp.position.set(RX - .06, ey, zc); CG.add(pp);
    }
  } else if (d.req.every(r => sl[r])) {
    const g = placeholder(id, q.w, q.h, .5, hot, d.label); g.rotation.x = -Math.PI / 2; g.position.set(q.x, -7.75, q.z - q.h / 2); root.add(g);
  }
}
function placeholder(id, w, h, d, hot, text, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: hot ? 0x22c55e : (color || 0x38bdf8), transparent: true, opacity: hot ? .35 : .1, depthWrite: false });
  mat.userData.own = true; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.z = d / 2; g.add(m);
  const lm = new THREE.LineBasicMaterial({ color: hot ? 0x4ade80 : 0x64748b }); lm.userData.own = true;
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lm); e.position.z = d / 2; e.raycast = () => {}; g.add(e);
  if (hot) {
    hotMats.push(mat);
    // soft pulsing halo so small targets (ports, plugs, screws' sockets) are easy to spot
    const hm = new THREE.MeshBasicMaterial({ color: color || 0x4ade80, transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending });
    hm.userData.own = true; hotMats.push(hm);
    const halo = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, .7) + .5, Math.max(h, .7) + .5, d + .3), hm); halo.position.z = d / 2; halo.raycast = () => {}; g.add(halo);
  }
  if (text && (Math.min(w, h) > .35 || w > 1.6 || h > 1.6)) { const l = label(text, w * .9, h * .9, '#94a3b8'); l.position.z = d + .02; g.add(l); }
  g.userData.slot = id; return g;
}
function cable(pts, col, slot, minY = -7.6) {
  const sp = new THREE.CatmullRomCurve3(pts).getPoints(60); sp.forEach(q => { if (q.y < minY) q.y = minY; });
  const c = new THREE.CatmullRomCurve3(sp), m = new THREE.Mesh(new THREE.TubeGeometry(c, 90, .085, 8), M(col, { metalness: 0, roughness: .8 })); m.userData.slot = slot; return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function sync(S, isHot, infoSlot) {
  if (!ok) return;
  root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.own) o.material.dispose(); });
  root.clear(); fans.length = 0; hotMats.length = 0; power = S.power; Object.keys(screwWorld).forEach(k => delete screwWorld[k]);
  const sl = S.slots;
  SCL = CASE_SCALE[sl.case] || 1;
  CG = new THREE.Group(); CG.scale.setScalar(SCL); CG.position.copy(PIV).multiplyScalar(1 - SCL); root.add(CG);
  if (sl.case) CG.add(buildCase(PARTS[sl.case], S));
  else { const c = placeholder('case', 18.5, 14, 5.0, isHot('case'), 'DROP THE CASE HERE'); c.position.z = -.15; CG.add(c); }
  root.add(buildStrip(S));
  const psuR = sl.psu ? slotRect('psu', sl) : null, psuY = psuR ? wy(psuR.y + psuR.h / 2) : -5.6, scr = [];
  let k = 0;
  SLOT_ORDER.forEach(id => {
    if (id === 'case') return;
    const d = SLOTS[id], pid = sl[id];
    if (id === 'monitor') {
      if (pid) { const g = buildMonitor(); g.position.set(MON.x, MON.y, MON.z); g.userData.slot = 'monitor'; root.add(g); }
      else { const g = placeholder('monitor', 10.5, 6.2, .6, isHot('monitor'), 'MONITOR'); g.position.set(MON.x, MON.y + 5.8 - 0, MON.z - .3); root.add(g); }
      return;
    }
    if (id === 'kbd' || id === 'mouse') { periph(id, S, d, isHot(id)); return; }
    const r = slotRect(id, sl), w = r.w / U, h = r.h / U, base0 = BASE[d.cat], HG = id === 'monCord' ? root : CG;
    const rear = id === 'pcCord' || id === 'videoMobo' || id === 'videoGpu', side = SIDE_FAN[id];
    let cx = wx(r.x + r.w / 2), cy = wy(r.y + r.h / 2), base = base0;
    if (id === 'monCord') { cx = MON.x + 2.6; cy = MON.y + .7; base = MON.z - .6; }
    const hy = id === 'pcCord' ? psuY + .35 : cy, hz = id === 'pcCord' ? 1.5 : id === 'videoGpu' ? .85 : .25;
    const orient = g => {
      if (rear) { g.rotation.y = -Math.PI / 2; g.position.set(RX - .06, hy, hz); }
      else if (side) { g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; g.position.set(side * 9.1, cy, 2.4); }
      else g.position.set(cx, cy, base);
    };
    if (pid) {
      const g = build(id, PARTS[pid], w, h, S); orient(g); g.userData.slot = id; HG.add(g);
      (g.userData.scr || []).forEach(q => scr.push([g, q]));
      if (prev[id] !== pid && !CABLE_COL[id] && !rear && !side) { g.position.z = base + 5; anims.push({ g, to: base, t0: performance.now(), dur: 380 }); }
      if (infoSlot === id) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + .12, h + .12, (DEPTH[d.cat] || .2) + .12)), new THREE.LineBasicMaterial({ color: 0x38bdf8 })); e.material.userData.own = true; e.position.set(0, 0, (DEPTH[d.cat] || .2) / 2); e.raycast = () => {}; g.add(e); }
      if (PORT_SLOTS.includes(id) && sl.psu) {
        const pr = portRect(id, sl), px = wx(pr.x + pr.w / 2), py = wy(pr.y + pr.h / 2), plugged = S.plugs[id];
        // cable management: the lead dives through a grommet hole in the motherboard tray, runs BEHIND the tray and comes out above the PSU
        const mr = slotRect('mobo', sl), bl = wx(mr.x) - .75, br = wx(mr.x + mr.w) + .75;
        const gx = id === 'cpuPwr' ? bl : id === 'sataCable' ? cx - 1.3 : br, gy = cy, hx = px, hy2 = wy(psuR.y) + .55, zb = -.55 - k * .12;
        if (plugged) {
          [[gx, gy], [hx, hy2]].forEach(([x, y]) => { const gm = box(.5, .9, .05, M(0x020617, { metalness: 0 }), x - .25, y - .45, 0); gm.raycast = () => {}; CG.add(gm); const rim = box(.62, 1.02, .03, M(0x475569), x - .31, y - .51, 0); rim.raycast = () => {}; CG.add(rim); });
        }
        CG.add(cable(plugged ? [V(cx, cy, .2), V((cx + gx) / 2, cy, .35), V(gx, gy, .3), V(gx, gy, -.2), V(gx, gy - .3, zb), V((gx + hx) / 2, (gy + hy2) / 2, zb), V(hx, hy2 + .3, zb), V(hx, hy2, -.2), V(hx, hy2, .35), V(hx, py + 1.1, 1.8), V(px, py, 2.4)] :
          [V(cx, cy, .2), V(cx, cy, .9), V(cx + .4, Math.max(-6.3, cy - .5), 1.5), V(cx + .8, Math.max(-6.4, cy - 1.0), 1.7)], CABLE_COL[id], id, -6.6)); k++;
        const pg = plugged ? box(pr.w / U, pr.h / U, .2, M(CABLE_COL[id], { metalness: 0 }), px, py, 2.2) : placeholder('port:' + id, pr.w / U, pr.h / U, .15, true, '', 0xf59e0b);
        if (plugged) pg.userData.slot = 'port:' + id; else pg.position.set(px, py, 2.2);
        CG.add(pg);
        if (!plugged) { const hd = box(.9, .5, .5, M(CABLE_COL[id], { metalness: 0 }), cx + .8, Math.max(-6.4, cy - 1.0), 1.7); hd.userData.slot = id; CG.add(hd); }
      }
      if (WALL_SLOTS.includes(id)) {
        const sx = STRIP.x + SOCKET_X[id], sy = STRIP.y + .55, plugged = S.mains[id];
        if (id === 'pcCord') {
          const ox = cw(V(RX - 2.8, 0, 0)).x;
          root.add(cable(plugged ? [cw(V(RX - .4, hy, hz)), cw(V(RX - 1.8, hy - .1, hz)), cw(V(RX - 2.8, -6.3, hz + 1.2)), V(ox, -7.5, 5.6), V(-6, -7.5, 6.4), V(sx - 3, -7.4, 6.9), V(sx, sy + .15, STRIP.z - .45)] :
            [cw(V(RX - .4, hy, hz)), cw(V(RX - 1.5, hy - .2, hz)), cw(V(RX - 2.2, hy - 1.5, hz + .4))], CABLE_COL[id], id));
        } else {
          root.add(cable(plugged ? [V(cx, cy, base + .2), V(cx - .4, cy - .5, base + 1.5), V((cx + sx) / 2, -7.2, 6.4), V(sx, sy + .15, STRIP.z - .45)] :
            [V(cx, cy, base + .2), V(cx + .3, cy - .4, base + 1.2), V(cx + .5, Math.max(-6.6, cy - 1.2), base + 1.9)], CABLE_COL[id], id));
        }
        const pg = plugged ? box(1.3, .5, .8, M(CABLE_COL[id], { metalness: 0 }), sx, sy, STRIP.z - .85) : placeholder('outlet:' + id, 1.5, .5, .9, true, '', 0xf59e0b);
        if (plugged) pg.userData.slot = 'outlet:' + id; else pg.position.set(sx, sy, STRIP.z - .9);
        root.add(pg);
        if (!plugged) {   // loose plug head on the end of the cord: grab it and drag it to the glowing socket
          const hd = new THREE.Group(); hd.userData.slot = id;
          if (id === 'pcCord') hd.position.set(RX - 2.2, hy - 1.5, hz + .4); else hd.position.set(cx + .5, Math.max(-6.6, cy - 1.2), base + 1.9);
          hd.add(box(1.1, .8, .7, M(0xf8fafc, { metalness: 0 })));
          hd.add(box(.12, .35, .5, M(0xcbd5e1), -.25, 0, .5)); hd.add(box(.12, .35, .5, M(0xcbd5e1), .25, 0, .5));
          HG.add(hd);
        }
      }
      if (VIDEO_SLOTS.includes(id) && sl.monitor) {
        const plugged = S.vplug[id], px = MON.x - 5.45, py = MON.y + 3.6, pz = MON.z - .1, col = CABLE_COL[id], ox = cw(V(RX - 2.6, 0, 0)).x;
        if (plugged) {
          root.add(cable([cw(V(RX - .4, hy, hz)), cw(V(RX - 1.6, hy, hz)), cw(V(RX - 2.6, -6.2, hz + 1.2)), V(ox, -7.5, 5.3), V(3, -7.5, 5.2), V(11.5, -7.5, 4.0), V(px - 1.8, py - 1.2, 1.2), V(px - .3, py, pz)], col, id));
          const hd = box(.5, .8, .6, M(col, { metalness: 0 }), px - .1, py, pz - .3); hd.userData.slot = 'vport:' + id; root.add(hd);
        } else {
          root.add(cable([cw(V(RX - .4, hy, hz)), cw(V(RX - 1.4, hy - .3, hz)), cw(V(RX - 2.0, hy - 1.2, hz + .6))], col, id));
          const hd = box(.8, .5, .5, M(col, { metalness: 0 }), RX - 2.0, hy - 1.2, hz + .4); hd.userData.slot = id; CG.add(hd);
          const pp = placeholder('vport:' + id, .5, .9, .6, true, '', 0xf59e0b); pp.position.set(px - .1, py, pz - .2); root.add(pp);
        }
      }
    } else if (d.req.every(q => sl[q]) && !(id === 'videoMobo' && sl.gpu)) {
      const g = placeholder(id, d.cat === 'video' ? Math.max(w, .9) : w, d.cat === 'video' ? Math.max(h, .9) : h, Math.max(.15, (DEPTH[d.cat] || .2) * .6), isHot(id), d.label); orient(g); HG.add(g);
    }
  });
  if (sl.mobo) addLocks(S);
  addIO(S);
  if (sl.cpu && S.paste > 0 && !sl.cooler) { const r = slotRect('cpu', sl), pr = .12 + S.paste / 100 * .8, p = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, .05, 20), M(S.paste < PASTE_MIN ? 0xe2e8f0 : S.paste <= PASTE_MAX ? 0xbbf7d0 : 0xfca5a5, { metalness: 0 })); p.rotation.x = Math.PI / 2; p.position.set(wx(r.x + r.w / 2), wy(r.y + r.h / 2), .31); p.raycast = () => {}; CG.add(p); }
  root.updateMatrixWorld(true); scr.forEach(([g, q]) => { screwWorld[q.key] = g.localToWorld(V(q.x, q.y, q.z)); });
  prev = { ...sl }; dirty = true;
}

function addIO(S) {
  const sl = S.slots; if (!sl.case) return;
  const g = new THREE.Group(), dark = M(0x0b1220), blue = M(0x2563eb);
  const lab = (t, y, z, w = 1.1, col = '#94a3b8') => { const l = label(t, w, .34, col); l.rotation.y = -Math.PI / 2; l.position.set(RX - .09, y, z); g.add(l); };
  if (sl.mobo) {
    g.add(box(.12, 5.0, 2.4, M(0x1e293b), RX, 1.4, -.1));
    lab('BACK OF THE PC: I/O PANEL', 4.2, 1.1, 2.3, '#e2e8f0');
    USB_SLOTS.forEach(k => { const u = usbRect(k), y = wy(u.y + u.h / 2); g.add(box(.05, .5, .8, dark, RX - .07, y, -.1)); g.add(box(.06, .2, .5, blue, RX - .08, y, .05)); lab(k === 'kbd' ? 'USB keyboard' : 'USB mouse', y, 1.45); });
    if (!sl.gpu || sl.videoMobo) { const y = wy(SLOTS.videoMobo.abs.y + 11); g.add(box(.05, .5, .8, dark, RX - .07, y, -.1)); lab('HDMI (board)', y, 1.45); }
    if (sl.gpu) { const y = wy(SLOTS.videoGpu.abs.y + 11); g.add(box(.05, .5, .8, dark, RX - .07, y, .45)); g.add(box(.05, 1.2, .1, M(0xcbd5e1), RX - .05, y, .3)); lab('HDMI (graphics card)', y, 1.8, 1.2); }
    [0xf472b6, 0x4ade80].forEach((c, i) => { const j = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .1, 12), M(c)); j.rotation.z = Math.PI / 2; j.position.set(RX - .08, wy(240 + i * 14), .3); g.add(j); });
  }
  if (sl.psu) {
    const pr = slotRect('psu', sl), py = wy(pr.y + pr.h / 2);
    g.add(box(.12, 2.3, 2.6, M(0x111827), RX, py, 0));
    g.add(box(.06, .8, 1.0, dark, RX - .07, py + .35, 1.0));
    [1.2, 1.45, 1.7].forEach(z => g.add(box(.04, .3, .12, M(0x94a3b8), RX - .1, py + .35, z)));
    lab('POWER IN (cord)', py + .95, 1.5, 1.4, '#e2e8f0');
    g.add(box(.06, .8, .55, M(0x1f2937), RX - .07, py - .55, .2));
    const sw = new THREE.Group(); sw.userData.slot = 'psusw';
    sw.add(box(.12, .4, .35, M(S.psuSw ? 0x22c55e : 0xef4444), RX - .12, py - .55 + (S.psuSw ? .12 : -.12), .3));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.0, .9), hitMat); hit.position.set(RX - .15, py - .55, .47); sw.add(hit); g.add(sw);
    lab(S.psuSw ? 'switch: I (ON)' : 'switch: O (OFF)', py - .55, 1.7, 1.3, S.psuSw ? '#4ade80' : '#f87171');
  }
  CG.add(g);
}
const lockMats = {};
const lockMat = c => lockMats[c] || (lockMats[c] = new THREE.MeshBasicMaterial({ color: c }));
const hitMat = T ? new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }) : null;
function addLocks(S) {
  const sl = S.slots, cr = slotRect('cpu', sl), w = cr.w / U, h = cr.h / U, cx = wx(cr.x + cr.w / 2), cy = wy(cr.y + cr.h / 2);
  const up = !!sl.cpu && !S.locks.cpu, lv = new THREE.Group();
  lv.position.set(cx + w / 2 + .32, cy - h / 2, .3); lv.rotation.x = up ? 1.2 : 0;
  const col = lockMat(up ? 0xf59e0b : 0x22c55e);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, h, 8), col); bar.position.y = h / 2; bar.raycast = () => {}; lv.add(bar);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), col); knob.position.y = h; knob.raycast = () => {}; lv.add(knob);
  if (sl.cpu) { const hit = new THREE.Mesh(new THREE.BoxGeometry(1.0, h + .8, 1.0), hitMat); hit.position.set(0, h / 2, .2); lv.add(hit); lv.userData.slot = 'lock:cpu'; }
  CG.add(lv);
  ['ram1', 'ram2'].forEach(k => {
    const r = slotRect(k, sl), rw = r.w / U, rh = r.h / U, rx = wx(r.x + r.w / 2), ry = wy(r.y + r.h / 2), has = !!sl[k], open = !has || !S.locks[k];
    [-1, 1].forEach(end => {
      const g = new THREE.Group(); g.position.set(rx, ry + end * (rh / 2 + .13), .45); g.rotation.x = open ? end * .75 : 0;
      const m = new THREE.Mesh(new THREE.BoxGeometry(rw + .28, .26, .6), lockMat(!has ? 0x64748b : open ? 0xf59e0b : 0x22c55e)); m.raycast = () => {}; g.add(m);
      if (has) { const hit = new THREE.Mesh(new THREE.BoxGeometry(rw + .9, .9, 1.0), hitMat); g.add(hit); g.userData.slot = 'lock:' + k; }
      CG.add(g);
    });
  });
}
function fit() {
  if (!ok) return;
  const w = host.clientWidth || 1, h = host.clientHeight || 1, asp = w / h, t = Math.tan(cam.fov * Math.PI / 360);
  R.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix();
  const d = Math.max(38 / (2 * t * asp), 19 / (2 * t)); ctrl.maxDistance = d * 2.2; ctrl.minDistance = 3;
  dirty = true; return d;
}
function resetCamera() { const d = fit(); cam.position.set(CAM_TARGET.x + 8, 2.6, d * .97); ctrl.target.copy(CAM_TARGET); ctrl.update(); dirty = true; }

function frame(now) {
  requestAnimationFrame(frame);
  if (!ok || !visible) return;
  const pr = R.getPixelRatio();
  if (host.clientWidth && (Math.abs(R.domElement.width - host.clientWidth * pr) > 2 || Math.abs(R.domElement.height - host.clientHeight * pr) > 2)) { if (placed && touched) fit(); else { resetCamera(); placed = host.clientHeight > 50; } }
  const dt = Math.min(.05, (now - last) / 1000); last = now; let busy = false;
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i], t = Math.min(1, (now - a.t0) / a.dur), e = 1 - Math.pow(1 - t, 3);
    a.g.position.z = a.to + (1 - e) * 5; busy = true; if (t >= 1) anims.splice(i, 1);
  }
  if (power !== 'off') { fans.forEach(f => f.rotation.z -= dt * 16); busy = true; }
  if (power === 'on') {
    bladeMat.emissive.setHSL((now / 4000) % 1, 1, .5); bladeMat.emissiveIntensity = .9; rgbMat.color.setHSL((now / 3000) % 1, 1, .55);
    ledMat.color.set(0x4ade80); glow.color.copy(rgbMat.color); glow.intensity = 1.1;
  } else {
    bladeMat.emissive.set(0); bladeMat.emissiveIntensity = 0; rgbMat.color.set(0x64748b); glow.intensity = 0; ledMat.color.set(power === 'partial' ? 0xf59e0b : 0x475569);
  }
  if (hotMats.length) { const o = .3 + .15 * Math.sin(now / 200); hotMats.forEach(m => m.opacity = o); busy = true; }
  const moved = ctrl.update();
  if (busy || moved || dirty) { R.render(scene, cam); dirty = false; }
}

api.init = function (el) {
  host = el;
  try {
    if (!T) return false;
    R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    R.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    host.appendChild(R.domElement);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1220);
    cam = new THREE.PerspectiveCamera(38, 1, .1, 200);
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a2233, .9));
    const dl = new THREE.DirectionalLight(0xffffff, .9); dl.position.set(6, 10, 14); scene.add(dl);
    const fl = new THREE.PointLight(0x7aa7ff, .5, 40); fl.position.set(-8, 2, 10); scene.add(fl);
    const rl = new THREE.PointLight(0xcfe0ff, .9, 70); rl.position.set(-28, 4, 6); scene.add(rl);
    glow = new THREE.PointLight(0x22d3ee, 0, 22); glow.position.set(0, 0, 3.4); scene.add(glow);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(110, 50), new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: .9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -7.75, 0); scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(110, 40), new THREE.MeshStandardMaterial({ color: 0x131c2e, roughness: 1 })); wall.position.set(0, 10, -9); scene.add(wall);
    root = new THREE.Group(); scene.add(root);
    let consumed = false;
    R.domElement.addEventListener('pointerdown', e => { consumed = false; if (api.onDown && api.onDown(api.pick(e.clientX, e.clientY), e)) { ctrl.enabled = false; consumed = true; } });
    const release = () => { if (consumed) { consumed = false; ctrl.enabled = true; } };
    window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
    ctrl = new THREE.OrbitControls(cam, R.domElement);
    Object.assign(ctrl, { enablePan: true, screenSpacePanning: true, enableDamping: true, dampingFactor: .12, rotateSpeed: .8, zoomSpeed: .9, panSpeed: .9, minPolarAngle: .15, maxPolarAngle: 3.0 });
    ctrl.addEventListener('change', () => { dirty = true; });
    ctrl.addEventListener('start', () => { touched = true; });
    let down = null;
    R.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    R.domElement.addEventListener('pointerup', e => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 600 && api.onPick) api.onPick(api.pick(e.clientX, e.clientY));
      down = null;
    });
    new ResizeObserver(fit).observe(host);
    ok = true; resetCamera(); requestAnimationFrame(frame);
    R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; if (api.onFail) api.onFail(); });
    return true;
  } catch (err) { ok = false; return false; }
};
api.pick = function (cx, cy) {
  if (!ok) return null;
  const r = R.domElement.getBoundingClientRect(), v = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1));
  const rc = new THREE.Raycaster(); rc.setFromCamera(v, cam);
  for (const h of rc.intersectObjects(root.children, true)) { let o = h.object; while (o && !o.userData.slot) o = o.parent; if (o && (!api.filter || api.filter(o.userData.slot))) return o.userData.slot; }
  return null;
};
function proj(v) { const r = R.domElement.getBoundingClientRect(), p = v.clone().project(cam); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }
api.slotScreen = id => {
  if (!ok) return null;
  let o = null, o2 = null; root.traverse(c => { if (c.userData.slot === id) { if (c.isGroup && !o) o = c; else if (!o2) o2 = c; } }); o = o || o2;
  return o ? proj(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())) : null;
};
api.nearestScrew = (x, y, maxPx) => {
  if (!ok) return null; let best = null, bd = maxPx;
  Object.keys(screwWorld).forEach(k => { const p = proj(screwWorld[k]), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; const [id, i] = k.split(':'); best = { id, i: +i }; } });
  return best;
};
api.screwScreen = (id, i) => { const v = screwWorld[id + ':' + i]; return ok && v ? proj(v) : null; };
api.setVisible = v => { visible = v; if (v) requestAnimationFrame(() => { if (placed && touched) fit(); else { resetCamera(); placed = host.clientHeight > 50; } dirty = true; }); };
api.resetCamera = () => { touched = false; resetCamera(); };
api.rear = on => {
  if (!ok) return; touched = true; const d = fit();
  if (on) { ctrl.target.set(-9.4, -.3, 2.2); cam.position.set(-9.4 - d * .62, 2.4, 2.2 + 4); }
  else { cam.position.set(CAM_TARGET.x + 8, 2.6, d * .97); ctrl.target.copy(CAM_TARGET); }
  ctrl.update(); dirty = true;
};
api.sync = sync;
Object.defineProperty(api, 'ok', { get: () => ok });
window.View3D = api;
})();
