import { deletion, isId, pageIndex, timestamp } from './admin.js';
import { countries, countryOptions } from './countries.js';
import { later, number } from './count.js';
import { eq, order } from './database.js';
import { checkForm, formGuard, issueForm, reserve } from './forms.js';
import { icon } from './icons.js';
import { escape, page } from './layout.js';
import { HttpError, mac } from './security.js';
import { FIRST_YEAR } from './time.js';
import { sheetList } from './sheets.js';

const kinds = ['college', 'school', 'clinic', 'hospital', 'workplace', 'local group'];
const statuses = ['pending', 'approved', 'hidden'];
const publicColumns = ['campaign','group_name','group_type','town','country','activity','participants','permission','status'];
const privateColumns = ['id', ...publicColumns, 'submitted_at'];
const latest = [order('submitted_at', false), order('id')];
const size = 12;
const display = text => text[0].toUpperCase() + text.slice(1);
const typeOptions = selected => kinds.map(kind => `<option value="${kind}"${kind === selected ? ' selected' : ''}>${display(kind)}</option>`).join('');
const years = year => Array.from({ length: year - FIRST_YEAR + 1 }, (_, i) => String(year - i));
const yearOptions = (ctx, selected) => years(ctx.season.year).map(year =>
  `<option${year === String(selected) ? ' selected' : ''}>${year}</option>`).join('');
const permission = 'I may speak for this group, and this can be shown publicly.';
const keepPrivate = 'Leave out people’s names, photos, contact information and health details. Please don’t include links.';

function textField(value, max, field) {
  const clean = String(value || '').normalize('NFKC').trim().replace(/\s+/gu, ' ');
  if (!clean.length || clean.length > max) throw new HttpError(400, 'Enter ' + field + ' in ' + max + ' characters or fewer.');
  if (/[<>@\u0000-\u001F\u007F\p{Cf}]|(?:https?:|www\.|\w+:\/\/)|(?:[\p{L}\d-]+\.)+[\p{L}]{2,}\b|(?:\d[\s.()+-]*){7}/iu.test(clean))
    throw new HttpError(400, 'Use plain text only. ' + keepPrivate);
  return clean;
}

function validated(fields, campaign) {
  if (!kinds.includes(fields.group_type) || !countries.has(fields.country))
    throw new HttpError(400, 'Choose a group type and a country from the lists.');
  if (!/^[1-9]\d{0,9}$/.test(fields.participants) || Number(fields.participants) > 2147483647)
    throw new HttpError(400, 'Enter a whole number of participants greater than zero.');
  return {
    campaign,
    group_name: textField(fields.group_name, 120, 'the group name'),
    group_type: fields.group_type,
    town: textField(fields.town, 80, 'the town'),
    country: fields.country,
    activity: textField(fields.activity, 300, 'what the group did'),
    participants: Number(fields.participants),
  };
}

export async function submitGroup(req, ctx, db, secret, fields) {
  const id = checkForm(req, ctx, fields, secret, 'group');
  if (fields.permission !== 'yes') throw new HttpError(400, 'Tick the permission box before sending your post.');
  const group = validated(fields, ctx.season.year);
  if (!await reserve(db, secret, 'group', id, ctx.now, 3, 86400))
    throw new HttpError(429, 'This browser has sent three posts today. Please try again tomorrow.');
  const code = mac(secret, 'group:' + fields.stamp);
  const groupData = { ...group, submission_code: code, permission: true, status: 'pending' };
  try {
    await db.insert('wphd_groups', groupData);
  } catch {
    const saved = await db.select('wphd_groups', ['id'], { filters: [eq('submission_code', code)], limit: 1 });
    if (!saved.length) throw new Error('Group submission unavailable');
  }
}

function inputs(ctx, row = {}, prefix = '') {
  return `
    <label for="${prefix}name">Name of the group</label>
    <input id="${prefix}name" name="group_name" maxlength="120" value="${escape(row.group_name)}" required>
    <label for="${prefix}type">Type of group</label>
    <select id="${prefix}type" name="group_type" required><option value="">Choose a type</option>${typeOptions(row.group_type)}</select>
    <div class="pair">
      <div>
        <label for="${prefix}town">Town</label>
        <input id="${prefix}town" name="town" maxlength="80" value="${escape(row.town)}" required>
      </div>
      <div>
        <label for="${prefix}country">Country</label>
        <select id="${prefix}country" name="country" required><option value="">Choose a country</option>${countryOptions(row.country)}</select>
      </div>
    </div>
    <label for="${prefix}activity">What did the group do?</label>
    <textarea id="${prefix}activity" name="activity" rows="4" maxlength="300" aria-describedby="${prefix}limit" required>${escape(row.activity)}</textarea>
    <div class="field-tip" id="${prefix}limit">Up to 300 characters. ${keepPrivate}</div>
    <label for="${prefix}number">About how many people took part?</label>
    <input id="${prefix}number" name="participants" inputmode="numeric" type="number" value="${escape(row.participants)}" min="1" max="2147483647" step="1" required>
    ${prefix ? `<label for="${prefix}year">Year</label><select id="${prefix}year" name="campaign">${yearOptions(ctx, row.campaign)}</select>` : ''}`;
}

