/* PC Builder Lab - data & rules (pure logic, no DOM). Generic, brand-free parts. */
const FF_SCALE = { ATX: 1, mATX: 0.85, ITX: 0.62 };
const CATS = {
  case: 'Case', mobo: 'Motherboard', cpu: 'CPU', cooler: 'CPU Cooler', ram: 'Memory (RAM)',
  gpu: 'Graphics Card', m2: 'M.2 SSD', sata: 'SATA Drive', psu: 'Power Supply',
  atx: '24-pin ATX Cable', cpuPwr: 'CPU Power Cable', pcie: 'PCIe Power Cable', sataCable: 'SATA Cable', monitor: 'Monitor', fan: 'Case Fan', kbd: 'Keyboard', mouse: 'Mouse', video: 'Video Cable (HDMI)', pcCord: 'PC Power Cord', monCord: 'Monitor Power Cable'
};
const TRAY_ORDER = ['case', 'mobo', 'cpu', 'cooler', 'fan', 'ram', 'gpu', 'm2', 'sata', 'psu', 'atx', 'cpuPwr', 'pcie', 'sataCable', 'monitor', 'video', 'pcCord', 'monCord', 'kbd', 'mouse'];

/* What each part is, what it connects to and why - shown in the info panel so every build step teaches. */
const LEARN = {
  case: { what: 'The metal and glass box that holds, protects and cools everything.', conn: 'The motherboard, PSU, drives and fans all screw into it. The rear I/O panel on the left edge is where outside devices (monitor, keyboard, mouse) plug in.', why: 'Its size sets what fits: motherboard size, graphics card length, cooler height. The side panel keeps dust out and airflow channelled.' },
  mobo: { what: 'The main circuit board. Every other part plugs into it or talks through it.', conn: 'CPU socket, RAM slots, M.2 slot, graphics slot, 24-pin and CPU power from the PSU, and the I/O panel ports (USB, video, audio).', why: 'It decides which CPU and RAM you may use (socket and DDR type) and how big the case must be.' },
  cpu: { what: 'The processor: the "brain" that runs programs.', conn: 'Sits in the motherboard socket under a locking lever. Gets power from the 8-pin CPU cable.', why: 'It makes the most heat, so it needs thermal paste and a cooler. The socket must match the motherboard.' },
  cooler: { what: 'A heatsink and fan that pull heat away from the CPU.', conn: 'Screws over the CPU with a pea-sized dot of thermal paste between them.', why: 'No cooler or the wrong paste amount and the CPU overheats and the PC shuts itself off. The cooler must handle the CPU watts and fit under the case height.' },
  fan: { what: 'A case fan: moves air through the PC.', conn: 'Screws to the case and plugs into a motherboard fan header (done for you). Front fans pull cool air in, the rear and top fans push hot air out.', why: 'Moving air out as fast as it comes in keeps every part cooler and quieter.' },
  ram: { what: 'Memory: the fast short-term workspace for running programs.', conn: 'Pushed into the RAM slots until the side clips click shut. DDR4 and DDR5 are not interchangeable.', why: 'No RAM = no boot. Two sticks run in dual-channel mode, which is faster.' },
  gpu: { what: 'The graphics card: draws the picture and speeds up games and video.', conn: 'Goes in the long PCIe slot, screws to the case bracket, takes PCIe power from the PSU, and its HDMI/DP ports show on the rear I/O panel.', why: 'If a card is installed the monitor cable must go into the CARD, not the motherboard. Long cards need a long case.' },
  m2: { what: 'An M.2 SSD: very fast storage the size of a stick of gum.', conn: 'Slots straight onto the motherboard and is held by one screw. No cables.', why: 'Holds the operating system. With no drive there is nothing to boot.' },
  sata: { what: 'A SATA drive: an SSD or hard disk in a drive bay.', conn: 'Screws into the bay and needs a SATA data cable to the board and power from the PSU.', why: 'Cheaper, larger storage but slower than M.2.' },
  psu: { what: 'The power supply: turns wall power into the low voltages parts need.', conn: 'Screws into the case, has its own mains cord to the wall, and sends power cables (24-pin, CPU, PCIe, SATA) to the parts.', why: 'It must supply more watts than all parts draw (keep about 20% spare) and its fan must face where the case lets it breathe.' },
  atx: { what: 'The 24-pin cable: the main power lead for the motherboard.', conn: 'From the PSU to the big connector on the edge of the motherboard.', why: 'Without it the motherboard gets no power at all.' },
  cpuPwr: { what: 'The 8-pin CPU power cable.', conn: 'From the PSU to the small socket at the top of the motherboard.', why: 'The CPU draws too much to get all its power through the 24-pin cable. It is the most forgotten cable.' },
  pcie: { what: 'PCIe power cable for the graphics card.', conn: 'From the PSU to the top or end of the graphics card.', why: 'Powerful cards need more than the slot can give. Without it you get no picture.' },
  sataCable: { what: 'The SATA data + power lead for a SATA drive.', conn: 'Drive to motherboard (data) and PSU (power).', why: 'The PC cannot see the drive without it.' },
  monitor: { what: 'The display that shows what the PC is doing.', conn: 'Needs its own power cable to the wall and a video cable (HDMI) to the PC.', why: 'No power = black screen with no light. Wrong port = "No Signal".' },
  video: { what: 'HDMI video cable: carries the picture and sound to the monitor.', conn: 'One end plugs into the rear I/O panel (graphics card output if you have a card, otherwise the motherboard), the other into the monitor.', why: 'The motherboard video port is switched off when a graphics card is installed.' },
  pcCord: { what: 'The PC mains power cord.', conn: 'Wall socket to the power inlet on the back of the PSU. The rocker switch next to the inlet (I = on, O = off) must be on.', why: 'ALWAYS switch off and unplug it before opening the case: the PSU can still hold dangerous power.' },
  monCord: { what: 'The monitor power cable.', conn: 'Wall socket to the monitor.', why: 'The monitor is powered separately from the PC.' },
  kbd: { what: 'The keyboard: lets you type commands and text.', conn: 'USB plug into a port on the PC rear I/O panel (on the motherboard).', why: 'Without input devices the PC runs but you cannot use or set it up.' },
  mouse: { what: 'The mouse: lets you point and click.', conn: 'USB plug into a port on the PC rear I/O panel.', why: 'Pairs with the keyboard so you can control the PC.' }
};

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

P({ id: 'mon-hd', cat: 'monitor', name: 'Monitor', sub: '1080p display', tag: 'MON', price: 110, spec: {},
  info: 'Shows the picture. A monitor needs its own power and a video cable to the PC. No cable or the wrong port means "No Signal".' });
P({ id: 'cab-hdmi', cat: 'video', name: 'HDMI Cable', sub: 'Monitor to PC', tag: 'HDMI', price: 8, spec: {},
  info: 'Carries the picture to the monitor. If the PC has a graphics card, plug into the CARD (the motherboard port is not used). With no graphics card, use the motherboard port.' });
