import { html } from './html.js';
import { head, header, footer, routeCard, configure } from './layout.js';
import { person, stations, about, skills, skillsIntro, projects, testLog, units, abilities, crews, gallery } from './content.js';

const ext = (href, label) => html`<a href="${href}" rel="noopener" target="_blank">${label}<span class="vh"> (opens in a new tab)</span></a>`;

// Robot stills: one per theme, CSS shows the matching one (display:none images are not fetched when lazy).
const STILL = { width: 1200, height: 900 };
export const stillAlt = {
  fiamv1: 'Fiamv1, a small four-legged robot, fully assembled on the conveyor',
  phynix2: 'Phynix2, a six-legged robot with an arm, fully assembled on the conveyor',
  fiammettav2: 'FiammettaV2, a large four-legged robot with an arm, standing on the conveyor',
  line: 'Fiamv1, Phynix2 and FiammettaV2 standing in a column on the conveyor',
};
export function still(name, { cls = '' } = {}) {
  const img = (theme) => html`<picture class="still still--${theme}">
      <source type="image/avif" srcset="/img/stills/${name}-${theme}.avif">
      <img src="/img/stills/${name}-${theme}.webp" width="${STILL.width}" height="${STILL.height}" alt="${stillAlt[name]}" loading="lazy" decoding="async">
    </picture>`;
  return html`<figure class="stills ${cls}">${img('light')}${img('dark')}</figure>`;
}

const strip = (left, i) => html`<p class="titleblock" aria-hidden="true"><span>${left}</span><span>Sheet ${i + 1}/${stations.length}</span></p>`;
const stationHead = (s, i) => html`${strip(s.code, i)}<h2 class="station__title" id="${s.id}-h"><span class="vh">${s.code} · </span>${s.name}</h2>`;

const spec = (body, label = 'Spec') => html`<details class="spec"><summary>${label}</summary><div class="spec__body">${body}</div></details>`;

// ---------- Station content (shared by home and Lite) ----------

function hero(mode) {
  const s = stations[0];
  return html`
  ${strip(`${s.code} · ${s.name}`, 0)}
  <h1 class="hero__name" id="${s.id}-h" tabindex="-1">${person.name}</h1>
  <p class="hero__tagline">${person.tagline}</p>
  <p class="hero__sub mono">${person.sub}</p>
  <div class="actions">
    <a class="btn btn--primary" href="${person.cv}" download>Download CV <span class="btn__meta">(PDF, ${person.cvSize})</span></a>
    <a class="btn" href="mailto:${person.email}">Email me</a>
  </div>
  <p class="inline-links">${ext(person.linkedin, 'LinkedIn')} ${ext(person.github, 'GitHub')}</p>
  ${mode === 'home' ? html`<p class="hero__hint mono">Scroll to start the line <span aria-hidden="true">↓</span></p>
  <p class="hero__lite" data-lite-offer hidden>Prefer a quieter page? <a href="/lite/" data-line="lite">Try the lite version <span aria-hidden="true">→</span></a></p>` : ''}`;
}

