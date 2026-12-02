/* PC Builder Lab - optional 3D view (Three.js r147, bundled in /lib). Mirrors game state; game.js owns the rules. */
(() => {
'use strict';
const U = 40, wx = x => (x - 400) / U, wy = y => (300 - y) / U;       // board px -> world units
const DEPTH = { mobo: .12, cpu: .15, cooler: 1.1, ram: .5, m2: .08, gpu: 1.5, psu: 2.2, sata: 1.2, atx: .15, cpuPwr: .15, pcie: .15, sataCable: .15 };
const BASE = { mobo: 0, psu: 0, sata: 0, cpu: .12, cooler: .27, ram: .12, m2: .12, gpu: .12, atx: .12, cpuPwr: .12, pcie: .12, sataCable: 0 };
const CABLE_COL = { atx: 0xeab308, cpuPwr: 0xf97316, pcie: 0xef4444, sataCable: 0x38bdf8 };

let R, scene, cam, ctrl, root, host, ok = false, visible = false, dirty = true, powered = false, prev = {}, last = 0;
const fans = [], hotMats = [], anims = [], mats = {}, texs = {};
const bladeMat = typeof THREE !== 'undefined' ? new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x000000, roughness: .4 }) : null;
const ledMat = typeof THREE !== 'undefined' ? new THREE.MeshBasicMaterial({ color: 0x475569 }) : null;
const api = { onPick: null };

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
function fan(r, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * .08, 6, 24), M(0x64748b)); g.add(ring);
  const sp = new THREE.Group();
  for (let i = 0; i < 7; i++) { const a = new THREE.Group(); a.rotation.z = i / 7 * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(r * .8, r * .3, .03), bladeMat); b.position.x = r * .5; b.rotation.x = .5; a.add(b); sp.add(a); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .22, r * .22, .06, 12), M(0x38bdf8)); hub.rotation.x = Math.PI / 2; sp.add(hub);
  g.add(sp); fans.push(sp); return g;
}

function build(id, p, w, h) {
  const g = new THREE.Group(), cat = p.cat;
  switch (cat) {
    case 'mobo': {
      const X = v => -w / 2 + v / 330 * w, Y = v => h / 2 - v / 400 * h, SX = v => v / 330 * w, SY = v => v / 400 * h;
      g.add(box(w, h, .12, M(0x166534)));
      const dec = (x, y, ww, hh, c) => g.add(box(SX(ww), SY(hh), .03, M(c), X(x) + SX(ww) / 2, Y(y) - SY(hh) / 2, .12));
      dec(70, 60, 80, 80, 0x052e16); dec(240, 40, 22, 130, 0x052e16); dec(272, 40, 22, 130, 0x052e16); dec(70, 195, 100, 22, 0x052e16);
      dec(15, 268, 300, 10, 0x052e16); dec(302, 175, 22, 64, 0x0f172a); dec(90, 8, 70, 16, 0x0f172a); dec(250, 340, 60, 48, 0x14532d);
      const l = label(p.tag, SX(150), SY(24), '#bbf7d0'); l.position.set(X(115), Y(372), .16); g.add(l); break;
    }
    case 'cpu': {
      g.add(box(w, h, .15, M(0xcbd5e1))); g.add(box(w * .7, h * .7, .02, M(0x94a3b8), 0, 0, .15));
      const l = label('CPU', w * .6, h * .3, '#0f172a'); l.position.z = .18; g.add(l); break;
    }
    case 'cooler': {
      const dz = p.spec.height / 60; g.add(box(w, h, .2, M(0x334155)));
      for (let i = 0; i < 9; i++) g.add(box(w * .07, h * .94, dz - .2, M(0x64748b), -w * .4 + i * w * .1, 0, .2));
      g.add(box(w * .96, h * .96, .04, M(0x0f172a), 0, 0, dz - .02)); g.add(fan(Math.min(w, h) * .38, 0, 0, dz + .04)); break;
    }
    case 'ram': {
      g.add(box(w, h, .5, M(0x1e3a8a)));
      for (let i = 0; i < 4; i++) g.add(box(w * .7, h * .13, .05, M(0x0f172a), 0, h * (.33 - i * .2), .5));
      g.add(box(w, h * .03, .52, M(0xeab308), 0, -h / 2 + h * .015, 0));
      const l = label(p.tag, h * .4, w * .8, '#bfdbfe'); l.rotation.z = -Math.PI / 2; l.position.set(0, -h * .12, .53); g.add(l); break;
    }
    case 'gpu': {
      g.add(box(w, h, 1.5, M(0x334155))); g.add(box(w * .98, h * .98, .05, M(0x0f172a), 0, 0, 1.5));
      g.add(box(w * .03, h * 1.15, .9, M(0xcbd5e1), -w / 2, 0, 0));
      g.add(fan(h * .36, -w * .2, 0, 1.56)); g.add(fan(h * .36, w * .1, 0, 1.56));
      const l = label('GPU ' + p.tag, w * .22, h * .5, '#cbd5e1'); l.position.set(w * .36, 0, 1.56); g.add(l); break;
    }
    case 'm2': {
      g.add(box(w, h, .08, M(0x7c3aed))); g.add(box(w * .25, h * .8, .05, M(0x0f172a), -w * .2, 0, .08)); g.add(box(w * .25, h * .8, .05, M(0x0f172a), w * .1, 0, .08));
      const l = label('M.2', w * .2, h * .8, '#ede9fe'); l.position.set(w * .38, 0, .15); g.add(l); break;
    }
    case 'sata': {
      g.add(box(w, h, 1.2, M(0x475569))); g.add(box(w * .8, h * .4, .04, M(0x94a3b8), 0, h * .12, 1.2));
      const l = label('SATA SSD', w * .7, h * .3, '#0f172a'); l.position.set(0, h * .12, 1.25); g.add(l); break;
    }
    case 'psu': {
      g.add(box(w, h, 2.2, M(0x1f2937))); g.add(fan(h * .36, -w / 2 + h * .5, 0, 2.25));
      const l = label(`PSU ${p.spec.watts} W`, w * .5, h * .45, '#fbbf24'); l.position.set(w * .2, 0, 2.25); g.add(l); break;
    }
    default: { // cable connector
      g.add(box(w, h, .15, M(CABLE_COL[cat], { metalness: 0 })));
      const tall = h > w; for (let i = 0; i < (tall ? 6 : 4); i++) g.add(box(tall ? w * .6 : w * .12, tall ? h * .09 : h * .6, .04, M(0x0f172a), tall ? 0 : -w * .35 + i * w * .23, tall ? h * (.38 - i * .15) : 0, .15));
    }
  }
  return g;
}

