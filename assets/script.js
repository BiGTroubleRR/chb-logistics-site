document.addEventListener('DOMContentLoaded', function () {
  // "X years on the market": derived from the founding month so it keeps itself current.
  document.querySelectorAll('[data-founded]').forEach(function (el) {
    var parts = el.getAttribute('data-founded').split('-');
    var now = new Date();
    var years = now.getFullYear() - parseInt(parts[0], 10);
    if (now.getMonth() + 1 < parseInt(parts[1] || '1', 10)) years--;
    el.textContent = years + (el.getAttribute('data-unit') || '');
  });

  // Timeline: the last milestone always shows the current year.
  document.querySelectorAll('[data-current-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Timeline progress: the track fills up to today once the timeline is on screen.
  var timelineTrack = document.querySelector('.timeline-grid');
  if (timelineTrack) {
    if (!('IntersectionObserver' in window)) {
      timelineTrack.classList.add('is-in');
    } else {
      var trackObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { timelineTrack.classList.add('is-in'); trackObserver.disconnect(); }
        });
      }, { threshold: 0.35 });
      trackObserver.observe(timelineTrack);
    }
  }

  // Drone films: muted, looping, started when scrolled into view and paused when scrolled away.
  var films = document.querySelectorAll('.film-video');
  if (films.length) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      // No autoplay for people who asked for less motion: keep the poster and offer controls.
      films.forEach(function (video) { video.setAttribute('controls', ''); });
    } else {
      var filmObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var video = entry.target;
          if (entry.isIntersecting) {
            var started = video.play();
            if (started && started.catch) started.catch(function () {});
          } else {
            video.pause();
          }
        });
      }, { threshold: 0.35 });
      films.forEach(function (video) { filmObserver.observe(video); });
    }
  }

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

  // Warehouse map on touch screens (no hover): tap a country or one of its warehouses to switch its flag on,
  // tap again to switch it off. Each country is its own switch. Desktop keeps the hover behaviour.
  var flagMap = document.querySelector('.corridor-map');
  if (flagMap && window.matchMedia('(hover: none)').matches) {
    flagMap.addEventListener('click', function (e) {
      var node = e.target.closest ? e.target.closest('[data-country], .country-cz, .country-sk, .country-hu') : null;
      if (!node) return;
      var code = node.getAttribute('data-country');
      if (!code) {
        var m = /country-(cz|sk|hu)/.exec(node.getAttribute('class') || '');
        code = m && m[1];
      }
      if (code) flagMap.classList.toggle('show-' + code);
    });
  }

  // Everything below only adds the entrance/scroll animations; the CSS keeps those targets hidden
  // until .is-in is added, so nothing flashes visible first (and nothing depends on an external library).
  document.documentElement.classList.add('js-ready');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  function show(el, delaySeconds) {
    if (!el) return;
    el.style.setProperty('--d', (delaySeconds || 0) + 's');
    el.classList.add('is-in');
  }

  // Reveal once, as soon as a small part of the element enters the screen (works for very tall blocks too).
  function whenVisible(el, run) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { run(); return; }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            run();
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -8% 0px' }
    );
    observer.observe(el);
  }

  // ---------- Count a fact number up from 0 (keeps "04"-style zero padding) ----------
  function animateFactNumber(numEl, delaySeconds) {
    var raw = numEl.textContent.trim();
    var match = /^(\d+)(\D*)$/.exec(raw);
    if (!match) return;
    var suffix = match[2]; // e.g. the "+" in "400+", kept through the count-up
    var pad = match[1].length;
    var target = parseInt(match[1], 10);
    var duration = 900;
    var stepMs = 16;
    numEl.textContent = '0'.repeat(pad) + suffix; // the fact is still hidden, so this never flashes
    setTimeout(function () {
      var elapsed = 0;
      var timer = setInterval(function () {
        elapsed += stepMs;
        var progress = Math.min(elapsed / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        numEl.textContent = String(Math.round(eased * target)).padStart(pad, '0') + suffix;
        if (progress >= 1) clearInterval(timer);
      }, stepMs);
    }, delaySeconds * 1000);
  }

  // ---------- On-load entrances for whichever hero this page has ----------
  var heroInner = Array.from(document.querySelectorAll('.hero-title, .hero-sub, .hero-actions'));
  var heroPhoto = document.querySelector('.hero-photo');
  var facts = Array.from(document.querySelectorAll('.hero-fact'));
  var detailInner = Array.from(document.querySelectorAll('.detail-eyebrow, .detail-title'));
  var pageTitle = document.querySelector('.page-title');
  var factStart = heroInner.length * 0.08;
  facts.forEach(function (fact, i) {
    var numEl = fact.querySelector('.fact-num');
    if (numEl) animateFactNumber(numEl, factStart + i * 0.08);
  });
  // two frames so the hidden state is painted before the transition starts
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      heroInner.forEach(function (el, i) { show(el, i * 0.08); });
      show(heroPhoto, 0.2);
      facts.forEach(function (fact, i) { show(fact, factStart + i * 0.08); });
      detailInner.forEach(function (el, i) { show(el, i * 0.08); });
      show(pageTitle, 0);
    });
  });

  // ---------- Scroll-triggered reveals below the fold ----------
  document.querySelectorAll('.mission-grid, .contact-grid, .cta-band, .overview-grid, .footer-top, .network-grid, .fleet-stats').forEach(function (el) {
    whenVisible(el, function () { show(el, 0); });
  });

  // Drone films: the blue background and the video share one trigger, so they fade in together.
  document.querySelectorAll('.film').forEach(function (film) {
    whenVisible(film, function () {
      show(film, 0);
      show(film.querySelector('.film-video'), 0);
    });
  });

  // Warehouse network map: lines draw in first, then each marker pops in in sequence.
  var corridorMap = document.querySelector('.corridor-map');
  if (corridorMap) {
    corridorMap.querySelectorAll('.corridor-line path').forEach(function (path, i) { path.style.setProperty('--k', i); });
    corridorMap.querySelectorAll('.corridor-marker').forEach(function (marker, i) { marker.style.setProperty('--k', i); });
    whenVisible(corridorMap, function () { corridorMap.classList.add('is-in'); });
  }

  // Business rows: each fades in from the left as it individually scrolls into view.
  document.querySelectorAll('.biz-row').forEach(function (row) {
    whenVisible(row, function () { show(row, 0); });
  });

  // Timeline: the text of each milestone fades up; the dots stay on the rail so they never slide out of line.
  var timelineGrid = document.querySelector('.timeline-grid');
  if (timelineGrid) {
    whenVisible(timelineGrid, function () {
      timelineGrid.querySelectorAll('.timeline-item').forEach(function (item, i) {
        Array.from(item.children).forEach(function (child) { show(child, i * 0.08); });
      });
    });
  }

  var detailServices = document.querySelector('.detail-services');
  if (detailServices) {
    whenVisible(detailServices, function () {
      detailServices.querySelectorAll('.service-block').forEach(function (block, i) { show(block, i * 0.1); });
    });
  }
});
