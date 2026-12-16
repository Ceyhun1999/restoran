/* Страница меню: подсвечивает в навигации раздел, который сейчас читают.
   Без JS ссылки на разделы работают как обычные якоря. */
(function () {
  'use strict';

  // Фото блюд лежат на чужих серверах: если ссылка умерла, прячем картинку, под ней эмблема
  Array.prototype.forEach.call(document.querySelectorAll('.dish-card__photo img'), function (img) {
    function broken() { img.classList.add('is-broken'); }
    if (img.complete && !img.naturalWidth && img.currentSrc) broken();
    img.addEventListener('error', broken);
  });

  var nav = document.querySelector('[data-menu-nav]');
  if (!nav || !('IntersectionObserver' in window)) return;
  var list = nav.querySelector('ul');
  var links = {};
  var active = null;
  Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) { links[a.getAttribute('href').slice(1)] = a; });

  function setActive(id) {
    if (!links[id] || links[id] === active) return;
    if (active) active.removeAttribute('aria-current');
    active = links[id];
    active.setAttribute('aria-current', 'true');
    // на телефоне лента разделов сама подъезжает к текущему
    if (list.scrollWidth > list.clientWidth) {
      list.scrollTo({
        left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    } else if (nav.scrollHeight > nav.clientHeight) {
      nav.scrollTop = active.offsetTop - nav.clientHeight / 2;
    }
  }

  // узкая полоса чуть ниже шапки: какой раздел её пересекает, тот и текущий
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
  }, { rootMargin: '-25% 0px -74% 0px' });
  Array.prototype.forEach.call(document.querySelectorAll('.dishes'), function (s) { observer.observe(s); });
  setActive(document.querySelector('.dishes').id);
})();
