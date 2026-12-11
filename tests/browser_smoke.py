"""Real Chromium acceptance checks (optional; requires Python Playwright).
Run from repository root: python tests/browser_smoke.py [--webgl]
Starts a local server. Never writes to the repository or uses an account.
"""
import argparse
import contextlib
import functools
import http.server
import pathlib
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = pathlib.Path(__file__).resolve().parents[1]

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def smoke(browser, url, webgl):
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    if not webgl:
        page.route("https://cdn.jsdelivr.net/**", lambda route: route.abort())
    if webgl:
        # Inspect the real draw calls that become Three.js sprite textures.
        page.add_init_script("""(() => {
          window.labelBounds = [];
          const original = CanvasRenderingContext2D.prototype.fillText;
          CanvasRenderingContext2D.prototype.fillText = function(text, x, y, ...args) {
            if (/^[1-8] /.test(text)) {
              const m = this.measureText(text);
              window.labelBounds.push({
                text, font: this.font, loaded: document.fonts.check(this.font, text),
                fits: x - m.actualBoundingBoxLeft >= 11 && x + m.actualBoundingBoxRight <= 245
                  && y - m.actualBoundingBoxAscent >= 9 && y + m.actualBoundingBoxDescent <= 67
              });
            }
            return original.call(this, text, x, y, ...args);
          };
        })()""")
    page.add_init_script("""(() => {
      const stats = window.audioStats = {contexts:0, sources:0};
      const track = node => {
        const start = node.start.bind(node);
        node.start = (...args) => { stats.sources++; return start(...args); };
        node.addEventListener('ended', () => stats.sources--);
        return node;
      };
      window.AudioContext = class extends AudioContext {
        constructor(...args) { super(...args); stats.contexts++; }
        createBufferSource() { return track(super.createBufferSource()); }
        createOscillator() { return track(super.createOscillator()); }
      };
    })()""")
    page.goto(url)
    expect(page.locator("#menu")).to_be_visible()
    expect(page.locator("#board2d button")).to_have_count(63)
    if webgl:
        expect(page.locator("#view")).to_be_enabled(timeout=60000)
        expect(page.locator("#scene canvas")).to_be_visible()
        page.locator(".preferences summary").click()
        page.locator("#menuSound").click()
        page.wait_for_function("audioStats.sources > 0")
        page.locator("#menuSound").click()
        page.wait_for_function("audioStats.contexts === 1 && audioStats.sources === 0")
        for quality, cap in [("low", .8), ("high", 1.5), ("medium", 1)]:
            page.select_option("#quality", quality)
            size = page.locator("#scene canvas").evaluate("(c) => [c.width, c.clientWidth, devicePixelRatio]")
            assert abs(size[0] - size[1] * min(size[2], cap)) <= 1, (quality, size)
            assert page.evaluate("localStorage.getItem('jungle.graphics')") == quality
    else:
        expect(page.locator("#view")).to_have_text("3D không khả dụng", timeout=20000)
    page.locator("#mode").select_option("local")
    page.locator("#clockMode").select_option("180")
    page.locator("#new").click()
    expect(page.locator("#menu")).not_to_be_visible()
    if webgl:
        labels = page.evaluate("window.labelBounds")
        assert labels == [], labels
        page.evaluate("""async () => {
          window.cameraProbe = await (await import('./tests/camera_probe.mjs')).attach();
        }""")
        for width, height in [(1366, 768), (1920, 1080), (2560, 1440), (390, 844), (844, 390)]:
            page.set_viewport_size({"width": width, "height": height})
            page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            metrics = page.evaluate("cameraProbe.measure()")
            assert metrics["ortho"] and metrics["visible"] == 63 and metrics["obscured"] == 0, metrics
            assert max(map(abs, metrics["center"])) < 1e-5, metrics
        page.set_viewport_size({"width": 1366, "height": 768})
        page.locator("#scene").scroll_into_view_if_needed()
        for cell, y in [(42, 0.5), (35, 0.08)]:
            point = page.evaluate("([i,y]) => cameraProbe.target(i,y)", [cell, y])
            page.mouse.click(point["x"], point["y"])
        expect(page.locator("#historyCount")).to_have_text("1")
        page.locator("#undo").click()
        page.locator("#topView").click()
        assert page.evaluate("cameraProbe.measure().direction[1]") < -0.999999
        page.locator("#camera").click()
        page.locator("#view").click()
    board = page.locator("#board2d button")
    expect(board.nth(42)).to_be_visible()
    board.nth(42).click()
    expect(board.nth(35)).to_have_class(__import__("re").compile("target"))
    board.nth(35).click()
    expect(page.locator("#historyCount")).to_have_text("1")
    page.locator("#save").click()
    expect(page.locator("#sessionNote")).to_contain_text("Đã lưu")
    board.nth(20).click()
    board.nth(27).click()
    expect(page.locator("#historyCount")).to_have_text("2")
    page.locator("#menuBtn").click()
    page.locator("#load").click()
    expect(page.locator("#historyCount")).to_have_text("1")
    page.locator("#undo").click()
    expect(page.locator("#historyCount")).to_have_text("0")
    page.locator("#surrender").click()
    expect(page.locator("#surrenderDialog")).to_be_visible()
    page.locator("#cancelSurrender").click()
    expect(page.locator("#result")).not_to_be_visible()
    page.locator("#surrender").click()
    page.locator("#confirmSurrender").click()
    expect(page.locator("#result")).to_be_visible()
    title = page.locator("#resultTitle")
    expect(title).to_have_text("Đội Xanh chiến thắng!")
    page.evaluate("document.fonts.ready")
    assert page.evaluate("""Array.from(document.fonts).some(face =>
        face.family.includes('Noto Sans Game') && face.weight === '700' && face.status === 'loaded')""")
    for width, height in [(320, 568), (390, 844), (768, 1024), (844, 390), (1366, 768)]:
        page.set_viewport_size({"width": width, "height": height})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert title.evaluate("""e => Array.from(e.textContent.matchAll(/[^ ]+/g)).every(match => {
          const range = new Range();
          range.setStart(e.firstChild, match.index);
          range.setEnd(e.firstChild, match.index + match[0].length);
          const rect = range.getBoundingClientRect(), box = e.getBoundingClientRect();
          return range.getClientRects().length === 1 && rect.left >= box.left - 1
              && rect.right <= box.right + 1 && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1;
        })"""), width
    page.locator("#fullscreen").click()
    page.wait_for_function("!!document.fullscreenElement")
    expect(title).to_be_visible()
    page.locator("#fullscreen").click()
    page.wait_for_function("!document.fullscreenElement")
    page.locator("#review").click()
    page.locator("#menuBtn").click()
    page.locator("#mode").select_option("ai")
    page.locator("#level").select_option("3")
    page.locator("#clockMode").select_option("0")
    page.locator("#new").click()
    # Observe real worker creation; no WebGL is required to exercise game logic.
    workers = []
    page.on("worker", lambda worker: workers.append(worker.url))
    board.nth(42).click()
    board.nth(35).click()
    expect(page.locator("#historyCount")).to_have_text("2", timeout=20000)
    assert any("ai-worker.mjs" in worker for worker in workers), workers
    page.locator("#sound").click()
    expect(page.locator("#sound")).to_have_attribute("aria-pressed", "true")
    for width,height in [(390,844),(768,1024),(1366,768)]:
        page.set_viewport_size({"width":width,"height":height})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (width,height)
        expect(board.nth(42)).to_be_visible()
    if webgl:
        page.locator("#view").click()
        expect(page.locator("#scene canvas")).to_be_visible()
        # Exercise context loss if the extension is supported by this browser.
        lost = page.locator("#scene canvas").evaluate("""c => {
          const gl=c.getContext('webgl2') || c.getContext('webgl');
          const ext=gl?.getExtension('WEBGL_lose_context');
          if(!ext)return false;ext.loseContext();return true;
        }""")
        if lost:
            expect(page.locator("#board2d")).to_be_visible()
            expect(page.locator("#view")).to_be_disabled()
    assert not errors, errors
    ctx.close()
    print("Chromium smoke passed:", "WebGL" if webgl else "offline 2D")

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--webgl",action="store_true",help="also require live Three.js from CDN")
    args=parser.parse_args()
    handler=functools.partial(Handler,directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            url=f"http://127.0.0.1:{server.server_port}/"
            with sync_playwright() as p:
                with contextlib.ExitStack() as stack:
                    browser=p.chromium.launch(args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
                    stack.callback(browser.close)
                    smoke(browser,url,False)
                    if args.webgl:
                        smoke(browser,url,True)
        finally:
            server.shutdown()

if __name__=="__main__":
    main()
