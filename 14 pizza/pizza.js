$(document).ready(function () {
  const phoneFormat = /^8-\d{3}-\d{3}-\d{2}-\d{2}$/;
  const orderFormat = /^\S.*\s[-–—]\s*[1-9]\d*$/;

  let loadedAddress = '';

  $('#phone').on('change', function () {
    if (checkPhone()) loadAddress();
  });

  function loadAddress() {
    const phone = $('#phone').val().trim();

    $.post('/address', { phone: phone })
      .done(function (data) {
        if (phone !== $('#phone').val().trim()) return;

        if (data.found) {
          $('#address').val(data.address);
          loadedAddress = data.address;
          showComment('#phone', 'Телефон найден, адрес загружен', 'ok');
          showComment('#address', '', '');
        } else {
          if ($('#address').val() === loadedAddress) $('#address').val('');
          loadedAddress = '';
          showComment('#phone', 'Новый телефон, введите адрес', '');
        }
      })
      .fail(function () {
        showComment('#phone', 'Нет связи с сервером', 'error');
      });
  }

  function checkPhone() {
    const valid = phoneFormat.test($('#phone').val().trim());
    if (!valid) showComment('#phone', 'Нужен формат 8-123-456-78-90', 'error');
    return valid;
  }

  function checkOrder() {
    const lines = $('#order').val().split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '');
    const valid = lines.length > 0 && lines.every((line) => orderFormat.test(line));
    showComment(
      '#order',
      valid ? '' : 'Каждая строка в формате: Пицца с грибами - 4',
      valid ? '' : 'error'
    );
    return valid;
  }

  function checkAddress() {
    const valid = $('#address').val().trim() !== '';
    showComment('#address', valid ? '' : 'Введите адрес доставки', valid ? '' : 'error');
    return valid;
  }

  $('#form').on('submit', function (event) {
    const results = [checkPhone(), checkOrder(), checkAddress()];
    if (results.includes(false)) event.preventDefault();
  });

  function showComment(field, text, type) {
    $(field + '-comment').text(text).attr('class', 'comment ' + type);
  }
});