const aboutBody = () => html`
  <div class="badge">
    <picture>
      <source type="image/avif" srcset="${person.photo}.avif">
      <source type="image/webp" srcset="${person.photo}.webp">
      <img class="badge__photo" src="${person.photo}.jpg" width="192" height="192" alt="Portrait of Yuan Banny Albyan" loading="lazy" decoding="async">
    </picture>
    <p class="badge__label mono">Operator<br><strong>${person.short}</strong></p>
  </div>
  ${about.paras.map((p) => html`<p>${p}</p>`)}
  <p class="mono small">${about.education}</p>
  ${spec(html`<dl class="kv">${about.spec.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`)}`;

// v2 icons: original, 24 x 24, 2 px stroke, square caps (DESIGN-v2 §1.5). Decorative.
const ICONS = {
  leg: 'M5 3l7 8-4 10M3 21h10M11 9.5l2 2',
  aperture: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 11.5v1M1 12h2M21 12h2',
  box: 'M3 10v11h13V10M3 10l3-4h10M13 11l8-8M15 3h6v6',
  arm: 'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M6 18l3-6 4 2 3-5M16 9l1-3M16 9l3-1',
};
const icon = (name) => html`<svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const skillRow = (k) => html`<li class="part${k.n === 7 ? ' part--accent' : ''}" data-part="${k.part}">
      <span class="part__n mono" aria-hidden="true">${String(k.n).padStart(2, '0')}</span>
      <span class="part__text"><span class="part__asm mono">${k.assembly}</span><span class="part__skill">${k.plain}</span></span>
      <span class="part__state mono" aria-hidden="true"></span>
      ${spec(html`<p>${k.spec}</p>`)}
    </li>`;
// Abilities (Q/E/C/X are labels only, W2: no key handlers). Each leg pair is one slot with 2 charges.
const skillsBody = () => html`
  <p class="lead">${skillsIntro}</p>
  <div class="abilities">
    ${abilities.map((a) => html`<section class="ability${a.ultimate ? ' ability--ult' : ''}" aria-labelledby="ability-${a.key}">
      <h3 class="ability__head" id="ability-${a.key}">
        <span class="ability__key chamfer-s mono" aria-hidden="true">${a.key}</span>
        ${icon(a.icon)}
        <span class="ability__name mono">${a.name}${a.ultimate ? html` <span class="ability__ult">· Ultimate</span>` : ''}<span class="vh">: ${a.part}</span></span>
        <span class="ability__pips" aria-hidden="true">${a.rows.map(() => html`<i></i>`)}</span>
      </h3>
      <ol class="parts">${a.rows.map((n) => skillRow(skills[n - 1]))}</ol>
    </section>`)}
  </div>`;

// Unit cards (DESIGN-v2 §1.4): measured values in <dd>, bars decorative. LOCKED IN on a solid plate.
const ticks = (n) => html`<span class="ticks" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => html`<i class="${i < n ? 'on' : ''}"></i>`)}</span>`;
const unitCard = (u) => html`<section class="unit chamfer-l" aria-labelledby="unit-${u.id}-h" data-unit="${u.id}">
    <span class="unit__brackets" aria-hidden="true"></span>
    <p class="unit__no mono">Unit ${String(u.n).padStart(2, '0')} / 03</p>
    <h3 class="unit__name" id="unit-${u.id}-h">${u.name}</h3>
    <p class="unit__role mono">${u.role}</p>
    <p class="unit__line">${u.line}</p>
    <dl class="unit__stats">
      <div class="unit__stat"><dt>DOF</dt><dd>${u.dof}</dd>${ticks(u.bars.dof)}</div>
      <div class="unit__stat unit__stat--full"><dt>Legs</dt><dd>${u.legs}</dd>${ticks(u.bars.legs)}</div>
      <div class="unit__stat unit__stat--full"><dt>Arm</dt><dd>${u.arm}</dd>${ticks(u.bars.arm)}</div>
      <div class="unit__stat"><dt>Height</dt><dd>${u.height.toFixed(2)} m</dd>${ticks(u.bars.height)}</div>
      <div class="unit__stat"><dt>Width</dt><dd>${u.width.toFixed(2)} m</dd>${ticks(u.bars.width)}</div>
    </dl>
    <p class="unit__asm mono">Assembling <span data-joints>0</span>/${u.dof}</p>
    <p class="unit__lock mono"><span>Locked in</span></p>
  </section>`;
const unitFor = (stationId) => units.find((u) => u.station === stationId);

// OP 40 roster: a table, not a card grid.
const roster = () => html`<table class="roster">
    <caption class="mono">Roster</caption>
    <thead><tr><th scope="col">Unit</th><th scope="col">Role</th><th scope="col">DOF</th><th scope="col">Status</th></tr></thead>
    <tbody>${units.map((u) => html`<tr data-roster="${u.id}"><th scope="row">${u.name}</th><td>${u.role}</td><td class="mono">${u.dof}</td><td class="mono" data-roster-state>Locked in</td></tr>`)}</tbody>
  </table>`;

// ---------- v2 media helpers (DESIGN-v2 §5) ----------
const pad2 = (n) => String(n).padStart(2, '0');
/** AVIF + WebP picture with explicit size (CLS). `src` has no extension. */
const pic = (src, w, h, alt, { lazy = true, cls = '' } = {}) => html`<picture><source type="image/avif" srcset="${src}.avif"><img class="${cls}" src="${src}.webp" width="${w}" height="${h}" alt="${alt}" ${lazy ? html`loading="lazy"` : ''} decoding="async"></picture>`;
/** Typographic figure for projects without media (§5.4, Decision 4): honest, not placeholder art. */
const noCapture = (p, cls = '') => html`<div class="nocap ${cls}" role="img" aria-label="No capture on file for ${p.title}"><span class="nocap__wo mono" aria-hidden="true">${p.wo}</span><span class="nocap__title" aria-hidden="true">${p.title}</span><span class="nocap__note mono" aria-hidden="true">Fig. 01 · No capture on file</span></div>`;
/** Muted looping clip: plays only in view, never with reduced motion / Save-Data / Pause line (video.js). */
const videoFig = (f, n) => html`<figure class="fig vid${f.vertical ? ' vid--tall' : ''}" data-video>
        <div class="vid__frame"><video muted loop playsinline preload="none" poster="${f.poster}" width="${f.width}" height="${f.height}"><source src="${f.src}" type="video/mp4"></video></div>
        <figcaption class="fig__cap mono"><span>Fig. ${pad2(n)} · ${f.caption}</span><button type="button" class="toggle vid__toggle" aria-pressed="false" data-video-toggle>Pause<span class="vh"> video</span></button></figcaption>
      </figure>`;

// Preview card content (BRIEF §10 A2), one per project. Rendered into a <template> so its images
// only load when a preview opens. `eager` is for the server-rendered /projects/ viewer.
const woCard = (p, { eager = false } = {}) => html`<div class="wo-card" data-slug="${p.slug}">
    <span class="wo-card__media">${p.preview
    ? html`<video class="wo-card__img" muted loop playsinline preload="none" poster="${p.preview.poster}" width="${p.preview.width}" height="${p.preview.height}" data-preview-video><source src="${p.preview.video}" type="video/mp4"></video>`
    : p.image ? pic(p.image.src, p.image.width, p.image.height, '', { lazy: !eager, cls: 'wo-card__img' }) : noCapture(p, 'nocap--card')}</span>
    <p class="wo-card__fig mono">Fig. ${p.wo} · ${p.caption}</p>
    <p class="wo-card__title">${p.title}</p>
    <p class="wo-card__line">${p.oneLiner}</p>
    <p class="wo-card__result"><span class="mono small">Key result</span> ${p.keyResult}</p>
    <ul class="wo-card__tags mono" aria-label="Tags">${p.domain.split(' · ').map((t) => html`<li>${t}</li>`)}</ul>
  </div>`;
const previewParts = () => html`<template id="wo-previews">${projects.map((p) => woCard(p))}</template>
  <div class="wo-preview" id="wo-preview" role="tooltip" hidden></div>`;

const workBody = () => html`
  <p class="lead">Six things I’ve built. Open one for the full story.</p>
  <ol class="wo-list">
    ${projects.map((p) => html`<li class="wo" data-wo="${p.wo}" data-slug="${p.slug}">
      <span class="wo__code mono">${p.wo}</span>
      <span class="wo__main"><a class="wo__link stretch" href="/projects/${p.slug}/">${p.title}</a><span class="wo__line">${p.oneLiner}</span></span>
      <span class="wo__domain mono">${p.domain}</span>
    </li>`)}
  </ol>
  <p><a class="btn" href="/projects/">See all work orders <span aria-hidden="true">→</span></a></p>
  ${previewParts()}`;

// Crews (§5.2): a table at the top of OP 40. Logos on white plates in both themes, original colours.
const crewsTable = () => html`<table class="crews">
    <caption class="mono">Crews</caption>
    <thead class="vh"><tr><th scope="col">Logo</th><th scope="col">Organisation</th><th scope="col">Role</th></tr></thead>
    <tbody>${crews.map((c) => html`<tr><td class="crews__logo"><img src="${c.logo}" width="64" height="40" alt="" loading="lazy" decoding="async"></td><th scope="row">${c.name}</th><td>${c.role}</td></tr>`)}</tbody>
  </table>`;

const testBody = () => html`
  ${crewsTable()}
  <p class="lead">Every role I’ve held, newest first. Each one passed.</p>
  ${roster()}
  <ol class="log">
    ${testLog.map((t, i) => html`<li class="log__row">
      <p class="log__stamp mono"><span class="tag">Test ${String(i + 1).padStart(2, '0')} · Pass</span></p>
      <h3 class="log__role">${t.role}</h3>
      <p class="log__when mono">${t.when}</p>
      <p class="log__plain">${t.plain}</p>
      ${spec(html`<ul>${t.spec.map((x) => html`<li>${x}</li>`)}</ul>`)}
    </li>`)}
  </ol>`;

const dispatchBody = () => html`
  <p class="route-stamp mono" data-route-stamp hidden><span class="stamp">Route complete</span></p>
  <p class="lead">Finished robots ship from here. So do messages.</p>
  <div class="actions actions--big">
    <a class="btn btn--primary btn--big" href="${person.cv}" download>Download CV <span class="btn__meta">(PDF, ${person.cvSize})</span></a>
    <a class="btn btn--big" href="mailto:${person.email}">Email Yuan</a>
  </div>
  <p class="dispatch__address"><span class="mono small">Email</span> <span class="copyable">${person.email}</span></p>
  <p class="inline-links">${ext(person.linkedin, 'LinkedIn')} ${ext(person.github, 'GitHub')}</p>`;

// OP 45 Shop floor (DESIGN-v2 §5.3): the gallery is filled in from content.gallery.
const floorBody = () => {
  const rows = [];
  for (let k = 0; k < gallery.length; k += 2) rows.push(gallery.slice(k, k + 2));
  return html`<p class="lead">Photos from the lab, the team and the renders.</p>
  <div class="floor">${rows.map((row, r) => html`<div class="floor__row${r % 2 ? ' floor__row--flip' : ''}">${row.map((g, k) => html`<figure class="floor__fig floor__fig--${g.frame}">
      <a class="floor__link" href="/media/floor-${g.id}-full.avif">${pic(`/media/floor-${g.id}`, g.w, g.h, g.alt)}<span class="vh"> (full-size image)</span></a>
      <figcaption class="fig__cap mono">Fig. 45-${pad2(r * 2 + k + 1)} · ${g.caption}</figcaption>
    </figure>`)}</div>`)}</div>`;
};

const bodies = [null, aboutBody, skillsBody, workBody, testBody, floorBody, dispatchBody];
const stillFor = [null, 'fiamv1', 'phynix2', 'fiammettav2', 'line', null, null]; // OP 45 has photos; OP 50 none

// ---------- Home ----------

// Splash plate (DESIGN-v2 §3.2/§3.6): shown only while html[data-splash]. Shot 1 as SVG (classes only:
// the CSP forbids style attributes), boot readout, and the three actions. role=presentation:
// screen readers read the hero underneath; the real controls are the buttons and the CV link.
const splashPlate = () => html`
<div class="splash" role="presentation">
  <svg class="splash__art" aria-hidden="true" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
    <rect class="sp-sky" width="1440" height="900"/>
    <rect class="sp-ground" y="640" width="1440" height="260"/>
    <rect class="sp-reflect" x="562" y="652" width="132" height="120"/>
    <polygon class="sp-wall" points="380,640 380,330 720,236 1060,330 1060,640"/>
    <polygon class="sp-roof" points="360,336 720,226 1080,336 1080,350 720,242 360,350"/>
    <rect class="sp-window" x="548" y="418" width="160" height="100"/>
    <path class="sp-frame" d="M548 418h160v100H548zM628 418v100M548 468h160"/>
    <rect class="sp-door" x="780" y="470" width="190" height="170"/>
    <path class="sp-slats" d="M780 490h190M780 510h190M780 530h190M780 550h190M780 570h190M780 590h190M780 610h190"/>
    <text class="sp-stencil" x="875" y="460" text-anchor="middle">LINE 01</text>
    <rect class="sp-pole" x="1196" y="300" width="8" height="340"/>
    <path class="sp-pole" d="M1200 300h-60v8h60z"/>
    <polygon class="sp-glow" points="1132,310 1156,310 1250,640 1040,640"/>
  </svg>
  <div class="splash__hud">
    <div class="splash__boot" aria-hidden="true">
      <p class="mono"><span>System boot</span> <span><span data-splash-pct>000</span> %</span></p>
      <div class="splash__bar"><i data-splash-fill></i></div>
      <p class="mono splash__log" data-splash-log>&nbsp;</p>
    </div>
    <div class="splash__actions">
      <a class="splash__cv" href="${person.cv}" download>Download CV <span class="btn__meta">(PDF)</span></a>
      <button type="button" class="btn chamfer-m splash__btn" data-splash-skip="quiet">Skip, sound off</button>
      <button type="button" class="btn btn--primary chamfer-m splash__btn" data-splash-skip="sound">Skip intro</button>
    </div>
  </div>