P({ id: 'cab-pc-cord', cat: 'pcCord', name: 'PC Power Cord', sub: 'PSU to wall socket', tag: 'AC', price: 6, spec: {},
  info: 'The mains cable from the wall socket to the PSU. ALWAYS switch the PC off and unplug this before opening the case: the PSU can still hold power.' });
P({ id: 'cab-mon-cord', cat: 'monCord', name: 'Monitor Power Cable', sub: 'Monitor to wall socket', tag: 'AC', price: 6, spec: {},
  info: 'Powers the monitor. Without it the screen stays black with no standby light, even if the PC works.' });
[1, 2, 3, 4].forEach(n => P({ id: 'fan-' + n, cat: 'fan', name: '120 mm Case Fan', sub: '120 mm / RGB', tag: '120mm', price: 10, spec: {},
  info: 'Case fans move air through the PC: the front fan pulls cool air IN and the rear fan pushes hot air OUT. It screws to the case and plugs into a motherboard fan header (done for you). Without airflow heat builds up inside.' }));
P({ id: 'kbd-1', cat: 'kbd', name: 'USB Keyboard', sub: 'Plugs into the PC', tag: 'KB', price: 15, spec: {}, info: 'Lets you type. It plugs into a USB port on the back of the motherboard, so the board must be installed first.' });
P({ id: 'mouse-1', cat: 'mouse', name: 'USB Mouse', sub: 'Plugs into the PC', tag: 'MS', price: 8, spec: {}, info: 'Lets you point and click. It plugs into a USB port on the back of the motherboard.' });
PARTS['case-atx'].spec.psuVent = 'bottom'; PARTS['case-matx'].spec.psuVent = 'bottom'; PARTS['case-itx'].spec.psuVent = 'none';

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
  ram1:      { cat: 'ram', label: 'RAM', loc: { x: 244, y: 40, w: 14, h: 130 }, req: ['mobo'] },
  ram2:      { cat: 'ram', label: 'RAM', loc: { x: 276, y: 40, w: 14, h: 130 }, req: ['mobo'] },
  m2:        { cat: 'm2', label: 'M.2', loc: { x: 70, y: 195, w: 100, h: 22 }, req: ['mobo'] },
  gpu:       { cat: 'gpu', label: 'GPU SLOT', loc: { x: 15, y: 250, w: 300, h: 48 }, req: ['mobo'] },
  atx:       { cat: 'atx', label: '24-PIN', loc: { x: 302, y: 175, w: 22, h: 64 }, req: ['mobo', 'psu'] },
  cpuPwr:    { cat: 'cpuPwr', label: 'CPU PWR', loc: { x: 90, y: 8, w: 70, h: 16 }, req: ['mobo', 'psu'] },
  pcie:      { cat: 'pcie', label: 'PCIe PWR', loc: { x: 240, y: 304, w: 70, h: 16 }, req: ['gpu', 'psu'] },
  monitor:   { cat: 'monitor', label: 'MONITOR', abs: { x: 600, y: 215, w: 150, h: 105 }, req: [] },
  videoGpu:  { cat: 'video', label: 'HDMI', abs: { x: 36, y: 300, w: 30, h: 22 }, req: ['monitor', 'gpu'] },
  videoMobo: { cat: 'video', label: 'HDMI', abs: { x: 36, y: 206, w: 30, h: 22 }, req: ['monitor', 'mobo'] },
  fan1:      { cat: 'fan', label: 'REAR FAN', abs: { x: 70, y: 40, w: 84, h: 84 }, req: ['case'] },
  fan2:      { cat: 'fan', label: 'FRONT FAN', abs: { x: 706, y: 340, w: 60, h: 60 }, req: ['case'] },
  fan3:      { cat: 'fan', label: 'FRONT FAN', abs: { x: 706, y: 410, w: 60, h: 60 }, req: ['case'] },
  fan4:      { cat: 'fan', label: 'FRONT FAN', abs: { x: 706, y: 480, w: 60, h: 60 }, req: ['case'] },
  kbd:       { cat: 'kbd', label: 'KEYBOARD', abs: { x: 575, y: 420, w: 120, h: 40 }, req: ['mobo'] },
  mouse:     { cat: 'mouse', label: 'MOUSE', abs: { x: 620, y: 470, w: 34, h: 48 }, req: ['mobo'] },
  pcCord:    { cat: 'pcCord', label: 'AC IN', abs: { x: 314, y: 522, w: 38, h: 26 }, req: ['psu'] },
  monCord:   { cat: 'monCord', label: 'AC IN', abs: { x: 612, y: 326, w: 46, h: 20 }, req: ['monitor'] }
};
const SLOT_ORDER = ['case', 'psu', 'sata', 'mobo', 'sataCable', 'cpu', 'ram1', 'ram2', 'm2', 'gpu', 'atx', 'cpuPwr', 'pcie', 'cooler', 'fan1', 'fan2', 'fan3', 'fan4', 'monitor', 'videoGpu', 'videoMobo', 'pcCord', 'monCord', 'kbd', 'mouse'];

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
    case 'video': if (slotId === 'videoMobo' && slots.gpu) return 'The motherboard video port is switched off when a graphics card is installed. Use the HDMI port on the graphics card instead.'; break;
    case 'ram': if (p.spec.type !== mb.spec.ram) return `Wrong memory type! The board uses ${mb.spec.ram} but this stick is ${p.spec.type}. The notch is in a different spot.`; break;
    case 'psu': if (cs.spec.psuFF && !cs.spec.psuFF.includes(p.spec.ff || 'ATX')) return `This ${p.spec.ff || 'ATX'} power supply does not fit: the ${cs.name} only takes ${cs.spec.psuFF.join(' / ')} PSUs.`; break;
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


