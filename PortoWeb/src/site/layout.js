import { createHash } from 'node:crypto';
import { html } from './html.js';
import { person, stations } from './content.js';
import { splashDecision } from '../splash-state.js';

const SITE = 'Yuan Banny Albyan';

// Inline, render-blocking on purpose: sets the saved theme before first paint (no flash).
// Also marks Pause line, so CSS-only effects (page transition, stamps) stop with it from first paint.
const THEME_BOOT = "var d=document.documentElement;try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')d.dataset.theme=t;if(localStorage.getItem('pause')==='on')d.setAttribute('data-paused','');if(sessionStorage.getItem('rift')==='1'){sessionStorage.removeItem('rift');if(!('CSSViewTransitionRule' in window)&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!d.hasAttribute('data-paused'))d.setAttribute('data-rift','in')}}catch(e){}d.classList.add('js');";
// Home only: honour a saved "Lite" preference before anything loads (keeps #op-50 etc.).
const LITE_REDIRECT = "try{if(localStorage.getItem('line')==='lite')location.replace('/lite/'+location.hash)}catch(e){}";

// Home only (DESIGN-v2 §3.2): decide on the full-screen splash before first paint, using the tested
// splashDecision() itself. Any key/click/wheel/touch ends it even if the main module never loads.
// "Skip, sound off" persists sound off here too. The hero is never hidden (it stays the LCP element).
const SPLASH_BOOT = `(function(decide){try{var d=document.documentElement,ls=localStorage,ss=sessionStorage,`
  + `n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];`
  + `var force=/[?&]splash=1(&|$)/.test(location.search);`
  + `if(!decide({force:force,seen:ss.getItem('splash')==='1',hash:location.hash,path:location.pathname,`
  + `reload:!!n&&n.type==='reload',backForward:!!n&&n.type==='back_forward',`
  + `reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,saveData:!!(navigator.connection&&navigator.connection.saveData),`
  + `lite:ls.getItem('line')==='lite',paused:ls.getItem('pause')==='on',webgl2:'WebGL2RenderingContext' in window}))return;`
  + `d.setAttribute('data-splash','');if(force)d.setAttribute('data-splash-replay','');ss.setItem('splash','1');var T=['keydown','click','wheel','touchend'];`
  // end() is a no-op once the splash is over (it may have ended on its own via home.js): otherwise a
  // later click would set data-splash-ended and flash the plate's fade-out again.
  + `var end=function(e){T.forEach(function(t){removeEventListener(t,end,true)});if(!d.hasAttribute('data-splash'))return;`
  + `var q=e&&e.target&&e.target.closest&&e.target.closest('[data-splash-skip="quiet"]');if(q)ls.setItem('sound','off');`
  + `d.removeAttribute('data-splash');d.setAttribute('data-splash-ended','')};`
  + `T.forEach(function(t){addEventListener(t,end,{capture:true,passive:true})})}catch(x){}})(${splashDecision.toString()});`;

const sha256 = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
/** Inline <script> body for a page. Its hash goes into the CSP, so keep it a pure constant. */
export const inlineScript = (page) => THEME_BOOT + (page === 'home' ? LITE_REDIRECT + SPLASH_BOOT : '');

