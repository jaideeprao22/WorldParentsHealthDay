import { icon } from './icons.js';
import { brand, dialog, page, info, title, sheetBrand, founder } from './layout.js';
import { questions, urgent } from './health.js';

export function check(ctx) {
  const year = ctx.season.januaryYear;
  const fields = ['Medicine name', 'Amount', 'Time of day', 'What it is for'];
  const content = `
  <header class="check-top wrap">
    ${brand}
    <button type="button" class="urgent-trigger" data-dialog="hospital">${icon('alert')}<span>Emergency help</span></button>
  </header>
  <main id="main" class="check-main wrap" autocomplete="off" spellcheck="false">
    <div class="check-notice">
      <p>${icon('shield')}<span>Your answers stay on this device. Closing or reloading this page clears them.</span></p>
      <button type="button" class="text-button" data-dialog="erase">Clear everything</button>
    </div>
    <section class="check-screen first" id="before">
      <p class="kicker">Before you start</p>
      <h1 tabindex="-1">The ten-minute check</h1>
      <p>Ask if they would like to talk. Read the eight questions together and let them decide what to do. ${info}</p>
      ${urgent()}
      <div class="actions">
        <button type="button" id="begin" class="button primary">Begin the check ${icon('arrow')}</button>
        <button type="button" data-medicines class="button outline">${icon('pill')}Medicine list</button>
      </div>
      <noscript><p>For the guided check, turn on JavaScript. You can also <a href="/#questions">read and print the list</a>.</p></noscript>
    </section>
    <section class="check-screen" id="question" hidden>
      <div class="progress-label">
        <button type="button" class="text-button" id="previous">${icon('back')}Back</button>
        <span id="position"></span>
      </div>
      <progress id="progress" max="8" value="1" aria-label="Question number"></progress>
      ${questions.map(({ topic, ask, advice }, i) => `
        <article class="question" data-index="${i}" hidden>
          <p class="kicker">${topic}</p>
          <h1 tabindex="-1" aria-describedby="position">${ask}</h1>
          <p class="advice">${advice}</p>
          ${i === 5 ? `<button type="button" data-medicines class="button outline">${icon('pill')}Open medicine list</button>` : ''}
          <label for="notes-${i}">Notes <span>(optional)</span></label>
          <textarea id="notes-${i}" maxlength="150" rows="2" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>
        </article>`).join('')}
      <div class="answers" aria-label="Choose an answer" role="group">
        <button type="button" class="button primary" data-answer="fine">${icon('check')}Fine</button>
        <button type="button" class="button warm" data-answer="due">${icon('calendar')}Needs a check</button>
        <button type="button" class="button outline" data-answer="skip">Skip ${icon('arrow')}</button>
      </div>
      <button class="text-button" type="button" id="return-summary" hidden>Back to summary</button>
    </section>
    <section class="check-screen" id="summary" hidden>
      <p class="kicker">Your summary</p>
      <h1 tabindex="-1">What needs a check?</h1>
      <p id="no-due">You haven’t marked anything as needing a check.</p>
      <ul class="due-list" id="due"></ul>
      <div class="plan">
        <label for="january">Choose one date in January ${year}</label>
        <select id="january">
          <option value="">Choose a day</option>
          ${Array.from({ length: 31 }, (_, i) => {
            const date = new Date(Date.UTC(year, 0, i + 1));
            const value = date.toISOString().slice(0, 10);
            const name = date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
            return `<option value="${value}">${name}</option>`;
          }).join('')}
        </select>
        <label for="plan-note">One check to arrange <span>(optional)</span></label>
        <textarea id="plan-note" maxlength="180" autocomplete="off" rows="2" spellcheck="false"></textarea>
      </div>
      <h2>Answers and notes</h2>
      <div id="review"></div>
      <button class="button outline" type="button" data-medicines>${icon('pill')}<span id="med-label">Medicine list</span></button>
      <div class="summary-actions">
        <button type="button" class="button primary" id="print-summary">${icon('print')}Print</button>
        <button type="button" class="button outline" id="copy">${icon('copy')}Copy</button>
        <button type="button" class="button outline" data-dialog="consent">${icon('share')}Share on WhatsApp</button>
        <button type="button" class="button outline" id="calendar">${icon('calendar')}Add to calendar</button>
      </div>
      <p id="summary-status" role="status" class="status"></p>
      <details class="calendar-help">
        <summary>Using the calendar file ${icon('plus')}</summary>
        <p>Choose a date and tap Add to calendar. Open the .ics file in your calendar app on iPhone or Android. If your app cannot open it, import the file in Google Calendar on a computer under Settings → Import &amp; export → Import. The event is called “Time together”.</p>
      </details>
      <p class="small">Print the medicine list separately from the Medicine list button. ${info}</p>
    </section>
    <section class="check-screen" id="medicines" hidden>
      <button type="button" class="text-button" data-return>${icon('back')}Back</button>
      <h1 tabindex="-1">Medicine list</h1>
      <p>Include syrups, herbal products and supplements. Take this list to every visit.</p>
      <p class="med-warning"><strong>Never stop a prescribed medicine without asking the doctor.</strong></p>
      <div id="medicine-rows"></div>
      <template id="med-template">
        <fieldset class="med-row"><legend></legend>
          ${fields.map(f => `<label>${f}<input type="text" autocomplete="off" maxlength="80" spellcheck="false" autocorrect="off"></label>`).join('')}
          <button class="text-button" type="button" data-remove>${icon('bin')}Remove</button>
        </fieldset>
      </template>
      <button class="text-button" type="button" id="add-med">${icon('plus')}Add a medicine</button>
      <div class="actions">
        <button type="button" class="button primary" data-return>Done ${icon('check')}</button>
        <button type="button" class="button outline" id="print-meds">${icon('print')}Print medicine list</button>
      </div>
    </section>
  </main>
  ${dialog('hospital', 'Emergency help', urgent())}
  ${dialog('erase', 'Clear everything?', `<p>This will erase your answers, notes, January date and medicine list from this page. You can’t undo this.</p>
    <div class="actions"><button type="button" class="button outline" data-close>Keep my answers</button>
    <button type="button" id="confirm-erase" class="button danger">Clear everything</button></div>`)}
  ${dialog('consent', 'Share health details?', `<p><strong>This message will contain private health details.</strong> It includes the answers, notes, date and any medicines you entered. Get permission first and check who will receive it.</p>
    <p id="share-instruction"></p>
    <div class="actions"><button type="button" class="button outline" data-close>Cancel</button>
    <button type="button" class="button primary" id="confirm-share">Continue</button></div>
    <p id="private-share-status" role="status" class="status"></p>`)}
  ${dialog('manual-copy', 'Copy the summary', `<label for="manual-text">Select and copy this text on your device.</label><textarea id="manual-text" readonly rows="10" autocomplete="off"></textarea>`)}
  <section class="print-only summary-paper">
    <p>${title} · ${ctx.site.replace('https://','')}</p>
    <h1>My ten-minute check</h1>
    <div id="print-plan"></div>
    <table><thead><tr><th scope="col">Topic</th><th scope="col">Answer</th><th scope="col">Notes</th></tr></thead><tbody id="print-answers"></tbody></table>
    <p>${info}</p>
  </section>
  <section class="print-only meds-paper">
    ${sheetBrand()}<h1>Medicine list</h1>
    <p>Take this list to every visit. <strong>Never stop a prescribed medicine without asking the doctor.</strong></p>
    <table><thead><tr>${fields.map(f => `<th scope="col">${f}</th>`).join('')}</tr></thead><tbody id="print-rows"></tbody></table>
    <div class="doctor-space"><h2>Doctor’s notes</h2><div></div><div></div><div></div><div></div><div></div><div></div></div>
    <p class="med-credit">${info} <br>Page text © ${founder} · CC BY 4.0</p>
  </section>`;
  return page(ctx, { name: 'The ten-minute check', kind: 'check', content, js: ['check'], sheet: 'check', hideNav: true, description: 'Eight questions to ask together. Your answers stay on your device.' });
}
