"""Screenshot a page after it has rendered, and print browser console errors.

Usage: PLAYWRIGHT_BROWSERS_PATH=.venv/pw python tools/shoot.py <url> <out.png> [--wait 4] [--times 0,0.5] [--theme dark]
"""
import argparse

from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("url"), ap.add_argument("out")
ap.add_argument("--wait", type=float, default=4)
ap.add_argument("--times", default="0", help="extra shots, seconds after the first")
ap.add_argument("--size", default="1280x720")
ap.add_argument("--theme", choices=("light", "dark"), default="light", help="prefers-color-scheme")
a = ap.parse_args()
w, h = map(int, a.size.split("x"))

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": w, "height": h}, color_scheme=a.theme)
    page.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP violation: ' + e.violatedDirective + ' blocked ' + e.blockedURI))")
    page.on("console", lambda m: m.type in ("error", "warning") and print(f"[{m.type}] {m.text}"))
    page.on("pageerror", lambda e: print(f"[pageerror] {e}"))
    page.goto(a.url, wait_until="networkidle")
    page.wait_for_timeout(a.wait * 1000)
    last = 0.0
    for i, t in enumerate(float(x) for x in a.times.split(",")):
        page.wait_for_timeout((t - last) * 1000)
        last = t
        out = a.out if i == 0 else a.out.replace(".png", f"_{i}.png")
        page.screenshot(path=out)
        print("saved", out)
    browser.close()
