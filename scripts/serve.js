import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createApp } from '../server/app.js';
import { LAUNCH } from '../server/time.js';

const preview = process.argv.includes('--preview');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const types = { css: 'text/css', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', jpg: 'image/jpeg', txt: 'text/plain' };

// Only used by this local server. Vercel imports api/index.js directly.
const previewOffset = Math.max(0, LAUNCH - Date.now());
const handler = createApp(preview ? {
  clock: () => Date.now() + previewOffset,
  env: { SITE_URL: process.env.SITE_URL },
  query: (await (await import('./temporary-db.js')).temporaryDatabase()).send,
} : {});
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (/^\/assets\/[a-z0-9.-]+$/.test(path)) {
    try {
      const data = await readFile(new URL('../public' + path, import.meta.url));
      res.writeHead(200, { 'Content-Type': types[path.split('.').pop()] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
    return;
  }
  await handler(req, res);
}).listen(port, host, () => console.log('Site listening on port ' + port + (preview ? ' (local preview)' : '')));
