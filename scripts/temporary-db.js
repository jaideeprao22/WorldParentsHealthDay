// Local previews and tests only. Run the same schema against an empty, disposable
// PostgreSQL database. No Postbase keys, network connections or fixture records.
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

const quote = value => {
  if (!/^[a-z_]+$/.test(value)) throw new Error('Unknown field');
  return '"' + value + '"';
};
const operators = { eq: '=', lt: '<', gt: '>', gte: '>=', lte: '<=' };

export async function temporaryDatabase() {
  const pg = new PGlite();
  const ddl = await readFile(new URL('../database.sql', import.meta.url), 'utf8');
  await pg.exec(ddl);
  const send = async ({ operation, table, columns, filters = [], data, order = [], limit, offset }) => {
    const params = [];
    const bind = value => '$' + params.push(value);
    const relation = quote(table);
    let sql;
    switch (operation) {
      case 'select':
        sql = 'SELECT ' + (columns ? columns.map(quote).join(',') : '*') + ' FROM ' + relation;
        break;
      case 'insert':
        sql = 'INSERT INTO ' + relation + ' (' + Object.keys(data).map(quote).join(',') +
          ') VALUES (' + Object.values(data).map(bind).join(',') + ')';
        break;
      case 'update':
        if (!filters.length) throw new Error('Missing update filter');
        sql = 'UPDATE ' + relation + ' SET ' + Object.entries(data).map(([key, value]) => quote(key) + '=' + bind(value)).join(',');
        break;
      case 'delete':
        if (!filters.length) throw new Error('Missing delete filter');
        sql = 'DELETE FROM ' + relation;
        break;
      default: throw new Error('Unknown operation');
    }
    if (filters.length) sql += ' WHERE ' + filters.map(f => quote(f.column) + ' ' + operators[f.operator] + ' ' + bind(f.value)).join(' AND ');
    if (order.length) sql += ' ORDER BY ' + order.map(o => quote(o.column) + (o.ascending ? ' ASC' : ' DESC')).join(',');
    if (limit) sql += ' LIMIT ' + bind(limit);
    if (offset) sql += ' OFFSET ' + bind(offset);
    if (operation !== 'select') sql += ' RETURNING *';
    return (await pg.query(sql, params)).rows;
  };
  return { pg, send, ddl };
}
