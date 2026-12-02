/* PC Builder Lab - data & rules (pure logic, no DOM). Generic, brand-free parts. */
const FF_SCALE = { ATX: 1, mATX: 0.85, ITX: 0.62 };
const CATS = {
  case: 'Case', mobo: 'Motherboard', cpu: 'CPU', cooler: 'CPU Cooler', ram: 'Memory (RAM)',
  gpu: 'Graphics Card', m2: 'M.2 SSD', sata: 'SATA Drive', psu: 'Power Supply',
  atx: '24-pin ATX Cable', cpuPwr: 'CPU Power Cable', pcie: 'PCIe Power Cable', sataCable: 'SATA Cable'
};
const TRAY_ORDER = ['case', 'mobo', 'cpu', 'cooler', 'ram', 'gpu', 'm2', 'sata', 'psu', 'atx', 'cpuPwr', 'pcie', 'sataCable'];

const PARTS = {};
function P(o) { PARTS[o.id] = o; }

/* ---- Cases ---- */
P({ id: 'case-atx', cat: 'case', name: 'Mid-Tower Case', sub: 'Fits ATX / mATX / ITX', tag: 'ATX',
  spec: { supports: ['ATX', 'mATX', 'ITX'], gpuMax: 400, coolerMax: 170 },
  info: 'The case holds and protects everything. Cases are rated for the motherboard sizes they fit, the longest graphics card and tallest CPU cooler they allow. Max GPU 400 mm, max cooler height 170 mm.' });
P({ id: 'case-matx', cat: 'case', name: 'Compact Case', sub: 'Fits mATX / ITX', tag: 'mATX',
  spec: { supports: ['mATX', 'ITX'], gpuMax: 320, coolerMax: 160 },
  info: 'A smaller case. It cannot hold a full ATX motherboard. Max GPU 320 mm, max cooler height 160 mm.' });
P({ id: 'case-itx', cat: 'case', name: 'Mini Case', sub: 'Fits ITX only', tag: 'ITX',
  spec: { supports: ['ITX'], gpuMax: 250, coolerMax: 70 },
  info: 'A tiny case for small-form-factor builds. Only ITX boards fit. Max GPU 250 mm and a very short cooler (70 mm) - plan your parts carefully!' });

/* ---- Motherboards ---- */
function mobo(id, socket, ram, ff) {
  P({ id, cat: 'mobo', name: 'Motherboard', sub: `Socket ${socket} / ${ram} / ${ff}`, tag: `${socket}·${ram}·${ff}`,
    spec: { socket, ram, ff },
    info: `The motherboard connects every component. This one has a Socket ${socket} CPU socket, ${ram} memory slots and is ${ff} size. The CPU socket and RAM type must match your CPU and memory exactly.` });
}
mobo('mb-a4-atx', 'A', 'DDR4', 'ATX'); mobo('mb-a4-matx', 'A', 'DDR4', 'mATX');
mobo('mb-b4-atx', 'B', 'DDR4', 'ATX'); mobo('mb-b5-atx', 'B', 'DDR5', 'ATX'); mobo('mb-b5-itx', 'B', 'DDR5', 'ITX');

/* ---- CPUs ---- */
function cpu(id, socket, cores, tdp, igpu) {
  P({ id, cat: 'cpu', name: `CPU ${cores}-core`, sub: `Socket ${socket} / ${tdp} W${igpu ? ' / built-in graphics' : ''}`, tag: `${socket}·${cores}c`,
    spec: { socket, cores, tdp, igpu },
    info: `The "brain" of the PC. Socket ${socket}, ${cores} cores, ${tdp} W heat output (TDP). ${igpu ? 'Has built-in graphics, so it can drive a monitor without a graphics card.' : 'Has NO built-in graphics - you need a graphics card to get a picture.'}` });
}
cpu('cpu-a4', 'A', 4, 65, true); cpu('cpu-a8', 'A', 8, 105, false);
cpu('cpu-b6', 'B', 6, 65, true); cpu('cpu-b8', 'B', 8, 125, false);