function buildCase(p) {
  const g = new THREE.Group(), fr = M(0x334155), W = 18.5, H = 14, D = 3.2;
  const back = box(W, H, .15, M(0x0f172a), 0, 0, -.15); g.add(back);
  g.add(box(W, .3, D, fr, 0, H / 2, -.15)); g.add(box(W, .3, D, fr, 0, -H / 2, -.15));
  g.add(box(.3, H, D, fr, -W / 2, 0, -.15)); g.add(box(.3, H, D, fr, W / 2, 0, -.15));
  g.add(box(1.4, .3, 3, M(0x1e293b), -7, -H / 2 - .3, -.15)); g.add(box(1.4, .3, 3, M(0x1e293b), 7, -H / 2 - .3, -.15));
  const led = new THREE.Mesh(new THREE.BoxGeometry(W - .8, .08, .08), ledMat); led.position.set(0, H / 2 - .25, D - .4); g.add(led);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: 0x8ec8ff, transparent: true, opacity: .05, depthWrite: false }));
  glass.material.userData.own = true; glass.position.z = D - .1; glass.raycast = () => {}; g.add(glass);
  const l = label(p.name, 4.5, 1.1, '#475569'); l.position.set(6.3, -6.4, .01); g.add(l);
  g.userData.slot = 'case'; return g;
}
function placeholder(id, cat, w, h, hot, text) {
  const d = id === 'case' ? 3.2 : Math.max(.15, (DEPTH[cat] || .2) * .6), g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: hot ? 0x22c55e : 0x38bdf8, transparent: true, opacity: hot ? .35 : .1, depthWrite: false });
  mat.userData.own = true; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.z = d / 2; g.add(m);
  const lm = new THREE.LineBasicMaterial({ color: hot ? 0x4ade80 : 0x64748b }); lm.userData.own = true;
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lm); e.position.z = d / 2; e.raycast = () => {}; g.add(e);
  if (hot) hotMats.push(mat);
  if (Math.min(w, h) > .35 || w > 1.6 || h > 1.6) { const l = label(text, w * .9, h * .9, '#94a3b8'); l.position.z = d + .02; g.add(l); }
  g.userData.slot = id; return g;
}
function cable(from, to, col, slot, k) {
  const c = new THREE.CatmullRomCurve3([from, new THREE.Vector3(from.x, from.y, .9), new THREE.Vector3((from.x + to.x) / 2 + (k - 1.5) * .6, Math.max(from.y, to.y) * .5 + Math.min(from.y, to.y) * .5 - 1 - k * .3, 1.7 + k * .12), new THREE.Vector3(to.x + (k - 1.5) * .45, to.y + .2, to.z)]);
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 28, .07, 6), M(col, { metalness: 0, roughness: .8 })); m.userData.slot = slot; return m;
}

