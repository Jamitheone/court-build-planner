# python3 oracle.py : headless 390x844 + 1280x800. App renders, SW active, manifest ok, sample build
# produces unlocked pills + a next-buy pick, offline reload works, no console errors, no h-overflow.
import http.server, threading, functools, sys, os, json
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)))
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory='.')
H.log_message = lambda *a, **k: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_port}/'; bad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((390, 844), (1280, 800)):
        ctx = b.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(url); pg.wait_for_selector('.grp h3')
        pg.wait_for_function('navigator.serviceWorker.controller || navigator.serviceWorker.ready.then(r=>!!r.active)')
        m = json.loads(pg.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.text())"))
        sw = pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))")
        pg.click('#sample'); pg.wait_for_selector('#unlocked .pill')
        pills = pg.locator('#unlocked .pill').count()
        nexttxt = pg.inner_text('#next'); locked = pg.locator('#locked .locked').count()
        # Caps mode: cap Three-Point at 85 -> a 3pt-only locked gate (Set and Fire gold, 89) becomes unreachable (dimmed).
        pg.click('#caps'); pg.wait_for_selector('input.cap')
        pg.fill('input[data-cap="Three-Point"]', '85')
        pg.wait_for_selector('#locked .locked.dim')
        capped = pg.locator('#locked .locked.dim').count()
        ctx.set_offline(True); pg.reload(); pg.wait_for_selector('.grp h3'); off = pg.locator('.grp h3').count()
        overflow = pg.evaluate('document.documentElement.scrollWidth > innerWidth')
        pg.screenshot(path=f'oracle_{w}x{h}.png')
        ok = (not errs and sw and m['name'] == 'Court Build Planner' and pills >= 1
              and 'Raise' in nexttxt and locked >= 1 and capped >= 1 and off == 5 and not overflow)
        bad += not ok
        print(f'{w}x{h}: pills={pills} next={nexttxt[:40]!r} locked={locked} capped_out={capped} console_errors={len(errs)} {errs} '
              f'manifest={m["name"]!r} sw_active={sw} offline_groups={off} h_overflow={overflow} -> {"PASS" if ok else "FAIL"}')
    b.close()
sys.exit(bad)