</div>`;

// Shift bar (DESIGN-v2 §1.2): replaces the route-card rail on home. Scores + 7 chamfered segments;
// phones get one 44 px button that opens the station list.
const shiftBar = () => html`
<nav class="shift" aria-label="Line stations">
  <p class="shift__score mono"><span class="shift__label">Ops passed</span> <b data-ops>00</b><span class="shift__station" data-shift-station></span></p>
  <button type="button" class="shift__toggle mono" aria-expanded="false" aria-controls="shift-list">
    <span data-shift-now>OP 00 / 50 · Start</span>
    <span class="shift__ticks" aria-hidden="true">${stations.map(() => html`<i></i>`)}</span>
    <span><span data-shift-units>0</span>/3</span>
  </button>
  <ol class="shift__list" id="shift-list">
    ${stations.map((st) => html`<li><a class="shift__seg chamfer-s" href="#${st.id}" data-op="${st.id}"><span class="shift__code mono">${st.code.replace('OP ', '')}</span><span class="shift__name mono">${st.code} · ${st.name}</span><span class="shift__pass mono" aria-hidden="true">Pass</span><span class="vh shift__done"></span></a></li>`)}
  </ol>
  <p class="shift__score shift__score--units mono"><b data-units>00</b>/03 <span class="shift__label">Units locked</span></p>
