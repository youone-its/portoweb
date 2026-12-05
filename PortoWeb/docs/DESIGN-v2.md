# PortoWeb: Design Addendum v2 ("Route Card, Shift Mode")

Status: **APPROVED by the human 2026-12-03** (rev 2; see BRIEF §11–§13).
Author role: ux-designer. Extends `docs/DESIGN.md` (approved) and `docs/design-tokens.css`. Where this file conflicts with them, this file wins **only after approval**.
Method: the **awwwards** skill (phases 0–2: concept statement, art-direction tokens, one signature moment, self-score) plus a manual unslop pass (§8).
Inputs: BRIEF §9–§12, `shots/v11_sheet.png`, `v11b_sheet.png`, `v11_preview_home.png`, `final_home_390x844_dark.png`, `src/site/content.js`, `src/styles/main.css`, `assets-src/MY-PORTOWEB/src/data.js` and its `assets/` (read-only).

**Changes in rev 2:**
- §0 is new: concept statement, the signature moment, the effects budget (what got demoted or cut) and the self-score.
- §3: the splash is now full-screen (W1).
- §1: proficiency bars and mass are removed (W3).
- §5: media mapping filled in (W4); the gallery is consent-safe and works with 2 photos (W5).
- §4: the rift is quieter (3 cracks, no sound).

---

## 0. Concept, signature moment, effects budget

### 0.1 Concept statement
> **This site is about a student who builds legged robots, and it feels like a working night shift on his own assembly line, because you scroll and his three real robots are put together joint by joint, tested, and shipped.**

The no-animation test passes. With every effect off (Lite, reduced motion), the idea still reads: a route card with stations, work orders, a test log and stills of the finished robots. Shift Mode (the tactical layer) is a **register on top of the paperwork, not a second concept**. It only *scores* the line: ops passed and units locked. It never adds a new kind of event.

### 0.2 The signature moment: "Built on the line"
I considered three candidates:

| Candidate | Expresses the concept? | Describable out loud? | Repeatable / has depth? | Verdict |
|---|---|---|---|---|
| **Scroll-driven assembly**, with the splash as its opening shot | Yes. It *is* the concept: he builds robots. | "You scroll and his robots assemble themselves, joint by joint." | Scrub back and they come apart. Velocity is visible in the sparks and clicks. The arm follows the cursor once it's built. | **Chosen** |
| Rift page transition | No. It says "game", not "robots". | Yes | Plays on every navigation, so it wears thin | Support at most, quieted (§4) |
| Lock-in | Partly | Yes | No. It's a 0.5 s payoff with no input. | It's the **resolving beat** of the signature, not a moment of its own |

The splash isn't a separate moment. It's **shot 1 of the same camera**: one spline from the street, through the workshop window, onto the line. The splash shows where the line is; the scroll then runs the line.

```
NAME:      Built on the line
TRIGGER:   first load (opening shot, once per session) → native scroll (OP 00–50)
PHASES:    street → window → line start (splash, 3.6 s)
           → per star robot: chassis drops → parts seat joint by joint (scrubbed)
           → LOCK IN (520 ms payoff) → test run on the belt → walk-off at Dispatch
DURATION:  splash 3.6 s; assembly is scroll-scrubbed (no clock)
INPUT:     scroll (wheel, keys, touch, scrollbar; never hijacked); cursor or touch aims the finished arm.
           Discoverable in under 3 s: the splash lands on the line and the first part is visibly hanging at OP 10.
FALLBACK:  no WebGL2 / boot timeout → stills of each finished robot plus the Lite line (same copy, same route card)
MOBILE:    same scrub, one robot in frame, DPR ≤ 1.5. The arm follows the touch point on drag inside the
           viewing window. Sparks capped at 12.
REDUCED:   no splash. Each station shows its robot fully assembled in a static pose. The route card and
           the unit card still flip to LOCKED IN as each station is reached (a state change, not motion).
FIRST 3s:  the workshop at night/dawn, the camera moving to the lit window, the boot counter counting real
           bytes, and Skip buttons visible from 0 ms
```

### 0.3 Effects budget: everything else gets quieter
Choreography rule (skill §05): **anchor** = the assembly. **Support** = what makes a part seating feel physical. **Detail** = readouts. Anything that doesn't serve one of those three is cut or demoted.

| Effect | Role | Change in rev 2 |
|---|---|---|
| Scroll assembly, camera, belt, gaits, arm follow | **Anchor** | Unchanged |
| Splash fly-through | Anchor (opening shot) | Shortened from 4.2 s to **3.6 s** |
| Weld sparks + flash | Support (a part seating) | Unchanged per seat. **Camera shake only at lock-in** (once per robot), not on every part. |
| Servo clicks | Support | Unchanged (rate limit 8/s) |
| Lock-in (band, plate, brackets, sound) | Support (the payoff of each robot) | Kept. It now **absorbs** the scan and the measurement chips (next two rows). |
| Laser scan | Detail → **merged into lock-in** | Fires only as part of lock-in (once per robot). No other triggers. |
| Measurement chips (H/W) | Detail → **merged into lock-in** | Visible for 2.5 s during lock-in, then fade. The unit card holds the values permanently. They no longer duplicate the card all the time. |
| Kill feed | Detail → **cut to 4 events per visit** | Station-pass items are **cut** (the shift bar already shows them). It now posts only the 3 lock-ins plus `ROUTE COMPLETE`. **Max 1 on screen** at every breakpoint. |
| PASS stamps | Detail → **one thump per visit** | Shift-bar segments and test-log tags become **static**: no rotation, no thump animation, no stamp sound. The single animated, inked stamp is `ROUTE COMPLETE` at OP 50. |
| Decode/typing text reveal (A4.4) | Detail | Station h2 titles only, once, ≤ 300 ms. Never body copy, buttons or numbers. |
| Crosshair cursor | Detail | Only over the visible canvas region. The normal cursor stays over panels and controls. |
| Lamp glow, beams, haze, bloom | Ambience | Dark theme only at strength; bloom lowered (§2). No change in light. |
| Hazard stripes | Detail | **2 uses** (down from 3): the lock-in band and the X slot edge. The shift-bar underline is cut. |
| Rift transition | Support (between pages) | **Quieter:** 3 cracks (was 5), 520 ms (was 640), no horizontal jitter, **no sound** (§4) |
| Factory-shutter transition | — | Replaced by the rift (V4) |

Net result: per home visit, attention-grabbing events drop from about 20 (7 feed items, 6 animated stamps, 3 scans, shake on all 58 joints) to **8**: the splash, 3 lock-ins, 3 lock-in feed items, and 1 route-complete stamp. Every one of them is attached to the signature.

### 0.4 Awwwards self-score (pessimistic, before any browser measurement)

