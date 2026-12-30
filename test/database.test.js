import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { temporaryDatabase } from '../scripts/temporary-db.js';
import { csvCell } from '../server/admin.js';
import { postbase } from '../server/database.js';
import { testSite } from './support.js';
import { LAUNCH } from '../server/time.js';

const stamp = html => html.match(/name="stamp" value="([^"]+)"/)?.[1];

test('Postbase transport keeps credentials on the server and uses only the configured service', async () => {
  const env = { POSTBASE_PROJECT_ID: randomUUID(), POSTBASE_SERVICE_KEY: randomUUID() };
  const payload = { operation: 'select', table: 'wphd_totals' };
  const query = postbase(env, async (url, options) => {
    assert.equal(url, 'https://db.clinoble.com/api/db/query');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['X-Project-ID'], env.POSTBASE_PROJECT_ID);
    assert.equal(options.headers.Authorization, 'Bearer ' + env.POSTBASE_SERVICE_KEY);
    assert.deepEqual(JSON.parse(options.body), payload);
    return Response.json({ data: [] });
  });
  assert.deepEqual(await query(payload), []);
  assert.equal(postbase({}), null);
  await assert.rejects(postbase(env, async () => Response.json({ error: 'private detail' }))(payload), /^Error: Database unavailable/);
});

test('no storage at launch or a service outage keeps check and printing usable', async t => {
  const query = async () => { throw new Error('do not reveal this error'); };
  for (const options of [{ query: null }, { query }]) {
    const site = await testSite(t, options);
    const home = await (await site.get('/')).text();
    const count = await (await site.get('/count')).text();
    assert.match(home, /Print the list/);
    assert.match(home, /Please try again later/);
    assert.match(count, /Please try again later/);
    assert.doesNotMatch(home + count, /Be the first\.|do not reveal this error|https:\/\/doi.org/);
    assert.match(await (await site.get('/check')).text(), /Medicine list/);
    const session = await site.login();
    assert.match(await (await site.get('/admin', session)).text(), /Connect Postbase/);
  }
});

test('CSV cells cannot start a spreadsheet formula', () => {
  for (const raw of ['=1+1', '+1', '-3+2', '@link', '\t\n=one', '\u200b=one', '\uFEFF@x', '＝1+1']) {
    assert.ok(csvCell(raw).startsWith('"\''));
    assert.ok(!/[\r\n]/.test(csvCell(raw)));
  }
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell(null), '""');
});

test('actual SQL, visitor uniqueness, January follow-up, admin, public privacy and rollover', async t => {
  const { pg, send, ddl } = await temporaryDatabase();
  t.after(async () => pg.close());
  await pg.exec(ddl);
  const env = { POSTBASE_PROJECT_ID: randomUUID(), POSTBASE_SERVICE_KEY: randomUUID() };
  const site = await testSite(t, { query: send, env });
  const first = await site.get('/count');
  const visitor = first.headers.get('set-cookie').split(';')[0];
  const firstPage = await first.text();
  const fields = { stamp: stamp(firstPage), country: 'IN', relationship: 'mother', kind: 'visit' };
  assert.match(firstPage,/Be the first\./);
  assert.doesNotMatch(firstPage,/The check is done/);
  assert.equal((await site.post('/count', fields, visitor)).status, 400);
  site.setTime(LAUNCH + 3000);
  for (const alter of [{ country: 'ZZ' }, { relationship: 'other text' }, { kind: 'done' }, { website: 'filled' }, { stamp: 'invalid' }]) {
    assert.equal((await site.post('/count', { ...fields, ...alter }, visitor)).status, 400);
  }
  assert.equal((await site.post('/count', fields)).status, 400);
  assert.equal((await site.post('/count', fields, visitor, 'https://stranger.invalid')).status, 403);
  const responses = await Promise.all([site.post('/count', fields, visitor), site.post('/count', fields, visitor)]);
  const saved = await Promise.all(responses.map(r => r.text()));
  assert.ok(saved.some(html => html.includes('Thank you. Your entry has been counted.')));
  assert.ok(saved.some(html => html.includes('This entry has already been counted.')));
  const [{ id, visitor_code }] = (await pg.query('SELECT id, visitor_code FROM wphd_counts')).rows;
  const home = await (await site.get('/')).text();
  assert.match(home,/India<\/th><td>1<\/td><td>0<\/td>/);
  for (const value of [env.POSTBASE_PROJECT_ID,env.POSTBASE_SERVICE_KEY,id,visitor_code]) {
    assert.ok(!(home + firstPage).includes(value));
  }
  const january = Date.parse('2027-01-16T12:00:00+05:30');
  site.setTime(january);
  const jan = await (await site.get('/count', visitor)).text();
  assert.match(jan, /The check is done/);
  assert.doesNotMatch(jan,/value="visit"/);
  site.setTime(january + 2000);
  assert.equal((await site.post('/count', { ...fields, kind: 'done', stamp: stamp(jan) }, visitor)).status, 200);
  assert.match(await (await site.get('/')).text(),/India<\/th><td>1<\/td><td>1<\/td>/);
  assert.ok(!(await (await site.get('/admin/export.csv')).text()).includes(visitor_code));
  assert.equal((await site.post('/admin/setting', { live: 'yes' })).status, 401);
  const admin = await site.login();
  const dashboard = await (await site.get('/admin', admin)).text();
  assert.match(dashboard, /Zenodo record is live/);
  assert.doesNotMatch(dashboard, /role="switch" checked/);
  assert.match(dashboard, /mother/);
  assert.ok(!dashboard.includes(visitor_code));
  assert.equal((await site.post('/admin/setting', { live: 'yes' }, admin)).status, 303);
  assert.match(await (await site.get('/')).text(), /https:\/\/doi.org\/10.5281\/zenodo.25782038/);
  await site.post('/admin/setting', {}, admin);
  assert.doesNotMatch(await (await site.get('/')).text(), /https:\/\/doi.org/);
  const csv = await (await site.get('/admin/export.csv', admin)).text();
  assert.ok(!csv.includes(visitor_code));
  assert.match(csv, /"mother"/);
  assert.equal((await site.post('/admin/remove-count', { id }, admin)).status, 400);
  assert.equal((await site.post('/admin/remove-count', { id, confirm: 'yes' }, admin)).status, 303);
  assert.match(await (await site.get('/')).text(),/India<\/th><td>0<\/td><td>1<\/td>/);
  site.setTime(Date.parse('2027-02-01T00:00:00+05:30'));
  const closed = await (await site.get('/count')).text();
  assert.doesNotMatch(closed,/name="country"/);
  assert.match(closed,/31 December 2027/);
  assert.equal((await site.post('/count', fields, visitor)).status, 403);
  site.setTime(Date.parse('2027-12-31T00:00:00+05:30'));
  assert.match(await (await site.get('/')).text(), /2026 totals/);
  assert.match(await (await site.get('/count')).text(), /2026 totals/);
  await pg.exec('TRUNCATE wphd_counts, wphd_limits');
});
