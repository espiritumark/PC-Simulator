/* PC Builder Lab - UI & game loop. Needs data.js (and optionally view3d.js) loaded first. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const SAVE_KEY = 'pcbuilderlab.v1';
let save = { xp: 0, levels: {}, badges: [], mute: false, view: '3d' };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

let S = null, timerH = 0, drag = null, use3d = false, finishT = 0, lastEntry = null;
const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const v3 = $('#view3d'), board = $('#board'), tray = $('#tray'), statusEl = $('#status'), modal = $('#modal'), menu = $('#menu'), ghost = $('#ghost'), side = $('#side');
const CABLE_COL = { atx: '#eab308', cpuPwr: '#f97316', pcie: '#ef4444', sataCable: '#38bdf8', videoGpu: '#a3e635', videoMobo: '#a3e635', pcCord: '#e2e8f0', monCord: '#94a3b8' };
const TOOL_TIPS = {
  hand: 'Hand: tap parts to inspect them. Drag parts from the tray onto the case.',
  screw: 'Screwdriver: click each screw (the round dots) to turn it, one turn per click. Tap 🪛 again to switch tighten / loosen.',
  remove: 'Remove: tap an installed part or cable to take it out. First unscrew it, unplug it and release its lever or clips.',
  paste: 'Thermal paste: press and HOLD on the CPU to squeeze paste out. Stop when the gauge is in the green zone (a pea-sized dot): too little or too much both overheat the CPU.',
  rotate: 'Rotate: tap the PSU to flip which way its fan faces.'
};

/* ---------------- sound ---------------- */
let actx = null;
function tone(f, d = .12, type = 'square', at = 0, vol = .06) {
  if (save.mute) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
const sfx = {
  click: () => tone(660, .07, 'triangle'),
  tick: () => tone(1100, .04, 'square', 0, .03),
  bad: () => tone(160, .18, 'sawtooth'),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .18, 'triangle', i * .12)),
  beeps: n => { for (let i = 0; i < n; i++) tone(880, .12, 'square', i * .22); },
  boot: () => { tone(440, .1, 'triangle'); tone(880, .15, 'triangle', .1); }
};