/* ---- Coolers ---- */
function cooler(id, name, height, tdpMax, info) {
  P({ id, cat: 'cooler', name, sub: `${height} mm tall / cools up to ${tdpMax} W`, tag: `${tdpMax}W`, spec: { sockets: ['A', 'B'], height, tdpMax }, info });
}
cooler('cool-low', 'Low-Profile Cooler', 45, 65, 'Slim cooler for small cases. Only handles low-power CPUs (up to 65 W).');
cooler('cool-stock', 'Standard Cooler', 60, 95, 'A basic fan + heatsink. Handles CPUs up to 95 W.');
cooler('cool-tower', 'Tower Cooler', 155, 180, 'A tall heatpipe tower. Cools hot CPUs up to 180 W but needs a roomy case (155 mm tall).');

/* ---- RAM ---- */
[['d4', 'DDR4', 8], ['d5', 'DDR5', 16]].forEach(([k, type, gb]) => [1, 2, 3, 4].forEach(n =>
  P({ id: `ram-${k}-${n}`, cat: 'ram', name: `${gb} GB Memory`, sub: type, tag: type, spec: { type, gb },
    info: `Short-term working memory. This is ${type}. The notch on the stick is in a different place for each type, so DDR4 will not fit a DDR5 slot. Two sticks run in faster dual-channel mode.` })));

/* ---- GPUs ---- */
function gpu(id, name, len, power, cable) {
  P({ id, cat: 'gpu', name, sub: `${len} mm long / ${power} W${cable ? ' / needs PCIe power' : ''}`, tag: `${len}mm`, spec: { len, power, cable },
    info: `Draws the picture. ${len} mm long, uses about ${power} W. ${cable ? 'Needs its own PCIe power cable from the PSU.' : 'Gets all its power from the motherboard slot - no extra cable.'}` });
}
gpu('gpu-low', 'Entry Graphics Card', 170, 75, false);
gpu('gpu-mid', 'Mid-Range Graphics Card', 240, 150, true);
gpu('gpu-high', 'High-End Graphics Card', 320, 300, true);

/* ---- Storage ---- */
P({ id: 'm2-500', cat: 'm2', name: 'M.2 NVMe SSD', sub: '500 GB / on motherboard', tag: 'M.2', spec: {},
  info: 'A fast, gum-stick sized drive that screws straight onto the motherboard. No cables needed.' });
P({ id: 'sata-ssd', cat: 'sata', name: 'SATA SSD', sub: '1 TB / needs SATA cable', tag: 'SATA', spec: {},
  info: 'A 2.5" drive that sits in a drive bay. It needs a SATA cable for data and power from the PSU.' });

/* ---- PSU ---- */
[450, 650, 850].forEach(w => P({ id: `psu-${w}`, cat: 'psu', name: `${w} W Power Supply`, sub: `${w} W output`, tag: `${w}W`, spec: { watts: w },
  info: `Converts wall power into the voltages the PC needs. Rated ${w} W. Your parts must not draw more than this - leave about 20% headroom.` }));

/* ---- Cables ---- */
P({ id: 'cab-atx', cat: 'atx', name: '24-pin ATX Cable', sub: 'Main motherboard power', tag: '24-pin', spec: {}, info: 'The big main power cable from the PSU to the motherboard. Without it nothing turns on.' });
P({ id: 'cab-cpu', cat: 'cpuPwr', name: 'CPU Power Cable', sub: '8-pin (4+4)', tag: '8-pin', spec: {}, info: 'A dedicated power lead for the CPU, plugged in near the top of the motherboard. Often forgotten!' });
P({ id: 'cab-pcie', cat: 'pcie', name: 'PCIe Power Cable', sub: '8-pin for graphics card', tag: 'PCIe', spec: {}, info: 'Extra power for hungry graphics cards. Mid- and high-end cards will not work without it.' });
P({ id: 'cab-sata', cat: 'sataCable', name: 'SATA Data + Power Cable', sub: 'For SATA drives', tag: 'SATA', spec: {}, info: 'Connects a SATA drive to the motherboard (data) and PSU (power).' });

/* ---- Slots ----
   abs: fixed place on board (800x600 viewBox). loc: relative to an ATX motherboard origin (scaled by board size). */
