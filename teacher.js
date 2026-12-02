/* PC Builder Lab - student profile, results history, teacher dashboard and score-card image export.
   All data stays in this browser (localStorage). Students can export a results file; teachers import them. */
(() => {
'use strict';
const PK = 'pcbuilderlab.profile.v1', HK = 'pcbuilderlab.history.v1', NK = 'pcbuilderlab.pin.v1';
const $ = s => document.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let profile = load(PK, null), history = load(HK, []);
const ov = $('#teacher'), pv = $('#profile');
const api = {};
const lvl = id => LEVELS.find(l => l.id === id);
const fmtT = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const fmtD = ts => new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const hash = s => { let h = 5381; for (const ch of s) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return String(h); };
function download(name, mime, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const safe = s => String(s || 'student').replace(/[^\w\-]+/g, '_').slice(0, 40);

/* ---------- profile ---------- */
api.profile = () => profile;
api.hasProfile = () => !!(profile && profile.name);
api.openProfile = function (done, first) {
  const p = profile || { name: '', cls: '', school: '', sid: '' };
  pv.hidden = false;
  pv.innerHTML = `<div class="dlg"><h2>👤 Student profile</h2><p class="muted">Your name and class are saved on your score cards and in your teacher's report.</p>
    <label class="fld">Name *<input id="pfName" value="${esc(p.name)}" maxlength="40" autocomplete="name"></label>
    <label class="fld">Class / section *<input id="pfCls" value="${esc(p.cls)}" maxlength="30" placeholder="e.g. Grade 9-B"></label>
    <label class="fld">School (optional)<input id="pfSchool" value="${esc(p.school)}" maxlength="50"></label>
    <label class="fld">Student ID (optional)<input id="pfSid" value="${esc(p.sid)}" maxlength="20"></label>
    <p id="pfErr" class="muted" style="color:var(--bad)"></p>
    <button class="btn" id="pfSave">Save</button>${first ? '<button class="btn alt" id="pfGuest">Continue as guest</button>' : '<button class="btn alt" id="pfCancel">Cancel</button>'}</div>`;
  const close = () => { pv.hidden = true; if (done) done(); };
  $('#pfSave').onclick = () => {
    const name = $('#pfName').value.trim(), cls = $('#pfCls').value.trim();
    if (!name || !cls) { $('#pfErr').textContent = 'Please enter your name and class.'; return; }
    profile = { name, cls, school: $('#pfSchool').value.trim(), sid: $('#pfSid').value.trim() }; store(PK, profile); close();
  };
  if (first) $('#pfGuest').onclick = () => { if (!profile) { profile = { name: 'Guest', cls: '-', school: '', sid: '' }; store(PK, profile); } close(); };
  else $('#pfCancel').onclick = () => { pv.hidden = true; };
  setTimeout(() => $('#pfName').focus(), 50);
};

/* ---------- results ---------- */
api.record = function (e) {
  const p = profile || { name: 'Guest', cls: '-', school: '', sid: '' };
  const rec = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), name: p.name, cls: p.cls, school: p.school, sid: p.sid }, e);
  history.push(rec); if (history.length > 5000) history.shift(); store(HK, history); return rec;
};
api.exportMine = function () {
  const mine = history.filter(r => profile && r.name === profile.name && r.cls === profile.cls);
  if (!mine.length) return alert('Complete a level first - then you can export your results for your teacher.');
  download(`PC-Builder-Lab_${safe(profile.name)}_results.json`, 'application/json', JSON.stringify({ app: 'pc-builder-lab', version: 1, results: mine }, null, 2));
};

