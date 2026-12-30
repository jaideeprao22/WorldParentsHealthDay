import { countries } from './countries.js';
import { eq, order } from './database.js';
import { escape } from './layout.js';
import { icon } from './icons.js';
import { HttpError } from './security.js';

const countColumns = ['id','campaign','country','kind','relationship','recorded_at'];
const newest = [order('recorded_at', false), order('id')];
const pageSize = 25;
export const isId = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
export const pageIndex = input => /^\d{1,6}$/.test(input) ? Math.max(Number(input), 1) : 1;
export const timestamp = date => new Date(date).toLocaleString('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});

export function csvCell(value) {
  let text = String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
  // Stop spreadsheet formulas even after whitespace, invisible prefixes or width folding.
  if (/^[\s\p{Cf}]*[=+@-]/u.test(text.normalize('NFKC'))) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
const csvRow = cells => cells.map(csvCell).join(',') + '\r\n';

export function deletion(path, id, noun) {
  return `<details class="remove"><summary>Delete ${icon('plus')}</summary>
    <form method="post" action="${path}">
      <input type="hidden" name="id" value="${escape(id)}">
      <label class="tick"><input type="checkbox" name="confirm" required value="yes">Permanently delete this ${noun}</label>
      <button class="button danger" type="submit">Delete ${noun}</button>
    </form></details>`;
}

function countTable(rows, current) {
  return `<section class="admin-section" id="entries">
    <h2>Individual counts</h2>
    <p class="small">Times are in India time. Delete only entries you are sure are false.</p>
    ${!rows.length ? '<p>No counts on this page.</p>' : `
      <div class="entry-table">
        ${rows.slice(0, pageSize).map(row => `<div class="entry">
          <div><strong>${escape(countries.get(row.country))} · ${Number(row.campaign)}</strong>
          <p>${row.kind === 'visit' ? 'Checked on someone' : 'January check done'}${row.relationship ? ' · ' + escape(row.relationship) : ''}</p>
          <p class="small">${timestamp(row.recorded_at)}</p></div>
          ${deletion('/admin/remove-count', row.id, 'count')}
        </div>`).join('')}
      </div>`}
    <nav aria-label="Count pages" class="actions">
      ${current > 1 ? `<a class="text-button" href="/admin?entries=${current - 1}#entries">Newer counts</a>` : ''}
      ${rows.length > pageSize ? `<a class="text-button" href="/admin?entries=${current + 1}#entries">Older counts</a>` : ''}
    </nav>
  </section>`;
}

export function noDatabase() {
  return `<section class="admin-section"><h2>Connect Postbase</h2>
    <p>The database is unavailable. Check that the tables exist and that Vercel has the production settings <code>POSTBASE_PROJECT_ID</code> and <code>POSTBASE_SERVICE_KEY</code>.</p>
    <p>The public check and printing work without a database. The declaration link stays off until the switch can be read.</p>
  </section>`;
}

export async function dashboard(ctx, db, { groupPanel = '', totals = '' } = {}) {
  if (!db) return noDatabase();
  const current = pageIndex(ctx.params.get('entries'));
  const [live, rows] = await Promise.all([
    db.live(), db.select('wphd_counts', countColumns, { order: newest, offset: (current - 1) * pageSize, limit: pageSize + 1 }),
  ]);
  const note = new Map([
    ['setting', 'Declaration setting saved.'], ['removed', 'Count deleted.'],
    ['group', 'Group post updated.'], ['deleted', 'Group post deleted.'],
  ]).get(ctx.params.get('saved'));
  return `${note ? `<p class="success" role="status">${note}</p>` : ''}
    <section class="admin-section">
      <div class="spread"><h2>Publication</h2>
        <a class="button outline" href="/admin/export.csv" download>${icon('download')}Download all as CSV</a>
      </div>
      <form action="/admin/setting" method="post">
        <label class="tick"><input name="live" value="yes" type="checkbox" role="switch"${live ? ' checked' : ''}>Zenodo record is live</label>
        <p>Only turn this on after the reserved DOI works. This switch changes the link on the site. It does not publish any document.</p>
        <button class="button primary" type="submit">Save setting</button>
      </form>
    </section>
    ${groupPanel}
    <section class="admin-section"><h2>World count</h2>${totals}</section>
    ${countTable(rows, current)}`;
}

export async function adminChange(path, fields, db) {
  if (path === '/admin/setting') {
    await db.update('wphd_settings', [eq('id',1)], { zenodo_live: fields.live === 'yes' });
    return '/admin?saved=setting';
  }
  if (path === '/admin/remove-count') {
    if (!isId(fields.id) || fields.confirm !== 'yes') throw new HttpError(400, 'Confirm the count to delete.');
    await db.remove('wphd_counts', [eq('id', fields.id)]);
    return '/admin?saved=removed#entries';
  }
  throw new HttpError(404, 'Page unavailable.');
}

// Operational rate buckets and private browser codes are never included.
export async function exportData(res, db, groups = null) {
  const live = await db.live();
  res.setHeader('Content-Type','text/csv; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="world-parents-health-day.csv"');
  res.write('\uFEFF' + csvRow(['record','id','year','country','kind','relationship','time_utc','group','type','town','activity','participants','permission','status','zenodo_live']));
  res.write(csvRow(['settings','','','','','','','','','','','','','',live]));
  for await (const batch of db.pages('wphd_counts', countColumns, { order: newest })) {
    res.write(batch.map(r => csvRow(['count',r.id,r.campaign,r.country,r.kind,r.relationship,new Date(r.recorded_at).toISOString(),'','','','','','','',''])).join(''));
  }
  if (groups) {
    for await (const batch of groups) {
      res.write(batch.map(r => csvRow(['group',r.id,r.campaign,r.country,'','',new Date(r.submitted_at).toISOString(),r.group_name,r.group_type,r.town,r.activity,r.participants,r.permission,r.status,''])).join(''));
    }
  }
  res.end();
}