/* ---- Manual assembly state: screws, PSU-end plugs, thermal paste, PSU fan direction ---- */
const LOCKS = ['cpu', 'ram1', 'ram2'];                               // CPU socket lever, RAM clips
const TURNS = 3;                                                   // turns needed to fully tighten one screw
const WALL_SLOTS = ['pcCord', 'monCord'];                           // cords that plug into the wall socket
const OUTLET_PANEL = { x: 385, y: 490, w: 195, h: 72 };
function outletRect(c) { return c === 'pcCord' ? { x: 400, y: 510, w: 70, h: 40 } : { x: 490, y: 510, w: 70, h: 40 }; }
const SCREWS = { mobo: 4, psu: 4, gpu: 2, m2: 1, sata: 2, cooler: 4, fan1: 2, fan2: 2, fan3: 2, fan4: 2 };
const VIDEO_SLOTS = ['videoGpu', 'videoMobo'];                       // HDMI cables whose far end plugs into the monitor
const USB_SLOTS = ['kbd', 'mouse'];                                   // devices whose USB plug goes into the rear I/O panel
function usbRect(k) { return k === 'kbd' ? { x: 36, y: 152, w: 30, h: 20 } : { x: 36, y: 178, w: 30, h: 20 }; }
function vportRect() { return { x: 668, y: 326, w: 46, h: 20 }; }
const PASTE_MIN = 25, PASTE_MAX = 80;
function psuSwRect() { return { x: 314, y: 494, w: 38, h: 22 }; }                                // thermal paste amount (0-100): below = air gaps, above = oozes out
const PORT_SLOTS = ['cpuPwr', 'atx', 'pcie', 'sataCable'];          // cables that also plug into the PSU
function portRect(k, slots) {
  const r = slotRect('psu', slots), i = PORT_SLOTS.indexOf(k);
  return { x: r.x + 95 + i * 39, y: r.y + r.h - 26, w: 34, h: 18 };
}
function psuNeed(slots) { const cs = slots.case && PARTS[slots.case]; return cs && cs.spec.psuVent === 'none' ? 'up' : 'down'; }
function fullCtx(slots) {
  const plugs = {}, screws = {};
  PORT_SLOTS.forEach(k => { if (slots[k]) plugs[k] = true; });
  Object.keys(SCREWS).forEach(k => { if (slots[k]) screws[k] = SCREWS[k]; });
  return { plugs, screws, pasted: !!slots.cpu, paste: slots.cpu ? 50 : 0, vplug: { videoGpu: !!slots.videoGpu, videoMobo: !!slots.videoMobo }, usb: { kbd: !!slots.kbd, mouse: !!slots.mouse }, panel: true, psuSw: true, orient: { psu: psuNeed(slots) }, mains: { pcCord: !!slots.pcCord, monCord: !!slots.monCord }, locks: { cpu: !!slots.cpu, ram1: !!slots.ram1, ram2: !!slots.ram2 } };
}
const allScrewed = (slots, screws) => Object.keys(SCREWS).every(k => !slots[k] || (screws[k] || 0) >= SCREWS[k]);
const allPlugged = (slots, plugs) => PORT_SLOTS.every(k => !slots[k] || plugs[k]);

/* Power-on self test. ctx = { plugs, screws, pasted, orient } (defaults to a fully assembled machine). */
function diagnose(slots, ctx) {
  ctx = ctx || fullCtx(slots);
  const g = k => slots[k] && PARTS[slots[k]], plugs = ctx.plugs || {}, screws = ctx.screws || {};
  const wired = k => slots[k] && plugs[k], half = k => slots[k] && !plugs[k];
  const checks = [], add = (n, ok, t, m, beeps) => checks.push({ n, ok, t, m, beeps });
  const out = (d, power) => Object.assign(d, { power });
  if (!g('case') || !g('mobo')) {
    add('Case & motherboard', false, 'Nothing to power on', 'You need at least a case with a motherboard installed. Start there!', 1);
    return out({ ok: false, checks, warns: [] }, 'off');
  }
  add('Case & motherboard', true);
  const loose = Object.keys(SCREWS).filter(k => slots[k] && (screws[k] || 0) < SCREWS[k]);
  if (loose.length) add('Mounting', false, 'Parts not screwed down', `These are loose: ${loose.map(k => CATS[SLOTS[k].cat]).join(', ')}. A loose motherboard can short-circuit on the metal case, a loose PSU or card can vibrate out of place, and a loose cooler cannot touch the CPU properly. Use the 🪛 tool to tighten every screw.`, 1);
  else add('Mounting', true);
  const mains = ctx.mains || {}, psu = g('psu');
  if (!psu) add('Power supply', false, 'No power supply', 'Nothing happens at all - no lights, no fans. Every PC needs a PSU.', 1);
  else if (!slots.pcCord) add('Power supply', false, 'No power cord', 'The PSU is not connected to the wall, so there is no electricity at all. Fit the PC power cord to the PSU, then plug it into a wall socket.', 1);
  else if (ctx.psuSw === false) add('Power supply', false, 'PSU switch is off', 'The rocker switch on the back of the PSU (next to the power inlet) is set to O = off. Turn the PC round, flip it to I = on and try again.', 1)
  else if (!mains.pcCord) add('Power supply', false, 'Not plugged into the wall', 'The power cord is on the PSU but its other end is not in the wall socket. Drag the cord to the glowing socket.', 1);
  else if (!slots.atx) add('Power supply', false, 'Motherboard has no power', 'The 24-pin ATX cable is not connected, so the motherboard gets no electricity. No lights, no fans.', 1);
  else if (half('atx')) add('Power supply', false, '24-pin cable only half connected', 'The 24-pin cable is on the motherboard but its other end is not plugged into the PSU. Tap the glowing port on the PSU.', 1);
  else add('Power supply', true);
  const c = g('cpu');
  if (!c) add('Processor', false, 'No CPU detected', 'The motherboard cannot start without a processor. Expect fans to spin but no picture and a long beep.', 2);
  else if (!(ctx.locks || {}).cpu) add('Processor', false, 'CPU not locked in', 'The socket lever is still up, so the CPU is only resting in the socket and its pins are not making contact. Press the lever down and hook it under the clip.', 2)
  else if (!slots.cpuPwr) add('Processor', false, 'CPU has no power', 'The CPU power cable (8-pin) is missing. The board powers up but will not start.', 2);
  else if (half('cpuPwr')) add('Processor', false, 'CPU power cable only half connected', 'The CPU cable is on the board but not plugged into the PSU.', 2);
  else add('Processor', true);
  const cl = g('cooler');
  if (c) {
    if (!cl) add('Cooling', false, 'No CPU cooler - overheating!', 'Without a cooler the CPU hits its temperature limit in seconds and the PC shuts itself off to avoid damage.', 3);
    else if (!ctx.pasted) add('Cooling', false, 'No thermal paste', 'Without thermal paste there are tiny air gaps between CPU and cooler, so heat cannot escape. Remove the cooler, apply paste with the 🧴 tool, then refit it.', 3);
    else if (ctx.paste != null && ctx.paste < PASTE_MIN) add('Cooling', false, 'Not enough thermal paste', 'Only a thin smear of paste was used, so there are still air gaps and heat cannot escape. Wipe it off and apply a pea-sized amount (hold the paste tool until the gauge is in the green zone).', 3);
    else if (ctx.paste != null && ctx.paste > PASTE_MAX) add('Cooling', false, 'Too much thermal paste', 'Too much paste squeezes out from under the cooler, insulates instead of conducts and can spill onto the socket. Wipe it off and use a pea-sized amount.', 3);
    else if (cl.spec.tdpMax < c.spec.tdp) add('Cooling', false, 'Cooler too weak - overheating', `The CPU makes ${c.spec.tdp} W of heat but this cooler only handles ${cl.spec.tdpMax} W. The PC throttles and then shuts down.${slots.case && PARTS[slots.case].spec.coolerMax < 154 ? ` Your case only fits coolers up to ${PARTS[slots.case].spec.coolerMax} mm, and no cooler that short can handle ${c.spec.tdp} W - choose a cooler-running (65 W) CPU or a bigger case.` : ' Swap in a stronger cooler (check its W rating in the tray).'}`, 3);
    else add('Cooling', true);
  } else add('Cooling', null);
  const rams = ['ram1', 'ram2'].filter(k => slots[k]).length;
  if (!rams) add('Memory', false, 'No RAM detected', 'The PC needs memory to start. Repeating beeps are the classic "no RAM" signal.', 4);
  else if (['ram1', 'ram2'].some(k => slots[k] && !(ctx.locks || {})[k])) add('Memory', false, 'RAM not seated', 'A memory stick is only resting in its slot. Push it down firmly until the clips at both ends click shut.', 4);
  else add('Memory', true);
  const gp = g('gpu'), mon = g('monitor');
  if (gp && gp.spec.cable && !slots.pcie) add('Display', false, 'Graphics card has no power', 'The graphics card needs its PCIe power cable. Without it there is no picture.', 5);
  else if (gp && gp.spec.cable && half('pcie')) add('Display', false, 'Graphics card power only half connected', 'The PCIe cable is on the card but not plugged into the PSU.', 5);
  else if (!gp && !(c && c.spec.igpu)) add('Display', false, 'No display output', 'This CPU has no built-in graphics and no graphics card is installed, so there is nothing to send a picture to the monitor.', 5);
  else if (!mon) add('Display', false, 'No monitor', 'Nothing is connected to show the picture. Add a monitor.', 5);
  else if (!slots.monCord) add('Display', false, 'Monitor has no power cable', 'The screen is completely dark with no standby light: it has no power cable.', 5);
  else if (!mains.monCord) add('Display', false, 'Monitor not plugged in', 'The monitor power cable is not in the wall socket, so the screen stays dark.', 5);
  else if (!slots.videoGpu && !slots.videoMobo) add('Display', false, 'Monitor not connected', 'The monitor has no video cable to the PC, so it says "No Signal".', 5);
  else if (ctx.vplug && VIDEO_SLOTS.some(k => slots[k] && !ctx.vplug[k])) add('Display', false, 'Video cable only half connected', 'The HDMI cable is in the PC but its other end is not plugged into the monitor. Drag the cable end to the HDMI port on the monitor.', 5);
  else if (gp && !slots.videoGpu) add('Display', false, 'Cable in the wrong port', 'With a graphics card installed the picture comes out of the CARD. The motherboard video port is disabled or unused, so the monitor says "No Signal". Move the cable to the graphics card.', 5);
  else if (!gp && slots.videoGpu) add('Display', false, 'Cable in the wrong port', 'There is no graphics card. Use the motherboard video port.', 5);
  else add('Display', true);
  if (!g('m2') && !g('sata')) add('Storage', false, 'No bootable drive', 'There is nowhere to load an operating system from. Install an SSD.', 1);
  else if (g('sata') && !g('m2') && !slots.sataCable) add('Storage', false, 'SATA drive not connected', 'The SATA drive has no data/power cable, so the PC cannot see it.', 1);
  else if (g('sata') && !g('m2') && half('sataCable')) add('Storage', false, 'SATA cable only half connected', 'The SATA cable is on the drive but not plugged into the PSU, so the drive has no power.', 1);
  else add('Storage', true);
  const draw = powerDraw(slots), warns = [];
  if (psu) {
    const wrongFan = (ctx.orient && ctx.orient.psu || 'down') !== psuNeed(slots);
    if (psu.spec.watts < draw) add('Power budget', false, 'PSU overloaded', `Your parts can draw about ${draw} W but the PSU only supplies ${psu.spec.watts} W. The PC will crash or shut off under load.`, 2);
    else if (wrongFan && draw > psu.spec.watts * .6) add('Power budget', false, 'PSU overheating', `The PSU fan faces the wrong way for this case (it should face ${psuNeed(slots).toUpperCase()}), so it sucks in hot air and trips its protection under load. Use the 🔄 tool to flip it.`, 2);
    else { add('Power budget', true); if (wrongFan) warns.push(`The PSU fan faces the wrong way (should face ${psuNeed(slots)}). It will run hot. Flip it with the 🔄 tool.`); }
  } else add('Power budget', null);
  const nf = ['fan1', 'fan2', 'fan3', 'fan4'].filter(k => slots[k]).length;
  if (!nf) warns.push('No case fans: air does not flow through the case, so the parts run hot. Fit a front (intake) and rear (exhaust) fan.');
  else if (nf === 1) warns.push('Only one case fan: add a front intake and a rear exhaust fan for proper airflow.');
  if (!slots.kbd || !slots.mouse) warns.push('No keyboard or mouse: the PC would boot but you could not use it.');
  else if (ctx.usb && (!ctx.usb.kbd || !ctx.usb.mouse)) warns.push('The keyboard or mouse is not plugged into the PC rear I/O panel, so it will not work.');
  if (ctx.panel === false) warns.push('The side panel is off: dust gets in and the fans cannot channel air properly. Close it when you are done.');
  if (rams === 1) warns.push('Only one RAM stick: it works, but two sticks give faster dual-channel memory.');
  if (psu && psu.spec.watts >= draw && psu.spec.watts < draw * 1.2) warns.push(`PSU headroom is slim (${psu.spec.watts} W for ~${draw} W). Aim for about 20% spare.`);
  const ok = checks.every(x => x.ok !== false);
  return out({ ok, checks, warns, draw }, ok ? 'on' : (psu && slots.pcCord && mains.pcCord && wired('atx') ? 'partial' : 'off'));
}

