/* Shared chrome: header, menu, footer, overlays, gate. Rendered once, persists across page swaps. */
(function () {
  const PAGES = [
    ['index.html', 'Home', 'bigair'],
    ['rider.html', 'Rider', 'c-about'],
    ['results.html', 'Results', 'trophy'],
    ['partners.html', 'Partners', 'c-harness'],
    ['media.html', 'Media', 'c-spray'],
    ['contact.html', 'Contact', 'c-sky'],
  ];
  window.JB_PAGES = PAGES;
  const IG = 'https://www.instagram.com/jeremyburlandokiter/';
  const YT = 'https://www.youtube.com/@jeremyburlandokiter';
  const FB = 'https://www.facebook.com/jeremyburlandokiter';
  const MAIL = 'burlandojeremy05@gmail.com';

  const header = `
  <header class="hdr" id="hdr">
    <a class="logo" href="index.html" aria-label="Jeremy Burlando home"><span class="logo__mark" role="img" aria-label="JB"></span></a>
    <nav class="hdr__nav label">${PAGES.slice(1, 5).map(p => `<a class="ulink" href="${p[0]}">${p[1]}</a>`).join('')}</nav>
    <div class="hdr__right label">
      <button class="sound" id="soundToggle" aria-label="Toggle sound"><span class="sound__bars" id="bars"><i></i><i></i><i></i><i></i><i></i></span><span id="soundLabel">Sound off</span></button>
      <button class="burger" id="burger" aria-label="Menu"><span id="burgerLabel">Menu</span><span class="burger__ic"></span></button>
    </div>
  </header>
  <div class="menu" id="menu">
    <nav class="menu__links">${PAGES.map((p, i) => `<a class="wide" href="${p[0]}" data-img="${i}"><small>0${i + 1}</small>${p[1]}</a>`).join('')}</nav>
    <aside class="menu__side">
      ${PAGES.map((p, i) => `<div class="menu__img${i ? '' : ' on'}" data-i="${i}"><img src="assets/img/${p[2]}.jpg" alt="" loading="lazy"></div>`).join('')}
      <div class="menu__info label">
        <div><p class="grey">Contact</p><a href="mailto:${MAIL}">${MAIL}</a><br><a href="tel:+34642364146">+34 642 364 146</a></div>
        <div><p class="grey">Follow</p><a href="${IG}" target="_blank" rel="noopener">Instagram</a> · <a href="${YT}" target="_blank" rel="noopener">YouTube</a> · <a href="${FB}" target="_blank" rel="noopener">Facebook</a></div>
        <div><a class="btn" href="assets/Jeremy-Burlando-Media-Kit-2026.pdf" download data-nojax>Download media kit <span class="arr">↓</span></a></div>
      </div>
    </aside>
  </div>`;

  const footer = `
  <footer class="ftr">
    <div class="ftr__cta">
      <h2 class="wide">Let's <span class="grad">send it</span></h2>
      <div class="btns"><a class="btn btn--hot" href="contact.html">Work with Jeremy <span class="arr">→</span></a><a class="btn" href="assets/Jeremy-Burlando-Media-Kit-2026.pdf" download data-nojax>Media kit <span class="arr">↓</span></a></div>
    </div>
    <div class="ftr__cols label">
      <div class="ftr__logo"><img src="assets/img/logo.svg" alt="Jeremy Burlando" loading="lazy"></div>
      <div><h4>Site</h4>${PAGES.map(p => `<a href="${p[0]}">${p[1]}</a>`).join('')}</div>
      <div><h4>Follow</h4><a href="${IG}" target="_blank" rel="noopener">Instagram · 51K</a><a href="${YT}" target="_blank" rel="noopener">YouTube · 2.4K</a><a href="${FB}" target="_blank" rel="noopener">Facebook · 10K</a></div>
      <div><h4>Contact</h4><a href="mailto:${MAIL}">${MAIL}</a><a href="tel:+34642364146">+34 642 364 146</a><a href="https://wa.me/34642364146" target="_blank" rel="noopener">WhatsApp</a></div>
      <div><h4>Base</h4><span>El Médano</span><br><span>Tenerife · Canary Islands</span></div>
    </div>
    <div class="ftr__big wide grad">Burlando</div>
    <div class="ftr__legal mono"><span>© 2026 Jeremy Burlando</span><span>Big Air World Champion 2024</span><span>174 BPM</span></div>
  </footer>`;

  const overlays = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"></svg>
  <div class="grain"></div><div class="flash" id="flash"></div><div class="fx-vig"></div><div class="fx-slice" id="fxSlice"><i></i><i></i><i></i></div><div class="fx-inv" id="fxInv"></div>
  <div class="cursor" id="cursor"><i></i><span id="cursorLabel">View</span></div>
  <div class="wipe" id="wipe"><i></i><i></i><i></i><i></i><i></i></div>
  <div class="wipe__t wide" id="wipeT"></div>
  <div class="lb" id="lb"><button class="lb__close label" id="lbClose">Close ✕</button><img id="lbImg" alt=""><div class="lb__bar label"><span id="lbCap"></span><div class="lb__nav"><button class="btn" id="lbPrev">←</button><button class="btn" id="lbNext">→</button></div></div></div>`;

  const gate = `
  <div class="gate" id="gate">
    <div class="gate__meta label"><span>Jeremy Burlando</span><span class="mono">174 BPM</span></div>
    <div class="gate__inner">
      <img class="gate__logo" src="assets/img/logo.svg" alt="Jeremy Burlando">
      <div class="gate__load"><i id="loadbar"></i></div>
      <div class="gate__pct mono" id="loadpct">Loading 000%</div>
      <div class="gate__ctas">
        <button class="btn btn--hot" id="enterSound"><span class="eq"><b></b><b></b><b></b></span>Enter with sound</button>
        <button class="btn" id="enterSilent">Enter silent</button>
      </div>
      <p class="gate__warn mono">Drum &amp; Bass soundtrack · contains flashing images</p>
    </div>
    <div class="gate__meta b label"><span>Big Air World Champion</span><span>El Médano · Tenerife</span></div>
  </div>`;

  const main = document.querySelector('main');
  main.insertAdjacentHTML('beforebegin', header);
  main.insertAdjacentHTML('afterend', footer);
  document.body.insertAdjacentHTML('beforeend', overlays);
  const first = !sessionStorage.getItem('jb-in') && !/[?&]skip/.test(location.search);
  if (first) { document.body.insertAdjacentHTML('beforeend', gate); document.body.classList.add('locked'); }
  window.JB_FIRST = first;
})();