const SLOTS = {
  case:      { cat: 'case', label: 'DROP CASE HERE', abs: { x: 30, y: 20, w: 740, h: 560 }, req: [] },
  mobo:      { cat: 'mobo', label: 'MOTHERBOARD', abs: { x: 250, y: 45, w: 330, h: 400 }, req: ['case'] },
  psu:       { cat: 'psu', label: 'PSU', abs: { x: 60, y: 480, w: 250, h: 90 }, req: ['case'] },
  sata:      { cat: 'sata', label: 'SATA BAY', abs: { x: 620, y: 60, w: 130, h: 70 }, req: ['case'] },
  sataCable: { cat: 'sataCable', label: 'SATA CABLE', abs: { x: 620, y: 145, w: 130, h: 22 }, req: ['sata', 'psu', 'mobo'] },
  cpu:       { cat: 'cpu', label: 'CPU', loc: { x: 70, y: 60, w: 80, h: 80 }, req: ['mobo'] },
  cooler:    { cat: 'cooler', label: 'COOLER', loc: { x: 50, y: 40, w: 120, h: 120 }, req: ['cpu'] },
  ram1:      { cat: 'ram', label: 'RAM', loc: { x: 240, y: 40, w: 22, h: 130 }, req: ['mobo'] },
  ram2:      { cat: 'ram', label: 'RAM', loc: { x: 272, y: 40, w: 22, h: 130 }, req: ['mobo'] },
  m2:        { cat: 'm2', label: 'M.2', loc: { x: 70, y: 195, w: 100, h: 22 }, req: ['mobo'] },
  gpu:       { cat: 'gpu', label: 'GPU SLOT', loc: { x: 15, y: 250, w: 300, h: 48 }, req: ['mobo'] },
  atx:       { cat: 'atx', label: '24-PIN', loc: { x: 302, y: 175, w: 22, h: 64 }, req: ['mobo', 'psu'] },
  cpuPwr:    { cat: 'cpuPwr', label: 'CPU PWR', loc: { x: 90, y: 8, w: 70, h: 16 }, req: ['mobo', 'psu'] },
  pcie:      { cat: 'pcie', label: 'PCIe PWR', loc: { x: 240, y: 304, w: 70, h: 16 }, req: ['gpu', 'psu'] }
};
const SLOT_ORDER = ['case', 'psu', 'sata', 'mobo', 'sataCable', 'cpu', 'ram1', 'ram2', 'm2', 'gpu', 'atx', 'cpuPwr', 'pcie', 'cooler'];

function slotRect(id, slots) {
  const d = SLOTS[id];
  const mb = slots.mobo && PARTS[slots.mobo];
  const s = mb ? FF_SCALE[mb.spec.ff] : 1;
  if (d.abs) {
    if (id === 'mobo' && mb) return { x: d.abs.x, y: d.abs.y, w: d.abs.w * s, h: d.abs.h * s };
    return d.abs;
  }
  const o = SLOTS.mobo.abs, l = d.loc;
  return { x: o.x + l.x * s, y: o.y + l.y * s, w: l.w * s, h: l.h * s };
}

/* Physical-fit rules: returns null if OK, otherwise a teaching message. */
function fitProblem(slotId, partId, slots) {
  const p = PARTS[partId], d = SLOTS[slotId];
  if (p.cat !== d.cat) return `A ${CATS[p.cat]} does not go there.`;
  const miss = d.req.find(r => !slots[r]);
  if (miss) return `Install the ${CATS[SLOTS[miss].cat]} first - parts go in a sensible order.`;
  const g = k => slots[k] && PARTS[slots[k]];
  const cs = g('case'), mb = g('mobo'), cp = g('cpu');
  switch (p.cat) {
    case 'mobo': if (!cs.spec.supports.includes(p.spec.ff)) return `This ${p.spec.ff} motherboard is too big for the ${cs.name}. The case only fits: ${cs.spec.supports.join(', ')}.`; break;
    case 'cpu': if (p.spec.socket !== mb.spec.socket) return `Socket mismatch! The CPU is Socket ${p.spec.socket} but the motherboard is Socket ${mb.spec.socket}. The pins do not line up.`; break;
    case 'cooler':
      if (!p.spec.sockets.includes(cp.spec.socket)) return 'This cooler does not support the CPU socket.';
      if (p.spec.height > cs.spec.coolerMax) return `Too tall! The cooler is ${p.spec.height} mm but the case only allows ${cs.spec.coolerMax} mm.`; break;
    case 'ram': if (p.spec.type !== mb.spec.ram) return `Wrong memory type! The board uses ${mb.spec.ram} but this stick is ${p.spec.type}. The notch is in a different spot.`; break;
    case 'gpu': if (p.spec.len > cs.spec.gpuMax) return `Too long! The card is ${p.spec.len} mm but the case allows ${cs.spec.gpuMax} mm.`; break;
  }
  return null;
}

