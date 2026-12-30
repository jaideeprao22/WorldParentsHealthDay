import { LAUNCH, season } from './time.js';
import { home, privacy } from './home.js';
import { check } from './check.js';
import { adminPage, escape, launchPage, loginPage, page } from './layout.js';
import {
  ADMIN_COOKIE, adminCookie, authenticated, equal, headers, HttpError, makeLimiter,
  randomId, readFields, sameOrigin, setCookie, throttleKey,
} from './security.js';

function origin(value) {
  const url = new URL(value || 'https://worldparentshealthday.vercel.app');
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('SITE_URL needs a secure web address.');
  return url.origin;
}

function pathOf(req) {
  const url = new URL(req.url, 'https://site.invalid');
  // Vercel may retain the original URL or provide the catch-all rewrite parameter.
  const path = url.pathname === '/api/index' ? '/' + (url.searchParams.get('route') || '') : url.pathname;
  return path.replace(/\/+$/, '') || '/';
}

export function createApp({ env = process.env, clock = Date.now } = {}) {
  const site = origin(env.SITE_URL);
  const password = env.ADMIN_PASSWORD || '';
  const allow = makeLimiter();

  return async function app(req, res) {
    const now = clock();
    const nonce = randomId();
    const path = pathOf(req);
    const early = now < LAUNCH;
    const admin = authenticated(req, password, now);
    const ctx = { path, now, nonce, site, early, admin, season: season(now) };
    const management = path === '/admin' || path.startsWith('/admin/');
    const reading = req.method === 'GET' || req.method === 'HEAD';
    headers(res, nonce, path === '/check');
    if (early || management || admin) res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');

    const send = (body, status = 200, type = 'text/html') => {
      res.statusCode = status;
      res.setHeader('Content-Type', type + '; charset=utf-8');
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const redirect = target => {
      res.setHeader('Location', target);
      res.statusCode = 303;
      res.end();
    };
    const fail = (message, code) => send(message, code, 'text/plain');

    try {
      if (path === '/robots.txt') {
        return send(early ? 'User-agent: *\nDisallow: /\n' :
          'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ' + site + '/sitemap.xml\n', 200, 'text/plain');
      }
      if (path === '/sitemap.xml') {
        if (early) return fail('', 404);
        const paths = ['/', '/check', '/privacy'];
        return send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => '<url><loc>' + escape(site + p) + '</loc></url>').join('')}</urlset>`, 200, 'application/xml');
      }
      if (!reading) {
        if (req.method !== 'POST') return fail('Method not allowed.', 405);
        if (!sameOrigin(req, site)) return fail('Please use the form on this site.', 403);
        if (path === '/admin/login') {
          if (!password) return send(loginPage(ctx, false), 503);
          const key = throttleKey(req, password, 'login');
          if (!allow(key, now, 6, 15 * 60000)) {
            res.setHeader('Retry-After', '900');
            return send(loginPage(ctx, true, 'Too many attempts. Please wait 15 minutes.'), 429);
          }
          const fields = await readFields(req);
          if (!equal(password, fields.password)) return send(loginPage(ctx, true, 'The password was incorrect.'), 401);
          setCookie(res, ADMIN_COOKIE, adminCookie(password, now), 6 * 3600);
          return redirect('/admin');
        }
        if (path === '/admin/logout') {
          setCookie(res, ADMIN_COOKIE, '', 0);
          return redirect('/admin');
        }
        return fail('Page unavailable.', 404);
      }

      if (management) {
        if (!admin) return send(loginPage(ctx, Boolean(password)));
        return send(adminPage(ctx));
      }
      if (early && !admin) return send(launchPage(ctx, LAUNCH - now));

      switch (path) {
        case '/': return send(home(ctx));
        case '/check': return send(check(ctx));
        case '/privacy': return send(privacy(ctx));
        case '/index.html':
        case '/research.html':
        case '/contact.html':
          return redirect('https://jaideeprao.com/' + (path === '/index.html' ? '' : path.slice(1)));
        default:
          return send(page(ctx, { name: 'Page not found', privatePage: true, content: '<main class="wrap inner" id="main"><h1>Page not found</h1><a href="/">Return home</a></main>' }), 404);
      }
    } catch (error) {
      if (error instanceof HttpError) return fail(error.message, error.status);
      // Keep the request, credentials and raw service errors out of platform logs.
      return fail('Please try again later', 503);
    }
  };
}
