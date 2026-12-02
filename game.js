/* PC Builder Lab - UI & game loop. Needs data.js loaded first. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const SAVE_KEY = 'pcbuilderlab.v1';
let save = { xp: 0, levels: {}, badges: [], mute: false, view: '3d' };
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

let S = null;          // current game state
let timerH = 0, drag = null;
const v3 = $('#view3d'), board = $('#board'), tray = $('#tray'), statusEl = $('#status'), modal = $('#modal'), menu = $('#menu'), ghost = $('#ghost'), side = $('#side');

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
  bad: () => { tone(160, .18, 'sawtooth'); },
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
function drawPart(p, w, h) {
  const m = Math.min(w, h);
  switch (p.cat) {
    case 'case':
      return `<rect width="${w}" height="${h}" rx="${m * .08}" fill="#0b1220" stroke="#64748b" stroke-width="${m * .03}"/><rect x="${w * .12}" y="${h * .1}" width="${w * .76}" height="${h * .8}" rx="${m * .05}" fill="#1e293b"/>` +
        `<circle cx="${w * .8}" cy="${h * .8}" r="${m * .05}" fill="#4ade80"/>` + txt(w / 2, h * .55, m * .22, p.tag, '#94a3b8');
    case 'mobo': {
      const X = v => v / 330 * w, Y = v => v / 400 * h, r = (x, y, ww, hh, f, st = '') => `<rect x="${X(x)}" y="${Y(y)}" width="${X(ww)}" height="${Y(hh)}" fill="${f}" ${st}/>`;
      return `<rect width="${w}" height="${h}" rx="6" fill="#166534" stroke="#14532d" stroke-width="3"/>` +
        `<path d="M${X(20)} ${Y(340)}H${X(160)}V${Y(385)}M${X(190)} ${Y(30)}V${Y(230)}H${X(230)}" stroke="#4ade80" stroke-width="2" fill="none" opacity=".4"/>` +
        r(70, 60, 80, 80, '#052e16', 'stroke="#86efac" stroke-width="1.5"') + r(240, 40, 22, 130, '#052e16') + r(272, 40, 22, 130, '#052e16') +
        r(70, 195, 100, 22, '#052e16') + r(15, 268, 300, 10, '#052e16', 'stroke="#86efac"') + r(302, 175, 22, 64, '#0f172a') + r(90, 8, 70, 16, '#0f172a') +
        r(250, 340, 60, 48, '#14532d', 'stroke="#4ade80"') + txt(X(115), Y(375), Y(14), p.tag, '#bbf7d0');
    }
    case 'cpu':
      return `<rect width="${w}" height="${h}" rx="4" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/><rect x="${w * .15}" y="${h * .15}" width="${w * .7}" height="${h * .7}" fill="#94a3b8"/>` +
        `<path d="M0 0L${w * .22} 0L0 ${h * .22}Z" fill="#f59e0b"/>` + txt(w / 2, h * .52, m * .26, 'CPU', '#0f172a') + txt(w / 2, h * .73, m * .14, p.tag, '#1e293b');
    case 'cooler':
      return `<rect width="${w}" height="${h}" rx="8" fill="#475569" stroke="#94a3b8" stroke-width="2"/>` +
        `<path d="${[1, 2, 3, 4, 5].map(i => `M${w * i / 6} 4V${h - 4}`).join('')}" stroke="#334155" stroke-width="3"/>` + fan(w / 2, h / 2, m * .36) + txt(w / 2, h - 5, m * .1, p.tag, '#e2e8f0');
    case 'ram':
      return `<rect width="${w}" height="${h}" rx="2" fill="#1e3a8a" stroke="#3b82f6"/>` + [0, 1, 2, 3].map(i => `<rect x="${w * .2}" y="${h * (.06 + i * .17)}" width="${w * .6}" height="${h * .12}" fill="#0f172a"/>`).join('') +
        `<rect y="${h - 6}" width="${w}" height="6" fill="#eab308"/>` + `<text transform="translate(${w * .62} ${h * .78}) rotate(-90)" font-size="${w * .5}" font-weight="700" fill="#bfdbfe" font-family="system-ui,sans-serif">${p.tag}</text>`;
    case 'gpu':
      return `<rect width="${w}" height="${h}" rx="5" fill="#334155" stroke="#94a3b8" stroke-width="2"/><rect width="${w * .03}" height="${h}" fill="#cbd5e1"/>` +
        fan(w * .3, h / 2, h * .38) + fan(w * .66, h / 2, h * .38) + txt(w * .92, h * .6, h * .3, 'GPU', '#94a3b8') + txt(w * .5, h - 3, Math.max(8, h * .17), p.tag, '#cbd5e1');
    case 'm2':
      return `<rect width="${w}" height="${h}" rx="3" fill="#7c3aed" stroke="#c4b5fd"/><rect x="${w * .15}" y="3" width="${w * .25}" height="${h - 6}" fill="#0f172a"/><rect x="${w * .45}" y="3" width="${w * .25}" height="${h - 6}" fill="#0f172a"/>` + txt(w * .85, h * .7, h * .5, 'M.2', '#ede9fe');
    case 'sata':
      return `<rect width="${w}" height="${h}" rx="6" fill="#475569" stroke="#94a3b8" stroke-width="2"/><rect x="${w * .1}" y="${h * .2}" width="${w * .8}" height="${h * .35}" rx="3" fill="#94a3b8"/>` + txt(w / 2, h * .42, h * .25, 'SATA SSD', '#0f172a') + txt(w / 2, h * .85, h * .17, '1 TB', '#e2e8f0');
    case 'psu':
      return `<rect width="${w}" height="${h}" rx="6" fill="#1f2937" stroke="#94a3b8" stroke-width="2"/>` + fan(h * .5, h / 2, h * .36) + txt(w * .66, h * .45, h * .28, 'PSU', '#94a3b8') + txt(w * .66, h * .78, h * .26, p.spec.watts + ' W', '#fbbf24');
    case 'atx': case 'cpuPwr': case 'pcie': case 'sataCable': {
      const col = { atx: '#eab308', cpuPwr: '#f97316', pcie: '#ef4444', sataCable: '#38bdf8' }[p.cat];
      const pins = p.cat === 'atx' ? 2 : 1;
      return `<rect width="${w}" height="${h}" rx="3" fill="${col}" stroke="#0f172a" stroke-width="1.5"/>` +
        (h > w ? [0, 1, 2, 3, 4, 5].map(i => `<rect x="${w * .2}" y="${h * (.07 + i * .15)}" width="${w * .6}" height="${h * .09}" fill="#0f172a"/>`).join('') :
          [0, 1, 2, 3].map(i => `<rect x="${w * (.08 + i * .22)}" y="${h * .2}" width="${w * .14}" height="${h * .6}" fill="#0f172a"/>`).join('')) + (pins ? '' : '');
    }
  }
  return '';
}
const natural = cat => { const s = SLOTS[Object.keys(SLOTS).find(k => SLOTS[k].cat === cat)]; const r = s.abs || s.loc; return [r.w, r.h]; };
const iconSvg = pid => { const p = PARTS[pid], [w, h] = natural(p.cat); return `<svg viewBox="-3 -3 ${w + 6} ${h + 6}" preserveAspectRatio="xMidYMid meet">${drawPart(p, w, h)}</svg>`; };

/* ---------------- state ---------------- */
function startLevel(id) {
  const L = LEVELS.find(l => l.id === id), su = L.setup();
  clearInterval(timerH);
  S = { L, slots: { ...(su.pre || {}) }, inv: [...(su.pool || [])], sel: null, info: null, strap: !!L.strapOn, strapWarned: false,
        mistakes: 0, hints: 0, t0: Date.now(), booted: false, powered: false, done: false, lastDiag: null };
  timerH = setInterval(hud, 1000);
  menu.hidden = true; modal.hidden = true; side.classList.remove('open');
  refresh();
  say(L.mode === 'teardown' ? '🧤 Safety first! Put on your anti-static strap (tap the glove), then remove parts in a safe order.' :
      L.guided ? '🧤 Safety first! Tap the glove in the top bar to put on your anti-static strap, then follow the glowing steps.' :
      L.mode === 'fix' ? 'This PC is not working. Press POWER ON to see the symptoms, then fix it.' : 'Drag parts onto the case, or tap a part and then tap a glowing slot.', 'good');
}
const elapsed = () => Math.floor((Date.now() - S.t0) / 1000);
function calcScore() {
  if (S.L.mode === 'sandbox') return 0;
  return Math.max(0, 1000 - 50 * S.mistakes - 100 * S.hints - 2 * Math.max(0, elapsed() - S.L.par));
}
function hud() {
  if (!S) return;
  const t = elapsed(); if (!S.done) S._t = t;
  $('#timer').textContent = Math.floor((S._t || 0) / 60) + ':' + String((S._t || 0) % 60).padStart(2, '0');
  $('#score').textContent = S.L.mode === 'sandbox' ? '∞' : calcScore();
  $('#miss').textContent = '✖ ' + S.mistakes;
  const b = $('#btnStrap'); b.classList.toggle('on', S.strap); b.classList.toggle('need', !S.strap && S.L.mode !== 'sandbox');
  $('#lvlTitle').textContent = `${S.L.icon} Level ${S.L.id}: ${S.L.title}`;
  $('#btnPower').style.display = S.L.mode === 'teardown' ? 'none' : '';
  $('#btnMute').textContent = save.mute ? '🔇' : '🔊';
}
function say(msg, kind = '') { statusEl.textContent = msg; statusEl.className = kind; void statusEl.offsetWidth; }
function mistake(msg, count = true) {
  if (count && S.L.mode !== 'sandbox') S.mistakes++;
  say('✖ ' + msg, 'bad'); sfx.bad(); hud();
}
const nextSlot = () => S.L.guided && S.strap ? S.L.guide.find(id => !S.slots[id]) : null;
function refresh() { renderBoard(); renderTray(); renderSide(); hud(); }

