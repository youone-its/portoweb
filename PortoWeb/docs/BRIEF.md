# PortoWeb: Project Brief

Status: **confirmed** (human answered all open decisions 2026-12-02) · 2026-12-02
Sources: `PortoWeb/cv.pdf`, `PortoWeb/QUESTIONS.md`, decisions made in conversation.
Items marked *(default)* were not answered explicitly; the Director picked a sensible default that the human can override.

## 1. Purpose
Personal portfolio for **Yuan Banny Albyan**, an IT student at ITS Surabaya (2024–2028) focused on robotics and intelligent systems: legged robots, IK, simulation, plus full-stack, IoT, CV and AR work.
Goal: make visitors remember "the person who builds legged robots" and lead them to **download the CV / contact** him.

## 2. Audience
| Persona | Wants | Must be able to do it with |
|---|---|---|
| Tech HR / recruiter | Fast proof of skills, CV, contact | Scrolling plus 1–2 clicks, on mobile too |
| Robotics enthusiast | Real robots, real engineering details | Exploring the 3D, reading case studies |
| Tech enthusiast | A memorable, game-like experience | Interaction: sound, cursor, scroll |
| General public | Understand it without jargon | Plain-language copy and a clear story |

## 3. Concept: "The Assembly Line"
A scroll-driven robotics assembly line. Each section is a **station**. The cast is the owner's **own three robots** from Abinara-1 (team permission to show them at full CAD detail: **confirmed by the human**). There is no single mascot. Robots are put together as the visitor scrolls, and at Contact they are finished and walk off the line.
- **Phynix2:** hexapod with a 6-DOF arm and gripper
- **Fiamv1:** small quadruped
- **FiammettaV2:** large quadruped with a 6-DOF arm and gripper

Draft station map (the designer may refine it):
| # | Section | On the line |
|---|---|---|
| 0 | Boot / hero | Empty line powers up; name and tagline |
| 1 | About | First robot frame mounted |
| 2 | Skills | Actuators and electronics fitted (robotics, IK, simulation, full-stack, IoT, CV, AR/mobile) |
| 3 | Projects | Grippers present the project "work orders"; links to the projects page |
| 4 | Experience | Robots tested on the line (Abinara-1, STORAVEST, ITS Robotic, ARA, Procommit…) |
| 5 | Contact | All three robots finished and walking; CV download, email, LinkedIn, GitHub |

## 4. Decisions
| Topic | Decision |
|---|---|
| Theme | **Light and dark mode** with a toggle (respects `prefers-color-scheme`). **Light = clean lab** (white/light grey, one accent). **Dark = dark industrial** (steel/black, warm copper work-lights). |
| Intro | **Boot loader** ("SYSTEM BOOT 0→100%" tied to real model loading), then **"Enter with sound / Enter quietly"** |
| Sound | Ambient factory hum plus servo clicks on interaction; off unless chosen; toggle always visible |
| Projects | **One projects index page** showing all projects, **plus one page per project** (`/projects/<slug>`) |
| Motion | Procedural only: IK-generated gaits (`tools/gait.py`), scroll-driven assembly, cursor-reactive arms. No RL replay, no hand-keyed animation |
| 3D assets | Own robots at full mesh detail (Draco GLBs: 130 KB, 686 KB, 1.0 MB). Sketchfab only for set dressing if needed (CC0/CC BY, credited) |
| Fallback | Non-3D "lite" mode for low-end devices, `prefers-reduced-motion` and screen readers *(default)* |
| Mobile | Same story with a simplified scene (fewer robots on screen, lower pixel ratio) *(default)* |
| Language | English only *(default)* |
| Contact | Email, LinkedIn, GitHub, CV download. **No phone number** shown *(default)*. No contact form *(default)* |
| Stack | Vite + plain three.js, no framework *(default)* |
| Hosting | GitHub Pages *(default)* |
| Analytics | None at launch *(default)* |

## 5. Projects (from the CV; the human will supply screenshots and links)
1. **Abinara-1 legged robots:** quadruped locomotion in IsaacLab, Phynix2 hexapod, 6-DOF arm with IK, USD/mesh import pipeline
2. **STORAVEST:** agritech AI + IoT spoilage detection, web dashboard (CTO)
3. **Interaksiku:** CV hand-tracking as an accessibility input for an SLB school
4. **Balikpapan AR tour:** Flutter/Unity AR virtual tour, about 500 visitors
5. **ITS Robotic event platform:** Next.js/Node/MySQL, 1,200+ registrants
6. **Wonderful Photostudio:** multi-booth photobooth sync with a payment gateway

