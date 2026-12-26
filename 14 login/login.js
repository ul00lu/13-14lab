$(document).ready(function () {
  $('#name').on('input', function () {
    const name = $(this).val().trim();

    if (name === '') {
      showComment('Введите логин', '');
      return;
    }

    $.get('/check', { name: name })
      .done(function (data) {
        if (name !== $('#name').val().trim()) return;

        if (data === 'yes') {
          showComment('Логин свободен', 'ok');
        } else if (data === 'no') {
          showComment('Логин занят', 'error');
        } else {
          showComment('Произошла ошибка', 'error');
        }
      })
      .fail(function () {
        showComment('Нет связи с сервером', 'error');
      });
  });

  function showComment(text, type) {
    $('#comment').text(text).attr('class', 'comment ' + type);
  }
});