/* ---------------- rendering ---------------- */
let use3d = false;
function renderBoard() {
  const sl = S.slots, sel = S.sel && PARTS[S.sel], ns = nextSlot();
  if (use3d) { View3D.sync(S, id => (sel && sel.cat === SLOTS[id].cat) || ns === id, S.info && S.info.slot); return; }
  let h = `<g class="${S.powered ? 'on' : ''}">`;
  if (sl.case) {
    const c = PARTS[sl.case];
    h += `<g class="inst ${S.info && S.info.slot === 'case' ? 'insp' : ''}" data-slot="case"><rect class="caseFrame" x="30" y="20" width="740" height="560" rx="16"/>` +
      `<rect x="48" y="38" width="704" height="524" rx="10" fill="#0f172a" opacity=".6"/>` + txt(700, 560, 14, c.name, '#475569') + `<circle class="led" cx="745" cy="45" r="6"/></g>`;
  } else {
    h += `<rect class="slot ${sel && sel.cat === 'case' ? 'hot' : ''}" data-slot="case" x="30" y="20" width="740" height="560" rx="16"/>` + txt(400, 300, 24, 'DROP THE CASE HERE', '#64748b', 'pointer-events="none"');
  }
  SLOT_ORDER.forEach(id => {
    if (id === 'case') return;
    const d = SLOTS[id], r = slotRect(id, sl), pid = sl[id];
    if (pid) {
      h += `<g class="inst ${S.info && S.info.slot === id ? 'insp' : ''}" data-slot="${id}" transform="translate(${r.x} ${r.y})">${drawPart(PARTS[pid], r.w, r.h)}</g>`;
    } else if (d.req.every(q => sl[q])) {
      const hot = (sel && sel.cat === d.cat) || ns === id;
      h += `<rect class="slot ${hot ? 'hot' : ''}" data-slot="${id}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>` +
        `<text class="slbl" x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + 3}" style="font-size:${Math.min(11, Math.max(7, r.h * .5))}px">${d.label}</text>`;
    }
  });
  board.innerHTML = h + '</g>';
}
function renderTray() {
  const ns = nextSlot(), nextCat = ns && SLOTS[ns].cat;
  if (!S.inv.length) { tray.innerHTML = `<div class="empty">${S.L.mode === 'teardown' ? 'Removed parts will appear here.' : 'No spare parts.'}</div>`; return; }
  let h = '';
  TRAY_ORDER.forEach(cat => {
    const ps = S.inv.filter(id => PARTS[id].cat === cat); if (!ps.length) return;
    h += `<div class="grp">${CATS[cat]}</div>`;
    ps.forEach(id => {
      const p = PARTS[id];
      h += `<button class="card ${S.sel === id ? 'sel' : ''} ${nextCat === cat ? 'glow' : ''}" data-id="${id}">${iconSvg(id)}<span><b>${p.name}</b><small>${p.sub}</small></span></button>`;
    });
  });
  tray.innerHTML = h;
}
function renderSide() {
  const L = S.L;
  $('#mTitle').textContent = `${L.icon} ${L.title}`;
  let d = L.desc + (L.brief ? `<br><b>${L.brief}</b>` : '');
  if (L.guided) {
    const n = !S.strap ? null : nextSlot();
    d += `<div class="guide">${!S.strap ? '🧤 Step 0: put on the anti-static strap.' : n ? `👉 Next: install the <b>${CATS[SLOTS[n].cat]}</b>.` : '👉 All installed! Press <b>POWER ON</b>.'}</div>`;
  }
  $('#mDesc').innerHTML = d;
  $('#mList').innerHTML = L.req(S.slots, S).map(r => `<li class="${r.ok ? 'ok' : ''}">${r.t}</li>`).join('');
  const i = S.info;
  if (!i) { $('#info').innerHTML = '<p class="muted">Tap a part in the tray or on the board to learn about it.</p>'; return; }
  const p = PARTS[i.pid];
  $('#info').innerHTML = `<p><b>${p.name}</b><br><span class="muted">${p.sub}</span></p><p>${p.info}</p>` +
    (i.slot ? `<button class="btn alt" data-act="remove" data-slot="${i.slot}">Remove from case</button>` : '');
}
const setInfo = (pid, slot) => { S.info = { pid, slot }; renderSide(); };