/* ---- Real-world catalogue: real product names, approximate specs and prices (teaching use; verify before buying) ---- */
function rpart(o) { o.real = true; P(o); }
[ // id, name, socket, cores, tdp, igpu, price, tag, note
  ['r-cpu-5600', 'AMD Ryzen 5 5600', 'AM4', 6, 65, false, 130, 'R5 5600', 'A popular budget gaming CPU.'],
  ['r-cpu-5600g', 'AMD Ryzen 5 5600G', 'AM4', 6, 65, true, 140, 'R5 5600G', 'The "G" means built-in graphics, great for PCs with no graphics card.'],
  ['r-cpu-5800x', 'AMD Ryzen 7 5800X', 'AM4', 8, 105, false, 200, 'R7 5800X', 'Eight cores, runs hot - ships without a cooler.'],
  ['r-cpu-7600', 'AMD Ryzen 5 7600', 'AM5', 6, 65, true, 210, 'R5 7600', 'Newer AM5 platform: needs a DDR5 motherboard.'],
  ['r-cpu-7700x', 'AMD Ryzen 7 7700X', 'AM5', 8, 105, true, 300, 'R7 7700X', 'Fast 8-core on AM5 - needs DDR5 and a good cooler.'],
  ['r-cpu-12100', 'Intel Core i3-12100', 'LGA1700', 4, 60, true, 110, 'i3-12100', 'Budget 4-core with built-in graphics.'],
  ['r-cpu-12400f', 'Intel Core i5-12400F', 'LGA1700', 6, 65, false, 140, 'i5-12400F', 'The "F" means NO built-in graphics - a graphics card is required.'],
  ['r-cpu-13700k', 'Intel Core i7-13700K', 'LGA1700', 16, 125, true, 380, 'i7-13700K', 'The "K" means unlocked and very hot. Needs a strong cooler and a big PSU.']
].forEach(([id, name, socket, cores, tdp, igpu, price, tag, note]) => rpart({ id, cat: 'cpu', name, price, tag,
  sub: `${socket} / ${cores} cores / ${tdp} W${igpu ? ' / iGPU' : ''} / ≈$${price}`, spec: { socket, cores, tdp, igpu },
  info: `${note} Socket ${socket}. ${igpu ? 'Has integrated graphics.' : 'No integrated graphics.'}` }));
