// Typeset the public invitation at the image size used by social previews.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { title, line } from '../server/layout.js';

async function asset(file, mime) {
  const bytes = await readFile(new URL('../public/assets/' + file, import.meta.url));
  return 'data:' + mime + ';base64,' + bytes.toString('base64');
}
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<html lang="en"><meta charset="utf-8"><title>${title}</title>
    <style>
      @font-face { font-family:Figtree; font-weight:300 900; src:url(${await asset('figtree.woff2','font/woff2')}) }
      body { margin:0; font-family:Figtree; background:#f8f7eb; color:#113e36; }
      .photo { position:absolute; inset:0 0 0 300px; background:linear-gradient(90deg,#f8f7eb 0%,#f8f7ebd6 17%,#f8f7eb00 42%),url(${await asset('parents.webp','image/webp')}) 58% center/cover; }
      main { position:relative; margin:0 0 0 64px; height:630px; display:flex; justify-content:center; flex-direction:column; align-items:flex-start; }
      img { width:76px; margin-bottom:38px; }
      div { font-weight:700; font-size:21px; text-transform:uppercase; letter-spacing:2px; }
      h1 { font-size:82px; font-weight:590; line-height:1; letter-spacing:-4px; margin:20px 0 30px; }
      p { font-size:31px; font-weight:490; color:#294c41; letter-spacing:-.75px; margin:0; line-height:1.25; }
    </style>
    <aside class="photo"></aside><main><img alt="" src="${await asset('mark.svg','image/svg+xml')}">
      <div>31 December · Every year</div><h1>World Parents’<br>Health Day</h1><p>${line.replace(', ', ',<br>')}</p>
    </main></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'public/assets/share.jpg', quality: 90 });
} finally {
  await browser.close();
}
