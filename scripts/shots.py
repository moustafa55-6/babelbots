# Browser check (needs playwright): runs the page and takes the screenshots in docs/
import http.server, threading, functools, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8768), functools.partial(Q, directory=str(root)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:8768/"

if __name__ == "__main__":
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        pg = br.new_page(viewport={"width": 1400, "height": 900})
        pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        pg.goto(URL); pg.wait_for_timeout(1200); pg.screenshot(path=str(root / "docs/before.png"))
        pg.select_option("#speed", "8000"); pg.click("#learn"); pg.wait_for_timeout(9000)
        print("games", pg.inner_text("#games"), pg.inner_text("#acc"), pg.inner_text("#held"), pg.inner_text("#grammar"))
        pg.wait_for_timeout(300); pg.screenshot(path=str(root / "docs/after.png"))
        pg.locator("section.wide").first.screenshot(path=str(root / "docs/dictionary.png"))
        pg.locator(".stats").screenshot(path=str(root / "docs/curve.png"))
        pg.click("#say"); pg.wait_for_timeout(2500); print(pg.inner_text("#heard"))
        pg.click("#baby"); pg.wait_for_timeout(100); print("after newborn", pg.inner_text("#acc")); pg.wait_for_timeout(3000); print("later", pg.inner_text("#acc"))
        pg.click("#reset"); pg.wait_for_timeout(500); print("new tribe", pg.inner_text("#games"))
        m = br.new_page(viewport={"width": 390, "height": 800}); m.goto(URL); m.wait_for_timeout(1200)
        m.screenshot(path="/tmp/mobile.png"); print("overflow", m.evaluate("document.body.scrollWidth - innerWidth"), "errors", errs)
