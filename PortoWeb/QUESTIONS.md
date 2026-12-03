# PortoWeb: Discovery Questions

Answer inline (put your answer after `→`). Skip any question and I'll mark it as an open item. **Nothing gets built until the sections marked ★ have answers.**

Reference: https://aryarefman.github.io/cases/. That's a three.js portfolio built around one strong metaphor (a scroll-driven dive from 8 km of sky down to a -4 km abyss, with a depth meter, about 25 Sketchfab sea models, "case files" cards, sound on/off at entry, and a non-3D "paper mode"). The goal is the same *level* of concept, but with a different world of your own. It shouldn't be a copy.

---

## 1. ★ Who and why
1. Whose portfolio is this? (name or handle, field, student or professional) → Mine: details in `PortoWeb/cv.pdf` (ITS IT student, legged robots / RL, Abinara-1)
2. Who has to be impressed by it? (recruiters, hackathon judges, clients, grad schools, a specific company) → Tech enthusiasts, HR at tech companies, robotics enthusiasts, general public (it has to work with scrolling and a few clicks)
3. What should they do after visiting? (download CV, email you, open GitHub, book a call) → it's basically for show off my projects, ,and if there's someone interest to contact me, direct them to my gmail yuanalbyan7@gmail.com
4. Tagline or one sentence about you → fuck it till i make it

## 2. ★ The niche concept (the "big metaphor")
Arya's site is "a dive through ocean depths". Yours needs one idea like that. Pick one or pitch your own:
- **A. Robotics lab / assembly line**: you scroll along a factory line and each station assembles part of a robot. Each section is one station, and the robot is complete by Contact.
- **B. Mech hangar**: a dark hangar with a giant humanoid mech. Each section lights up and inspects a different part (head = About, arms = Skills, core = Projects).
- **C. Robot arm workbench**: a top-down desk where a robot arm picks up and presents each project "file" or part.
- **D. Mission control / space station**: an orbital station where each module is a section, with rovers, satellites and drones.
- **E. Cyberpunk / android workshop**: a neon repair shop where an android is being rebuilt.
- **F. Your own idea:** →

5. Which concept? → **A. Robotics assembly line** (robot is finished at Contact)
6. Is there a "progress meter" like Arya's depth gauge? (e.g. assembly % / station number / altitude / system boot log) →

## 3. ★ 3D assets (Sketchfab)
Tell me which **components** you want and I'll search Sketchfab for matching models. Choose as many as you like:

| # | Component | Possible role in the site | Want it? |
|---|---|---|---|
| a | Humanoid robot (full body) | Hero "mascot" / guide that follows the scroll | |
| b | Industrial robot arm (6-axis, e.g. KUKA-style) | Picks up and presents project cards | |
| c | Mech / gundam-style giant robot | Centerpiece of a hangar concept | |
| d | Robot head / android face | Hero close-up that tracks the cursor | |
| e | Drone / quadcopter | Flies between sections as a transition | |
| f | Rover (Mars-rover style) | Drives along the timeline (Experience) | |
| g | Robot dog / quadruped | Playful companion or 404 page | |
| h | Small cute robot (e.g. WALL-E-like, original design) | Friendly tone instead of serious | |
| i | Exploded mechanical parts (gears, servos, circuit boards, chips) | Floating background / Skills section | |
| j | Workbench / lab props (monitors, tools, cables, crates) | Environment dressing | |
| k | Environment (hangar, factory, space station, lab room) | The whole world | |
| l | Other: | | |

7. Which components (letters)? →
8. Art style for the models: **realistic PBR** / **low-poly stylised** / **wireframe / hologram** / **toon-shaded**? →
9. Should the main robot be **animated** (idle, waving, walking: needs rigged models) or static with code-driven motion? →
10. Should it react to the user (cursor-tracking head, click to trigger an animation)? →
11. Licensing: OK to use **CC BY** models with a credits section like Arya's? Or **CC0 only** (fewer choices)? Paid Sketchfab models allowed? Budget? →
12. Downloading from Sketchfab needs a logged-in account. Will you download the files I pick, or give me a Sketchfab API token (kept out of git)? →

## 4. Sections and content
13. Which sections? (tick) About · Skills/What I work on · Projects/Case files · Awards · Experience · Organisations · Research/Papers · Blog · Contact · Other →
14. How many projects right now? Do you have screenshots, repo links and short write-ups for each? →
15. Separate detail page per project (like `/cases/<slug>`) or modal/inline? →
16. Do you have a CV PDF, a photo, and social links (GitHub, LinkedIn, email)? →
17. Languages: English only, or also Bahasa Indonesia (with a toggle)? →

## 5. Look and feel
18. Light, dark, or both? →
19. Colour mood (e.g. industrial orange + steel grey, neon cyan/magenta, clinical white lab, military olive) or brand colours you already have →
20. Font vibe: technical mono, clean grotesk, bold display, or something else →
21. 2–3 sites you like besides Arya's (and what you like about each) →
22. Anything you **don't** want (e.g. no sound, no loading screen, no custom cursor) →

## 6. Interaction and experience
23. Sound: ambient audio with an "enter with sound / enter quietly" gate like the reference? →
24. Loading intro / boot sequence (e.g. "SYSTEM BOOT 0%…100%")? →
25. Scroll-driven camera (the camera travels through the scene) or fixed scene with section transitions? →
26. A non-3D fallback ("paper mode" / lite mode) for low-end phones and accessibility? (strongly recommended) →
27. Mobile: same 3D experience scaled down, or a simplified version? →

## 7. Technical and hosting
28. Hosting: GitHub Pages (like the reference), Netlify, Vercel, own domain? Do you have a domain name? →
29. Stack preference: plain three.js + Vite (lean, my default), React Three Fiber, or no preference? (Note: Node.js isn't installed on this machine yet and is needed for any of these.) →
30. Contact form, or just mailto and links? (A form needs a backend or form service.) →
31. Analytics: none / privacy-friendly (Plausible, GoatCounter) / Google Analytics? →
32. Deadline or event this is for? →

---

### What happens next
1. You answer these. I write the project brief (`project/BRIEF.md`).
2. I search Sketchfab for 2–3 candidate models per chosen component and show you the shortlist (with license, poly count and file size) for you to pick.
3. `ux-designer` produces the concept and wireframes. **You approve the design** before any build.
4. Build, review, security pass, QA (performance budget: LCP < 2.5s, so models get compressed with Draco/KTX2).