/* ---------- score card images ---------- */
function rr(x, c, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function star(x, cx, cy, r, on) {
  x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * .45 : r; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  x.closePath(); x.fillStyle = on ? '#fbbf24' : '#334155'; x.fill(); x.lineWidth = 2; x.strokeStyle = on ? '#b45309' : '#1e293b'; x.stroke();
}
function canvasBase(w, h, title) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e3a5f'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#38bdf8'; x.fillRect(0, 0, w, 14); x.strokeStyle = '#334155'; x.lineWidth = 4; rr(x, 0, 18, 30, w - 36, h - 48, 22); x.stroke();
  x.fillStyle = '#e2e8f0'; x.font = '700 34px system-ui,Segoe UI,Arial'; x.textAlign = 'left'; x.fillText('🖥️ PC Builder Lab', 56, 84);
  x.fillStyle = '#94a3b8'; x.font = '600 24px system-ui,Segoe UI,Arial'; x.textAlign = 'right'; x.fillText(title, w - 56, 84); x.textAlign = 'left';
  return [c, x];
}
api.drawCard = function (r) {
  const [c, x] = canvasBase(1100, 620, 'SCORE CARD'), L = lvl(r.level);
  let fs = 62; x.fillStyle = '#f8fafc';
  do { x.font = `800 ${fs}px system-ui,Segoe UI,Arial`; fs -= 2; } while (x.measureText(r.name).width > 430 && fs > 24);
  x.fillText(r.name, 56, 180);
  x.fillStyle = '#94a3b8'; x.font = '500 26px system-ui,Segoe UI,Arial'; x.fillText([r.cls, r.school].filter(Boolean).join('  •  ').slice(0, 34), 56, 220);
  if (r.sid) x.fillText('Student ID ' + r.sid, 56, 252);
  x.fillStyle = '#38bdf8'; x.font = '700 36px system-ui,Segoe UI,Arial'; x.fillText(`${L ? L.icon : ''} ${r.title}`, 56, 292);
  x.fillStyle = '#64748b'; x.font = '500 22px system-ui,Segoe UI,Arial'; x.fillText(r.real ? 'Real World track' : (r.mode === 'teardown' ? 'Teardown' : 'Basics track'), 56, 324);
  for (let i = 0; i < 3; i++) star(x, 130 + i * 110, 410, 46, i < r.stars);
  const stats = [['SCORE', r.score], ['TIME', fmtT(r.secs)], ['MISTAKES', r.mistakes], ['HINTS', r.hints]];
  stats.forEach(([k, v], i) => {
    const X = 520 + (i % 2) * 270, Y = 150 + Math.floor(i / 2) * 150;
    x.fillStyle = '#0f172a'; rr(x, 0, X, Y, 250, 120, 16); x.fill();
    x.fillStyle = '#94a3b8'; x.font = '700 20px system-ui,Segoe UI,Arial'; x.fillText(k, X + 20, Y + 36);
    x.fillStyle = '#fbbf24'; x.font = '800 54px system-ui,Segoe UI,Arial'; x.fillText(String(v), X + 20, Y + 94);
  });
  const bs = (r.badges || []).map(k => BADGES[k] ? `${BADGES[k][0]} ${BADGES[k][1]}` : '').filter(Boolean).join('    ');
  if (bs) { x.fillStyle = '#e2e8f0'; x.font = '600 26px system-ui,Segoe UI,Arial'; x.fillText('New badges:  ' + bs, 56, 520); }
  x.fillStyle = '#64748b'; x.font = '500 22px system-ui,Segoe UI,Arial'; x.fillText(fmtD(r.ts), 56, 572);
  return c;
};
api.drawReport = function (name, cls) {
  const mine = history.filter(r => r.name === name && r.cls === cls), best = {};
  mine.forEach(r => { const b = best[r.level]; if (!b || r.score > b.score) best[r.level] = r; });
  const [c, x] = canvasBase(1100, 760, 'REPORT CARD');
  x.fillStyle = '#f8fafc'; x.font = '800 54px system-ui,Segoe UI,Arial'; x.fillText(name, 56, 160);
  const done = Object.keys(best).length, tot = Object.values(best).reduce((t, r) => t + r.stars, 0), avg = done ? Math.round(Object.values(best).reduce((t, r) => t + r.score, 0) / done) : 0;
  x.fillStyle = '#94a3b8'; x.font = '500 26px system-ui,Segoe UI,Arial'; x.fillText(`${cls}   •   ${done} levels completed   •   ${tot} stars   •   average best score ${avg}`, 56, 204);
  LEVELS.filter(l => l.mode !== 'sandbox').forEach((l, i) => {
    const X = 56 + (i % 4) * 255, Y = 240 + Math.floor(i / 4) * 150, b = best[l.id];
    x.fillStyle = b ? '#0f172a' : '#111827'; rr(x, 0, X, Y, 240, 136, 14); x.fill();
    x.fillStyle = b ? '#e2e8f0' : '#475569'; x.font = '700 21px system-ui,Segoe UI,Arial'; x.fillText(`${l.icon} ${l.title}`.slice(0, 24), X + 14, Y + 34);
    for (let k = 0; k < 3; k++) star(x, X + 36 + k * 42, Y + 76, 16, b && k < b.stars);
    x.fillStyle = b ? '#fbbf24' : '#475569'; x.font = '700 22px system-ui,Segoe UI,Arial'; x.fillText(b ? `Best ${b.score}  •  ${fmtT(b.secs)}` : 'Not played yet', X + 14, Y + 118);
  });
  x.fillStyle = '#64748b'; x.font = '500 20px system-ui,Segoe UI,Arial'; x.fillText('Generated ' + fmtD(Date.now()), 56, 728);
  return c;
};
api.saveCanvas = (c, name) => c.toBlob(b => download(name, 'image/png', b), 'image/png');
api.copyCanvas = c => c.toBlob(async b => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); alert('Image copied - paste it into a document or chat.'); }
  catch (e) { download('score-card.png', 'image/png', b); }
}, 'image/png');
api.saveCard = r => r && api.saveCanvas(api.drawCard(r), `PC-Builder-Lab_${safe(r.name)}_L${r.level}.png`);
api.copyCard = r => r && api.copyCanvas(api.drawCard(r));

