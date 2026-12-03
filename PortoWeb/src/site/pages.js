import { html } from './html.js';
import { head, header, footer, routeCard, configure } from './layout.js';
import { person, stations, about, skills, skillsIntro, projects, testLog } from './content.js';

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

const strip = (left, i) => html`<p class="titleblock" aria-hidden="true"><span>${left}</span><span>Sheet ${i + 1}/6</span></p>`;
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

const skillsBody = () => html`
  <p class="lead">${skillsIntro}</p>
  <ol class="parts">
    ${skills.map((k) => html`<li class="part${k.n === 7 ? ' part--accent' : ''}" data-part="${k.part}">
      <span class="part__n mono" aria-hidden="true">${String(k.n).padStart(2, '0')}</span>
      <span class="part__text"><span class="part__asm mono">${k.assembly}</span><span class="part__skill">${k.plain}</span></span>
      <span class="part__state mono" aria-hidden="true"></span>
      ${spec(html`<p>${k.spec}</p>`)}
    </li>`)}
  </ol>`;

// Preview card content (BRIEF §10 A2), one per project. Rendered into a <template> so its images
// only load when a preview opens. `eager` is for the server-rendered /projects/ viewer.
const woCard = (p, { eager = false } = {}) => html`<div class="wo-card" data-slug="${p.slug}">
    <span class="wo-card__media"><img class="wo-card__img" src="${p.image.src}" width="${p.image.width}" height="${p.image.height}" alt="" ${eager ? '' : html`loading="lazy"`} decoding="async"></span>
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

const testBody = () => html`
  <p class="lead">Every role I’ve held, newest first. Each one passed.</p>
  <ol class="log">
    ${testLog.map((t, i) => html`<li class="log__row">
      <p class="log__stamp mono"><span class="stamp">Test ${String(i + 1).padStart(2, '0')} · Pass</span></p>
      <h3 class="log__role">${t.role}</h3>
      <p class="log__when mono">${t.when}</p>
      <p class="log__plain">${t.plain}</p>
      ${spec(html`<ul>${t.spec.map((x) => html`<li>${x}</li>`)}</ul>`)}
    </li>`)}
  </ol>`;

const dispatchBody = () => html`
  <p class="lead">Finished robots ship from here. So do messages.</p>
  <div class="actions actions--big">
    <a class="btn btn--primary btn--big" href="${person.cv}" download>Download CV <span class="btn__meta">(PDF, ${person.cvSize})</span></a>
    <a class="btn btn--big" href="mailto:${person.email}">Email Yuan</a>
  </div>
  <p class="dispatch__address"><span class="mono small">Email</span> <span class="copyable">${person.email}</span></p>
  <p class="inline-links">${ext(person.linkedin, 'LinkedIn')} ${ext(person.github, 'GitHub')}</p>`;

const bodies = [null, aboutBody, skillsBody, workBody, testBody, dispatchBody];
const stillFor = [null, 'fiamv1', 'phynix2', 'fiammettav2', 'line', 'line'];

// ---------- Home ----------

export function homePage() {
  return html`${head({ page: 'home', entry: '/src/pages/home.js', description: `${person.name}: I build legged robots and the software around them. IT student at ITS Surabaya, Abinara-1 robotics team.` })}
${header('home')}
<div class="line-canvas" aria-hidden="true"></div>
<div class="callouts" aria-hidden="true" hidden><span class="callout"></span><span class="callout"></span></div>
${routeCard('rail')}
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
  <section class="station" id="${s.id}" aria-labelledby="${s.id}-h" data-station="${k + 1}">
    <div class="station__window"></div>
    <div class="panel">${stationHead(s, k + 1)}${bodies[k + 1]()}</div>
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
      ${s.id === 'op-50' ? '' : still(stillFor[k + 1], { cls: 'lite-station__still' })}
      <div class="lite-station__text">${stationHead(s, k + 1)}${bodies[k + 1]()}</div>
    </section>`)}
  </main>
</div>
${footer()}`;
}

// ---------- Projects index ----------

const thumb = (p, cls) => html`<img class="${cls}" src="${p.image.src}" width="${p.image.width}" height="${p.image.height}" alt="" loading="lazy" decoding="async">`;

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
      <figure class="fig">
        <img class="fig__img" src="${p.image.src}" width="${p.image.width}" height="${p.image.height}" alt="Placeholder: ${p.caption}" loading="lazy" decoding="async">
        <figcaption class="fig__cap mono">Fig. 01 · ${p.caption}</figcaption>
      </figure>
      ${p.slug === 'abinara-1' ? html`
      <figure class="fig viewer3d" data-viewer3d>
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
        <figcaption class="fig__cap mono">Fig. 02 · Phynix2, Fiamv1 and FiammettaV2. Drag the slider to pull each robot apart joint by joint.</figcaption>
      </figure>` : ''}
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
