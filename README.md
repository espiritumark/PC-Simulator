# PC Builder Lab

A lightweight browser game that teaches students how to assemble and disassemble a PC. All parts are generic (no brands). No build step and no dependencies.

## Run
Open `index.html` in any modern browser, or host the folder on any static host (GitHub Pages, school server). It works on desktop, tablet and phone.

## How it plays
- **Drag** a part from the tray onto the case, or **tap** a part and then tap a glowing slot.
- Tap an installed part to read about it or remove it.
- Put on the 🧤 anti-static strap before handling parts.
- Press **POWER ON** to run a self test. It shows what is missing or wrong, with beeps.
- Wrong-fit parts are refused with an explanation: socket, DDR type, board size, GPU length, cooler height and install order.

## Levels
1. Meet the Parts (guided) 2. Solo Build 3. Missing in Action 4. Match the Brief 5. Tiny Titan (mini case) 6. Troubleshooter (random hidden fault) 7. Teardown 8. Sandbox

Scoring is out of 1000. Mistakes (-50), hints (-100) and time over par cost points. Stars: 3 at 800+, 2 at 500+. XP, ranks and badges are saved in the browser (localStorage).

## Customise
- `data.js` holds parts, slot geometry, compatibility rules (`fitProblem`), the power-on test (`diagnose`) and levels. Add a part with `P({...})` or `cpu(...)`, `mobo(...)` and similar helpers, then list it in a level's `pool`.
- `game.js` holds drawing, input and game flow. `style.css` holds the theme and responsive layout.

## 3D view
The default view is a 3D scene (Three.js r147, bundled in `lib/`, works offline). Drag to orbit, scroll or pinch to zoom, and drag parts from the tray onto the case. The 🧊 button switches to the lightweight 2D board, which is also used automatically if WebGL is unavailable. 3D code is in `view3d.js`.

## Tools, manual assembly and the Real World track
- **Tool bar** (on the build area): Hand, ESD strap, Screwdriver (tap again to switch tighten/loosen), Thermal paste, Flip PSU fan, 3D/2D view, Reset camera.
- Parts only install into their own matching slot (wrong drops are refused). Parts must also be screwed down; cables are plugged in at BOTH ends (device and PSU port); the CPU needs thermal paste; the monitor needs a video cable on the graphics card (or the motherboard when there is no card).
- Power On shows partial symptoms (fans spin, monitor says NO SIGNAL) or full lights, RGB fans and a desktop when everything works.
- **Real World levels (11-15)** use real product names (CPUs, boards, GPUs, coolers, PSUs of ATX/SFX size, cases) with approximate prices and budgets. Specs and prices are approximate teaching values, not buying advice. No logos are used.

## v3 additions
- ❓ **How to play** screen (opens on first visit; also in the header and level menu). Level menu and dialogs now have a ✕ button, Esc and click-outside to close.
- Dragged parts are aligned by the **device**, not the mouse tip: the part is centred on the pointer and snaps to the nearest valid slot of its own type; if it is not close enough the drop is refused.
- **Screwdriver:** hold it on a part. Each screw takes several turns (progress ring, rotating screw head, screwdriver animation). Loosen mode removes screws so parts can be redone.
- **Cables are dragged:** drag a cable end onto its PSU port or wall socket (tapping also works).
- **Wall sockets and power:** PC and monitor power cords plug into a wall socket. Press ⏻ POWER OFF and unplug the PC before touching the inside, or the game flags a safety mistake.

## v4 additions
- **Student profile** (name, class, school, ID) asked on first run; saved on every score.
- **Score card image:** after each level, 🖼️ Save score card (PNG) or 📋 Copy image. The teacher can also save a **report card** per student.
- **Teacher dashboard** (level menu): all attempts or by student, filter by class/level/name, export **CSV** (opens in Excel), JSON backup, import student result files, optional PIN. Data lives in the browser (localStorage). To collect a class, each student uses **Export my results** and the teacher imports the files.
- **Remove tool ↩️** to take out any part (after unscrewing, unplugging and unlocking) so it can be replaced or a step redone.
- **CPU socket lever** and **RAM clips** must be locked (the cooler needs a locked CPU). RAM sticks are now thin and stand up from the board.
- **Screws are clicked one at a time**, several clicks each; **thermal paste** can now be applied (empty placeholders no longer block taps).

## v5 additions
- HDMI cable is now two-ended: plug it into the PC's video port, then drag its other end to the monitor's HDMI port.
- Thermal paste is applied by press-and-hold; the amount matters (too little or too much fails the self test) and can be wiped off.
- Case fans (front intake / rear exhaust), keyboard and mouse are parts. PSU fan direction is drawn on the PSU (up/down) with an airflow arrow and floor vents.
- The 3D camera can orbit freely and pan (right-drag or two fingers).

## v6 additions
- Cases now differ in size (mini and SFF cases are smaller, full tower is larger) and the side panel is a real step: take it off to work inside, close it at the end. Fix and teardown levels start with the panel on.
- Rear I/O panel on the case edge: keyboard and mouse USB plugs, motherboard HDMI and graphics-card HDMI are all plugged in manually.
- Up to four case fans (one rear exhaust, three front intake) with airflow arrows.
- The info panel teaches what each part does, what it connects to and why it matters.
- PSU cables are ordered so they no longer cross each other.

## v7 additions
- Rear view (🔄 button): the back of the PC has the I/O ports, the PSU power inlet and the PSU rocker switch (I = on, O = off). Build levels start with the switch off.
- Only one HDMI port is shown: the motherboard's when there is no graphics card, the card's when there is one.
- Cases are deeper so cards, coolers and cables fit; fans mount on the side walls and the front wall is see-through glass.
- Cables can be pulled out by dragging a plugged end away, and the Remove tool takes a cable out in one go.
- The side panel comes off automatically when you reach inside; every part is always in the tray so you can pick freely and get warned when it is wrong.
