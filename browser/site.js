(() => {
  const find = selector => document.querySelector(selector);
  const on = (selector, type, handler) => document.querySelectorAll(selector).forEach(el => el.addEventListener(type, handler));
  const menu = find('.menu-control');
  function setMenu(open) {
    if (!menu) return;
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    find('.navbar').classList.toggle('open', open);
    // The links precede the menu button in the desktop reading order.
    if (open) find('#nav a').focus({ preventScroll: true });
  }
  on('.menu-control', 'click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  on('#nav a', 'click', () => setMenu(false));
  function closeOutside(event) {
    if (menu?.getAttribute('aria-expanded') === 'true' && !event.target.closest('.navbar')) setMenu(false);
  }
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  on('[data-print]', 'click', () => window.print());
  on('[data-close]', 'click', event => event.currentTarget.closest('dialog').close());
  on('dialog', 'click', event => {
    if (event.target !== event.currentTarget) return;
    const { left, top, right, bottom } = event.target.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) event.target.close();
  });
  on('a[href^="#source-"]', 'click', () => { find('#sources').open = true; });
  if (location.hash.startsWith('#source-') && find('#sources')) find('#sources').open = true;

  const share = find('#share-day');
  if (!share) return;
  const status = find('#share-status');
  on('[data-share]', 'click', () => {
    setMenu(false);
    status.textContent = '';
    share.showModal();
    share.querySelector('img').loading = 'eager';
  });
  on('[data-copy-link]', 'click', async event => {
    const link = event.currentTarget.dataset.copyLink;
    try {
      await navigator.clipboard.writeText(link);
      status.textContent = 'Link copied.';
    } catch {
      status.textContent = 'Copy this link — ' + link;
    }
  });
  on('[data-download-card]', 'click', async () => {
    const photo = share.querySelector('img');
    try {
      await photo.decode();
      await document.fonts.ready;
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 706;
      const paint = canvas.getContext('2d');
      paint.drawImage(photo, 0, 0, 1200, 630);
      paint.fillStyle = '#104e42';
      paint.fillRect(0, 630, 1200, 76);
      paint.font = '600 30px Figtree, sans-serif';
      paint.textAlign = 'center';
      paint.fillStyle = 'white';
      paint.fillText(share.querySelector('.share-card span').textContent, 600, 678, 1140);
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'world-parents-health-day.png';
      link.click();
      status.textContent = 'Your sharing card is ready.';
    } catch {
      status.textContent = 'The card could not load. Please try again later.';
    }
  });
})();