/* ---------------- SVG part drawings ---------------- */
function fan(cx, cy, r) {
  return `<g class="fan"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#0f172a" stroke="#64748b" stroke-width="2"/>` +
    `<path d="M${cx - r + 3} ${cy}H${cx + r - 3}M${cx} ${cy - r + 3}V${cy + r - 3}" stroke="#94a3b8" stroke-width="${Math.max(2, r / 4)}" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r / 4}" fill="#38bdf8"/></g>`;
}
function txt(x, y, size, str, fill = '#e2e8f0', extra = '') {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${fill}" text-anchor="middle" font-family="system-ui,sans-serif" ${extra}>${str}</text>`;
}
function drawPart(p, w, h, ico) {
  const m = Math.min(w, h), pw = ico || !S ? 'off' : S.power;
  switch (p.cat) {
    case 'case':
      return `<rect width="${w}" height="${h}" rx="${m * .08}" fill="#0b1220" stroke="#64748b" stroke-width="${m * .03}"/><rect x="${w * .12}" y="${h * .1}" width="${w * .76}" height="${h * .8}" rx="${m * .05}" fill="#1e293b"/>` +
        `<circle cx="${w * .8}" cy="${h * .8}" r="${m * .05}" fill="#4ade80"/>` + txt(w / 2, h * .55, m * .2, p.tag, '#94a3b8');
    case 'mobo': {
      const X = v => v / 330 * w, Y = v => v / 400 * h, r = (x, y, ww, hh, f, st = '') => `<rect x="${X(x)}" y="${Y(y)}" width="${X(ww)}" height="${Y(hh)}" fill="${f}" ${st}/>`;
      return `<rect width="${w}" height="${h}" rx="6" fill="#166534" stroke="#14532d" stroke-width="3"/>` +
        `<path d="M${X(20)} ${Y(340)}H${X(160)}V${Y(385)}M${X(190)} ${Y(30)}V${Y(230)}H${X(230)}" stroke="#4ade80" stroke-width="2" fill="none" opacity=".4"/>` +
        r(70, 60, 80, 80, '#052e16', 'stroke="#86efac" stroke-width="1.5"') + r(244, 40, 14, 130, '#052e16') + r(276, 40, 14, 130, '#052e16') +
        r(70, 195, 100, 22, '#052e16') + r(15, 268, 300, 10, '#052e16', 'stroke="#86efac"') + r(302, 175, 22, 64, '#0f172a') + r(90, 8, 70, 16, '#0f172a') +
        r(250, 340, 60, 48, '#14532d', 'stroke="#4ade80"') + txt(X(115), Y(375), Math.max(7, Y(13)), p.tag, '#bbf7d0');
    }
    case 'cpu':
      return `<rect width="${w}" height="${h}" rx="4" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/><rect x="${w * .15}" y="${h * .15}" width="${w * .7}" height="${h * .7}" fill="#94a3b8"/>` +
        `<path d="M0 0L${w * .22} 0L0 ${h * .22}Z" fill="#f59e0b"/>` + txt(w / 2, h * .5, m * .22, 'CPU', '#0f172a') + txt(w / 2, h * .72, m * .12, p.tag, '#1e293b');
    case 'cooler':
      return `<rect width="${w}" height="${h}" rx="8" fill="#475569" stroke="#94a3b8" stroke-width="2"/>` +
        `<path d="${[1, 2, 3, 4, 5].map(i => `M${w * i / 6} 4V${h - 4}`).join('')}" stroke="#334155" stroke-width="3"/>` + fan(w / 2, h / 2, m * .36) + txt(w / 2, h - 5, m * .1, p.tag, '#e2e8f0');
    case 'ram':
      return `<rect width="${w}" height="${h}" rx="1.5" fill="#0f3d2e" stroke="#064e3b"/>` +
        `<rect x="${w * .1}" y="${h * .02}" width="${w * .8}" height="${h * .66}" rx="1.5" fill="#1e3a8a" stroke="#3b82f6" stroke-width=".8"/>` +
        [0, 1, 2, 3].map(i => `<rect x="${w * .25}" y="${h * (.05 + i * .15)}" width="${w * .5}" height="${h * .09}" fill="#0f172a"/>`).join('') +
        `<rect x="${w * .15}" y="${h * .72}" width="${w * .7}" height="${h * .18}" fill="#0f172a" opacity=".6"/><rect y="${h - 5}" width="${w}" height="5" fill="#eab308"/>` +
        (pw === 'on' ? `<rect class="rgb" x="${w * .38}" y="2" width="${w * .24}" height="${h * .62}" fill="#22d3ee"/>` : '') +
        (ico ? '' : `<text transform="translate(${w * .8} ${h * .62}) rotate(-90)" font-size="${Math.max(5, w * .5)}" font-weight="700" fill="#bfdbfe" font-family="system-ui,sans-serif">${p.tag}</text>`);
    case 'gpu':
      return `<rect width="${w}" height="${h}" rx="5" fill="#334155" stroke="#94a3b8" stroke-width="2"/><rect width="${w * .03}" height="${h}" fill="#cbd5e1"/>` +
        fan(w * .3, h / 2, h * .38) + fan(w * .66, h / 2, h * .38) + txt(w * .92, h * .6, h * .26, 'GPU', '#94a3b8') + txt(w * .5, h - 3, Math.max(7, h * .15), p.tag, '#cbd5e1') +
        (pw === 'on' ? `<rect class="rgb" x="${w * .05}" y="2" width="${w * .9}" height="3" fill="#22d3ee"/>` : '');
    case 'm2':
      return `<rect width="${w}" height="${h}" rx="3" fill="#7c3aed" stroke="#c4b5fd"/><rect x="${w * .15}" y="3" width="${w * .25}" height="${h - 6}" fill="#0f172a"/><rect x="${w * .45}" y="3" width="${w * .25}" height="${h - 6}" fill="#0f172a"/>` + txt(w * .85, h * .7, h * .5, p.real ? 'NVMe' : 'M.2', '#ede9fe');
    case 'sata':
      return `<rect width="${w}" height="${h}" rx="6" fill="#475569" stroke="#94a3b8" stroke-width="2"/><rect x="${w * .1}" y="${h * .2}" width="${w * .8}" height="${h * .35}" rx="3" fill="#94a3b8"/>` + txt(w / 2, h * .42, h * .22, 'SATA DRIVE', '#0f172a') + txt(w / 2, h * .85, h * .17, p.tag, '#e2e8f0');
    case 'psu': {
      const dir = ico || !S ? 'down' : S.orient.psu;
      return `<rect width="${w}" height="${h}" rx="6" fill="#1f2937" stroke="#94a3b8" stroke-width="2"/>` + fan(h * .5, h / 2, h * .36) +
        txt(w * .68, h * .3, h * .24, p.spec.watts + ' W', '#fbbf24') + (p.real ? txt(w * .68, h * .75, h * .13, p.tag, '#cbd5e1') : '') + txt(w * .68, h * .52, h * .15, (p.spec.ff ? p.spec.ff + ' · ' : '') + 'fan ' + (dir === 'down' ? '▼ down' : '▲ up'), '#94a3b8');
    }
    case 'monitor': {
      const scr = pw === 'on' ? '#1d4ed8' : '#05070b';
      let g = `<rect width="${w}" height="${h}" rx="6" fill="#0f172a" stroke="#94a3b8" stroke-width="2"/><rect x="6" y="6" width="${w - 12}" height="${h * .68}" fill="${scr}"/>`;
      if (pw === 'on') g += `<rect x="${w * .12}" y="${h * .14}" width="${w * .35}" height="${h * .26}" fill="#93c5fd" opacity=".9"/><rect x="${w * .5}" y="${h * .2}" width="${w * .35}" height="${h * .2}" fill="#bfdbfe" opacity=".8"/><rect x="6" y="${h * .6}" width="${w - 12}" height="${h * .08}" fill="#0f172a"/>` + txt(w / 2, h * .53, h * .1, '✔ SYSTEM BOOTED', '#fff');
      else if (pw === 'partial') g += txt(w / 2, h * .4, h * .12, 'NO SIGNAL', '#f87171');
      return g + `<rect x="${w * .43}" y="${h * .77}" width="${w * .14}" height="${h * .1}" fill="#475569"/><rect x="${w * .3}" y="${h * .87}" width="${w * .4}" height="${h * .07}" rx="2" fill="#64748b"/>` + (ico ? txt(w / 2, h * .4, h * .2, 'MON', '#64748b') : '');
    }
    case 'fan':
      return `<rect width="${w}" height="${h}" rx="9" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>` + fan(w / 2, h / 2, m * .4) +
        [[6, 6], [w - 6, 6], [6, h - 6], [w - 6, h - 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#475569"/>`).join('') + txt(w / 2, h - 2, 7, p.sub, '#94a3b8');
    case 'kbd':
      return `<rect width="${w}" height="${h}" rx="4" fill="#111827" stroke="#64748b" stroke-width="1.5"/>` +
        [0, 1, 2].map(r => [...Array(12).keys()].map(c => `<rect x="${4 + c * (w - 8) / 12}" y="${4 + r * (h - 8) / 3.2}" width="${(w - 8) / 12 - 1.5}" height="${(h - 8) / 3.2 - 2}" rx="1" fill="#334155"/>`).join('')).join('') +
        `<rect x="${w * .25}" y="${h - 12}" width="${w * .5}" height="7" rx="1" fill="#334155"/>`;
    case 'mouse':
      return `<rect width="${w}" height="${h}" rx="${w * .45}" fill="#1f2937" stroke="#94a3b8" stroke-width="1.5"/><path d="M${w / 2} 2V${h * .42}M3 ${h * .42}H${w - 3}" stroke="#64748b" stroke-width="1.5"/><rect x="${w / 2 - 2}" y="${h * .12}" width="4" height="${h * .16}" rx="2" fill="#38bdf8"/>`;
    case 'atx': case 'cpuPwr': case 'pcie': case 'sataCable': case 'video': case 'pcCord': case 'monCord': {
      const col = p.cat === 'video' ? '#a3e635' : CABLE_COL[p.cat];
      return `<rect width="${w}" height="${h}" rx="3" fill="${col}" stroke="#0f172a" stroke-width="1.5"/>` +
        (p.cat === 'video' ? txt(w / 2, h * .62, Math.min(11, h * .4), 'HDMI', '#0f172a') : (p.cat === 'pcCord' || p.cat === 'monCord') ? txt(w / 2, h * .68, Math.min(11, h * .5), 'AC', '#0f172a') :
         h > w ? [0, 1, 2, 3, 4, 5].map(i => `<rect x="${w * .2}" y="${h * (.07 + i * .15)}" width="${w * .6}" height="${h * .09}" fill="#0f172a"/>`).join('') :
         [0, 1, 2, 3].map(i => `<rect x="${w * (.08 + i * .22)}" y="${h * .2}" width="${w * .14}" height="${h * .6}" fill="#0f172a"/>`).join(''));
    }
  }
  return '';
}
const natural = cat => { const s = SLOTS[Object.keys(SLOTS).find(k => SLOTS[k].cat === cat)]; const r = s.abs || s.loc; return [r.w, r.h]; };
const iconSvg = pid => {
  const p = PARTS[pid];
  if (p.cat === 'ram') return `<svg viewBox="-3 -3 136 40" preserveAspectRatio="xMidYMid meet"><g transform="translate(0 34) rotate(-90)">${drawPart(p, 34, 130, true)}</g></svg>`;
  const [w, h] = natural(p.cat); return `<svg viewBox="-3 -3 ${w + 6} ${h + 6}" preserveAspectRatio="xMidYMid meet">${drawPart(p, w, h, true)}</svg>`; };

/* ---------------- state ---------------- */
const ctx = () => ({ plugs: S.plugs, screws: S.screws, pasted: S.pasted, paste: S.paste, vplug: S.vplug, usb: S.usb, panel: S.panel, psuSw: S.psuSw, orient: S.orient, mains: S.mains, locks: S.locks });
function startLevel(id) {
  const L = LEVELS.find(l => l.id === id), su = L.setup();
  clearInterval(timerH); clearTimeout(finishT);
  S = { L, slots: { ...(su.pre || {}) }, inv: [...(su.pool || [])], sel: null, info: null, strap: !!L.strapOn, strapWarned: false, mistakes: 0, hints: 0,
        t0: Date.now(), booted: false, power: 'off', done: false, lastDiag: null, tool: 'hand', screwDir: 'in' };
  const c = fullCtx(S.slots); if (su.patch) su.patch(c);
  Object.assign(S, { plugs: c.plugs, screws: c.screws, pasted: c.pasted, paste: c.paste, vplug: c.vplug, usb: c.usb, psuSw: L.mode === 'build' ? false : c.psuSw !== false, panel: L.mode === 'build' || L.mode === 'sandbox' ? false : !!S.slots.case, orient: c.orient, mains: c.mains, locks: c.locks, turns: {} });
  Object.keys(SCREWS).forEach(k => { if (S.slots[k]) S.turns[k] = Array.from({ length: SCREWS[k] }, (_, i) => i < (S.screws[k] || 0) ? TURNS : 0); });
  if (L.mode === 'teardown') { S.power = 'on'; S.booted = true; }
  timerH = setInterval(hud, 1000);
  menu.hidden = true; modal.hidden = true; side.classList.remove('open');
  refresh();
  say(L.mode === 'teardown' ? '⏻ This PC is running and plugged in. Press POWER OFF, unplug it from the wall, put on the strap, then unplug, unscrew and remove parts.' :
      L.guided ? '🧤 Safety first! Tap the glove in the tool bar to put on your anti-static strap, then follow the glowing steps. (Tip: tap ❓ for how to play.)' :
      L.mode === 'fix' ? 'This PC is not working. Press POWER ON to see the symptoms, then fix it. Tools are in the tool bar.' :
      'Drag parts onto the glowing slots. Use the tool bar for screws, paste and the anti-static strap.', 'good');
}
const elapsed = () => Math.floor((Date.now() - S.t0) / 1000);
function calcScore() { return S.L.mode === 'sandbox' ? 0 : Math.max(0, 1000 - 50 * S.mistakes - 100 * S.hints - 2 * Math.max(0, elapsed() - S.L.par)); }
function hud() {
  if (!S) return;
  if (!S.done) S._t = elapsed();
  const t = S._t || 0;
  $('#timer').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  $('#score').textContent = S.L.mode === 'sandbox' ? '∞' : calcScore();
  $('#miss').textContent = '✖ ' + S.mistakes;
  $('#lvlTitle').textContent = `${S.L.icon} ${S.L.title}`;
  const on = S.power !== 'off';
  $('#btnPower').style.display = S.L.mode === 'teardown' && !on ? 'none' : '';
  $('#btnPower').textContent = on ? '⏻ POWER OFF' : '⏻ POWER ON'; $('#btnPower').classList.toggle('off', on);
  $('#btnMute').textContent = save.mute ? '🔇' : '🔊';
}
function say(msg, kind = '') { statusEl.textContent = msg; statusEl.className = kind; void statusEl.offsetWidth; }
function mistake(msg, count = true) { if (count && S.L.mode !== 'sandbox') S.mistakes++; say('✖ ' + msg, 'bad'); sfx.bad(); hud(); }
const wrong = msg => mistake(msg, false);
const touch = () => { S.power = 'off'; S.booted = false; };
const INTERNAL = cat => !['monitor', 'video', 'pcCord', 'monCord', 'kbd', 'mouse'].includes(cat);
function live(cat) {
  if (S.L.mode === 'sandbox' || !INTERNAL(cat)) return false;
  if (S.slots.pcCord && S.mains.pcCord) {
    mistake(S.power !== 'off' ? '⚠ Danger! The PC is switched ON and plugged in. Press POWER OFF, then unplug the power cord from the wall socket before touching anything inside.' :
      '⚠ Danger! The PC is still plugged into the wall. Unplug its power cord from the wall socket before touching anything inside.');
    return true;
  }
  if (S.panel && S.slots.case && cat !== 'case') { S.panel = false; sfx.click(); say('🪟 You took the side panel off to reach the parts inside (put it back when you are done).', 'good'); }
  return false;
}
function togglePanel() {
  if (!S || S.done) return;
  if (!S.slots.case) return wrong('There is no case yet - drop the case in first.');
  if (S.panel && S.L.mode !== 'sandbox' && S.slots.pcCord && S.mains.pcCord) return mistake('⚠ Danger! Unplug the PC power cord from the wall socket before you take the side panel off.');
  S.panel = !S.panel; sfx.click();
  say(S.panel ? '🪟 Side panel back on. The case is closed: dust stays out and the fans can channel the air.' : '🪟 Side panel off. You can now reach every part inside.', 'good'); refresh();
}
function refresh() { renderBoard(); renderTray(); renderSide(); renderTools(); hud(); }

/* ---- guided steps / hints ---- */
function guideSteps() {
  const L = S.L, st = [{ text: 'Put on the anti-static strap (🧤 in the tool bar).', done: () => S.strap, tool: 'strap', skip: () => L.mode === 'sandbox' }];
  (L.guide || []).forEach(g => {
    const id = g === 'video' ? (S.slots.gpu ? 'videoGpu' : 'videoMobo') : g, cat = SLOTS[id].cat, nm = CATS[cat];
    st.push({ text: `Install the ${nm}.`, slot: id, done: () => !!S.slots[id],
      skip: () => !S.slots[id] && (!S.inv.some(p => PARTS[p].cat === cat) || (id === 'pcie' && !(S.slots.gpu && PARTS[S.slots.gpu].spec.cable))) });
    if (SCREWS[id]) st.push({ text: `Screw the ${nm} down: pick the 🪛 screwdriver and tap it until all ${SCREWS[id]} screws are tight.`, tool: 'screw', done: () => (S.screws[id] || 0) >= SCREWS[id], skip: () => !S.slots[id] });
    if (id === 'cpu') st.push({ text: 'Lock the CPU: tap the glowing lever to press it down.', lock: 'cpu', done: () => !!S.locks.cpu, skip: () => !S.slots.cpu });
    if (id === 'ram1' || id === 'ram2') st.push({ text: 'Click the RAM clips shut: tap the glowing clips on the stick.', lock: id, done: () => !!S.locks[id], skip: () => !S.slots[id] });
    if (id === 'cpu') st.push({ text: 'Apply thermal paste: pick the 🧴 tool, then press and HOLD on the CPU until the gauge reaches the green zone (a pea-sized dot).', tool: 'paste', done: () => (S.paste || 0) >= PASTE_MIN && S.paste <= PASTE_MAX, skip: () => !S.slots.cpu });
    if (PORT_SLOTS.includes(id)) st.push({ text: `Plug the other end of the ${nm} into the glowing port on the PSU (drag the cable end to the port).`, port: id, done: () => !!S.plugs[id], skip: () => !S.slots[id] });
    if (USB_SLOTS.includes(id)) st.push({ text: `Plug the ${nm}'s USB end into its glowing port on the PC's rear I/O panel (drag the plug there).`, port: 'usb', done: () => !!S.usb[id], skip: () => !S.slots[id] });
    if (VIDEO_SLOTS.includes(id)) st.push({ text: 'Plug the other end of the HDMI cable into the glowing HDMI port on the monitor (drag it there).', port: 'vport', done: () => !!S.vplug[id], skip: () => !S.slots[id] });
    if (WALL_SLOTS.includes(id)) st.push({ text: `Plug the other end of the ${nm} into the glowing wall socket (drag it there).`, port: 'outlet', done: () => !!S.mains[id], skip: () => !S.slots[id] });
  });
  st.push({ text: 'Turn the PC round (🔄 Rear view in the tool bar) and flip the PSU rocker switch to I (on).', rear: true, done: () => S.psuSw !== false, skip: () => !S.slots.psu });
  st.push({ text: 'Close the side panel: tap 🪟 Panel in the tool bar.', tool: 'panel', done: () => S.panel, skip: () => !S.slots.case || L.mode === 'sandbox' });
  return st;
}
const nextStep = () => S.L.guided ? guideSteps().find(s => !s.done() && !(s.skip && s.skip())) || null : null;

/* ---------------- rendering ---------------- */
function isHot(id) {
  if (id.startsWith('port:')) { const k = id.slice(5); return !!S.slots[k] && !S.plugs[k]; }
  if (id.startsWith('lock:')) { const k = id.slice(5); return !!S.slots[k] && !S.locks[k]; }
  if (id === 'videoMobo' && S.slots.gpu && !S.slots.videoMobo) return false;
  if (id.startsWith('usb:')) { const k = id.slice(4); return !!S.slots[k] && !S.usb[k]; }
  if (id.startsWith('vport:')) { const k = id.slice(6); return !!S.slots[k] && !S.vplug[k]; }
  if (id.startsWith('outlet:')) { const k = id.slice(7); return !!S.slots[k] && !S.mains[k]; }
  const sel = S.sel && PARTS[S.sel];
  if (sel && sel.cat === SLOTS[id].cat && !S.slots[id]) return true;
  const n = nextStep(); return !!(n && n.slot === id && !S.slots[id]);
}
function screwPts(id, r) {
  const i = 7;
  if (id === 'gpu') return [[r.x + i + 4, r.y + r.h / 2], [r.x + r.w - i, r.y + r.h / 2]];
  if (id === 'm2') return [[r.x + r.w - 6, r.y + r.h / 2]];
  if (id === 'sata') return [[r.x + i, r.y + r.h / 2], [r.x + r.w - i, r.y + r.h / 2]];
  return [[r.x + i, r.y + i], [r.x + r.w - i, r.y + i], [r.x + i, r.y + r.h - i], [r.x + r.w - i, r.y + r.h - i]];
}
function renderBoard() {
  if (use3d) { View3D.sync(S, isHot, S.info && S.info.slot); return; }
  const sl = S.slots, ctr = r => [r.x + r.w / 2, r.y + r.h / 2];
  let h = `<g class="${S.power}">`;
  if (sl.case) {
    const c = PARTS[sl.case];
    h += `<g class="inst ${S.info && S.info.slot === 'case' ? 'insp' : ''}" data-slot="case"><rect class="caseFrame" x="30" y="20" width="740" height="560" rx="16"/>` +
      `<rect x="48" y="38" width="704" height="524" rx="10" fill="#0f172a" opacity=".6"/>` + txt(700, 560, 14, c.name, '#475569') + `<circle class="led" cx="745" cy="45" r="6"/></g>`;
  } else {
    h += `<rect class="slot ${isHot('case') ? 'hot' : ''}" data-slot="case" x="30" y="20" width="740" height="560" rx="16"/>` + txt(400, 300, 24, 'DROP THE CASE HERE', '#64748b', 'pointer-events="none"');
  }
  if (sl.case && sl.mobo) {
    h += `<rect x="32" y="138" width="170" height="196" rx="6" fill="#1e293b" stroke="#475569" pointer-events="none"/>` + txt(117, 150, 9, 'REAR I/O PANEL (back of the PC)', '#94a3b8', 'pointer-events="none"');
    [['kbd', 'USB: keyboard'], ['mouse', 'USB: mouse'], ...((!sl.gpu || sl.videoMobo) ? [['videoMobo', 'HDMI: motherboard']] : []), ...(sl.gpu ? [['videoGpu', 'HDMI: graphics card']] : [])].forEach(([k, t]) => {
      const q = k === 'kbd' || k === 'mouse' ? usbRect(k) : SLOTS[k].abs;
      h += `<text x="72" y="${q.y + q.h / 2 + 3}" font-size="8" fill="#94a3b8" font-family="system-ui,sans-serif" pointer-events="none">${t}</text>`;
      if (k === 'videoGpu' && !sl.gpu) h += `<text x="72" y="${q.y + q.h / 2 + 13}" font-size="7" fill="#64748b" font-family="system-ui,sans-serif" pointer-events="none">(needs a graphics card)</text>`;
    });
    h += `<circle cx="51" cy="240" r="4" fill="#4ade80" pointer-events="none"/><circle cx="51" cy="254" r="4" fill="#f472b6" pointer-events="none"/><text x="72" y="250" font-size="8" fill="#94a3b8" font-family="system-ui,sans-serif" pointer-events="none">audio</text>`;
    USB_SLOTS.forEach(k => {
      const q = usbRect(k), [qx, qy] = ctr(q), has = !!sl[k], pl = has && S.usb[k];
      if (has) {
        const [cx, cy] = ctr(slotRect(k, sl));
        h += `<path d="${pl ? `M${cx} ${cy} C${cx} ${cy + 110} ${qx + 140} ${qy + 330} ${qx} ${qy}` : `M${cx} ${cy} q-4 26 -14 34`}" stroke="#6b7280" stroke-width="3" fill="none" opacity=".9" pointer-events="none"/>`;
        if (!pl) h += `<g data-slot="${k}"><rect x="${cx - 32}" y="${cy + 26}" width="22" height="12" rx="2" fill="#cbd5e1" stroke="#f59e0b" stroke-width="2"/><rect x="${cx - 28}" y="${cy + 30}" width="14" height="4" fill="#2563eb"/></g>`;
      }
      h += `<rect class="port ${pl ? 'plugged' : has ? 'hot' : ''}" ${has ? `data-slot="usb:${k}"` : ''} x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" rx="3" style="${pl ? 'fill:#cbd5e1' : ''}"/><text class="slbl" x="${qx}" y="${qy + 3}" style="font-size:8px;${pl ? 'fill:#0f172a' : ''}" pointer-events="none">USB</text>`;
    });
  }
  SLOT_ORDER.forEach(id => {
    if (id === 'case') return;
    const d = SLOTS[id], r = slotRect(id, sl), pid = sl[id];
    if (pid) {
      h += `<g class="inst ${S.info && S.info.slot === id ? 'insp' : ''}" data-slot="${id}" transform="translate(${r.x} ${r.y})">${drawPart(PARTS[pid], r.w, r.h)}</g>`;
    } else if (d.req.every(q => sl[q]) && !(id === 'videoMobo' && sl.gpu)) {
      h += `<rect class="slot ${isHot(id) ? 'hot' : ''}" ${S.sel ? '' : 'pointer-events="none" '}data-slot="${id}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>` +
        `<text class="slbl" x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + 3}" style="font-size:${Math.min(11, Math.max(6, r.h * .5, Math.min(r.w * .28, 9)))}px">${d.label}</text>`;
    }
  });
  if (sl.mobo) {
    const sc = FF_SCALE[PARTS[sl.mobo].spec.ff], cr = slotRect('cpu', sl), up = !!sl.cpu && !S.locks.cpu, hotL = isHot('lock:cpu');
    const lx = cr.x + cr.w + 8 * sc, ly = cr.y + cr.h, ex = up ? lx + 38 * sc : lx, ey = up ? ly - 44 * sc : cr.y + 4 * sc;
    h += `<g class="lever ${up ? 'up' : 'down'} ${hotL ? 'hot' : ''}" ${sl.cpu ? 'data-slot="lock:cpu"' : ''}><rect x="${lx - 12}" y="${cr.y - 6}" width="${58 * sc}" height="${cr.h + 12}" fill="transparent"/>` +
      `<line x1="${lx}" y1="${ly}" x2="${ex}" y2="${ey}" stroke-width="${5 * sc}" stroke-linecap="round"/><circle cx="${ex}" cy="${ey}" r="${5.5 * sc}"/></g>`;
    ['ram1', 'ram2'].forEach(k => {
      const q = slotRect(k, sl), has = !!sl[k], open = !has || !S.locks[k], hotC = isHot('lock:' + k);
      [-1, 1].forEach(end => {
        const px = q.x + q.w / 2, py = end < 0 ? q.y - 3 * sc : q.y + q.h + 3 * sc, cw = q.w + 8 * sc, ch = 7 * sc;
        h += `<g class="clip ${open ? 'open' : 'shut'} ${hotC ? 'hot' : ''}" ${has ? `data-slot="lock:${k}"` : ''}><rect x="${px - cw / 2 - 5}" y="${py - 11 * sc}" width="${cw + 10}" height="${22 * sc}" fill="transparent"/>` +
          `<rect x="${px - cw / 2}" y="${py - ch / 2}" width="${cw}" height="${ch}" rx="2" transform="rotate(${open ? end * 32 : 0} ${px} ${py + end * 3})"/></g>`;
      });
    });
  }
  if (sl.cpu && S.paste > 0 && !sl.cooler) { const [x, y] = ctr(slotRect('cpu', sl)), z = S.paste < PASTE_MIN ? '#e2e8f0' : S.paste <= PASTE_MAX ? '#bbf7d0' : '#fca5a5'; h += `<circle cx="${x}" cy="${y}" r="${(3 + S.paste * .17).toFixed(1)}" fill="${z}" opacity=".9" pointer-events="none"/>`; }
  Object.keys(SCREWS).forEach(id => {
    if (!sl[id]) return;
    screwPts(id, slotRect(id, sl)).slice(0, SCREWS[id]).forEach(([x, y], i) => {
      const t = (S.turns[id] || [])[i] || 0;
      h += `<g data-scr="${id}:${i}" transform="translate(${x} ${y})" pointer-events="none"><circle class="scr ${t >= TURNS ? 'in' : 'out'}" r="5.5"/><line x1="-3.6" x2="3.6" stroke="#0f172a" stroke-width="1.8" transform="rotate(${t * 120})"/>` +
        (t > 0 && t < TURNS ? `<circle r="8.5" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="${(t / TURNS * 53).toFixed(1)} 60" transform="rotate(-90)"/>` : '') + `</g>`;
    });
  });
  PORT_SLOTS.forEach(k => {
    if (!sl[k]) return;
    const pr = portRect(k, sl), [px, py] = ctr(pr), [cx, cy] = ctr(slotRect(k, sl));
    h += `<path d="M${cx} ${cy} Q${cx} ${py} ${S.plugs[k] ? px : cx} ${S.plugs[k] ? py : cy + 40}" stroke="${CABLE_COL[k]}" stroke-width="4" fill="none" ${S.plugs[k] ? '' : 'stroke-dasharray="5 4"'} opacity=".85" pointer-events="none"/>`;
    h += `<rect class="port ${S.plugs[k] ? 'plugged' : 'hot'}" data-slot="port:${k}" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="${pr.h}" rx="3" style="${S.plugs[k] ? 'fill:' + CABLE_COL[k] : ''}"/>` +
      `<text class="slbl" x="${px}" y="${py + 3}" style="font-size:8px;${S.plugs[k] ? 'fill:#0f172a' : ''}">${SLOTS[k].label}</text>`;
  });
  if (sl.monitor) {
    const vk = VIDEO_SLOTS.find(k => sl[k]), vp = vportRect(), [vx, vy] = ctr(vp), vpl = vk && S.vplug[vk];
    if (vk) {
      const [cx, cy] = ctr(slotRect(vk, sl));
      h += `<path d="${vpl ? `M${cx} ${cy} C${cx - 30} ${cy + 140} ${vx - 220} ${vy + 160} ${vx} ${vy}` : `M${cx} ${cy} q-6 24 -16 34`}" stroke="${CABLE_COL[vk]}" stroke-width="4" fill="none" opacity=".85" pointer-events="none"/>`;
      if (!vpl) h += `<g data-slot="${vk}"><rect x="${cx - 34}" y="${cy + 26}" width="26" height="14" rx="3" fill="#a3e635" stroke="#f59e0b" stroke-width="2"/><rect x="${cx - 30}" y="${cy + 40}" width="18" height="4" fill="#65a30d"/></g>`;
    }
    h += `<rect class="port ${vpl ? 'plugged' : vk ? 'hot' : ''}" ${vk ? `data-slot="vport:${vk}"` : ''} x="${vp.x}" y="${vp.y}" width="${vp.w}" height="${vp.h}" rx="4" style="${vpl ? 'fill:#a3e635' : ''}"/>` +
      `<text class="slbl" x="${vx}" y="${vy + 3}" style="font-size:9px;${vpl ? 'fill:#0f172a' : ''}" pointer-events="none">HDMI</text>`;
  }
  const op = OUTLET_PANEL;
  h += `<rect x="${op.x}" y="${op.y}" width="${op.w}" height="${op.h}" rx="8" fill="#e2e8f0" opacity=".1" stroke="#64748b" stroke-dasharray="4 4" pointer-events="none"/>` + txt(op.x + op.w / 2, op.y - 5, 10, 'WALL SOCKET (outside the PC)', '#94a3b8', 'pointer-events="none"');
  WALL_SLOTS.forEach(c => {
    const o = outletRect(c), has = !!sl[c], plugged = has && S.mains[c], [ox, oy] = ctr(o);
    if (has) {
      const [cx, cy] = ctr(slotRect(c, sl));
      h += `<path d="${plugged ? `M${cx} ${cy} Q${ox} ${cy} ${ox} ${oy}` : `M${cx} ${cy} q-4 26 -14 34`}" stroke="${CABLE_COL[c]}" stroke-width="4" fill="none" opacity=".85" pointer-events="none"/>`;
      if (!plugged) h += `<g data-slot="${c}"><rect x="${cx - 26}" y="${cy + 26}" width="24" height="16" rx="3" fill="#f8fafc" stroke="#f59e0b" stroke-width="2"/><rect x="${cx - 22}" y="${cy + 42}" width="3" height="6" fill="#cbd5e1"/><rect x="${cx - 9}" y="${cy + 42}" width="3" height="6" fill="#cbd5e1"/></g>`;
    }
    h += `<rect class="port ${plugged ? 'plugged' : has ? 'hot' : ''}" ${has ? `data-slot="outlet:${c}"` : ''} x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="6" style="${plugged ? 'fill:' + CABLE_COL[c] : ''}"/>` +
      `<text class="slbl" x="${ox}" y="${oy + 4}" style="font-size:11px;${plugged ? 'fill:#0f172a' : ''}">${c === 'pcCord' ? 'PC' : 'MONITOR'}</text>`;
  });
  if (sl.psu) { const sw = psuSwRect(); h += `<g data-slot="psusw" style="cursor:pointer"><rect x="${sw.x}" y="${sw.y}" width="${sw.w}" height="${sw.h}" rx="4" fill="${S.psuSw ? '#16a34a' : '#b91c1c'}" stroke="#0f172a" stroke-width="1.5"/>` + txt(sw.x + sw.w / 2, sw.y + 15, 11, S.psuSw ? 'I  ON' : 'O  OFF', '#fff', 'pointer-events="none"') + `</g>` + txt(sw.x + sw.w / 2, sw.y - 3, 7, 'PSU SWITCH', '#94a3b8', 'pointer-events="none"'); }
  if (S.panel && sl.case) h += `<rect x="30" y="20" width="740" height="560" rx="16" fill="#60a5fa" opacity=".07" pointer-events="none"/><g data-slot="panel" style="cursor:pointer"><rect x="30" y="20" width="740" height="22" rx="10" fill="#1d4ed8" opacity=".7"/>` + txt(400, 36, 12, '🪟 SIDE PANEL ON - tap here to take it off', '#e0f2fe') + '</g>';
  board.innerHTML = h + '</g>';
}
function renderTray() {
  const n = nextStep(), nextCat = n && n.slot && SLOTS[n.slot].cat;
  if (!S.inv.length) { tray.innerHTML = `<div class="empty">${S.L.mode === 'teardown' ? 'Removed parts will appear here.' : 'No spare parts.'}</div>`; return; }
  let h = '';
  TRAY_ORDER.forEach(cat => {
    const ps = S.inv.filter(id => PARTS[id].cat === cat); if (!ps.length) return;
    h += `<div class="grp">${CATS[cat]}</div>`;
    ps.forEach(id => { const p = PARTS[id]; h += `<button class="card ${S.sel === id ? 'sel' : ''} ${nextCat === cat ? 'glow' : ''}" data-id="${id}">${iconSvg(id)}<span><b>${p.name}</b><small>${p.sub}</small></span></button>`; });
  });
  tray.innerHTML = h;
}
function renderTools() {
  const n = nextStep();
  document.querySelectorAll('#tools [data-tool]').forEach(b => {
    const t = b.dataset.tool;
    b.classList.toggle('active', t === 'strap' ? S.strap : S.tool === t);
    b.classList.toggle('glow', !!(n && n.tool === t));
  });
  $('#btnPanel').classList.toggle('active', !!S.panel); $('#btnPanel').classList.toggle('glow', !!(n && n.tool === 'panel'));
  $('#panelLbl').textContent = S.panel ? 'Open panel' : 'Close panel';
  $('#tScrewLbl').textContent = S.screwDir === 'in' ? 'Tighten' : 'Loosen';
  $('#tScrewIco').textContent = S.screwDir === 'in' ? '🪛↻' : '🪛↺';
  $('#btnView').style.display = View3D.ok ? '' : 'none';
  $('#btnCam').style.display = use3d ? '' : 'none';
  $('#btnRear').style.display = use3d ? '' : 'none'; $('#rearLbl').textContent = rearOn ? 'Front view' : 'Rear view';
  { const nn = nextStep(); $('#btnRear').classList.toggle('glow', !!(nn && !rearOn && (nn.rear || ['pcCord', 'videoGpu', 'videoMobo'].includes(nn.slot) || nn.port === 'usb'))); $('#btnRear').classList.toggle('active', rearOn); }
  $('#btnViewIco').textContent = use3d ? '🧊' : '🖼️'; $('#btnViewLbl').textContent = use3d ? '3D' : '2D';
}
function renderSide() {
  const L = S.L;
  $('#mTitle').textContent = `${L.icon} ${L.title}`;
  let d = L.desc + (L.brief ? `<br><b>${L.brief}</b>` : '');
  if (L.guided) { const n = nextStep(); d += `<div class="guide">${n ? '👉 ' + n.text : '👉 All done! Press <b>POWER ON</b>.'}</div>`; }
  $('#mDesc').innerHTML = d;
  $('#mList').innerHTML = L.req(S.slots, S).map(r => `<li class="${r.ok ? 'ok' : ''}">${r.t}</li>`).join('');
  const i = S.info;
  if (!i) { $('#info').innerHTML = '<p class="muted">Tap a part in the tray or on the board to learn about it.</p>'; return; }
  const p = PARTS[i.pid]; let extra = '';
  if (i.slot) {
    if (SCREWS[i.slot]) extra += `<p>🔩 Screws: <b>${S.screws[i.slot] || 0} / ${SCREWS[i.slot]}</b></p>`;
    if (PORT_SLOTS.includes(i.slot)) extra += `<p>🔌 PSU end: <b>${S.plugs[i.slot] ? 'plugged in' : 'NOT plugged in'}</b></p>`;
    if (USB_SLOTS.includes(i.slot)) extra += `<p>🔌 PC I/O panel end: <b>${S.usb[i.slot] ? 'plugged in' : 'NOT plugged in'}</b></p>`;
    if (VIDEO_SLOTS.includes(i.slot)) extra += `<p>🖥 Monitor end: <b>${S.vplug[i.slot] ? 'plugged in' : 'NOT plugged in'}</b></p>`;
    if (WALL_SLOTS.includes(i.slot)) extra += `<p>🔌 Wall socket: <b>${S.mains[i.slot] ? 'plugged in' : 'NOT plugged in'}</b></p>`;
    if (LOCKS.includes(i.slot)) extra += `<button class="btn alt" data-act="lock" data-k="${i.slot}">${S.locks[i.slot] ? '🔓 ' + (i.slot === 'cpu' ? 'Lift lever (unlock)' : 'Open clips (unlock)') : '🔒 ' + (i.slot === 'cpu' ? 'Lock lever' : 'Close clips (lock)')}</button> `;
    if (i.slot === 'psu') extra += `<p>🌀 Fan faces: <b>${S.orient.psu}</b></p>`;
    if (i.slot === 'cpu') extra += `<p>🧴 Thermal paste: <b>${S.paste > 0 ? S.paste + '% - ' + (S.paste < PASTE_MIN ? 'too little' : S.paste <= PASTE_MAX ? 'just right' : 'too much') : 'none'}</b></p>` + (S.paste > 0 && !S.slots.cooler ? `<button class="btn alt" data-act="wipe">🧽 Wipe off paste</button> ` : '');
  }
  const LN = LEARN[p.cat], learn = LN ? `<div class="learn"><p><b>🎓 What it does:</b> ${LN.what}</p><p><b>🔗 Connects to:</b> ${LN.conn}</p><p><b>💡 Why it matters:</b> ${LN.why}</p></div>` : '';
  $('#info').innerHTML = `<p><b>${p.name}</b><br><span class="muted">${p.sub}</span></p><p>${p.info}</p>${learn}${extra}` +
    (i.slot && i.slot !== 'case' ? `<button class="btn alt" data-act="remove" data-slot="${i.slot}">Remove from case</button>` : '');
}
const setInfo = (pid, slot) => { S.info = { pid, slot }; renderSide(); };

/* ---------------- actions ---------------- */
function strapOK() {
  if (S.strap || S.L.mode === 'sandbox') return true;
  if (!S.strapWarned || S.L.mode === 'teardown') {
    S.strapWarned = true;
    mistake('⚡ Static electricity can destroy electronics! Put on the anti-static strap first (🧤 in the tool bar).', !S.L.guided);
    return false;
  }
  return true;
}
function tryPlace(pid, sid) {
  if (S.done || S.L.mode === 'teardown') return;
  if (live(PARTS[pid].cat)) return;
  if (!strapOK()) return;
  const prob = fitProblem(sid, pid, S.slots);
  if (prob) { mistake(prob, !(S.L.guided && SLOTS[sid].req.some(r => !S.slots[r]))); return; }
  const cat = PARTS[pid].cat;
  if (cat === 'cooler' && !S.locks.cpu) { mistake('Lock the CPU lever first: the cooler presses down on the CPU, so the CPU must be clamped in.'); return; }
  S.slots[sid] = pid; S.inv = S.inv.filter(x => x !== pid); S.sel = null; touch();
  if (SCREWS[sid]) { S.screws[sid] = 0; S.turns[sid] = Array(SCREWS[sid]).fill(0); }
  if (WALL_SLOTS.includes(sid)) S.mains[sid] = false;
  if (VIDEO_SLOTS.includes(sid)) S.vplug[sid] = false;
  if (USB_SLOTS.includes(sid)) S.usb[sid] = false;
  if (cat === 'case') S.panel = false;
  if (PORT_SLOTS.includes(sid)) S.plugs[sid] = false;
  if (cat === 'cpu') { S.pasted = false; S.paste = 0; S.locks.cpu = false; }
  if (cat === 'ram') S.locks[sid] = false;
  if (cat === 'psu') S.orient.psu = 'down';
  sfx.click();
  say(`✔ ${PARTS[pid].name} installed.` + (SCREWS[sid] ? ' Now fasten it: choose 🪛 and HOLD it on the part until every screw is tight.' : '') + (PORT_SLOTS.includes(sid) ? ' Now drag its other end to the glowing PSU port.' : '') + (WALL_SLOTS.includes(sid) ? ' Now drag its other end to the glowing wall socket.' : '') + (VIDEO_SLOTS.includes(sid) ? ' Now drag its other end to the glowing HDMI port on the monitor.' : '') + (USB_SLOTS.includes(sid) ? ' Now drag its USB plug to the glowing USB port on the rear I/O panel.' : '') +
    (cat === 'cpu' ? ' Now press the socket lever down to lock it (tap the lever), then add thermal paste.' : '') + (cat === 'ram' ? ' Now press the clips shut (tap the clips).' : '') + (cat === 'psu' && psuNeed(S.slots) === 'up' ? ' This case needs the PSU fan facing UP: use the 🔄 tool.' : '') +
    (cat === 'video' ? (sid === 'videoGpu' ? ' Good: the card outputs the picture.' : ' Using the motherboard port.') : ''), 'good');
  setInfo(pid, sid); refresh();
}
function tryRemove(sid) {
  if (S.done || !S.slots[sid]) return;
  const deps = dependents(sid, S.slots);
  if (deps.length) { mistake(`Remove the ${CATS[SLOTS[deps[0]].cat]} first - it is attached to or sits on this part.`); return; }
  if (live(SLOTS[sid].cat)) return;
  if (!strapOK()) return;
  if ((S.screws[sid] || 0) > 0 || (S.turns[sid] || []).some(v => v > 0)) { mistake('Unscrew it first: the screwdriver is now set to "Loosen" - hold it on the part until every screw is out.'); S.tool = 'screw'; S.screwDir = 'out'; renderTools(); return; }
  if (PORT_SLOTS.includes(sid) || WALL_SLOTS.includes(sid) || VIDEO_SLOTS.includes(sid) || USB_SLOTS.includes(sid)) { delete S.plugs[sid]; delete S.mains[sid]; delete S.vplug[sid]; delete S.usb[sid]; }   // cables just come out: unplugging is part of removing them
  if (S.plugs[sid]) { mistake('Unplug the PSU end first: drag the cable end away, or tap its port on the PSU.'); return; }
  if (S.mains[sid]) { mistake('Unplug it from the wall socket first.'); return; }
  if (S.usb[sid]) { mistake('Unplug its USB plug from the rear I/O panel first: drag it away or tap the port.'); return; }
  if (S.vplug[sid]) { mistake('Unplug the other end from the monitor first: drag the cable away from the HDMI port, or tap the port.'); return; }
  if (S.locks[sid]) { mistake(sid === 'cpu' ? 'Lift the socket lever first (tap the lever) so the CPU is released.' : 'Open the RAM clips first (tap the clips) so the stick is released.'); return; }
  const pid = S.slots[sid]; delete S.slots[sid]; delete S.screws[sid]; delete S.turns[sid]; delete S.plugs[sid]; delete S.mains[sid]; delete S.vplug[sid]; delete S.usb[sid]; delete S.locks[sid];
  if (sid === 'case') S.panel = false; S.inv.push(pid); touch(); S.info = null;
  if (sid === 'cpu') { S.pasted = false; S.paste = 0; }
  sfx.click(); say(`Removed ${PARTS[pid].name}.`, 'good'); refresh(); side.classList.remove('open');
  if (S.L.mode === 'teardown' && S.L.req(S.slots, S).every(r => r.ok)) finish();
}
function tapPort(k) {
  if (!S.slots[k]) return;
  if (live('x')) return;
  if (!strapOK()) return;
  S.plugs[k] = !S.plugs[k]; touch(); sfx.click();
  say(S.plugs[k] ? `🔌 ${CATS[SLOTS[k].cat]} plugged into the PSU.` : `Unplugged the ${CATS[SLOTS[k].cat]} from the PSU.`, 'good'); setInfo(S.slots[k], k); refresh();
}
function plugPsu(k, quiet) {
  if (!S.slots[k] || S.plugs[k]) return;
  if (live('x')) return;
  if (!strapOK()) return;
  S.plugs[k] = true; touch(); sfx.click(); say(`🔌 ${CATS[SLOTS[k].cat]} plugged into the PSU.`, 'good'); setInfo(S.slots[k], k); refresh();
}
const drv = $('#driver');
function placeDriver(id, i) {
  let p = null;
  if (use3d) p = View3D.screwScreen(id, i);
  else { const el = document.querySelector(`[data-scr="${id}:${i}"]`); if (el) { const r = el.getBoundingClientRect(); p = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } }
  if (!p) return;
  drv.style.left = p.x + 'px'; drv.style.top = p.y + 'px'; drv.classList.remove('on'); void drv.offsetWidth; drv.classList.add('on');
  clearTimeout(drv._t); drv._t = setTimeout(() => drv.classList.remove('on'), 440);
}
function nearestScrew(x, y) {
  if (use3d) return View3D.nearestScrew(x, y, 30);
  let best = null, bd = 30;
  board.querySelectorAll('[data-scr]').forEach(el => {
    const r = el.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
    if (d < bd) { bd = d; const [id, i] = el.dataset.scr.split(':'); best = { id, i: +i }; }
  });
  return best;
}
function turnScrew(id, i) {
  const n = SCREWS[id];
  if (live('x')) return;
  if (!strapOK()) return;
  const t = S.turns[id] || (S.turns[id] = Array(n).fill(0));
  if (S.screwDir === 'in') { if (t[i] >= TURNS) return say('That screw is already tight - click another screw.'); t[i]++; }
  else { if (t[i] <= 0) return say('That screw is already out - click another screw.'); t[i]--; }
  S.screws[id] = t.filter(v => v >= TURNS).length; touch();
  const allIn = t.every(v => v >= TURNS), allOut = t.every(v => v === 0), left = t.filter(v => v < TURNS).length;
  tone(t[i] >= TURNS ? 1300 : 700 + t[i] * 120, .05, 'square', 0, .035);
  say(`🔩 ${CATS[SLOTS[id].cat]}: screw ${i + 1} of ${n}, turn ${t[i]} / ${TURNS}` + (S.screwDir === 'in' ? (t[i] >= TURNS ? ' - this screw is tight!' : '') + (allIn ? ' ✔ ALL screws are tight' : ` (${left} screw${left > 1 ? 's' : ''} still loose)`) : (allOut ? ' ✔ all screws are out - you can remove the part' : '')), allIn && S.screwDir === 'in' ? 'good' : '');
  setInfo(S.slots[id], id); refresh(); placeDriver(id, i);
}
function toggleLock(k) {
  if (!S.slots[k]) return;
  if (live('x')) return;
  if (!strapOK()) return;
  if (k === 'cpu' && S.locks.cpu && S.slots.cooler) return mistake('Remove the cooler first - the lever is underneath it.');
  S.locks[k] = !S.locks[k]; touch(); sfx.click();
  say(k === 'cpu' ? (S.locks[k] ? '🔒 Lever pressed down and hooked: the CPU is clamped in. Next: thermal paste.' : '🔓 Lever lifted: the CPU is free to be removed.') :
    (S.locks[k] ? '🔒 Clips clicked shut: the RAM stick is seated.' : '🔓 Clips opened: the RAM stick can be lifted out.'), 'good');
  setInfo(S.slots[k], k); refresh();
}
function tapOutlet(c) {
  if (!S.slots[c]) return;
  S.mains[c] = !S.mains[c]; touch(); sfx.click();
  say(S.mains[c] ? `🔌 ${CATS[c]} plugged into the wall socket.` + (c === 'pcCord' ? ' The PC now has mains power: never open it while it is plugged in!' : '') :
    `Unplugged the ${CATS[c]} from the wall.` + (c === 'pcCord' ? ' Now it is safe to open the PC.' : ''), 'good');
  setInfo(S.slots[c], c); refresh();
}
function tapUsb(k) {
  if (!S.slots[k]) return;
  S.usb[k] = !S.usb[k]; touch(); sfx.click();
  say(S.usb[k] ? `🔌 ${CATS[SLOTS[k].cat]} plugged into the PC's USB port. Now the PC can use it.` : `Unplugged the ${CATS[SLOTS[k].cat]} from the PC.`, 'good'); setInfo(S.slots[k], k); refresh();
}
function tapPsuSw() {
  if (!S.slots.psu) return wrong('There is no power supply yet.');
  S.psuSw = !S.psuSw; touch(); sfx.click();
  say(S.psuSw ? '⚡ PSU switch flipped to I (on). The PSU can now deliver power when it is plugged in.' : '⭘ PSU switch flipped to O (off). The PC has no power even if it is plugged in.', 'good'); refresh();
}
function tapVport(k) {
  if (!S.slots[k]) return;
  S.vplug[k] = !S.vplug[k]; touch(); sfx.click();
  say(S.vplug[k] ? '🖥 HDMI cable plugged into the monitor.' : 'Unplugged the HDMI cable from the monitor.', 'good'); setInfo(S.slots[k], k); refresh();
}
let pasteHold = null;
function pasteBegin(id) {
  if (id === 'cooler' && !S.slots.cooler) id = 'cpu';
  if (id !== 'cpu' || !S.slots.cpu) { wrong('Thermal paste goes on the CPU only.'); return false; }
  if (live('x')) return false;
  if (S.slots.cooler) { wrong('Remove the cooler first - paste goes between the CPU and the cooler.'); return false; }
  if (!strapOK()) return false;
  if (!S.locks.cpu) { wrong('Lock the CPU first: press the socket lever down, then apply the paste.'); return false; }
  if (S.paste >= 100) { wrong('That is far too much paste. Wipe it off (select the CPU, then 🧽 Wipe off paste) and start again.'); return false; }
  S.pasted = true; touch(); pasteTick();
  pasteHold = setInterval(pasteTick, 110);
  return true;
}
function pasteTick() {
  S.paste = Math.min(100, (S.paste || 0) + 4); S.pasted = true;
  const ok = S.paste >= PASTE_MIN && S.paste <= PASTE_MAX, bar = '█'.repeat(Math.round(S.paste / 5)) + '░'.repeat(20 - Math.round(S.paste / 5));
  tone(260 + S.paste * 3, .03, 'sine', 0, .025);
  say(`🧴 [${bar}] ${S.paste}% - ${S.paste < PASTE_MIN ? 'keep holding...' : ok ? 'GOOD, a pea-sized dot. Release now!' : 'TOO MUCH! Release and wipe it off.'}`, ok ? 'good' : S.paste > PASTE_MAX ? 'bad' : '');
  renderBoard();
  if (S.paste >= 100) pasteEnd();
}
function pasteEnd() {
  if (!pasteHold) return;
  clearInterval(pasteHold); pasteHold = null;
  const v = S.paste;
  if (v < PASTE_MIN) say(`🧴 Only ${v}% - that is too little and would leave air gaps. Hold the paste tool on the CPU a bit longer (or wipe and redo).`, 'bad');
  else if (v > PASTE_MAX) mistake(`Too much paste (${v}%): it would ooze out and insulate the CPU. Wipe it off (select the CPU, then 🧽) and apply a pea-sized amount.`);
  else { sfx.click(); say(`🧴 Perfect: ${v}% - a pea-sized dot. Now fit the cooler.`, 'good'); }
  setInfo(S.slots.cpu, 'cpu'); refresh();
}
window.addEventListener('pointerup', pasteEnd); window.addEventListener('pointercancel', pasteEnd);
function wipePaste() {
  if (S.slots.cooler) return mistake('Remove the cooler first.');
  if (live('x')) return;
  if (!strapOK()) return;
  S.paste = 0; S.pasted = false; touch(); sfx.click(); say('🧽 Wiped the old paste off the CPU with a lint-free cloth.', 'good'); setInfo(S.slots.cpu, 'cpu'); refresh();
}
function tapRotate(id) {
  if (id !== 'psu') return wrong('Only the power supply can be flipped.');
  if (live('x')) return;
  if (!strapOK()) return;
  S.orient.psu = S.orient.psu === 'down' ? 'up' : 'down'; touch(); sfx.click();
  const good = psuNeed(S.slots) === S.orient.psu;
  say(`🔄 PSU fan now faces ${S.orient.psu.toUpperCase()}. ${good ? 'Good for this case.' : 'This case wants it facing ' + psuNeed(S.slots).toUpperCase() + '.'}`, good ? 'good' : 'warn'); setInfo(S.slots.psu, 'psu'); refresh();
}
function setTool(t) {
  if (!S || S.done) return;
  if (t === 'strap') { S.strap = !S.strap; say(S.strap ? '🧤 Strap on. You are grounded and safe to handle parts.' : 'Strap off.', S.strap ? 'good' : ''); sfx.click(); return refresh(); }
  if (t === 'screw' && S.tool === 'screw') S.screwDir = S.screwDir === 'in' ? 'out' : 'in';
  S.tool = t; S.sel = null; say(TOOL_TIPS[t] + (t === 'screw' ? ` Mode: ${S.screwDir === 'in' ? 'tighten' : 'loosen'}.` : '')); sfx.click(); refresh();
}
function toggleSel(id) {
  S.tool = 'hand'; S.sel = S.sel === id ? null : id;
  if (S.sel) autoRear(PARTS[S.sel].cat);
  if (S.sel) {
    setInfo(id, null); sfx.click();
    say(PARTS[id].cat === 'video' ? 'Tap the HDMI port: on the graphics card if you have one, otherwise on the motherboard.' : 'Now tap a glowing slot on the case (or drag the part there).');
  }
  renderBoard(); renderTray(); renderTools();
}

/* ---- taps on the case (2D svg or 3D canvas) ---- */
function onSlotTap(id) {
  if (!S || S.done) return;
  if (id && id.startsWith('port:')) return tapPort(id.slice(5));
  if (id && id.startsWith('outlet:')) return tapOutlet(id.slice(7));
  if (id === 'psusw') return tapPsuSw();
  if (id === 'panel') return S.sel ? wrong('Take the side panel off first (🪟 Panel) to place parts inside the case.') : togglePanel();
  if (id && id.startsWith('usb:')) return tapUsb(id.slice(4));
  if (id && id.startsWith('vport:')) return tapVport(id.slice(6));
  if (id && id.startsWith('lock:')) return toggleLock(id.slice(5));
  if (S.tool === 'paste' && id === 'cooler' && !S.slots.cooler) id = 'cpu';
  if (S.sel) {
    const p = PARTS[S.sel];
    if (!id) return wrong('Tap one of the glowing slots.');
    if (S.slots[id] || SLOTS[id].cat !== p.cat) return wrong(S.slots[id] ? 'That slot is already taken.' : `The ${p.name} does not go there. Tap a glowing slot.`);
    return tryPlace(S.sel, id);
  }
  if (!id || !S.slots[id]) return;
  if (S.tool === 'screw') return;
  if (S.tool === 'remove') return tryRemove(id);
  if (S.tool === 'paste') return;                          // paste is applied by holding (pointerdown)
  if (S.tool === 'rotate') return tapRotate(id);
  setInfo(S.slots[id], id); renderBoard(); side.classList.add('open');
}
board.addEventListener('click', e => { const el = e.target.closest('[data-slot]'); onSlotTap(el && el.dataset.slot); });
View3D.onPick = onSlotTap;
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'remove') tryRemove(a.dataset.slot);
  else if (act === 'menu') showMenu();
  else if (act === 'close') modal.hidden = true;
  else if (act === 'closeMenu') menu.hidden = true;
  else if (act === 'lock') toggleLock(a.dataset.k);
  else if (act === 'wipe') wipePaste();
  else if (act === 'saveCard') Teacher.saveCard(lastEntry);
  else if (act === 'copyCard') Teacher.copyCard(lastEntry);
  else if (act === 'profile') Teacher.openProfile(() => showMenu());
  else if (act === 'teacher') Teacher.openDashboard();
  else if (act === 'exportMine') Teacher.exportMine();
  else if (act === 'help') showHelp(0);
  else if (act === 'helpClose') { help.hidden = true; save.helpSeen = true; persist(); }
  else if (act === 'helpNext') showHelp(hp + 1);
  else if (act === 'helpPrev') showHelp(hp - 1);
  else if (act === 'play') startLevel(+a.dataset.lv);
  else if (act === 'retry') startLevel(S.L.id);
});
tray.addEventListener('click', e => { const c = e.target.closest('.card'); if (c && e.detail === 0) toggleSel(c.dataset.id); });
document.querySelectorAll('#tools [data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('#btnPanel').addEventListener('click', togglePanel);

/* ---- drag & drop: parts only go where they belong ---- */
function svgSlotAt(cx, cy) {
  const pt = board.createSVGPoint(); pt.x = cx; pt.y = cy;
  const q = pt.matrixTransform(board.getScreenCTM().inverse());
  for (const id of [...SLOT_ORDER].reverse()) {
    if (id === 'case' || !(S.slots[id] || SLOTS[id].req.every(r => S.slots[r]))) continue;
    const r = slotRect(id, S.slots);
    if (q.x > r.x - 8 && q.x < r.x + r.w + 8 && q.y > r.y - 8 && q.y < r.y + r.h + 8) return id;
  }
  const c = SLOTS.case.abs; return q.x > c.x && q.x < c.x + c.w && q.y > c.y && q.y < c.y + c.h ? 'case' : null;
}
const overBoard = (x, y) => { const r = (use3d ? v3 : board).getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
function svgToClient(x, y) { const pt = board.createSVGPoint(); pt.x = x; pt.y = y; const q = pt.matrixTransform(board.getScreenCTM()); return { x: q.x, y: q.y }; }
function slotCenter(k) {
  if (use3d) return View3D.slotScreen(k);
  const r = k === 'case' ? SLOTS.case.abs : slotRect(k, S.slots); return svgToClient(r.x + r.w / 2, r.y + r.h / 2);
}
const SNAP = 90;   // px: how close the DEVICE must be to its slot
/* The dragged device (drawn centred on the pointer) snaps to the nearest valid slot of its own type. */
function dropSlot(x, y, p) {
  let best = null, bd = 1e9;
  Object.keys(SLOTS).forEach(k => {
    const d = SLOTS[k];
    if (d.cat !== p.cat || S.slots[k] || !d.req.every(q => S.slots[q])) return;
    const c = slotCenter(k); if (!c) return;
    if (k === 'case') { best = { k, c, d: 0 }; bd = 0; return; }
    const dist = Math.hypot(c.x - x, c.y - y);
    if (dist < bd) { bd = dist; best = { k, c, d: dist }; }
  });
  return best && best.d <= (best.k === 'case' ? 1e9 : SNAP) ? best : null;
}
tray.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card'); if (!c || !S) return;
  drag = { id: c.dataset.id, x: e.clientX, y: e.clientY, on: false, card: c, target: null };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    autoRear(PARTS[drag.id].cat);
    drag.on = true; S.tool = 'hand'; S.sel = drag.id; drag.card.classList.add('drag'); ghost.innerHTML = iconSvg(drag.id); ghost.style.display = 'block';
    setInfo(drag.id, null); renderBoard(); renderTools(); say('Line the part up with a glowing slot: it snaps in when it is close enough.');
  }
  const ob = overBoard(e.clientX, e.clientY), t = ob ? dropSlot(e.clientX, e.clientY, PARTS[drag.id]) : null;
  const gx = t && t.c ? t.c.x : e.clientX, gy = t && t.c ? t.c.y : e.clientY;
  ghost.style.transform = `translate(${gx - 55}px,${gy - 42}px)`;
  ghost.classList.toggle('ok', !!t); ghost.classList.toggle('bad', ob && !t);
  drag.target = t && t.k;
});
function endDrag(e, cancel) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.on) { if (!cancel) toggleSel(d.id); return; }
  ghost.style.display = 'none'; ghost.classList.remove('ok', 'bad');
  const p = PARTS[d.id]; S.sel = null;
  if (!cancel && overBoard(e.clientX, e.clientY)) {
    if (d.target) return tryPlace(d.id, d.target);
    wrong(`Not there! Line the ${p.name} up with a glowing slot of its own type - it snaps in when it is close enough.`);
  }
  refresh();
}
window.addEventListener('pointerup', e => endDrag(e, false));
window.addEventListener('pointercancel', e => endDrag(e, true));

