# Nightly development log

## 2026-12-11 — Milestone 1: engine and AI

Base: main commit `44c6504c4a9567ab4613475909a56094aeb88eb4`. Work is isolated on `upgrade/nightly`; do not overwrite main or the reference repository. No release number bump yet.

### Implemented
- Public `play()` rejects null, noninteger and out-of-range coordinates; `position()` validates board shape, integer ranks and side to move. It remains a fixture constructor, **not a full save-game validator**. Trap and den tables are frozen; empty rank is safe.
- Existing 7×9 geometry, initial arrangement, capture exceptions and draw convention retained. Checked against https://bodogemu.com/en/games/doushouqi and https://mistboard.com/rules/jungle. Draw conventions vary across editions; this project retains threefold repetition and 200 plies without captures.
- AI: iterative-deepening negamax with alpha-beta; depth targets 1/2/4 and hard search-node caps 3000/3000/9000. A partial iteration never replaces a fully completed decision. Terminal scores prefer earlier wins / later losses. `chooseMove` remains backward compatible; `analyzeMove` exposes search statistics and test limits.
- Added extended regression suite: all starting squares, invalid inputs, every horizontal/vertical jump-block cell, capture/terrain/trap interactions, terminal state and draw precedence, tactical wins/defense, deterministic AI, strict node budget, 180-degree color symmetry and simulated games.
- Read-only Caro reference: https://github.com/levinhtrong2605-blue/DoAnCaro/blob/main/docs/CARO_3D.md and README. Design direction: centered board, side HUD, camera preset/reset, fullscreen and responsive layout, clear controls, procedural materials and effects. No Caro code or assets copied, no changes to that repo.

### Verified
Node.js v22.16.0 in Linux container. Git network DNS blocked locally; fetched source via GitHub connector, reproduced exact source locally and verified all three Git blob hashes before running:
- `src/engine.mjs`: 5714d9e49acb1093ae77d47e3295ebb671f3f237
- `tests/engine.test.mjs`: 29688baa94d90c7056cd73cd7a9b198b7bd8338b
- `tests/engine.extended.test.mjs`: bc8b1eef67693dbe29a94692482da1849ddcf9c0
- `node --check src/engine.mjs`: pass
- `node tests/engine.test.mjs`: 40 checks passed
- `node tests/engine.extended.test.mjs`: 25,681 assertions passed, including 3,200 simulated plies over 20 runs (capped at 160 plies per run, not all completed games). Opening hard search: depth 4, 2,547 nodes.
- Exploratory hard-AI sampling across 40 positions: all returned legal moves and stayed within 9,000 nodes; all reached depth 4, max 7,121 nodes. Observed median 15 ms / p95 36 ms / max 38 ms in this container only; not a device/browser performance guarantee. No head-to-head AI-strength evaluation.

### Next acceptance criteria
Milestone 2: redesign UI around the central board with two side HUDs, light forest palette, menu, fullscreen and responsive layout; preserve engine behavior and 2D fallback. Verify browser if feasible. Milestone 3: improve procedural animals, camera, terrain and motion. Milestone 4: worker AI, game session features, audio, save/replay. Milestone 5: integration checks and release documentation. Do not mark completed without actual evidence.

## 2026-12-11 — Milestone 2: UI/UX and camera (implemented, browser QA pending)

- Read current nightly changes and Caro 3D reference docs again. Caro is read-only; no code or assets copied.
- Rebuilt `index.html` / `style.css`: soft light forest palette; board centered with red/blue HUDs on desktop, compact side-by-side HUD above the board on small screens; inventories, material count, captured pieces, current turn, mode/round, move history, terrain legend and selected piece strength. Start/setup dialog, resume without reset, result overlay/review, responsive 2D board, keyboard navigation, native fullscreen with accessible status and unsupported-device fallback.
- Controller: explicit new-game action applies mode/level; menu cancels pending AI timeout and resumes AI on close; undo and restart cancel stale AI callbacks. 2D usable while 3D loads and remains selected if a match has already started. 3D load failure leaves playable 2D. Camera top-down/reset presets, aspect-aware fit and zoom preservation on resize, hidden-scene rendering skipped.
- Added `tests/ui.smoke.test.mjs`: 160 assertions total (40 controller assertions + 120 board-corner camera projection checks over 5 aspect ratios × 3 directions × 8 corners). Executed the exact remotely fetched source in a V8 JavaScript environment with a mock DOM, fake fullscreen/timers/scene loader; simulated 3D success/failure and late load, menu, local and AI matches, cancel/resume, undo, capture HUD, terminal overlay, review, keyboard, camera and view controls. Also reran original 40 engine checks in V8. Static JS parse (imports/exports stripped for the harness), CSS brace balance and HTML/JS ID checks passed. Engine blob remains `5714d9e49acb1093ae77d47e3295ebb671f3f237` from milestone 1; extended suite not rerun this iteration. Node runner added but not executed in Node this iteration. No browser/WebGL rendering tested: local git network DNS lookup failed, no Three.js local copy located; connector fetched source successfully, not a browser deployment. Visual layout/fullscreen on actual devices, touch/raycast, FPS still need testing. No version bump or merge to main.
- Final verified UI blobs: `index.html` 76f7430a6c49d5e6deee196e90e8fe1aa825bbfc; `style.css` 8b67c0a796b73e2ed01e8d76e3ca80010a855fbb; `src/app.mjs` b1bf6b174702e5738db29d4f1ea259803b9e316e; `src/scene.mjs` a01783c5e9fdf12836f302c7c89318087270253c; `tests/ui.smoke.test.mjs` 0307c46db42be9b24211d7c0345cdd888d673269.
- Main UI commits: `18880dc8ad31a910f7e3549a18095b015e425956`, `4e10c13d1675a7a72da460da9503c20383619b43`, `ec3bfd1a402026de1332d139f1c6198e2eb17709`, `9be2215614051194d2fa7b0acee20449e8684dd4`; test `7b108ab9fb8c2c9855e3dceb7824ceef6fcc8655`; follow-up fullscreen `bf43de5689cce0aaeec93946993df74c89559c3f`.

