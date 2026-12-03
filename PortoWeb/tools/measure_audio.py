"""Render the sound bed + SFX offline in Chromium (preview/audio.html) and report levels.

Usage: PLAYWRIGHT_BROWSERS_PATH=.venv/pw .venv/bin/python tools/measure_audio.py [base_url] [seconds]
Reports bed RMS dBFS (after the 3 s pad fade-in), peak dBFS, share of energy above 150 Hz,
and each SFX peak (rendered through the same limiter).
"""
import base64
import sys

import numpy as np
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
secs = int(sys.argv[2]) if len(sys.argv) > 2 else 20
db = lambda x: 20 * np.log10(max(float(x), 1e-12))

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.on("pageerror", lambda e: print("[pageerror]", e))
    pg.goto(f"{base}/preview/audio.html")
    pg.wait_for_function("document.title === 'ready'")
    r = pg.evaluate(f"measure({secs})")
    b.close()

rate = r["rate"]
x = np.frombuffer(base64.b64decode(r["bed"]), dtype=np.float32)
y = x[3 * rate:]  # skip the 2.5-3 s pad attack
spec = np.abs(np.fft.rfft(y)) ** 2
f = np.fft.rfftfreq(len(y), 1 / rate)
share = spec[f >= 150].sum() / spec.sum()
bands = {lo: spec[(f >= lo) & (f < hi)].sum() / spec.sum() for lo, hi in [(0, 150), (150, 500), (500, 2000), (2000, 8000), (8000, rate / 2)]}
win = rate // 2
rms_w = [db(np.sqrt(np.mean(y[i:i + win] ** 2))) for i in range(0, len(y) - win, win)]
bed_rms = db(np.sqrt(np.mean(y ** 2)))
print(f"bed ({secs} s, rendered offline, master gain 1):")
print(f"  RMS          {bed_rms:6.1f} dBFS   (0.5 s windows: min {min(rms_w):.1f}, max {max(rms_w):.1f})")
print(f"  peak         {db(np.abs(x).max()):6.1f} dBFS")
print(f"  energy >150 Hz {share * 100:5.1f} %   bands: " + ", ".join(f"{lo}+ Hz {v * 100:.1f}%" for lo, v in bands.items()))
print("SFX peaks (same limiter):")
for n, d in r["sfx"].items():
    s = np.frombuffer(base64.b64decode(d), dtype=np.float32)
    pk = db(np.abs(s).max())
    print(f"  {n:9s} peak {pk:6.1f} dBFS   ({pk - bed_rms:+.1f} dB vs bed RMS)")