/* ---- hold-to-turn screws and click-and-drag cables ---- */
let wire = null;
const wireSvg = $('#wire'), wirePath = $('#wire path');
function wireInfo(id) {
  if (!id) return null;
  if (id.startsWith('port:')) return { side: 'psu', k: id.slice(5) };
  if (id.startsWith('outlet:')) return { side: 'wall', k: id.slice(7) };
  if (id.startsWith('vport:')) return { side: 'monitor', k: id.slice(6) };
  if (id.startsWith('usb:')) return { side: 'usb', k: id.slice(4) };
  if (S.slots[id] && PORT_SLOTS.includes(id)) return { side: 'cable', k: id, kind: 'psu' };
  if (S.slots[id] && WALL_SLOTS.includes(id)) return { side: 'cable', k: id, kind: 'wall' };
  if (S.slots[id] && USB_SLOTS.includes(id)) return { side: 'cable', k: id, kind: 'usb' };
  if (S.slots[id] && VIDEO_SLOTS.includes(id)) return { side: 'cable', k: id, kind: 'monitor' };
  return null;
}
const wireOK = (a, b) => !!(a && b && a.k === b.k && ((a.side === 'cable' && a.kind === b.side) || (b.side === 'cable' && b.kind === a.side)));
function elCenter(id) {
  if (use3d) return View3D.slotScreen(id);
  const el = board.querySelector(`[data-slot="${id}"]`); if (!el) return null;
  const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
function slotAtPoint(x, y) {
  if (use3d) return View3D.pick(x, y);
  const el = document.elementFromPoint(x, y), d = el && el.closest && el.closest('[data-slot]'); return d && d.dataset.slot;
}
function onDown(id, e) {
  if (!S || S.done || S.sel || !modal.hidden || !menu.hidden) return false;
  if (S.tool === 'screw') {
    const n = nearestScrew(e.clientX, e.clientY);
    if (n) { turnScrew(n.id, n.i); return true; }
    if (id && S.slots[id] && SCREWS[id]) say('Click right on one of the screws (the small round dots).');
    return false;
  }
  if (S.tool === 'paste') { const tid = id === 'cooler' && !S.slots.cooler ? 'cpu' : id; if (!tid) return false; return pasteBegin(tid) || true; }
  if (S.tool !== 'hand') return false;
  if (id && /^(port|outlet|vport|usb):/.test(id)) {
    const k = id.split(':')[1], pl = id.startsWith('port:') ? S.plugs[k] : id.startsWith('outlet:') ? S.mains[k] : id.startsWith('vport:') ? S.vplug[k] : S.usb[k], c0 = pl && elCenter(id);
    if (!c0) return false;
    wire = { id, w: { side: 'grab', k }, unplug: true, x0: c0.x, y0: c0.y, moved: false, col: CABLE_COL[k] || '#e2e8f0' };
    return true;
  }
  const w = wireInfo(id); if (!w) return false;
  const c = elCenter(id); if (!c) return false;
  wire = { id, w, x0: c.x, y0: c.y, moved: false, col: CABLE_COL[w.k] || '#e2e8f0' };
  return true;
}
window.addEventListener('pointermove', e => {
  if (!wire) return;
  if (Math.hypot(e.clientX - wire.x0, e.clientY - wire.y0) > 8) wire.moved = true;
  if (!wire.moved) return;
  const tid = slotAtPoint(e.clientX, e.clientY), ok = wireOK(wire.w, wireInfo(tid)), c = ok && elCenter(tid);
  const x1 = c ? c.x : e.clientX, y1 = c ? c.y : e.clientY;
  wirePath.setAttribute('d', `M${wire.x0} ${wire.y0} Q${(wire.x0 + x1) / 2} ${Math.max(wire.y0, y1) + 70} ${x1} ${y1}`);
  wirePath.setAttribute('stroke', ok ? '#22c55e' : wire.col); wireSvg.classList.add('on');
});
function endWire(e) {
  if (!wire) return;
  const w = wire; wire = null; wireSvg.classList.remove('on');
  if (!w.moved) return;                                   // a plain tap: the click handler deals with it
  if (w.unplug) {
    const tid = slotAtPoint(e.clientX, e.clientY);
    if (tid === w.id) return say('You dropped it back in the same socket.');
    const k = w.w.k; if (w.id.startsWith('port:')) tapPort(k); else if (w.id.startsWith('outlet:')) tapOutlet(k); else if (w.id.startsWith('vport:')) tapVport(k); else tapUsb(k);
    return;
  }
  const tid = slotAtPoint(e.clientX, e.clientY), b = wireInfo(tid);
  if (wireOK(w.w, b)) {
    const k = w.w.k, kind = w.w.side === 'cable' ? w.w.kind : w.w.side;
    if (kind === 'psu') { if (S.plugs[k]) say('That cable is already plugged into the PSU.'); else plugPsu(k); }
    else if (kind === 'usb') { if (S.usb[k]) say('That is already plugged into the PC.'); else tapUsb(k); }
    else if (kind === 'monitor') { if (S.vplug[k]) say('That cable is already plugged into the monitor.'); else tapVport(k); }
    else { if (S.mains[k]) say('That cable is already in the wall socket.'); else tapOutlet(k); }
  } else if (b) wrong('That is not the right socket for this cable. Each cable only fits its own port.');
  else say('Dropped in mid-air. Drag the cable end onto its glowing socket.');
}
board.addEventListener('pointerdown', e => { const el = e.target.closest('[data-slot]'); if (onDown(el && el.dataset.slot, e)) e.preventDefault(); });
View3D.onDown = onDown;
View3D.filter = id => id === 'panel' ? !!S.panel : S.sel ? true : !!(S.slots[id] || /^(port|outlet|lock|vport|usb|psusw)$|^(port|outlet|lock|vport|usb):/.test(id));
window.addEventListener('pointerup', e => endWire(e));
window.addEventListener('pointercancel', e => endWire(e));

/* ---------------- header & view buttons ---------------- */
function setView(on3d) {
  use3d = on3d && View3D.ok; save.view = use3d ? '3d' : '2d'; persist();
  v3.toggleAttribute('hidden', !use3d); board.toggleAttribute('hidden', use3d); View3D.setVisible(use3d);
  if (S) refresh();
}
$('#btnView').onclick = () => setView(!use3d);
let rearOn = false;
function setRear(on) { if (!use3d) return; rearOn = on; View3D.rear(on); renderTools(); }
$('#btnRear').onclick = () => { setRear(!rearOn); say(rearOn ? '🔄 Back of the PC: power inlet, PSU switch and the rear I/O ports (USB, HDMI). Tap Front view to turn back.' : 'Front view.'); };
$('#btnCam').onclick = () => { rearOn = false; View3D.resetCamera(); renderTools(); say('Camera reset.'); };
const autoRear = cat => { if (!use3d) return; const need = cat === 'pcCord' || cat === 'video'; if (need !== rearOn && (need || rearOn)) setRear(need); };
$('#btnMenu').onclick = showMenu;
$('#btnReset').onclick = () => S && startLevel(S.L.id);
$('#btnMute').onclick = () => { save.mute = !save.mute; persist(); hud(); };
$('#btnInfo').onclick = () => side.classList.toggle('open');
$('#sideClose').onclick = () => side.classList.remove('open');
$('#btnHint').onclick = () => {
  if (!S || S.done) return;
  const L = S.L; let msg;
  if (!S.strap && L.mode !== 'sandbox') msg = 'Put on the 🧤 anti-static strap first (tool bar).';
  else if (L.mode === 'teardown') {
    const k = [...SLOT_ORDER].reverse().find(id => S.slots[id] && id !== 'case' && !dependents(id, S.slots).length);
    msg = S.power !== 'off' ? 'Press the red POWER OFF button first.' : (S.slots.pcCord && S.mains.pcCord) ? 'Unplug the PC power cord from the wall socket before opening it (drag it away or tap the socket).' : !k ? 'Everything is out!' : S.locks[k] ? (k === 'cpu' ? 'Lift the CPU socket lever to release the CPU.' : 'Open the RAM clips to release the stick.') : S.plugs[k] ? `Unplug the ${CATS[SLOTS[k].cat]} from the PSU (tap its port) - nothing else depends on it.` :
      (S.screws[k] || 0) > 0 ? `Loosen the screws on the ${CATS[SLOTS[k].cat]} with the 🪛 tool set to "Loosen".` : `Remove the ${CATS[SLOTS[k].cat]} - nothing depends on it.`;
  } else if (L.mode === 'fix' || L.mode === 'sandbox') {
    const f = S.lastDiag && S.lastDiag.checks.find(c => c.ok === false);
    msg = !S.lastDiag ? 'Press POWER ON to see what is wrong.' : f ? `${f.t}. ${f.m}` : 'It already boots!';
  } else {
    const st = guideSteps().find(s => !s.done() && !(s.skip && s.skip()));
    if (!st) msg = 'Looks complete. Press POWER ON.';
    else if (st.slot) {
      const ok = S.inv.filter(id => PARTS[id].cat === SLOTS[st.slot].cat && !fitProblem(st.slot, id, S.slots)).map(id => PARTS[id].name + ' (' + PARTS[id].sub + ')');
      msg = `${st.text} ` + (ok.length ? `Fits right now: ${ok.slice(0, 3).join('; ')}` : 'Nothing in the tray fits - check your other parts.');
    } else msg = st.text;
  }
  if (!L.guided && L.mode !== 'sandbox') S.hints++;
  say('💡 ' + msg, 'warn'); hud();
};

/* ---------------- power on ---------------- */
function powerOff() {
  S.power = 'off'; sfx.click(); refresh();
  say(S.slots.pcCord && S.mains.pcCord ? '⏻ PC switched off. It is still plugged in: unplug the power cord from the wall before opening it.' : '⏻ PC switched off.', 'good');
}
$('#btnPower').onclick = () => {
  if (!S || S.done || !modal.hidden) return;
  if (S.power !== 'off') return powerOff();
  const d = diagnose(S.slots, ctx()); S.lastDiag = d; S.power = 'off'; clearTimeout(finishT);
  modal.hidden = false;
  modal.innerHTML = `<div class="dlg"><h2>⏻ Power-On Self Test</h2><div class="term" id="term"></div><div id="res"></div></div>`;
  const term = $('#term'); let i = 0;
  const steps = d.checks.map(c => ({ cls: c.ok === null ? 'skip' : c.ok ? 'ok' : 'fail', tag: c.ok === null ? ' -- ' : c.ok ? ' OK ' : 'FAIL', n: c.n }));
  term.innerHTML = 'Power button pressed...<br>';
  (function next() {
    if (!modal.hidden && i < steps.length) {
      const s = steps[i++]; term.innerHTML += `<span class="${s.cls}">[${s.tag}]</span> ${s.n}<br>`;
      if (s.cls === 'ok') tone(500 + i * 40, .06, 'triangle'); else if (s.cls === 'fail') sfx.bad();
      setTimeout(next, 300);
    } else if (!modal.hidden) showResult(d);
  })();
};
function showResult(d) {
  const res = $('#res'); if (!res) return;
  if (!d.ok) {
    const bad = d.checks.filter(c => c.ok === false);
    S.power = d.power; refresh();
    res.innerHTML = bad.map(c => `<div class="err"><b>${c.t}</b><br>${c.m}</div>`).join('') + `<button class="btn" data-act="close">Back to the build</button>`;
    sfx.beeps(bad[0].beeps);
    say(d.power === 'partial' ? 'Fans spin but the monitor says NO SIGNAL. Read the errors and fix them.' : 'Nothing happens: no lights, no fans. Read the errors and fix them.', 'bad'); return;
  }
  S.power = 'on'; S.booted = true; sfx.boot(); refresh();
  const unmet = S.L.req(S.slots, S).filter(r => !r.ok), warns = d.warns.map(w => `<div class="wrn">⚠ ${w}</div>`).join('');
  if (S.L.mode === 'sandbox' || !unmet.length) {
    res.innerHTML = `<div class="term" style="margin-top:8px"><span class="ok">✔ System booted successfully!</span> Estimated power draw: ${d.draw} W</div>${warns}`;
    say('✔ It is alive! Lights on, fans spinning, monitor showing the desktop.', 'good');
    if (S.L.mode === 'sandbox') res.innerHTML += '<button class="btn" data-act="close">Continue</button>';
    else { clearTimeout(finishT); setTimeout(() => { modal.hidden = true; }, 1100); finishT = setTimeout(() => finish(d.warns.map(w => `<div class="wrn">⚠ ${w}</div>`)), 3600); }
  } else {
    res.innerHTML = `<div class="term" style="margin-top:8px"><span class="ok">✔ It boots!</span> But it does not meet the brief yet:</div>` + unmet.filter(r => r.t.indexOf('boots') < 0).map(r => `<div class="wrn">✖ ${r.t}</div>`).join('') + warns + `<button class="btn" data-act="close">Keep building</button>`;
    say('It boots, but check the mission list - something in the brief is not met.', 'warn');
  }
}

/* ---------------- win / progress ---------------- */
function finish(warns) {
  if (S.done) return;
  S.done = true; clearInterval(timerH);
  const L = S.L, secs = elapsed(), score = calcScore(), stars = score >= 800 ? 3 : score >= 500 ? 2 : 1;
  const prev = save.levels[L.id] || { stars: 0, best: 0 }, xpGain = Math.round(Math.max(0, score - prev.best) / 10);
  save.levels[L.id] = { stars: Math.max(prev.stars, stars), best: Math.max(prev.best, score) }; save.xp += xpGain;
  const earned = [], give = k => { if (!save.badges.includes(k)) { save.badges.push(k); earned.push(k); } };
  if (L.mode !== 'teardown') give('boot');
  if (S.mistakes === 0 && S.hints === 0) give('flawless');
  if (L.par && secs <= L.par / 2) give('speedy');
  if (L.mode === 'fix') give('doc');
  if (L.mode === 'teardown') give('tear');
  if (L.real) give('real');
  if (LEVELS.filter(l => !l.real && l.mode !== 'sandbox').every(l => (save.levels[l.id] || {}).stars === 3)) give('stars');
  persist(); hud(); refresh(); sfx.win(); confetti();
  lastEntry = Teacher.record({ level: L.id, title: L.title, real: !!L.real, mode: L.mode, stars, score, secs, mistakes: S.mistakes, hints: S.hints, par: L.par, badges: earned });
  const pf = Teacher.profile() || { name: 'Guest', cls: '-' };
  const next = LEVELS.find(l => l.after === L.id);
  modal.hidden = false;
  modal.innerHTML = `<div class="dlg"><button class="xbtn" data-act="close" aria-label="Close">✕</button><h2 style="text-align:center">${L.mode === 'teardown' ? '🧹 Teardown complete!' : '🎉 Level complete!'}</h2>
    <div class="stars">${[1, 2, 3].map(n => `<span class="${n > stars ? 'off' : ''}">⭐</span>`).join('')}</div>
    <div class="kv"><div><b>${score}</b>score</div><div><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b>time</div><div><b>${S.mistakes}</b>mistakes</div><div><b>+${xpGain}</b>XP</div></div>
    ${earned.map(k => `<div class="badge">${BADGES[k][0]} New badge: <b>${BADGES[k][1]}</b></div>`).join('')}
    ${(warns || []).join('')}
    <p class="muted" style="text-align:center;margin:8px 0 2px">Saved for <b>${esc(pf.name)}</b> (${esc(pf.cls)})</p><div style="text-align:center"><button class="btn alt" data-act="saveCard">🖼️ Save score card</button><button class="btn alt" data-act="copyCard">📋 Copy image</button></div>
    <p class="muted" style="text-align:center">Stars: 3 = 800+ points, 2 = 500+. Mistakes, hints and going over par time (${Math.floor(L.par / 60)}:${String(L.par % 60).padStart(2, '0')}) cost points.</p>
    <div style="text-align:center">${next ? `<button class="btn" data-act="play" data-lv="${next.id}">Next: ${next.title} ▶</button>` : ''}<button class="btn alt" data-act="retry">Retry</button><button class="btn alt" data-act="menu">Levels</button></div></div>`;
}
function rank() { let r = RANKS[0], nx = null; RANKS.forEach((x, i) => { if (save.xp >= x[0]) { r = x; nx = RANKS[i + 1] || null; } }); return { name: r[1], from: r[0], to: nx ? nx[0] : r[0] }; }
const unlocked = l => !l.after || (save.levels[l.after] && save.levels[l.after].stars > 0);
function levelBtn(l) {
  const sv = save.levels[l.id], ok = unlocked(l);
  return `<button class="lv" ${ok ? '' : 'disabled'} data-act="play" data-lv="${l.id}"><span class="ic">${ok ? l.icon : '🔒'}</span><span><b>${l.title}</b><small>${l.desc}</small></span><span class="st">${sv ? '⭐'.repeat(sv.stars) : ''}</span></button>`;
}
function showMenu() {
  const pf = Teacher.profile() || { name: 'Guest', cls: '-' }, r = rank(), pct = r.to > r.from ? Math.min(100, (save.xp - r.from) / (r.to - r.from) * 100) : 100;
  menu.hidden = false; modal.hidden = true;
  menu.innerHTML = `<div class="dlg"><button class="xbtn" data-act="closeMenu" aria-label="Close">✕</button><div class="menuHead"><h2>🖥️ PC Builder Lab</h2><b>${r.name} · ${save.xp} XP</b></div><div class="who">👤 ${esc(pf.name)} · ${esc(pf.cls)}</div><div class="menuBtns"><button class="btn alt" data-act="help">❓ How to play</button><button class="btn alt" data-act="profile">👤 My profile</button><button class="btn alt" data-act="exportMine">📤 Export my results</button><button class="btn alt" data-act="teacher">👩‍🏫 Teacher dashboard</button></div><div class="xp"><i style="width:${pct}%"></i></div>
    <div>${Object.keys(BADGES).map(k => `<span class="badge ${save.badges.includes(k) ? '' : 'lock'}" title="${BADGES[k][2]}">${BADGES[k][0]} ${BADGES[k][1]}</span>`).join('')}</div>
    <h3 class="trk">Basics - generic parts</h3>${LEVELS.filter(l => !l.real).map(levelBtn).join('')}
    <h3 class="trk">Real World - real product names, sizes &amp; prices</h3>
    <p class="muted" style="font-size:12px;margin:0">Part names are used for teaching only. Specs and prices are approximate and change over time.</p>${LEVELS.filter(l => l.real).map(levelBtn).join('')}
    ${S && !S.done ? '<button class="btn alt" onclick="document.getElementById(\'menu\').hidden=true">Resume current level</button>' : ''}
    <p class="muted" style="font-size:12px">Progress is saved in this browser.</p></div>`;
}

/* ---------------- how to play ---------------- */
const help = $('#help'); let hp = 0;
const HELP = [
  { t: '🎯 Your mission', h: '<p>Build a working PC, repair broken ones and take them apart safely - just like a real technician.</p><ul><li>Every level has a <b>mission list</b> on the right.</li><li>Press <b>⏻ POWER ON</b> to test your PC. A self-test tells you what is wrong.</li><li>Earn <b>⭐ stars</b>, XP and badges. Mistakes and hints cost points.</li></ul>' },
  { t: '🖱️ Moving parts', h: '<ul><li><b>Drag</b> a part from the tray and line it up with a <b>glowing slot</b>. The device snaps in when it is close. Wrong slot = refused.</li><li>Or <b>tap</b> a part, then tap its glowing slot.</li><li><b>Drag the background</b> to turn the 3D case, scroll or pinch to zoom, 🎥 resets the camera.</li><li><b>Tap an installed part</b> to read about it. Use <b>Remove from case</b> to take it out.</li></ul>' },
  { t: '⚡ Safety first', h: '<ul><li>🧤 Put on the <b>anti-static strap</b> before touching parts.</li><li>⏻ Press <b>POWER OFF</b>, then <b>unplug the PC from the wall socket</b> before you open or change anything inside.</li><li>Plug it back in only at the end, then power on.</li></ul>' },
  { t: '🪛 Tools', h: '<ul><li><b>Screwdriver:</b> <u>click each screw</u> (the round dots). Every screw needs several clicks to get tight - watch the ring fill. Tap 🪛 again to switch <b>Tighten / Loosen</b>. Loosen all screws to remove a part.</li><li><b>Remove ↩️:</b> tap an installed part to take it out so you can swap it or redo a step.</li><li><b>Thermal paste 🧴:</b> lock the CPU lever, then press and HOLD on the CPU. Release in the green zone (a pea-sized dot): too little or too much overheats the PC. The 🧽 button wipes it off.</li><li><b>Flip PSU 🔄:</b> turns the PSU fan up or down - match what the case needs.</li><li><b>Hand 🖐️:</b> inspect parts, drag cables, press the CPU lever and RAM clips.</li><li><b>CPU lever 🔒:</b> lift it, seat the CPU, then press it down to lock. <b>RAM clips:</b> press them shut so the stick is seated.</li></ul>' },
  { t: '🔌 Cables', h: '<ul><li>Install a cable on its device, then <b>drag its other end</b> to the glowing port on the PSU.</li><li>PC and monitor power cords: drag them to the <b>wall socket</b>.</li><li>HDMI: plug into the <b>graphics card</b> if there is one, otherwise the motherboard.</li><li>A cable plugged in at only one end does nothing!</li></ul>' },
  { t: '🩺 Reading problems', h: '<ul><li><b>Nothing happens</b> = no power (cord, wall socket, PSU, 24-pin).</li><li><b>Fans spin but "NO SIGNAL"</b> = power is fine, check CPU, RAM, graphics, monitor cable.</li><li><b>Everything works</b> = lights on, fans spinning, desktop on the monitor 🎉</li><li>Stuck? 💡 gives a hint (costs 100 points).</li></ul>' }
];
function showHelp(i) {
  hp = Math.max(0, Math.min(HELP.length - 1, i)); help.hidden = false;
  const s = HELP[hp], last = hp === HELP.length - 1;
  help.innerHTML = `<div class="dlg"><button class="xbtn" data-act="helpClose" aria-label="Close">✕</button><h2>${s.t}</h2>${s.h}` +
    `<div class="dots">${HELP.map((_, n) => `<i class="${n === hp ? 'on' : ''}"></i>`).join('')}</div><div>` +
    (hp > 0 ? '<button class="btn alt" data-act="helpPrev">◀ Back</button>' : '') + (last ? '<button class="btn" data-act="helpClose">Got it - let\'s build!</button>' : '<button class="btn" data-act="helpNext">Next ▶</button>') + `</div></div>`;
}
$('#btnHelp').onclick = () => showHelp(0);
menu.addEventListener('click', e => { if (e.target === menu) menu.hidden = true; });
help.addEventListener('click', e => { if (e.target === help) { help.hidden = true; save.helpSeen = true; persist(); } });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!help.hidden) { help.hidden = true; save.helpSeen = true; persist(); } else if (!menu.hidden) menu.hidden = true; else if (!modal.hidden) modal.hidden = true;
});

/* ---------------- confetti ---------------- */
function confetti() {
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const ps = Array.from({ length: 120 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5, vx: Math.random() * 4 - 2, vy: 2 + Math.random() * 4, r: 3 + Math.random() * 5, c: `hsl(${Math.random() * 360},90%,60%)` }));
  let f = 0;
  (function loop() {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.x += p.vx; p.y += p.vy; x.fillStyle = p.c; x.fillRect(p.x, p.y, p.r, p.r * 1.6); });
    if (++f < 150) requestAnimationFrame(loop); else x.clearRect(0, 0, c.width, c.height);
  })();
}

/* ---------------- boot ---------------- */
if (!View3D.init(v3)) $('#btnView').style.display = 'none';
View3D.onFail = () => setView(false);
startLevel(1);
setView(save.view !== '2d');
if (!Teacher.hasProfile()) Teacher.openProfile(() => { if (!save.helpSeen) showHelp(0); else showMenu(); }, true);
else if (!save.helpSeen) showHelp(0); else showMenu();
})();