// SEC-002. GitHub Pages can't send headers, so the policy is a <meta> (production builds only:
// the Vite dev server needs its own inline client and a websocket).
//  - wasm-unsafe-eval: Draco decoder (WebAssembly). worker blob: DRACOLoader's worker.
//  - img/connect blob: textures embedded in the GLBs are decoded through blob URLs.
export const CSP = [
  "default-src 'self'",
  `script-src 'self' 'wasm-unsafe-eval' ${[...new Set(['home', 'other'].map((p) => sha256(inlineScript(p))))].join(' ')}`,
  "worker-src 'self' blob:",
  "connect-src 'self' blob:",
  "img-src 'self' blob:",
  "font-src 'self'",
  "style-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

let production = false;
/** Called by the generator: production pages get the CSP meta. */
export function configure({ prod = false } = {}) { production = prod; }

export function head({ title, description, entry, page }) {
  const full = title ? `${title} · ${SITE}` : `${SITE}, robotics and software`;
  return html`<!doctype html>
<!-- Generated from src/site/*.js by vite.config.js. Do not edit: changes are overwritten. -->
<html lang="en" data-page="${page}">
<head>
<meta charset="utf-8">
${production ? html`<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">` : ''}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${full}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#F2F3F4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0F1113" media="(prefers-color-scheme: dark)">
<link rel="preload" href="/fonts/archivo-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<script>${html([inlineScript(page)])}</script>
<link rel="stylesheet" href="/src/styles/main.css">
<script type="module" src="${entry}"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>`;
}

// On Lite, Line/Contact stay on the page (in-page anchors) instead of bouncing through Home.
const navLinks = (current, page) => {
  const base = page === 'lite' ? '' : '/';
  return html`<ul class="nav__list">
  <li><a class="nav__link" href="${base}#op-00"${current === 'home' ? html` aria-current="page"` : ''}>Line</a></li>
  <li><a class="nav__link" href="/projects/"${current === 'projects' ? html` aria-current="page"` : ''}>Projects</a></li>
  <li><a class="nav__link" href="${base}#op-50">Contact</a></li>
</ul>`;
};

// Toggles are rendered once in the header and once in the menu; JS keeps every
// [data-toggle] in sync. `keep` marks the one that stays visible on phones.
const tools = (page, where) => html`
  <a class="btn btn--primary btn--sm tool tool--cv" href="${person.cv}" download>Download CV</a>
  <button type="button" class="toggle tool tool--sound${where === 'header' ? ' tool--keep' : ''}" data-toggle="sound" aria-pressed="false">Sound<span class="toggle__state" aria-hidden="true"> off</span></button>
  <button type="button" class="toggle tool tool--theme" data-toggle="theme" aria-pressed="false">Dark</button>
  ${page === 'home' ? html`<button type="button" class="toggle tool tool--pause" data-toggle="pause" aria-pressed="false">Pause line</button>` : ''}
  ${page === 'lite'
    ? html`<a class="toggle tool tool--lite" href="/" data-line="3d">3D version</a>`
    : html`<a class="toggle tool tool--lite" href="/lite/" data-line="lite">Lite</a>`}`;

export function header(page) {
  const current = page === 'home' || page === 'lite' ? 'home' : page.startsWith('project') ? 'projects' : '';
  return html`
<header class="site-header">
  <div class="site-header__inner">
    <a class="wordmark" href="/">YBA <span aria-hidden="true">/</span> LINE 01<span class="vh">, home</span></a>
    <nav class="nav" aria-label="Main">${navLinks(current, page)}</nav>
    <div class="tools">${tools(page, 'header')}</div>
    <button type="button" class="toggle menu-btn" aria-haspopup="dialog" aria-controls="menu" aria-expanded="false">Menu</button>
  </div>
</header>
<dialog class="menu" id="menu" aria-label="Menu">
  <div class="menu__head">
    <span class="mono">YBA / LINE 01</span>
    <button type="button" class="toggle menu__close" data-close>Close <span aria-hidden="true">×</span></button>
  </div>
  <nav class="menu__nav" aria-label="Main (menu)">${navLinks(current, page)}</nav>
  <div class="menu__tools">${tools(page, 'menu')}</div>
</dialog>`;
}

export function routeCard(kind) {
  return html`
<nav class="route route--${kind}" aria-label="Line stations">
  <button type="button" class="route__toggle" aria-expanded="false" aria-controls="route-list">
    <span class="route__now">OP 00 / 50 · LINE START</span>
    <span class="route__ticks" aria-hidden="true">${stations.map(() => html`<i></i>`)}</span>
  </button>
  <p class="route__title" aria-hidden="true">Route card</p>
  <ol class="route__list" id="route-list">
    ${stations.map((s) => html`<li><a class="route__link" href="#${s.id}" data-op="${s.id}"><span class="route__code">${s.code}</span> <span class="route__name">${s.short}</span><span class="vh route__done"></span></a></li>`)}
  </ol>
  <p class="route__complete" hidden>Route complete</p>
</nav>`;
}

export function footer() {
  return html`
<footer class="site-footer">
  <div class="site-footer__inner">
    <p class="site-footer__mark mono">End of line · YBA / LINE 01</p>
    <ul class="site-footer__links">
      <li><a href="mailto:${person.email}">${person.email}</a></li>
      <li><a href="${person.linkedin}" rel="noopener" target="_blank">LinkedIn<span class="vh"> (opens in a new tab)</span></a></li>
      <li><a href="${person.github}" rel="noopener" target="_blank">GitHub<span class="vh"> (opens in a new tab)</span></a></li>
      <li><a href="${person.cv}" download>CV (PDF, ${person.cvSize})</a></li>
      <li><a href="/lite/" data-line="lite">Lite version</a></li>
    </ul>
    <p class="site-footer__credits">Robots: Abinara-1, ITS Robotics Center, shown with team permission. Type: Archivo and Martian Mono, SIL Open Font License. Sounds are synthesised in your browser.</p>
  </div>
</footer>
</body>
</html>
`;
}