/* ---------------- actions ---------------- */
function strapOK() {
  if (S.strap || S.L.mode === 'sandbox') return true;
  const strict = S.L.mode === 'teardown';
  if (!S.strapWarned || strict) {
    S.strapWarned = true;
    mistake('⚡ Static electricity can destroy electronics! Put on the anti-static strap first (🧤 in the top bar).', !S.L.guided);
    return false;
  }
  return true;
}
function tryPlace(pid, sid) {
  if (S.done || S.L.mode === 'teardown') return;
  if (!strapOK()) return;
  const prob = fitProblem(sid, pid, S.slots);
  if (prob) { mistake(prob, !(S.L.guided && SLOTS[sid].req.some(r => !S.slots[r]))); return; }
  S.slots[sid] = pid; S.inv = S.inv.filter(x => x !== pid); S.sel = null; S.powered = S.booted = false;
  sfx.click(); say(`✔ ${PARTS[pid].name} installed.`, 'good'); setInfo(pid, sid); refresh();
}
function tryRemove(sid) {
  if (S.done || !S.slots[sid]) return;
  const deps = dependents(sid, S.slots);
  if (deps.length) { mistake(`Remove the ${CATS[SLOTS[deps[0]].cat]} first - it is attached to or sits on this part.`, true); return; }
  if (!strapOK()) return;
  const pid = S.slots[sid]; delete S.slots[sid]; S.inv.push(pid); S.powered = S.booted = false; S.info = null;
  sfx.click(); say(`Removed ${PARTS[pid].name}.`, 'good'); refresh(); side.classList.remove('open');
  if (S.L.mode === 'teardown' && S.L.req(S.slots, S).every(r => r.ok)) finish();
}
function smartSlot(p) {
  return Object.keys(SLOTS).filter(k => SLOTS[k].cat === p.cat && !S.slots[k]).sort((a, b) => SLOTS[a].req.every(q => S.slots[q]) ? -1 : 1)[0];
}
function toggleSel(id) {
  S.sel = S.sel === id ? null : id; if (S.sel) { setInfo(id, null); say('Now tap a glowing slot on the case (or drag the part there).'); sfx.click(); }
  renderBoard(); renderTray();
}

