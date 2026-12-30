import qrcode from 'qrcode-generator';
import { checklist } from './home.js';
import { icon } from './icons.js';
import { escape, founder, info, line, page, printButton, title } from './layout.js';

const sheets = {
  student: {
    name: 'Student take-home list', symbol: 'list',
    intro: 'Give each student a copy of the eight questions to take home.',
  },
  clinic: {
    name: 'Clinic poster', symbol: 'heart',
    intro: 'Set aside an hour for older people and their families to check blood pressure and go over medicines.',
    heading: 'Bring your medicine list',
    action: 'Write down what you take, how much, when you take it and what it’s for. Include syrups, herbal products and supplements.',
    reminder: 'Never stop a prescribed medicine without asking the doctor.',
  },
  workplace: {
    name: 'Workplace notice', symbol: 'phone',
    intro: 'Give everyone fifteen minutes to call home.',
    heading: 'Take a break to call home',
    action: 'Call the person who raised you. It might be a parent, grandparent, aunt, older sibling or neighbour. Ask if they would like to talk.',
    reminder: 'Keep the conversation private. Leave personal details out of anything you share.',
  },
};

export const sheetKinds = Object.keys(sheets);

export function sheetList() {
  return `<section class="materials" id="sheets" aria-labelledby="sheets-heading">
    <p class="kicker">Free to print</p>
    <h2 id="sheets-heading">A4 sheets for your group</h2>
    <p>Choose a sheet to print or save as a PDF.</p>
    <div class="material-list">
      ${Object.entries(sheets).map(([key, { name, intro, symbol }]) => `
        <a class="material" href="/join/${key}">
          <span class="step-symbol">${icon(symbol)}</span>
          <span><strong>${name}</strong><span>${intro}</span></span>${icon('arrow')}
        </a>`).join('')}
    </div>
    <p>Neighbours and local groups can visit older people who live alone. Ask first if they would like company.</p>
  </section>`;
}

export function groupInvite() {
  return `<section class="paper-band">
    <div class="wrap section group-invite">
      <div><p class="kicker">${icon('people')}For groups</p>
        <h2>At school, at work or in your neighbourhood</h2>
        <p>Take part on 31 December or the last working day before it. Print a sheet for your group or share what you did.</p>
        <a class="button primary" href="/join">Join as a group ${icon('arrow')}</a>
      </div>
      <div class="compact-materials">${Object.entries(sheets).map(([key, data]) => `
        <a href="/join/${key}">${icon('print')}${data.name}${icon('arrow')}</a>`).join('')}</div>
    </div>
  </section>`;
}

function poster(ctx, kind) {
  const { heading, action, reminder } = sheets[kind];
  const check = ctx.site + '/check';
  const qr = qrcode(0, 'M');
  qr.addData(check);
  qr.make();
  return `<article class="sheet poster">
    <div class="sheet-brand"><img src="/assets/mark.svg" alt="" width="46" height="44"><strong>${title}</strong><span>31 December</span></div>
    <div class="poster-image">
      <img src="/assets/parents-small.webp" width="900" height="600" alt="An older couple laughing together">
      <h2>${line}</h2>
    </div>
    <div class="poster-call">
      <h3>${heading}</h3>
      <p>${action}</p><p><strong>${reminder}</strong></p>
    </div>
    <ol class="poster-steps">
      <li><b>1</b>Spend ten minutes together, in person or on the phone.</li>
      <li><b>2</b>Ask eight questions and listen to what matters to them.</li>
      <li><b>3</b>Pick one check that’s due and choose a date in January.</li>
    </ol>
    <div class="poster-bottom">
      <span class="qr" aria-hidden="true">${qr.createSvgTag({ scalable: true })}</span>
      <div><strong>Open the ten-minute check</strong>
        <p>Scan the code or visit<br><a href="${check}">${escape(check.slice(8))}</a></p></div>
    </div>
    <p class="credit">${info} <br>${founder} · CC BY 4.0</p>
  </article>`;
}

export function sheetPage(ctx, kind) {
  const { name } = sheets[kind];
  return page(ctx, {
    kind: 'sheet-page', name, sheet: 'groups', hideNav: true,
    content: `<main class="wrap" id="main">
      <div class="no-print sheet-toolbar">
        <a href="/join#sheets" class="text-button">${icon('back')}All sheets</a>
        <h1>${name}</h1>
        ${printButton('Print A4 sheet', 'button primary')}
      </div>
      ${kind === 'student' ? checklist(ctx) : poster(ctx, kind)}
    </main>`,
  });
}
