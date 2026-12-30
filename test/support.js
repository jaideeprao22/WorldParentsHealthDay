import { createServer } from 'node:http';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { createApp } from '../server/app.js';
import { LAUNCH } from '../server/time.js';

export async function testSite(t, { start = LAUNCH, env = {}, ...options } = {}) {
  let time = start;
  const password = randomUUID();
  const app = createApp({ env: { ADMIN_PASSWORD: password, ...env }, clock: () => time, ...options });
  const server = createServer(app);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = 'http://127.0.0.1:' + server.address().port;
  const request = (path, init = {}) => fetch(url + path, { redirect: 'manual', ...init });
  const get = (path, cookie = '') => request(path, { headers: { cookie } });
  const post = (path, form, cookie = '', origin = url) => request(path, {
    method: 'POST', headers: { origin, cookie }, body: new URLSearchParams(form),
  });
  return {
    get, post, url, password,
    setTime(value) { time = value; },
    async login() {
      const res = await post('/admin/login', { password });
      return res.headers.get('set-cookie').split(';')[0];
    },
  };
}
