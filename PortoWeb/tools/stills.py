"""Render the robot stills (both themes) from preview/stills.html and write AVIF + WebP.

Usage: PLAYWRIGHT_BROWSERS_PATH=.venv/pw .venv/bin/python tools/stills.py [base_url]
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
out = Path(__file__).resolve().parent.parent / "public" / "img" / "stills"
out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1200, "height": 900})
    page.on("pageerror", lambda e: print("[pageerror]", e))
    for robot in ("fiamv1", "phynix2", "fiammettav2", "line"):
        for theme in ("light", "dark"):
            page.goto(f"{base}/preview/stills.html?robot={robot}&theme={theme}")
            page.wait_for_function("document.title === 'ready'", timeout=120000)
            png = page.locator("canvas").screenshot(omit_background=True)
            img = Image.open(io.BytesIO(png)).convert("RGBA")
            img.save(out / f"{robot}-{theme}.avif", quality=60)
            img.save(out / f"{robot}-{theme}.webp", quality=80, method=6)
            print(robot, theme, (out / f"{robot}-{theme}.avif").stat().st_size, (out / f"{robot}-{theme}.webp").stat().st_size)
    browser.close()