/* ---------- teacher dashboard ---------- */
let tab = 'attempts', fCls = '', fQ = '', fLvl = '';
api.openDashboard = function () {
  const pin = load(NK, null);
  if (pin) { const v = prompt('Teacher PIN:'); if (v === null || hash(v) !== pin) { if (v !== null) alert('Wrong PIN.'); return; } }
  render();
};
function filtered() {
  const q = fQ.toLowerCase();
  return history.filter(r => (!fCls || r.cls === fCls) && (!fLvl || String(r.level) === fLvl) && (!q || (r.name + ' ' + r.sid).toLowerCase().includes(q))).sort((a, b) => b.ts - a.ts);
}
function students(rows) {
  const m = {};
  rows.forEach(r => {
    const k = r.name + '|' + r.cls, s = m[k] || (m[k] = { name: r.name, cls: r.cls, sid: r.sid, n: 0, best: {}, last: 0, mistakes: 0, secs: 0 });
    s.n++; s.last = Math.max(s.last, r.ts); s.mistakes += r.mistakes; s.secs += r.secs;
    if (!s.best[r.level] || r.score > s.best[r.level].score) s.best[r.level] = r;
  });
  return Object.values(m).sort((a, b) => a.cls.localeCompare(b.cls) || a.name.localeCompare(b.name));
}
function render() {
  const rows = filtered(), classes = [...new Set(history.map(r => r.cls))].sort(), all = students(history);
  const stu = students(rows), avg = rows.length ? Math.round(rows.reduce((t, r) => t + r.score, 0) / rows.length) : 0;
  const lv = [...new Set(history.map(r => r.level))].sort((a, b) => a - b);
  let body;
  if (tab === 'attempts') {
    body = `<div class="tblwrap"><table class="tbl"><thead><tr><th>Date</th><th>Student</th><th>Class</th><th>Level</th><th>Stars</th><th>Score</th><th>Time</th><th>Mistakes</th><th>Hints</th><th></th></tr></thead><tbody>` +
      (rows.map(r => `<tr><td>${esc(fmtD(r.ts))}</td><td>${esc(r.name)}</td><td>${esc(r.cls)}</td><td>${esc((lvl(r.level) || {}).icon || '')} ${esc(r.title)}</td><td>${'⭐'.repeat(r.stars)}</td><td>${r.score}</td><td>${fmtT(r.secs)}</td><td>${r.mistakes}</td><td>${r.hints}</td><td><button class="mini" data-t="card" data-id="${r.id}" title="Save score card image">🖼️</button> <button class="mini" data-t="del" data-id="${r.id}" title="Delete">🗑</button></td></tr>`).join('') ||
        '<tr><td colspan="10" class="muted" style="text-align:center;padding:20px">No results yet. Results appear here when students complete levels on this device, or after you import their files.</td></tr>') + `</tbody></table></div>`;
  } else {
    body = `<div class="tblwrap"><table class="tbl"><thead><tr><th>Student</th><th>Class</th><th>ID</th><th>Attempts</th><th>Levels done</th><th>Stars</th><th>Avg best score</th><th>Total mistakes</th><th>Last active</th><th></th></tr></thead><tbody>` +
      (stu.map((s, i) => { const b = Object.values(s.best); return `<tr><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${esc(s.sid)}</td><td>${s.n}</td><td>${b.length}</td><td>${b.reduce((t, r) => t + r.stars, 0)} ⭐</td><td>${Math.round(b.reduce((t, r) => t + r.score, 0) / b.length)}</td><td>${s.mistakes}</td><td>${esc(fmtD(s.last))}</td><td><button class="mini" data-t="report" data-i="${i}" title="Save report card image">🖼️ Report card</button></td></tr>`; }).join('') ||
        '<tr><td colspan="10" class="muted" style="text-align:center;padding:20px">No students yet.</td></tr>') + `</tbody></table></div>`;
  }
  ov.hidden = false;
  ov.innerHTML = `<div class="dlg wide"><button class="xbtn" data-t="close" aria-label="Close">✕</button><h2>👩‍🏫 Teacher dashboard</h2>
    <div class="chips"><span><b>${history.length}</b> attempts</span><span><b>${all.length}</b> students</span><span><b>${classes.length}</b> classes</span><span>Average score <b>${avg}</b> (filtered)</span></div>
    <div class="tabs"><button class="${tab === 'attempts' ? 'on' : ''}" data-t="tab" data-v="attempts">All attempts</button><button class="${tab === 'students' ? 'on' : ''}" data-t="tab" data-v="students">By student</button></div>
    <div class="filters"><select id="fCls"><option value="">All classes</option>${classes.map(c => `<option ${c === fCls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <select id="fLvl"><option value="">All levels</option>${lv.map(l => `<option value="${l}" ${String(l) === fLvl ? 'selected' : ''}>${esc((lvl(l) || {}).title || l)}</option>`).join('')}</select>
      <input id="fQ" placeholder="Search student name or ID" value="${esc(fQ)}"></div>
    ${body}
    <div class="actionsRow"><button class="btn" data-t="csv">⬇ Export CSV (Excel)</button><button class="btn alt" data-t="json">⬇ Backup (JSON)</button><label class="btn alt" style="cursor:pointer">⬆ Import student files<input id="fImp" type="file" accept=".json,application/json" multiple hidden></label>
      <button class="btn alt" data-t="pin">🔑 ${load(NK, null) ? 'Change / remove PIN' : 'Set teacher PIN'}</button><button class="btn alt" data-t="clear">🗑 Clear all results</button></div>
    <p class="muted" style="font-size:12px">Results are stored in this browser only. To collect a whole class: each student taps <b>Export my results</b> in the level menu and sends the file; import them all here. A PIN only stops casual access - it is not strong security.</p></div>`;
  $('#fCls').onchange = e => { fCls = e.target.value; render(); };
  $('#fLvl').onchange = e => { fLvl = e.target.value; render(); };
  $('#fQ').oninput = e => { fQ = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#fQ'); q.focus(); q.setSelectionRange(pos, pos); };
  $('#fImp').onchange = async e => {
    let added = 0;
    for (const f of e.target.files) {
      try {
        const d = JSON.parse(await f.text()), list = Array.isArray(d) ? d : d.results || [], have = new Set(history.map(r => r.id));
        list.forEach(r => { if (r && r.id && r.name && r.level != null && !have.has(r.id)) { history.push(r); have.add(r.id); added++; } });
      } catch (err) { /* skip bad file */ }
    }
    store(HK, history); alert(added + ' new result(s) imported.'); render();
  };
}
ov.addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) { if (e.target === ov) ov.hidden = true; return; }
  const t = b.dataset.t;
  if (t === 'close') ov.hidden = true;
  else if (t === 'tab') { tab = b.dataset.v; render(); }
  else if (t === 'card') api.saveCard(history.find(r => r.id === b.dataset.id));
  else if (t === 'del') { if (confirm('Delete this result?')) { history = history.filter(r => r.id !== b.dataset.id); store(HK, history); render(); } }
  else if (t === 'report') { const s = students(filtered())[+b.dataset.i]; if (s) api.saveCanvas(api.drawReport(s.name, s.cls), `PC-Builder-Lab_${safe(s.name)}_report.png`); }
  else if (t === 'csv') {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const head = ['Date', 'Name', 'Class', 'School', 'StudentID', 'Level', 'Track', 'Stars', 'Score', 'Time (s)', 'Mistakes', 'Hints', 'New badges'];
    const lines = filtered().map(r => [new Date(r.ts).toISOString(), r.name, r.cls, r.school, r.sid, r.title, r.real ? 'Real World' : 'Basics', r.stars, r.score, r.secs, r.mistakes, r.hints, (r.badges || []).join(' ')].map(q).join(','));
    download('PC-Builder-Lab_results.csv', 'text/csv', '﻿' + [head.map(q).join(',')].concat(lines).join('\r\n'));
  }
  else if (t === 'json') download('PC-Builder-Lab_backup.json', 'application/json', JSON.stringify({ app: 'pc-builder-lab', version: 1, results: history }, null, 2));
  else if (t === 'pin') {
    const v = prompt('Enter a new teacher PIN (leave empty to remove the PIN):');
    if (v === null) return; if (v === '') { localStorage.removeItem(NK); } else store(NK, hash(v)); render();
  }
  else if (t === 'clear') { if (confirm('Delete ALL saved results on this device? This cannot be undone.')) { history = []; store(HK, history); render(); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!pv.hidden) pv.hidden = true; else if (!ov.hidden) ov.hidden = true; } });
window.Teacher = api;
})();