[ // id, name, socket, ram, ff, price, tag, note
  ['r-mb-b450m', 'B450 Motherboard', 'AM4', 'DDR4', 'mATX', 80, 'B450·AM4', 'Older AM4 board in a compact micro-ATX size.'],
  ['r-mb-b550', 'B550 Motherboard', 'AM4', 'DDR4', 'ATX', 120, 'B550·AM4', 'Full-size AM4 board using DDR4.'],
  ['r-mb-b650', 'B650 Motherboard', 'AM5', 'DDR5', 'ATX', 170, 'B650·AM5', 'AM5 board - DDR5 memory only.'],
  ['r-mb-b650i', 'B650 Mini-ITX Motherboard', 'AM5', 'DDR5', 'ITX', 210, 'B650I·AM5', 'Tiny AM5 board for small cases.'],
  ['r-mb-h610', 'H610 Motherboard (DDR4)', 'LGA1700', 'DDR4', 'mATX', 80, 'H610·1700', 'Cheap micro-ATX board for Intel 12th/13th gen.'],
  ['r-mb-b660', 'B660 Motherboard (DDR4)', 'LGA1700', 'DDR4', 'ATX', 120, 'B660·1700', 'LGA1700 boards come in DDR4 AND DDR5 versions - always check which one!'],
  ['r-mb-z690', 'Z690 Motherboard (DDR5)', 'LGA1700', 'DDR5', 'ATX', 220, 'Z690·1700', 'High-end LGA1700 board, this version uses DDR5.'],
  ['r-mb-b760i', 'B760 Mini-ITX Motherboard (DDR5)', 'LGA1700', 'DDR5', 'ITX', 190, 'B760I·1700', 'Tiny LGA1700 board using DDR5.']
].forEach(([id, name, socket, ram, ff, price, tag, note]) => rpart({ id, cat: 'mobo', name, price, tag, sub: `${socket} / ${ram} / ${ff} / ≈$${price}`, spec: { socket, ram, ff }, info: `${note} Socket ${socket}, ${ram}, ${ff}.` }));
[ // id, name, sockets, height, tdpMax, price, tag, note
  ['r-cl-wraith', 'Stock Cooler (AMD style)', ['AM4', 'AM5'], 54, 65, 20, 'AMD stock', 'Small bundled cooler. Fine for 65 W CPUs only. AMD sockets only.'],
  ['r-cl-intel', 'Stock Cooler (Intel style)', ['LGA1700'], 55, 65, 15, 'Intel stock', 'Small bundled cooler for 65 W Intel CPUs. LGA1700 only.'],
  ['r-cl-low', 'Low-Profile Cooler', ['AM4', 'AM5', 'LGA1700'], 37, 65, 45, 'Low-prof', 'Only 37 mm tall - fits tiny cases, handles 65 W.'],
  ['r-cl-tower', 'Tower Air Cooler 120 mm', ['AM4', 'AM5', 'LGA1700'], 154, 150, 35, 'Tower 120', 'The classic upgrade cooler. 154 mm tall.'],
  ['r-cl-dual', 'Dual-Tower Air Cooler', ['AM4', 'AM5', 'LGA1700'], 165, 220, 90, 'Dual tower', 'Huge cooler for hot CPUs, 165 mm tall - check the case!']
].forEach(([id, name, sockets, height, tdpMax, price, tag, note]) => rpart({ id, cat: 'cooler', name, price, tag, sub: `${sockets.join('/')} / ${height} mm / ${tdpMax} W / ≈$${price}`, spec: { sockets, height, tdpMax }, info: `${note} Cools up to ${tdpMax} W.` }));
[['d4', 'DDR4', 8, 20, 'DDR4-3200'], ['d5', 'DDR5', 16, 45, 'DDR5-5600']].forEach(([k, type, gb, price, speed]) => [1, 2].forEach(n =>
  rpart({ id: `r-ram-${k}-${n}`, cat: 'ram', name: `${gb} GB ${speed}`, price, tag: type, sub: `${type} / ≈$${price}`, spec: { type, gb },
    info: `${gb} GB ${speed} memory stick. ${type} only fits ${type} motherboards.` })));
[ // id, name, len, power, cable, tier, price, tag, note
  ['r-gpu-1650', 'GeForce GTX 1650', 170, 75, false, 1, 150, 'GTX 1650', 'Entry card. Powered entirely by the slot.'],
  ['r-gpu-6600', 'Radeon RX 6600', 190, 132, true, 2, 200, 'RX 6600', 'Solid 1080p card.'],
  ['r-gpu-3060', 'GeForce RTX 3060', 242, 170, true, 3, 280, 'RTX 3060', 'Popular 1080p/1440p card.'],
  ['r-gpu-4070', 'GeForce RTX 4070', 244, 200, true, 4, 550, 'RTX 4070', 'Fast 1440p card.'],
  ['r-gpu-4080', 'GeForce RTX 4080', 310, 320, true, 5, 1000, 'RTX 4080', 'Enthusiast card: long, hot and hungry.']
].forEach(([id, name, len, power, cable, tier, price, tag, note]) => rpart({ id, cat: 'gpu', name, price, tag, sub: `${len} mm / ${power} W / ≈$${price}`, spec: { len, power, cable, tier }, info: `${note} About ${len} mm long (varies by model) and ${power} W.` }));
rpart({ id: 'r-m2-1tb', cat: 'm2', name: 'NVMe SSD 1 TB', sub: 'M.2 / ≈$60', tag: 'NVMe 1TB', price: 60, spec: {}, info: 'Fast M.2 drive that screws straight onto the board.' });
rpart({ id: 'r-sata-ssd', cat: 'sata', name: 'SATA SSD 1 TB', sub: '2.5" / ≈$55', tag: 'SATA SSD', price: 55, spec: {}, info: 'A 2.5-inch SSD. Needs a SATA cable.' });
rpart({ id: 'r-sata-hdd', cat: 'sata', name: 'Hard Drive 2 TB', sub: '3.5" / ≈$50', tag: 'HDD 2TB', price: 50, spec: {}, info: 'Spinning hard drive: cheap storage but slow. Needs a SATA cable.' });
[[450, 'ATX', 45, 'Bronze'], [550, 'ATX', 55, 'Bronze'], [650, 'ATX', 80, 'Gold'], [750, 'ATX', 90, 'Gold'], [850, 'ATX', 120, 'Gold'], [650, 'SFX', 110, 'Gold'], [750, 'SFX', 135, 'Gold']]
  .forEach(([w, ff, price, tier]) => rpart({ id: `r-psu-${ff.toLowerCase()}-${w}`, cat: 'psu', name: `${w} W ${ff} Power Supply`, price, tag: `${w}W ${ff}`, sub: `${ff} / 80+ ${tier} / ≈$${price}`, spec: { watts: w, ff },
    info: `${w} W, 80+ ${tier} efficiency. ${ff === 'SFX' ? 'SFX is a smaller size used in compact cases.' : 'Standard ATX size.'}` }));
