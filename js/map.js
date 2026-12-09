/* Яндекс Карта в блоке «Контакты».
   JS API 2.1 без ключа, подключается сразу, как только разобрана страница
   (не ждёт загрузки картинок). Кнопка #loadMap
   скрыта и появляется только при ошибке загрузки как «Повторить загрузку карты».
   Координаты и подписи берутся из data-атрибутов #map. */
(function () {
  'use strict';

  var mapEl = document.getElementById('map');
  var button = document.getElementById('loadMap');
  if (!mapEl) return;

  var center = [parseFloat(mapEl.dataset.lat), parseFloat(mapEl.dataset.lon)];
  var started = false;

  // Красная капля с белой точкой, 44×58
  var PIN = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="58" viewBox="0 0 44 58">' +
    '<path d="M22 57C22 57 42 34.6 42 21.5 42 10.2 33 1 22 1S2 10.2 2 21.5C2 34.6 22 57 22 57Z" fill="#e02020" stroke="#fff" stroke-width="2"/>' +
    '<circle cx="22" cy="21" r="7" fill="#fff"/></svg>'
  );

  function init() {
    var map = new ymaps.Map('map', { center: center, zoom: 16 });

    var placemark = new ymaps.Placemark(center, {
      balloonContent: mapEl.dataset.balloon,
      hintContent: mapEl.dataset.title
    }, {
      iconLayout: 'default#image',
      iconImageHref: PIN,
      iconImageSize: [44, 58],
      iconImageOffset: [-22, -58]
    });

    map.controls.remove('geolocationControl');
    map.controls.remove('searchControl');
    map.controls.remove('trafficControl');
    map.controls.remove('typeSelector');
    map.controls.remove('fullscreenControl');
    map.controls.remove('rulerControl');
    // колесо мыши прокручивает страницу, а не масштабирует карту
    map.behaviors.disable('scrollZoom');
    // на телефоне карту двигают двумя пальцами, одним пальцем листается страница
    if (matchMedia('(pointer: coarse)').matches) map.behaviors.disable('drag');
    map.geoObjects.add(placemark);
  }

  function load() {
    if (started) return;
    started = true;
    if (button) {
      button.hidden = true;
      button.disabled = true;
    }
    var script = document.createElement('script');
    script.src = 'https://api-maps.yandex.ru/2.1/?lang=ru_RU';
    script.async = true;
    script.onload = function () { ymaps.ready(init); };
    script.onerror = function () {
      started = false;
      script.remove();
      if (button) {
        button.hidden = false;
        button.disabled = false;
      }
    };
    document.head.append(script);
  }

  if (button) button.addEventListener('click', load);

  load();
})();