function joinForm(ctx, stamp, notice) {
  if (notice.saved) return `<section class="form-panel" id="send" role="status">
    <p class="kicker">${icon('check')}Sent for review</p><h2>Thank you for taking part</h2>
    <p>The founder will review the post before it appears here.</p>
    <button type="button" class="button primary" data-share>${icon('share')}Share the day</button>
    <a href="/join#send" class="button outline">Submit another group</a>
  </section>`;
  return `<section class="form-panel" id="send" aria-labelledby="post-heading">
    <h2 id="post-heading">Share what your group did</h2>
    <p>For 31 December ${ctx.season.year}. Each post is reviewed before it appears here.</p>
    ${notice.error ? `<p class="error" role="alert">${escape(notice.error)}</p>` : ''}
    ${stamp ? `<form method="post" action="/join#send" autocomplete="off">
      ${formGuard(stamp)}
      ${inputs(ctx, notice.fields)}
      <label class="tick"><input type="checkbox" name="permission" value="yes" required>${permission}</label>
      <button class="button primary" type="submit"${ctx.early ? ' disabled' : ''}>${ctx.early ? 'Submissions open on 31 December' : 'Send for review ' + icon('arrow')}</button>
    </form>` : `<p class="error" role="status">${later}</p><p>You can still use all three printable sheets.</p>`}
  </section>`;
}

const filters = (ctx, admin) => {
  const values = new URLSearchParams();
  const where = [];
  const allowed = admin ? [['status', 'status', statuses]] : [
    ['country', 'country', [...countries.keys()]],
    ['type', 'group_type', kinds],
    ['year', 'campaign', years(ctx.season.year)],
  ];
  for (const [param, column, choices] of allowed) {
    const value = ctx.params.get(param);
    if (choices.includes(value)) {
      values.set(param, value);
      where.push(eq(column, param === 'year' ? Number(value) : value));
    }
  }
  if (!admin) where.push(eq('status', 'approved'), eq('permission', true));
  return { values, where };
};

async function list(ctx, db, admin) {
  const { values, where } = filters(ctx, admin);
  const current = pageIndex(ctx.params.get('page'));
  if (!db) return { rows: null, values, pages: '' };
  const found = await db.select('wphd_groups', admin ? privateColumns : publicColumns, {
    filters: where, order: latest, limit: size + 1, offset: (current - 1) * size,
  });
  // Filter again before rendering, even if a provider ignores a filter.
  const rows = found.slice(0, size).filter(row => where.every(f => row[f.column] === f.value));
  const link = (index, label) => {
    const params = new URLSearchParams(values);
    params.set('page', index);
    return `<a href="${admin ? '/admin' : '/join'}?${escape(params.toString())}#posts" class="button outline">${label}</a>`;
  };
  const pages = `<nav aria-label="Group pages" class="actions">
    ${current > 1 ? link(current - 1, 'Newer posts') : ''}
    ${found.length > size ? link(current + 1, 'Older posts') : ''}
  </nav>`;
  return { rows, values, pages };
}

function story(row) {
  return `<p class="post-type">${escape(display(row.group_type))} · ${Number(row.campaign)}</p>
    <h3>${escape(row.group_name)}</h3>
    <p class="location">${escape(row.town)}, ${escape(countries.get(row.country))}</p>
    <p class="activity">${escape(row.activity)}</p>
    <p class="participants">${icon('people')}About ${number(row.participants)} ${row.participants === 1 ? 'person' : 'people'} took part</p>`;
}

