import { icon } from './icons.js';
import { page, portrait, founder, line, info, printButton, sheetBrand, title, heroWords, motionControls } from './layout.js';
import { questions, refs, sourceList, urgent } from './health.js';

const steps = [
  ['phone', 'Make time to talk', 'Call or sit with the person who raised you. Ask if they feel like talking about their health.'],
  ['chat', 'Ask eight questions', 'Listen to what matters to them. Write down anything they want to ask a doctor.'],
  ['calendar', 'Choose a January date', 'Pick one check that’s due and find a day that works for them. The decision is theirs.'],
];

export function declaration(live) {
  return live ? '<a href="https://doi.org/10.5281/zenodo.25782038" rel="external noreferrer">Founding declaration · DOI 10.5281/zenodo.25782038 ' + icon('away') + '</a>'
    : 'Founding declaration: published on 31 December 2026';
}

export function home(ctx, { totals = '', groups = '', live = false } = {}) {
  const start = `<a class="button primary start-check" href="/check">Start the check ${icon('arrow')}</a>`;
  const content = `
    <main id="main">
      <section class="hero" aria-labelledby="hero-title">
        ${portrait()}
        <div class="wrap hero-inner">
          <div class="hero-copy">
            <p class="eyebrow">${icon('calendar')}<span>31 December <b aria-hidden="true">·</b> Every year</span></p>
            <h1 id="hero-title" aria-label="${title}">${heroWords}<svg class="drawn-heart" aria-hidden="true" viewBox="0 0 91 85" fill="none"><path d="M37 74C21 57 3 38 7 20 11 1 34 3 41 30 49 9 69 1 78 11 93 28 59 58 33 78M35 75q17-12 29-28" stroke="currentColor" stroke-width="5.3" stroke-linecap="round" stroke-linejoin="round"/></svg></h1>
            <p class="tagline">${line.replace(', ', ', <br>')}</p>
            <div class="actions">${start}${printButton()}</div>
          </div>
          <div class="hero-tools">
            <a class="how-link" href="#how"><span>${icon('down')}</span>How it works</a>
            ${motionControls()}
          </div>
          <div class="quick-facts glass" aria-label="The check at a glance">
            <div>${icon('time')}<span><strong>10</strong> minutes</span></div>
            <div>${icon('chat')}<span><strong>8</strong> questions</span></div>
            <div>${icon('calendar')}<span><strong>1</strong> date in January</span></div>
          </div>
        </div>
      </section>
      <section id="how" class="wrap section steps" aria-labelledby="how-heading">
        <p class="kicker">How it works</p>
        <h2 id="how-heading">Ten minutes together</h2>
        <ol>${steps.map(([symbol,heading,description], index) => `<li>
          <div class="step-symbol">${icon(symbol)}</div>
          <div><h3>${index + 1}. ${heading}</h3><p>${description}</p></div>
        </li>`).join('')}</ol>
      </section>
      <section class="paper-band" id="questions" aria-labelledby="list-heading">
        <div class="wrap section question-area">
          <div class="question-aside">
            <p class="kicker">The ten-minute check</p>
            <h2 id="list-heading">Eight questions to ask at home</h2>
            <p>Open a topic to read it together, or start the guided check. You can skip any question.</p>
            <div class="actions">${start}${printButton()}</div>
            <p class="small privacy-note">${icon('shield')}Your answers stay on this device.</p>
          </div>
          <div class="topics">
            ${questions.map(({topic,ask,advice,refs: ids}, i) => `<details>
              <summary><span class="topic-number">0${i + 1}</span>${topic}${icon('plus')}</summary>
              <div class="topic-body"><h3>${ask}</h3><p>${advice}${refs(ids)}</p></div>
            </details>`).join('')}
          </div>
        </div>
      </section>
      <div class="wrap section safety">${urgent({ citations: true })}</div>
      ${totals}
      ${groups}
      <section class="wrap section about" id="about" aria-labelledby="about-heading">
        <div>
          <p class="kicker">About the day</p>
          <h2 id="about-heading">Why 31 December?</h2>
          <p>Many families are already making calls and plans on the last day of the year. It’s a chance to ask how someone is feeling and set a date for January.</p>
          <p>The person who raised you might be a parent, a grandparent, an aunt, an older sibling, a foster parent or a neighbour. If they have died, you can honour them by spending time with another older person.</p>
          <p>World Parents’ Health Day began on 31 December 2026. It is an independent initiative, open to everyone, in every country. The United Nations observes Global Day of Parents on 1 June.${refs([20])}</p>
          <p class="distinction"><strong>The World’s First Global Awareness Day for Parents’ Health</strong> <span>(to our knowledge, December 2026)</span></p>
        </div>
        <div class="origin">
          <h3>How it began</h3>
          <p>For his MD thesis, ${founder} visited 328 people aged 60 or older in one rural area of Telangana. On the Mini Nutritional Assessment, 21.6% were malnourished, 42.7% were at risk and 35.7% had normal nutritional status. These figures describe that survey alone.${refs([1])}</p>
          <p>Some concerns are easy to miss. About 44 in 100 adults with high blood pressure are unaware of it. Type 2 diabetes can go unnoticed for years.${refs([2, 3])}</p>
          <div class="byline">
            <strong>Founded by <a href="https://jaideeprao.com/">${founder}</a></strong><br>
            MBBS, MD Community Medicine<br>
            Assistant Professor, Community Medicine, MNR Medical College &amp; Hospital, Sangareddy, Telangana, India<br>
            Director, Clinoble Innovations, Hyderabad
            <div class="text-links"><a href="https://jaideeprao.com/research.html">Research ${icon('away')}</a>
            <a href="https://orcid.org/0009-0003-7421-8280">ORCID ${icon('away')}</a></div>
          </div>
        </div>
        <div class="citation-label">${declaration(live)}</div>
        ${sourceList()}
      </section>
    </main>
    <div class="print-only">${checklist(ctx)}</div>`;
  return page(ctx, { content, kind: 'home', sheet: 'motion', js: ['motion'], description: line + ' Ask eight questions in ten minutes and choose a January date for a check that’s due.' });
}

