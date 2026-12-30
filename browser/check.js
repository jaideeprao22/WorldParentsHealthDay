(() => {
  'use strict';

  // No persistent storage, requests, URL state or form submissions on this page.
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const on = (selector, action) => all(selector).forEach(node => node.addEventListener('click', action));
  const make = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const questions = all('.question');
  const topics = questions.map(q => q.querySelector('.kicker').textContent);
  const answers = Array(questions.length).fill(null);
  const labels = { fine: 'Fine', due: 'Needs a check', skip: 'Skipped' };
  const medicines = $('#medicine-rows');
  const date = $('#january');
  const plan = $('#plan-note');
  const status = $('#summary-status');
  const privateStatus = $('#private-share-status');
  let current = 0;
  let editing = false;
  let screen = 'before';
  let returnTo = 'before';
  let fileUrl;

  const note = i => $('#notes-' + i).value.trim();
  const dateText = () => date.value ? date.selectedOptions[0].textContent : 'To be decided';
  const medicineList = () => all('.med-row')
    .map(row => [...row.querySelectorAll('input')].map(input => input.value.trim()))
    .filter(row => row.some(Boolean));

  function show(id) {
    screen = id;
    all('.check-screen').forEach(panel => { panel.hidden = panel.id !== id; });
    document.body.dataset.screen = id;
    const h = $('#' + id + ' h1');
    (id === 'question' ? questions[current].querySelector('h1') : h).focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function ask(index) {
    current = index;
    questions.forEach((node, i) => { node.hidden = i !== index; });
    $('#position').textContent = 'Question ' + (index + 1) + ' of ' + questions.length;
    $('#progress').value = index + 1;
    $('#return-summary').hidden = !editing;
    all('[data-answer]').forEach(button => button.setAttribute('aria-pressed', String(answers[index] === button.dataset.answer)));
    show('question');
  }
  on('#begin', () => { editing = false; ask(0); });
  on('#previous', () => {
    if (editing) summary();
    else if (current > 0) ask(current - 1);
    else show('before');
  });
  on('[data-answer]', event => {
    answers[current] = event.currentTarget.dataset.answer;
    if (editing || current === questions.length - 1) summary();
    else ask(current + 1);
  });
  on('#return-summary', summary);
  on('[data-dialog]', event => {
    privateStatus.textContent = '';
    $('#' + event.currentTarget.dataset.dialog).showModal();
  });

  function summary() {
    editing = false;
    status.textContent = '';
    const due = $('#due');
    const review = $('#review');
    due.replaceChildren();
    review.replaceChildren();
    topics.forEach((topic, i) => {
      if (answers[i] === 'due') due.append(make('li', topic));
      const row = make('div', '');
      const content = make('div', '');
      content.append(make('strong', topic), make('span', labels[answers[i]]));
      if (note(i)) content.append(make('p', note(i)));
      const edit = make('button', 'Edit');
      edit.type = 'button';
      edit.setAttribute('aria-label', 'Edit ' + topic);
      edit.className = 'text-button';
      edit.addEventListener('click', () => { editing = true; ask(i); });
      row.append(content, edit);
      review.append(row);
    });
    $('#no-due').hidden = due.childElementCount > 0;
    const total = medicineList().length;
    $('#med-label').textContent = 'Medicine list' + (total ? ' (' + total + ')' : '');
    show('summary');
  }

  function renumber() {
    all('.med-row').forEach((row, i) => {
      row.querySelector('legend').textContent = 'Medicine ' + (i + 1);
      row.querySelector('button').setAttribute('aria-label', 'Remove medicine ' + (i + 1));
    });
  }
  function addRow(focus) {
    medicines.append($('#med-template').content.cloneNode(true));
    const row = medicines.lastElementChild;
    row.querySelector('button').addEventListener('click', () => {
      const neighbor = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      renumber();
      (neighbor?.querySelector('input') || $('#add-med')).focus();
    });
    renumber();
    if (focus) row.querySelector('input').focus();
  }
  on('[data-medicines]', () => {
    returnTo = screen;
    if (!medicines.firstChild) addRow(false);
    show('medicines');
  });
  on('#add-med', () => addRow(true));
  on('[data-return]', () => {
    if (returnTo === 'summary') summary();
    else show(returnTo);
  });

  function asText() {
    const marked = topics.filter((_, i) => answers[i] === 'due');
    const lines = [
      'My ten-minute check',
      'Needs a check — ' + (marked.join(', ') || 'None marked'),
      'January date — ' + dateText(),
    ];
    if (plan.value.trim()) lines.push('To arrange — ' + plan.value.trim());
    lines.push('', 'Answers and notes');
    topics.forEach((topic, i) => lines.push(topic + ' — ' + labels[answers[i]] + (note(i) ? ' — ' + note(i) : '')));
    const rows = medicineList();
    if (rows.length) {
      lines.push('', 'Medicine list', 'Name / Amount / Time of day / What it is for');
      rows.forEach(row => lines.push(row.map(cell => cell || '—').join(' / ')));
      lines.push('Never stop a prescribed medicine without asking the doctor.');
    }
    lines.push('', 'This site is for information. A doctor’s advice comes first.');
    return lines.join('\n');
  }
  async function copySummary() {
    try {
      await navigator.clipboard.writeText(asText());
      status.textContent = 'Summary copied. Keep it private.';
      return true;
    } catch {
      if ($('#consent').open) $('#consent').close();
      $('#manual-text').value = asText();
      $('#manual-copy').showModal();
      $('#manual-text').select();
      return false;
    }
  }
  on('#copy', copySummary);
  $('#manual-copy').addEventListener('close', () => { $('#manual-text').value = ''; });

  // Never put medical text in an external URL. Use the OS share sheet or user paste.
  const native = typeof navigator.share === 'function';
  $('#share-instruction').textContent = native
    ? 'Choose WhatsApp in your device’s share menu. You can cancel before sending.'
    : 'We’ll copy the summary to your clipboard. Open WhatsApp, then choose a chat and paste it yourself.';
  $('#confirm-share').textContent = native ? 'Choose WhatsApp' : 'Copy for WhatsApp';
  on('#confirm-share', async () => {
    if (native) {
      try {
        await navigator.share({ text: asText() });
        $('#consent').close();
      } catch (error) {
        if (error.name !== 'AbortError') privateStatus.textContent = 'Sharing is unavailable. Use Copy and paste into WhatsApp.';
      }
    } else if (await copySummary()) {
      const link = make('a', 'Open WhatsApp');
      link.href = 'https://web.whatsapp.com/';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      privateStatus.replaceChildren('Summary copied. ', link);
      link.focus();
    }
  });

  function fillTable(selector, rows) {
    const table = $(selector);
    table.replaceChildren();
    rows.forEach(cells => {
      const row = make('tr', '');
      cells.forEach(cell => row.append(make('td', cell)));
      table.append(row);
    });
  }
  function preparePrint() {
    if (screen === 'medicines') {
      const rows = medicineList();
      while (rows.length < 8) rows.push(['', '', '', '']);
      fillTable('#print-rows', rows);
    } else if (screen === 'summary') {
      const marked = topics.filter((_, i) => answers[i] === 'due');
      const block = $('#print-plan');
      const size = topics.reduce((total, _, i) => total + note(i).length, plan.value.length);
      $('.summary-paper').classList.toggle('compact', size > 760);
      block.replaceChildren(
        make('p', 'Needs a check — ' + (marked.join(', ') || 'None marked')),
        make('p', 'January date — ' + dateText()),
        make('p', 'To arrange — ' + (plan.value.trim() || '_______________________________'))
      );
      fillTable('#print-answers', topics.map((topic, i) => [topic, labels[answers[i]], note(i)]));
    }
  }
  window.addEventListener('beforeprint', preparePrint);
  on('#print-summary, #print-meds', () => { preparePrint(); window.print(); });

  function revokeFile() {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = null;
  }
  const stamp = value => value.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  on('#calendar', () => {
    if (!date.value) {
      status.textContent = 'Choose a January date first.';
      date.focus();
      return;
    }
    // DATE fields make an all-day event that cannot move a day across time zones.
    const next = new Date(date.value + 'T00:00:00Z');
    next.setUTCDate(next.getUTCDate() + 1);
    const event = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WPHD//Reminder 1.0//EN',
      'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + crypto.randomUUID() + '@wphd',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART;VALUE=DATE:' + date.value.replaceAll('-', ''),
      'DTEND;VALUE=DATE:' + stamp(next).slice(0, 8),
      'SUMMARY:Time together', 'CLASS:PRIVATE', 'TRANSP:TRANSPARENT',
      'END:VEVENT', 'END:VCALENDAR', '',
    ].join('\r\n');
    revokeFile();
    fileUrl = URL.createObjectURL(new Blob([event], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = 'time-together.ics';
    document.body.append(a);
    a.click();
    a.remove();
    status.textContent = 'Open time-together.ics in your calendar. The file contains no health details.';
  });

  function clear() {
    answers.fill(null);
    current = 0;
    editing = false;
    returnTo = 'before';
    all('textarea, input').forEach(input => { input.value = ''; });
    all('dialog[open]').forEach(d => d.close());
    all('[data-answer]').forEach(button => button.removeAttribute('aria-pressed'));
    date.selectedIndex = 0;
    medicines.replaceChildren();
    all('#due, #review, #print-plan, #print-answers, #print-rows, .status').forEach(el => el.replaceChildren());
    $('#med-label').textContent = 'Medicine list';
    revokeFile();
    show('before');
  }
  on('#confirm-erase', clear);
  // Keep the browser's back/forward cache from showing someone else's answers.
  window.addEventListener('pagehide', clear);
})();
