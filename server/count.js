import { countries, countryOptions } from './countries.js';
import { eq } from './database.js';
import { checkForm, formGuard, issueForm } from './forms.js';
import { escape, page } from './layout.js';
import { icon } from './icons.js';
import { HttpError, mac } from './security.js';
import { FIRST_YEAR } from './time.js';

export const relationships = ['mother','father','grandparent','another relative','neighbour','someone else'];
export const number = value => Number(value).toLocaleString('en-GB');
export const later = 'Please try again later';
const receipt = (key, id, year) => mac(key, 'count:' + year + ':' + id);

export async function recordVisit(req, ctx, db, secret, fields) {
  const { active, followUp, year } = ctx.season;
  if (!active) throw new HttpError(403, 'The world count is closed for now.');
  const id = checkForm(req, ctx, fields, secret, 'count');
  const { kind, country, relationship = '' } = fields;
  if (kind !== 'visit' && !(kind === 'done' && followUp)) throw new HttpError(400, 'The second count opens in January.');
  if (!countries.has(country)) throw new HttpError(400, 'Choose a country from the list.');
  if (relationship && !relationships.includes(relationship)) throw new HttpError(400, 'Choose a relationship from the list.');
  const code = receipt(secret, id, year);
  try {
    await db.insert('wphd_counts', { campaign: year, kind, country, relationship: relationship || null, visitor_code: code });
    return 'counted';
  } catch {
    // A unique key is authoritative, even for two simultaneous submissions.
    const rows = await db.select('wphd_counts', ['kind'], {
      filters: [eq('campaign', year), eq('kind', kind), eq('visitor_code', code)], limit: 1,
    });
    if (rows.length) return 'duplicate';
    throw new Error('Count unavailable');
  }
}

function breakdown(year, rows) {
  const visits = rows.reduce((total, r) => total + r.visits, 0);
  const completed = rows.reduce((total, r) => total + r.completed, 0);
  const byCountry = rows.sort((a,b) => countries.get(a.country).localeCompare(countries.get(b.country), 'en'));
  return `<div class="tally">
    <p class="year-label">31 December ${year} – 31 January ${year + 1}</p>
    <dl class="numbers">
      <div><dt>Check-ins</dt><dd>${number(visits)}</dd></div>
      <div><dt>Checks done</dt><dd>${number(completed)}</dd></div>
      <div><dt>Countries</dt><dd>${number(byCountry.length)}</dd></div>
    </dl>
    ${!byCountry.length ? '<p class="first-count">Be the first.</p>' : `
      <details class="country-rows">
        <summary>Totals by country for ${year} ${icon('plus')}</summary>
        <table>
          <thead><tr><th scope="col">Country</th><th scope="col">Checked on</th><th scope="col">Checks done</th></tr></thead>
          <tbody>${byCountry.map(r => `<tr><th scope="row">${escape(countries.get(r.country))}</th><td>${number(r.visits)}</td><td>${number(r.completed)}</td></tr>`).join('')}</tbody>
        </table>
      </details>`}
  </div>`;
}

export function totalPanel(ctx, rows) {
  if (!rows) return `<div class="tally unavailable" role="status">${icon('world')}<p>${later}</p></div>`;
  const { year } = ctx.season;
  let output = '';
  for (let campaign = year; campaign >= FIRST_YEAR; campaign--) {
    const table = breakdown(campaign, rows.filter(r => r.year === campaign && countries.has(r.country)));
    output += campaign === year ? table : `<details class="previous-year"><summary>${campaign} totals ${icon('plus')}</summary>${table}</details>`;
  }
  return output;
}

export function countDates(ctx) {
  const { active, year, nextYear } = ctx.season;
  return active ? `<p class="small">The ${year} count closes on 31 January ${year + 1}, India time.</p>`
    : `<p>Next observance on <strong>31 December ${nextYear}</strong>. The count stays open until 31 January ${nextYear + 1}, India time.</p>`;
}

