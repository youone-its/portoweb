"""PortoWeb v2 media pipeline (DESIGN-v2 §5). Reads the owner's earlier site assets READ-ONLY and writes
web-ready, metadata-free files into public/media/. Re-runnable; nothing from the source is executed.

Usage: .venv/bin/python -I tools/media.py grab    # frame-grab sheets to pick video excerpts (shots/)
       .venv/bin/python -I tools/media.py build   # encode videos, posters, gallery, figures, logos
Caps (§5.4): detail clip <= 1.5 MB, preview loop <= 400 KB, poster <= 60 KB. Videos have NO audio track.
Images are re-encoded from pixels only, which drops EXIF/XMP/GPS/ICC (verified at the end).
"""
import os
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "MY-PORTOWEB" / "src" / "assets"
OUT = ROOT / "public" / "media"
WORK = ROOT / "assets-src" / "media-work"
FF = str(ROOT / ".venv/lib/python3.12/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2")

# Excerpts picked from the frame-grab sheets (start s, duration s). PENDING human confirmation (§5.4).
CLIPS = {
    "rl": ("vids/RL.mp4", 14.0, 10.0, "1280:-2"),            # detail FIG. 01, 720p: walking up stairs/terrain in sim
    "pinix": ("vids/pinix.mp4", 30.0, 10.0, "848:-2"),       # detail FIG. 02, native 848x478 (source < 720p); 30-40 s has no hand in frame
    # Vertical, native 478x850 (source < 720x1280). 13-18.5 s: the hand-tracking demo, student seen from
    # behind/side (least identifying). Children at an SLB: consent for this clip is an OPEN question.
    "interaksiku": ("vids/interaksiku.mp4", 13.0, 5.5, "478:-2"),
}
PREVIEW = ("vids/RL.mp4", 16.0, 5.0, "854:-2")              # WO-01 preview loop, 480p (stairs section)


def run(args):
    r = subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)