| Criterion (weight) | Score | Why |
|---|---|---|
| **Design** (40 %) | **6.8** | Strong: a real type system (variable Archivo widths + Martian Mono), one accent family, token discipline, and an inner-page language that matches home (work-order sheets). Weak: the tactical layer adds a second shape vocabulary that has to be held to the cap in §1.1. The 404 and project pages haven't been re-audited for Shift Mode consistency. |
| **Usability** (30 %) | **6.4** | Strong: native scroll, the route card as navigation, Lite, reduced-motion design, 44 px targets. Weak: a **full-screen 3.6 s splash** (W1) is exactly what jurors mark down, even when skippable. And LCP, INP and 60 fps with three robots plus bloom on a mid-range phone are **unmeasured**. |
| **Creativity** (20 %) | **7.6** | One concept, one describable signature, and the robots are the owner's own CAD, which no template can copy. Risk: 3D-on-scroll portfolios are common, and the shooter layer could read as borrowed if it grows. |
| **Content** (10 %) | **5.8** | Real copy, real robots, real numbers. But **3 of 6 projects have no media** (shared placeholder; anti-pattern RED #2 "placeholder content"), the gallery has 2 photos, and the old captions need rewriting. |
| **Weighted** | **≈ 6.7** | Honorable Mention territory, not SOTD yet |

Highest-leverage fixes, with the predicted gain:
1. **Real media for the three empty projects** (one screenshot each is enough), or a typographic "no figure" sheet instead of placeholder art. Content +1.0, Design +0.2 → ≈ +0.2 overall.
2. **Measure and fix performance on a throttled mid-range Android** (LCP < 1.5 s, sustained 60 fps at OP 40). This needs the audit procedure, not guesses. Usability +0.6 → ≈ +0.2.
3. **Keep the splash fast to escape** (Skip visible at 0 ms, any input ends it, under 4 s) and consider making it shorter again once it's built. Usability +0.3.

---

## 1. Tactical layer (V1)

### 1.1 Shape language
Every shape has a workshop origin: cut corners are chamfered sheet-metal brackets, stripes are floor safety tape, brackets are vision-QC fiducials, and the score bar is a shift board.

| Element | Spec | Used on (only these) |
|---|---|---|
| **Chamfer S** | `--cut-s: 6px`. Top-left and bottom-right corners cut: `clip-path: polygon(var(--cut-s) 0, 100% 0, 100% calc(100% - var(--cut-s)), calc(100% - var(--cut-s)) 100%, 0 100%, 0 var(--cut-s))` | Shift-bar segments, stat ticks, ability key caps |
| **Chamfer M** | `--cut-m: 10px`, same polygon | Kill-feed item, ability slot headers, splash buttons |
| **Chamfer L** | `--cut-l: 16px` | Unit card |
| **Hazard stripe** | `repeating-linear-gradient(135deg, var(--hazard-a) 0 6px, var(--hazard-b) 6px 12px)`. Hard stops, so it's a pattern, not a gradient. | **2 uses only:** the lock-in band (24 px) and the X slot's left edge (4 px). Never behind text. |
| **Corner brackets** | 14 px L-shapes, 2 px, `--line-strong` (idle) / `--accent-text` (locked), drawn as 8 `linear-gradient` layers on a `::before` | The unit card, and the 3D viewing window around the star robot (DOM overlay, `aria-hidden`) |

**Focus rule:** `clip-path` also clips `outline`, so never clip a focusable element itself. The chamfer goes on `::before` (fill) and `::after` (1 px border made from an outer and an inner polygon). The element keeps a rectangular 3 px `--focus` outline at 2 px offset.
Text panels (stations, work orders, spec sheets) **stay square**.

### 1.2 Shift bar: replaces the route-card rail (W2)
**Desktop/tablet (≥ 600 px):** 44 px under the header, solid `--surface`, 1 px bottom `--line-strong`.
```
│ OPS PASSED 03 │ ◤00◢ ◤10◢ ◤20◢ ▐OP 30 · WORK ORDERS▌ ◤40◢ ◤45◢ ◤50◢ │ 02/03 UNITS LOCKED │
```
- **Scores:** left is `OPS PASSED` with a 2-digit numeral (Martian Mono `wght 700`, `--step-1`). Right is `UNITS LOCKED n/03`.
- **Segments:** an `<ol>` of 7 links, each ≥ 56 × 44 px, Chamfer S.
  - *Ahead:* 1 px `--line-strong` outline, `--ink-2` code.
  - *Current:* `--surface-2` fill, label expanded to `OP 30 · WORK ORDERS`, `aria-current="step"`.
  - *Passed:* `--accent-fill` fill, `--on-accent` code, and a **static** `PASS` tag under it (14 px mono, not rotated), plus visually hidden "(done)".
- **Tablet (768):** the current segment shows its code only; the station name moves into the left score cell.
- **Mobile (< 600 px):** one 44 px button, `OP 30/50 · WORK ▰▰▰▱▱▱▱ 2/3`, which opens the existing station sheet. This also fixes v1's 32 px strip height.

### 1.3 Kill feed (demoted: lock-ins and route complete only)
- **Events, 4 per visit:**
  - `FIAMV1 ▸ LOCKED IN · 12 DOF`
  - `PHYNIX2 ▸ LOCKED IN · 26 DOF`
  - `FIAMMETTAV2 ▸ LOCKED IN · 20 DOF`
  - `LINE ▸ ROUTE COMPLETE`
  
  Each fires on the first forward crossing only.
- **Look:** Chamfer M plate, 36 px tall, `--surface`, 1 px `--line-strong` border, 3 px `--accent-fill` left edge, mono `--step--1` `--ink` text. A 12 px unit glyph (4-leg / 6-leg + arm / 4-leg + arm silhouette, 1.5 px strokes).
- **Position:** 12 px under the shift bar, right-aligned to the grid margin. Mobile: full width minus margins. **Max 1 on screen.**
- **Timing:** in 180 ms (12 px slide + fade, `--ease-snap`), hold 3.2 s, out 240 ms.
- `pointer-events: none`, not focusable. It's hidden while keyboard focus is inside a station panel (2.4.11).
- **a11y:** the visual feed is `aria-hidden`. One visually hidden `role="status"` (polite) announces "Phynix2 locked in", at most once every 2 s, coalesced. Pause line on = suppressed.

### 1.4 Unit cards
UI copy says "Unit card". Roles are workshop words (not shooter class names). **No mass** (W3).

| | **Fiamv1** | **Phynix2** | **FiammettaV2** |
|---|---|---|---|
| Role | **RUNNER**: "Small, light, first to walk. Our gait test bed." | **UTILITY**: "Six legs for stability, one arm for work." | **HEAVY HANDLER**: "Our biggest: carries the arm at working height." |
| DOF (bar max 26) | 12 → 5/10 | 26 → 10/10 | 20 → 8/10 |
| Legs (max 6) | 4 → 7/10 | 6 → 10/10 | 4 → 7/10 |
| Arm | `NONE` → 0/10 | 6 DOF + gripper → 10/10 | 6 DOF + gripper → 10/10 |
| Height (max 1.01 m) | 0.35 m → 3/10 | 0.49 m → 5/10 | 1.01 m → 10/10 |
| Width (max 1.19 m) | 0.58 m → 5/10 | 0.48 m → 4/10 | 1.19 m → 10/10 |

Sources: DOF from `*.joints.json` and the on-site chips; H/W are the values the site already measures. Bars are normalised to the largest robot and rounded to 10 ticks.

```
◤───────────────────────────────────┐
│ UNIT 02 / 03             PHYNIX2  │  mono / Archivo wdth 118 wght 760, step-2
│ UTILITY                           │  mono, accent-text
│ Six legs for stability, one arm   │  step-0, ink-2
│ for work.                         │
│ DOF         26  ▰▰▰▰▰▰▰▰▰▰        │  value always printed
│ LEGS         6  ▰▰▰▰▰▰▰▰▰▰        │
│ ARM      6+GRP  ▰▰▰▰▰▰▰▰▰▰        │
│ HEIGHT  0.49 M  ▰▰▰▰▰▱▱▱▱▱        │
│ WIDTH   0.48 M  ▰▰▰▰▱▱▱▱▱▱        │
│ ASSEMBLING  19/26                 │  live joint count while scrubbing
│▚▚▚▚▚▚▚▚▚▚ LOCKED IN ▚▚▚▚▚▚▚▚▚▚▚▚▚│  hazard band, text on a solid ink plate
└───────────────────────────────────◢
```
- **Stat ticks:** 14 × 8 px Chamfer S, 2 px gap. Filled = `--accent-fill`; empty = 1 px `--line-strong` outline. Bars render already filled. There's **no count-up animation**.
- **Markup:** `<section aria-labelledby>` with a `<dl>`. Bars are `aria-hidden`; each `<dd>` holds the value.
- **Placement:**
  - Each star's station: Fiamv1 at OP 10, Phynix2 at OP 20, FiammettaV2 at OP 30.
  - Desktop: cols 10–12, bottom of the viewing area.
  - Tablet: under the viewing window, right-aligned.
  - Mobile: inside the panel after the h2, compact (DOF / H / W `<dl>`, no bars, plus the LOCKED IN band).
  - OP 40: a 3-row **roster table** (unit · role · DOF · status), not a card grid.

**Lock-in** fires when the last joint seats (end of the assembly window, about p 0.8 at OP 10 and p 0.9 at OP 20). FiammettaV2 arrives pre-assembled, so it fires when the belt stops (p 0.15).
1. 0–220 ms: the hazard band wipes in left to right (`clip-path: inset(0 100% 0 0)` → `inset(0)`, `--ease-snap`).
2. 120–280 ms: the LOCKED IN plate scales 1.08 → 1 (`--ease-servo`). The brackets slide in 4 px and turn `--accent-text`. One small camera shake (`--scene-shake`).
3. 200 ms: one laser scan passes over the robot, and the H/W chips appear for 2.5 s. The kill feed posts.

Total 520 ms. Scrubbing back past the threshold resets the card silently. It re-fires once if crossed forward again; the feed doesn't.

**Sound (original, Web Audio):** a clamp (sine 140 → 70 Hz, 90 ms, −18 dB), then a confirm made of two 50 ms filtered square blips (523 / 784 Hz, 30 ms apart, −22 dB). It goes through the servo rate limiter and plays only when sound is on.

### 1.5 Skill abilities (OP 20)
Phynix2's legs come in pairs, so each pair is one slot with **2 charges**, and the arm is the ultimate:

| Key | Slot | Charges (v1 rows, order kept) | Fitted part |
|---|---|---|---|
| **Q** | CONTROL | 01 Robotics and ROS · 02 Teaching robots to walk in simulation | Front legs |
| **E** | SENSE | 03 Seeing with cameras · 04 Connected devices | Middle legs |
| **C** | SHIP | 05 Websites and web apps · 06 Phone apps and AR | Rear legs |
| **X** | REACH (ultimate) | 07 Making an arm reach exactly where it should | Arm + gripper |

```
◤Q◢ [icon] CONTROL                     ◆◆   key cap 28×28 · icon 24 · 2 charge pips fill as each leg seats
    01 Leg, left front · Robotics and ROS                 FITTED  ▸ Spec
    02 Leg, right front · Teaching robots to walk in sim  FITTED  ▸ Spec
◤E◢ [icon] SENSE ...
▌◤X◢ [icon] REACH · ULTIMATE           ◆    4px hazard left edge; accent-fill key cap
```
- **No proficiency bars** (W3). The `FITTED` state and the Spec disclosure carry the content.
- **Icons:** original, 24 × 24, 2 px stroke, square caps, inline SVG, `aria-hidden`.
  - Q: two-segment leg linkage.
  - E: chamfered aperture with a centre dot and side ticks.
  - C: open box with an arrow leaving it at 45°.
  - X: three-segment arm ending in a two-prong gripper inside a target ring.
- **Q/E/C/X are labels only** (W2). There are no key handlers, so nothing collides with screen-reader quick-nav (e/c/x/q in NVDA/JAWS browse mode) or WCAG 2.1.4.

---

## 2. Theme swap (V2, approved in W2)

The light theme is unchanged. Dark-theme robots become satin white/silver with graphite servos and orange caps. The body `#CDD1D5` against `--scene-bg` is about **12.3:1** (gunmetal was about 6:1).

| Token (both dark blocks) | v1.2 | **v2** |
|---|---|---|
| `--scene-robot-base` / metalness / roughness | `#8E949A` / 0.85 / 0.38 | **`#CDD1D5` / 0.25 / 0.42** |
| `--scene-robot-dark` / metalness / roughness | `#1C1F22` / 0.3 / 0.55 | **`#3A3F45` / 0.3 / 0.5** |
| `--scene-robot-joint` / metalness / roughness | `#1C1F22` / 0.3 / 0.55 | **`#F05A14` / 0 / 0.5** |
| `--scene-robot-accent` / metalness / roughness | `#C8743A` / 1 / 0.3 | **`#F05A14` / 0 / 0.45** |
| `--scene-env-intensity` | 0.25 | **0.35** |
| `--scene-lamp-intensity` | 40 | **30** |
| `--scene-rim-intensity` | 0.6 | **0.35** |
| `--scene-exposure` | 1.1 | **1.0** |
| `--scene-bloom` | 0.8 | **0.55** |
| `--scene-bloom-threshold` *(new)* | n/a | **0.9** (dark) / 0.95 (light) |
| `--scene-flash` | 0.5 | **0.35** |

- **Bloom and sparks:** the threshold means only the lamps, window, sparks and scan bloom; the white body doesn't. Orange sparks read better on the white body without needing a higher count.
- **QA check:** at OP 20 p 0.5 in dark, clipped (`#FFFFFF`) body pixels must be ≤ 5 %.
- **Stills:** re-render `public/img/stills/*-dark.*`.

The owner's own render (`fia2.jpeg`, white body with black legs) confirms this look matches the real robots.

---

## 3. Splash (V3): full-screen "Night shift" walk-in (W1)

### 3.1 Contract
- **Coverage:** full-screen on the **first home visit per session**.
- **Never shown with:** reduced motion, no WebGL2, Save-Data, Lite, a URL hash, a reload in the same session, back/forward, or Pause line on.
- **Duration:** 3.6 s.
- **Ending it:** a **Skip** button, **any key**, or **any click/tap/wheel/touch** ends it at once.
- **LCP:** the hero HTML is painted underneath from the first frame, so it stays the LCP element.

### 3.2 How LCP stays on the hero h1 (and stays fast)
1. **Decide before first paint.** A tiny inline `<head>` script (next to the theme script) checks, synchronously:
   - `sessionStorage` (has the splash already been seen?)
   - `location.hash` and the pathname
   - `matchMedia('(prefers-reduced-motion: reduce)')`
   - `navigator.connection?.saveData`
   - the Lite preference and the Pause preference
   - `'WebGL2RenderingContext' in window` (a cheap check; no context is created in `<head>`)
   
   If everything passes, it sets `html[data-splash]` and writes the session flag right away, so a reload mid-splash doesn't replay it.
2. **Paint the hero normally.** The hero panel (h1, pitch, CV, email) is in the HTML and painted in frame 1 with the preloaded Archivo. The splash never sets `opacity: 0`, `visibility: hidden` or `display: none` on the hero, because any of those would remove it from LCP.
3. **Cover it with a "splash plate", not a canvas.** `html[data-splash] .splash` shows a `position: fixed` plate that's already in the HTML: a solid sky colour plus an **inline SVG** silhouette of shot 1 (workshop, lit window, lamp pole, about 3 KB). It also holds the boot readout and the two buttons. Plain SVG shapes and small mono text aren't larger LCP candidates than the h1, and canvas is never an LCP candidate. Chrome's LCP doesn't account for occlusion, so the h1 is still reported at first paint.
4. **The 3D takes over the plate.** When three.js and the scene are ready (≤ 1.5 s, `--splash-ready-max`), the canvas is raised above the hero, under the plate's controls. Shot 1's first rendered frame matches the SVG composition, and the plate's SVG fades out over 200 ms. If the scene isn't ready in time, the plate fades out (200 ms) and there's no fly-through.
5. **Fail-safes.**
   - **Module fails to load:** a CSS animation on the plate (`animation: splash-out 200ms 4s forwards`) hides it at 4 s anyway.
   - **Skipping before the module loads:** the inline head script also adds capture-phase `keydown` and `pointerdown` listeners that remove `data-splash`, so Skip works even before (or without) the main module.
6. **QA verification:** a `PerformanceObserver('largest-contentful-paint')` entry's element must be the hero `h1`, with `startTime` < 1.5 s on a throttled 4G mid-range profile. That's the skill's target; the site budget is 2.5 s. The plate is `position: fixed`, so removing it shifts nothing (CLS 0).

The **perceived** wait is real, though. A visitor who doesn't interact sees the hero after 3.6 s, and that's the usability cost the self-score records. The mitigations are a Skip button visible at 0 ms, any input skips, and a direct CV link on the plate (Decision 3).

### 3.3 Boot counter and sound gate: absorbed by the splash
- **Boot counter:** on splash visits, the plate shows it at bottom-left: `SYSTEM BOOT 064 %` plus the latest real log line (`fiamv1.opt.glb 412 KB ok`), counted in real bytes, `tabular-nums`, `role="progressbar"`. When the splash ends, the readout **hands off** to the hero's boot chip in the same position. If it's already at 100 %, the chip just reads `LINE READY`. There's no second counter.
- **Sound gate:** BRIEF §10 A1 sets the music bed + ambience **on by default, starting at the first gesture**. On splash visits the in-hero "Enter with sound / Enter quietly" pair **doesn't appear**, because the splash makes that choice:
  - **[Skip intro]** (primary): ends the splash. It's a user gesture, so it **also starts audio** (if the saved sound preference isn't off).
  - **[Skip, sound off]** (secondary): ends the splash and sets Sound off (persisted).
  - **Any other click, tap or key:** ends the splash and starts audio, same as Skip intro. One click both skips and starts sound. Exception: browsers don't treat Esc as user activation, so Esc skips but audio waits for the next gesture.
  - **The splash plays out with no input:** no audio, since there was no gesture. The hero shows the usual Sound toggle in the header, and audio starts on the first click or key anywhere (A1, unchanged).
