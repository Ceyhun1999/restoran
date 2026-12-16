/* Ресторан «Любовь и голуби» — общий скрипт.
   Библиотеки подключены локально: assets/vendor (GSAP 3.15.1, ScrollTrigger, Lenis 1.3.26). */
(function () {
  'use strict';

  var root = document.documentElement;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  // Год в подвале
  Array.prototype.forEach.call(document.querySelectorAll('[data-year]'), function (el) {
    el.textContent = new Date().getFullYear();
  });

  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (gsap) gsap.config({ nullTargetWarn: false }); // скрипт общий: на внутренних страницах нет части блоков главной

  /* ------------------------------------------------------------------
     Плавная прокрутка (по skill inertial-smooth-scroll)
     Только мышь/трекпад и без reduced motion; на тач-экранах — нативная.
     Один цикл кадров: Lenis работает от тикера GSAP.
     ------------------------------------------------------------------ */
  var lenis = null;
  var lockObserver = null;
  var tick = function (time) { if (lenis) lenis.raf(time * 1000); };

  function isLocked() {
    return Boolean(document.querySelector('dialog[open]') || root.classList.contains('is-locked'));
  }
  function syncLock() {
    if (!lenis) return;
    if (isLocked()) lenis.stop(); else lenis.start();
  }
  function onAnchorClick(event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link || !lenis || event.defaultPrevented || link.matches('.skip-link, [data-no-smooth]')) return;
    var id = link.getAttribute('href');
    var target = null;
    if (id === '#' || id === '#top') target = 0;
    else { try { target = document.querySelector(id); } catch (e) { target = null; } }
    if (target === null) return;
    event.preventDefault();
    // ждём кадр, чтобы меню успело закрыться и снять блокировку
    requestAnimationFrame(function () { if (lenis) lenis.scrollTo(target); });
  }
  function createLenis() {
    if (lenis || !window.Lenis) return;
    lenis = new window.Lenis({
      lerp: 0.11,
      smoothWheel: true,
      syncTouch: false,
      allowNestedScroll: true,
      autoRaf: !gsap,
      anchors: false,
      prevent: function (node) { return Boolean(node.closest && node.closest('dialog, [role="dialog"], [data-lenis-prevent]')); }
    });
    if (gsap) { gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
    if (ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    document.addEventListener('click', onAnchorClick);
    lockObserver = new MutationObserver(syncLock);
    lockObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
    document.querySelectorAll('dialog').forEach(function (d) {
      lockObserver.observe(d, { attributes: true, attributeFilter: ['open'] });
    });
    syncLock();
  }
  function destroyLenis() {
    if (!lenis) return;
    if (gsap) gsap.ticker.remove(tick);
    document.removeEventListener('click', onAnchorClick);
    if (lockObserver) lockObserver.disconnect();
    lenis.destroy();
    lenis = null;
  }
  function syncLenis() {
    if (finePointer.matches && !reduceMotion.matches) createLenis(); else destroyLenis();
  }
  finePointer.addEventListener('change', syncLenis);
  reduceMotion.addEventListener('change', syncLenis);
  syncLenis();

  /* ------------------------------------------------------------------
     Шапка: тёмная полоса после небольшой прокрутки
     ------------------------------------------------------------------ */
  var header = document.querySelector('[data-header]');
  var emblem = document.querySelector('[data-emblem]');
  var COMPACT_H = 52; // высота эмблемы внутри полосы шапки, px

  function compactScale() {
    var h = emblem ? emblem.offsetHeight : 0;
    return h ? Math.min(1, COMPACT_H / h) : 1;
  }
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------
     Мобильное меню на <dialog>: Esc и фокус — нативные, Lenis останавливается
     ------------------------------------------------------------------ */
  var menu = document.querySelector('[data-menu]');
  var openBtn = document.querySelector('[data-menu-open]');
  if (menu && openBtn && typeof menu.showModal === 'function') {
    openBtn.addEventListener('click', function () {
      menu.showModal();
      openBtn.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('close', function () {
      openBtn.setAttribute('aria-expanded', 'false');
      openBtn.focus();
    });
    menu.querySelector('[data-menu-close]').addEventListener('click', function () { menu.close(); });
    menu.addEventListener('click', function (event) {
      if (event.target === menu || event.target.closest('a')) menu.close();
    });
    window.addEventListener('resize', function () {
      if (menu.open && window.innerWidth >= 1180) menu.close();
    });
  }

  /* ------------------------------------------------------------------
     Слайдеры (разделы меню, залы): Swiper, стрелки
     ------------------------------------------------------------------ */
  // Swiper: перетаскивание мышью, свайп пальцем, горизонтальный жест на трекпаде.
  // Ширина слайдов и отступы заданы в CSS. Без Swiper лента прокручивается нативно.
  document.querySelectorAll('[data-slider]').forEach(function (slider) {
    var el = slider.querySelector('[data-slider-swiper]');
    var prevBtn = slider.querySelector('[data-slider-prev]');
    var nextBtn = slider.querySelector('[data-slider-next]');
    if (!el || !window.Swiper) return;

    var swiper = new window.Swiper(el, {
      slidesPerView: 'auto',
      speed: reduceMotion.matches ? 0 : 700,
      grabCursor: true,
      watchOverflow: true,
      mousewheel: { enabled: true, forceToAxis: true },
      navigation: { prevEl: prevBtn, nextEl: nextBtn, disabledClass: 'is-disabled' },
      a11y: {
        enabled: true,
        slideRole: 'listitem',
        prevSlideMessage: prevBtn ? prevBtn.textContent.trim() : '',
        nextSlideMessage: nextBtn ? nextBtn.textContent.trim() : '',
        slideLabelMessage: '{{index}} из {{slidesLength}}'
      }
    });
    var syncArrows = function () {
      if (prevBtn) prevBtn.disabled = swiper.isBeginning;
      if (nextBtn) nextBtn.disabled = swiper.isEnd;
    };
    swiper.on('slideChange reachBeginning reachEnd fromEdge resize', syncArrows);
    syncArrows();
    // браузер не должен «утаскивать» ссылку или фото вместо прокрутки
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  /* ------------------------------------------------------------------
     Анимация первого экрана — один оркестрованный момент при загрузке
     ------------------------------------------------------------------ */
  function reveal() { root.classList.remove('anim-pending'); }

  var preloader = document.querySelector('[data-preloader]');
  var preloading = root.classList.contains('is-preloading') && Boolean(preloader);
  var heroIntro = null; // таймлайн первого экрана; при прелоадере ждёт на паузе

  function endPreloader() {
    root.classList.remove('is-preloading', 'is-locked', 'preloader-running');
    try { sessionStorage.setItem('lg-preloader', '1'); } catch (e) {}
  }

  if (!gsap || !ScrollTrigger) {
    if (emblem) emblem.classList.add('is-static');
    endPreloader();
    reveal();
    return;
  }

  /* ------------------------------------------------------------------
     Прелоадер: лента с сердцем разворачивается из центра, слетаются голуби,
     проявляется «Ресторан», по золоту проходит блик. Затем белая шторка рассеивается,
     а эмблема перелетает на своё место в шапке. Только transform и opacity.
     ------------------------------------------------------------------ */
  function runPreloader() {
    var plEmblem = preloader.querySelector('[data-pl-emblem]');
    var curtain = preloader.querySelector('[data-pl-curtain]');
    var imgs = Array.prototype.slice.call(plEmblem.querySelectorAll('img'));
    var pageLoaded = document.readyState === 'complete';
    var buildDone = false;
    var exited = false;

    root.classList.add('preloader-running');
    if (emblem) gsap.set(emblem, { autoAlpha: 0 }); // эмблему в шапке «принесёт» прелоадер

    function exit() {
      if (exited || !buildDone || !pageLoaded) return;
      exited = true;
      var from = plEmblem.getBoundingClientRect();
      var to = emblem ? emblem.getBoundingClientRect() : from;
      var tl = gsap.timeline({
        onComplete: function () {
          if (emblem) gsap.set(emblem, { autoAlpha: 1 });
          endPreloader();
        }
      });
      tl.to(plEmblem, {
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + to.height / 2 - (from.top + from.height / 2),
        scale: to.width / from.width,
        duration: 1.15,
        ease: 'expo.inOut'
      }, 0)
        .to(curtain, { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut' }, 0.15)
        .add(function () { reveal(); if (heroIntro) heroIntro.play(); }, 0.3);
    }

    function build() {
      gsap.set(plEmblem, { visibility: 'visible' });
      var tl = gsap.timeline({ onComplete: function () { buildDone = true; exit(); } });
      tl.from(plEmblem, { scale: 0.94, duration: 2.4, ease: 'power1.out' }, 0)
        // шторка и картинка едут навстречу с одной кривой: лента неподвижна, открывается от сердца к краям
        .from('[data-pl-wipe="l"]', { xPercent: 100, duration: 1.2, ease: 'power2.inOut' }, 0)
        .from('[data-pl-ribbon="l"]', { xPercent: -50, duration: 1.2, ease: 'power2.inOut' }, 0)
        .from('[data-pl-wipe="r"]', { xPercent: -100, duration: 1.2, ease: 'power2.inOut' }, 0)
        .from('[data-pl-ribbon="r"]', { xPercent: 50, duration: 1.2, ease: 'power2.inOut' }, 0)
        .from('[data-pl-dove="l"]', { autoAlpha: 0, xPercent: -14, yPercent: -10, rotation: -12, scale: 0.9, duration: 1.4, ease: 'expo.out' }, 0.6)
        .from('[data-pl-dove="r"]', { autoAlpha: 0, xPercent: 14, yPercent: -10, rotation: 12, scale: 0.9, duration: 1.4, ease: 'expo.out' }, 0.68)
        .from('[data-pl-word]', { autoAlpha: 0, yPercent: 4, duration: 0.9, ease: 'power2.out' }, 1.15)
        .fromTo('[data-pl-sheen]', { xPercent: -160, skewX: -18 }, { xPercent: 460, skewX: -18, duration: 1.1, ease: 'power2.inOut' }, 1.6);
    }

    // Ждём, пока слои эмблемы загрузятся (не дольше 1,5 с), чтобы сборка не шла по пустым картинкам
    var ready = Promise.all(imgs.map(function (img) {
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    }));
    Promise.race([ready, new Promise(function (res) { setTimeout(res, 1500); })]).then(build);

    if (!pageLoaded) window.addEventListener('load', function () { pageLoaded = true; exit(); });
    setTimeout(function () { pageLoaded = true; buildDone = true; exit(); }, 6000); // потолок ожидания
  }

  var mm = gsap.matchMedia();
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)'
  }, function (context) {
    if (context.conditions.reduce) {
      // Без движения: короткое проявление, эмблема переключается без scrub
      if (emblem) {
        emblem.classList.add('is-static');
        emblem.style.setProperty('--emblem-compact', compactScale());
      }
      reveal(); // сначала снять скрытие из CSS: иначе GSAP запомнит visibility: hidden как конечное состояние
      gsap.from('.hero__content, [data-emblem]', { autoAlpha: 0, duration: 0.2 });
      return function () { if (emblem) emblem.classList.remove('is-static'); };
    }

    // При прелоадере таймлайн ждёт на паузе и стартует в момент, когда белая шторка рассеивается
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' }, paused: preloading });
    tl.from('[data-hero-media] img', { scale: 1.1, duration: 2.4 }, 0)
      .from('.hero__title .line__in', { yPercent: 108, duration: 1.4, stagger: 0.12 }, 0.15)
      .from('[data-hero-fade]', { autoAlpha: 0, y: 16, duration: 1.1, stagger: 0.12 }, 0.55)
      .from('.hero__actions > *', { autoAlpha: 0, y: 12, duration: 0.9, stagger: 0.08 }, 0.8);
    if (!preloading) {
      tl.from('[data-emblem]', { autoAlpha: 0, duration: 1.2, ease: 'power2.out' }, 0.2);
      reveal();
    }
    heroIntro = tl;

    // Фото чуть отстаёт при прокрутке — глубина без «качелей»
    if (document.querySelector('.hero')) {
      gsap.to('[data-hero-media]', {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    /* Появление блоков при прокрутке: у каждого блока свой характер, один раз.
       Начальные состояния задаёт только GSAP, поэтому без JS и при reduced motion контент виден сразу. */
    var revealAt = function (trigger, start) {
      return { trigger: trigger, start: start || 'top 78%', once: true };
    };
    // Заголовки блоков: заголовок поднимается, подзаголовок и стрелки проявляются следом
    gsap.utils.toArray('.menu-cats__head').forEach(function (head) {
      gsap.timeline({ scrollTrigger: revealAt(head, 'top 85%'), defaults: { ease: 'expo.out' } })
        .from(head.querySelector('.menu-cats__title'), { autoAlpha: 0, yPercent: 50, duration: 1.1 }, 0)
        .from(head.querySelector('.menu-cats__sub'), { autoAlpha: 0, y: 14, duration: 1 }, 0.15)
        .from(head.querySelector('.menu-cats__nav'), { autoAlpha: 0, duration: 0.8, ease: 'power2.out' }, 0.35);
    });
    // Меню: карточки поднимаются по очереди, голуби-декор проявляются последними
    if (document.querySelector('.menu-cats__item')) {
      gsap.from('.menu-cats__item', {
        autoAlpha: 0, y: 48, duration: 1.1, ease: 'expo.out', stagger: 0.09,
        scrollTrigger: revealAt('#menu-cats-track')
      });
    }
    // Залы: широкие слайды въезжают справа, как лента слайдера
    if (document.querySelector('.halls__item')) {
      gsap.from('.halls__item', {
        autoAlpha: 0, x: 90, duration: 1.3, ease: 'expo.out', stagger: 0.12,
        scrollTrigger: revealAt('#halls-track')
      });
    }
    // О ресторане: фото «раскрывается» из увеличения, текст проявляется построчно
    if (document.querySelector('.about')) {
      gsap.from('[data-about-media]', {
        autoAlpha: 0, scale: 0.94, duration: 1.4, ease: 'expo.out',
        scrollTrigger: revealAt('[data-about-media]', 'top 82%')
      });
      gsap.from('.about__text > *', {
        autoAlpha: 0, y: 22, duration: 1, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: revealAt('.about__text', 'top 80%')
      });
    }

    // Бронь: фото стола медленно сдвигается; текст и шаги проявляются, карточка поднимается последней
    if (document.querySelector('.booking')) {
      gsap.fromTo('[data-booking-bg]', { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: '.booking', start: 'top bottom', end: 'bottom top', scrub: true }
      });
      gsap.timeline({ scrollTrigger: revealAt('.booking', 'top 72%'), defaults: { ease: 'expo.out' } })
        .from('.booking__title', { autoAlpha: 0, yPercent: 40, duration: 1.1 }, 0)
        .from('.booking__lead', { autoAlpha: 0, y: 18, duration: 1 }, 0.12)
        .from('.booking__steps li', { autoAlpha: 0, x: -18, duration: 0.9, stagger: 0.1 }, 0.3)
        .from('[data-booking-card]', { autoAlpha: 0, y: 56, duration: 1.3 }, 0.2);
    }

    // Фото в блоке «О ресторане» медленно сдвигается внутри рамки (рамка неподвижна)
    var aboutImg = document.querySelector('[data-about-media] img');
    if (aboutImg) {
      gsap.fromTo(aboutImg, { yPercent: -15 }, {
        yPercent: 0,
        ease: 'none',
        scrollTrigger: { trigger: '[data-about-media]', start: 'top bottom', end: 'bottom top', scrub: true }
      });
    }

    // Фотогалерея: карточки ленты проявляются по очереди слева направо, чуть поднимаясь
    if (document.querySelector('.gallery__slide')) {
      gsap.from('.gallery__slide', {
        autoAlpha: 0, y: 32, duration: 1, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: revealAt('#gallery-swiper', 'top 85%')
      });
    }

    // Контакты: карта открывается шторкой справа налево, адрес поднимается следом
    if (document.querySelector('.contacts')) {
      gsap.timeline({ scrollTrigger: revealAt('.contacts', 'top 70%'), defaults: { ease: 'expo.out' } })
        .fromTo('.contacts__curtain', { scaleX: 1 }, { scaleX: 0, duration: 1.4, ease: 'power3.inOut' }, 0)
        .from('.contacts__title', { autoAlpha: 0, yPercent: 40, duration: 1.1 }, 0.1)
        .from('.contacts__address > *, .contacts__facts > *', { autoAlpha: 0, y: 20, duration: 1, stagger: 0.1 }, 0.25)
        .from('.contacts__actions > *', { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.08 }, 0.45);
    }

    // Внутренние страницы: заголовок поднимается при загрузке, большое фото проявляется из увеличения
    if (document.querySelector('[data-page-title]')) {
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from('[data-page-title]', { autoAlpha: 0, yPercent: 30, duration: 1.1 }, 0)
        .from('[data-page-fade]', { autoAlpha: 0, y: 14, duration: 1, stagger: 0.1 }, 0.15)
        .from('[data-page-photo] img', { scale: 1.08, duration: 1.8 }, 0);
    }
    // Кухня: строки проявляются по мере чтения
    gsap.utils.toArray('.kitchen__row').forEach(function (row) {
      gsap.from(row, { autoAlpha: 0, x: -20, duration: 0.9, ease: 'expo.out', scrollTrigger: revealAt(row, 'top 90%') });
    });
    // Фото залов и мозаики: мягко проявляются при подходе
    gsap.utils.toArray('[data-photo]').forEach(function (frame) {
      gsap.from(frame, { autoAlpha: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: revealAt(frame, 'top 92%') });
    });

    // Подвал: эмблема проявляется из лёгкого уменьшения, остальное следом
    if (document.querySelector('.site-footer')) {
      gsap.timeline({ scrollTrigger: revealAt('.site-footer', 'top 88%'), defaults: { ease: 'expo.out' } })
        .from('.site-footer__emblem', { autoAlpha: 0, scale: 0.9, duration: 1.2 }, 0)
        .from('.site-footer__address, .site-footer__nav', { autoAlpha: 0, y: 14, duration: 1, stagger: 0.1 }, 0.2);
    }

    // Эмблема плавно ужимается в полосу шапки за первые 160px прокрутки
    if (emblem) {
      gsap.to(emblem, {
        scale: compactScale,
        y: 2,
        ease: 'none',
        scrollTrigger: { start: 0, end: 160, scrub: 0.4, invalidateOnRefresh: true }
      });
    }
  });

  /* ------------------------------------------------------------------
     Летящие голуби в блоке меню. Каждый собран из слоёв эмблемы (тело и
     два крыла) и машет крыльями вокруг плеча. Летят навстречу друг другу:
     путь привязан к прокрутке, взмахи идут, пока страница движется,
     и ещё несколько секунд после входа блока в экран; потом голуби
     планируют с поднятыми крыльями, как на эмблеме.
     ------------------------------------------------------------------ */
  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var doves = Array.prototype.slice.call(document.querySelectorAll('[data-dove]'));
    if (!doves.length) return;

    var flight = gsap.timeline({
      defaults: { duration: 1 },
      scrollTrigger: {
        trigger: '.menu-cats', start: 'top bottom', end: 'bottom top', scrub: 1.2, invalidateOnRefresh: true,
        onUpdate: function () { flap(0.7); },
        onEnter: function () { flap(3.6); },
        onEnterBack: function () { flap(3.6); },
        onLeave: rest,
        onLeaveBack: rest
      }
    });
    // x идёт равномерно, y и наклон — с замедлением: траектория получается дугой
    flight
      .fromTo('.menu-cats__dove--r', { x: function () { return window.innerWidth * 0.06; } }, { x: function () { return window.innerWidth * -0.3; }, ease: 'none' }, 0)
      .fromTo('.menu-cats__dove--r', { yPercent: -55, rotation: -14 }, { yPercent: 40, rotation: 6, ease: 'power2.out' }, 0)
      .fromTo('.menu-cats__dove--l', { x: function () { return window.innerWidth * 0.04; } }, { x: function () { return window.innerWidth * 0.5; }, ease: 'none' }, 0)
      .fromTo('.menu-cats__dove--l', { yPercent: 110, rotation: 14 }, { yPercent: -30, rotation: -6, ease: 'power2.out' }, 0);

    var birds = doves.map(function (el, i) {
      return {
        near: gsap.quickSetter(el.querySelector('[data-dove-near]'), 'rotation', 'deg'),
        far: gsap.quickSetter(el.querySelector('[data-dove-far]'), 'rotation', 'deg'),
        bob: gsap.quickSetter(el.querySelector('.dove'), 'yPercent'),
        phase: i * 1.9,          // голуби машут не в такт
        speed: i ? 10.5 : 9      // маленький чуть чаще
      };
    });
    var state = { amp: 0 };      // 0 — планирует, 1 — машет в полную силу
    var ticking = false;
    var idle = null;

    function tick(time, delta) {
      var dt = Math.min(delta, 50) / 1000;
      birds.forEach(function (b) {
        b.phase += dt * b.speed;
        var s = Math.sin(b.phase);
        // вниз крыло идёт дальше, чем вверх; дальнее чуть отстаёт
        b.near(state.amp * (-17 + 27 * s));
        b.far(state.amp * (-14 + 21 * Math.sin(b.phase - 0.55)));
        b.bob(state.amp * 2.2 * Math.cos(b.phase));
      });
      if (state.amp <= 0.001 && ticking) { gsap.ticker.remove(tick); ticking = false; }
    }
    function rest() {
      if (idle) { idle.kill(); idle = null; }
      gsap.to(state, { amp: 0, duration: 0.9, ease: 'sine.out', overwrite: true });
    }
    function flap(seconds) {
      if (!ticking) { gsap.ticker.add(tick); ticking = true; }
      gsap.to(state, { amp: 1, duration: 0.35, ease: 'sine.out', overwrite: true });
      // не сокращаем уже идущий длинный взмах (вход блока) коротким (прокрутка)
      if (idle && idle.duration() - idle.time() > seconds) return;
      if (idle) idle.kill();
      idle = gsap.delayedCall(seconds, rest);
    }

    return function () {
      if (idle) idle.kill();
      gsap.killTweensOf(state);
      gsap.ticker.remove(tick);
    };
  });

  /* ------------------------------------------------------------------
     Курсор: золотое кольцо-спутник, тёплый свет на фото первого экрана,
     «магнитные» кнопки. Только мышь/трекпад и без reduced motion.
     ------------------------------------------------------------------ */
  mm.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', function () {
    var ring = document.querySelector('[data-cursor]');
    var glow = document.querySelector('[data-hero-glow]');
    var hero = document.querySelector('.hero');
    var magnets = Array.prototype.slice.call(document.querySelectorAll('[data-magnetic]'));
    var INTERACTIVE = 'a, button, [role="button"], input, select, textarea, label';
    var off = [];
    function on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      off.push(function () { target.removeEventListener(type, fn, opts); });
    }

    if (ring) {
      var ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
      var ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
      var shown = false;
      var hovering = false;
      on(window, 'mousemove', function (e) {
        if (!shown) { // первое движение: ставим кольцо сразу под курсор, без полёта из угла
          shown = true;
          gsap.set(ring, { x: e.clientX, y: e.clientY });
          gsap.to(ring, { opacity: 1, duration: 0.3 });
        }
        ringX(e.clientX);
        ringY(e.clientY);
        var isHover = Boolean(e.target.closest && e.target.closest(INTERACTIVE));
        if (isHover !== hovering) {
          hovering = isHover;
          ring.classList.toggle('is-hover', isHover);
          gsap.to(ring, { scale: isHover ? 1.7 : 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
        }
      }, { passive: true });
      on(window, 'mousedown', function () { gsap.to(ring, { scale: hovering ? 1.4 : 0.75, duration: 0.2, overwrite: 'auto' }); });
      on(window, 'mouseup', function () { gsap.to(ring, { scale: hovering ? 1.7 : 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' }); });
      on(document.documentElement, 'mouseleave', function () { shown = false; gsap.to(ring, { opacity: 0, duration: 0.2 }); });
    }

    if (glow && hero) {
      var glowX = gsap.quickTo(glow, 'x', { duration: 0.9, ease: 'power3.out' });
      var glowY = gsap.quickTo(glow, 'y', { duration: 0.9, ease: 'power3.out' });
      var lit = false;
      on(hero, 'mousemove', function (e) {
        var r = hero.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        if (!lit) {
          lit = true;
          gsap.set(glow, { x: x, y: y });
          gsap.to(glow, { opacity: 1, duration: 0.8, ease: 'power2.out', overwrite: 'auto' });
        }
        glowX(x);
        glowY(y);
      }, { passive: true });
      on(hero, 'mouseleave', function () { lit = false; gsap.to(glow, { opacity: 0, duration: 0.6, overwrite: 'auto' }); });
    }

    magnets.forEach(function (el) {
      on(el, 'mousemove', function (e) {
        var r = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - (r.left + r.width / 2)) * 0.18,
          y: (e.clientY - (r.top + r.height / 2)) * 0.3,
          duration: 0.4, ease: 'power3.out', overwrite: 'auto'
        });
      }, { passive: true });
      on(el, 'mouseleave', function () {
        gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
      });
    });

    return function () {
      off.forEach(function (fn) { fn(); });
      if (ring) { ring.classList.remove('is-hover'); gsap.set(ring, { opacity: 0, scale: 1 }); }
      if (glow) gsap.set(glow, { opacity: 0 });
      gsap.set(magnets, { x: 0, y: 0 });
    };
  });

  // Запускаем вне matchMedia, чтобы смена системных настроек не оборвала прелоадер на середине
  if (preloading) {
    if (reduceMotion.matches) { endPreloader(); reveal(); }
    else runPreloader();
  }
})();
