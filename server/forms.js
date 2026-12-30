import { cookie, equal, HttpError, mac, randomId, setCookie } from './security.js';

const VISITOR = '__Host-wph-visitor';
const MAX_AGE = 35 * 24 * 60 * 60;

function visitor(req, secret) {
  const pieces = cookie(req, VISITOR).split('.');
  if (pieces.length !== 2 || !equal(pieces[1], mac(secret, 'visitor:' + pieces[0]))) return '';
  return pieces[0];
}

export function issueForm(req, res, ctx, secret, type) {
  let id = visitor(req, secret);
  if (!id || type === 'count') {
    id ||= randomId();
    setCookie(res, VISITOR, id + '.' + mac(secret, 'visitor:' + id), MAX_AGE, 'Lax');
  }
  const stamp = ctx.now + '.' + mac(secret, [type, ctx.season.year, id, ctx.now].join(':'));
  return { id, stamp };
}

export function checkForm(req, ctx, fields, secret, type) {
  const id = visitor(req, secret);
  const [stamp, tag] = String(fields.stamp || '').split('.');
  const age = ctx.now - Number(stamp);
  const signed = mac(secret, [type, ctx.season.year, id, stamp].join(':'));
  if (!id || !Number.isFinite(age) || age > 7200000 || !equal(tag, signed))
    throw new HttpError(400, 'This form has expired. Please reload the page and allow cookies.');
  if (fields.website || age < 1600)
    throw new HttpError(400, 'Please take a moment to check the form, then try again.');
  return id;
}

export function formGuard(stamp) {
  return `<input type="hidden" name="stamp" value="${stamp}">
    <div class="form-trap" aria-hidden="true" inert>
      <label>Leave this empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
    </div>`;
}

export async function reserve(db, secret, scope, id, now, limit, seconds) {
  const length = 1000 * seconds;
  const period = Math.floor(now / length);
  const key = mac(secret, [scope, id, period].join(':'));
  return db.reserve(key, limit, (period + 1) * length, now);
}