/* ---- board taps ---- */
function onSlotTap(id) {
  if (!S) return;
  if (S.sel) {
    const p = PARTS[S.sel];
    const target = id && SLOTS[id].cat === p.cat && !S.slots[id] ? id : smartSlot(p);
    if (target) tryPlace(S.sel, target); else mistake('There is no free slot for that part.', false);
  } else if (id && S.slots[id]) {
    setInfo(S.slots[id], id); renderBoard(); side.classList.add('open');
  }
}
board.addEventListener('click', e => { const el = e.target.closest('[data-slot]'); onSlotTap(el && el.dataset.slot); });
View3D.onPick = onSlotTap;
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'remove') tryRemove(a.dataset.slot);
  else if (act === 'menu') showMenu();
  else if (act === 'close') { modal.hidden = true; }
  else if (act === 'play') startLevel(+a.dataset.lv);
  else if (act === 'retry') startLevel(S.L.id);
});
tray.addEventListener('click', e => { const c = e.target.closest('.card'); if (c && e.detail === 0) toggleSel(c.dataset.id); }); // keyboard activation

/* ---- drag & drop (pointer events: mouse, touch, pen) ---- */
tray.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card'); if (!c || !S) return;
  drag = { id: c.dataset.id, x: e.clientX, y: e.clientY, on: false, card: c };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.on) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    drag.on = true; S.sel = drag.id; drag.card.classList.add('drag'); ghost.innerHTML = iconSvg(drag.id); ghost.style.display = 'block';
    setInfo(drag.id, null); renderBoard(); say('Drop it on a glowing slot.');
  }
  ghost.style.transform = `translate(${e.clientX - 55}px,${e.clientY - 60}px)`;
});
function endDrag(e, cancel) {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.on) { if (!cancel) toggleSel(d.id); return; }
  ghost.style.display = 'none';
  const r = (use3d ? v3 : board).getBoundingClientRect(), p = PARTS[d.id];
  S.sel = null;
  if (!cancel && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
    let hit;
    if (use3d) { const k = View3D.pick(e.clientX, e.clientY); hit = k && SLOTS[k].cat === p.cat && !S.slots[k] ? k : null; }
    else {
      const pt = board.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const q = pt.matrixTransform(board.getScreenCTM().inverse());
      hit = Object.keys(SLOTS).find(k => SLOTS[k].cat === p.cat && !S.slots[k] && k !== 'case' && (() => { const s = slotRect(k, S.slots); return q.x > s.x - 14 && q.x < s.x + s.w + 14 && q.y > s.y - 14 && q.y < s.y + s.h + 14; })());
    }
    const target = hit || smartSlot(p);
    if (target) { tryPlace(d.id, target); return; }
  }
  refresh();
}
window.addEventListener('pointerup', e => endDrag(e, false));
window.addEventListener('pointercancel', e => endDrag(e, true));