export function checklist(ctx) {
  return `<article class="sheet checklist">
    ${sheetBrand()}
    <h2>The ten-minute check</h2>
    <p>Ask if they would like to talk. Let them choose what to do. ${info}</p>
    ${urgent({print:true})}
    <ol>${questions.map(({topic,ask,advice,refs}, i) => `<li><span class="box"></span><div><b>${i + 1}. ${topic}</b> · ${ask}
      <p>${advice} [${refs.join(', ')}]</p></div></li>`).join('')}</ol>
    <p class="blank-line">One check to arrange ________________________ January date _______________</p>
    <p class="credit">${founder} · CC BY 4.0 · Sources at ${ctx.site}/#sources</p>
  </article>`;
}

export function privacy(ctx) {
  return page(ctx, { name: 'Privacy', kind: 'privacy', content: `
    <main class="inner narrow wrap" id="main">
      <p class="kicker">Your information</p>
      <h1>Privacy</h1>
      <h2>When you use the check</h2>
      <p>Your answers, notes, medicine list and January date stay in the open page on your device. This site never receives them. Use <strong>Clear everything</strong> to erase them or close the tab.</p>
      <p>If you print, copy or save a file, that copy is yours to look after. Your calendar or clipboard may sync with your other devices. The reminder contains no health details. Only share the summary with someone you trust.</p>
      ${ctx.count ? `<h2>When you add to the count</h2>
      <p>We save the country you choose, the year, the kind of check-in, the time and your optional relationship to the person. A random cookie helps us count each browser once per action per year. The public sees totals by country and year.</p>` : ''}
      ${ctx.groups ? `<h2>When a group takes part</h2>
      <p>We store the group name and type, town, country, activity, year, approximate number of participants and permission to publish. The founder reviews it before it is shared here. Leave out personal names, contact details, photographs and health information.</p>
      <p>To remove a post, use the <a href="https://jaideeprao.com/contact.html">contact page at jaideeprao.com</a>. Include the group name, town and year so we can find it.</p>` : ''}
      <h2>Keeping the site safe</h2>
      <p>We use no advertising, analytics or tracking pixels. The site uses a short-lived code to limit repeated attempts. It does not save readable IP addresses. Our hosting provider handles network requests to deliver and protect the site.</p>
      <p>Links to other sites open only when you choose them. Those services have their own privacy rules.</p>
      <p><strong>${info}</strong></p>
    </main>` });
}
