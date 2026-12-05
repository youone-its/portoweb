"""Scroll the home line through given positions and screenshot each (dev check).

Usage: PLAYWRIGHT_BROWSERS_PATH=.venv/pw .venv/bin/python tools/tour.py <url> <out_prefix>
       [--size 1440x900] [--at 0,1.1,1.5,...] [--theme light|dark] [--reduced] [--wait 1.5]
`--at` values are line positions over the page's stations: index + progress (e.g. 1.5 = OP 10 halfway).
The splash is marked as seen for the session (it has its own capture script).
"""
import argparse

from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("url"), ap.add_argument("out")
ap.add_argument("--size", default="1440x900")
ap.add_argument("--at", default="0,1.05,1.5,1.95,2.5,2.97,3.5,4.6,5.3,5.95")
ap.add_argument("--theme", default="light")
ap.add_argument("--reduced", action="store_true")
ap.add_argument("--wait", type=float, default=1.5)
a = ap.parse_args()
w, h = map(int, a.size.split("x"))

JS_SCROLL = """(target) => {
  const secs = [...document.querySelectorAll('.station')];
  const geo = secs.map(el => ({top: el.getBoundingClientRect().top + scrollY, height: el.offsetHeight}));
  const anchor = innerHeight * 0.5, max = document.documentElement.scrollHeight - innerHeight;
  const n = secs.length, i = Math.min(n - 1, Math.floor(target)), p = target - i;
  let y;
  if (i === n - 1) { const start = geo[n - 1].top - anchor; y = start + p * (max - start); }
  else y = geo[i].top + p * geo[i].height - anchor;
  window.scrollTo({top: Math.max(0, Math.min(max, y)), behavior: 'instant'});
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = browser.new_context(viewport={"width": w, "height": h}, color_scheme=a.theme,
                              reduced_motion="reduce" if a.reduced else "no-preference")
    page = ctx.new_page()
    page.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP violation: ' + e.violatedDirective + ' blocked ' + e.blockedURI))")
    page.add_init_script("try{sessionStorage.setItem('splash','1')}catch(e){}")
    page.on("console", lambda m: m.type in ("error", "warning") and print(f"[{m.type}] {m.text}"))
    page.on("pageerror", lambda e: print(f"[pageerror] {e}"))
    page.goto(a.url, wait_until="networkidle")
    page.wait_for_selector("[data-enter='quiet']:visible, [data-boot-fallback]:visible", timeout=60000)
    if page.locator("[data-enter='quiet']").is_visible():
        page.click("[data-enter='quiet']")
    for t in [float(x) for x in a.at.split(",")]:
        page.evaluate(JS_SCROLL, t)
        page.wait_for_timeout(a.wait * 1000)
        out = f"{a.out}_{str(t).replace('.', '_')}.png"
        page.screenshot(path=out)
        print("saved", out)
    browser.close()
