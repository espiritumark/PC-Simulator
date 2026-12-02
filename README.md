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
