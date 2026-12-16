/* Фиксированная кнопка «Контакты»: телефон и мессенджеры.
   Ссылки берёт из подвала страницы, отдельно здесь их не хранить.
   Без JS кнопки нет: те же контакты остаются в подвале. */
(function () {
  'use strict';
  var phone = document.querySelector('.site-footer a[href^="tel:"]');
  var social = document.querySelectorAll('.site-footer__social a');
  if (!phone) return;

  var box = document.createElement('div');
  box.className = 'fab';
  box.innerHTML =
    '<ul class="fab__menu" id="fab-menu"></ul>' +
    '<button class="fab__btn" type="button" aria-expanded="false" aria-controls="fab-menu">' +
      '<span class="fab__ring" aria-hidden="true"></span><span class="fab__ring fab__ring--late" aria-hidden="true"></span>' +
      '<svg class="fab__icon fab__icon--phone" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16.4v2.7a1.9 1.9 0 0 1-2.100 1.900A18.800 18.800 0 0 1 3 5.100 1.900 1.900 0 0 1 4.900 3h2.700a1.900 1.900 0 0 1 1.900 1.600c.1.900.3 1.700.6 2.500a1.900 1.900 0 0 1-.4 2L8.600 10.200a15 15 0 0 0 5.200 5.200l1.100-1.100a1.900 1.900 0 0 1 2-.4c.8.300 1.600.500 2.500.600A1.900 1.900 0 0 1 21 16.400Z"/><path d="M15 3.500a6 6 0 0 1 5.500 5.500M15 7a2.600 2.600 0 0 1 2 2"/></svg>' +
      '<svg class="fab__icon fab__icon--close" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
      '<span class="fab__label">Контакты</span>' +
    '</button>';
  var list = box.querySelector('ul');
  var btn = box.querySelector('button');

  function add(source, label, icon) {
    var a = source.cloneNode(false);
    a.removeAttribute('aria-label');
    a.className = 'fab__link';
    a.innerHTML = '<span class="fab__name"></span><span class="fab__dot" aria-hidden="true"></span>';
    a.firstChild.textContent = label;
    a.lastChild.appendChild(icon.cloneNode(true));
    var li = document.createElement('li');
    li.appendChild(a);
    li.style.setProperty('--i', social.length - list.children.length); // ближний к кнопке выезжает первым
    list.appendChild(li);
  }
  Array.prototype.forEach.call(social, function (a) { add(a, a.getAttribute('aria-label'), a.querySelector('svg')); });
  add(phone, phone.textContent, box.querySelector('.fab__icon--phone'));

  function toggle(open) {
    box.classList.toggle('is-open', open);
    if (open) box.classList.remove('is-calling');
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', function () { toggle(!box.classList.contains('is-open')); });
  list.addEventListener('click', function (e) { if (e.target.closest('a[href]')) toggle(false); });
  document.addEventListener('click', function (e) { if (!box.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && box.classList.contains('is-open')) { toggle(false); btn.focus(); }
  });
  box.addEventListener('focusout', function (e) { if (e.relatedTarget && !box.contains(e.relatedTarget)) toggle(false); });
  document.body.appendChild(box);

  // «Звонок»: трубка качается, круги расходятся. Серия короче 5 секунд, сама не зацикливается:
  // первый раз после загрузки, дальше при наведении и по мере прокрутки, не чаще раза в 10 секунд
  var BURST = 4400;
  var last = -Infinity;
  var lastY = window.scrollY;
  function call(gap) {
    if (box.classList.contains('is-open') || box.classList.contains('is-calling')) return;
    if (performance.now() - last < gap) return;
    last = performance.now();
    lastY = window.scrollY;
    box.classList.add('is-calling');
    setTimeout(function () { box.classList.remove('is-calling'); }, BURST);
  }
  btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') call(0); });
  window.addEventListener('scroll', function () {
    if (Math.abs(window.scrollY - lastY) > window.innerHeight) call(BURST + 10000);
  }, { passive: true });
  // на главной ждём, пока уйдёт прелоадер
  (function start() {
    if (document.documentElement.classList.contains('is-preloading')) { setTimeout(start, 200); return; }
    box.classList.add('is-ready');
    setTimeout(function () { call(0); }, 900);
  })();
})();
