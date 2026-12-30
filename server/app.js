import { LAUNCH, season } from './time.js';
import { database, postbase } from './database.js';
import { adminChange, dashboard, exportData, noDatabase } from './admin.js';
import { countPage, homeCount, later, recordVisit, totalPanel } from './count.js';
import { reserve } from './forms.js';
import { changeGroup, groupExport, joinPage, review, submitGroup } from './groups.js';
import { groupInvite, sheetKinds, sheetPage } from './sheets.js';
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

export function createApp({ env = process.env, clock = Date.now, query = postbase(env) } = {}) {
  const site = origin(env.SITE_URL);
  const password = env.ADMIN_PASSWORD || '';
  const allow = makeLimiter();
  const db = database(query);
  let readiness;
  let checkedAt = 0;
  function ready(now) {
    if (!db || !password) return false;
    if (!readiness || now - checkedAt > 30000) {
      checkedAt = now;
      readiness = Promise.all([
        db.live(),
        db.select('wphd_counts', ['id'], { limit: 1 }),
        db.select('wphd_totals', ['campaign','country','visits','completed'], { limit: 1 }),
        db.select('wphd_groups', ['id'], { limit: 1 }),
        db.select('wphd_limits', ['slot'], { limit: 1 }),
      ]).then(() => true, () => false);
    }
    return readiness;
  }
  const secret = env.POSTBASE_SERVICE_KEY?.trim() || password || randomId();

  return async function app(req, res) {
    const now = clock();
    const nonce = randomId();
    const path = pathOf(req);
    const early = now < LAUNCH;
    const admin = authenticated(req, password, now);
    const ctx = {
      path, params: new URL(req.url, site).searchParams, now, nonce, site, early, admin,
      season: season(early && admin ? LAUNCH : now), count: true, groups: true,
    };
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
      // HEAD only. A deployment can check storage availability without returning
      // a body, a credential, a setting value or any row to the caller.
      if (path === '/ready' && req.method === 'HEAD') {
        res.setHeader('X-Robots-Tag', 'noindex');
        res.writeHead(await ready(now) ? 204 : 503).end();
        return;
      }
      if (path === '/robots.txt') {
        return send(early ? 'User-agent: *\nDisallow: /\n' :
          'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ' + site + '/sitemap.xml\n', 200, 'text/plain');
      }
      if (path === '/sitemap.xml') {
        if (early) return fail('', 404);
        const paths = ['/', '/check', '/count', '/join', ...sheetKinds.map(kind => '/join/' + kind), '/privacy'];
        return send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => '<url><loc>' + escape(site + p) + '</loc></url>').join('')}</urlset>`, 200, 'application/xml');
      }
      if (!reading) {
        if (req.method !== 'POST') return fail('Method not allowed.', 405);
        if (!sameOrigin(req, site)) return fail('Please use the form on this site.', 403);
        if (path === '/admin/login') {
          if (!password) return send(loginPage(ctx, false), 503);
          const key = throttleKey(req, password, 'login');
          const allowed = allow(key, now, 6, 15 * 60000) && (!db ||
            await reserve(db, secret, 'login', key, now, 6, 900).catch(() => true));
          if (!allowed) {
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
        if (management) {
          if (!admin) return fail('Sign in first.', 401);
          if (!db) return send(adminPage(ctx, noDatabase()), 503);
          const fields = await readFields(req);
          if (path === '/admin/group' || path === '/admin/delete-group')
            return redirect(await changeGroup(ctx, db, path, fields));
          return redirect(await adminChange(path, fields, db));
        }
        if (early) return fail('Counting and group submissions open on 31 December 2026.', 403);
        if (path === '/join') {
          if (!db) return send(await joinPage(req, res, ctx, db, secret), 503);
          let fields;
          try {
            if (!allow(throttleKey(req, secret, 'join'), now, 30, 15 * 60000))
              throw new HttpError(429, 'Too many attempts. Please wait 15 minutes.');
            fields = await readFields(req);
            await submitGroup(req, ctx, db, secret, fields);
            return send(await joinPage(req, res, ctx, db, secret, { saved: true }));
          } catch (err) {
            const known = err instanceof HttpError;
            const error = known ? err.message : later;
            return send(await joinPage(req, res, ctx, db, secret, { error, fields }), known ? err.status : 503);
          }
        }
        if (path === '/count') {
          if (!db) return send(await countPage(req, res, ctx, db, secret), 503);
          try {
            const key = throttleKey(req, secret, 'count');
            if (!allow(key, now, 60, 15 * 60000))
              throw new HttpError(429, 'Too many attempts. Please wait 15 minutes.');
            const saved = await recordVisit(req, ctx, db, secret, await readFields(req));
            return send(await countPage(req, res, ctx, db, secret, { saved }));
          } catch (err) {
            const known = err instanceof HttpError;
            const error = known ? err.message : later;
            return send(await countPage(req, res, ctx, db, secret, { error }), known ? err.status : 503);
          }
        }
        return fail('Page unavailable.', 404);
      }

      if (management) {
        if (!admin) return send(loginPage(ctx, Boolean(password)));
        if (path === '/admin/export.csv') {
          if (!db) return fail(later, 503);
          if (req.method === 'HEAD') return send('', 200, 'text/csv');
          return await exportData(res, db, groupExport(db));
        }
        if (path !== '/admin') return fail('Page unavailable.', 404);
        const [rows, groupPanel] = db ? await Promise.all([
          db.totals().catch(() => null),
          review(ctx, db).catch(() => '<p class="error">Group posts are unavailable. Check the group table in Postbase.</p>'),
        ]) : [null, ''];
        const body = await dashboard(ctx, db, { totals: totalPanel(ctx, rows), groupPanel }).catch(() => noDatabase());
        return send(adminPage(ctx, body));
      }
      if (early && !admin) return send(launchPage(ctx, LAUNCH - now));

      const sheet = sheetKinds.find(kind => path === '/join/' + kind);
      if (sheet) return send(sheetPage(ctx, sheet));
      switch (path) {
        case '/': {
          const [totals, live] = db ? await Promise.all([
            db.totals().catch(() => null), db.live().catch(() => false),
          ]) : [null, false];
          return send(home(ctx, { totals: homeCount(ctx, totals), groups: groupInvite(), live }));
        }
        case '/join': return send(await joinPage(req, res, ctx, db, secret));
        case '/count': return send(await countPage(req, res, ctx, db, secret));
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
      if (res.headersSent) return res.destroy();
      if (error instanceof HttpError) return fail(error.message, error.status);
      // Keep the request, credentials and raw service errors out of platform logs.
      return fail('Please try again later', 503);
    }
  };
}
