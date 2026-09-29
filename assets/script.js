import { animate, stagger } from 'https://cdn.jsdelivr.net/npm/motion@11.11.13/+esm';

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

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || typeof animate !== 'function') return;

  // ---------- Count a fact number up from 0 (keeps "04"-style zero padding) ----------
  // Motion's DOM animate() runs on the native Web Animations API here, which doesn't
  // expose a per-frame onUpdate hook — so the count-up itself is a small plain timer loop.
  function animateFactNumber(numEl, delaySeconds) {
    var raw = numEl.textContent.trim();
    var match = /^(\d+)(\D*)$/.exec(raw);
    if (!match) return;
    var suffix = match[2]; // e.g. the "+" in "400+", kept through the count-up
    var pad = match[1].length;
    var target = parseInt(match[1], 10);
    var duration = 900;
    var stepMs = 16;
    numEl.textContent = '0'.repeat(pad) + suffix;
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

  function animateFacts(facts, startDelay) {
    facts.forEach(function (fact, i) {
      var delay = startDelay + i * 0.08;
      animate(fact, { opacity: [0, 1], y: [16, 0] }, { duration: 0.5, delay: delay, ease: 'easeOut' });
      var numEl = fact.querySelector('.fact-num');
      if (numEl) animateFactNumber(numEl, delay);
    });
  }

  // ---------- On-load entrances for whichever hero this page has ----------
  var heroInner = Array.from(document.querySelectorAll('.hero-title, .hero-sub, .hero-actions'));
  if (heroInner.length) {
    animate(heroInner, { opacity: [0, 1], y: [18, 0] }, { duration: 0.55, delay: stagger(0.08), ease: 'easeOut' });
  }
  var heroPhoto = document.querySelector('.hero-photo');
  if (heroPhoto) {
    animate(heroPhoto, { opacity: [0, 1] }, { duration: 0.8, delay: 0.2, ease: 'easeOut' });
  }
  animateFacts(document.querySelectorAll('.hero-fact'), heroInner.length * 0.08);

  var detailInner = Array.from(document.querySelectorAll('.detail-eyebrow, .detail-title'));
  if (detailInner.length) {
    animate(detailInner, { opacity: [0, 1], y: [18, 0] }, { duration: 0.5, delay: stagger(0.08), ease: 'easeOut' });
  }

  var pageTitle = document.querySelector('.page-title');
  if (pageTitle) {
    animate(pageTitle, { opacity: [0, 1], y: [18, 0] }, { duration: 0.5, ease: 'easeOut' });
  }

  // ---------- Scroll-triggered reveals below the fold ----------
  // Plain IntersectionObserver drives the trigger; Motion's animate() does the tween.
  function revealOnce(el, threshold, run) {
    if (!el) return;
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            run();
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: threshold }
    );
    observer.observe(el);
  }

  document.querySelectorAll('.mission-grid, .contact-grid, .cta-band, .overview-grid, .footer-top, .film-video, .network-grid, .fleet-stats').forEach(function (el) {
    revealOnce(el, 0.2, function () {
      animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: 0.5, ease: 'easeOut' });
    });
  });

  // Warehouse network map: lines draw in first, then each marker pops in in sequence.
  var corridorMap = document.querySelector('.corridor-map');
  if (corridorMap) {
    revealOnce(corridorMap, 0.2, function () {
      var lines = corridorMap.querySelectorAll('.corridor-line path');
      var markers = corridorMap.querySelectorAll('.corridor-marker');
      animate(Array.from(lines), { opacity: [0, 1] }, { duration: 0.5, delay: stagger(0.05), ease: 'easeOut' });
      setTimeout(function () {
        animate(Array.from(markers), { opacity: [0, 1] }, { duration: 0.35, delay: stagger(0.06), ease: 'easeOut' });
      }, 250);
    });
  }

  // Business rows: each fades in from the left as it individually scrolls into view.
  document.querySelectorAll('.biz-row').forEach(function (row) {
    revealOnce(row, 0.3, function () {
      animate(row, { opacity: [0, 1], x: [-24, 0] }, { duration: 0.45, ease: 'easeOut' });
    });
  });

  var timelineGrid = document.querySelector('.timeline-grid');
  var timelineItems = document.querySelectorAll('.timeline-item');
  if (timelineGrid && timelineItems.length) {
    revealOnce(timelineGrid, 0.2, function () {
      animate(Array.from(timelineItems), { opacity: [0, 1], y: [20, 0] }, { duration: 0.45, delay: stagger(0.08), ease: 'easeOut' });
    });
  }

  var detailServices = document.querySelector('.detail-services');
  var serviceBlocks = document.querySelectorAll('.service-block');
  if (detailServices && serviceBlocks.length) {
    revealOnce(detailServices, 0.2, function () {
      animate(Array.from(serviceBlocks), { opacity: [0, 1], y: [20, 0] }, { duration: 0.45, delay: stagger(0.1), ease: 'easeOut' });
    });
  }
});