- On non-splash visits (reduced motion, reloads and so on), the in-hero G1 gate stays exactly as in v1.

### 3.4 Built from primitives (≈ 8–12 KB gzip JS + 3 KB SVG plate; budget ≤ 150 KB)
The workshop shell is built **around the existing line**, so OP 00 sits just inside the window. One camera spline goes from outside to the exact hero camera pose, with no scene swap. The exterior meshes are disposed after the splash.
- **Shell:** box 12 × 4 × 8 m with a gable roof (2 planes). Corrugated cladding is a 64 × 8 CanvasTexture used for both colour and bump. One 1.6 × 1.0 m window with cross mullions. A closed roller door stencilled `LINE 01` (canvas text, Martian Mono).
- **Ground:** dark = wet asphalt (roughness 0.3, reflects the window); light = pale concrete (0.9).
- **Light:** dark = a lamp pole (SpotLight `#FFB27A`, no shadows) plus the window as a blooming emissive plane; light = overcast dawn, hemisphere light only.
- **Sky:** a flat colour from tokens.

### 3.5 Storyboard (3.6 s, `--dur-splash`)

| Shot | Time | Camera | Scene / UI |
|---|---|---|---|
| 1 Establish | 0.0–0.4 s | Static wide, 14 m out, eye height 1.6 m | SVG plate → first 3D frame (same composition). Boot counting; both Skip buttons visible. |
| 2 Approach | 0.4–1.4 s | Dolly to 3 m, rising to the window's centre, `--ease-in-out` | Lamp pole passes frame-left |
| 3 Through the glass | 1.4–2.0 s | Accelerate through the window; mullions sweep past the frame edges at about 1.7 s; near plane 0.05 | Exterior hidden at the crossing; the line appears out of the interior fog |
| 4 Land | 2.0–3.2 s | Decelerate into the **exact hero pose** (position, quaternion, fov from the OP 00 key), `--ease-out` | Dark: OP 00 lamp 0 → 30 (M2 moved here). Light: beacons on. Belt starts its 20 % crawl. |
| 5 Become the hero | 3.2–3.6 s | Holds | **The splash turns into the hero:** the canvas's `clip-path` retracts to its hero region (desktop: `inset(0 0 0 <panel width>)`, uncovering the panel on the left; mobile: `inset(0 0 66% 0)`, down to the 34 svh viewing window). The buttons fade; the counter hands off. Then the canvas drops back to `--z-canvas`. |

