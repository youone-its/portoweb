# PortoWeb: Design Proposal

Status: **APPROVED by the human 2026-12-02** (answers to §14 recorded in `docs/BRIEF.md` §9, which overrides this file where they conflict).
Author role: ux-designer (UI/UX research, UI, UX)
Inputs: `docs/BRIEF.md`, `cv.pdf`, `shots/preview.png`, `public/models/*.joints.json`, `src/robot.js`
Tokens: `docs/design-tokens.css` (single source of truth for colour, type, space, motion **and 3D scene materials**)

Nothing in here is final until the human approves it. Recommendations are marked **(rec.)**. Open choices are collected in section 14, "Decisions needed".

---

## 0. Summary

**Concept: "Route Card".** In a real factory, every part travels down the line with a *route card* (also called a traveller), a sheet that lists its operations (OP 10, OP 20 ...). Each station signs it off with a stamp. On this site **the visitor is the job on the line**. A route card stays pinned to the edge of the screen, and each station stamps it PASS as you scroll by. Meanwhile, in the 3D scene, Yuan's three real robots are assembled joint by joint, put through a test run on the conveyor, and walk off the line at Dispatch (Contact).

- **UI layer = manufacturing paperwork:** route card, work orders, title blocks, inspection stamps. These are flat, printed things. Ink on paper in the lab theme, chalk-white on steel in the industrial theme.
- **3D layer = one conveyor line, restyled per theme:** clean lab (white powder-coat, soft daylight) and dark industrial (black rubber belt, gunmetal robots, warm copper work-lights).
- **HR never waits for WebGL.** Name, one-line pitch, CV and email are plain HTML in the first viewport. The boot loader runs *inside* the hero, and scrolling past it counts as "enter quietly".

---

## 1. Research

### 1.1 Audience and personas

| | **Rina, tech recruiter** | **Dimas, robotics enthusiast** | **Kai, tech enthusiast** | **Bu Sari, general public** |
|---|---|---|---|---|
| Context | Phone, between calls, 30–90 s, often mobile data | Laptop, curious, will spend 10 min | Desktop, good GPU, headphones | Phone, sent the link by family or a friend |
| Wants | Who is he, what can he do, CV, contact | Real robots, joint counts, IK, gait, sim-to-real details | Something memorable to play with | To understand what he does |
| Fears | Waiting on a loader, being lost in an "experience" | Marketing fluff hiding the engineering | A boring PDF-as-website | Jargon, feeling stupid |
| Success | CV downloaded or email opened in ≤ 2 actions | Opens the Abinara-1 work order and reads the engineering notes | Enters with sound, scrubs the assembly back and forth, plays with the arm | Can say "he builds walking robots and the software for them" |

### 1.2 Key journeys

**J1, Rina (fast path, works without WebGL):**
`/` loads → hero HTML paints (LCP = name heading) → she sees "Download CV" and "Email me" above the fold at 360×640 → taps CV. **0 scrolls, 1 tap.**
Alternative: header "Projects" → `/projects/` → scans six work-order rows (plain one-liners) → taps one → reads the "In plain words" section → "Email me" sits in the sticky spec panel / footer.

**J2, Dimas (depth):**
`/` → Enter quietly → scrolls OP 10–20 and watches Phynix2's legs attach one by one, each tagged with a skill → opens "Spec" disclosures (joint counts, DOF, IK method) → OP 30, clicks the work order "WO-01 Abinara-1 legged robots" → `/projects/abinara-1/` → "Engineering notes" (IsaacLab, PPO, USD pipeline) → GitHub.

**J3, Kai (play):**
`/` → boot 0→100 % → Enter with sound → factory hum, servo clicks as parts seat → scrubs backwards and forwards → at OP 30 the FiammettaV2 arm follows his cursor → OP 40 test run: all three robots walk on the moving belt → OP 50 robots walk off → he goes back to `/projects/`.

**J4, Bu Sari (story):**
`/` on phone → reads the plain lines in each station panel ("This is a robot with six legs. Each leg I add here is something I know how to do.") → never opens a Spec disclosure → reaches Contact. If her phone is weak, she gets the Lite line automatically, with the same story and still images.

### 1.3 Pain points designed against

| Pain point | Design response |
|---|---|
| Full-screen loaders hold the CV hostage | Boot runs inside the hero. Content is HTML from the first paint. Scroll = enter quietly. |
| 3D portfolios are unreadable (text over busy canvas) | Text always sits on a solid panel, never directly on the canvas. |
| Scroll-jacking breaks the keyboard, trackpad and assistive tech | Native scroll only. 3D *reads* the scroll position and never sets it. |
| Jargon blocks the general public | Two layers: plain sentence first, then a "Spec" `<details>` / "Engineering notes" one click deeper. |
| Endless scroll with no orientation | The route card shows where you are (OP 20 of 50) and doubles as section nav. |
| Phones overheat or stutter | Tiered rendering, one robot per screen on mobile, robots load per station, "Pause line" control. |
| Auto-moving content distracts | "Pause line" button (WCAG 2.2.2). Reduced-motion means static poses. |

### 1.4 Information architecture

```
/                         Home: the line (OP 00–50), progressive enhancement over plain HTML
├─ #op-00  Line start      name, pitch, CV, email          (hero)
├─ #op-10  About           who, where, education
├─ #op-20  Skills          seven skills = seven parts fitted
├─ #op-30  Work orders     six projects (summary) → /projects/
├─ #op-40  Test run        experience log
└─ #op-50  Dispatch        CV, email, LinkedIn, GitHub      (contact)
/lite/                    Same content, no WebGL, still renders ("Lite line")
/projects/                Work order board (all six)
/projects/abinara-1/
/projects/storavest/
/projects/interaksiku/
/projects/balikpapan-ar-tour/
/projects/its-robotic-platform/
/projects/wonderful-photostudio/
/cv.pdf                   PUBLIC CV WITHOUT PHONE NUMBER (see Decisions, D2)
/404.html                 "Off the line": Fiamv1 still, link home
```

Global header (every page): wordmark `YBA / LINE 01` (links to `/`) · nav: **Line**, **Projects**, **Contact** (`/#op-50`) · **Download CV** · toggles: **Sound**, **Theme**, **Pause line** (home only), **3D / Lite**.
Global footer: email, LinkedIn, GitHub, CV, "Lite version", credits (fonts, any CC BY set dressing), "Robots: Abinara-1, ITS Robotics Center, shown with team permission".

---

## 2. Visual direction: three options, one recommended

The assembly line concept and both themes are fixed by the brief. What's still open is the **UI language** that sits on top of the 3D. I explored three options and ran each one through the unslop checklist (section 13).

| | **A. Route Card (rec.)** | B. Control Panel (HMI) | C. Floor Markings |
|---|---|---|---|
| Idea | UI is factory paperwork: route card, work orders, title blocks, PASS stamps | UI is a machine's operator screen: status lamps, segment readouts, alarms | UI is painted safety signage: huge stencil numerals, lane lines, wide type |
| Strength | Gives us a progress meter (the route card), a project format (work orders) and a natural place for "depth" (the spec sheet), all from one metaphor. Reads as calm and legible for HR. | Very "techy", strong for Kai | Bold and graphic, works at a glance on phones |
| Risk | Needs restraint so it doesn't turn into skeuomorphic paper | **Unslop fail risk:** green-on-black terminal text, glowing lamps and neon readouts are exactly the AI-template look. Also low legibility for Bu Sari. | Hard to hold long text. Stencil faces hurt readability. |
| Verdict | **Recommended** | Rejected | Borrow one element: big station numbers painted *on the 3D floor* (diegetic, decorative, duplicated in the DOM) |

