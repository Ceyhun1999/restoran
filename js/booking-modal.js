/* Модальное окно брони: открывается со всех кнопок «Забронировать столик» на любой странице.
   Подключать ДО lead.js (проверка и отправка формы) и main.js (остановка плавной прокрутки).
   Разметка формы повторяет блок #booking на главной, id полей с префиксом bm-.
   Без JS ссылки по-прежнему ведут на блок брони: href не менять. */
(function () {
  'use strict';

  var links = document.querySelectorAll('a[href$="#booking"]');
  var dialog = document.createElement('dialog');
  if (!links.length || typeof dialog.showModal !== 'function') return;

  dialog.className = 'booking-modal';
  dialog.setAttribute('aria-labelledby', 'bm-title');
  dialog.innerHTML = [
    '<div class="booking__card booking-modal__card">',
    '<h2 class="booking-modal__title" id="bm-title" tabindex="-1" autofocus>Бронь столика</h2>',
    '<button class="booking-modal__close" type="button" data-booking-close aria-label="Закрыть окно брони">',
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    '</button>',
    '<form class="lead-form" data-lead-form="booking" novalidate>',
    '<p class="booking-modal__note">Оставьте заявку, администратор перезвонит и&nbsp;подтвердит бронь.</p>',
    '<div class="lead-form__row lead-form__row--visit">',
    '<div class="field field--date">',
    '<label for="bm-date">Дата</label>',
    '<input id="bm-date" name="date" type="date" required autocomplete="off" aria-describedby="bm-date-err">',
    '<div class="field__quick" role="group" aria-label="Быстрый выбор даты">',
    '<button class="chip chip--btn chip--sm" type="button" data-date-quick="0">Сегодня</button>',
    '<button class="chip chip--btn chip--sm" type="button" data-date-quick="1">Завтра</button>',
    '</div>',
    '<p class="field__error" id="bm-date-err" hidden></p>',
    '</div>',
    '<div class="field">',
    '<label for="bm-time">Время</label>',
    '<input id="bm-time" name="time" type="time" step="900" required autocomplete="off" aria-describedby="bm-time-err">',
    '<p class="field__error" id="bm-time-err" hidden></p>',
    '</div>',
    '<fieldset class="field field--guests" aria-describedby="bm-guests-err">',
    '<legend>Гостей</legend>',
    '<div class="chips"><label class="chip"><input type="radio" name="guestsPreset" value="1"><span>1</span></label><label class="chip"><input type="radio" name="guestsPreset" value="2" checked><span>2</span></label><label class="chip"><input type="radio" name="guestsPreset" value="3"><span>3</span></label><label class="chip"><input type="radio" name="guestsPreset" value="4"><span>4</span></label><label class="chip"><input type="radio" name="guestsPreset" value="5"><span>5</span></label><label class="chip"><input type="radio" name="guestsPreset" value="6"><span>6</span></label><label class="chip"><input type="radio" name="guestsPreset" value="more" aria-label="Больше шести"><span aria-hidden="true">7+</span></label></div>',
    '<div class="field__more" data-guests-more hidden>',
    '<label class="visually-hidden" for="bm-guests">Сколько гостей</label>',
    '<input id="bm-guests" name="guests" type="number" inputmode="numeric" min="7" max="100" placeholder="Сколько гостей…" autocomplete="off" aria-describedby="bm-guests-err">',
    '</div>',
    '<p class="field__error" id="bm-guests-err" hidden></p>',
    '</fieldset>',
    '</div>',
    '<div class="lead-form__row lead-form__row--guest">',
    '<div class="field">',
    '<label for="bm-name">Имя</label>',
    '<input id="bm-name" name="name" type="text" required autocomplete="given-name" aria-describedby="bm-name-err">',
    '<p class="field__error" id="bm-name-err" hidden></p>',
    '</div>',
    '<div class="field">',
    '<label for="bm-phone">Телефон</label>',
    '<input id="bm-phone" name="phone" type="tel" inputmode="tel" required autocomplete="tel" placeholder="+7 900 123-45-67" aria-describedby="bm-phone-err">',
    '<p class="field__error" id="bm-phone-err" hidden></p>',
    '</div>',
    '<div class="field field--comment">',
    '<label for="bm-comment">Пожелания <span class="field__opt">необязательно</span></label>',
    '<textarea id="bm-comment" name="comment" rows="1" autocomplete="off" placeholder="Столик у окна…"></textarea>',
    '</div>',
    '</div>',
    '<div class="lead-form__trap" aria-hidden="true">',
    '<label for="bm-site">Не заполняйте это поле</label>',
    '<input id="bm-site" name="website" type="text" tabindex="-1" autocomplete="off">',
    '</div>',
    '<div class="lead-form__end">',
    '<div class="field">',
    '<label class="check">',
    '<input name="consent" type="checkbox" required aria-describedby="bm-consent-err">',
    '<span>Согласен на&nbsp;обработку персональных данных по&nbsp;<a href="privacy.html" target="_blank" rel="noopener">политике конфиденциальности<span class="visually-hidden"> (откроется в новой вкладке)</span></a></span>',
    '</label>',
    '<p class="field__error" id="bm-consent-err" hidden></p>',
    '</div>',
    '<div class="lead-form__foot">',
    '<button class="btn btn--gold" type="submit" data-lead-submit>',
    '<span data-lead-submit-text>Забронировать столик</span>',
    '</button>',
    '<p class="lead-form__status" data-lead-status role="alert" hidden></p>',
    '</div>',
    '</div>',
    '</form>',
    '<div class="lead-success" data-lead-success tabindex="-1" hidden>',
    '<p class="lead-success__title">Заявка отправлена</p>',
    '<p class="lead-success__text">Администратор свяжется с&nbsp;вами для подтверждения.</p>',
    '<button class="btn btn--outline" type="button" data-lead-again>Отправить ещё одну заявку</button>',
    '</div>',
    '</div>'
  ].join('\n');
  document.body.appendChild(dialog);

  links.forEach(function (link) { link.setAttribute('aria-haspopup', 'dialog'); });

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[href$="#booking"]');
    // Ctrl/Cmd/Shift + клик оставляем браузеру: ссылка откроется в новой вкладке
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) return;
    dialog.showModal();
    dialog.scrollTop = 0;
  });

  dialog.querySelector('[data-booking-close]').addEventListener('click', function () { dialog.close(); });

  // Клик мимо карточки закрывает окно. Смотрим на начало нажатия, чтобы выделение текста
  // мышью с отпусканием за краем карточки ничего не закрывало.
  var pressedOutside = false;
  dialog.addEventListener('pointerdown', function (event) { pressedOutside = event.target === dialog; });
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog && pressedOutside) dialog.close();
  });

  // Введённое сохраняется до следующего открытия; после отправленной заявки форма снова чистая
  dialog.addEventListener('close', function () {
    var success = dialog.querySelector('[data-lead-success]');
    if (success.hidden) return;
    success.hidden = true;
    dialog.querySelector('[data-lead-form]').hidden = false;
  });
})();
