document.addEventListener('DOMContentLoaded', function () {
  // Mobile nav toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) toggle.addEventListener('click', function () { nav.classList.toggle('open'); });

  // Confirm before destructive actions
  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (!window.confirm(form.getAttribute('data-confirm'))) e.preventDefault();
    });
  });

  // Auto-dismiss flash messages
  var alertBox = document.querySelector('.alert');
  if (alertBox) {
    setTimeout(function () {
      alertBox.style.opacity = '0';
      setTimeout(function () { alertBox.remove(); }, 400);
    }, 5000);
  }

  // "All present / All absent" buttons on the marking page
  document.querySelectorAll('[data-mark-all]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-mark-all');
      document.querySelectorAll('#markForm input[type="radio"][value="' + value + '"]').forEach(function (r) {
        r.checked = true;
      });
    });
  });

  // Auto-submit-friendly date range sanity: "to" cannot precede "from"
  var from = document.querySelector('input[name="from"]');
  var to = document.querySelector('input[name="to"]');
  if (from && to) {
    var sync = function () { to.min = from.value || ''; from.max = to.value || ''; };
    from.addEventListener('change', sync);
    to.addEventListener('change', sync);
    sync();
  }
});
