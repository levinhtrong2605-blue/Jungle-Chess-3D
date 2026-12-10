# Changelog

## Alpha 0.1 — nightly preview (2026-12-11)

Not a stable release; version unchanged, isolated on `upgrade/nightly`.

- Engine: validated moves and fixtures, special rule regression coverage, iterative deepening AI (1/2/4 plies, fixed node budgets).
- UI: light forest theme, central board, side HUDs, setup dialog, responsive 2D view, keyboard input, fullscreen and camera presets.
- Graphics: eight procedural animal profiles, animated rivers, den/trap cues, shared textures and instanced scenery, walk/jump/capture motion, reduced-motion support.
- Gameplay: module Worker with watchdog and cancellation, optional per-side clocks, surrender, manual local save with replay validation, synthesized sound, undo.
- QA: bounded visible history (100 moves), 2D fallback on WebGL context loss and optional return after restore, one-command regression runner, Chromium smoke script, GitHub Actions workflow.
- Verification: six suites executed from remote source in a V8 harness (27,251 assertions/checks); four additional worker protocol checks; real browser and CI outcome not yet confirmed at time of writing. See docs/NIGHTLY_PROGRESS.md for scope and limitations.
- Known gaps: real-device visual QA, FPS, online multiplayer, cross-device save, professional art, advanced victory effects. CDN connection needed for 3D. No paid assets or services.