[ // id, name, supports, gpuMax, coolerMax, psuFF, vent, price, tag, note
  ['r-case-full', 'Full-Tower Case', ['ATX', 'mATX', 'ITX'], 450, 185, ['ATX', 'SFX'], 'bottom', 140, 'Full tower', 'Huge case: long GPUs and tall coolers fit.'],
  ['r-case-mid', 'Mid-Tower Case', ['ATX', 'mATX', 'ITX'], 360, 165, ['ATX', 'SFX'], 'bottom', 80, 'Mid tower', 'The everyday choice.'],
  ['r-case-micro', 'Micro-ATX Case', ['mATX', 'ITX'], 330, 155, ['ATX', 'SFX'], 'bottom', 60, 'mATX case', 'Smaller case. No full ATX boards.'],
  ['r-case-sff', 'Small-Form-Factor Case', ['ITX'], 280, 60, ['SFX'], 'none', 110, 'SFF case', 'Tiny case: ITX board, SFX PSU, 60 mm cooler, 280 mm GPU. The PSU fan faces up.']
].forEach(([id, name, supports, gpuMax, coolerMax, psuFF, psuVent, price, tag, note]) => rpart({ id, cat: 'case', name, price, tag, sub: `${supports.join('/')} / GPU ${gpuMax} mm / ≈$${price}`,
  spec: { supports, gpuMax, coolerMax, psuFF, psuVent }, info: `${note} Max GPU ${gpuMax} mm, max cooler ${coolerMax} mm, takes ${psuFF.join('/')} PSUs.${psuVent === 'none' ? '' : ' PSU fan faces down (floor vent).'}` }));

