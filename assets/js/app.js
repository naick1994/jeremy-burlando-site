/* Jeremy Burlando · site engine
   Global (once): beat envelopes, sound UI, cursor, menu, smooth scroll, gate, page transitions.
   Per page (every swap): reveals, splits, tickers, counters, page modules. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  if (G) { root.classList.add('gs'); G.registerPlugin(ST); }

  /* ================= BEAT ================= */
  let kick = 0, snare = 0;
  let kicks = 0;
  DnB.on((type, d) => {
    const amp = d && d.silent ? .4 : 1;
    const loud = amp === 1 && DnB.playing && !reduce;
    if (type === 'kick') { kick = Math.max(kick, amp); if (loud && ++kicks % 16 === 0) invert(2, 55); }
    if (type === 'snare') { snare = Math.max(snare, amp); strobe(amp); if (loud) { flash(.32, .22); if (Math.random() < .4) slice(); } }
    if (type === 'drop') drop();
    if (type === 'sound') { root.classList.toggle('amped', !!d); $('#soundLabel').textContent = d ? 'Sound on' : 'Sound off'; sessionStorage.setItem('jb-sound', d ? '1' : '0'); }
  });
  const bars = $$('#bars i');
  (function loop() {
    kick *= .86; snare *= .82;
    if (!reduce) { root.style.setProperty('--kick', kick.toFixed(3)); root.style.setProperty('--snare', snare.toFixed(3)); }
    const lv = DnB.levels();
    bars.forEach((b, i) => { const v = lv ? lv[2 + i * 6] / 255 : .12 + kick * .5 * (i % 2 ? 1 : .6); b.style.height = (3 + v * 13).toFixed(1) + 'px'; });
    requestAnimationFrame(loop);
  })();

  const flashEl = $('#flash');
  function flash(o = .7, dur = .5) {
    if (reduce) return;
    flashEl.style.transition = 'none'; flashEl.style.opacity = o;
    requestAnimationFrame(() => requestAnimationFrame(() => { flashEl.style.transition = `opacity ${dur}s`; flashEl.style.opacity = 0; }));
  }
  const frames = ['c-spray', 'c-profile', 'c-sky', 'trophy', 'c-kota', 'world-title-2024'].map(n => `assets/img/${n}.jpg`);
  let fi = 0, heroOn = false;
  function strobe(amp) {
    const el = $('#strobe');
    if (reduce || amp < 1 || !DnB.playing || !heroOn || !el) return;
    el.querySelector('img').src = frames[fi++ % frames.length];
    el.style.transition = 'none'; el.style.opacity = .5;
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'opacity .22s'; el.style.opacity = 0; }));
  }
  /* jungle fx: negative blinks + glitch slices */
  const inv = $('#fxInv'), sl = $('#fxSlice');
  function invert(times = 1, ms = 60) {
    if (reduce || !inv) return;
    let n = 0;
    (function blink() { inv.style.opacity = 1; setTimeout(() => { inv.style.opacity = 0; if (++n < times) setTimeout(blink, ms); }, ms); })();
  }
  function slice() {
    if (reduce || !sl) return;
    [...sl.children].forEach(b => { const top = Math.random() * 90, h = 2 + Math.random() * 9; b.style.top = top + 'vh'; b.style.height = h + 'vh'; b.style.transform = `translateX(${(Math.random() * 2 - 1) * 12}vw)`; });
    sl.style.opacity = 1; setTimeout(() => { sl.style.opacity = 0; }, 70 + Math.random() * 60);
  }
  function drop() {
    flash(.95, 1.1); invert(5, 45); setTimeout(slice, 120); setTimeout(slice, 260);
    if (!G || reduce || !$('#hero')) return;
    G.fromTo('.hero__img', { scale: 1.25, filter: 'brightness(2)' }, { scale: 1, filter: 'brightness(1)', duration: 1.3, ease: 'expo.out', clearProps: 'filter' });
    G.fromTo('.hero__name .l', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .08, duration: 1, ease: 'expo.out' });
  }

  /* ================= SOUND ================= */
  $('#soundToggle').addEventListener('click', () => DnB.playing ? DnB.pause() : DnB.play());
  document.addEventListener('visibilitychange', () => { if (document.hidden && DnB.playing) DnB.pause(); });

  /* ================= CURSOR ================= */
  const cur = $('#cursor'), curL = $('#cursorLabel');
  let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  (function cl() { cx += (tx - cx) * .25; cy += (ty - cy) * .25; cur.style.transform = `translate(${cx - 17}px,${cy - 17}px)`; requestAnimationFrame(cl); })();
  document.addEventListener('pointerover', e => {
    const v = e.target.closest('[data-cursor]');
    cur.classList.toggle('view', !!v); if (v) curL.textContent = v.dataset.cursor;
    cur.classList.toggle('hot', !!e.target.closest('a,button,label,.row'));
  });

  /* ================= SMOOTH SCROLL ================= */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: .09 });
    if (G) { lenis.on('scroll', ST.update); G.ticker.add(t => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0); }
    else (function r(t) { lenis.raf(t); requestAnimationFrame(r); })();
  }
  const scrollTo = (y, imm) => lenis ? lenis.scrollTo(y, { immediate: !!imm, duration: 1.4 }) : scrollTo_(y);
  const scrollTo_ = y => window.scrollTo(0, typeof y === 'number' ? y : y.getBoundingClientRect().top + scrollY);

  /* header hide on scroll down */
  const hdr = $('#hdr'); let lastY = 0;
  addEventListener('scroll', () => { const y = scrollY; hdr.classList.toggle('hide', y > lastY && y > 300 && !document.body.classList.contains('menu-open')); lastY = y; }, { passive: true });

  /* header colour: dark ink over light sections ([data-light]) */
  function hdrTone() {
    const y = 44; let light = false;
    if (!document.body.classList.contains('menu-open')) for (const el of document.querySelectorAll('[data-light]')) { const r = el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { light = true; break; } }
    document.body.classList.toggle('hdr-light', light);
  }
  addEventListener('scroll', hdrTone, { passive: true }); setInterval(hdrTone, 250); hdrTone();

  /* ================= MENU ================= */
  const burger = $('#burger');
  function menu(open) {
    document.body.classList.toggle('menu-open', open); hdrTone();
    $('#burgerLabel').textContent = open ? 'Close' : 'Menu';
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open && G) G.fromTo('.menu__links a', { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: .05, duration: .8, ease: 'expo.out', delay: .25 });
  }
  burger.addEventListener('click', () => menu(!document.body.classList.contains('menu-open')));
  $$('.menu__links a').forEach(a => a.addEventListener('mouseenter', () => $$('.menu__img').forEach(m => m.classList.toggle('on', m.dataset.i === a.dataset.img))));
  addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); lb.close(); } });

  function markActive() {
    const here = (location.pathname.split('/').pop() || 'index.html');
    $$('.hdr__nav a, .menu__links a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === here));
  }

  /* ================= LIGHTBOX ================= */
  const lb = (() => {
    const el = $('#lb'), img = $('#lbImg'), cap = $('#lbCap'); let list = [], i = 0;
    const show = () => { const f = list[i]; img.src = f.querySelector('img').src; img.alt = f.querySelector('img').alt; cap.textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')} · ${f.querySelector('figcaption')?.textContent || ''}`; };
    $('#lbClose').onclick = () => api.close();
    $('#lbPrev').onclick = () => { i = (i - 1 + list.length) % list.length; show(); };
    $('#lbNext').onclick = () => { i = (i + 1) % list.length; show(); };
    addEventListener('keydown', e => { if (!el.classList.contains('on')) return; if (e.key === 'ArrowRight') $('#lbNext').click(); if (e.key === 'ArrowLeft') $('#lbPrev').click(); });
    const api = {
      open(figs, k) { list = figs; i = k; show(); el.classList.add('on'); if (lenis) lenis.stop(); },
      close() { if (!el.classList.contains('on')) return; el.classList.remove('on'); if (lenis) lenis.start(); }
    };
    return api;
  })();

  /* ================= PAGE INIT ================= */
  let cleanups = [];
  const onTick = fn => { if (G) { G.ticker.add(fn); cleanups.push(() => G.ticker.remove(fn)); } };
  let vel = 0;

  function initPage(main) {
    markActive();
    heroOn = false;
    setTimeout(() => fitHeads(), 60); document.fonts && document.fonts.ready.then(() => fitHeads());
    if (!window.__fitR) { window.__fitR = 1; let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => window.__fit && window.__fit(), 150); }); }
    window.__fit = () => fitHeads();
    const page = main.dataset.page;

    /* instagram: real embeds, loaded only when present */
    if (main.querySelector('.instagram-media')) {
      const run = () => window.instgrm && window.instgrm.Embeds.process();
      if (window.instgrm) run();
      else if (!document.getElementById('igjs')) { const sc = document.createElement('script'); sc.id = 'igjs'; sc.async = true; sc.src = 'https://www.instagram.com/embed.js'; sc.onload = run; document.body.appendChild(sc); }
      const cur = document.getElementById('cursor'), feed = main.querySelector('.igfeed');
      if (cur && feed) { feed.addEventListener('mouseenter', () => cur.style.opacity = 0); feed.addEventListener('mouseleave', () => cur.style.opacity = ''); }
    }

    /* contact form (works without gsap) */
    const form = $('#contactForm', main);
    if (form) {
      const q = new URLSearchParams(location.search).get('type');
      if (q === 'clinic') $('#t3', form).checked = true;
      form.addEventListener('submit', e => {
        e.preventDefault();
        const f = new FormData(form);
        if (!f.get('name') || !f.get('email') || !f.get('message')) { $('#formNote').textContent = 'Name, email and message, please.'; $('#formNote').style.color = 'var(--red)'; return; }
        const subject = `[${f.get('type')}] ${f.get('name')}${f.get('company') ? ' · ' + f.get('company') : ''}`;
        const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}${f.get('company') ? '\n' + f.get('company') : ''}`;
        location.href = `mailto:burlandojeremy05@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        $('#formNote').textContent = 'Your email app should be open now. Thanks!'; $('#formNote').style.color = '';
      });
    }
    /* gallery lightbox */
    const figs = $$('#gallery figure', main);
    figs.forEach((f, k) => f.addEventListener('click', () => lb.open(figs, k)));
    /* results filter */
    const filters = $('#filters', main);
    if (filters) filters.addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      $$('.chip', filters).forEach(c => c.classList.toggle('on', c === b));
      $$('#resultRows .row', main).forEach(r => {
        const show = b.dataset.f === 'all' || r.dataset.tags.split(' ').includes(b.dataset.f);
        r.classList.toggle('gone', !show); if (show && G) G.to(r, { opacity: 1, y: 0, duration: .4 });
      });
      ST && ST.refresh();
    });

    /* manifesto words (prepare even without gsap) */
    $$('[data-words]', main).forEach(p => {
      p.innerHTML = p.textContent.trim().split(/\s+/).map(w => { const r = /^\*.*\*[.,]?$/.test(w); return `<span class="mw${r ? ' r' : ''}">${w.replace(/\*/g, '')}</span>`; }).join(' ');
    });

    if (!G) { $$('.mw', main).forEach(w => w.style.opacity = 1); return; }

    const mm = G.matchMedia(); cleanups.push(() => mm.revert());

    /* fit big headings: never cut a word on narrow screens */
    const fitHeads = () => $$('.h1, .h2, .h3.wide, .ftr__cta h2, .cta h2', main.parentElement || main).forEach(el => {
      el.style.fontSize = '';
      const box = el.getBoundingClientRect(); if (!box.width) return;
      let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
      const words = () => { const ws = el.querySelectorAll('.w'); return ws.length ? [...ws] : [el]; };
      const over = () => words().some(w => w.getBoundingClientRect().right > box.right + 1 || w.scrollWidth > box.width + 1);
      while (over() && fs > 18 && n++ < 40) { fs *= .94; el.style.fontSize = fs + 'px'; }
    });
    /* split headings */
    $$('.split', main).forEach(el => {
      if (!el.dataset.done) {
        el.dataset.done = 1;
        const isGrad = el.classList.contains('grad');
        const walk = n => [...n.childNodes].map(c => {
          if (c.nodeType === 3) return c.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) || !w ? w : `<span class="w">${w.split('').map(ch => `<span class="ch${isGrad ? ' grad' : ''}">${ch}</span>`).join('')}</span>`).join('');
          if (c.nodeName === 'BR') return '<br>';
          const cls = c.className ? ` class="${c.className}"` : '';
          return `<span${cls}>${walk(c)}</span>`;
        }).join('');
        el.innerHTML = walk(el);
        if (isGrad) { el.classList.remove('grad'); }
      }
      G.from($$('.ch', el), { yPercent: 115, rotate: 6, stagger: .018, duration: .95, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    /* reveals */
    ST.batch($$('.rv', main), { start: 'top 90%', onEnter: b => G.to(b, { opacity: 1, y: 0, stagger: .07, duration: .9, ease: 'expo.out', overwrite: true }) });
    $$('.rv-img', main).forEach(el => G.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 80%' } }));
    $$('[data-parallax]', main).forEach(img => G.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));

    /* counters */
    $$('.count', main).forEach(el => { const o = { v: 0 }; G.to(o, { v: +el.dataset.to, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' }, onUpdate: () => el.textContent = el.dataset.dec ? o.v.toFixed(+el.dataset.dec) : Math.round(o.v) }); });

    /* tickers */
    $$('.ticker', main).forEach(tk => {
      const track = $('.ticker__track', tk);
      if (!track.dataset.dup) { track.dataset.dup = 1; track.innerHTML = track.innerHTML.repeat(3); }
      const dir = parseFloat(tk.dataset.speed || 1); let x = 0;
      onTick(() => {
        const w = track.scrollWidth / 3;
        x += (1.1 + Math.min(Math.abs(vel) / 120, 18) + kick * 5) * dir;
        if (x <= -w) x += w; if (x > 0) x -= w;
        track.style.transform = `translate3d(${x}px,0,0)`;
      });
    });

    /* manifesto scrub */
    $$('[data-words]', main).forEach(p => {
      G.to($$('.mw', p), { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 75%', end: 'bottom 45%', scrub: true } });
    });

    /* page headers */
    $$('.phead', main).forEach(h => G.to($('.phead__bg', h), { yPercent: 15, ease: 'none', scrollTrigger: { trigger: h, start: 'top top', end: 'bottom top', scrub: true } }));

    /* HOME */
    const hero = $('#hero', main);
    if (hero) {
      ST.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: s => heroOn = s.isActive });
      heroOn = true;
      G.to('.hero__name', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      G.to('.hero__img', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      G.to('.hero__foot', { opacity: 0, y: -80, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '50% top', scrub: true } });
      // mouse parallax
      const layers = $$('[data-mouse]', hero).map(el => ({ el, k: +el.dataset.mouse, x: 0, y: 0 }));
      let mx = 0, my = 0;
      const mv = e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; };
      addEventListener('pointermove', mv); cleanups.push(() => removeEventListener('pointermove', mv));
      onTick(() => layers.forEach(l => { l.x += (mx * l.k - l.x) * .06; l.y += (my * l.k - l.y) * .06; l.el.style.translate = `${l.x}px ${l.y}px`; }));
      if (!window.JB_FIRST) G.from('.hero__name .l', { yPercent: 100, opacity: 0, stagger: .08, duration: 1.1, ease: 'expo.out', delay: .2 });
    }
    /* home strip: horizontal on scroll */
    const strip = $('#strip', main);
    if (strip) G.to(strip, { x: () => -(strip.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '#stripSec', start: 'top 60%', end: 'bottom top', scrub: .5, invalidateOnRefresh: true } });

    /* RIDER chapters */
    const ch = $('#chapters', main);
    if (ch) {
      const imgs = $$('.chapters__frame img', ch), count = $('#chCount', ch);
      $$('.chapter', ch).forEach(c => ST.create({ trigger: c, start: 'top 55%', end: 'bottom 55%', onToggle: s => { if (!s.isActive) return; const i = +c.dataset.i; imgs.forEach((im, k) => im.classList.toggle('on', k === i)); count.textContent = `0${i + 1} / 0${imgs.length}`; } }));
    }
    /* RIDER timeline */
    const track = $('#tltrack', main);
    if (track) {
      const pin = $('#tlpin', main), items = $$('.tl', track);
      mm.add('(min-width: 761px)', () => {
        const dist = () => track.scrollWidth - innerWidth + 80;
        const tw = G.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true,
          onUpdate: s => { $('#tlbar', main).style.transform = `scaleX(${s.progress})`; items.forEach(it => { const r = it.getBoundingClientRect(); it.classList.toggle('on', r.left < innerWidth * .55 && r.right > innerWidth * .15); }); } } });
        items.forEach(it => { const im = it.querySelector('.tl__img img'); if (im) G.fromTo(im, { xPercent: -10 }, { xPercent: 10, ease: 'none', scrollTrigger: { trigger: it, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }); });
      });
      mm.add('(max-width: 760px)', () => { items.forEach(it => ST.create({ trigger: it, start: 'top 70%', end: 'bottom 30%', toggleClass: 'on' })); });
    }

    requestAnimationFrame(() => ST.refresh());
  }

  /* scroll velocity -> skew (global) */
  if (G) {
    ST.create({ onUpdate: s => { vel = s.getVelocity(); } });
    G.ticker.add(() => { vel *= .92; root.style.setProperty('--skew', G.utils.clamp(-3, 3, vel / -450).toFixed(2) + 'deg'); });
  }

  function destroyPage() {
    cleanups.forEach(f => f()); cleanups = [];
    if (G) ST.getAll().forEach(t => { if (!t.vars || !t.vars._global) t.kill(); });
    if (G) ST.create({ _global: true, onUpdate: s => { vel = s.getVelocity(); } });
  }

  /* ================= PAGE TRANSITIONS (keep the music playing) ================= */
  const wipe = $$('#wipe i'), wipeT = $('#wipeT');
  let busy = false;
  async function go(url, push = true) {
    if (busy) return; busy = true;
    const title = (JB_PAGES.find(p => url.pathname.endsWith(p[0])) || [, 'Home'])[1];
    menu(false);
    let html;
    const fetching = fetch(url.href).then(r => { if (!r.ok) throw 0; return r.text(); });
    if (G && !reduce) {
      wipeT.textContent = title;
      await G.timeline()
        .set(wipe, { transformOrigin: 'bottom' })
        .to(wipe, { scaleY: 1, duration: .45, stagger: .05, ease: 'expo.inOut' })
        .to(wipeT, { opacity: 1, duration: .15 }, '-=.15');
      flash(.4, .4);
    }
    try { html = await fetching; } catch (e) { location.href = url.href; return; }
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const next = doc.querySelector('main');
    destroyPage();
    const cur = $('main');
    cur.replaceWith(next);
    document.title = doc.title;
    if (push) history.pushState({}, '', url.href);
    if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
    initPage(next);
    if (url.hash) setTimeout(() => { const t = $(url.hash); if (t) scrollTo(t); }, 400);
    if (G && !reduce) {
      await G.timeline()
        .to(wipeT, { opacity: 0, duration: .15 })
        .set(wipe, { transformOrigin: 'top' })
        .to(wipe, { scaleY: 0, duration: .5, stagger: .05, ease: 'expo.inOut' });
    }
    busy = false;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    if (a.hasAttribute('data-nojax') || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault();
    if (url.pathname === location.pathname && url.search === location.search) {
      menu(false);
      if (url.hash) { const t = $(url.hash); if (t) scrollTo(t); } else scrollTo(0);
      return;
    }
    go(url);
  });
  addEventListener('popstate', () => go(new URL(location.href), false));

  /* ================= GATE ================= */
  const gate = $('#gate');
  if (gate) {
    if (lenis) lenis.stop();
    const loadbar = $('#loadbar'), pct = $('#loadpct');
    const imgs = $$('main img').filter(i => i.loading !== 'lazy');
    let loaded = 0, shown = 0; const total = Math.max(1, imgs.length);
    imgs.forEach(i => { if (i.complete) loaded++; else { i.addEventListener('load', () => loaded++); i.addEventListener('error', () => loaded++); } });
    const t0 = performance.now();
    setTimeout(() => loaded = total, 6000);
    (function prog() {
      const target = Math.min(1, loaded / total, (performance.now() - t0) / 1300);
      shown += (target - shown) * .12; if (target === 1 && shown > .995) shown = 1;
      loadbar.style.transform = `scaleX(${shown})`;
      pct.textContent = 'Loading ' + String(Math.round(shown * 100)).padStart(3, '0') + '%';
      if (shown < 1) requestAnimationFrame(prog); else { pct.textContent = 'Ready · 174 BPM'; gate.classList.add('ready'); }
    })();
    const enter = withSound => {
      sessionStorage.setItem('jb-in', '1');
      document.body.classList.remove('locked');
      if (withSound) DnB.play(); else { DnB.silent(); drop(); }
      if (G) G.to(gate, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut', onComplete: () => gate.remove() }); else gate.remove();
      if (lenis) lenis.start();
      if (withSound && G && $('#hero')) G.set('.hero__name .l', { opacity: 0 });
    };
    $('#enterSound').addEventListener('click', () => enter(true));
    $('#enterSilent').addEventListener('click', () => enter(false));
  } else {
    DnB.silent();
  }

  initPage($('main'));
  addEventListener('load', () => G && ST.refresh());
})();