**Skip:** cuts to the end of shot 5 (150 ms fade of the overlay, then the same `clip-path` end state, instant). The key or click still does its normal job.

### 3.6 Accessibility of the splash
- **Keyboard:** **any key, including Tab**, ends the splash. So keyboard focus can never land on a hero control hidden under the plate (2.4.11), and Tab still moves focus normally (to the skip link).
- **Plate markup:** a `<div class="splash" role="presentation">`. The SVG and progress bar are `aria-hidden`, except the two buttons, which are real `<button>`s. Screen-reader users in browse mode read the hero underneath as usual. The splash adds nothing they need.
- **2.2.2:** it ends by itself at 3.6 s (< 5 s), and can be stopped any time.
- **2.3.1:** no flashing. The window glow is static.

---

## 4. Rift transition (V4), quieted

- **Look:** the outgoing page fractures along **3** thin jagged horizontal cracks, at y = 22 %, 50 % and 78 % of the viewport. The cracks show orange crack light with sparse pixel static, then tear open vertically until bands of the new page meet.
- **Geometry:** each crack edge is a 14-vertex polyline (x evenly spaced ±3 %, y ±0.8 vh, 2 fork dips of 1.6 vh). It's **fixed**, generated once at build time by `src/site/generate.js` into the CSS. Matching vertex counts let `clip-path: polygon()` interpolate. All 3 bands are one polygon joined by zero-width bridges along x = 0.
- **Pixels:** the `::view-transition` backdrop is `--rift-crack` plus a 64 × 64 1-bit noise tile (inline SVG data URI, < 1 KB, `image-rendering: pixelated`, scaled 3×) in `--rift-noise` at 35 %. Horizontal jitter is **cut**.