/* ---- Levels ---- */
const FULL_A = { fan1: 'fan-1', fan2: 'fan-2', kbd: 'kbd-1', mouse: 'mouse-1', case: 'case-atx', mobo: 'mb-a4-atx', psu: 'psu-650', cpu: 'cpu-a4', cooler: 'cool-stock', ram1: 'ram-d4-1', ram2: 'ram-d4-2', m2: 'm2-500', gpu: 'gpu-mid', atx: 'cab-atx', cpuPwr: 'cab-cpu', pcie: 'cab-pcie', monitor: 'mon-hd', videoGpu: 'cab-hdmi', pcCord: 'cab-pc-cord', monCord: 'cab-mon-cord' };
const FULL_B = { fan1: 'fan-1', fan2: 'fan-2', kbd: 'kbd-1', mouse: 'mouse-1', case: 'case-atx', mobo: 'mb-b5-atx', psu: 'psu-850', cpu: 'cpu-b8', cooler: 'cool-tower', ram1: 'ram-d5-1', ram2: 'ram-d5-2', m2: 'm2-500', gpu: 'gpu-high', atx: 'cab-atx', cpuPwr: 'cab-cpu', pcie: 'cab-pcie', monitor: 'mon-hd', videoGpu: 'cab-hdmi', pcCord: 'cab-pc-cord', monCord: 'cab-mon-cord' };
const R_FULL_A = { fan1: 'fan-1', fan2: 'fan-2', kbd: 'kbd-1', mouse: 'mouse-1', case: 'r-case-mid', mobo: 'r-mb-b660', psu: 'r-psu-atx-650', cpu: 'r-cpu-12400f', cooler: 'r-cl-tower', ram1: 'r-ram-d4-1', ram2: 'r-ram-d4-2', m2: 'r-m2-1tb', gpu: 'r-gpu-3060', atx: 'cab-atx', cpuPwr: 'cab-cpu', pcie: 'cab-pcie', monitor: 'mon-hd', videoGpu: 'cab-hdmi', pcCord: 'cab-pc-cord', monCord: 'cab-mon-cord' };
const R_FULL_B = { fan1: 'fan-1', fan2: 'fan-2', kbd: 'kbd-1', mouse: 'mouse-1', case: 'r-case-full', mobo: 'r-mb-z690', psu: 'r-psu-atx-850', cpu: 'r-cpu-13700k', cooler: 'r-cl-dual', ram1: 'r-ram-d5-1', ram2: 'r-ram-d5-2', m2: 'r-m2-1tb', gpu: 'r-gpu-4080', atx: 'cab-atx', cpuPwr: 'cab-cpu', pcie: 'cab-pcie', monitor: 'mon-hd', videoGpu: 'cab-hdmi', pcCord: 'cab-pc-cord', monCord: 'cab-mon-cord' };
const GENERIC_ALL = () => Object.keys(PARTS).filter(id => !PARTS[id].real);
const BASIC_POOL = ['case-atx', 'mb-a4-atx', 'psu-650', 'cpu-a4', 'cool-stock', 'ram-d4-1', 'ram-d4-2', 'm2-500', 'gpu-mid', 'cab-atx', 'cab-cpu', 'cab-pcie', 'mon-hd', 'cab-hdmi', 'cab-pc-cord', 'cab-mon-cord', 'fan-1', 'fan-2', 'fan-3', 'fan-4', 'kbd-1', 'mouse-1'];
const DEFAULT_GUIDE = ['case', 'psu', 'mobo', 'cpu', 'cooler', 'fan1', 'fan2', 'ram1', 'ram2', 'm2', 'gpu', 'atx', 'cpuPwr', 'pcie', 'monitor', 'video', 'pcCord', 'monCord', 'kbd', 'mouse'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const without = (o, ...ks) => { const r = { ...o }; ks.forEach(k => delete r[k]); return r; };
const spent = s => Object.values(s).reduce((t, id) => t + (PARTS[id].price || 0), 0);
const ramGB = s => ['ram1', 'ram2'].reduce((t, k) => t + (s[k] ? PARTS[s[k]].spec.gb : 0), 0);
const realIds = pred => Object.keys(PARTS).filter(id => PARTS[id].real && pred(PARTS[id]));
const EXTRAS = ['fan-1', 'fan-2', 'fan-3', 'fan-4', 'kbd-1', 'mouse-1', 'cab-atx', 'cab-cpu', 'cab-pcie', 'cab-sata', 'mon-hd', 'cab-hdmi', 'cab-pc-cord', 'cab-mon-cord'];
const atxOnly = p => !(p.cat === 'case' && p.spec.psuVent === 'none') && !(p.cat === 'psu' && p.spec.ff === 'SFX');

const DEFAULT_REQ = (slots, st) => [
  { t: 'Case + motherboard installed', ok: !!(slots.case && slots.mobo) },
  { t: 'CPU + thermal paste + cooler', ok: !!(slots.cpu && slots.cooler && st.pasted) },
  { t: 'Memory + storage installed', ok: !!((slots.ram1 || slots.ram2) && (slots.m2 || slots.sata)) },
  { t: 'CPU lever and RAM clips locked', ok: LOCKS.every(k => !slots[k] || (st.locks || {})[k]) && !!(slots.cpu && (slots.ram1 || slots.ram2)) },
  { t: 'PSU installed and cables plugged in at both ends', ok: !!(slots.psu && slots.atx && slots.cpuPwr) && allPlugged(slots, st.plugs) },
  { t: 'All parts screwed down', ok: Object.keys(slots).length > 1 && allScrewed(slots, st.screws) },
  { t: 'Monitor connected (video + power cable, both ends plugged in)', ok: !!(slots.monitor && (slots.videoGpu || slots.videoMobo) && slots.monCord && VIDEO_SLOTS.every(k => !slots[k] || (st.vplug || {})[k])) },
  { t: 'Case fans fitted (2 or more)', ok: ['fan1', 'fan2', 'fan3', 'fan4'].filter(k => slots[k]).length >= 2 },
  { t: 'Keyboard and mouse fitted and plugged into the I/O panel', ok: !!(slots.kbd && slots.mouse && (st.usb || {}).kbd && (st.usb || {}).mouse) },
  { t: 'Side panel closed', ok: !!st.panel },
  { t: 'PSU power switch flipped to I (on)', ok: st.psuSw !== false },
  { t: 'PC and monitor plugged into the wall socket', ok: !!(slots.pcCord && st.mains.pcCord && slots.monCord && st.mains.monCord) },
  { t: 'PC boots (press Power On)', ok: st.booted }
];
const BOOT_ONLY = (slots, st) => [{ t: 'PC boots (press Power On)', ok: st.booted }];
const bootItem = st => ({ t: 'PC boots (press Power On)', ok: st.booted });

const LEVELS = [
  { id: 1, icon: '🔰', title: 'Meet the Parts', mode: 'build', guided: true, par: 720, desc: 'Guided build. Follow the glowing steps: screws, thermal paste, cables and monitor included.',
    setup: () => ({ pool: GENERIC_ALL() }), req: DEFAULT_REQ, guide: DEFAULT_GUIDE },
  { id: 2, icon: '🛠️', title: 'Solo Build', mode: 'build', par: 540, after: 1, desc: 'Same parts, no guide. Build a working PC as fast as you can.',
    setup: () => ({ pool: GENERIC_ALL() }), req: DEFAULT_REQ, guide: DEFAULT_GUIDE },
  { id: 3, icon: '🔍', title: 'Missing in Action', mode: 'fix', par: 240, after: 2, desc: 'A finished PC is missing parts. Power it on, read the symptoms, and fix it.',
    setup: () => {
      const picks = ['cooler', 'ram1', 'ram2', 'cpuPwr', 'atx', 'm2', 'pcie', 'videoGpu', 'pcCord', 'monCord'].sort(() => Math.random() - .5).slice(0, 2);
      return { pre: without(FULL_A, ...picks), pool: picks.map(k => FULL_A[k]) };
    }, req: BOOT_ONLY },
  { id: 4, icon: '🧩', title: 'Match the Brief', mode: 'build', par: 720, after: 3, guide: DEFAULT_GUIDE,
    desc: 'Many look-alike parts. Pick ones that fit together and meet the customer\'s brief.',
    setup: () => ({ pool: GENERIC_ALL() }),
    brief: 'Customer brief: a fast gaming PC with a Socket B CPU, DDR5 memory, a dedicated graphics card and a PSU of at least 650 W.',
    req: (s, st) => {
      const g = k => s[k] && PARTS[s[k]];
      return [
        { t: 'CPU is Socket B', ok: !!(g('cpu') && g('cpu').spec.socket === 'B') },
        { t: 'DDR5 memory installed', ok: ['ram1', 'ram2'].some(k => g(k) && g(k).spec.type === 'DDR5') },
        { t: 'Dedicated graphics card', ok: !!g('gpu') },
        { t: 'PSU is 650 W or more', ok: !!(g('psu') && g('psu').spec.watts >= 650) },
        bootItem(st)];
    } },
  { id: 5, icon: '📦', title: 'Tiny Titan', mode: 'build', par: 720, after: 4, guide: DEFAULT_GUIDE,
    desc: 'Squeeze a powerful PC into a mini case. Length, height and size all matter.',
    setup: () => ({ pre: { case: 'case-itx' }, pool: GENERIC_ALL().filter(id => id !== 'case-itx') }),
    brief: 'Customer brief: a small desk PC in the Mini Case with a dedicated graphics card. Everything must physically fit. (Hint: this case needs the PSU fan facing up.)',
    req: (s, st) => [
      { t: 'Dedicated graphics card', ok: !!s.gpu },
      { t: 'Memory + storage installed', ok: !!((s.ram1 || s.ram2) && (s.m2 || s.sata)) },
      bootItem(st)] },
  { id: 6, icon: '🩺', title: 'Troubleshooter', mode: 'fix', par: 420, after: 5, desc: 'This PC has a hidden fault. Diagnose it from the symptoms and fix it with parts or tools.',
    setup: () => pick([
      () => ({ pre: { ...FULL_B, psu: 'psu-450' }, pool: ['psu-650', 'psu-850'] }),
      () => ({ pre: { ...FULL_B, cooler: 'cool-stock' }, pool: ['cool-tower', 'cool-low'] }),
      () => ({ pre: without(FULL_A, 'pcie'), pool: ['cab-pcie', 'cab-sata'] }),
      () => ({ pre: { ...without(FULL_A, 'gpu', 'pcie', 'videoGpu'), cpu: 'cpu-a8', psu: 'psu-850', videoMobo: 'cab-hdmi' }, pool: ['gpu-mid', 'gpu-low', 'cab-pcie'] }),
      () => ({ pre: { ...without(FULL_A, 'm2'), sata: 'sata-ssd' }, pool: ['cab-sata', 'cab-pcie'] }),
      () => ({ pre: FULL_A, pool: [], patch: c => { delete c.plugs.atx; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.pasted = false; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.screws.psu = 2; c.screws.mobo = 3; } }),
      () => ({ pre: { ...without(FULL_A, 'videoGpu'), videoMobo: 'cab-hdmi' }, pool: [] }),
      () => ({ pre: { ...FULL_A, psu: 'psu-450' }, pool: [], patch: c => { c.orient.psu = 'up'; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.mains.pcCord = false; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.mains.monCord = false; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.locks.ram1 = false; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.psuSw = false; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.paste = 6; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.paste = 100; } }),
      () => ({ pre: FULL_A, pool: [], patch: c => { c.vplug.videoGpu = false; } })
    ])(), req: BOOT_ONLY },
  { id: 7, icon: '🧹', title: 'Teardown', mode: 'teardown', par: 480, after: 6, strapOn: false,
    desc: 'Safely disassemble a working PC. Strap on, unplug and unscrew, then remove parts in the right order.',
    setup: () => ({ pre: { ...FULL_A, sata: 'sata-ssd', sataCable: 'cab-sata' }, pool: [] }),
    req: (s, st) => [
      { t: 'ESD strap worn', ok: st.strap },
      { t: 'PC switched off and unplugged from the wall', ok: st.power === 'off' && !(s.pcCord && st.mains.pcCord) },
      { t: 'All parts removed from case', ok: Object.keys(s).filter(k => k !== 'case' && s[k]).length === 0 }] },
  { id: 8, icon: '🎮', title: 'Sandbox', mode: 'sandbox', par: 0, desc: 'Every generic part unlocked. Build anything and experiment freely.',
    setup: () => ({ pool: Object.keys(PARTS).filter(id => !PARTS[id].real) }), req: BOOT_ONLY },

  /* ---- Real-world track: real product names, real sizes and compatibility ---- */
  { id: 11, icon: '🏢', title: 'Real: Office PC', mode: 'build', real: true, par: 720, after: 2, guide: DEFAULT_GUIDE,
    desc: 'Real parts, real prices. Build a school-lab PC on a budget with no graphics card.',
    brief: 'Brief: an office PC for $600 or less. No graphics card - use a CPU with built-in graphics - and at least 8 GB of RAM.',
    setup: () => ({ pool: [...realIds(() => true), ...EXTRAS] }),
    req: (s, st) => { const c = s.cpu && PARTS[s.cpu], t = spent(s); return [
      { t: 'CPU has built-in graphics, no graphics card', ok: !!(c && c.spec.igpu && !s.gpu) },
      { t: '8 GB RAM or more', ok: ramGB(s) >= 8 },
      { t: `Budget $600 or less (now $${t})`, ok: t > 0 && t <= 600 },
      bootItem(st)]; } },
  { id: 12, icon: '🎮', title: 'Real: 1080p Gaming PC', mode: 'build', real: true, par: 900, after: 11, guide: DEFAULT_GUIDE,
    desc: 'Pick the right platform: AM4, AM5 or LGA1700, DDR4 or DDR5, and a card that fits and is powered.',
    brief: 'Brief: a 1080p gaming PC for $1,100 or less: 6+ cores, a graphics card of RTX 3060 class or better, and 16 GB of RAM or more.',
    setup: () => ({ pool: [...realIds(() => true), ...EXTRAS] }),
    req: (s, st) => { const c = s.cpu && PARTS[s.cpu], g = s.gpu && PARTS[s.gpu], t = spent(s); return [
      { t: '6 or more CPU cores', ok: !!(c && c.spec.cores >= 6) },
      { t: 'Graphics card RTX 3060 class or better', ok: !!(g && g.spec.tier >= 3) },
      { t: '16 GB RAM or more', ok: ramGB(s) >= 16 },
      { t: `Budget $1,100 or less (now $${t})`, ok: t > 0 && t <= 1100 },
      bootItem(st)]; } },
  { id: 13, icon: '📦', title: 'Real: Compact Creator PC', mode: 'build', real: true, par: 900, after: 12, guide: DEFAULT_GUIDE,
    desc: 'A small-form-factor case: ITX board, SFX power supply, a 60 mm cooler and a short graphics card.',
    brief: 'Brief: a compact creator PC for $1,400 or less in the Small-Form-Factor case, with a graphics card of RTX 3060 class or better and 16 GB of RAM or more.',
    setup: () => ({ pre: { case: 'r-case-sff' }, pool: [...realIds(p => p.cat !== 'case'), ...EXTRAS] }),
    req: (s, st) => { const g = s.gpu && PARTS[s.gpu], t = spent(s); return [
      { t: 'Graphics card RTX 3060 class or better', ok: !!(g && g.spec.tier >= 3) },
      { t: '16 GB RAM or more', ok: ramGB(s) >= 16 },
      { t: `Budget $1,400 or less (now $${t})`, ok: t > 0 && t <= 1400 },
      bootItem(st)]; } },
  { id: 14, icon: '🩺', title: 'Real: Repair Bench', mode: 'fix', real: true, par: 480, after: 13,
    desc: 'A customer brings in a real PC that will not work. Find and fix the fault.',
    setup: () => pick([
      () => ({ pre: { ...R_FULL_B, psu: 'r-psu-atx-450' }, pool: ['r-psu-atx-650', 'r-psu-atx-750'] }),
      () => ({ pre: { ...R_FULL_B, cooler: 'r-cl-intel' }, pool: ['r-cl-tower', 'r-cl-low'] }),
      () => ({ pre: { ...without(R_FULL_A, 'gpu', 'pcie', 'videoGpu'), videoMobo: 'cab-hdmi' }, pool: ['r-gpu-1650', 'r-gpu-6600', 'cab-pcie'] }),
      () => ({ pre: without(R_FULL_A, 'pcie'), pool: ['cab-pcie', 'cab-sata'] }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.pasted = false; } }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { delete c.plugs.cpuPwr; } }),
      () => ({ pre: { ...R_FULL_A, psu: 'r-psu-atx-450' }, pool: [], patch: c => { c.orient.psu = 'up'; } }),
      () => ({ pre: { ...without(R_FULL_A, 'videoGpu'), videoMobo: 'cab-hdmi' }, pool: [] }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.mains.pcCord = false; } }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.mains.monCord = false; } }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.locks.ram2 = false; } }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.psuSw = false; } }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.paste = 100; } }),
      () => ({ pre: R_FULL_A, pool: [], patch: c => { c.vplug.videoGpu = false; } })
    ])(), req: BOOT_ONLY },
  { id: 15, icon: '🧪', title: 'Real Sandbox', mode: 'sandbox', real: true, par: 0, desc: 'Every real part unlocked, with prices. Try any combination.',
    setup: () => ({ pool: [...realIds(() => true), ...EXTRAS] }), req: (s, st) => [{ t: `Total cost ≈ $${spent(s)}`, ok: true }, bootItem(st)] }
];