</nav>`;

export function homePage() {
  return html`${head({ page: 'home', entry: '/src/pages/home.js', description: `${person.name}: I build legged robots and the software around them. IT student at ITS Surabaya, Abinara-1 robotics team.` })}
${header('home')}
${splashPlate()}
<div class="line-canvas" aria-hidden="true"></div>
<div class="callouts" aria-hidden="true" hidden><span class="callout"></span><span class="callout"></span></div>
${shiftBar()}
<div class="feed" aria-hidden="true"></div>
<p class="vh" role="status" data-status></p>
<main id="main" tabindex="-1" class="line">
  <section class="station station--hero" id="op-00" aria-labelledby="op-00-h" data-station="0">
    <div class="station__window">
      <div class="boot" data-boot hidden>
        <p class="boot__readout mono"><span>System boot</span> <span><span data-boot-pct>000</span> %</span></p>
        <div class="boot__bar" role="progressbar" aria-label="System boot" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i data-boot-fill></i></div>
        <ol class="boot__log mono" data-boot-log></ol>
        <div class="boot__actions" data-boot-actions hidden>
          <button type="button" class="btn btn--primary" data-enter="sound">Enter with sound</button>
          <button type="button" class="btn" data-enter="quiet">Enter quietly</button>
        </div>
        <div class="boot__fallback" data-boot-fallback hidden>
          ${still('line', { cls: 'stills--boot' })}
          <p>3D isn’t available on this device, so here’s the <a href="/lite/" data-line="lite">lite line</a>.</p>
        </div>
        <p class="vh" aria-live="polite" data-boot-live></p>
      </div>
    </div>
    <div class="panel">${hero('home')}</div>
  </section>
  ${stations.slice(1).map((s, k) => html`
  <section class="station${unitFor(s.id) ? ' station--star' : ''}" id="${s.id}" aria-labelledby="${s.id}-h" data-station="${k + 1}">
    <div class="station__window">${unitFor(s.id) ? html`<span class="view-brackets" aria-hidden="true"></span>` : ''}</div>
    <div class="panel">${stationHead(s, k + 1)}${bodies[k + 1]()}</div>
    ${unitFor(s.id) ? unitCard(unitFor(s.id)) : ''}
  </section>`)}