| Phase | Time | Old page | New page |
|---|---|---|---|
| Fracture | 0–140 ms | Cracks open to 3 px (crack light shows), `--ease-snap` | Hidden (zero-height bands) |
| Tear | 140–460 ms | Bands shrink to zero, `--ease-tear`, 30 ms stagger from the centre | Bands grow and meet, 2 px behind, so a seam of crack light is visible |
| Seal | 460–520 ms | n/a | Full; the static fades |

- **Colours:**
  - Light: crack `#F05A14`, static `#15181C`.
  - Dark: crack `#C8743A`, static `#E8E6E1`.
- **Technique:** cross-document View Transitions, extending the existing `@view-transition` and `pageswap`/`pagereveal` hooks. About 2.5 KB of CSS, no JS on the critical path. A WebGL snapshot was rejected: it needs a DOM-to-texture capture (a heavy library, main-thread jank, INP risk) and WebGL on pages that don't have it.
- **Fallbacks:** unsupported browsers (for example Firefox ignoring the at-rule) get an instant navigation. Reduced motion: `navigation: none`. Pause line: `animation: none` on both pseudos. Works with no JS.
- **Sound: cut.** A cue on every navigation wears thin fast, and it isn't part of the signature. Navigation stays silent apart from the music bed carrying on.
- **2.3.1:** one colour, < 1 s, not repeated, static at 35 % contrast. QA should still check it with PEAT or an equivalent.

---

## 5. Gallery, Crews, project videos (V5)

### 5.1 Placement (W2)
- **Crews** is a table at the top of the OP 40 Test-run panel.
- **Gallery** is a new station, **OP 45 · SHOP FLOOR**. Route cards number ops in tens so steps can be inserted; that's the justification. The camera holds the OP 40 side view while the robots keep walking, so there's no new 3D work. Also on `/lite/`.

### 5.2 Crews (organisations, W3 defaults applied)
```
CREWS
┌────────┬──────────────────────────┬──────────────────────────────────────┐
│ [logo] │ Abinara-1                │ General Manager · since Nov 2026     │
│ [logo] │ STORAVEST                │ Chief Technology Officer · since Jan 2026 │
│ [logo] │ RAHMAt                   │ Member                               │
│ [logo] │ BRICS_Edu                │ Member                               │
└────────┴──────────────────────────┴──────────────────────────────────────┘
```
- **Dates:** written as part of the role ("since …") only when known, so RAHMAt and BRICS_Edu have no empty "years" cell (W3).
- **Logo files:** `logoabinara.jpg`, `storavest.png`, `rahmat.png`, `brics.png`.
- **Logo plates:** 64 × 40 px, always `#FFFFFF` with a 1 px `--line-strong` border in **both themes**, original colours (we don't recolour other organisations' marks), `object-fit: contain`, 4 px padding. Logos use `alt=""`, since the name is right next to them.
- **Mobile:** stacked rows with the logo on the left.

### 5.3 Shop floor: designed to look intentional with 2 photos and grow to 6
**Rule: photos come in pairs.** Each row is one *wide* frame (16:9) and one *tall* frame (4:5), and the wide side alternates left/right each row. Two photos = one deliberate diptych; four = two rows; six = three rows. No empty frames, no "more coming", no counter like "2 of 6". The figure numbers are just `FIG. 45-01`, `45-02`.

**Shipping now (W5, consent-safe only):**

| FIG | File | Frame | Crop | Caption (from `data.js`, sentence-cased) | Alt text |
|---|---|---|---|---|---|
| 45-01 | `fia2.jpeg` (render, 1280 × 720) | wide 16:9 | full frame | "Big quadruped (before revision)" | "Render of an earlier version of our large quadruped: white body, black legs, camera bar on the front." |
| 45-02 | `mentorarm.jpeg` (phone photo, portrait) | tall 4:5 | Crop the bottom ~55 % of the photo: arm and workbench only. This removes the passer-by's upper body (the face is already out of frame) and the logo on his shirt. **Reviewer must confirm that nothing identifiable remains.** | "Robot build session" | "A dark grey teaching arm on the green lab floor, surrounded by tools and cables." |

