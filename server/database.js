// Only server code imports this module. The Postbase query endpoint uses the
// service key to select its project. Never forward browser headers or raw queries.
export function postbase(env, request = fetch) {
  const project = env.POSTBASE_PROJECT_ID?.trim();
  const key = env.POSTBASE_SERVICE_KEY?.trim();
  if (!project || !key) return null;
  return async query => {
    const response = await request('https://db.clinoble.com/api/db/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + key,
        'X-Project-ID': project,
      },
      body: JSON.stringify(query),
      signal: AbortSignal.timeout(2600),
      redirect: 'error',
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Database unavailable');
    const result = await response.json();
    if (result?.error || !Array.isArray(result?.data)) throw new Error('Database unavailable');
    return result.data;
  };
}

export const eq = (column, value) => ({ column, operator: 'eq', value });
export const order = (column, ascending = true) => ({ column, ascending });

export function database(query) {
  if (!query) return null;
  const select = (table, columns, options = {}) => query({ operation: 'select', table, columns, ...options });
  const insert = (table, data) => query({ operation: 'insert', table, data, returning: '*' });
  const update = (table, filters, data) => query({ operation: 'update', table, filters, data, returning: '*' });
  const remove = (table, filters) => query({ operation: 'delete', table, filters, returning: '*' });

  async function* pages(table, columns, options) {
    // Bound each round trip, including CSV exports. Callers supply a stable order.
    const limit = 100;
    let prior;
    for (let offset = 0; ; offset += limit) {
      const batch = await select(table, columns, { ...options, offset, limit });
      if (!batch.length) return;
      const key = JSON.stringify(batch[0]);
      if (prior === key || batch.length > limit) throw new Error('Database pagination unavailable');
      prior = key;
      yield batch;
      if (batch.length < limit) return;
    }
  }

  async function totals() {
    const rows = [];
    for await (const batch of pages('wphd_totals', ['campaign','country','visits','completed'], {
      order: [order('campaign', false), order('country')],
    })) {
      for (const row of batch) {
        const values = [row.campaign, row.visits, row.completed].map(Number);
        if (!values.every(n => Number.isSafeInteger(n) && n >= 0) || !/^[A-Z]{2}$/.test(row.country))
          throw new Error('Database totals unavailable');
        rows.push({ year: values[0], country: row.country, visits: values[1], completed: values[2] });
      }
    }
    return rows;
  }

  async function live() {
    const [setting] = await select('wphd_settings', ['zenodo_live'], { filters: [eq('id', 1)] });
    if (!setting || typeof setting.zenodo_live !== 'boolean') throw new Error('Settings unavailable');
    return setting.zenodo_live;
  }

  // Reserve a slot in a fixed time bucket. The unique key handles concurrent
  // requests landing on different Vercel instances without keeping an IP address.
  async function reserve(bucket, max, expires, now) {
    const filters = [eq('bucket', bucket)];
    const rows = await select('wphd_limits', ['slot'], { filters, limit: max });
    if (rows.length >= max) return false;
    if (!rows.length) {
      await remove('wphd_limits', [{ column: 'expires_at', operator: 'lt', value: new Date(now).toISOString() }]);
    }
    try {
      await insert('wphd_limits', { bucket, slot: rows.length + 1, expires_at: new Date(expires).toISOString() });
      return true;
    } catch {
      const after = await select('wphd_limits', ['slot'], { filters, limit: max });
      if (after.length > rows.length) return false;
      throw new Error('Rate limit storage unavailable');
    }
  }

  return { select, insert, update, remove, pages, totals, live, reserve };
}