## 6. Non-functional requirements
- WCAG 2.2 AA in both themes; all content reachable without WebGL; keyboard navigable
- Core Web Vitals: LCP < 2.5 s, INP < 200 ms, CLS < 0.1. 3D loads progressively, with each robot loaded when its station comes into view
- `prefers-reduced-motion`: no auto-walking or camera sweeps; static poses
- No secrets in the repo; no third-party trackers at launch

## 7. Out of scope (v1)
Blog, CMS, contact form backend, multiple languages, analytics.

## 8. Open items
- Screenshots, links and short write-ups per project (human)
- Tagline / one-line pitch (human; the designer may propose options)
- Domain name, if any (human)

## 9. Human decisions, 2026-12-02 (design approval)
Design gate passed: the human **approved `docs/DESIGN.md` ("Route Card")** with these answers to its §14:
| # | Decision |
|---|---|
| D1 | "Route Card" direction **approved** |
| D2 | **Never publish the phone number.** Public CV = `public/cv/yuan-banny-albyan-cv.pdf` (phone removed by redaction, email corrected, photo downscaled; verified by text extraction). The original `cv.pdf` is git-ignored |
| D3 | Contact email: **yuanalbyan7@gmail.com** |
| D4 | Tagline: **"Learn it till I earn it."** |
| D5 | Use the CV photo as the operator badge (`public/img/operator.jpg`); swap in `me.jpeg` later if provided |
| D6 | Casting approved: Fiamv1 at About, Phynix2 at Skills, FiammettaV2 at Work orders |
| D7 | Reduced motion: static 3D poses, with Lite offered |
| D8 | Options A (single line + tracking camera), P1, G1, M1 approved |
| D9 | CV metrics are accurate as written |
| D10 | **Don't show the GPA** |
| D11 | Sound: synthesised in the browser with Web Audio |
| D12 | Projects: use **one shared placeholder image** for all projects for now (template first); real assets later |

## 10. Human decisions, 2026-12-02 (v1.1 amendment)
These override DESIGN.md §9–§13 where they conflict. The human explicitly relaxed the "no glow/bloom/gradient" rule for the effects listed here.
| # | Decision |
|---|---|
| A1 | **Looping sound across the whole site:** a quiet synthesised **music bed + factory ambience** (both layered), on by default. Browsers block audio before a user gesture, so it starts on the visitor's first click or key press anywhere on any page, and it resumes on every page they navigate to. The Sound toggle stays visible and the choice persists (WCAG 1.4.2). "Enter quietly" and turning Sound off both disable it. |
| A2 | **Project preview before clicking, everywhere:** hover/focus preview (image, one-line summary, key result, tags) on the home OP 30 work orders and on the `/projects/` list. On touch, the first tap previews and the second opens. |
| A3 | **Light-mode robots: graphite body + safety-orange** grippers and joint caps, for contrast on the white lab. Dark mode is unchanged. |
| A4 | **Eye candy (all four):** (1) welding sparks + flash + small camera shake when a part seats; (2) lamp glow, light beams with dust haze, soft bloom (strongest in dark mode); (3) laser scan line over finished robots, holographic measurement callouts, crosshair cursor; (4) page transitions (factory-shutter wipe), decode/typing text reveals, PASS stamps that thump in with ink. The route-card concept stays intact. All effects respect `prefers-reduced-motion`, the Pause line button and the performance budgets, and are reduced or disabled on low-end and mobile devices. |

