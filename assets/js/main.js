/* Vidović Dental — main.js
   1. Radno vreme / status   2. Meni   3. Header   4. Aktivna navigacija   5. Animacije (GSAP + Lenis) */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;

  /* 1. RADNO VREME ------------------------------------------------------ */
  var OPEN_MIN = 8 * 60;
  var CLOSE_MIN = 18 * 60;
  var DAYS = ['Nedelja', 'Ponedeljak', 'Utorak', 'Sreda', 'Četvrtak', 'Petak', 'Subota'];

  function renderHours() {
    var now = new Date();
    var dow = now.getDay();
    var weekday = dow >= 1 && dow <= 5;
    var mins = now.getHours() * 60 + now.getMinutes();
    var open = weekday && mins >= OPEN_MIN && mins < CLOSE_MIN;

    var status;
    if (open) status = 'Otvoreno — do 18:00';
    else if (weekday && mins < OPEN_MIN) status = 'Zatvoreno — otvaramo u 08:00';
    else if (dow >= 1 && dow <= 4) status = 'Zatvoreno — otvaramo sutra u 08:00';
    else status = 'Zatvoreno — otvaramo u ponedeljak u 08:00';

    document.querySelectorAll('[data-status]').forEach(function (el) { el.textContent = status; });
    document.querySelectorAll('[data-status-pill]').forEach(function (el) { el.setAttribute('data-open', String(open)); });

    var today = document.querySelector('[data-today]');
    if (today) today.textContent = DAYS[dow] + (weekday ? ', 08:00–18:00' : ' — ne radimo');

    document.querySelectorAll('.hours-table tr').forEach(function (tr) {
      tr.classList.toggle('is-today', Number(tr.getAttribute('data-day')) === dow);
    });
  }
  renderHours();
  setInterval(renderHours, 60000);

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* 2. MOBILNI MENI ----------------------------------------------------- */
  var toggle = document.querySelector('[data-menu-toggle]');
  var menu = document.querySelector('[data-menu]');
  var mobileBar = document.querySelector('[data-mobile-bar]');
  var menuOpen = false;

  function setMenu(open) {
    if (!menu || !toggle || open === menuOpen) return;
    menuOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.menu-toggle-label').textContent = open ? 'Zatvori' : 'Meni';
    if (mobileBar) mobileBar.classList.toggle('is-hidden', open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
      document.body.style.overflow = 'hidden';
      if (lenis) lenis.stop();
      // Fokus nakon što meni postane vidljiv (visibility tranzicija)
      setTimeout(function () {
        var first = menu.querySelector('a');
        if (first && menuOpen) first.focus({ preventScroll: true });
      }, 60);
    } else {
      menu.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lenis) lenis.start();
      setTimeout(function () { if (!menuOpen) menu.hidden = true; }, 400);
    }
  }

  if (toggle) toggle.addEventListener('click', function () { setMenu(!menuOpen); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 1181px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });

  /* Glatko skrolovanje na sidra (radi i bez Lenis-a preko CSS scroll-behavior) */
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute('href');
    var target = id === '#' ? null : document.querySelector(id);
    if (!target) return;
    var wasOpen = menuOpen;
    setMenu(false);
    if (lenis) {
      e.preventDefault();
      var header = document.querySelector('[data-header]');
      var offset = id === '#pocetna' ? 0 : -((header ? header.offsetHeight : 0) + 16);
      lenis.scrollTo(id === '#pocetna' ? 0 : target, { offset: offset, duration: wasOpen ? 1 : 1.3 });
      history.replaceState(null, '', id);
    }
  });

  /* 3. HEADER: sakrij pri skrolu nadole, prikaži pri skrolu nagore ------- */
  var header = document.querySelector('[data-header]');
  var lastY = window.scrollY;
  var ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 8);
      var goingDown = y > lastY + 4;
      var goingUp = y < lastY - 4;
      if (goingDown && y > 320 && !menuOpen) header.classList.add('is-hidden');
      else if (goingUp || y < 320) header.classList.remove('is-hidden');
    }
    lastY = y;
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });

  /* 4. AKTIVNA STAVKA NAVIGACIJE ---------------------------------------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-list a'));
  if ('IntersectionObserver' in window && navLinks.length) {
    var map = {};
    navLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
        var link = map[entry.target.id];
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* 5. ANIMACIJE -------------------------------------------------------- */
  var hasLibs = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined' && typeof window.Lenis !== 'undefined';
  if (reduceMotion || !hasLibs) {
    root.classList.remove('motion');
    return;
  }

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);

  // Lenis — sinhronizovan sa GSAP tickerom
  lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 0.95, anchors: false });
  lenis.on('scroll', window.ScrollTrigger.update);
  gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);

  var EASE = 'expo.out';
  var CLIP_FROM = 'inset(8% 8% 8% 8% round 28px)';
  var CLIP_TO = 'inset(0% 0% 0% 0% round 28px)';

  // Hero ulaz
  var tl = gsap.timeline({ defaults: { ease: EASE } });
  tl.fromTo('[data-hero-media]', { clipPath: CLIP_FROM }, { clipPath: CLIP_TO, duration: 1.6 }, 0)
    .from('[data-hero-media] img', { scale: 1.12, duration: 2.2, ease: 'power3.out' }, 0)
    .to('.hero-title .line > span', { y: 0, duration: 1.3, stagger: 0.1 }, 0.25)
    .to('[data-hero-item]', { opacity: 1, y: 0, duration: 1.1, stagger: 0.1 }, 0.45)
    .set('[data-hero-media]', { clipPath: 'none' });

  // Reveal teksta pri skrolovanju (grupisano radi performansi)
  window.ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: function (els) {
      gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: EASE, stagger: 0.08, overwrite: true });
    }
  });

  // Reveal fotografija (clip-path) + blagi parallax
  gsap.utils.toArray('[data-reveal-media]').forEach(function (el) {
    gsap.fromTo(el, { clipPath: CLIP_FROM }, {
      clipPath: CLIP_TO,
      duration: 1.4,
      ease: EASE,
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onComplete: function () { gsap.set(el, { clipPath: 'none' }); }
    });
  });

  var mm = gsap.matchMedia();
  mm.add('(min-width: 641px)', function () {
    gsap.utils.toArray('[data-parallax]').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -5, scale: 1.12 }, {
        yPercent: 5, scale: 1.12, ease: 'none',
        scrollTrigger: { trigger: img.closest('.media, figure'), start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
    gsap.to('[data-hero-media] img', {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  });

  // Osveži pozicije kada se fontovi i slike učitaju
  window.addEventListener('load', function () { window.ScrollTrigger.refresh(); });
})();
