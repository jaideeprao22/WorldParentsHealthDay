import { createServer } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

const types = { css: 'text/css', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', jpg: 'image/jpeg', txt: 'text/plain' };

// Some browsers enforce the Secure cookie requirement even on loopback.
// Generate a short-lived certificate in memory just for local HTTPS tests.
function localHttps() {
  const pem = execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1',
    '-keyout', '-', '-out', '-',
  ], { stdio: ['ignore', 'pipe', 'ignore'] });
  return createSecureServer({ cert: pem, key: pem });
}

export function localServer(handler, https = false) {
  const server = https ? localHttps() : createServer();
  return server.on('request', async (req, res) => {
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
  });
}