</main>
${footer()}`;
}

// ---------- Lite ----------

export function litePage() {
  return html`${head({ page: 'lite', title: 'Lite line', entry: '/src/pages/lite.js', description: `${person.name}: the same story without 3D. Legged robots, projects, experience and contact.` })}
${header('lite')}
<div class="lite">
  ${routeCard('lite')}
  <main id="main" tabindex="-1" class="lite__main">
    <section class="lite-station lite-station--hero" id="op-00" aria-labelledby="op-00-h">
      <div class="lite-station__text">${hero('lite')}</div>
    </section>
    ${stations.slice(1).map((s, k) => html`
    <section class="lite-station" id="${s.id}" aria-labelledby="${s.id}-h">
      ${stillFor[k + 1] ? still(stillFor[k + 1], { cls: 'lite-station__still' }) : ''}
      <div class="lite-station__text">${stationHead(s, k + 1)}${bodies[k + 1]()}</div>
    </section>`)}
  </main>
</div>
${footer()}`;
}

// ---------- Projects index ----------

const thumb = (p, cls) => (p.image ? pic(p.image.src, p.image.width, p.image.height, '', { cls }) : noCapture(p, `nocap--thumb ${cls}`));

export function projectsPage() {
  const first = projects[0];
  return html`${head({ page: 'projects', title: 'Work orders', entry: '/src/pages/projects.js', description: 'Six projects by Yuan Banny Albyan: legged robots, agritech AI and IoT, accessibility, AR, web platforms and booth software.' })}