/* Returns the slot ids (filled) that depend on slotId. */
function dependents(slotId, slots) {
  return Object.keys(slots).filter(k => slots[k] && SLOTS[k].req.includes(slotId));
}

function powerDraw(slots) {
  const c = slots.cpu && PARTS[slots.cpu], g = slots.gpu && PARTS[slots.gpu];
  return 75 + (c ? c.spec.tdp : 0) + (g ? g.spec.power : 0);
}

/* Power-on self test. */
function diagnose(slots) {
  const g = k => slots[k] && PARTS[slots[k]];
  const checks = [];
  const add = (n, ok, t, m, beeps) => checks.push({ n, ok, t, m, beeps });
  if (!g('case') || !g('mobo')) {
    add('Case & motherboard', false, 'Nothing to power on', 'You need at least a case with a motherboard installed. Start there!', 1);
    return { ok: false, checks, warns: [] };
  }
  add('Case & motherboard', true);
  const psu = g('psu');
  if (!psu) add('Power supply', false, 'No power supply', 'Nothing happens at all - no lights, no fans. Every PC needs a PSU.', 1);
  else if (!g('atx')) add('Power supply', false, 'Motherboard has no power', 'The 24-pin ATX cable is not connected, so the motherboard gets no electricity. No lights, no fans.', 1);
  else add('Power supply', true);
  const c = g('cpu');
  if (!c) add('Processor', false, 'No CPU detected', 'The motherboard cannot start without a processor. Expect fans to spin but no picture and a long beep.', 2);
  else if (!g('cpuPwr')) add('Processor', false, 'CPU has no power', 'The CPU power cable (8-pin) is missing. The board powers up but will not start.', 2);
  else add('Processor', true);
  const cl = g('cooler');
  if (c) {
    if (!cl) add('Cooling', false, 'No CPU cooler - overheating!', 'Without a cooler the CPU hits its temperature limit in seconds and the PC shuts itself off to avoid damage.', 3);
    else if (cl.spec.tdpMax < c.spec.tdp) add('Cooling', false, 'Cooler too weak - overheating', `The CPU makes ${c.spec.tdp} W of heat but this cooler only handles ${cl.spec.tdpMax} W. The PC throttles and then shuts down.`, 3);
    else add('Cooling', true);
  } else add('Cooling', null);
  const rams = ['ram1', 'ram2'].filter(k => slots[k]).length;
  if (!rams) add('Memory', false, 'No RAM detected', 'The PC needs memory to start. Repeating beeps are the classic "no RAM" signal.', 4);
  else add('Memory', true);
  const gp = g('gpu');
  if (gp && gp.spec.cable && !g('pcie')) add('Display', false, 'Graphics card has no power', 'The graphics card needs its PCIe power cable. Without it there is no picture.', 5);
  else if (!gp && !(c && c.spec.igpu)) add('Display', false, 'No display output', 'This CPU has no built-in graphics and no graphics card is installed, so the monitor shows nothing.', 5);
  else add('Display', true);
  if (!g('m2') && !g('sata')) add('Storage', false, 'No bootable drive', 'There is nowhere to load an operating system from. Install an SSD.', 1);
  else if (g('sata') && !g('m2') && !g('sataCable')) add('Storage', false, 'SATA drive not connected', 'The SATA drive has no data/power cable, so the PC cannot see it.', 1);
  else add('Storage', true);
  const draw = powerDraw(slots);
  if (psu) {
    if (psu.spec.watts < draw) add('Power budget', false, 'PSU overloaded', `Your parts can draw about ${draw} W but the PSU only supplies ${psu.spec.watts} W. The PC will crash or shut off under load.`, 2);
    else add('Power budget', true);
  } else add('Power budget', null);
  const warns = [];
  if (rams === 1) warns.push('Only one RAM stick: it works, but two sticks give faster dual-channel memory.');
  if (psu && psu.spec.watts >= draw && psu.spec.watts < draw * 1.2) warns.push(`PSU headroom is slim (${psu.spec.watts} W for ~${draw} W). Aim for about 20% spare.`);
  return { ok: checks.every(x => x.ok !== false), checks, warns, draw };
}

