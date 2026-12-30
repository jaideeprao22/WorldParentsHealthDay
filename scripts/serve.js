import { localServer } from './local-server.js';
import { createApp } from '../server/app.js';
import { LAUNCH } from '../server/time.js';

const preview = process.argv.includes('--preview');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';

// Only used by this local server. Vercel imports api/index.js directly.
const previewOffset = Math.max(0, LAUNCH - Date.now());
const handler = createApp(preview ? {
  clock: () => Date.now() + previewOffset,
  env: { SITE_URL: process.env.SITE_URL },
  query: (await (await import('./temporary-db.js')).temporaryDatabase()).send,
} : {});
localServer(handler, preview && process.argv.includes('--https')).listen(port, host, () => console.log('Site listening on port ' + port + (preview ? ' (local preview)' : '')));
