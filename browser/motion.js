(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const hero = one('.hero');
  const photo = one('.portrait picture');
  const image = photo.querySelector('img');
  const controls = one('.motion-controls');
  const toggle = one('[data-motion]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!Element.prototype.animate || !controls) return;

  const settle = 'cubic-bezier(.17,.7,.2,1)';
  const bloom = 'cubic-bezier(.52,.03,.26,1)';
  const intro = new Set();
  const loops = [];
  let enabled = !reduce.matches;
  let inView = true;
  let pending = true;

  // Every animation releases its styles. A cancelled intro always exposes the finished page.
  function move(node, frames, duration, delay = 0, easing = settle) {
    if (!node || node.getClientRects().length === 0) return;
    const animation = node.animate(frames, { duration, delay, easing, fill: 'backwards' });
    intro.add(animation);
    animation.onfinish = animation.oncancel = () => intro.delete(animation);
  }
  function finish() {
    pending = false;
    image.removeEventListener('load', showPhoto);
    for (const animation of intro) animation.cancel();
    intro.clear();
  }
  function enter(selector, from, duration, start, interval = 0) {
    all(selector).forEach((element, index) => {
      move(element, [{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1 }],
        duration, start + index * interval);
    });
  }

  // Anchor the aperture to the faces in the source photograph. Account for the
  // part cropped out by object-fit on landscape, portrait and narrow displays.
  function revealPhoto() {
    const w = photo.clientWidth, h = photo.clientHeight;
    if (!w || !h) return;
    const [x, y] = getComputedStyle(image).objectPosition.split(' ').map(n => parseFloat(n) / 100);
    const scaled = Math.max(w, h * 1.5);
    const sideBySide = photo.getBoundingClientRect().left > 1;
    const width = Math.min(scaled * .68, w * (sideBySide ? .605 : .917), h * (sideBySide ? .95 : 1.06));
    const height = width * .88;
    const cx = Math.min(w - width * .54, scaled * .647 - (scaled - w) * x);
    const cy = Math.min(h - height * .53, scaled * .32 - (scaled / 1.5 - h) * y);
    const path = amount => {
      const point = (a, b) => (cx + width * a * amount).toFixed(2) + ' ' + (cy + height * b * amount).toFixed(2);
      return 'M' + point(0,.5)
        + ' C' + point(-.11,.39) + ' ' + point(-.5,.13) + ' ' + point(-.5,-.19)
        + ' C' + point(-.5,-.49) + ' ' + point(-.18,-.61) + ' ' + point(0,-.34)
        + ' C' + point(.16,-.6) + ' ' + point(.5,-.51) + ' ' + point(.5,-.19)
        + ' C' + point(.5,.11) + ' ' + point(.16,.37) + ' ' + point(0,.5) + ' Z';
    };
    if (!CSS.supports('clip-path', 'path("M0 0L1 1Z")')) {
      move(photo, [{ clipPath: 'circle(5% at 63% 45%)' }, { clipPath: 'circle(105% at 63% 45%)' }], 1650, 0, bloom);
      return;
    }
    const outline = one('.portrait-outline path');
    outline.setAttribute('d', path(1));
    outline.style.transformOrigin = cx + 'px ' + cy + 'px';
    const wide = Math.max(w / width, h / height) * 4;
    const stages = [[0,.11,settle],[.31,.96,'ease-out'],[.53,1,'ease-in'],[.82,1.64,'ease-in'],[1,wide,'linear']];
    move(photo, stages.map(([offset,scale,easing]) => ({
      offset, clipPath: 'path("' + path(scale) + '")', easing,
    })), 2160, 0, 'linear');
    move(outline, stages.map(([offset,scale,easing]) => ({
      offset, transform: 'scale(' + (scale * 1.036) + ')', easing,
    })), 2160, 0, 'linear');
    move(one('.portrait-outline'), [
      { opacity: 0, strokeDasharray: '1', strokeDashoffset: 1 },
      { opacity: .93, strokeDasharray: '1', strokeDashoffset: .83, offset: .22 },
      { opacity: .87, strokeDasharray: '1', strokeDashoffset: 0, offset: .78 },
      { opacity: 0, strokeDasharray: '1', strokeDashoffset: 0 },
    ], 1450, 0, 'linear');
  }

  function showPhoto() {
    if (document.hidden || !inView) return;
    try {
      revealPhoto();
      move(one('.garden'), [{ opacity: 0 }, { opacity: 1 }], 670, 1420);
    } catch {
      finish();
    }
  }

  function playIntro() {
    finish();
    try {
      // Let the text appear immediately, even if a slow connection delays the photo.
      if (image.complete) showPhoto();
      else image.addEventListener('load', showPhoto, { once: true });
      enter('.launch-mark, .navbar .brand', 'rotate(-12deg) scale(.65)', 750, 55);
      enter('.eyebrow', 'translateX(-2.5rem)', 720, 110);
      enter('.navbar nav a', 'translateX(-1.3rem)', 680, 260, 80);
      enter('.share-trigger, .menu-control', 'scale(.76)', 700, 560, 70);
      all('.hero h1 > span').forEach((word, i) => {
        const direction = i % 2 ? 1 : -1;
        move(word, [
          { transform: 'translate(' + direction * 27 + '%,.19em) rotate(' + direction * 4 + 'deg)', opacity: 0 },
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        ], 900, 170 + i * 145, 'cubic-bezier(.18,.72,.2,1)');
      });
      enter('.tagline,.founder', 'translateX(-2.6rem)', 840, 815);
      enter('.hero .actions .button,.open-date', 'scale(.85) translateY(1.9rem)', 740, 1120, 145);
      move(one('.drawn-heart path'), [{ strokeDashoffset: 295 }, { strokeDashoffset: 0 }], 1180, 1020, 'ease-in-out');
      enter('.how-link', 'translateY(1.2rem)', 660, 1500);
      enter('.quick-facts', 'translateY(65%) scale(.95)', 770, 1340);
      enter('.quick-facts > div', 'translateX(1.8rem)', 740, 1550, 155);
      enter('.quick-facts strong', 'scale(.55)', 540, 1680, 155);
    } catch {
      finish();
    }
  }

  function repeat(node, frames, duration, delay = 0) {
    if (!node) return;
    const animation = node.animate(frames, { duration, iterations: Infinity, delay, easing: 'linear' });
    loops.push(animation);
  }
  function garden() {
    // A gentle, closed flight through the sunlit space above the two faces.
    // Percentages relate to the flight area so it follows a change in orientation.
    const stops = [
      [0,58,24,.92], [15,21,45,1], [27,35,34,.97], [52,3,59,.85],
      [67,20,70,.97], [76,61,29,.9], [86,33,16,.78], [97,10,-18,.72],
      [89,28,-50,.9], [74,51,-67,.96], [56,35,-35,1], [44,62,-56,.94],
      [30,89,-72,1], [13,83,-48,.88], [2,92,-15,.8], [-4,78,11,.88],
    ];
    // Sample a closed Catmull-Rom curve for a smooth turn at each point.
    const route = Array.from({ length: stops.length * 6 + 1 }, (_, sample) => {
      const index = Math.floor(sample / 6), t = (sample % 6) / 6;
      const at = offset => stops[(index + offset + stops.length) % stops.length];
      return at(0).map((b, i) => {
        const a = at(-1)[i], c = at(1)[i], d = at(2)[i];
        return (b + t/2 * (c-a + t * (2*a-5*b+4*c-d + t * (3*b-a-3*c+d)))).toFixed(3);
      });
    });
    repeat(one('.flight'), route.map(([x,y]) => ({
      transform: 'translate(' + x + '%, ' + y + '%)', opacity: 1,
    })), 11900);
    repeat(one('.butterfly'), route.map(([, ,angle,size]) => ({
      transform: 'translate(-50%,-50%) rotate(' + angle + 'deg) scale(' + size + ')',
    })), 11900);
    // Alternate tight wing strokes with longer glides.
    for (const wing of all('.wing')) {
      repeat(wing, [14,78,16,74,10,32,17,72,21,76,15,60,14].map(angle => ({
        transform: 'rotateY(' + angle + 'deg)', easing: 'ease-in-out',
      })), 2070);
    }
    const spots = [[20,52,10],[33,24,7],[12,77,5],[28,61,4],[44,14,5],[88,16,6]];
    all('.garden .light').forEach((node,i) => {
      const [left,top,size] = spots[i];
      node.style.left = left + '%';
      node.style.top = top + '%';
      node.style.width = size + '%';
      node.style.aspectRatio = '1';
      repeat(node, [
        { transform: 'translate(-50%,80%) scale(.55)', opacity: 0 },
        { transform: 'translate(18%,0) scale(1)', opacity: .9, offset: .4 },
        { transform: 'translate(65%,-110%) scale(.45)', opacity: 0 },
      ], 5100 + i * 475, -i * 1500);
    });
    repeat(one('.drawn-heart'), [
      { transform: 'rotate(9deg)' },
      { transform: 'rotate(3deg) scale(1.18)', offset: .06 },
      { transform: 'rotate(9deg)', offset: .12 },
      { transform: 'rotate(6deg) scale(1.09)', offset: .17 },
      { transform: 'rotate(9deg)', offset: .24 },
      { transform: 'rotate(9deg)' },
    ], 4250, 2260);
  }

  function sync() {
    const active = enabled && inView && !document.hidden;
    for (const animation of loops) {
      if (active) animation.play();
      else animation.pause();
    }
    controls.classList.toggle('paused', !enabled);
    toggle.title = enabled ? 'Pause motion' : 'Play motion';
    toggle.setAttribute('aria-label', toggle.title);
  }
  function setMotion(on) {
    enabled = on;
    if (!on) finish();
    if (on && !loops.length) garden();
    sync();
  }
  function begin() {
    if (!pending || document.hidden) return;
    if (enabled && scrollY < hero.offsetHeight / 2 && !location.hash) playIntro();
    pending = false;
  }

  controls.hidden = false;
  one('[data-replay]').addEventListener('click', () => {
    if (hero.getBoundingClientRect().top < -1) window.scrollTo({ top: 0, behavior: 'instant' });
    playIntro();
  });
  toggle.addEventListener('click', () => setMotion(!enabled));
  reduce.addEventListener?.('change', () => setMotion(!reduce.matches));
  document.addEventListener('visibilitychange', () => { begin(); sync(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Tab' || e.key === 'Escape') finish();
  });
  window.addEventListener('beforeprint', finish);
  window.addEventListener('pagehide', finish);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === hero) {
          inView = entry.isIntersecting;
          sync();
        } else if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          if (!enabled) continue;
          [...entry.target.children].forEach((item, index) => {
            move(item, [{ opacity: .32, transform: 'translateY(1.8rem)' }, { opacity: 1, transform: 'none' }],
              640, 75 * index);
          });
        }
      }
    });
    observer.observe(hero);
    all('.steps ol,.compact-materials,.about').forEach(section => observer.observe(section));
  }
  setMotion(enabled);
  begin();
})();