export function homeCount(ctx, rows) {
  return `<section class="count-band" id="world-count" aria-labelledby="world-heading">
    <div class="wrap section count-grid">
      <div>
        <p class="kicker">${icon('world')}Around the world</p>
        <h2 id="world-heading">The world count</h2>
        <p>Have you checked on the person who raised you? Add your country to the count. Their answers stay private.</p>
        ${countDates(ctx)}
        <a class="button" href="/count">${ctx.season.active ? 'Add to the count' : 'View the count'} ${icon('arrow')}</a>
      </div>
      <div>${totalPanel(ctx, rows)}</div>
    </div>
  </section>`;
}

function countForm(ctx, state) {
  const { stamp, saved } = state;
  const visit = saved.has('visit');
  const done = saved.has('done');
  const canAct = !visit || (ctx.season.followUp && !done);
  return `<section class="form-panel" aria-labelledby="add-heading">
    <h2 id="add-heading">${canAct ? 'Add to the count' : 'You’re counted'}</h2>
    ${visit ? '<p class="success">You’ve already recorded a check-in for this year.</p>' : ''}
    ${done ? '<p class="success">You’ve recorded the January check.</p>' : ''}
    ${canAct ? `<p>One entry per action on this browser each year. We never ask what you talked about.</p>
    <form method="post" action="/count" autocomplete="off">
      ${formGuard(stamp)}
      <label for="country">Country</label>
      <select id="country" name="country" required><option value="">Choose a country</option>${countryOptions()}</select>
      <label for="relationship">Who did you check on? <span>(optional)</span></label>
      <select id="relationship" name="relationship"><option value="">Prefer not to say</option>
        ${relationships.map(s => `<option value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}
      </select>
      ${!visit ? `<button class="button primary" name="kind" value="visit" type="submit"${ctx.early ? ' disabled' : ''}>${icon('heart')}I checked on the person who raised me</button>` : ''}
      ${ctx.season.followUp && !done ? `<button class="button ${visit ? 'primary' : 'outline'}" name="kind" value="done" type="submit">${icon('check')}The check is done</button>` : ''}
    </form>` : ''}
    ${!ctx.season.followUp ? '<p class="small">Come back in January to record a completed appointment.</p>' : ''}
    ${saved.size ? `<button type="button" class="button outline" data-share>${icon('share')}Share the day</button>` : ''}
  </section>`;
}

export async function countPage(req, res, ctx, db, secret, notice = {}) {
  const rows = db ? await db.totals().catch(() => null) : null;
  let form = '';
  if (ctx.season.active && rows) {
    const { id, stamp } = issueForm(req, res, ctx, secret, 'count');
    const existing = await db.select('wphd_counts', ['kind'], { filters: [
      eq('campaign', ctx.season.year), eq('visitor_code', receipt(secret, id, ctx.season.year)),
    ] }).catch(() => null);
    form = existing ? countForm(ctx, { stamp, saved: new Set(existing.map(row => row.kind)) })
      : `<p class="error">${later}</p>`;
  }
  const message = notice.saved === 'counted' ? 'Thank you. Your entry has been counted.' :
    notice.saved === 'duplicate' ? 'This entry has already been counted.' : '';
  return page(ctx, { name: 'World count', kind: 'count', description: 'See check-ins and January follow-ups by country and year.', content: `
    <main id="main" class="wrap inner">
      <p class="kicker">${icon('world')}31 December ${ctx.season.year}</p>
      <h1>The world count</h1>
      <p class="lede">Add a call or visit with the person who raised you. In January, come back when they’ve had their check.</p>
      ${notice.error ? `<p class="error" role="alert">${escape(notice.error)}</p>` : ''}
      ${message ? `<div class="success spread" role="status">${message} <button class="button primary" type="button" data-share>${icon('share')}Get the sharing card</button></div>` : ''}
      <div class="count-grid">
        ${form}
        <section class="tally-area" aria-label="World totals">
          ${totalPanel(ctx, rows)}
          ${countDates(ctx)}
          ${!rows ? '<a class="text-button" href="/count">Try again</a>' : ''}
          <p class="small">Only country totals are public. <a href="/privacy">How we protect privacy</a></p>
        </section>
      </div>
    </main>` });
}
