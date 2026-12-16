/* Заявки с сайта: бронь столика (и позже — заявка на мероприятие).

   ТОЧКА ПОДКЛЮЧЕНИЯ. Когда канал приёма заявок будет согласован (Telegram-бот, почта, CRM),
   впишите сюда адрес обработчика, который принимает POST с JSON:
     { form, date, time, guests, name, phone, comment, page, sentAt }
   и отвечает статусом 2xx при успехе. */
var LEAD_ENDPOINT = null;

(function () {
  'use strict';

  // Предпросмотр на своём компьютере: канала ещё нет, поэтому заявка никуда не уходит,
  // а форма показывает все состояния. ?lead=error в адресе — посмотреть состояние ошибки.
  var isPreview = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);

  function submitLead(data) {
    if (LEAD_ENDPOINT) {
      return fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
      });
    }
    if (isPreview) {
      console.info('[Заявка] Канал приёма не подключён, заявка не отправлена. Данные:', data);
      return new Promise(function (resolve, reject) {
        setTimeout(/[?&]lead=error\b/.test(location.search) ? function () { reject(new Error('demo')); } : resolve, 900);
      });
    }
    // На опубликованном сайте без подключённого канала гостю нельзя показывать «отправлено»
    return Promise.reject(new Error('LEAD_ENDPOINT не задан'));
  }

  var MESSAGES = {
    date: 'Выберите дату',
    datePast: 'Эта дата уже прошла',
    time: 'Выберите время',
    guests: 'Укажите число гостей — от 1',
    guestsMax: 'Для такой компании лучше оставить заявку на зал',
    name: 'Напишите, как к вам обращаться',
    phone: 'Укажите телефон, чтобы администратор мог перезвонить',
    phoneShort: 'Проверьте номер: в нём не хватает цифр',
    consent: 'Без согласия мы не можем принять заявку'
  };

  // Число гостей: выбранный чип 1–6 или число из поля «Больше»
  function guestsValue(form) {
    var preset = form.querySelector('input[name="guestsPreset"]:checked');
    if (preset && preset.value !== 'more') return Number(preset.value);
    return Number(form.elements.guests.value);
  }

  function isoDate(offsetDays) {
    var d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function todayISO() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function validate(form) {
    var f = form.elements;
    var errors = {};
    if (!f.date.value) errors.date = MESSAGES.date;
    else if (f.date.value < todayISO()) errors.date = MESSAGES.datePast;
    if (!f.time.value) errors.time = MESSAGES.time;
    var guests = guestsValue(form);
    if (!(guests >= 1)) errors.guests = MESSAGES.guests;
    else if (guests > 100) errors.guests = MESSAGES.guestsMax;
    if (!f.name.value.trim()) errors.name = MESSAGES.name;
    var digits = f.phone.value.replace(/\D/g, '');
    if (!digits) errors.phone = MESSAGES.phone;
    else if (digits.length < 10) errors.phone = MESSAGES.phoneShort;
    if (!f.consent.checked) errors.consent = MESSAGES.consent;
    return errors;
  }

  function showError(input, text) {
    if (!input) return;
    var box = document.getElementById(input.getAttribute('aria-describedby'));
    if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    if (box) { box.textContent = text || ''; box.hidden = !text; }
  }

  document.querySelectorAll('[data-lead-form]').forEach(function (form) {
    var panel = form.parentElement;
    var button = form.querySelector('[data-lead-submit]');
    var buttonText = form.querySelector('[data-lead-submit-text]');
    var status = form.querySelector('[data-lead-status]');
    var success = panel.querySelector('[data-lead-success]');
    var again = panel.querySelector('[data-lead-again]');
    var idleText = buttonText.textContent;
    var sending = false;

    form.elements.date.min = todayISO();

    // Быстрые кнопки «Сегодня / Завтра» заполняют поле даты
    var quick = Array.prototype.slice.call(form.querySelectorAll('[data-date-quick]'));
    var syncQuick = function () {
      quick.forEach(function (b) {
        var on = form.elements.date.value === isoDate(Number(b.getAttribute('data-date-quick')));
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    quick.forEach(function (b) {
      b.addEventListener('click', function () {
        form.elements.date.value = isoDate(Number(b.getAttribute('data-date-quick')));
        showError(form.elements.date, '');
        syncQuick();
      });
    });
    form.elements.date.addEventListener('input', syncQuick);
    form.elements.date.addEventListener('change', syncQuick);
    syncQuick();

    // «Больше» в числе гостей открывает поле для точного числа
    var moreBox = form.querySelector('[data-guests-more]');
    var guestsGroup = form.querySelector('.field--guests');
    form.addEventListener('change', function (e) {
      if (e.target.name !== 'guestsPreset' || !moreBox) return;
      var more = e.target.value === 'more';
      moreBox.hidden = !more;
      showError(guestsGroup, '');
      if (more) form.elements.guests.focus();
    });

    // Ошибка поля снимается, как только его исправили
    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') showError(e.target, '');
    });
    form.addEventListener('change', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') showError(e.target, '');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return; // защита от повторной отправки
      status.hidden = true;

      var errors = validate(form);
      var firstInvalid = null;
      ['date', 'time', 'guests', 'name', 'phone', 'consent'].forEach(function (name) {
        var input = name === 'guests' ? guestsGroup : form.elements[name];
        showError(input, errors[name]);
        if (errors[name] && !firstInvalid) {
          firstInvalid = name === 'guests'
            ? (moreBox && !moreBox.hidden ? form.elements.guests : form.querySelector('input[name="guestsPreset"]'))
            : input;
        }
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      if (form.elements.website.value) return; // ловушка сработала: это бот

      sending = true;
      button.setAttribute('aria-busy', 'true');
      buttonText.textContent = 'Отправляем…';

      submitLead({
        form: form.getAttribute('data-lead-form'),
        date: form.elements.date.value,
        time: form.elements.time.value,
        guests: guestsValue(form),
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        comment: form.elements.comment.value.trim(),
        page: location.href,
        sentAt: new Date().toISOString()
      }).then(function () {
        form.hidden = true;
        success.hidden = false;
        success.focus();
        form.reset();
        if (moreBox) moreBox.hidden = true;
        syncQuick();
      }).catch(function () {
        status.innerHTML = 'Не удалось отправить заявку. Попробуйте ещё раз или позвоните: <a href="tel:+79014040919">+7&nbsp;(901)&nbsp;404-09-19</a>';
        status.hidden = false;
      }).then(function () {
        sending = false;
        button.removeAttribute('aria-busy');
        buttonText.textContent = idleText;
      });
    });

    if (again) {
      again.addEventListener('click', function () {
        success.hidden = true;
        form.hidden = false;
        form.elements.date.focus();
      });
    }
  });
})();