It's also clearly distinct from the reference site. There's no depth gauge, no "case files" and no full-screen sound gate. Our progress device is a stamped route card, our projects are work orders, and our entry choice lives inside the hero.

### 2.1 Typography

Both families are SIL OFL, self-hosted as subsetted variable WOFF2 (Latin + punctuation + `→ · – — ×`).

| Role | Typeface | Settings | Why |
|---|---|---|---|
| Display + body | **Archivo** (Omnibus-Type, variable `wdth` 62–125, `wght` 100–900) | Display: `wdth 118, wght 760`. Body: `wdth 100, wght 400`. Strong: `wght 620` | One file covers both jobs. The wide cuts feel like machine nameplates and painted floor codes, and the normal width is a sturdy, readable grotesque for paragraphs. Not Inter, Space Grotesk or any of the other default-portfolio faces. |
| Labels, data, OP codes | **Martian Mono** (Evil Martians, variable `wdth` 75–112.5, `wght` 100–800) | `wdth 87.5, wght 500`, uppercase, tracking 0.04em | A mono with a real industrial character, for codes (`OP 20`, `WO-03`, `12 DOF`). Avoids the JetBrains/Space Mono "dev portfolio" look. |

Loading: preload Archivo only. Use `font-display: swap` with a metric-matched local fallback (`size-adjust` / `ascent-override` computed with a metrics tool; don't hand-guess the values) so the swap causes no CLS. Font budget: **≤ 120 KB total** after subsetting. Martian Mono isn't preloaded.

**Type scale** (fluid between 360 px and 1440 px viewports). Mobile ratio 1.25 on a 17 px base, desktop ratio 1.333 on an 18 px base. Exact `clamp()` values are in the tokens file.

| Token | Mobile → Desktop | Use |
|---|---|---|
| `--step--1` | 14 px (fixed) | Mono labels, OP codes, captions. Nothing smaller anywhere. |
| `--step-0` | 17 → 18 px | Body, line-height 1.55, measure 62–70ch |
| `--step-1` | 21.3 → 24 px | Lead paragraph, panel intros |
| `--step-2` | 26.6 → 32 px | Section titles (h3), work-order titles |
| `--step-3` | 33.2 → 42.6 px | Station titles (h2) |
| `--step-4` | 41.5 → 56.8 px | Project page title (h1) |
| `--step-5` | 51.9 → 75.8 px | Hero name only |

### 2.2 Palette (both themes)

Rule: **one accent family, orange/copper, in both themes.** In the lab it's safety-orange paint. In the industrial theme it's copper under warm lamps. The same hue in both is what makes them read as "the same scene, restyled". No gradients anywhere in the UI.

Ratios are WCAG 2.x contrast, computed from relative luminance. Normal text needs ≥ 4.5:1, large text ≥ 3:1, and UI boundaries / focus indicators ≥ 3:1 (1.4.11).

**Light: clean lab**

| Token | Hex | Use | vs `--bg` #F2F3F4 | vs `--surface` #FFFFFF | vs `--surface-2` #E4E6E8 |
|---|---|---|---|---|---|
| `--bg` | `#F2F3F4` | Page, scene background and fog | | | |
| `--surface` | `#FFFFFF` | Panels, route card | | | |
| `--surface-2` | `#E4E6E8` | Spec sheets, table stripes, menu | | | |
| `--ink` | `#15181C` | Text | **16.0** | **17.8** | **14.2** |
| `--ink-2` | `#4A5058` | Secondary text, captions | **7.3** | **8.1** | **6.5** |
| `--accent-text` | `#B4400A` | Links (underlined), stamps, focus ring | **5.1** | **5.7** | **4.6** |
| `--accent-fill` | `#F05A14` | Primary button fill, robot accent parts, beacon | **3.1** (graphic) | **3.4** | |
| `--on-accent` | `#15181C` | Text on accent fill | **5.2** on `#F05A14` | | |
| `--line-strong` | `#7A828C` | Control borders, input outlines | **3.5** | **3.9** | **3.1** |
| `--line` | `#C5CAD0` | Decorative hairlines only (never the only cue) | n/a | | |

**Dark: dark industrial**

| Token | Hex | Use | vs `--bg` #0F1113 | vs `--surface` #171A1D | vs `--surface-2` #22262A |
|---|---|---|---|---|---|
| `--bg` | `#0F1113` | Page, scene background and fog | | | |
| `--surface` | `#171A1D` | Panels, route card | | | |
| `--surface-2` | `#22262A` | Spec sheets, menu | | | |
| `--ink` | `#E8E6E1` | Text (warm off-white, not pure white, which glares) | **15.2** | **14.0** | **12.2** |
| `--ink-2` | `#A3A7AC` | Secondary text | **7.8** | **7.2** | **6.3** |
| `--accent-text` | `#E08A4F` | Links, stamps, focus ring | **7.1** | **6.6** | **5.7** |
| `--accent-fill` | `#C8743A` | Primary button fill, copper parts | **5.4** | | |
| `--on-accent` | `#0F1113` | Text on accent fill | **5.4** on `#C8743A` | | |
| `--line-strong` | `#6B7178` | Control borders | **3.8** | **3.5** | **3.1** |
| `--line` | `#33383E` | Decorative hairlines only | n/a | | |

Notes:
- Light `--accent-fill` vs `--bg` is 3.06:1. That passes the graphics threshold but only just, so the fill is **never used for text** and every filled button also has `--ink` text (5.2:1). The button's boundary is the fill itself plus a 1 px `--ink` border, so it doesn't rely on the 3.06.
- Links in running text are always underlined (1.4.1, don't rely on colour alone).
- Status only ever uses text plus a shape ("PASS" stamp). There is no red/green semantic colour, which avoids colour-blind traps and keeps the palette at one accent.

### 2.3 Spacing, grid, shape

- **Spacing scale (4 px base):** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 → `--space-1` … `--space-10`.
- **Grid:**

| Breakpoint | Viewport | Columns | Gutter | Margin |
|---|---|---|---|---|
| Mobile | < 600 px (designed at 360) | 4 | 16 | 16 |
| Tablet | 600–1023 (designed at 768) | 8 | 24 | 32 |
| Desktop | ≥ 1024 (designed at 1440) | 12 | 24 | `clamp(32px, 4vw, 64px)`, max content 1360 |

- **Shape:** square corners. Radius 0 for panels and 2 px for buttons. 1 px hairlines, 2 px for stamps and focus rings. **No drop shadows, no blur, no glass.** Depth comes from the 3D scene, not the chrome.
- **Panels** carry a "title block" header strip (mono `OP 20 · SKILLS` on the left, `SHEET 3/6` on the right), separated by a 1 px `--line-strong` rule.

### 2.4 Imagery

- **The robots are the only illustration.** No stock photos, no abstract blobs, no AI-generated art.
- **Robot stills** (for Lite, the projects index, OG image and the no-WebGL fallback) are rendered from the same scene in each theme, as transparent AVIF with a PNG fallback. Framing: 3/4 view, 18° elevation.
- **Project screenshots** sit in a 1 px `--line-strong` frame with a mono caption strip below: `FIG. 02 · STORAVEST dashboard, spoilage alerts per silo`. No device mockups and no tilted perspective frames.
- **Owner photo** (from the CV, *if approved, D5*): small, square, greyscale-neutral, in the About panel. It's styled like an ID badge on the route card: `OPERATOR: Y. B. ALBYAN`.

### 2.5 Iconography

Text labels first. Toggles read `SOUND OFF`, `DARK`, `PAUSE LINE`, `LITE` in mono. The only glyphs used are `→`, `↓` and `×`, each with an accessible name. No emoji, no icon font.

---

## 3. 3D art direction

One scene, one camera path. The theme only swaps **material values and lights**, which are read from CSS custom properties (`--scene-*` in the tokens) so that there's a single source of truth. Theme switch: tween the material colours and light intensities over `--dur-scene` (600 ms). With reduced motion, the switch is instant.

### 3.1 Set (shared geometry)

- **Conveyor:** one long belt running left → right on screen. The belt surface is a plane with a procedural slat texture (CanvasTexture stripes), and belt motion = texture offset (cheap). It sits between two side rails of aluminium extrusion (boxes) with end rollers at start and Dispatch.
- **Station bays:** one overhead gantry (simple box frame) per station, a station code painted on the floor (`OP 10` … `OP 50`, CanvasTexture decal; decorative, `aria-hidden`), and a parts rack at OP 20 (low-poly boxes).
- **No downloaded set dressing is needed** for v1. Everything is primitives. Sketchfab (CC0/CC BY) stays optional.
- **Belt speed = gait speed.** Each walk clip's forward root velocity (root x displacement / clip duration, read from the clip before treadmill mode zeroes it) drives the belt texture speed so that feet don't skate. When more than one robot walks, use one belt speed and scale each robot's clip playback rate to match.

### 3.2 Per theme

| | **Light: clean lab** | **Dark: dark industrial** |
|---|---|---|
| Background / fog | `#F2F3F4`, linear fog 18→40 m to the same colour (the line fades into white) | `#0F1113`, exp2 fog density 0.045 (the line fades into black between lamps) |
| Floor | Light epoxy `#E1E4E7`, roughness 0.9. Station codes painted in `--ink`. | Sealed concrete `#16181A`, roughness 0.95. Station codes in `#3A3F45`. |
| Belt | Light grey PU `#C9CED3`, roughness 0.85, slat lines `#B3B9BF` | Black rubber `#1A1C1E`, roughness 0.9, slat lines `#26292C` |
| Rails / gantries | Anodised aluminium `#D6D9DC`, metalness 0.9, roughness 0.35 | Painted steel `#2A2E33`, metalness 0.6, roughness 0.5 |
| **Robot base** (chassis, femur/tibia links, plates) | White powder-coat / SLA resin `#E9EBED`, metalness 0.0, roughness 0.55 | Gunmetal anodised `#8E949A`, metalness 0.85, roughness 0.38 |
| **Robot dark** (servo/coxa housings, electronics, feet) | `#2B2F34`, metalness 0.1, roughness 0.6 | `#1C1F22`, metalness 0.3, roughness 0.55 |
| **Robot accent** (gripper jaws, arm end effector, servo horns) | Safety orange `#F05A14`, metalness 0, roughness 0.45 | Copper `#C8743A`, metalness 1.0, roughness 0.3 |
| Environment map | `RoomEnvironment` PMREM (built into three.js, no HDR download), intensity 1.0 | `RoomEnvironment` intensity 0.25 (just enough for metal to read) |
| Key light | Directional `#FFFFFF` 2.2 from front-left-high. One 1024² PCFSoft shadow map, following the active station. | Per-station **SpotLight work-lamp** `#FFB27A` (≈2700 K), angle 34°, penumbra 0.6, decay 2. **Only the active station's lamp casts shadows.** |
| Fill | Hemisphere sky `#FFFFFF` / ground `#C9CED3`, 1.1 | Hemisphere `#2A3038` / `#0F1113`, 0.15 |
| Rim | None | Directional `#9FB4C8`, 0.6, from behind. This cool rim is what separates the gunmetal silhouette from the black background. |
| Grounding | Blurred contact-shadow plane under each robot (radial texture, opacity 0.35) | Real shadow from the active lamp, plus the same contact plane at 0.5 |
| Tone mapping | `NeutralToneMapping`, exposure 1.0 (keeps the orange true to the CSS token) | `NeutralToneMapping`, exposure 1.1 |
| Active-station beacon | Small orange cube lamp on the gantry, emissive `#F05A14` at 0.6 (no bloom) | The work-lamp itself turns on (intensity 0 → 40 over 300 ms) |

No bloom, no volumetric cones, no god-rays. The pool of warm light on the floor does the work. (This is an unslop decision: glow is the cheapest "AI 3D" tell.)

### 3.3 Material assignment

The GLBs are untextured CAD, so materials are assigned by node name at load. Mapping:
- `*coxa*` link meshes, motor/servo bodies, electronics boxes, foot tips → **dark**
- `gripper_*`, `joint_grip*` children (Phynix2) and the equivalent end-effector links on FiammettaV2 → **accent**
- everything else → **base**

**Frontend dependency:** check the mesh node names in each GLB (only joint nodes are listed in `*.joints.json`). If a link can't be classified, it gets **base**. Accent parts must stay under ~10 % of visible surface. The accent marks "the hands", nothing else. The "ABINARA-1" lettering moulded on FiammettaV2's body stays as is (permission confirmed).

---

## 4. Choices left open by the brief (options plus recommendation)

### 4.1 Station map / camera layout

| | **A. Single line, tracking camera (rec.)** | B. Three lines that merge | C. Fixed inspection cell |
|---|---|---|---|
| Picture | One conveyor. The camera dollies sideways along it at a 3/4 elevated view (like `preview.png`). | One line per robot, converging into a single Dispatch lane | Camera fixed. Belt brings each robot into one turntable cell. |
| Story | Clear "line", clear progress left → right | Spectacular merge at the end | Weak sense of journey |
| Mobile | Easy: one robot in frame | Crowded, hard to frame in portrait | Easiest |
| Cost | One spline plus primitives | 3× set, harder camera | Cheapest |
| Verdict | **Recommended** | Too costly for v1 | Fallback if perf disappoints |

### 4.2 How projects appear on the line (OP 30)

| | **P1. Work orders in the gripper (rec.)** | P2. Parts bins on a rack | P3. Screens on the line |
|---|---|---|---|
| Picture | FiammettaV2 stands at OP 30. Its arm holds a printed work-order tag (3D plane with the WO number only). The DOM panel lists six work orders. Hovering or focusing a row makes the arm **point at the tag rack** for that WO and the tag swaps. | Six labelled crates. The arm picks one up. | Project screenshots on 3D monitors |
| A11y | All info lives in the DOM list. The 3D is decoration that follows focus. | Same | Text inside a texture can't be read, zoomed or translated |
| Cost | One arm IK target plus one textured plane | New props, pick-and-place choreography | Six extra textures, more bytes |
| Verdict | **Recommended** | Nice later (v2) | Rejected |

### 4.3 Entry gate (boot plus sound choice)

| | **G1. In-hero boot (rec.)** | G2. Full-screen gate |
|---|---|---|
| Picture | Hero HTML (name, pitch, CV, email) is visible at once. The boot panel sits in the hero's canvas area: `SYSTEM BOOT 064 %` plus a real load log, then **[Enter with sound] [Enter quietly]**. Scrolling, or any nav click, counts as "quietly". | Opaque overlay until 100 %, then the two buttons |
| HR | CV in 1 tap at 0 s | Must wait for, or find, a skip |
| LCP | Name heading (HTML) | Overlay text, and the real content is hidden behind it |
| Verdict | **Recommended**. It meets the brief (boot plus choice) without holding content hostage. | Only with a visible "Skip to CV" and a 3 s maximum, so it's not recommended |

The boot runs once per session (`sessionStorage`). Later visits go straight to the line.

### 4.4 Progress meter

| | **M1. Route card rail (rec.)** | M2. Numeric gauge ("ASSEMBLY 64 %") |
|---|---|---|
| Picture | List of six ops. The current op is highlighted, and finished ops get a PASS stamp. Each row is a link. | Single number in a corner |
| Value | Orientation **and** navigation (keyboard-accessible jump list) | Orientation only. Too close to the reference's depth meter. |

### 4.5 Robot casting (recommended; see D6)

Load the smallest file first. Each robot "stars" in one station and then joins the test run.

| Station | Star | Why |
|---|---|---|
| OP 10 About | **Fiamv1** (small quadruped) | Small and quick to load. "Where it starts." |
| OP 20 Skills | **Phynix2** (hexapod + arm) | 6 legs + 1 arm = **7 assemblies = 7 skills**, so the mapping is exact |
| OP 30 Work orders | **FiammettaV2** (large quadruped + arm) | Biggest, most impressive. Its arm presents the work orders. |
| OP 40 Test run | All three walking on the belt | The proof |
| OP 50 Dispatch | All three walk off the line | "Finished, ready to ship" |

---

## 5. Station storyboard (home, recommended options A + P1 + G1 + M1)

Scroll lengths are the *minimum* section height on desktop. On mobile, sections are as tall as their content plus a 50 svh "viewing window" (see 7.1). "p" = the section's scroll progress from 0 to 1. All 3D states are pure functions of p, so scrubbing backwards un-assembles. Nothing is time-based except the belt, the gaits and the cursor follow.

### OP 00 · Line start (hero), 100 svh
- **Camera:** wide, at the start of the line. The empty belt recedes to the right into fog.
- **Robots:** none. Fiamv1's chassis hangs on the OP 10 gantry hook in the distance, just a silhouette.
- **Boot:** `SYSTEM BOOT 000→100 %` is driven by bytes loaded for the boot set (Draco decoder + Fiamv1 GLB + its walk clip). Real log lines appear as each file completes, e.g. `draco decoder ........ ok`, `fiamv1.opt.glb 412 KB  ok` (real names and sizes). At 100 %: belt lights on (light: gantry beacons; dark: OP 00 work-lamp), and the belt starts crawling at 20 % speed.
- **UI:** panel (left on desktop) with `OP 00 · LINE START`, **h1 name**, pitch line, `IT student at ITS Surabaya · Abinara-1 robotics team`, **[Download CV]** **[Email me]**, LinkedIn · GitHub, then "Scroll to start the line".
- **Sound:** none until the user chooses. With sound: hum fades in over 1.2 s.
- **Failure:** no WebGL2, or boot not done after 12 s → the boot panel is replaced with a still render and "3D isn't available on this device, so here's the lite line" (link `/lite/`). The page keeps working as is.

### OP 10 · About (Frame mounted), 200 svh, star Fiamv1
- **Camera:** dollies to OP 10 (p 0→0.2), settles at a 3/4 front view.
- **Robot:** p 0.1–0.3: the chassis lowers from the gantry onto the belt (servo-ease seat, *clunk*). p 0.3–0.8: legs attach **joint by joint**, hip → thigh → shin, front-left, front-right, rear-left, rear-right (12 joints, each window ≈ 0.04 p). Each part flies in from +0.25 m up and 25° off its joint axis, then seats. p 0.8–1: it stands (joints ease to `qpos0`) and does one idle weight shift.
- **UI:** `OP 10 · ABOUT` panel. Two short plain paragraphs, an education line (ITS, B.IT 2024–2028), optional operator photo, and a "Spec" disclosure (roles at Abinara-1, focus areas). Route card: OP 00 stamps PASS when p > 0.05.
- **Sound:** one servo click per seated part (rate-limited).

### OP 20 · Skills (Actuators and electronics), 300 svh, star Phynix2
- **Load:** Phynix2 is prefetched when OP 10 is ≥ 50 % in view.
- **Camera:** slow orbit of 40° around Phynix2 across p, so each leg faces the camera as it's fitted.
- **Robot:** the body drops in, then **7 assemblies, one per skill**, each with its own label in the DOM list. As each is fitted, its row is marked `FITTED`.

| # | Assembly | Skill (plain) | Spec (one click deeper) |
|---|---|---|---|
| 1 | Leg L-front | Robotics & ROS | ROS controllers, 4–5 DOF manipulators, RViz |
| 2 | Leg R-front | Teaching robots to walk in simulation | RL in IsaacLab, PPO, USD/mesh pipeline |
| 3 | Leg L-mid | Seeing with cameras | Computer vision, OpenCV hand tracking |
| 4 | Leg R-mid | Connected devices | IoT sensing, device ↔ dashboard comms |
| 5 | Leg L-rear | Websites and web apps | Next.js, Node, MySQL, auth, analytics |
| 6 | Leg R-rear | Phone apps and AR | Flutter, Unity AR, offline caching |
| 7 | 6-DOF arm + gripper (accent parts) | Making an arm reach exactly where it should | Inverse kinematics, 6-DOF arm |

- **UI:** list of 7 rows (not cards). The row whose part is currently seating is highlighted, and the last row's gripper part uses the accent.
- **Interaction:** once fitted (p > 0.9), the arm follows the cursor (see Motion M9).

### OP 30 · Work orders (Projects), 250 svh, star FiammettaV2
- **Load:** FiammettaV2 (largest) is prefetched when OP 20 is ≥ 50 % in view. Until it arrives, a still render shows in its place (no spinner).
- **Camera:** close 3/4 on FiammettaV2, the arm in the right third.
- **Robot:** arrives already assembled on the belt (the belt runs at full speed p 0–0.15, then stops). The arm unfolds from rest (p 0.15–0.35) and lifts a work-order tag.
- **UI:** a work-order list with six rows: `WO-01 … WO-06`, title, one plain line, domain label. Hover or focus a row → the arm turns to that tag (IK target) and the tag shows the WO number. Click → `/projects/<slug>/`. Below: **[See all work orders →]** → `/projects/`.
- **Touch:** no hover. The arm presents the tag of the row nearest the viewport centre.

### OP 40 · Test run (Experience), 250 svh, all three
- **Camera:** pulls back to a long side view. The three robots walk in a column on the moving belt: Fiamv1, Phynix2, FiammettaV2. The belt speed is matched to their gait (section 3.1).
- **UI:** "Test log", one row per role, newest first, each with a mono `TEST 0n · PASS` stamp:
  Abinara-1 General Manager (Nov 2026–now) · STORAVEST CTO (Jan 2026–now) · Wonderful Photostudio freelance (Mar–Apr 2026) · Abinara-1 Programming expert staff (Nov 2025–now) · ARA 7.0 Data Science (Oct 2025–now) · ITS Robotic full-stack web dev (Feb 2025–Feb 2026) · Procommit V15 liaison officer (Jun–Nov 2025) · Interaksiku app developer (Jan–Sep 2025) · Balikpapan AR (Oct 2024–Oct 2025) · ARA 6.0 OlimpIT staff (Oct 2024–Feb 2025) · Webinar speaker (2025).
  Each row shows one plain sentence, with a "Spec" disclosure holding the CV bullet numbers.
- **Mobile:** only the robot linked to the focused row walks. The others are culled.

### OP 50 · Dispatch (Contact), 150 svh
- **Camera:** end of the line, low angle, looking back up the belt.
- **Robots:** p 0–0.6: the end gate rises and the three walk off the belt toward the camera and out of frame left. The gait runs in non-treadmill mode, with root motion from the clip. p > 0.6: empty line, belt stops, lamps dim to 30 %.
- **UI:** "Dispatch slip" panel: "Finished robots ship from here. So do messages." Large **[Download CV (PDF)]**, **[Email Yuan]** (`mailto:`), LinkedIn, GitHub. The email address is shown as text too, so people can copy it. The route card stamps OP 50 PASS, and the whole card shows `ROUTE COMPLETE`.
- **Sound:** gate servo, footsteps (servo ticks synced to footfalls), hum fades to 40 %.

---

## 6. Copy guidelines

- Plain first, then the technical layer one click deeper (`<details>` "Spec", or the project page's "Engineering notes").
- Write in first person and keep it short: one idea per sentence, no "passionate", "crafting", "seamless" or "cutting-edge".
- Use the numbers as they appear on the CV. The human must check every metric before launch (D9).
- Sample hero:
  - h1: **Yuan Banny Albyan**
  - pitch (options, D4): (a) "I build robots that walk, and the software around them." (b) "Legged robots, built one joint at a time." (c) "Build it till I make it." (a clean take on Yuan's own line)
  - sub: "IT student at ITS Surabaya · Abinara-1 robotics team"
- Sample OP 20 plain line: "This robot has six legs and an arm. Each part I fit here is one thing I know how to do."

---

## 7. Wireframes

Legend: `[ Button ]` button · `____` link (underlined) · `▓▓▓` canvas (3D) area · `░░░` still image · `|R|` route card rail · `▸` disclosure. Panels are solid surfaces. Text never sits on the canvas.

### 7.1 Home: mobile (360 × 640)

Canvas is `position: fixed` at full viewport. Each section is a 50 svh **transparent viewing window** (robot visible) followed by a **solid panel** that scrolls over the canvas.

```
┌──────────────────────────────────┐
│ YBA/LINE 01   [SOUND OFF] [MENU] │ 56px header, solid
│ OP 00 / 50 · LINE START  ▮▯▯▯▯▯  │ 32px route strip (= route card)
├──────────────────────────────────┤
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ ▓▓  empty belt into fog  ▓▓▓▓▓▓▓ │ ~34svh viewing window
│ ▓▓ SYSTEM BOOT 064%  ▮▮▮▮▮▮▯▯▯ ▓ │ boot panel (solid chip)
├──────────────────────────────────┤
│ OP 00 · LINE START               │ solid panel
│ Yuan Banny                       │ step-5 (51px), 2 lines
│ Albyan                           │
│ I build robots that walk, and    │ step-1
│ the software around them.        │
│ IT student, ITS · Abinara-1      │ step--1 mono
│ [  Download CV (PDF)          ]  │ 48px, full width, accent fill
│ [  Email me                   ]  │ 48px, outline
│ LinkedIn____   GitHub____        │
│ [Enter with sound][Enter quietly]│ appear at 100%
└──────────────────────────────────┘
   ↓ scroll
┌──────────────────────────────────┐
│ header + strip: OP 10/50 · ABOUT │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ 50svh window: Fiamv1
│ ▓▓▓▓  legs attaching  ▓▓▓▓▓▓▓▓▓▓ │ being assembled
├──────────────────────────────────┤
│ OP 10 · ABOUT        SHEET 2/6   │
│ ░░ photo 72px ░░ OPERATOR        │
│                  Y. B. ALBYAN    │
│ Plain paragraph x2               │
│ ▸ Spec                           │
└──────────────────────────────────┘
 OP 20 Skills: window (Phynix2) + panel: 7 rows "1 Leg L-front · Robotics & ROS  FITTED"
 OP 30 Work orders: window (FiammettaV2) + panel: 6 WO rows + [See all work orders →]
 OP 40 Test run: window (one walking robot) + log rows with PASS stamps
 OP 50 Dispatch: window + slip: [Download CV] [Email Yuan] address as text, LinkedIn, GitHub
 footer
MENU (sheet, full height, solid): Line · Projects · Contact · Download CV ·
  Theme: [DARK] · [PAUSE LINE] · [LITE VERSION] · [× Close]
```

### 7.2 Home: tablet (768 × 1024)

```
┌────────────────────────────────────────────────────────────┐
│ YBA / LINE 01   Line Projects Contact  [CV] [SOUND OFF] [≡]│ theme/pause/lite in ≡
├────────────────────────────────────────────────────────────┤
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |R| │ rail: codes only
│ ▓▓▓▓▓▓▓▓▓▓▓▓  belt / robot (upper 55%)  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |00| │ "00 ■ 10 □ 20 □..."
│ ▓▓▓▓  SYSTEM BOOT 064%  ▮▮▮▮▮▮▯▯▯  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |10| │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |20| │
├───────────────────────────────────────────────────────┤..|   │
│ OP 00 · LINE START                          SHEET 1/6 │  |  │ panel: cols 1-7
│ Yuan Banny Albyan                     (step-5 ~60px)  │     │
│ I build robots that walk, and the software around     │     │
│ them.                                                 │     │
│ [ Download CV (PDF) ]  [ Email me ]  LinkedIn GitHub  │     │
│ [ Enter with sound ]   [ Enter quietly ]              │     │
└───────────────────────────────────────────────────────┘─────┘
 Later stations: 45svh window, then panel cols 1-7; OP 20/30/40 lists stay single column.
```

### 7.3 Home: desktop (1440 × 900)

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ YBA / LINE 01      Line  Projects  Contact       [Download CV] [SOUND OFF] [DARK] [PAUSE LINE] [LITE] │
├──────────────────────────────────────────────┬───────────────────────────────────────┬───────┤
│ cols 1-5: PANEL (solid surface, sticky        │ cols 6-10: canvas visible             │ cols  │
│ within its section)                           │ (canvas is full-bleed behind all)     │ 11-12 │
│                                               │                                       │ ROUTE │
│ OP 00 · LINE START               SHEET 1/6    │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ CARD  │
│ ───────────────────────────────────────────── │ ▓▓▓  ┌─gantry─┐  ┌─gantry─┐  ▓▓▓▓▓▓▓ │ ───── │
│ Yuan Banny                                    │ ▓▓▓  │        │  │        │  ▓▓▓▓▓▓▓ │ OP 00 │
│ Albyan                       (step-5, 76px)   │ ═══════════════ belt ════════════>▓▓ │ START │
│                                               │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ [PASS]│
│ I build robots that walk, and the             │ ┌ BOOT ─────────────────────────┐ ▓▓ │ OP 10 │
│ software around them.          (step-1)       │ │ SYSTEM BOOT 064 %  ▮▮▮▮▮▮▯▯▯▯ │ ▓▓ │ ABOUT │
│ IT student, ITS Surabaya · Abinara-1          │ │ draco decoder ....... ok      │ ▓▓ │ OP 20 │
│                                               │ │ fiamv1.opt.glb ...... 64%     │ ▓▓ │ SKILLS│
│ [ Download CV (PDF) ]  [ Email me ]           │ │ [Enter with sound] [Enter quietly]│ │ OP 30 │
│ LinkedIn____  GitHub____                      │ └───────────────────────────────┘ ▓▓ │ WORK  │
│                                               │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ OP 40 │
│ Scroll to start the line ↓                    │ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │ TEST  │
│                                               │                                       │ OP 50 │
│                                               │                                       │ SHIP  │
└───────────────────────────────────────────────┴───────────────────────────────────────┴───────┘
OP 30 at desktop:
│ OP 30 · WORK ORDERS               SHEET 4/6   │  FiammettaV2, arm pointing at the     │ ROUTE │
│ ───────────────────────────────────────────── │  WO-03 tag in the gripper             │ ...   │
│ WO-01  Abinara-1 legged robots       ROBOTICS │                                       │       │
│        Robots that learn to walk in sim       │                                       │       │
│ WO-02  STORAVEST                    AGRITECH  │                                       │       │
│ ▶WO-03 Interaksiku          ACCESSIBILITY ◀── │ (row hovered/focused: accent rule)    │       │
│ ...                                           │                                       │       │
│ [ See all work orders → ]                     │                                       │       │
```

### 7.4 Projects index `/projects/`: the work-order board (not a card grid)

Desktop (1440): a ledger on the left, a sticky preview "viewer" on the right. Rows have variable height, and the hovered or focused row drives the viewer. The viewer is a fixed region, not a popover, so 1.4.13 isn't triggered.

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ header                                                                                   │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ WORK ORDERS                                                    6 ORDERS · 2024–2026      │
│ Everything I've built, newest first. Open one for the full story.         (step-1)       │
├───────────────────────────────────────────────────────┬──────────────────────────────────┤
│ cols 1-7 LEDGER                                       │ cols 8-12 VIEWER (sticky)        │
│ WO   PROJECT                 WHAT IT IS       ROLE  YR│ ┌──────────────────────────────┐ │
│ ──────────────────────────────────────────────────────│ │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│ │
│ 01   Abinara-1 legged robots Robots that learn  Prog. │ │░░ screenshot / robot still ░░░│ │
│      ROBOTICS · SIM · IK     to walk            '25–  │ │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│ │
│ ──────────────────────────────────────────────────────│ └──────────────────────────────┘ │
│ 02   STORAVEST               Catching spoiled   CTO   │ FIG. WO-01 · Phynix2 on the line │
│      AI · IOT · WEB          grain early       '26–   │ Key result: training time 8h→5h  │
│ ──────────────────────────────────────────────────────│ [ Open work order → ]            │
│ 03   Interaksiku ...                                  │                                  │
│ 04   Balikpapan AR tour ...                           │                                  │
│ 05   ITS Robotic event platform ...                   │                                  │
│ 06   Wonderful Photostudio ...                        │                                  │
└───────────────────────────────────────────────────────┴──────────────────────────────────┘
Each whole row is one link (<a> wrapping the title; the row is a click target via a stretched
link). The row's left border turns accent on hover/focus.
```

Tablet (768): the viewer is dropped. Each row gets a 160×120 thumbnail on the right, and tags wrap under the title.

```
┌────────────────────────────────────────────────────────┐
│ WORK ORDERS                         6 ORDERS           │
├────────────────────────────────────────────────────────┤
│ WO-01  Abinara-1 legged robots          ┌──────────┐   │
│        Robots that learn to walk.       │░░░░░░░░░░│   │
│        Programming · 2025–now           │░░░░░░░░░░│   │
│        ROBOTICS · SIM · IK              └──────────┘   │
│ ────────────────────────────────────────────────────── │
│ WO-02  STORAVEST ...                    ┌──────────┐   │
└────────────────────────────────────────────────────────┘
```

Mobile (360): stacked rows. The thumbnail (full width, 16:9) sits above the text only for WO-01. The others are text-only with an 88×66 thumb on the left, so the list stays scannable in about 1.5 screens.

```
┌──────────────────────────────────┐
│ WORK ORDERS          6 ORDERS    │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │ WO-01 feature still
│ WO-01 Abinara-1 legged robots    │
│ Robots that learn to walk.       │
│ ──────────────────────────────── │
│ ░░░░ WO-02 STORAVEST             │
│ ░░░░ Catching spoiled grain early│
│ ──────────────────────────────── │
│ ░░░░ WO-03 Interaksiku ...       │
└──────────────────────────────────┘
```

### 7.5 Project detail `/projects/<slug>/`: a work-order sheet

Desktop (1440):

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ header                                                   ← All work orders               │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ TITLE BLOCK (bordered table, mono labels)                                                │
│ ┌──────────┬──────────────────────────────┬─────────────┬──────────────┬────────────────┐│
│ │ WO-02    │ STORAVEST                    │ ROLE  CTO   │ 2026 – NOW   │ TEAM  startup  ││
│ ├──────────┴──────────────────────────────┴─────────────┴──────────────┴────────────────┤│
│ │ AI · IoT · Web dashboard                                     STATUS  IN PRODUCTION  ││
│ └──────────────────────────────────────────────────────────────────────────────────────┘│
│ STORAVEST                                                         (h1, step-4)           │
│ Sensors and AI that catch rice, corn and mushrooms going bad before it's too late.       │
├──────────────────────────────────────────────────────┬───────────────────────────────────┤
│ cols 1-7 (max 68ch)                                  │ cols 9-12 SPEC (sticky)           │
│ IN PLAIN WORDS                                       │ LINKS   Live site → · Repo →      │
│ paragraph                                            │ STACK   Python, … (from human)    │
│ THE PROBLEM                                          │ RESULTS                           │
│ paragraph                                            │  · numbers from CV                │
│ WHAT I BUILT                                         │ [ Email me about this ]           │
│ paragraph + FIG. 01 (framed screenshot, caption)     │                                   │
│ RESULTS                                              │                                   │
│ ▸ ENGINEERING NOTES (deep, collapsed)                │                                   │
│ GALLERY  FIG. 02, FIG. 03 (stacked, not a grid)      │                                   │
├──────────────────────────────────────────────────────┴───────────────────────────────────┤
│ ← WO-01 Abinara-1          All work orders            WO-03 Interaksiku →                │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```
For **WO-01 Abinara-1** only: FIG. 01 is a click-to-load 3D viewer showing the three robots, with joint-by-joint "explode" scrubbing. It's a poster still until clicked, so it isn't counted in LCP.

Tablet (768): the title block wraps into 2 rows of cells. SPEC moves below the h1 lead as a bordered block, and content is a single column at 8 cols.

Mobile (360):

```
┌──────────────────────────────────┐
│ header                           │
│ ← All work orders                │
│ ┌──────────┬───────────────────┐ │
│ │ WO-02    │ 2026 – NOW        │ │ title block: 2-col cells
│ ├──────────┼───────────────────┤ │
│ │ ROLE CTO │ AI · IOT · WEB    │ │
│ └──────────┴───────────────────┘ │
│ STORAVEST              (h1)      │
│ Lead sentence                    │
│ ┌ SPEC ────────────────────────┐ │
│ │ Live site → · Repo →         │ │
│ │ Results: …                   │ │
│ └──────────────────────────────┘ │
│ IN PLAIN WORDS …                 │
│ ░░░ FIG. 01 ░░░                  │
│ ▸ Engineering notes              │
│ [ Email me about this ]          │
│ ← WO-01        WO-03 →           │
└──────────────────────────────────┘
```

### 7.6 Lite `/lite/`: the same line, on paper

The same HTML content as home (shared partials). No canvas, no boot. Each station shows a still render of its end state.

Desktop (1440):

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ header  (toggle reads [3D VERSION]; Sound and Pause hidden: nothing to play)             │
├──────────────┬───────────────────────────────────────────────────────────────────────────┤
│ ROUTE CARD   │ OP 00 · LINE START                                                        │
│ (sticky,     │ Yuan Banny Albyan     [Download CV] [Email me]                             │
│ cols 1-2)    │ ───────────────────────────────────────────────────────────────────────── │
│ OP 00 START  │ OP 10 · ABOUT                     ┌───────────────────────────┐          │
│ OP 10 ABOUT  │ text cols 3-7                     │░░ Fiamv1 still, assembled ░│ cols 8-12│
│ OP 20 SKILLS │                                   └───────────────────────────┘          │
│ OP 30 WORK   │ OP 20 · SKILLS     7-row parts list   ░░ Phynix2 still ░░                 │
│ OP 40 TEST   │ OP 30 · WORK ORDERS  6 rows → /projects/<slug>/                          │
│ OP 50 SHIP   │ OP 40 · TEST RUN   log   ░░ three robots still ░░                         │
│ (anchor nav) │ OP 50 · DISPATCH   CV, email, LinkedIn, GitHub                            │
└──────────────┴───────────────────────────────────────────────────────────────────────────┘
```
Tablet (768): the route card becomes a horizontal, scrollable anchor strip under the header, and stills sit above each station's text at full width (max 560 px).
Mobile (360): same as tablet. Stills are 4:3 at full width, lazy-loaded except OP 00, and the route strip stays at `OP 10 / 50 · ABOUT`.

**When Lite is used:** user toggle (persisted); no WebGL2; boot failure or timeout; `navigator.connection.saveData`. If `deviceMemory ≤ 2`, home shows a one-line suggestion ("Your device may struggle with 3D. Try the lite version →") instead of forcing a switch. Reduced motion does **not** force Lite, see D7.

---

## 8. Components (behaviour notes for frontend-dev)

- **Header:** 56 px mobile / 64 px desktop, solid `--surface`, 1 px bottom `--line-strong`. Sticky. Main content uses `scroll-padding-top` = header + route strip, so focused elements are never hidden behind it (2.4.11).
- **Buttons:** primary = `--accent-fill` background, `--on-accent` text, 1 px `--ink` border, radius 2 px, min height 48 px, Archivo `wght 620`. Secondary = transparent, 1 px `--line-strong` border, `--ink` text. Toggles = mono label with `aria-pressed`.
- **Route card:** `<nav aria-label="Line stations">` with an ordered list of six links. The current station gets `aria-current="step"`. The PASS stamp is a decorative `::after`, and its state is also carried in the visually hidden text "(done)".
- **Spec disclosure:** native `<details><summary>Spec</summary>`. No JS.
- **Stamp:** mono uppercase, 2 px `--accent-text` border, `--accent-text` text, rotated −4°.
- **Work-order row / log row:** full-width rows separated by 1 px `--line`. The hover/focus state is a 4 px left rule in `--accent-fill` plus a `--surface-2` background, so it doesn't depend on colour alone (the rule is a shape).

---

## 9. Motion spec

Principle: **motion shows cause and effect on the line** (a part seats, a station is done, a robot walks). Nothing moves just to decorate. Scroll-linked 3D is *scrubbed*, so it has no duration: its state is a function of scroll progress, smoothed with a critically damped follow (`x += (target − x) · (1 − e^(−10·dt))`).

| # | Motion | Purpose | Duration | Easing | Reduced-motion fallback |
|---|---|---|---|---|---|
| M1 | Boot counter and log | Honest load feedback | Live (bytes loaded) | none, value updates | Same values, bar fill with no transition. No per-digit ticking. |
| M2 | Line power-on at 100 % | "Ready" moment | 300 ms lamp ramp | `--ease-out` | Lamps snap on |
| M3 | Camera dolly between stations | Carry the eye along the line | Scrubbed | Damped follow; path keys use `--ease-in-out` (smoothstep) | **Cut**: camera jumps to each station's pose when its section is ≥ 50 % visible, with a 200 ms canvas cross-fade |
| M4 | Part seat (assembly) | Show joint-by-joint construction | Scrubbed window ≈ 0.04 p per part. The final 15 % uses a servo curve (≈ 3 % overshoot). | `--ease-servo` | Station shown in its **end state** (fully assembled), no fly-ins |
| M5 | Belt crawl and walking gaits | Life on the line, the test run | Continuous; belt speed = gait speed | linear | **Off**: belt static, robots in a static stance (`qpos0` / mid-stride frame) |
| M6 | Walk-off at Dispatch | Payoff | Scrubbed over p 0–0.6 | linear along path | Robots shown standing past the gate. No walking. |
| M7 | Route card PASS stamp | Progress reward | 420 ms: scale 1.15→1, opacity 0→1, rotate −10°→−4° | `--ease-servo` | Appears instantly |
| M8 | Work-order hover/focus → arm points | Connect list and robot | Damped follow, about 350 ms to settle | critically damped | Arm stays in its presenting pose. Only the tag text changes. |
| M9 | Arm follows the cursor (OP 20 end, OP 30) | Play, "it's alive" | Damped follow, λ = 6/s. Returns to rest after 2 s idle (600 ms). | critically damped / `--ease-in-out` | **Off** |
| M10 | Theme switch | Same scene, restyled | UI colours 240 ms; scene materials and lights 600 ms | `--ease-in-out` | Instant |
| M11 | Hover/focus colour on controls | Feedback | 140 ms | `--ease-out` | Kept (colour-only changes are not motion) |
| M12 | Menu sheet (mobile) | Spatial continuity | 240 ms slide-up 16 px + fade | `--ease-out` | Fade only, 120 ms |
| M13 | Anchor jumps (route card, nav) | Orientation | Native `scroll-behavior: smooth` | browser | `scroll-behavior: auto` |

**Always on:**
- **Pause line** button (header, home only, `aria-pressed`). It stops M5, M6 auto-play, M9 and the hum, and persists in `localStorage`. This satisfies WCAG 2.2.2 for content that moves automatically for longer than 5 s.
- Rendering pauses when the tab is hidden, and when the canvas is off-screen on project pages.
- Only one walking-robot station animates at a time. Robots outside the view frustum ± 1 station are hidden.

`prefers-reduced-motion: reduce` = all fallbacks above, plus the duration tokens set to 0 ms (in the tokens file). It keeps the 3D as static poses (per brief §6) and offers Lite in the hero.

---

## 10. Sound spec

| Sound | Trigger | Character | Level | Notes |
|---|---|---|---|---|
| Factory hum (ambient) | After "Enter with sound" | Low 50/100 Hz hum + filtered brown noise + faint distant clank every 8–15 s (random) | Master −24 dB, fade in 1.2 s | Seamless; procedural, so it never loops audibly |
| Belt motor | Belt moving | Band-passed noise, pitch follows belt speed | −30 dB | Silent when the belt stops |
| Servo click | Part seats (M4, scrolling forward only), work-order focus, toggles | 40–80 ms click + short whine, ±5 % random pitch | −18 dB | **Rate limit 8/s.** Fast scrubbing must not machine-gun. |
| Stamp thunk | Route card PASS | Short low thump, 120 ms | −16 dB | |
| Footfalls | Walking robots | Servo tick per foot contact, from clip contact frames | −26 dB | Only for robots in view |
| Gate | Dispatch | Rising servo whine, 600 ms | −18 dB | |

- **Synthesised with the Web Audio API (rec.)**: zero audio bytes, and it fits the "procedural only" rule. If the human prefers recorded sound, use short AAC/Opus clips with a total budget ≤ 150 KB.
- No audio plays before a user gesture. The `AudioContext` is created on "Enter with sound" or on the Sound toggle.
- The **Sound toggle is always visible** in the header (`SOUND OFF` / `SOUND ON`, `aria-pressed`). Its state persists. Audio suspends when the tab is hidden and when "Pause line" is on.
- Sound is never the only carrier of information.

---

## 11. Accessibility notes (WCAG 2.2 AA, both themes)

**Structure:** `lang="en"`. One `h1` per page. Each station is a `<section aria-labelledby>` with an `h2` (`OP 20 · Skills`). The canvas is `aria-hidden="true"`, non-focusable, and carries no information that isn't also in the DOM.

**Focus order (home):**
1. Skip link "Skip to content" (first tab stop, visible on focus)
2. Wordmark → Line → Projects → Contact → Download CV → Sound → Theme → Pause line → Lite
3. Hero: Download CV → Email me → LinkedIn → GitHub → Enter with sound → Enter quietly (only once boot is done; before that, the boot status is a `role="progressbar"` with `aria-valuenow`, not focusable)
4. Route card links OP 00 → OP 50 (on desktop the rail comes after the header in DOM order)
5. Station content in order: Spec summaries, work-order links, "See all work orders", test log disclosures
6. Dispatch: CV, email, LinkedIn, GitHub → footer

**Keyboard paths:**
- Everything is reachable with Tab / Shift+Tab, and Enter/Space activates. Page scroll uses native keys (Space, PgDn, arrows). **No scroll-jacking, no single-character shortcuts** (2.1.4).
- Focusing a work-order row aims the arm at it (the keyboard equivalent of hover). Focusing a skill row doesn't move the scroll.
- The mobile menu is a modal dialog (`<dialog>`): focus moves to its first item, Esc closes it, and focus returns to the Menu button.
- With G1, there's no modal at boot. If G2 were chosen, it must be a `<dialog>` with focus trapped and Esc = Enter quietly.

**Focus indicator:** `outline: 3px solid var(--accent-text); outline-offset: 2px`. Contrast against the adjacent background is 5.1:1 light / 7.1:1 dark (on `--bg`) and ≥ 4.6:1 on every surface. It's never removed.

**Target size (2.5.8):** all controls are ≥ 44 × 44 px (header toggles 44 px tall; buttons 48 px). Inline text links within paragraphs fall under the inline exception. Route card rows are 44 px tall. On the mobile strip, the whole strip is one 44 px button that opens the station list.

**Other criteria:**
- 1.4.3 / 1.4.11: see the contrast tables. Text never sits on the canvas.
- 1.4.10 Reflow: works at 320 px. 1.4.4: works at 200 % text zoom (sizes in rem, no fixed-height text containers).
- 1.4.12 Text spacing: no clipped containers.
- 2.2.2: Pause line. 2.3.3: reduced-motion fallbacks.
- 2.4.11 Focus not obscured: `scroll-padding-top`.
- 2.5.7 Dragging: no drag is required anywhere. The optional orbit in the Abinara-1 viewer also has buttons ("Rotate left/right").
- 3.2.3 Consistent navigation: same header on every page.
- 1.4.13: the projects-index viewer is a fixed region, not a hover popup.
- 1.1.1: robot stills get descriptive alt text, e.g. "Phynix2, a six-legged robot with an arm, fully assembled on the conveyor". Decorative floor codes are `aria-hidden`.
- Screen readers: theme, sound and pause toggles announce their state. Boot completion is announced once via a polite live region ("3D line ready"). The page doesn't announce every percentage.

**Theme without flash:** a tiny inline script in `<head>` sets `data-theme` from `localStorage`, otherwise from `prefers-color-scheme`. The CSS media-query fallback covers no-JS.

---

## 12. Performance plan (Core Web Vitals)

- **LCP:** the hero `h1`, HTML + preloaded Archivo. Target < 1.5 s on 4G. The canvas is created after first paint (`requestIdleCallback`, or after `load`), and three.js plus the Draco decoder are fetched only then. LCP never waits on WebGL.
- **CLS:** the canvas is `position: fixed` (no layout). All images have `width`/`height`. Fonts use metric-matched fallbacks. The boot panel reserves its height. Target < 0.05.
- **INP:** scroll handlers only store a number, and rendering happens in rAF. Hover → IK target is set, not solved, in the event handler. Target < 200 ms.
- **Progressive robots:** boot set = decoder + Fiamv1. Phynix2 prefetches when OP 10 is ≥ 50 % visible, FiammettaV2 when OP 20 is ≥ 50 % visible. Each slot shows its still render until its GLB is ready.
- **Tiers:**
  - Desktop: DPR cap 2, shadows on the active station.
  - Mobile: DPR cap 1.5, one robot in frame, one shadow map at 512², no rim light.
  - Lite: no WebGL.
  - Frame-time guard: if p95 frame time stays above 28 ms for 3 s, drop the DPR one step, then turn shadows off.

---

## 13. Unslop check (applied to all directions and every wireframe)

The `/unslop` skill could not be invoked from this sub-agent session (there's no skill runner available here). I applied its stated criteria manually, plus the brief's list. **frontend-dev should run `/unslop` on the built screens** as the project rules require.

| Tell | Status |
|---|---|
| Purple/blue gradients, gradient text | None. No gradients in the UI at all. Flat tokens. |
| Glows, bloom, neon, glow blobs | None. No bloom pass, no `box-shadow` glow, no volumetric cones. Direction B (HMI) was rejected partly for this reason. |
| Glassmorphism / backdrop blur | None. Panels are solid. |
| Emoji labels / decorative icon soup | None. Text labels and OP/WO codes. |
| Uniform card grids | None. Skills = 7-row parts list, projects = ledger rows of variable height with one featured row, experience = log rows, gallery = stacked figures. |
| Hero + three cards | None. The hero is a name panel plus a live 3D line. |
| Default fonts (Inter, Space Grotesk, Poppins, JetBrains Mono) | None. Archivo (variable width) + Martian Mono. |
| Rounded-everything, soft drop shadows | Radius 0–2 px, no shadows. |
| Generic copy ("passionate", "crafting digital experiences") | Banned in the copy guidelines. Samples use plain, specific sentences. |
| Copying the reference | No depth meter (stamped route card instead), no "case files" (work orders), no full-screen gate (in-hero boot), no "paper mode" naming (just "Lite version"). |

Residual risk: rotated "PASS" stamps can tip into kitsch. Limit them to the route card and the test log, and keep them at 14 px mono.

---

## 14. Decisions needed (from the human)

| # | Question | Recommendation |
|---|---|---|
| D1 | Approve the **"Route Card"** UI direction (A) over Control Panel (B) / Floor Markings (C)? | A |
| D2 | **The CV PDF contains your phone number.** The site must not show it, so a public CV without the phone line is needed (you export it, or we redact it). Until then, "Download CV" can't ship. | Provide `cv-public.pdf` |
| D3 | **Which email is correct?** The CV and QUESTIONS.md listed different addresses. (Resolved: yuanalbyan7@gmail.com, BRIEF §9.) | Confirm one |
| D4 | Tagline: (a) "I build robots that walk, and the software around them." (b) "Legged robots, built one joint at a time." (c) "Build it till I make it." Your original line contains profanity. Do you want it on a recruiter-facing page? | (a) as the hero pitch, (c) as a footer sign-off |
| D5 | Use your CV photo in the About station (small "operator badge")? | Yes, it helps HR put a face to the name |
| D6 | Robot casting: Fiamv1 at About, Phynix2 at Skills (7 parts = 7 skills), FiammettaV2 at Work orders? | Yes |
| D7 | Reduced motion: the brief says both "static poses" (§6) and "Lite for reduced motion" (§4 default). Should reduced motion keep the 3D as static poses (with Lite offered), or switch straight to Lite? | Static 3D poses + Lite offered |
| D8 | Options: station map **A** (single line), projects **P1** (work orders in the gripper), gate **G1** (in-hero boot), meter **M1** (route card)? | A, P1, G1, M1 |
| D9 | Check the CV metrics before they go public (e.g. "100% accuracy" on the IK arm, "95% engagement improvement"). Recruiters may ask about them. | Confirm or soften each one |
| D10 | Show the GPA in About? (Resolved: no, BRIEF §9.) | Yes, inside the Spec disclosure |
| D11 | Sound: synthesised in the browser (zero download) or recorded clips? | Synthesised |
| D12 | Per-project content still outstanding: screenshots, live/repo links, stack, and a 3–5 sentence write-up each (already an open item in the brief). | Needed before the build of project pages |

---

## 15. Hand-off to frontend-dev (after approval)

- Tokens: `docs/design-tokens.css`. Scene values (`--scene-*`) are read from JS with `getComputedStyle(document.documentElement)` and re-read on theme change.
- Build order: HTML content + Lite (works alone) → header/toggles/theme → canvas + boot → OP 10 assembly → OP 20 → OP 30 IK → OP 40/50 gaits → sound.
- Verify GLB link node names for the material mapping (3.3) and for per-part assembly (each link must be a separate node under its joint).
- Joint `range` is `null` in `*.joints.json`. The cursor-follow IK needs sensible clamps per joint (ask the human or take them from the CAD/URDF limits).
