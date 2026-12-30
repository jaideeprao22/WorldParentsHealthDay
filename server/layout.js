import { readFileSync } from 'node:fs';
import { icon } from './icons.js';

export const title = 'World Parents’ Health Day';
export const line = 'Before the year ends, check on those who raised you.';
export const founder = 'Dr. Jaideep Rao M.';
export const info = 'This site is for information. A doctor’s advice comes first.';
export const escape = value => String(value ?? '').replace(/[&<>"']/g, x => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[x]);
const scripts = new Map();
function script(name, nonce) {
  if (!scripts.has(name)) scripts.set(name, readFileSync(new URL('../browser/' + name + '.js', import.meta.url), 'utf8'));
  return `<script nonce="${nonce}">${scripts.get(name)}</script>`;
}

export const brand = `<a class="brand" href="/" aria-label="${title} home">
  <img width="48" height="45" src="/assets/mark.svg" alt="">
  <span>World Parents’<br>Health Day</span></a>`;

export function sheetBrand() {
  return `<div class="sheet-brand"><img src="/assets/mark.svg" alt="" width="42" height="39"><strong>${title}</strong><span>31 December</span></div>`;
}

export const heroWords = '<span>World</span> <span>Parents’</span><br><span>Health</span> <span>Day</span>';

// Each wing is hinged along its inside edge. Mirror the same drawing on the right.
const wing = `<svg class="wing" viewBox="0 0 32 54" fill="none">
  <path d="M31 24C27 16 9-1 3 3s0 24 8 27C4 41 12 53 20 50c9-3 11-16 11-26Z" fill="#4c352b"/>
  <path d="M29 25C22 16 11 8 6 9c-2 7 3 16 8 18 5 1 11 0 15-2Z" fill="#f7944e"/>
  <path d="M29 28c-13 0-20 5-15 13 7 11 15-4 15-13Z" fill="#ffbb53"/>
  <path d="M29 25 10 15M29 25 11 23m18 5L15 38m14-10-8 14" stroke="#87472b" stroke-width="1.1"/>
  <path d="M5 6h.3M9 6h.3M4 12h.3M4.8 17h.3m8.5 27h.3M18 47h.3M23 45h.3" stroke="#fff6d4" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

export function portrait() {
  return `<div class="portrait">
    <picture>
      <source media="(max-width: 700px)" srcset="/assets/parents-small.webp">
      <img src="/assets/parents.webp" fetchpriority="high" alt="An older couple leaning close and laughing together in a sunlit garden" width="1536" height="1024">
    </picture>
    <svg class="portrait-outline" aria-hidden="true" width="100%" height="100%">
      <path pathLength="1" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
    </svg>
    <div class="garden" aria-hidden="true">
      <span class="light"></span><span class="light"></span><span class="light"></span>
      <span class="light"></span><span class="light"></span><span class="light"></span>
      <div class="flight"><div class="butterfly">
        ${wing}${wing}
        <svg class="body" viewBox="0 0 64 54" fill="#382919">
          <ellipse cx="32" cy="30" rx="2.3" ry="12"/><circle cx="32" cy="19" r="2.3"/>
          <path d="M32 19q-1-9-6-11m6 11q1-9 6-11" fill="none" stroke="#382919" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
      </div></div>
    </div>
  </div>`;
}

export function motionControls(compact = false) {
  return `<div class="motion-controls" hidden role="group" aria-label="Animation controls">
    <button type="button" data-replay title="Replay intro" aria-label="Replay intro">${icon('replay')}${compact ? '' : '<span>Replay intro</span>'}</button>
    <button type="button" data-motion title="Pause motion" aria-label="Pause motion">${icon('pause')}${icon('play')}</button>
  </div>`;
}

export function printButton(text = 'Print the list', classes = 'button outline') {
  return `<button type="button" class="${classes}" data-print>${icon('print')}${text}</button>`;
}

export function nav(ctx) {
  const links = [['/', 'Home'], ['/check', 'The check']];
  if (ctx.count) links.push(['/count', 'World count']);
  if (ctx.groups) links.push(['/join', 'For groups']);
  links.push(['/#about', 'About']);
  return `<header class="nav-shell" id="top">
    <div class="wrap navbar">
      ${brand}
      <nav id="nav" aria-label="Main navigation">
        ${links.map(([path, text]) => `<a href="${path}"${path === ctx.path ? ' aria-current="page"' : ''}>${text}</a>`).join('')}
      </nav>
      <button class="button glass share-trigger" aria-label="Share the day" data-share type="button">${icon('share')}<span>Share<span class="long-label"> the day</span></span></button>
      <button class="menu-control" aria-expanded="false" aria-controls="nav" aria-label="Open menu" type="button">${icon('menu')}${icon('close')}</button>
    </div>
  </header>`;
}

export function footer(ctx) {
  return `<footer class="footer">
    <div class="wrap">
      <div class="foot-top">${brand}
        <nav aria-label="Footer">
          <a href="/check">The check</a>
          ${ctx.count ? '<a href="/count">World count</a>' : ''}
          ${ctx.groups ? '<a href="/join">For groups</a>' : ''}
          <a href="/privacy">Privacy</a>
          <a href="https://jaideeprao.com/contact.html">Contact ${icon('away')}</a>
        </nav>
      </div>
      <div class="foot-bottom"><p>${info}</p><p>© 2026 ${founder} · <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a> for page text</p></div>
    </div>
  </footer>`;
}

export function dialog(id, heading, body, className = '') {
  return `<dialog class="${className}" id="${id}" aria-labelledby="${id}-title">
    <div class="dialog-top">
      <h2 id="${id}-title">${heading}</h2>
      <button type="button" class="round" data-close aria-label="Close">${icon('close')}</button>
    </div>
    ${body}
  </dialog>`;
}

export function sharing(ctx) {
  const url = ctx.site + '/';
  const msg = encodeURIComponent(title + ' · 31 December\n' + line);
  const href = encodeURIComponent(url);
  return dialog('share-day', 'Share the day', `
    <div class="share-card">
      <img src="/assets/share.jpg" alt="${title}, 31 December. ${line}" width="1200" height="630" loading="lazy">
      <span>${escape(new URL(url).hostname)}</span>
    </div>
    <p>Share the invitation without any personal or health details.</p>
    <div class="networks">
      <a href="https://wa.me/?text=${msg}%0A${href}" target="_blank" rel="noopener noreferrer">WhatsApp ${icon('away')}</a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${href}" target="_blank" rel="noopener noreferrer">LinkedIn ${icon('away')}</a>
      <a href="https://twitter.com/intent/tweet?text=${msg}&amp;url=${href}" target="_blank" rel="noopener noreferrer">X ${icon('away')}</a>
    </div>
    <div class="actions">
      <button class="button primary" type="button" data-copy-link="${escape(url)}">${icon('copy')}Copy link</button>
      <button class="button outline" type="button" data-download-card>${icon('download')}Save card</button>
    </div>
    <p role="status" class="status" id="share-status"></p>
  `, 'social');
}

export function page(ctx, { name, content, kind = '', js = [], description = line, bare = false, hideNav = false, sheet = '', privatePage = false }) {
  const noindex = ctx.early || privatePage || ctx.admin;
  const pageTitle = name ? name + ' | ' + title : title;
  const canonical = ctx.site + ctx.path;
  const social = !bare && !hideNav && ctx.path !== '/check';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f8f7ed">
  <title>${escape(pageTitle)}</title>
  <link rel="icon" href="/assets/mark.svg" type="image/svg+xml">
  <link rel="preload" href="/assets/figtree.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/site.css?v=5">
  ${sheet ? `<link rel="stylesheet" href="/assets/${sheet}.css?v=2">` : ''}
  ${noindex ? '<meta name="robots" content="noindex, nofollow, noarchive">' : `
  <link rel="canonical" href="${escape(canonical)}">
  <meta name="description" content="${escape(description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:title" content="${escape(pageTitle)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:image" content="${ctx.site}/assets/share.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${title}. ${line}">
  <meta name="twitter:card" content="summary_large_image">`}
</head>
<body class="${kind}">
  ${bare ? '' : '<a href="#main" class="skip">Skip to content</a>'}
  ${ctx.admin && ctx.early && !bare ? '<aside class="preview-banner">Private preview · Opens on 31 December 2026 <a href="/admin">Back to admin</a></aside>' : ''}
  ${!bare && !hideNav ? nav(ctx) : ''}
  ${content}
  ${!bare && !hideNav ? footer(ctx) : ''}
  ${social ? sharing(ctx) : ''}
  ${[...(!bare ? ['site'] : []), ...js].map(file => script(file, ctx.nonce)).join('')}
</body>
</html>`;
}

export function launchPage(ctx, wait) {
  return page(ctx, { bare: true, kind: 'launch', privatePage: true, sheet: 'motion', js: ['motion', 'launch'], content: `
    <main class="hero" data-wait="${wait}">
      ${portrait()}
      <div class="wrap launch-text">
        <div class="launch-top">
          <img class="launch-mark" width="72" height="67" src="/assets/mark.svg" alt="">
          ${motionControls(true)}
        </div>
        <h1 aria-label="${title}">${heroWords}</h1>
        <p class="founder">Founded by ${founder}</p>
        <p class="open-date">${icon('calendar')}Opens on 31 December 2026</p>
      </div>
    </main>` });
}

export function loginPage(ctx, configured, error = '') {
  return page(ctx, { name: 'Admin', kind: 'login', privatePage: true, bare: true, content: `
    <main class="login-panel">
      ${brand}
      <h1>Admin sign in</h1>
      ${error ? `<p role="alert" class="error">${escape(error)}</p>` : ''}
      ${configured ? `<form method="post" action="/admin/login">
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" maxlength="512" required>
        <button type="submit" class="button primary">Sign in ${icon('arrow')}</button>
      </form>` : '<p>Sign-in is unavailable. The site owner can enable it in Vercel with <code>ADMIN_PASSWORD</code>.</p>'}
    </main>` });
}

export function adminPage(ctx, body = '') {
  return page(ctx, { name: 'Admin', kind: 'admin', privatePage: true, hideNav: true, sheet: 'groups', content: `
    <main class="wrap inner" id="main">
      <div class="spread">${brand}
        <form action="/admin/logout" method="post"><button type="submit" class="button outline">Sign out</button></form>
      </div>
      <h1>Site admin</h1>
      <div class="actions">
        <a class="button primary" href="/">${ctx.early ? 'Private preview' : 'View site'} ${icon('arrow')}</a>
        <a href="/check" class="button outline">The ten-minute check</a>
      </div>
      ${body}
    </main>` });
}
