"""Build the public CV from the private original: remove phone and GPA, fix the email, shrink the photo.

Usage: python tools/public_cv.py [cv.pdf] [public/cv/yuan-banny-albyan-cv.pdf]
       python tools/public_cv.py --check [pdf ...]   verify only (used by npm test); exit 1 on any hit
Redactions delete the underlying text (not just cover it); the script verifies that afterwards.
The phone number is located by pattern at run time and never written in this file.
"""
import os
import re
import sys

import pymupdf

EMAIL = "yuanalbyan7@gmail.com"
LINKEDIN = "https://www.linkedin.com/in/yuan-banny-albyan-670338312/"
PHONE = r"\+\s?62[\d\s-]{8,}"  # any Indonesian number with country code
GPA = r",\s?\d\.\d\d\s?/\s?4\.00"      # ", x.xx/4.00" after the degree
FORBIDDEN = [  # checked in the visible text AND every non-image stream
    PHONE,
    r"(?<![\d.])08\d{8,11}(?![\d.])",   # local form
    r"(?<![\d.])3\.53(?!\d)",           # the GPA alone, not inside coordinates like 103.534
    r"/4\.00",
    r"yuanalbyan13",                       # old email
]
# Bare digit runs: visible text only (embedded font programs contain random digit bytes).
FORBIDDEN_TEXT = [r"(?<![\d.])8\d{8,11}(?![\d.])"]


def verify(path):
    """Return the forbidden patterns found in the visible text or any non-image stream of `path`."""
    d = pymupdf.open(path)
    text = "".join(pg.get_text() for pg in d)
    streams = "".join((d.xref_stream(i) or b"").decode("latin-1") for i in range(1, d.xref_length())
                      if not d.xref_is_image(i))
    bad = [pat for pat in FORBIDDEN if re.search(pat, text) or re.search(pat, streams)]
    bad += [pat for pat in FORBIDDEN_TEXT if re.search(pat, text)]
    if EMAIL not in text:
        bad.append("new email missing")
    return bad


if len(sys.argv) > 1 and sys.argv[1] == "--check":
    paths = sys.argv[2:] or ["public/cv/yuan-banny-albyan-cv.pdf"]
    failed = {p: verify(p) for p in paths}
    for p, bad in failed.items():
        print(f"{p}: {'FAILED ' + str(bad) if bad else 'ok, no phone/GPA/old email in text or streams'}")
    sys.exit(1 if any(failed.values()) else 0)

SRC = sys.argv[1] if len(sys.argv) > 1 else "cv.pdf"
OUT = sys.argv[2] if len(sys.argv) > 2 else "public/cv/yuan-banny-albyan-cv.pdf"

doc = pymupdf.open(SRC)
p = doc[0]

# 1. Contact line: drop "phone | old email | linkedin |", rewrite it as "email | linkedin |".
span, number = next((s, m.group().strip()) for b in p.get_text("dict")["blocks"] for l in b.get("lines", [])
                    for s in l["spans"] if (m := re.search(PHONE, s["text"])))
ph = p.search_for(number)[0]
line = pymupdf.Rect(ph.x0 - 1, ph.y0, p.rect.x1, ph.y1)
p.add_redact_annot(line, fill=(1, 1, 1))

# 2. GPA: remove ", <gpa>/4.00" but keep the word before it intact.
for page in doc:
    for found in {m.group() for m in re.finditer(GPA, page.get_text())}:
        for r in page.search_for(found):
            page.add_redact_annot(pymupdf.Rect(r.x0 + 1.5, r.y0, r.x1, r.y1), fill=(1, 1, 1))
    page.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE)

c = span["color"]
rgb = tuple(((c >> s) & 255) / 255 for s in (16, 8, 0))
x, y, fs = ph.x0, span["origin"][1], span["size"]
for text, uri in [(EMAIL, f"mailto:{EMAIL}"), (" | ", None), (LINKEDIN, LINKEDIN), (" |", None)]:
    w = pymupdf.get_text_length(text, fontname="helv", fontsize=fs)
    p.insert_text((x, y), text, fontsize=fs, fontname="helv", color=rgb)
    if uri:
        p.insert_link({"kind": pymupdf.LINK_URI, "from": pymupdf.Rect(x, y - fs, x + w, y + 2), "uri": uri})
    x += w

# 3. Photo: 2700 px -> 600 px JPEG (also drops any embedded image metadata).
xref = p.get_images(full=True)[0][0]
pix = pymupdf.Pixmap(doc, xref)
if pix.alpha:
    pix = pymupdf.Pixmap(pix, 0)
p.replace_image(xref, stream=pymupdf.Pixmap(pix, 600, 600, None).tobytes("jpeg", jpg_quality=85))

doc.set_metadata({})
tmp = OUT + ".tmp"
doc.save(tmp, garbage=4, deflate=True, clean=True)
os.replace(tmp, OUT)

# Verify on the saved file: visible text and every decompressed stream.
bad = verify(OUT)
assert "Technology" in "".join(pg.get_text() for pg in pymupdf.open(OUT)), "redaction clipped neighbouring text"
if bad:
    sys.exit(f"FAILED: still contains {bad}")
print(f"{OUT}: ok, {os.path.getsize(OUT) // 1024} KB, no phone/GPA/old email in text or streams")
