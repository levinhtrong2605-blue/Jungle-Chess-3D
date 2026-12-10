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