def grab():
    WORK.mkdir(parents=True, exist_ok=True)
    for name, every, width in (("RL", 2, 320), ("pinix", 3, 320), ("interaksiku", 1, 160)):
        run(["-i", str(SRC / "vids" / f"{name}.mp4"), "-vf",
             f"fps=1/{every},scale={width}:-2,drawtext=text='%{{pts\\:hms}}':x=4:y=4:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6",
             "-frames:v", "36", str(WORK / f"grab_{name}_%02d.png")])
        frames = sorted(WORK.glob(f"grab_{name}_*.png"))
        ims = [Image.open(f) for f in frames]
        cols = 10 if name == "interaksiku" else 6
        w, h = ims[0].size
        sheet = Image.new("RGB", (w * cols, h * ((len(ims) + cols - 1) // cols)))
        for i, im in enumerate(ims):
            sheet.paste(im, ((i % cols) * w, (i // cols) * h))
        sheet.save(ROOT / "shots" / f"v2_grab_{name}.png")
        print(name, len(ims), "frames ->", f"shots/v2_grab_{name}.png")


def encode(name, src, start, dur, scale, crf_mp4, crf_webm, maxrate):
    """H.264 MP4 + AV1 WebM, no audio track (-an), faststart, yuv420p."""
    common = ["-ss", str(start), "-t", str(dur), "-i", str(SRC / src), "-an", "-vf", f"scale={scale}:flags=lanczos,fps=30"]
    run([*common, "-c:v", "libx264", "-preset", "slow", "-crf", str(crf_mp4), "-maxrate", maxrate, "-bufsize", maxrate,
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT / f"{name}.mp4")])
    # WebM is opt-in (--webm). Measured on this footage, both VP9 (crf 37-42) and SVT-AV1 (crf 37-42)
    # came out LARGER than the H.264 MP4s (e.g. pinix: 1.41 MB mp4 vs 4.25 MB VP9 / 3.03 MB AV1), so the
    # site ships H.264 only (universal support, smallest file).
    if "--webm" not in sys.argv:
        return
    run([*common, "-c:v", "libsvtav1", "-crf", str(crf_webm), "-preset", "6", "-svtav1-params", "tune=0",
         "-pix_fmt", "yuv420p", str(OUT / f"{name}.webm")])


def poster(name, src, at, scale):
    tmp = WORK / f"{name}-poster.png"
    run(["-ss", str(at), "-i", str(SRC / src), "-frames:v", "1", "-vf", f"scale={scale}:flags=lanczos", str(tmp)])
    save_avif(Image.open(tmp), OUT / f"{name}-poster", 60_000)


def clean(im):
    """Pixels only: a fresh image carries no EXIF/XMP/GPS/ICC. Applies the EXIF orientation first."""
    im = ImageOps.exif_transpose(im).convert("RGB")
    out = Image.new("RGB", im.size)
    out.paste(im)
    return out


def save_avif(im, base, cap, webp=True):
    """AVIF under `cap` bytes (quality stepped down if needed) + a WebP fallback."""
    for q in (62, 55, 48, 42, 36, 30):
        im.save(f"{base}.avif", quality=q)
        if os.path.getsize(f"{base}.avif") <= cap:
            break
    if webp:
        im.save(f"{base}.webp", quality=80, method=6)


def fit(im, max_w):
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    return im


def crop_ratio(im, ratio, anchor_y=0.5):
    """Crop to width/height `ratio`, keeping full width or height; anchor_y picks the vertical band."""
    w, h = im.size
    if w / h > ratio:
        nw = round(h * ratio)
        x = (w - nw) // 2
        return im.crop((x, 0, x + nw, h))
    nh = round(w / ratio)
    y = round((h - nh) * anchor_y)
    return im.crop((0, y, w, y + nh))


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)
    # Videos (detail clips + the WO-01 preview loop) and their posters.
    encode("rl", *CLIPS["rl"], crf_mp4=30, crf_webm=40, maxrate="1100k")
    encode("pinix", *CLIPS["pinix"], crf_mp4=28, crf_webm=38, maxrate="1100k")
    encode("interaksiku", *CLIPS["interaksiku"], crf_mp4=27, crf_webm=37, maxrate="1100k")
    encode("rl-preview", *PREVIEW, crf_mp4=32, crf_webm=42, maxrate="600k")
    poster("rl", CLIPS["rl"][0], CLIPS["rl"][1] + 0.5, "1280:-2")
    poster("pinix", CLIPS["pinix"][0], CLIPS["pinix"][1] + 0.5, "848:-2")
    poster("interaksiku", CLIPS["interaksiku"][0], CLIPS["interaksiku"][1] + 0.5, "478:-2")
    poster("rl-preview", PREVIEW[0], PREVIEW[1] + 0.3, "854:-2")

    img = SRC / "img"
    # Gallery (§5.3, all 6 cleared in BRIEF §13): display size + a full-size link target (<= 1600 px).
    gallery = {
        "fia2": (clean(Image.open(img / "fia2.jpeg")), 16 / 9, 0.5),
        "mentorarm": (None, 4 / 5, 1.0),
        "gm": (clean(Image.open(img / "gm.jpeg")), 16 / 9, 0.45),
        "hiling": (clean(Image.open(img / "hiling.jpeg")), 4 / 5, 0.5),
        "firstday": (clean(Image.open(img / "firstday.jpeg")), 16 / 9, 0.45),
        "ara": (None, 4 / 5, 0.5),
    }
    # mentorarm (§5.3): the spec's "bottom ~55 %" would cut the arm itself in half (it spans ~29-58 %), so
    # crop from 27 %: arm + workbench; the passer-by's torso and shirt logo are gone (legs/feet only).
    m = clean(Image.open(img / "mentorarm.jpeg"))
    m = m.crop((0, round(m.height * 0.27), m.width, m.height))
    gallery["mentorarm"] = (m, 4 / 5, 0.0)
    # ara: Instagram screenshot -> the photo only, without the app chrome (BRIEF §13). Box found by
    # inspecting the screenshot (see ARA_BOX); verified visually in shots/v2_media_check.png.
    a = clean(Image.open(img / "ara.jpeg"))
    gallery["ara"] = (a.crop(ara_box(a)), 4 / 5, 0.5)
    for name, (im, ratio, anchor) in gallery.items():
        framed = crop_ratio(im, ratio, anchor)
        save_avif(fit(framed, 960 if ratio > 1 else 640), OUT / f"floor-{name}", 120_000)
        save_avif(fit(im, 1600), OUT / f"floor-{name}-full", 400_000, webp=False)
    # Project figures (§5.4).
    save_avif(fit(clean(Image.open(img / "fia3.png")), 1280), OUT / "abinara-fia3", 120_000)
    save_avif(fit(clean(Image.open(img / "storavest.jpeg")), 1280), OUT / "storavest-dashboard", 120_000)
    b = clean(Image.open(img / "bisnis.png"))
    b = b.crop((0, 0, round(b.width * BISNIS_KEEP), b.height))  # drop the cut-off "See Demo Dashboar" button (right side)
    save_avif(fit(b, 1280), OUT / "storavest-landing", 120_000)
    # Crew logos: 128 x 80 (2x of the 64 x 40 plate), contained on white, original colours.
    for name, f in (("abinara", "logoabinara.jpg"), ("storavest", "storavest.png"), ("rahmat", "rahmat.png"), ("brics", "brics.png")):
        lg = Image.open(img / f).convert("RGBA")
        plate = Image.new("RGBA", (128, 80), (255, 255, 255, 255))
        lg.thumbnail((112, 64), Image.LANCZOS)
        plate.alpha_composite(lg, ((128 - lg.width) // 2, (80 - lg.height) // 2))
        plate.convert("RGB").save(OUT / f"crew-{name}.webp", quality=88, method=6)
    report()


# ara.jpeg (Instagram screenshot, 610 x 1356): the post photo spans y ~184-888 (fractions below), between
# the app header and the mute badge / action bar. BRIEF §13: crop to the image content, no app chrome.
ARA_TOP, ARA_BOTTOM = 0.136, 0.655
BISNIS_KEEP = 0.76  # keep the left 76 % of the landing page


def ara_box(im):
    return (0, round(im.height * ARA_TOP), im.width, round(im.height * ARA_BOTTOM))


def report():
    print("file                         bytes")
    for f in sorted(OUT.iterdir()):
        print(f"{f.name:28s} {f.stat().st_size:>9,}")
    bad = []
    for f in OUT.iterdir():
        if f.suffix in (".avif", ".webp"):
            im = Image.open(f)
            if im.getexif() or any(k in im.info for k in ("exif", "xmp", "icc_profile")):
                bad.append(f.name)
    caps = {".mp4": 1_500_000, ".webm": 1_500_000}
    over = [f.name for f in OUT.iterdir() if f.suffix in caps and f.stat().st_size > (400_000 if "preview" in f.name else caps[f.suffix])]
    over += [f.name for f in OUT.glob("*-poster.avif") if f.stat().st_size > 60_000]
    print("metadata found in:", bad or "none")
    print("over cap:", over or "none")


if __name__ == "__main__":
    {"grab": grab, "build": build, "report": report}[sys.argv[1] if len(sys.argv) > 1 else "build"]()