/* ---------------- header buttons ---------------- */
function setView(on3d) {
  use3d = on3d && View3D.ok; save.view = use3d ? '3d' : '2d'; persist();
  v3.hidden = !use3d; board.toggleAttribute('hidden', use3d); View3D.setVisible(use3d);
  $('#btnView').textContent = use3d ? '🧊' : '🖼️'; $('#btnView').title = use3d ? 'Switch to 2D view' : 'Switch to 3D view';
  if (S) refresh();
}
$('#btnView').onclick = () => setView(!use3d);
$('#btnMenu').onclick = showMenu;
$('#btnReset').onclick = () => S && startLevel(S.L.id);
$('#btnMute').onclick = () => { save.mute = !save.mute; persist(); hud(); };
$('#btnInfo').onclick = () => side.classList.toggle('open');
$('#sideClose').onclick = () => side.classList.remove('open');
$('#btnStrap').onclick = () => {
  if (!S || S.done) return; S.strap = !S.strap;
  say(S.strap ? '🧤 Strap on. You are grounded and safe to handle parts.' : 'Strap off.', S.strap ? 'good' : ''); sfx.click(); refresh();
  if (S.L.mode === 'teardown' && S.strap) say('🧤 Strap on. Unplug cables first, then remove parts in reverse order.', 'good');
};
$('#btnHint').onclick = () => {
  if (!S || S.done) return;
  const L = S.L; let msg;
  if (!S.strap && L.mode !== 'sandbox') msg = 'Put on the 🧤 anti-static strap first.';
  else if (L.mode === 'teardown') {
    const k = [...SLOT_ORDER].reverse().find(id => S.slots[id] && id !== 'case' && !dependents(id, S.slots).length);
    msg = k ? `Try removing the ${CATS[SLOTS[k].cat]} - nothing depends on it.` : 'Everything is out!';
  } else if (L.mode === 'fix') {
    const f = S.lastDiag && S.lastDiag.checks.find(c => c.ok === false);
    msg = !S.lastDiag ? 'Press POWER ON to see what is wrong.' : f ? `${f.t}. ${f.m}` : 'It already boots!';
  } else {
    const k = (L.guide || SLOT_ORDER).find(id => !S.slots[id] && SLOTS[id].req.every(q => S.slots[q]));
    if (!k) msg = 'Looks complete. Press POWER ON.';
    else {
      const ok = S.inv.filter(id => PARTS[id].cat === SLOTS[k].cat && !fitProblem(k, id, S.slots)).map(id => PARTS[id].name + ' (' + PARTS[id].sub + ')');
      msg = `Next: ${CATS[SLOTS[k].cat]}. ` + (ok.length ? `Fits right now: ${ok.slice(0, 3).join('; ')}` : 'Nothing in the tray fits - check your other parts.');
    }
  }
  if (!L.guided && L.mode !== 'sandbox') S.hints++;
  say('💡 ' + msg, 'warn'); hud();
};

