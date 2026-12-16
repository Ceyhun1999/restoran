/* Фотогалерея: лента Swiper на главной и просмотр фото в <dialog> (главная и gallery.html).
   Swiper лежит локально: assets/vendor/swiper (14.5.0). */
(function () {
  'use strict';

  var section = document.querySelector('[data-gallery]');
  if (!section) return;

  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var cards = Array.prototype.slice.call(section.querySelectorAll('[data-gallery-open]'));

  /* ---------- Лента ---------- */
  var swiper = null;
  if (window.Swiper && document.getElementById('gallery-swiper')) {
    swiper = new window.Swiper('#gallery-swiper', {
      slidesPerView: 'auto',
      spaceBetween: 16,
      speed: reduce.matches ? 0 : 700,
      grabCursor: true,
      watchOverflow: true,
      mousewheel: { enabled: true, forceToAxis: true },
      keyboard: { enabled: true, onlyInViewport: true },
      navigation: {
        prevEl: section.querySelector('[data-gallery-prev]'),
        nextEl: section.querySelector('[data-gallery-next]'),
        disabledClass: 'is-disabled'
      },
      a11y: {
        enabled: true,
        prevSlideMessage: 'Предыдущие фото',
        nextSlideMessage: 'Следующие фото',
        slideLabelMessage: 'Фото {{index}} из {{slidesLength}}'
      },
      breakpoints: { 768: { spaceBetween: 20 }, 1280: { spaceBetween: 24 } }
    });
    // стрелки на краях ленты гаснут так же, как в других слайдерах сайта
    var syncArrows = function () {
      section.querySelector('[data-gallery-prev]').disabled = swiper.isBeginning;
      section.querySelector('[data-gallery-next]').disabled = swiper.isEnd;
    };
    swiper.on('slideChange reachBeginning reachEnd fromEdge resize', syncArrows);
    syncArrows();
  }

  /* ---------- Просмотр фото ---------- */
  var box = document.querySelector('[data-lightbox]');
  if (!box || !box.showModal) return;
  var img = box.querySelector('[data-lightbox-img]');
  var caption = box.querySelector('[data-lightbox-caption]');
  var count = box.querySelector('[data-lightbox-count]');
  var current = 0;
  var opener = null;

  function show(i) {
    current = (i + cards.length) % cards.length;
    var card = cards[current];
    var thumb = card.querySelector('img');
    img.src = card.dataset.full;
    img.width = card.dataset.w;
    img.height = card.dataset.h;
    img.alt = thumb.alt;
    caption.textContent = thumb.alt;
    count.textContent = (current + 1) + ' / ' + cards.length;
    if (window.gsap && !reduce.matches) {
      window.gsap.fromTo(img, { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
    }
  }

  function open(i) {
    opener = document.activeElement;
    show(i);
    box.showModal();
    document.documentElement.classList.add('is-locked');
  }

  function close() { box.close(); }

  box.addEventListener('close', function () {
    document.documentElement.classList.remove('is-locked');
    // лента доезжает до последнего просмотренного фото
    if (swiper) swiper.slideTo(current, 0);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  });

  cards.forEach(function (card, i) {
    card.addEventListener('click', function () {
      // не открывать, если ленту только что тянули мышью
      if (swiper && swiper.allowClick === false) return;
      open(i);
    });
  });

  box.querySelector('[data-lightbox-close]').addEventListener('click', close);
  box.querySelector('[data-lightbox-prev]').addEventListener('click', function () { show(current - 1); });
  box.querySelector('[data-lightbox-next]').addEventListener('click', function () { show(current + 1); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  // клик по тёмному полю вокруг фото закрывает просмотр
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target.classList.contains('lightbox__figure')) close();
  });

  // свайп по фото на телефоне листает
  var startX = null;
  img.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  }, { passive: true });
})();