${header('projects')}
<main id="main" tabindex="-1" class="board">
  <div class="board__head">
    <p class="titleblock" aria-hidden="true"><span>Work orders</span><span>${projects.length} orders · 2024–2026</span></p>
    <h1 class="board__title">Work orders</h1>
    <p class="lead">Everything I’ve built. Open one for the full story.</p>
  </div>
  <div class="board__grid">
    <ol class="ledger" aria-label="Projects">
      <li class="ledger__labels mono" aria-hidden="true"><span>WO</span><span>Project</span><span>What it is</span><span>Role</span><span>Year</span></li>
      ${projects.map((p, i) => html`<li class="ledger__row${i === 0 ? ' ledger__row--feature' : ''}" data-slug="${p.slug}">
        ${thumb(p, 'ledger__thumb')}
        <span class="ledger__wo mono">${p.wo.replace('WO-', '')}</span>
        <span class="ledger__title"><a class="stretch" href="/projects/${p.slug}/"><span class="vh">${p.wo} </span>${p.title}</a><span class="ledger__domain mono">${p.domain}</span></span>
        <span class="ledger__what">${p.oneLiner}</span>
        <span class="ledger__role">${p.roleShort}</span>
        <span class="ledger__year mono">${p.yearsShort}</span>
      </li>`)}
    </ol>
    <aside class="viewer" aria-label="Selected work order" data-viewer>
      <div data-viewer-card>${woCard(first, { eager: true })}</div>
      <p><a class="btn" data-viewer-link href="/projects/${first.slug}/">Open work order <span aria-hidden="true">→</span><span class="vh" data-viewer-name> ${first.title}</span></a></p>
    </aside>
  </div>
  ${previewParts()}
</main>
${footer()}`;
}

// ---------- Project detail ----------

// Figures below the title block and lead, so the h1 stays the LCP element (§5.4).
const viewer3d = (n) => html`<figure class="fig viewer3d" data-viewer3d>
        <div class="viewer3d__stage">
          ${still('line', { cls: 'viewer3d__poster' })}
          <button type="button" class="btn btn--primary viewer3d__load" data-viewer3d-load>Load the 3D robots <span class="btn__meta">(about 2 MB)</span></button>
        </div>
        <div class="viewer3d__controls" data-viewer3d-controls hidden>
          <label class="mono" for="explode">Explode</label>
          <input type="range" id="explode" min="0" max="100" value="0" data-viewer3d-explode>
          <button type="button" class="toggle" data-viewer3d-rot="-1">Rotate left</button>
          <button type="button" class="toggle" data-viewer3d-rot="1">Rotate right</button>
        </div>
        <figcaption class="fig__cap mono">Fig. ${pad2(n)} · Phynix2, Fiamv1 and FiammettaV2. Drag the slider to pull each robot apart joint by joint.</figcaption>
      </figure>`;
function projectFigures(p) {
  if (!p.figures) return html`<figure class="fig">${noCapture(p)}<figcaption class="fig__cap mono">Fig. 01 · No capture on file. Screenshots to come.</figcaption></figure>`;
  return p.figures.map((f, i) => {
    if (f.kind === 'video') return videoFig(f, i + 1);
    if (f.kind === 'viewer') return viewer3d(i + 1);
    return html`<figure class="fig">${pic(f.src, f.width, f.height, f.alt, { cls: 'fig__img' })}<figcaption class="fig__cap mono">Fig. ${pad2(i + 1)} · ${f.caption}</figcaption></figure>`;
  });
}

export function projectPage(p) {
  const i = projects.indexOf(p);
  const prev = projects[(i + projects.length - 1) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const cell = (k, v, cls = '') => html`<div class="tb__cell ${cls}"><dt class="mono">${k}</dt><dd>${v}</dd></div>`;
  return html`${head({ page: 'project', title: p.title, entry: '/src/pages/project.js', description: `${p.title}: ${p.lead}` })}