### Next acceptance criteria
Milestone 3: improve distinct procedural animals and materials, board terrain, selection/picking and movement/capture/jump animation; preserve `scene.sync(s,selected,targets)`, `topView`, `resetCamera`, `resize` or explicitly adapt app/tests. Keep the fitDistance test or update it for any changed board bounds. Try actual browser testing when sources/Three.js available. Milestones 4–5 remain as before. No paid assets or services.

## 2026-12-11 — Milestone 3: procedural 3D scene and motion (implemented, real WebGL QA pending)

- Re-read nightly source, README/log and main comparison (16 commits ahead / 0 behind at start); also read Caro README and docs/CARO_3D.md, read-only. Adopted procedural geometry, bright environment, input clarity and last-move cues; no external art, no copied assets.
- `src/scene.mjs`: eight original low-poly silhouettes, distinct body proportions, rat ears/tail, cat pointed ears, dog drooping ears, wolf muzzle/tail, leopard spots, tiger stripes, lion mane, elephant trunk/tusks. Team-colored bases, rank/name sprites with eight shared canvas textures, pooled piece groups and shared hit geometry/material. Sage daylight, two animated rivers, colored den markers, trap X/spikes, rimmed board, foliage and rocks using instanced meshes. Renderer pixel ratio capped at 1.5; no FPS claim.
- `src/motion.mjs`: detect forward single move from immutable board states; time-based 260 ms walk, 350 ms capture walk, 490 ms jump arc, delayed 220 ms capture shrink. Repeated UI sync preserves animation; undo/reset/hidden 3D snap to logical board; reduced motion supported. Last-move and capture/selection rings distinct, pointer cancellation/pinch guarded, stationary hit proxies; animated pieces use tile picking. Existing camera math and controller interface preserved.
- Verified final remotely fetched source in V8 JavaScript (not Node or a real Three.js renderer this iteration): original engine 40/40; UI/controller and camera 160/160; pure motion 1285/1285; scene mock 39/39. Scene mock executes real scene factory with lightweight Three/DOM doubles; checks 16 animals, shared labels, instancing, exact starting/ending positions, repeat sync, jump/capture timing, undo, hidden/reduced motion and pointer behaviors. Extended engine suite not rerun, engine blob unchanged.
- Source SHA: scene 1512ede746d4eb555a92ef2b3b621e968d90ca3c; motion 5a7af9bc4392b9597899edeb7fc83ecac07598d5; motion test 74f5c0465e354ed8865b0f5171e2ee1567dccc93; scene smoke test a213c29192318dd28d82d7596cad482e699519dc; engine 5714d9e49acb1093ae77d47e3295ebb671f3f237.
- Code commits: 205833dd26b6e5802864a89687abd80fdb3778de, 644c5bff86397785164a181e66685b617b7a5483, 6ec9737f8fa73119807025d3222f410f995f4748, 3055fbd66cfe41b62630f5f6af4464f501583ae3, d94de09238cc699504d4f7c0529a5e3eade681e0, 91c2b0262e9210c66814b8e5377accd9d902921e.
- Blocker: Chromium and Node available in local container, but CDN DNS fails and no installed Three.js module found; web fetch of pinned CDN and GitHub raw also inaccessible. Cannot verify WebGL, actual material appearance, OrbitControls event ordering, visual label legibility, mobile device behavior or FPS. Mock assertions are not browser rendering. No release bump or merge to main.

### Next acceptance criteria
Milestone 4: worker-based AI with cancellation and safe fallback; optional clock, surrender, local save/load with validated replay and history, audio synthesized locally (no paid assets), accessibility. Preserve scene sync API and existing 2D/controller tests; update them for session additions. Milestone 5: real browser integration if possible, 2D offline at minimum, performance, release documentation, verify final branch and main preservation. No paid services or external accounts.