/* ---------------- power on ---------------- */
$('#btnPower').onclick = () => {
  if (!S || S.done || !modal.hidden) return;
  const d = diagnose(S.slots); S.lastDiag = d; S.powered = false;
  modal.hidden = false;
  modal.innerHTML = `<div class="dlg"><h2>⏻ Power-On Self Test</h2><div class="term" id="term"></div><div id="res"></div></div>`;
  const term = $('#term'); let i = 0;
  const steps = d.checks.map(c => ({ cls: c.ok === null ? 'skip' : c.ok ? 'ok' : 'fail', tag: c.ok === null ? ' -- ' : c.ok ? ' OK ' : 'FAIL', n: c.n }));
  term.innerHTML = 'Power button pressed...<br>';
  (function next() {
    if (!modal.hidden && i < steps.length) {
      const s = steps[i++]; term.innerHTML += `<span class="${s.cls}">[${s.tag}]</span> ${s.n}<br>`;
      if (s.cls === 'ok') tone(500 + i * 40, .06, 'triangle'); else if (s.cls === 'fail') sfx.bad();
      setTimeout(next, 320);
    } else if (!modal.hidden) showResult(d);
  })();
};
function showResult(d) {
  const res = $('#res'); if (!res) return;
  if (!d.ok) {
    const bad = d.checks.filter(c => c.ok === false);
    res.innerHTML = bad.map(c => `<div class="err"><b>${c.t}</b><br>${c.m}</div>`).join('') + `<button class="btn" data-act="close">Back to the build</button>`;
    sfx.beeps(bad[0].beeps); say('The PC did not start. Read the errors and fix them.', 'bad'); hud(); return;
  }
  S.powered = S.booted = true; sfx.boot(); refresh();
  const reqs = S.L.req(S.slots, S), unmet = reqs.filter(r => !r.ok);
  const warns = d.warns.map(w => `<div class="wrn">⚠ ${w}</div>`).join('');
  if (S.L.mode === 'sandbox' || !unmet.length) {
    res.innerHTML = `<div class="term" style="margin-top:8px"><span class="ok">✔ System booted successfully!</span> Estimated power draw: ${d.draw} W</div>${warns}<button class="btn" data-act="close">Continue</button>`;
    if (S.L.mode !== 'sandbox') { modal.hidden = true; finish(d.warns.map(w => `<div class="wrn">⚠ ${w}</div>`)); } else say('✔ It boots! Try changing parts and testing again.', 'good');
  } else {
    res.innerHTML = `<div class="term" style="margin-top:8px"><span class="ok">✔ It boots!</span> But it does not meet the brief yet:</div>` + unmet.filter(r => r.t.indexOf('boots') < 0).map(r => `<div class="wrn">✖ ${r.t}</div>`).join('') + warns + `<button class="btn" data-act="close">Keep building</button>`;
    say('It boots, but check the mission list - something in the brief is not met.', 'warn');
  }
}

