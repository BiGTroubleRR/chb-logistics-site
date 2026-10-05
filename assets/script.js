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
    // menu items arrive one after another when opening and leave in reverse order when closing (delays set in CSS)
    var menuItems = mobileNav.querySelectorAll(':scope > ul > li, :scope > .nav-mobile-foot');
    menuItems.forEach(function (el, i) {
      el.style.setProperty('--i', i);
      el.style.setProperty('--r', menuItems.length - 1 - i);
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Contact form: instead of posting to a server, open the visitor's mail program with the message
  // already written and addressed to the company, so they only have to press Send.
  var form = document.querySelector('.contact-form');
  if (form) {
    var MAIL_TO = 'info@chb-prague.com';
    var mailText = {
      cs: { subject: 'Zpráva z webu CHB Logistics', name: 'Jméno', email: 'E-mail', message: 'Zpráva' },
      en: { subject: 'Message from the CHB Logistics website', name: 'Name', email: 'Email', message: 'Message' }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      var data = Object.fromEntries(new FormData(form).entries());
      if (note) note.classList.remove('is-success', 'is-error');

      if (!data.company) { // hidden spam-trap field stays empty for real visitors; bots get no email opened
        var t = mailText[data.lang] || mailText.cs;
        var fullName = (data.fname + ' ' + data.lname).trim();
        var body = t.name + ': ' + fullName + '\n' + t.email + ': ' + data.email + '\n\n' + t.message + ':\n' + data.message;
        window.location.href = 'mailto:' + MAIL_TO +
          '?subject=' + encodeURIComponent(t.subject + ' – ' + fullName) +
          '&body=' + encodeURIComponent(body);
      }

      if (note) {
        note.textContent = note.getAttribute('data-success');
        note.classList.add('is-success');
      }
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

  // Scroll progress bar on the bottom edge of the header (0 at the top of the page, 1 at the bottom).
  var siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    var progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    siteHeader.appendChild(progressBar);

    var progressQueued = false;
    var updateProgress = function () {
      progressQueued = false;
      var scrollable = document.documentElement.scrollHeight - window.innerHeight;
      var p = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressBar.style.transform = 'scaleX(' + p + ')';

      // big logo at the top, smaller once scrolled (two thresholds so it does not flicker at the edge)
      var y = window.scrollY;
      var root = document.documentElement;
      if (y > 40) root.classList.add('is-scrolled');
      else if (y < 10) root.classList.remove('is-scrolled');
    };
    var queueProgress = function () {
      if (!progressQueued) { progressQueued = true; requestAnimationFrame(updateProgress); }
    };
    window.addEventListener('scroll', queueProgress, { passive: true });
    window.addEventListener('resize', queueProgress);
    window.addEventListener('load', queueProgress);
    if ('ResizeObserver' in window) new ResizeObserver(queueProgress).observe(document.body); // page height changes (images, typewriter)
    updateProgress();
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
  var heroInner = Array.from(document.querySelectorAll('.motto, .hero-title, .hero-sub, .hero-actions'));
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
  document.querySelectorAll('.contact-grid, .cta-band, .overview-grid, .footer-top, .network-grid, .fleet-stats').forEach(function (el) {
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

  // Business pages: every row reveals as it scrolls into view (they are tall, so not all at once).
  document.querySelectorAll('.detail-services .service-block').forEach(function (block) {
    whenVisible(block, function () { show(block, 0); });
  });
  // CTA band: types out questions a visitor might be asking, one after another. Runs only while it is on screen.
  document.querySelectorAll('.cta-type').forEach(function (box) {
    var questions = Array.from(box.querySelectorAll('.cta-type-q')).map(function (el) { return el.textContent.trim(); });
    if (questions.length < 2) return;

    var live = document.createElement('span');
    live.className = 'cta-type-live';
    live.setAttribute('aria-hidden', 'true');
    var typed = document.createElement('span');
    var cursor = document.createElement('span');
    cursor.className = 'cta-type-cursor';
    live.appendChild(typed);
    live.appendChild(cursor);
    box.appendChild(live);

    var index = 0, pos = 0, deleting = false, timer = null, inView = false;

    function step() {
      var q = questions[index];
      if (!deleting) {
        pos++;
        typed.textContent = q.slice(0, pos);
        if (pos === q.length) { deleting = true; timer = setTimeout(step, 2200); return; }
        timer = setTimeout(step, 45);
      } else {
        pos--;
        typed.textContent = q.slice(0, pos);
        if (pos === 0) { deleting = false; index = (index + 1) % questions.length; timer = setTimeout(step, 350); return; }
        timer = setTimeout(step, 10);
      }
    }
    function run() {
      clearTimeout(timer);
      if (inView && !document.hidden) {
        box.classList.add('is-typing');
        timer = setTimeout(step, 300);
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        run();
      }, { threshold: 0.3 }).observe(box);
      document.addEventListener('visibilitychange', run);
    }
  });
});
