document.addEventListener('DOMContentLoaded', function () {
  // LinkedIn post: the embed is heavy (scripts, cookies), so it loads only when the visitor scrolls close to it.
  var linkedinFrame = document.querySelector('iframe[data-src]');
  if (linkedinFrame) {
    var loadLinkedin = function () { linkedinFrame.src = linkedinFrame.getAttribute('data-src'); linkedinFrame.removeAttribute('data-src'); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries, observer) {
        if (entries[0].isIntersecting) { observer.disconnect(); loadLinkedin(); }
      }, { rootMargin: '700px 0px' }).observe(linkedinFrame);
    } else { loadLinkedin(); }
  }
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
    // open / close in one place; the button label follows the state, Esc closes the menu and returns focus to the button
    var closeLabels = { cs: 'Zavřít menu', en: 'Close menu', hu: 'Menü bezárása' };
    var openLabel = toggle.getAttribute('aria-label');
    var closeLabel = closeLabels[document.documentElement.lang] || closeLabels.en;
    if (!mobileNav.id) mobileNav.id = 'nav-mobile';
    toggle.setAttribute('aria-controls', mobileNav.id);
    var setMenu = function (open) {
      mobileNav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? closeLabel : openLabel);
    };
    toggle.addEventListener('click', function () { setMenu(!mobileNav.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    // menu items arrive one after another when opening and leave in reverse order when closing (delays set in CSS)
    var menuItems = mobileNav.querySelectorAll(':scope > ul > li, :scope > .nav-mobile-foot');
    menuItems.forEach(function (el, i) {
      el.style.setProperty('--i', i);
      el.style.setProperty('--r', menuItems.length - 1 - i);
    });
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }

  // Contact form: instead of posting to a server, open the visitor's mail program with the message
  // already written and addressed to the company, so they only have to press Send.
  var form = document.querySelector('.contact-form');
  if (form) {
    // Address and company name come from the form (data-mailto / data-site), so every site in the group can reuse this.
    var MAIL_TO = form.getAttribute('data-mailto') || 'info@chb-prague.com';
    var SITE = form.getAttribute('data-site') || 'CHB Logistics';
    var mailText = {
      cs: { subject: 'Zpráva z webu ' + SITE, name: 'Jméno', email: 'E-mail', message: 'Zpráva' },
      en: { subject: 'Message from the ' + SITE + ' website', name: 'Name', email: 'Email', message: 'Message' },
      hu: { subject: 'Üzenet a(z) ' + SITE + ' weboldalról', name: 'Név', email: 'E-mail', message: 'Üzenet' }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      var data = Object.fromEntries(new FormData(form).entries());
      if (note) note.classList.remove('is-success', 'is-error');

      if (!data.xq_trap) { // hidden spam-trap field stays empty for real visitors; bots get no email opened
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
        // Fallback for visitors without a mail program: a button that copies the address.
        if (!form.querySelector('.copy-mail')) {
          var copyText = { cs: ['Kopírovat e-mail', 'Zkopírováno'], en: ['Copy email address', 'Copied'], hu: ['E-mail cím másolása', 'Másolva'] }[data.lang] || ['Kopírovat e-mail', 'Zkopírováno'];
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'copy-mail';
          btn.textContent = copyText[0];
          btn.addEventListener('click', function () {
            var done = function () { btn.textContent = copyText[1]; };
            if (navigator.clipboard) navigator.clipboard.writeText(MAIL_TO).then(done, function () { window.prompt(MAIL_TO, MAIL_TO); });
            else window.prompt(MAIL_TO, MAIL_TO);
          });
          note.insertAdjacentElement('afterend', btn);
        }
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

  // Shipment growth chart: an area chart drawn as inline SVG. History in data-points ("year:value,..."), the faded
  // "ambition" continuation in data-future. The last history point is "today".
  document.querySelectorAll('.growth-chart').forEach(function (box) {
    var NS = 'http://www.w3.org/2000/svg';
    function parse(attr) {
      return (box.getAttribute(attr) || '').split(',').filter(Boolean).map(function (p) {
        var a = p.split(':');
        return { x: +a[0], y: +a[1] };
      });
    }
    var pts = parse('data-points');
    var future = parse('data-future');
    var todayLabel = box.getAttribute('data-today-label') || '';
    var futureLabel = box.getAttribute('data-future-label') || '';
    var locale = box.getAttribute('data-locale') === 'cs' ? 'cs-CZ' : 'en-GB';
    var fmt = new Intl.NumberFormat(locale);
    var yMax = 16000;   // top of the axis: just above the 2030 ambition (15,500)

    function el(name, attrs, parent) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(n);
      return n;
    }

    // smooth curve through the points that never overshoots (monotone cubic)
    function curve(P) {
      var n = P.length, d = [], m = [], i;
      for (i = 0; i < n - 1; i++) d[i] = (P[i + 1].y - P[i].y) / (P[i + 1].x - P[i].x);
      m[0] = d[0]; m[n - 1] = d[n - 2];
      for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
      for (i = 0; i < n - 1; i++) {
        if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
        var a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b;
        if (h > 9) { var t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
      }
      var path = 'M' + P[0].x + ',' + P[0].y;
      for (i = 0; i < n - 1; i++) {
        var dx = (P[i + 1].x - P[i].x) / 3;
        path += ' C' + (P[i].x + dx) + ',' + (P[i].y + m[i] * dx) + ' ' + (P[i + 1].x - dx) + ',' + (P[i + 1].y - m[i + 1] * dx) + ' ' + P[i + 1].x + ',' + P[i + 1].y;
      }
      return path;
    }

    function draw() {
      var W = Math.max(box.clientWidth, 240);
      var H = Math.round(Math.min(320, Math.max(220, W * 0.37)));
      var L = W < 520 ? 44 : 56, R = 22, T = 30, B = 34;
      var iw = W - L - R, ih = H - T - B;
      var today = pts[pts.length - 1];
      var x0 = pts[0].x, x1 = future.length ? future[future.length - 1].x : today.x;
      var sx = function (v) { return L + (v - x0) / (x1 - x0) * iw; };
      var sy = function (v) { return T + ih - v / yMax * ih; };

      box.querySelectorAll('svg').forEach(function (n) { n.remove(); });
      var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'aria-hidden': 'true' });
      box.appendChild(svg);

      var defs = el('defs', {}, svg);
      var grad = el('linearGradient', { id: 'growth-grad', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: '0%', 'stop-color': '#7F6ACE', 'stop-opacity': '0.55' }, grad);
      el('stop', { offset: '100%', 'stop-color': '#7F6ACE', 'stop-opacity': '0.02' }, grad);
      var gradF = el('linearGradient', { id: 'growth-grad-f', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: '0%', 'stop-color': '#7F6ACE', 'stop-opacity': '0.14' }, gradF);
      el('stop', { offset: '100%', 'stop-color': '#7F6ACE', 'stop-opacity': '0' }, gradF);
      var clip = el('clipPath', { id: 'growth-clip' }, defs);
      el('rect', { 'class': 'g-clip', x: L - 4, y: 0, width: sx(today.x) - L + 8, height: H }, clip);
      var clipF = el('clipPath', { id: 'growth-clip-f' }, defs);
      el('rect', { 'class': 'g-clip g-clip-f', x: sx(today.x), y: 0, width: sx(x1) - sx(today.x) + R, height: H }, clipF);

      [0, 5000, 10000, 15000].forEach(function (v) {
        el('line', { 'class': v === 0 ? 'g-base' : 'g-grid', x1: L, x2: W - R, y1: sy(v), y2: sy(v) }, svg);
        var t = el('text', { x: L - 10, y: sy(v) + 4, 'text-anchor': 'end' }, svg);
        t.textContent = v === 0 ? '0' : fmt.format(v);
      });

      var narrow = W < 520;
      var ticks = [];
      pts.forEach(function (p) { if ((p.x - x0) % 6 === 0 && !narrow && today.x - p.x >= 4) ticks.push(p.x); });
      if (narrow) ticks.push(x0);
      ticks.push(today.x);
      if (future.length && !narrow) ticks.push(x1);   // on phones 2026 and 2030 would touch
      ticks.forEach(function (v) {
        var t = el('text', { x: sx(v), y: H - 8, 'text-anchor': v === x0 ? 'start' : (v === x1 && future.length ? 'end' : 'middle') }, svg);
        t.textContent = v;
      });

      var P = pts.map(function (p) { return { x: sx(p.x), y: sy(p.y) }; });
      var line = curve(P);
      var g = el('g', { 'clip-path': 'url(#growth-clip)' }, svg);
      el('path', { d: line + ' L' + P[P.length - 1].x + ',' + sy(0) + ' L' + P[0].x + ',' + sy(0) + ' Z', fill: 'url(#growth-grad)' }, g);
      el('path', { 'class': 'g-line', d: line }, g);

      if (future.length) {
        var F = [P[P.length - 1]].concat(future.map(function (p) { return { x: sx(p.x), y: sy(p.y) }; }));
        var fl = curve(F);
        var gf = el('g', { 'clip-path': 'url(#growth-clip-f)' }, svg);
        el('path', { d: fl + ' L' + F[F.length - 1].x + ',' + sy(0) + ' L' + F[0].x + ',' + sy(0) + ' Z', fill: 'url(#growth-grad-f)' }, gf);
        el('path', { 'class': 'g-future', d: fl }, gf);
        if (futureLabel) {
          var fe = el('text', { 'class': 'g-label g-label-f', x: F[F.length - 1].x - 8, y: F[F.length - 1].y - 12, 'text-anchor': 'end' }, svg);
          fe.textContent = futureLabel;
        }
      }

      // today: a thin line down from its label to the axis, and the dot on the curve
      var tx = sx(today.x);
      el('line', { 'class': 'g-today', x1: tx, x2: tx, y1: T - 4, y2: sy(0) }, svg);
      if (todayLabel) {
        var tl = el('text', { 'class': 'g-label g-label-t', x: tx, y: T - 12, 'text-anchor': 'middle' }, svg);
        tl.textContent = todayLabel;
      }
      el('circle', { 'class': 'g-end', cx: tx, cy: sy(today.y), r: 5 }, svg);
    }

    draw();
    var lastW = box.clientWidth;
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        if (Math.abs(box.clientWidth - lastW) > 1) { lastW = box.clientWidth; draw(); }
      }).observe(box);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { box.classList.add('is-in'); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(box);
    } else {
      box.classList.add('is-in');
    }
  });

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
  document.querySelectorAll('.contact-grid, .cta-band, .award-band, .overview-grid, .footer-top, .network-grid, .growth-grid').forEach(function (el) {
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