function sync(S, isHot, infoSlot) {
  if (!ok) return;
  root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.own) o.material.dispose(); });
  root.clear(); fans.length = 0; hotMats.length = 0; powered = !!S.powered;
  const sl = S.slots;
  if (sl.case) root.add(buildCase(PARTS[sl.case]));
  else { const c = placeholder('case', 'case', 18.5, 14, isHot('case'), 'DROP THE CASE HERE'); c.position.z = -.15; root.add(c); }
  const psuR = sl.psu && slotRect('psu', sl);
  let k = 0;
  SLOT_ORDER.forEach(id => {
    if (id === 'case') return;
    const d = SLOTS[id], r = slotRect(id, sl), w = r.w / U, h = r.h / U, cx = wx(r.x + r.w / 2), cy = wy(r.y + r.h / 2), base = BASE[d.cat], pid = sl[id];
    if (pid) {
      const g = build(id, PARTS[pid], w, h); g.position.set(cx, cy, base); g.userData.slot = id; root.add(g);
      if (prev[id] !== pid && !['atx', 'cpuPwr', 'pcie', 'sataCable'].includes(d.cat)) { g.position.z = base + 5; anims.push({ g, to: base, t0: performance.now(), dur: 380 }); }
      if (CABLE_COL[d.cat] && psuR) root.add(cable(new THREE.Vector3(cx, cy, .2), new THREE.Vector3(wx(psuR.x + psuR.w / 2), wy(psuR.y + psuR.h / 2), DEPTH.psu + .05), CABLE_COL[d.cat], id, k++));
      if (infoSlot === id) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w + .12, h + .12, DEPTH[d.cat] + .12)), new THREE.LineBasicMaterial({ color: 0x38bdf8 })); e.material.userData.own = true; e.position.set(cx, cy, base + DEPTH[d.cat] / 2); e.raycast = () => {}; root.add(e); }
    } else if (d.req.every(q => sl[q])) {
      const g = placeholder(id, d.cat, w, h, isHot(id), d.label); g.position.set(cx, cy, base); root.add(g);
    }
  });
  prev = { ...sl }; dirty = true;
}

function fit() {
  if (!ok) return;
  const w = host.clientWidth || 1, h = host.clientHeight || 1, asp = w / h, t = Math.tan(cam.fov * Math.PI / 360);
  R.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix();
  const d = Math.max(23.5 / (2 * t * asp), 17 / (2 * t)); ctrl.maxDistance = d * 1.5; ctrl.minDistance = 7;
  dirty = true; return d;
}
function resetCamera() { const d = fit(); cam.position.set(2.5, 2.2, d); ctrl.target.set(0, -.3, 0); ctrl.update(); dirty = true; }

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
  if (powered) {
    fans.forEach(f => f.rotation.z -= dt * 16); bladeMat.emissive.setHSL((now / 4000) % 1, 1, .5); bladeMat.emissiveIntensity = .9; ledMat.color.set(0x4ade80); busy = true;
  } else if (bladeMat.emissiveIntensity) { bladeMat.emissive.set(0); bladeMat.emissiveIntensity = 0; ledMat.color.set(0x475569); busy = true; }
  if (hotMats.length) { const o = .3 + .15 * Math.sin(now / 200); hotMats.forEach(m => m.opacity = o); busy = true; }
  const moved = ctrl.update();
  if (busy || moved || dirty) { R.render(scene, cam); dirty = false; }
}

api.init = function (el) {
  host = el;
  try {
    if (typeof THREE === 'undefined') return false;
    R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    R.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    host.appendChild(R.domElement);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1220);
    cam = new THREE.PerspectiveCamera(38, 1, .1, 200);
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a2233, .9));
    const dl = new THREE.DirectionalLight(0xffffff, .9); dl.position.set(6, 10, 14); scene.add(dl);
    const fl = new THREE.PointLight(0x7aa7ff, .5, 40); fl.position.set(-8, 2, 10); scene.add(fl);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 50), new THREE.MeshStandardMaterial({ color: 0x1b2433, roughness: .9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -7.75, 0); scene.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ color: 0x131c2e, roughness: 1 })); wall.position.set(0, 10, -9); scene.add(wall);
    root = new THREE.Group(); scene.add(root);
    ctrl = new THREE.OrbitControls(cam, R.domElement);
    Object.assign(ctrl, { enablePan: false, enableDamping: true, dampingFactor: .12, rotateSpeed: .7, zoomSpeed: .8, minPolarAngle: .75, maxPolarAngle: 1.7, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.1 });
    ctrl.addEventListener('change', () => { dirty = true; });
    ctrl.addEventListener('start', () => { touched = true; });
    // tap detection (ignore orbit drags)
    let down = null;
    R.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    R.domElement.addEventListener('pointerup', e => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 600 && api.onPick) api.onPick(api.pick(e.clientX, e.clientY));
      down = null;
    });
    new ResizeObserver(fit).observe(host);
    resetCamera(); ok = true; requestAnimationFrame(frame);
    R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; if (api.onFail) api.onFail(); });
    return true;
  } catch (err) { ok = false; return false; }
};
api.pick = function (cx, cy) {
  if (!ok) return null;
  const r = R.domElement.getBoundingClientRect(), v = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1));
  const rc = new THREE.Raycaster(); rc.setFromCamera(v, cam);
  for (const h of rc.intersectObjects(root.children, true)) { let o = h.object; while (o && !o.userData.slot) o = o.parent; if (o) return o.userData.slot; }
  return null;
};
let placed = false, touched = false;
api.setVisible = v => { visible = v; if (v) { requestAnimationFrame(() => { if (placed) fit(); else { resetCamera(); placed = host.clientHeight > 50; } dirty = true; }); } };
api.resetCamera = () => { touched = false; resetCamera(); };
api.sync = sync;
Object.defineProperty(api, 'ok', { get: () => ok });
window.View3D = api;
})();