const BADGES = {
  boot: ['⚡', 'First Boot', 'Got a PC to start up'],
  flawless: ['💎', 'Flawless', 'Finished a level with zero mistakes'],
  speedy: ['🏎️', 'Speed Demon', 'Finished in half the par time'],
  doc: ['🩺', 'PC Doctor', 'Fixed a faulty PC'],
  tear: ['🧹', 'Clean Sweep', 'Completed the Teardown'],
  real: ['🏷️', 'Real-World Pro', 'Completed a real-world level'],
  stars: ['🌟', 'Master Builder', 'Earned 3 stars on every basic level']
};
const RANKS = [[0, 'Newbie'], [150, 'Apprentice'], [400, 'Technician'], [800, 'Engineer'], [1300, 'Master Builder']];

if (typeof module !== 'undefined') module.exports = { psuSwRect, LEARN, USB_SLOTS, usbRect, VIDEO_SLOTS, vportRect, PASTE_MIN, PASTE_MAX, LOCKS, TURNS, WALL_SLOTS, outletRect, PARTS, SLOTS, LEVELS, FULL_A, FULL_B, R_FULL_A, R_FULL_B, SCREWS, PORT_SLOTS, fitProblem, diagnose, dependents, slotRect, portRect, powerDraw, fullCtx, spent, ramGB };
