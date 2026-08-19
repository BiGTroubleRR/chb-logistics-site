document.addEventListener('DOMContentLoaded', function () {
  var toggle = document.querySelector('.nav-toggle');
  var mobileNav = document.querySelector('.nav-mobile');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  var form = document.querySelector('.contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      var button = form.querySelector('.btn-submit');
      var originalLabel = button.textContent;

      button.disabled = true;
      button.textContent = button.getAttribute('data-sending') || originalLabel;
      if (note) note.classList.remove('is-success', 'is-error');

      var data = Object.fromEntries(new FormData(form).entries());

      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
        .then(function (res) {
          if (!res.ok) throw new Error('request_failed');
          return res.json();
        })
        .then(function () {
          if (note) {
            note.textContent = note.getAttribute('data-success');
            note.classList.add('is-success');
          }
          form.reset();
        })
        .catch(function () {
          if (note) {
            note.textContent = note.getAttribute('data-error');
            note.classList.add('is-error');
          }
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = originalLabel;
        });
    });
  }
});