${header('project')}
<main id="main" tabindex="-1" class="sheet">
  <p class="sheet__back"><a href="/projects/"><span aria-hidden="true">←</span> All work orders</a></p>
  <dl class="tb">
    ${cell('Work order', p.wo, 'tb__cell--wo')}
    ${cell('Project', p.title, 'tb__cell--title')}
    ${cell('Role', p.role)}
    ${cell('Dates', p.years)}
    ${cell('Team', p.team)}
    ${cell('Domain', p.domain, 'tb__cell--wide')}
    ${cell('Status', p.status)}
  </dl>
  <h1 class="sheet__title">${p.title}</h1>
  <p class="lead sheet__lead">${p.lead}</p>
  <div class="sheet__grid">
    <aside class="specbox" aria-labelledby="spec-h">
      <h2 class="specbox__h mono" id="spec-h">Spec</h2>
      <dl class="kv">
        <dt>Stack</dt><dd>${p.stack}</dd>
        <dt>Results</dt><dd><ul>${p.results.map((r) => html`<li>${r}</li>`)}</ul></dd>
        <dt>Links</dt><dd>Live and repo links to come. ${ext(person.github, 'GitHub profile')}</dd>
      </dl>
      <p><a class="btn btn--primary" href="mailto:${person.email}?subject=${encodeURIComponent(p.title)}">Email me about this</a></p>
    </aside>
    <article class="sheet__body">
      <h2>In plain words</h2>
      <p>${p.plain}</p>
      <h2>The problem</h2>
      <p>${p.problem}</p>
      <h2>What I built</h2>
      <p>${p.built}</p>
      ${projectFigures(p)}
      <h2>Results</h2>
      <ul class="results">${p.results.map((r) => html`<li>${r}</li>`)}</ul>
      ${spec(html`<ul>${p.notes.map((n) => html`<li>${n}</li>`)}</ul>`, 'Engineering notes')}
    </article>
  </div>
  <nav class="sheet__pager" aria-label="Other work orders">
    <a href="/projects/${prev.slug}/" rel="prev"><span aria-hidden="true">←</span> ${prev.wo} ${prev.title}</a>
    <a href="/projects/">All work orders</a>
    <a href="/projects/${next.slug}/" rel="next">${next.wo} ${next.title} <span aria-hidden="true">→</span></a>
  </nav>
</main>
${footer()}`;
}

// ---------- 404 ----------

export function notFoundPage() {
  return html`${head({ page: '404', title: 'Off the line', entry: '/src/pages/project.js', description: 'This page is not on the line.' })}
${header('404')}
<main id="main" tabindex="-1" class="sheet sheet--404">
  <p class="titleblock" aria-hidden="true"><span>Error 404</span><span>Off the line</span></p>
  <h1 class="sheet__title">Off the line</h1>
  <p class="lead">This part isn’t on any route card. It may have moved.</p>
  ${still('fiamv1', { cls: 'stills--404' })}
  <p class="actions"><a class="btn btn--primary" href="/">Back to the line</a> <a class="btn" href="/projects/">All work orders</a></p>
</main>
${footer()}`;
}

export const pages = (opts = {}) => (configure(opts), [
  ['index.html', homePage()],
  ['lite/index.html', litePage()],
  ['projects/index.html', projectsPage()],
  ...projects.map((p) => [`projects/${p.slug}/index.html`, projectPage(p)]),
  ['404.html', notFoundPage()],
]);
