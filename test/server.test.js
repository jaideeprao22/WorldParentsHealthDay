import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH, season } from '../server/time.js';
import { testSite } from './support.js';

test('India midnight gates every page, robots and the sitemap without a rebuild', async t => {
  assert.equal(new Date(LAUNCH).toISOString(), '2026-12-30T18:30:00.000Z');
  const site = await testSite(t, { start: LAUNCH - 1 });
  for (const path of ['/', '/check', '/count', '/join', '/privacy', '/api/index?route=check', '/?preview=1']) {
    const res = await site.get(path);
    assert.match(res.headers.get('x-robots-tag'), /noindex/);
    assert.match(res.headers.get('cache-control'), /no-store/);
    const html = await res.text();
    assert.match(html, /Opens on 31 December 2026/);
    assert.doesNotMatch(html, /Blood pressure|The ten-minute check|Share the day|zenodo/i);
  }
  assert.match(await (await site.get('/robots.txt')).text(), /Disallow: \/\n/);
  assert.equal((await site.get('/sitemap.xml')).status, 404);
  site.setTime(LAUNCH);
  const home = await site.get('/');
  assert.equal(home.headers.get('x-robots-tag'), null);
  const body = await home.text();
  assert.match(body, /Celebrated every year on 31 Dec</);
  assert.match(body, /Start the check/);
  assert.match(body, /Founding declaration: published on 31 December 2026/);
  assert.doesNotMatch(body, /https:\/\/doi\.org/);
  assert.match(await (await site.get('/sitemap.xml')).text(), /\/check<\/loc>/);
  assert.match(await (await site.get('/robots.txt')).text(), /Disallow: \/admin/);
});

test('private preview requires a signed expiring Secure HttpOnly session', async t => {
  const site = await testSite(t, { start: LAUNCH - 12 * 3600000 });
  assert.match(await (await site.get('/admin')).text(), /Admin sign in/);
  const blocked = await site.post('/admin/login', { password: site.password }, '', 'https://other.invalid');
  assert.equal(blocked.status, 403);
  const res = await site.post('/admin/login', { password: site.password });
  assert.equal(res.status, 303);
  const header = res.headers.get('set-cookie');
  assert.match(header, /HttpOnly; Secure; SameSite=Strict/);
  const cookie = header.split(';')[0];
  const html = await (await site.get('/check', cookie)).text();
  assert.match(html, /Private preview/);
  assert.match(html, /Go to hospital at once/);
  assert.ok(!html.includes(site.password));
  assert.match(await (await site.get('/', cookie + 'x')).text(), /Opens on/);
  assert.match((await site.post('/admin/logout', {}, cookie)).headers.get('set-cookie'), /Max-Age=0/);
  site.setTime(LAUNCH - 5 * 3600000);
  assert.match(await (await site.get('/check', cookie)).text(), /Opens on/);
});

test('repeated incorrect passwords are limited, even when Postbase is unavailable', async t => {
  const site = await testSite(t);
  for (let i = 0; i < 6; i++) assert.equal((await site.post('/admin/login', { password: 'wrong' })).status, 401);
  assert.equal((await site.post('/admin/login', { password: 'wrong' })).status, 429);
  site.setTime(LAUNCH + 16 * 60000);
  assert.equal((await site.post('/admin/login', { password: site.password })).status, 303);
});

test('check has no network or form permission and the public origin is configurable', async t => {
  const site = await testSite(t, { env: { SITE_URL: 'https://worldparentshealthday.org/' } });
  const res = await site.get('/api/index?route=check');
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /connect-src 'none'/);
  assert.match(csp, /form-action 'none'/);
  const html = await res.text();
  assert.match(html, /https:\/\/worldparentshealthday.org\/check/);
  assert.doesNotMatch(html, /<form|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|\.vercel\.app/);
  assert.equal((html.match(/class="question"/g) || []).length, 8);
  assert.match(html, /January 2027/);
});

test('the campaign year continues through 31 January, India time', () => {
  const at = str => season(Date.parse(str + '+05:30'));
  assert.equal(at('2026-12-30T23:59:59').active, false);
  assert.equal(at('2026-12-31T00:00:00').active, true);
  assert.equal(at('2026-12-31T23:59:59').followUp, false);
  assert.equal(at('2027-01-01T00:00:00').followUp, true);
  assert.equal(at('2027-01-31T23:59:59').year, 2026);
  assert.equal(at('2027-02-01T00:00:00').active, false);
  assert.equal(at('2027-02-01T00:00:00').year, 2026);
  assert.equal(at('2027-02-01T00:00:00').nextYear, 2027);
  assert.equal(at('2027-12-31T00:00:00').year, 2027);
  assert.equal(at('2028-01-31T23:59:59').januaryYear, 2028);
});
