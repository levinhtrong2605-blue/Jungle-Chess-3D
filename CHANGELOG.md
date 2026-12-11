# Changelog

## Nightly release candidate — 2026-12-11

- Menu đấu trường, biểu trưng đầu thú, hướng dẫn và cài đặt thu gọn, kết quả có chơi lại và đếm nước.
- Nhạc và hiệu ứng Web Audio tự tổng hợp, ba thanh âm lượng, rung tùy chọn.
- AI Chuyên gia, đánh giá nguy cơ hang, giá trị Chuột/Voi và đường nhảy sông, tìm kiếm chiến thuật ở lá.
- [Báo cáo kiểm thử và ảnh thực tế](docs/release/QA.md).

## Alpha 0.1 — nightly preview (2026-12-11)

Not a stable release; version unchanged, isolated on `upgrade/nightly`.

- Engine: validated moves and fixtures, special rule regression coverage, iterative deepening AI (1/2/4 plies, fixed node budgets).
- UI: light forest theme, central board, side HUDs, setup dialog, responsive 2D view, keyboard input, fullscreen and camera presets.
- Graphics: eight procedural animal profiles, animated rivers, den/trap cues, shared textures and instanced scenery, walk/jump/capture motion, reduced-motion support.
- Gameplay: module Worker with watchdog and cancellation, optional per-side clocks, surrender, manual local save with replay validation, synthesized sound, undo.
- QA: bounded visible history (100 moves), 2D fallback on WebGL context loss and optional return after restore, one-command regression runner, Chromium smoke script, GitHub Actions workflow.
- Verification: six suites executed from remote source in a V8 harness (27,251 assertions/checks); four additional worker protocol checks; independent Node 22 CI also passed 6/6 suites. Initial browser provisioning failed on Ubuntu 26.04; CI pinned to Ubuntu 24.04, browser result pending. See docs/NIGHTLY_PROGRESS.md for scope and limitations.
- Known gaps: real-device visual QA, FPS, online multiplayer, cross-device save, professional art, advanced victory effects. CDN connection needed for 3D. No paid assets or services.
