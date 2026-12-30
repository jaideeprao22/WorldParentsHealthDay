import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { temporaryDatabase } from '../scripts/temporary-db.js';
import { testSite } from './support.js';
import { LAUNCH } from '../server/time.js';

test('group material prints and navigation works during a storage outage', async t => {
  const site = await testSite(t, { query: async () => { throw new Error('offline'); } });
  const join = await (await site.get('/join')).text();
  assert.match(join, /Please try again later/);
  for (const kind of ['student', 'workplace', 'clinic']) {
    const res = await site.get('/join/' + kind);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /Print A4 sheet/);
  }
  const status = await fetch(site.url + '/ready', { method: 'HEAD' });
  assert.equal(status.status, 503);
  assert.equal(await status.text(), '');
});

test('permission, moderation, filters, safe CSV, corrections, deletion and durable limits', async t => {
  const { pg, send, ddl } = await temporaryDatabase();
  t.after(async () => pg.close());
  const guide = await readFile(new URL('../SETUP.html', import.meta.url), 'utf8');
  const sql = guide.match(/<textarea[^>]+>([\s\S]*?)<\/textarea>/)[1].replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&');
  assert.equal(sql, ddl);
  const site = await testSite(t, { query: send });
  const health = await fetch(site.url + '/ready', { method: 'HEAD' });
  assert.equal(health.status, 204);
  assert.equal(await health.text(), '');
  const join = await site.get('/join');
  const visitor = join.headers.get('set-cookie').split(';')[0];
  const html = await join.text();
  assert.match(html, /name="permission" value="yes" required>/);
  assert.doesNotMatch(html, /type="checkbox"[^>]* checked/);
  const fields = {
    stamp: html.match(/name="stamp" value="([^"]+)"/)[1],
    group_name: '=Group & Co', group_type: 'workplace', town: 'Test town', country: 'IN',
    activity: 'A shared break for calls home.', participants: '20', permission: 'yes',
  };
  assert.equal((await site.post('/join', fields, visitor)).status, 400);
  site.setTime(LAUNCH + 3000);
  for (const invalid of [
    { permission: '' }, { group_name: '<script>Bad</script>' }, { activity: 'a'.repeat(301) },
    { activity: 'read example.org' }, { activity: 'call 1234567890' }, { town: 'address@example.com' },
    { group_type: 'other' }, { country: 'Unknown' }, { participants: '-2' }, { participants: '1.5' },
    { website: 'filled' },
  ]) {
    const response = await site.post('/join', { ...fields, ...invalid }, visitor);
    assert.equal(response.status, 400);
    assert.ok(!(await response.text()).includes('<script>Bad</script>'));
  }
  assert.equal((await pg.query('SELECT * FROM wphd_groups')).rows.length, 0);
  const accepted = await site.post('/join', { ...fields, status: 'approved' }, visitor);
  assert.match(await accepted.text(), /Sent for review/);
  const [row] = (await pg.query('SELECT * FROM wphd_groups')).rows;
  const id = row.id;
  assert.equal(row.status, 'pending');
  assert.equal(row.permission,true);
  const visible = async (qs = '') => (await (await site.get('/join' + qs)).text()).includes('A shared break');
  assert.equal(await visible(), false);
  assert.equal((await site.post('/admin/group', { id, operation: 'approve' })).status, 401);
  const admin = await site.login();
  assert.match(await (await site.get('/admin', admin)).text(), /A shared break/);
  const change = (operation, extra = {}) => site.post('/admin/group', { id, operation, ...extra }, admin);
  await change('restore');
  assert.equal(await visible(), false);
  assert.equal((await change('approve')).status, 303);
  assert.ok(await visible('?country=IN&type=workplace&year=2026'));
  assert.equal(await visible('?country=US'), false);
  assert.equal(await visible('?type=clinic'), false);
  const publicHtml = await (await site.get('/join')).text();
  assert.match(publicHtml, /=Group &amp; Co/);
  assert.ok(!publicHtml.includes(row.submission_code));
  assert.ok(!publicHtml.includes(id));
  const csv = await (await site.get('/admin/export.csv', admin)).text();
  assert.ok(csv.includes('"\'=Group & Co"'));
  assert.doesNotMatch(csv,/submission_code|visitor_code/);
  await change('hide');
  assert.equal(await visible(), false);
  await change('restore');
  assert.ok(await visible());
  await change('correct', { ...fields, campaign: '2026', activity: 'Corrected activity' });
  assert.match(await (await site.get('/join')).text(), /Corrected activity/);
  site.setTime(Date.parse('2027-12-31T12:00:00+05:30'));
  assert.doesNotMatch(await (await site.get('/join?year=2027')).text(), /Corrected activity/);
  assert.match(await (await site.get('/join?year=2026')).text(), /Corrected activity/);
  site.setTime(LAUNCH + 4000);
  assert.equal((await site.post('/admin/delete-group', { id }, admin)).status, 400);
  assert.equal((await site.post('/admin/delete-group', { id, confirm: 'yes' }, admin)).status, 303);
  assert.doesNotMatch(await (await site.get('/join')).text(), /Corrected activity/);
  assert.equal((await pg.query('SELECT * FROM wphd_groups')).rows.length, 0);
  for (let i = 0; i < 3; i++) {
    const response = await site.post('/join', fields, visitor);
    assert.equal(response.status, i < 2 ? 200 : 429);
  }
  await pg.exec('TRUNCATE wphd_groups, wphd_limits');
});