/* ---------------- win / progress ---------------- */
function finish(warns) {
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
  if (LEVELS.filter(l => l.mode !== 'sandbox').every(l => (save.levels[l.id] || {}).stars === 3)) give('stars');
  persist(); hud(); refresh(); sfx.win(); confetti();
  const next = LEVELS.find(l => l.id === L.id + 1);
  modal.hidden = false;
  modal.innerHTML = `<div class="dlg"><h2 style="text-align:center">${L.mode === 'teardown' ? '🧹 Teardown complete!' : '🎉 Level complete!'}</h2>
    <div class="stars">${[1, 2, 3].map(n => `<span class="${n > stars ? 'off' : ''}">⭐</span>`).join('')}</div>
    <div class="kv"><div><b>${score}</b>score</div><div><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b>time</div><div><b>${S.mistakes}</b>mistakes</div><div><b>+${xpGain}</b>XP</div></div>
    ${earned.map(k => `<div class="badge">${BADGES[k][0]} New badge: <b>${BADGES[k][1]}</b></div>`).join('')}
    ${(warns || []).join('')}
    <p class="muted" style="text-align:center">Stars: 3 = 800+ points, 2 = 500+. Mistakes, hints and going over par time (${Math.floor(L.par / 60)}:${String(L.par % 60).padStart(2, '0')}) cost points.</p>
    <div style="text-align:center">${next ? `<button class="btn" data-act="play" data-lv="${next.id}">Next: ${next.title} ▶</button>` : ''}<button class="btn alt" data-act="retry">Retry</button><button class="btn alt" data-act="menu">Levels</button></div></div>`;
}
function rank() { let r = RANKS[0], nx = null; RANKS.forEach((x, i) => { if (save.xp >= x[0]) { r = x; nx = RANKS[i + 1] || null; } }); return { name: r[1], from: r[0], to: nx ? nx[0] : r[0] }; }
function unlocked(l) { return l.id === 1 || l.mode === 'sandbox' || (save.levels[l.id - 1] && save.levels[l.id - 1].stars > 0); }
function showMenu() {
  const r = rank(), pct = r.to > r.from ? Math.min(100, (save.xp - r.from) / (r.to - r.from) * 100) : 100;
  menu.hidden = false; modal.hidden = true;
  menu.innerHTML = `<div class="dlg"><div class="menuHead"><h2>🖥️ PC Builder Lab</h2><b>${r.name} · ${save.xp} XP</b></div><div class="xp"><i style="width:${pct}%"></i></div>
    <div>${Object.keys(BADGES).map(k => `<span class="badge ${save.badges.includes(k) ? '' : 'lock'}" title="${BADGES[k][2]}">${BADGES[k][0]} ${BADGES[k][1]}</span>`).join('')}</div>
    ${LEVELS.map(l => { const sv = save.levels[l.id], ok = unlocked(l);
      return `<button class="lv" ${ok ? '' : 'disabled'} data-act="play" data-lv="${l.id}"><span class="ic">${ok ? l.icon : '🔒'}</span><span><b>${l.id}. ${l.title}</b><small>${l.desc}</small></span><span class="st">${sv ? '⭐'.repeat(sv.stars) : ''}</span></button>`; }).join('')}
    ${S && !S.done ? '<button class="btn alt" onclick="document.getElementById(\'menu\').hidden=true">Resume current level</button>' : ''}
    <p class="muted" style="font-size:12px">Parts are generic and brand-free. Progress is saved in this browser.</p></div>`;
}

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
setView(save.view !== '2d');
startLevel(1); showMenu();
})();