## 11. Human decisions, 2026-12-03 (v2 amendment)
| # | Decision |
|---|---|
| V1 | **Tactical "attribute" layer, inspired by competitive-shooter UI (Valorant-like), original design only.** No Riot/Valorant logos, fonts, character art, sounds or copied screens. Chosen elements: **robot "agent select" cards** (role, stat bars, "lock in" when assembly completes), **skill "abilities"** (keybind-style slots Q/E/C/X, icon, short description, proficiency bar), and a **tactical HUD frame** (angular cut corners, diagonal hazard stripes, corner brackets, a top round/score bar for the route card, kill-feed style pop-ups when a station passes). Match history: not chosen. |
| V2 | Accent stays **orange/copper**. **Robot colours swap per theme:** light theme = graphite robots (current, correct); **dark theme = light robots** (white/silver body, orange accents), replacing the gunmetal ones. |
| V3 | **Splash screen**, first open: a walk-through zoom where the camera flies through the window of a garage/workshop and ends on the current home hero design. |
| V4 | **Rift page transition** on every page change: the outgoing section collapses into thin cracks of pixels that tear open into the next page. Replaces the factory-shutter wipe (BRIEF §10 A4.4). |
| V5 | Content source: `~/Documents/web/MY-PORTOWEB` (the owner's earlier site, cloned from github.com/foxtrotsix/MY-PORTOWEB). **Projects stay the CV's 6.** Add from it: **organisations** (Abinara1 team leader, STORAVEST CTO, RAHMAt member, BRICS_Edu member, with logos), the **photo gallery** (6 photos and captions; strip EXIF; some show other people), and **project videos** (muted, looping, compressed; originals up to 17 MB). Not added: its 8-project list, Instagram/YouTube, its tagline. |

## 12. Human decisions, 2026-12-03 (v2 design answers)
| # | Decision |
|---|---|
| W1 | **Splash is full-screen on first load** (overrides DESIGN-v2's in-canvas recommendation). The hero HTML is still rendered underneath from first paint; the splash must be skippable (Skip button / any key / click), first visit per session only, and never shown with reduced motion, no WebGL2, Save-Data or Lite. |
| W2 | All other DESIGN-v2 recommendations accepted: gallery = home station OP 45 "Shop floor"; organisations = "Crews" table at OP 40; Q/E/C/X are labels only (not shortcuts); the shift bar replaces the route-card rail; dark-theme robots white/silver (`#CDD1D5` body, `#3A3F45` servos, `#F05A14` joints). |
| W3 | Defaults where no value was given: **no robot mass** on the unit cards; **no proficiency bars** on the abilities; Abinara-1 role = **General Manager** (CV); **no years** for RAHMAt and BRICS_Edu. |
| W4 | **Media** (source re-cloned to `PortoWeb/assets-src/MY-PORTOWEB`, git-ignored; the earlier copy in `~/Documents/web` disappeared): usable videos are `RL.mp4` (46 s, 1080p, 16 MB), `pinix.mp4` (63 s, 16 MB) and `interaksiku.mp4` (19 s, vertical). `balikpapan.mp4`, `fia1.mp4` and `sign.mp4` are HTML pages, not videos, so they're unusable. Mapping: Abinara-1 → RL, pinix, `fia2.jpeg`/`fia3.png` renders, `mentorarm.jpeg`; STORAVEST → `storavest.jpeg`, `bisnis.png`, logo `storavest.png`; Interaksiku → `interaksiku.mp4`; Balikpapan AR, ITS Robotic platform, Wonderful Photostudio → no media (placeholder). `brics.mp4` (UTBK course) is unused: not one of the CV's 6. |
| W5 | **Gallery consent pending.** Until the human confirms, ship only photos without identifiable other people (`fia2.jpeg` render; `mentorarm.jpeg` cropped so no person is identifiable). Hold `gm`, `hiling`, `firstday` (group photos) and `ara` (Instagram screenshot showing other people's names). |

## 13. Human approval, 2026-12-03: DESIGN-v2 rev 2
Human statement (verbatim): "I approve DESIGN-v2 rev 2 and the 4 recommendations, and The people in the group photos (committee screenshot, GM group, beach trip, first-day group) have agreed to be shown publicly."
- `docs/DESIGN-v2.md` rev 2 is **approved**, including its §9 recommendations: quieter A4 effects; a rift of 3 cracks at 520 ms with no sound; a "Download CV" link on the splash; a typographic "NO CAPTURE ON FILE" figure for projects without media until screenshots arrive.
- **The gallery W5 hold is lifted.** The human states that the people shown in `ara` (committee screenshot), `gm`, `hiling` and `firstday` agreed to public display. Strip EXIF from every photo, and crop `ara` to its image content (no app chrome).