**Held until consent (W5):** `gm.jpeg`, `hiling.jpeg`, `firstday.jpeg` (group photos) and `ara.jpeg` (a screenshot with other people's names). When they're cleared they fill rows 2–3, and their captions get the same sentence-case cleanup ("my firstday" → "My first day", "national competition comitee" → "National competition committee").

**Layout:**
- **Desktop 1440:** panel cols 1–7. Row 1: FIG 45-01 wide in cols 1–4, FIG 45-02 tall in cols 5–7, top-aligned, with 1 px `--line-strong` frames and mono caption strips below. The robots keep walking in cols 8–12.
- **Tablet 768:** one row, wide 5/8 + tall 3/8.
- **Mobile 360:** a single column, wide then tall (the tall one is capped at 70 svh), captions under each.

**Behaviour and image handling:**
- `loading="lazy"`, `width`/`height` set. Each figure links to its full-size AVIF (≤ 1600 px). No lightbox.
- **EXIF/XMP/GPS stripped** by re-encoding (QA: run `exiftool` on the output).
- Alt text describes the scene and names only Yuan when he's in it.

### 5.4 Project media mapping (W4)

| WO | Project | Video | Images | Where it shows |
|---|---|---|---|---|
| WO-01 | Abinara-1 legged robots | `RL.mp4` (46 s, 1080p, 16 MB), `pinix.mp4` (63 s, 16 MB) | `fia3.png` (render), `fia2.jpeg` (render), `mentorarm.jpeg` (cropped) | Detail: **FIG. 01 = `RL.mp4` excerpt** (learning to walk); FIG. 02 = `pinix.mp4` excerpt; FIG. 03 = the existing click-to-load 3D viewer; FIG. 04 = `fia3.png`. Preview card: `RL` loop. Work-order still: `fia3.png`. |
| WO-02 | STORAVEST | none | `storavest.jpeg` (dashboard, "Data Historis"), `bisnis.png` (landing page) | FIG. 01 dashboard, caption "STORAVEST dashboard: temperature, humidity and CO₂ per barn, with a one-hour forecast". FIG. 02 landing page, **cropped to remove the cut-off "See Demo Dashboar" button** at bottom-right. Logo `storavest.png` goes to Crews. |
| WO-03 | Interaksiku | `interaksiku.mp4` (19 s, vertical) | none | Detail: FIG. 01 vertical video in a 9:16 frame (max 70 svh) beside the text on desktop, full width on mobile. Preview card: poster only (a vertical clip doesn't fit the 16:9 preview). |
| WO-04 | Balikpapan AR tour | none (`balikpapan.mp4` is an HTML page) | none | **No media** |
| WO-05 | ITS Robotic event platform | none | none | **No media** |
| WO-06 | Wonderful Photostudio | none | none | **No media** |

Unused: `fia1.mp4` and `sign.mp4` (HTML pages, not video); `brics.mp4` (the UTBK course isn't one of the CV's 6); `robot.webp` and `profile.jpeg` (the operator badge already exists).

**Projects without media:** shipping the shared placeholder image is an awwwards RED anti-pattern ("placeholder content"). Until real screenshots exist, recommend a **typographic figure** in place of the placeholder art: the work-order title block repeated large in Archivo `wdth 125` with `FIG. 01 · NO CAPTURE ON FILE`. It's honest, on-concept and not decorative (Decision 4).

**Video rules:**
- **Trim:** clips are trimmed, never shipped whole.
  - Detail clips: 8–12 s, 720p (the vertical one at 720 × 1280), H.264 MP4 + AV1 or VP9 WebM, no audio track, **≤ 1.5 MB**.
  - Preview loop (WO-01 only): 480p, 4–6 s, **≤ 400 KB**.
  - Posters: AVIF ≤ 60 KB, `width`/`height` set.
- **Picking excerpts:** frontend-dev picks the excerpts from a frame-grab sheet, and the human confirms them before encoding.
- **Playback:** `muted loop playsinline preload="none"`. Autoplay only when ≥ 50 % in view, **and** not reduced motion, **and** not Save-Data, **and** Pause line off. Pause when out of view or the tab is hidden. Each detail video has a visible 44 px Pause/Play button (`aria-pressed`). Reduced motion: poster + Play.
- **Text alternative:** the videos are silent, so the visible FIG caption serves as the text alternative ("Phynix2 walking in simulation …", written once the clips are trimmed).
- Videos sit below the title block and h1 lead, so the **h1 stays LCP** on detail pages.

---

## 6. Tokens, motion, accessibility, performance

### 6.1 Token additions (to apply to `design-tokens.css` after approval)

```css
:root {
  /* ---------- v2 Shift Mode: shape ---------- */
  --cut-s: 6px;             /* segments, ticks, key caps */
  --cut-m: 10px;            /* kill feed, slot headers, splash buttons */
  --cut-l: 16px;            /* unit card */
  --bracket-len: 14px;
  --bracket-w: 2px;
  --hazard-w: 6px;          /* period 12px at 135deg; 2 uses only */
  --hazard-a: var(--accent-fill);
  --hazard-b: var(--ink);
  --hud-bar-height: 44px;   /* shift bar, all breakpoints (replaces --route-strip-height) */
  --stat-tick-w: 14px;
  --stat-tick-h: 8px;
  --stat-fill: var(--accent-fill);
  --stat-empty: var(--line-strong);
  --feed-max: 1;            /* read in JS */
  --feed-hold: 3200ms;      /* read in JS */
  --z-feed: 3;
  --z-splash: 6;            /* above everything, incl. skip link, while active */

  /* ---------- v2 motion ---------- */
  --dur-feed-in: 180ms;
  --dur-feed-out: 240ms;
  --dur-lockin: 520ms;
  --dur-chips-hold: 2500ms; /* measurement chips during lock-in, read in JS */
  --dur-rift-crack: 140ms;
  --dur-rift: 520ms;
  --dur-splash: 3600ms;     /* read in JS */
  --dur-splash-failsafe: 4000ms;
  --splash-ready-max: 1500ms;
  --ease-snap: cubic-bezier(0.2, 0, 0, 1);
  --ease-tear: cubic-bezier(0.7, 0, 0.2, 1);

  /* ---------- v2 rift ---------- */
  --rift-crack: var(--accent-fill);
  --rift-noise: var(--ink);
  --rift-noise-opacity: 0.35;

  /* ---------- v2 splash (light: overcast dawn) ---------- */
  --splash-sky: #DCE1E5;
  --splash-wall: #B9BFC5;
  --splash-ground: #C4C9CE;
  --splash-ground-roughness: 0.9;
  --splash-window: #FFFFFF;
  --splash-window-emissive: 1;
  --splash-lamp-intensity: 0;
  --scene-bloom-threshold: 0.95;
}

/* DARK: paste into BOTH existing dark blocks (media query + [data-theme="dark"]); keep identical. */
  --scene-robot-base: #CDD1D5;
  --scene-robot-base-metalness: 0.25;
  --scene-robot-base-roughness: 0.42;
  --scene-robot-dark: #3A3F45;
  --scene-robot-dark-metalness: 0.3;
  --scene-robot-dark-roughness: 0.5;
  --scene-robot-joint: #F05A14;
  --scene-robot-joint-metalness: 0;
  --scene-robot-joint-roughness: 0.5;
  --scene-robot-accent: #F05A14;
  --scene-robot-accent-metalness: 0;
  --scene-robot-accent-roughness: 0.45;
  --scene-env-intensity: 0.35;
  --scene-lamp-intensity: 30;
  --scene-rim-intensity: 0.35;
  --scene-exposure: 1.0;
  --scene-bloom: 0.55;
  --scene-bloom-threshold: 0.9;
  --scene-flash: 0.35;
  --splash-sky: #0B0E12;
  --splash-wall: #1E2226;
  --splash-ground: #121416;
  --splash-ground-roughness: 0.3;
  --splash-window: #FFB27A;
  --splash-window-emissive: 2;
  --splash-lamp-intensity: 18;

@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-feed-in: 0ms;
    --dur-feed-out: 0ms;
    --dur-lockin: 0ms;
    --dur-rift-crack: 0ms;
    --dur-rift: 0ms;
    --dur-splash: 0ms;      /* and the head script never sets data-splash */
  }
}
```
Removed from the rev-1 proposal: no proficiency-bar tokens; `--feed-max` changes from 3 to 1.

### 6.2 Motion table (new and changed pieces)

| # | Motion | Role | Duration | Easing | Reduced motion | Pause line on |
|---|---|---|---|---|---|---|
| V-M1 | Splash fly-through | Signature, opening shot | 3600 ms | spline `--ease-in-out`, landing `--ease-out` | **Not shown** | Not shown |
| V-M2 | Splash → hero clip-path retract | Splash becomes hero | 400 ms (inside V-M1) | `--ease-out` | n/a | n/a |
| V-M3 | Skip | Respect intent | 150 ms fade | linear | n/a | n/a |
| V-M4 | Lock-in (band, plate, brackets, 1 shake, 1 scan, chips 2.5 s) | Signature payoff | 520 ms (+ chips hold) | `--ease-snap`, `--ease-servo` | Final state, no wipe, scale, shake or scan; chips shown statically | Final state |
| V-M5 | Kill feed (4 per visit) | Detail | 180 / hold 3200 / 240 ms | `--ease-snap` / `--ease-out` | Opacity only, 0 ms | Suppressed |
| V-M6 | Shift-bar segment pass | Detail | 140 ms colour | `--ease-out` | Kept (colour only) | Kept |
| V-M7 | `ROUTE COMPLETE` stamp (the only thump) | Signature end | 420 ms | `--ease-servo` | Instant | Instant |
| V-M8 | Charge pip fill | Detail | 140 ms colour | `--ease-out` | Kept | Kept |
| V-M9 | Rift | Support | 520 ms | `--ease-snap`, `--ease-tear` | `navigation: none` | None |
| V-M10 | Video loops | Content | clip length | n/a | No autoplay | Paused |
| — | Stat bars, PASS tags, test-log stamps | — | **no motion** | — | — | — |

### 6.3 Accessibility (WCAG 2.2 AA)
- **Focus order (home):**
  1. *(Splash: any key ends it, then focus continues normally.)*
  2. Skip link
  3. Header
  4. **Shift-bar segments** OP 00…OP 50 (same DOM position as the old rail)
  5. Hero (CV, Email, LinkedIn, GitHub; the Enter pair only on non-splash visits)
  6. Stations in order. Unit cards and slot headers aren't focusable; skill Spec summaries are. OP 40 has the Crews table, roster and log; OP 45 has the figure links.
  7. OP 50, then the footer.
- **No single-key shortcuts anywhere.** Q/E/C/X are labels.
- **Target sizes:** segments ≥ 56 × 44; mobile bar 44; splash buttons ≥ 44 × 44 (48 tall); video Pause 44.
- **Focus not obscured (2.4.11):** `scroll-padding-top` = header + `--hud-bar-height`. The feed is hidden while keyboard focus is inside a panel. The splash ends on any key, so focus is never under it.
- **Contrast:** new graphic pairs:
  - Stat fill on `--surface`: 3.4:1 (light) / ≥ 5:1 (dark).
  - Empty tick outline: 3.5–3.9:1.
  - X key cap: 5.2 / 5.4:1.
  - `LOCKED IN` (`--bg` on `--ink`): 16.0 / 15.2:1.
  - Splash buttons use the standard button tokens on `--surface`.
  
  Stripes never carry text.
- **Status messages (4.1.3):** one polite region, ≤ 1 message per 2 s (lock-ins, route complete, "3D line ready").
- **Motion:** 2.2.2 is covered by Pause line, per-video Pause and the splash's own end time. Every V-M row has a reduced-motion version (2.3.3). 2.3.1 is covered in §4.
- **Images:** gallery alt text and the consent hold are in §5.3. Logos use `alt=""` with the name next to them.

### 6.4 Performance budget impact

| Item | Added (compressed) | Loaded | CWV risk |
|---|---|---|---|
| Shift Mode CSS | ≈ 5 KB | main CSS | none |
| Icons + unit glyphs (inline SVG) | ≈ 2 KB | HTML | none |
| Splash plate SVG + head script | ≈ 3.5 KB | HTML (home only) | none. Not render-blocking; h1 stays LCP (§3.2). |
| Splash module | ≈ 8–12 KB | after first paint, with three.js | GPU about 40 draw calls for 3.6 s, then disposed |
| Rift CSS + noise | ≈ 2.5 KB + < 1 KB | main CSS | none (composited clip-path) |
| Sounds | 0 (Web Audio) | — | — |
| Org logos | 4 × ≤ 8 KB | lazy | none |
| Gallery (2 now, 6 later) | ≤ 120 KB AVIF each | lazy | none |
| Videos | ≤ 1.5 MB detail / ≤ 400 KB preview | `preload="none"`, in view only | bandwidth on demand only |

The home's initial HTML/CSS/JS grows by about 22 KB. Must be measured (not guessed) before submission: LCP element and time, INP during OP 40, and sustained fps at OP 40 under 4× CPU throttle.

---

## 7. Wireframes (new and changed states)

### 7.1 Splash, desktop 1440 (full-screen) → hero
```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│                                                                                              │
│        night sky (--splash-sky)                                   ┃ lamp pole                │
│                    ╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲                       ┃                          │
│                   ╱  corrugated workshop     ╲                     ┃                          │
│                  │   ┌──┬──┐                  │                                             │
│                  │   │▒▒│▒▒│  lit window      │  roller door "LINE 01"                      │
│                  │   ├──┼──┤                  │                                             │
│                  │   └──┴──┘                  │                                             │
│ ═══════════════════ wet asphalt reflects window ════════════════════════════════════════════ │
│ SYSTEM BOOT 064 %  ▮▮▮▮▮▮▯▯▯▯                       [ Download CV ]  ◤ Skip, sound off ◢  ◤ SKIP INTRO ◢ │
│ fiamv1.opt.glb 412 KB  ok                                                                    │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
 t = 3.2–3.6 s: canvas clip-path retracts from the left → the hero panel (painted all along) is uncovered:
┌───────────────────────────────────────────────┬──────────────────────────────────────────────┐
│ OP 00 · LINE START panel (h1 = LCP)            │ canvas: line start, lamp on, belt crawling   │
└───────────────────────────────────────────────┴──────────────────────────────────────────────┘
```

### 7.2 Splash, tablet 768 and mobile 360
```
Tablet 768 (full-screen)                         Mobile 360 (full-screen)
┌──────────────────────────────────────────┐    ┌──────────────────────────────┐
│  workshop, window at centre-left         │    │   workshop, window centred   │
│  lamp pole right                         │    │   (camera framed portrait)   │
│                                          │    │                              │
│ ════════ asphalt ═══════════════════════ │    │ ══════ asphalt ═════════════ │
│ SYSTEM BOOT 064 %  ▮▮▮▮▮▯▯▯              │    │ SYSTEM BOOT 064 % ▮▮▮▮▯▯▯   │
│ [Download CV] [Skip, sound off] [SKIP INTRO]│ │ [ SKIP INTRO              ]  │ 48px, full width
└──────────────────────────────────────────┘    │ [ Skip, sound off ]  CV (PDF)│
 end: canvas retracts upward to the top 45 svh  └──────────────────────────────┘
                                                 end: canvas retracts to the top 34 svh;
                                                 hero panel uncovered below
```

### 7.3 Desktop 1440: OP 20 with shift bar, abilities, unit card
```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ YBA / LINE 01    Line Projects Contact          [Download CV] [SOUND ON] [DARK] [PAUSE] [LITE] │ 64
├──────────────────────────────────────────────────────────────────────────────────────────────┤
│ OPS PASSED 02 │ ◤00◢ ◤10◢ ▐OP 20 · SKILLS▌ ◤30◢ ◤40◢ ◤45◢ ◤50◢ │ 01/03 UNITS LOCKED          │ 44
├───────────────────────────────────────────────┬──────────────────────────────────────────────┤
│ OP 20 · SKILLS                    SHEET 3/7   │   ⌜                                    ⌝    │
│ Skills                                        │        Phynix2, legs seating                │
│ This robot has six legs and an arm...         │   ⌞                                    ⌟    │
│ ◤Q◢ [⌁] CONTROL                      ◆◆       │                   ┌◤ UNIT 02/03  PHYNIX2 ───┐ │
│   01 Leg, left front · Robotics and ROS  FITTED ▸ Spec            │ UTILITY                 │ │
│   02 Leg, right front · Walking in sim   FITTED ▸ Spec            │ DOF 26 ▰▰▰▰▰▰▰▰▰▰       │ │
│ ◤E◢ [◻] SENSE                        ◆◇       │                   │ ...                     │ │
│ ◤C◢ [⬚] SHIP                         ◇◇       │                   │ ASSEMBLING 19/26        │ │
│ ▌◤X◢ [⟋] REACH · ULTIMATE            ◇        │                   └────────────────────────◢┘ │
└───────────────────────────────────────────────┴──────────────────────────────────────────────┘
 (no kill feed here: it only posts at lock-in)
```

### 7.4 Tablet 768: OP 10 at lock-in
```
┌────────────────────────────────────────────────────────────┐
│ header                                                     │
│ OP 10 · ABOUT 01 PASSED │◤00◢▐10▌◤20◢◤30◢◤40◢◤45◢◤50◢│ 1/3 │ 44
│                              ┌ FIAMV1 ▸ LOCKED IN · 12 DOF ┐│ feed (1 max)
├────────────────────────────────────────────────────────────┤
│ ▓▓▓▓ ⌜ Fiamv1, scan line passing ⌝ ▓▓  H 0.35 M · W 0.58 M │ chips for 2.5 s
│ ▓▓▓▓ ⌞                          ⌟ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│                       ┌◤ UNIT 01/03  FIAMV1 · RUNNER ─────┐│
│                       │ DOF 12 ▰▰▰▰▰▱▱▱▱▱   LEGS 4 ▰▰▰▰▰▰▰▱▱▱││
│                       │▚▚▚▚▚▚▚▚ LOCKED IN ▚▚▚▚▚▚▚▚▚▚▚▚▚▚▚▚▚││
│                       └───────────────────────────────────◢┘│
├────────────────────────────────────────────────────────────┤
│ OP 10 · ABOUT panel, unchanged                             │
└────────────────────────────────────────────────────────────┘
```

### 7.5 OP 45 Shop floor with 2 photos (grows by whole rows)
```
Desktop 1440 (panel cols 1-7)                              Mobile 360
┌ OP 45 · SHOP FLOOR ─────────────── SHEET 6/7 ┐            ┌──────────────────────────────┐
│ Photos from the lab and the renders.         │            │ OP 45 · SHOP FLOOR           │
│ ┌──────────────────────────┐ ┌────────────┐  │            │ ┌──────────────────────────┐ │
│ │ FIG 45-01  fia2 render   │ │ FIG 45-02  │  │            │ │ fia2 render 16:9         │ │
│ │ wide 16:9, cols 1-4      │ │ mentorarm  │  │            │ └──────────────────────────┘ │
│ └──────────────────────────┘ │ crop, 4:5  │  │            │ FIG. 45-01 · Big quadruped   │
│ FIG. 45-01 · Big quadruped   │ cols 5-7   │  │            │ (before revision)            │
│ (before revision)            └────────────┘  │            │ ┌──────────────────────────┐ │
│                  FIG. 45-02 · Robot build session          │ │ mentorarm crop 4:5       │ │
│ (row 2 when cleared: tall left, wide right)  │            │ └──────────────────────────┘ │
└──────────────────────────────────────────────┘            │ FIG. 45-02 · Robot build ses.│
Tablet 768: the same single row, wide 5/8 + tall 3/8.        └──────────────────────────────┘
```
Project detail with video: FIG. 01 in DESIGN.md §7.5 becomes `poster/video + [❚❚ PAUSE]` in the caption strip. Interaksiku uses a 9:16 frame beside the text on desktop.

---

## 8. Anti-template / unslop check (manual; neither `/unslop` nor the Skill tool is invocable here)

| Tell | Result |
|---|---|
| Twenty effects, no signature (awwwards §14) | **Fixed in rev 2:** one named signature; about 20 attention events per visit cut to 8, all attached to it (§0.3) |
| Preloader hiding loaded content | Mitigated, not eliminated (W1 is a human decision). h1 painted underneath and stays LCP; any input ends it; Skip at 0 ms; 3.6 s; never for reduced motion, Save-Data or repeat visits |
| "Gamer UI" pastiche: skew, neon, HUD glow, team colours | None. No skew, no HUD glow, one accent family, workshop role names, original icons and sounds, no condensed display face |
| Chamfer/stripe overuse | Capped: chamfers on 5 component types, stripes in 2 places, text panels square |
| Uniform card grids | None. One unit card per station; roster and Crews are tables; abilities a grouped list; gallery mixed-ratio pairs |
| Purple gradients / blobs | None. Stripe and noise are hard-stop patterns |
| Emoji / icon soup | None. 4 ability icons and 3 unit glyphs, one stroke weight, always with text |
| Fake data | Proficiency bars and mass removed (W3). Stats are measured values only |
| Placeholder content (RED) | **Open:** 3 projects have no media. A typographic figure is proposed (Decision 4) |
| Copying the reference game | No logos, wordmark, fonts, art, icons, sounds or screen layouts. Shapes are justified by workshop objects |

frontend-dev and code-reviewer should run `/unslop` and the awwwards audit (`references/15-audit.md`) on the built screens.

---

## 9. Decisions needed (kept to four)

| # | Question | Recommendation |
|---|---|---|
| 1 | **Quieting effects you chose in A4:** measurement chips appear only during lock-in (2.5 s); camera shake only at lock-in; PASS stamps are static except one inked `ROUTE COMPLETE`; typing reveal on station titles only. OK? | Yes. Signature focus raises both Design and Usability. |
| 2 | **Rift:** 3 cracks, 520 ms, **no sound** (rev 1 had 5 cracks, 640 ms, a crackle). OK? | Yes |
| 3 | Put a small **Download CV** link on the full-screen splash, so a recruiter's first tap gets the CV without skipping first? | Yes |
| 4 | Balikpapan AR, ITS Robotic platform and Wonderful Photostudio have **no media**. Send one real screenshot each, or use a typographic "NO CAPTURE ON FILE" figure instead of the shared placeholder image (D12)? | Send screenshots. Use the typographic figure until then. |