function publicPosts(ctx, { rows, values, pages }) {
  return `<section class="section posts" id="posts" aria-labelledby="stories">
    <h2 id="stories">Groups taking part</h2>
    <form method="get" action="/join#posts" class="filters">
      <div><label for="by-country">Country</label>
      <select id="by-country" name="country"><option value="">All countries</option>${countryOptions(values.get('country'))}</select></div>
      <div><label for="by-type">Type</label>
      <select id="by-type" name="type"><option value="">All types</option>${typeOptions(values.get('type'))}</select></div>
      <div><label for="by-year">Year</label>
      <select id="by-year" name="year"><option value="">All years</option>${yearOptions(ctx, values.get('year'))}</select></div>
      <button type="submit" class="button outline">Apply filters</button>
      ${values.size ? '<a class="text-button" href="/join#posts">Clear filters</a>' : ''}
    </form>
    ${!rows ? `<p>${later}</p>` : !rows.length ?
      `<p>${values.size ? 'No approved posts match those filters.' : 'Group posts will appear here after the founder approves them.'}</p>` :
      `<div class="post-list">${rows.map(row => `<article>${story(row)}</article>`).join('')}</div>`}
    ${pages}
  </section>`;
}

export async function joinPage(req, res, ctx, db, secret, notice = {}) {
  const result = await list(ctx, db, false).catch(() => ({ rows: null, values: new URLSearchParams(), pages: '' }));
  const stamp = result.rows && !notice.saved ? issueForm(req, res, ctx, secret, 'group').stamp : null;
  return page(ctx, { name: 'For groups', kind: 'join', sheet: 'groups',
    description: 'Print free materials for your school, clinic or workplace, or tell us how your group observed World Parents’ Health Day.',
    content: `<main id="main" class="wrap inner">
      <p class="kicker">${icon('people')}For groups</p>
      <h1>Take part together</h1>
      <p class="lede">Make time for a call at school, at work or in your community. Choose 31 December or the last working day before it.</p>
      <div class="join-layout">
        ${sheetList()}
        ${joinForm(ctx, stamp, notice)}
      </div>
      ${publicPosts(ctx, result)}
    </main>` });
}

function moderate(row) {
  const action = { pending: 'Approve', approved: 'Hide', hidden: 'Restore' }[row.status];
  return `<form method="post" action="/admin/group">
    <input type="hidden" name="id" value="${escape(row.id)}">
    <button type="submit" name="operation" value="${action.toLowerCase()}" class="button primary">${action}</button>
  </form>`;
}

export async function review(ctx, db) {
  const { rows, values, pages } = await list(ctx, db, true);
  return `<section class="admin-section" id="posts">
    <h2>Group posts</h2>
    <p>Check for personal names, links and health information before approving. Only approved posts are public.</p>
    <form class="filters" action="/admin#posts" method="get">
      <div><label for="by-status">Review status</label>
      <select id="by-status" name="status"><option value="">All posts</option>${statuses.map(status =>
        `<option value="${status}"${status === values.get('status') ? ' selected' : ''}>${display(status)}</option>`).join('')}</select></div>
      <button type="submit" class="button outline">Filter posts</button>
    </form>
    ${rows.length ? rows.map(row => `<article class="review-item">
      <p class="review-status">${escape(display(row.status))} · ${timestamp(row.submitted_at)} IST</p>
      ${story(row)}
      <div class="actions">${moderate(row)}${deletion('/admin/delete-group', row.id, 'post')}</div>
      <details><summary>Correct the post ${icon('plus')}</summary>
        <form action="/admin/group" method="post" autocomplete="off">
          <input type="hidden" name="id" value="${escape(row.id)}">
          ${inputs(ctx, row, 'post-' + row.id + '-')}
          <button type="submit" class="button primary" name="operation" value="correct">Save corrections</button>
        </form>
      </details>
    </article>`).join('') : '<p>No posts to show.</p>'}
    ${pages}
  </section>`;
}

export async function changeGroup(ctx, db, path, fields) {
  if (!isId(fields.id)) throw new HttpError(400, 'Choose an existing post.');
  const match = [eq('id', fields.id)];
  if (path === '/admin/delete-group') {
    if (fields.confirm !== 'yes') throw new HttpError(400, 'Confirm deletion first.');
    await db.remove('wphd_groups', match);
    return '/admin?saved=deleted#posts';
  }
  if (fields.operation === 'correct') {
    if (!years(ctx.season.year).includes(fields.campaign)) throw new HttpError(400, 'Choose a valid year.');
    await db.update('wphd_groups', match, validated(fields, Number(fields.campaign)));
  } else {
    const transitions = new Map([['approve',['pending','approved']], ['hide',['approved','hidden']], ['restore',['hidden','approved']]]);
    if (!transitions.has(fields.operation)) throw new HttpError(400, 'Choose a valid action.');
    const [before, after] = transitions.get(fields.operation);
    await db.update('wphd_groups', [...match, eq('status', before), eq('permission', true)], { status: after });
  }
  return '/admin?saved=group#posts';
}

export const groupExport = db => db.pages('wphd_groups', privateColumns, { order: latest });