/* ---- Levels ---- */
const FULL_A = { case: 'case-atx', mobo: 'mb-a4-atx', psu: 'psu-650', cpu: 'cpu-a4', cooler: 'cool-stock', ram1: 'ram-d4-1', ram2: 'ram-d4-2', m2: 'm2-500', gpu: 'gpu-mid', atx: 'cab-atx', cpuPwr: 'cab-cpu', pcie: 'cab-pcie' };
const FULL_B = { case: 'case-atx', mobo: 'mb-b5-atx', psu: 'psu-850', cpu: 'cpu-b8', cooler: 'cool-tower', ram1: 'ram-d5-1', ram2: 'ram-d5-2', m2: 'm2-500', gpu: 'gpu-high', atx: 'cab-atx', cpuPwr: 'cab-cpu', pcie: 'cab-pcie' };
const BASIC_POOL = ['case-atx', 'mb-a4-atx', 'psu-650', 'cpu-a4', 'cool-stock', 'ram-d4-1', 'ram-d4-2', 'm2-500', 'gpu-mid', 'cab-atx', 'cab-cpu', 'cab-pcie'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const without = (o, ...ks) => { const r = { ...o }; ks.forEach(k => delete r[k]); return r; };

const DEFAULT_REQ = (slots, st) => [
  { t: 'Case + motherboard installed', ok: !!(slots.case && slots.mobo) },
  { t: 'CPU + cooler installed', ok: !!(slots.cpu && slots.cooler) },
  { t: 'Memory installed', ok: !!(slots.ram1 || slots.ram2) },
  { t: 'Storage installed', ok: !!(slots.m2 || slots.sata) },
  { t: 'PSU + power cables connected', ok: !!(slots.psu && slots.atx && slots.cpuPwr) },
  { t: 'PC boots (press Power On)', ok: st.booted }
];
const BOOT_ONLY = (slots, st) => [{ t: 'PC boots (press Power On)', ok: st.booted }];

const LEVELS = [
  { id: 1, icon: '🔰', title: 'Meet the Parts', mode: 'build', guided: true, par: 360,
    desc: 'Guided build. Follow the glowing steps and learn what every part does.',
    setup: () => ({ pool: [...BASIC_POOL] }), req: DEFAULT_REQ,
    guide: ['case', 'psu', 'mobo', 'cpu', 'cooler', 'ram1', 'ram2', 'm2', 'gpu', 'atx', 'cpuPwr', 'pcie'] },
  { id: 2, icon: '🛠️', title: 'Solo Build', mode: 'build', par: 240,
    desc: 'Same parts, no guide. Build a working PC as fast as you can.',
    setup: () => ({ pool: [...BASIC_POOL] }), req: DEFAULT_REQ,
    guide: ['case', 'psu', 'mobo', 'cpu', 'cooler', 'ram1', 'ram2', 'm2', 'gpu', 'atx', 'cpuPwr', 'pcie'] },
  { id: 3, icon: '🔍', title: 'Missing in Action', mode: 'fix', par: 150,
    desc: 'A finished PC is missing parts. Power it on, read the symptoms, and fix it.',
    setup: () => {
      const picks = ['cooler', 'ram1', 'ram2', 'cpuPwr', 'atx', 'm2', 'pcie'].sort(() => Math.random() - .5).slice(0, 2);
      return { pre: without(FULL_A, ...picks), pool: picks.map(k => FULL_A[k]) };
    }, req: BOOT_ONLY },
  { id: 4, icon: '🧩', title: 'Match the Brief', mode: 'build', par: 420,
    desc: 'Many look-alike parts. Pick ones that fit together and meet the customer\'s brief.',
    setup: () => ({ pool: ['case-atx', 'mb-a4-atx', 'mb-b5-atx', 'mb-b4-atx', 'cpu-a4', 'cpu-b6', 'cpu-b8', 'cool-stock', 'cool-tower',
      'ram-d4-1', 'ram-d4-2', 'ram-d5-1', 'ram-d5-2', 'gpu-low', 'gpu-mid', 'm2-500', 'psu-450', 'psu-650', 'psu-850', 'cab-atx', 'cab-cpu', 'cab-pcie', 'cab-sata'] }),
    brief: 'Customer brief: a fast gaming PC with a Socket B CPU, DDR5 memory, a dedicated graphics card and a PSU of at least 650 W.',
    req: (s, st) => {
      const g = k => s[k] && PARTS[s[k]];
      return [
        { t: 'CPU is Socket B', ok: !!(g('cpu') && g('cpu').spec.socket === 'B') },
        { t: 'DDR5 memory installed', ok: !!(['ram1', 'ram2'].some(k => g(k) && g(k).spec.type === 'DDR5')) },
        { t: 'Dedicated graphics card', ok: !!g('gpu') },
        { t: 'PSU is 650 W or more', ok: !!(g('psu') && g('psu').spec.watts >= 650) },
        { t: 'PC boots (press Power On)', ok: st.booted }];
    } },
  { id: 5, icon: '📦', title: 'Tiny Titan', mode: 'build', par: 420,
    desc: 'Squeeze a powerful PC into a mini case. Length, height and size all matter.',
    setup: () => ({ pre: { case: 'case-itx' }, pool: ['mb-b5-itx', 'mb-b5-atx', 'mb-a4-matx', 'cpu-b6', 'cpu-a4', 'cool-low', 'cool-stock', 'cool-tower',
      'ram-d5-1', 'ram-d5-2', 'ram-d4-1', 'ram-d4-2', 'gpu-low', 'gpu-mid', 'gpu-high', 'm2-500', 'sata-ssd', 'psu-450', 'psu-650', 'cab-atx', 'cab-cpu', 'cab-pcie', 'cab-sata'] }),
    brief: 'Customer brief: a small desk PC in the Mini Case with a dedicated graphics card. Everything must physically fit.',
    req: (s, st) => [
      { t: 'Dedicated graphics card', ok: !!s.gpu },
      { t: 'Memory + storage installed', ok: !!((s.ram1 || s.ram2) && (s.m2 || s.sata)) },
      { t: 'PC boots (press Power On)', ok: st.booted }] },
  { id: 6, icon: '🩺', title: 'Troubleshooter', mode: 'fix', par: 240,
    desc: 'This PC has a hidden fault. Diagnose it from the symptoms and swap in the right fix.',
    setup: () => pick([
      () => ({ pre: { ...FULL_B, psu: 'psu-450' }, pool: ['psu-650', 'psu-850'] }),
      () => ({ pre: { ...FULL_B, cooler: 'cool-stock' }, pool: ['cool-tower', 'cool-low'] }),
      () => ({ pre: without(FULL_A, 'pcie'), pool: ['cab-pcie', 'cab-sata'] }),
      () => ({ pre: without({ ...FULL_A, cpu: 'cpu-a8', psu: 'psu-850' }, 'gpu', 'pcie'), pool: ['gpu-mid', 'gpu-low', 'cab-pcie'] }),
      () => ({ pre: { ...without(FULL_A, 'm2'), sata: 'sata-ssd' }, pool: ['cab-sata', 'cab-pcie'] })
    ])(), req: BOOT_ONLY },
  { id: 7, icon: '🧹', title: 'Teardown', mode: 'teardown', par: 150, strapOn: false,
    desc: 'Safely disassemble a working PC. Static strap first, then cables, then parts - in the right order.',
    setup: () => ({ pre: { ...FULL_A, sata: 'sata-ssd', sataCable: 'cab-sata' }, pool: [] }),
    req: (s, st) => [
      { t: 'ESD strap worn', ok: st.strap },
      { t: 'All parts removed from case', ok: Object.keys(s).filter(k => k !== 'case' && s[k]).length === 0 }] },
  { id: 8, icon: '🎮', title: 'Sandbox', mode: 'sandbox', par: 0,
    desc: 'Every part unlocked. Build anything and experiment freely.',
    setup: () => ({ pool: Object.keys(PARTS) }), req: BOOT_ONLY }
];

const BADGES = {
  boot: ['⚡', 'First Boot', 'Got a PC to start up'],
  flawless: ['💎', 'Flawless', 'Finished a level with zero mistakes'],
  speedy: ['🏎️', 'Speed Demon', 'Finished in half the par time'],
  doc: ['🩺', 'PC Doctor', 'Fixed a faulty PC'],
  tear: ['🧹', 'Clean Sweep', 'Completed the Teardown'],
  stars: ['🌟', 'Master Builder', 'Earned 3 stars on every level']
};
const RANKS = [[0, 'Newbie'], [150, 'Apprentice'], [400, 'Technician'], [800, 'Engineer'], [1300, 'Master Builder']];

if (typeof module !== 'undefined') module.exports = { PARTS, SLOTS, LEVELS, FULL_A, FULL_B, fitProblem, diagnose, dependents, slotRect, powerDraw };
