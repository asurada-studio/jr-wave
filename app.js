/* ============================================================
   JR.WAVE — interaction layer
   Vanilla JS. No dependencies. Respects reduced motion.
   ============================================================ */
(function () {
  'use strict';

  /* Set this to a form endpoint (Formspree, Basin, your API) to
     receive real applications. Left empty, submissions are kept
     in localStorage only — perfect for previewing the design. */
  var FORM_ENDPOINT = '';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(hover: none)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var state = { lang: 'ko' };

  /* ---------------- language ---------------- */

  function applyLang(lang, persist) {
    state.lang = lang;
    var html = document.documentElement;
    html.setAttribute('data-lang', lang);
    html.setAttribute('lang', lang);

    var ko = $('#langKo'), en = $('#langEn');
    if (ko) ko.setAttribute('aria-pressed', String(lang === 'ko'));
    if (en) en.setAttribute('aria-pressed', String(lang === 'en'));

    $$('option[data-ko]').forEach(function (opt) {
      var t = opt.getAttribute(lang === 'ko' ? 'data-ko' : 'data-en');
      if (t) opt.textContent = t;
    });
    $$('[data-ph-ko]').forEach(function (el) {
      el.setAttribute('placeholder', el.getAttribute(lang === 'ko' ? 'data-ph-ko' : 'data-ph-en'));
    });

    renderCounters(true);
    updateSimulator(true);
    if (persist) {
      try { localStorage.setItem('jrw_lang', lang); } catch (e) {}
    }
  }

  var langKo = $('#langKo'), langEn = $('#langEn');
  if (langKo) langKo.addEventListener('click', function () { applyLang('ko', true); });
  if (langEn) langEn.addEventListener('click', function () { applyLang('en', true); });

  try {
    var saved = localStorage.getItem('jrw_lang');
    if (saved === 'en' || saved === 'ko') applyLang(saved, false);
  } catch (e) {}

  /* ---------------- header / scroll chrome ---------------- */

  var header = $('#siteHeader');
  var progress = $('#progressBar');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('scrolled', y > 24);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- mobile nav ---------------- */

  var burger = $('#burger');
  var navLinks = $('#navLinks');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = !document.body.classList.contains('nav-open');
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });
    $$('#navLinks a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        document.body.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }
    });
  }

  /* ---------------- reveal on scroll ---------------- */

  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          ro.unobserve(en.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -2% 0px' });
    revealEls.forEach(function (el) { ro.observe(el); });

    /* anything already on screen at load reveals without waiting for a scroll */
    setTimeout(function () {
      revealEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
      });
    }, 350);
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- split hero title into letters ---------------- */

  if (!reduceMotion) {
    $$('[data-split]').forEach(function (word) {
      var text = word.textContent;
      var out = '';
      var i = 0;
      for (var c = 0; c < text.length; c++) {
        var ch = text[c];
        if (ch === ' ') { out += ' '; continue; }
        out += '<span class="ch" style="--i:' + i + '">' + ch + '</span>';
        i++;
      }
      word.innerHTML = out;
      word.setAttribute('aria-hidden', 'false');
    });
  }

  /* ---------------- active nav link ---------------- */

  var sections = $$('section[id]');
  if ('IntersectionObserver' in window && sections.length) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        $$('[data-nav]').forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { so.observe(s); });
  }

  /* ---------------- counters ---------------- */

  function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }

  function fmtStat(n, fmt, lang) {
    if (fmt === 'views') {
      return lang === 'ko' ? (n / 1e8).toFixed(1) + '억' : (n / 1e9).toFixed(2) + 'B';
    }
    if (fmt === 'money') {
      return lang === 'ko' ? Math.round(n / 1e8) + '억' : '₩' + (n / 1e9).toFixed(1) + 'B';
    }
    return Math.round(n).toLocaleString('en-US');
  }

  var counters = $$('[data-count]').map(function (el) {
    return { el: el, target: parseFloat(el.getAttribute('data-count')), fmt: el.getAttribute('data-fmt') || 'plain', done: false };
  });

  function renderCounters(instant) {
    counters.forEach(function (c) {
      if (instant || c.done || reduceMotion) {
        if (instant || reduceMotion) c.el.textContent = fmtStat(c.target, c.fmt, state.lang);
        return;
      }
      c.done = true;
      var start = performance.now();
      var dur = 1700;
      function tick(now) {
        var t = Math.min(1, (now - start) / dur);
        c.el.textContent = fmtStat(c.target * easeOutExpo(t), c.fmt, state.lang);
        if (t < 1) requestAnimationFrame(tick);
        else c.el.textContent = fmtStat(c.target, c.fmt, state.lang);
      }
      requestAnimationFrame(tick);
    });
  }

  if ('IntersectionObserver' in window && !reduceMotion) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { renderCounters(false); co.disconnect(); }
      });
    }, { threshold: 0.3 });
    if (counters.length) co.observe(counters[0].el.closest('.stats-band') || counters[0].el);
  } else {
    renderCounters(true);
  }

  /* ---------------- cursor glow ---------------- */

  var glow = $('#cursorGlow');
  if (glow && !isTouch) {
    var gx = -1000, gy = -1000, cx = -1000, cy = -1000;
    window.addEventListener('pointermove', function (e) {
      gx = e.clientX; gy = e.clientY;
    }, { passive: true });
    (function loop() {
      cx += (gx - cx) * 0.12;
      cy += (gy - cy) * 0.12;
      glow.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      requestAnimationFrame(loop);
    })();
  }

  /* ---------------- 3D tilt + spotlight ---------------- */

  if (!isTouch && !reduceMotion) {
    $$('[data-tilt]').forEach(function (card) {
      var raf = null, rx = 0, ry = 0;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        ry = (px - 0.5) * 9;
        rx = -(py - 0.5) * 9;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        if (raf) return;
        raf = requestAnimationFrame(function () {
          card.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateZ(0) scale(1.012)';
          raf = null;
        });
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });

    $$('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) / r.width;
        var y = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.transform = 'translate(' + (x * 8).toFixed(1) + 'px,' + (y * 6).toFixed(1) + 'px)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---------------- hero canvas: aurora + particles + waves ---------------- */

  (function heroFX() {
    var canvas = $('#fx');
    if (!canvas || reduceMotion) return;
    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    var W = 0, H = 0, t = 0, running = true;
    var mouse = { x: 0.62, y: 0.38, tx: 0.62, ty: 0.38, active: false };
    var particles = [];
    var small = window.innerWidth < 720;

    var COLORS = ['62,242,255', '255,47,160', '138,92,255', '159,248,255'];

    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      small = window.innerWidth < 720;
      seed();
    }

    function seed() {
      var n = small ? 34 : Math.min(96, Math.round(W / 14));
      particles = [];
      for (var i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: 0.7 + Math.random() * 1.7,
          c: COLORS[Math.floor(Math.random() * COLORS.length)],
          a: 0.25 + Math.random() * 0.55
        });
      }
    }

    function pointer(e) {
      var r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = (e.clientY - r.top) / r.height;
      mouse.active = true;
    }
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (e.touches && e.touches[0]) pointer(e.touches[0]);
    }, { passive: true });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 180);
    });

    function aurora(time) {
      ctx.globalCompositeOperation = 'lighter';
      var blobs = [
        { x: 0.22 + Math.sin(time * 0.23) * 0.09, y: 0.30 + Math.cos(time * 0.19) * 0.10, r: 0.55, c: '62,242,255', a: 0.17 },
        { x: 0.75 + Math.cos(time * 0.17) * 0.10, y: 0.22 + Math.sin(time * 0.21) * 0.10, r: 0.52, c: '255,47,160', a: 0.16 },
        { x: 0.55 + Math.sin(time * 0.13 + 1.2) * 0.16, y: 0.62 + Math.cos(time * 0.16) * 0.08, r: 0.62, c: '138,92,255', a: 0.17 },
        { x: mouse.x, y: mouse.y, r: 0.30, c: '62,242,255', a: mouse.active ? 0.13 : 0.06 }
      ];
      blobs.forEach(function (b) {
        var x = b.x * W, y = b.y * H, rad = b.r * Math.max(W, H) * 0.8;
        var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, 'rgba(' + b.c + ',' + b.a + ')');
        g.addColorStop(0.55, 'rgba(' + b.c + ',' + (b.a * 0.35).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + b.c + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      });
      ctx.globalCompositeOperation = 'source-over';
    }

    function waves(time) {
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 3; i++) {
        var phase = time * (0.28 + i * 0.09) + i * 1.7;
        var amp = (18 + i * 12) * (1 + (mouse.y - 0.5) * 0.5);
        var baseY = H * (0.56 + i * 0.11);
        var grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, 'rgba(62,242,255,0)');
        grad.addColorStop(0.25, 'rgba(62,242,255,' + (0.16 - i * 0.03) + ')');
        grad.addColorStop(0.6, 'rgba(138,92,255,' + (0.16 - i * 0.03) + ')');
        grad.addColorStop(1, 'rgba(255,47,160,0)');
        ctx.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var p = x / W;
          var y = baseY
            + Math.sin(p * 6.2 + phase) * amp
            + Math.sin(p * 13.5 - phase * 0.7) * amp * 0.28
            + (mouse.active ? (mouse.y - 0.5) * 40 * Math.sin(p * Math.PI) : 0);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function dust(dt) {
      ctx.globalCompositeOperation = 'lighter';
      var mx = mouse.x * W, my = mouse.y * H;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (mouse.active) {
          var dx = mx - p.x, dy = my - p.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < 340 * 340 && d2 > 1) {
            var f = 0.00016;
            p.vx += dx * f / Math.sqrt(d2) * 12;
            p.vy += dy * f / Math.sqrt(d2) * 12;
          }
        }
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.vx *= 0.995;
        p.vy *= 0.995;
        if (p.x < -20) p.x = W + 20;
        if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20;
        if (p.y > H + 20) p.y = -20;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.c + ',' + p.a + ')';
        ctx.fill();
      }
      // constellation lines
      var max = small ? 90 : 120;
      for (var a = 0; a < particles.length; a++) {
        for (var b = a + 1; b < particles.length; b++) {
          var ax = particles[a].x - particles[b].x;
          var ay = particles[a].y - particles[b].y;
          var dist = ax * ax + ay * ay;
          if (dist < max * max) {
            var al = (1 - Math.sqrt(dist) / max) * 0.10;
            ctx.strokeStyle = 'rgba(160,200,255,' + al.toFixed(3) + ')';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(particles[a].x, particles[a].y);
            ctx.lineTo(particles[b].x, particles[b].y);
            ctx.stroke();
          }
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      ctx.clearRect(0, 0, W, H);
      aurora(t);
      waves(t);
      dust(dt);
      if (running) requestAnimationFrame(frame);
    }

    resize();
    requestAnimationFrame(frame);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var vis = entries[0].isIntersecting;
        if (vis && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
        else if (!vis) { running = false; }
      }, { threshold: 0 }).observe(canvas);
    }
  })();

  /* ---------------- revenue simulator ---------------- */

  var hours = $('#hours'), followers = $('#followers'), diamonds = $('#diamonds');
  var simTotal = $('#simTotal');
  var simGross = $('#simGross'), simGrossEn = $('#simGrossEn');
  var simFee = $('#simFee'), simFeeEn = $('#simFeeEn');
  var barGift = $('#barGift'), barBrand = $('#barBrand');
  var barGiftVal = $('#barGiftVal'), barBrandVal = $('#barBrandVal');
  var miniViewers = $('#miniViewers'), miniHours = $('#miniHours'), miniHourly = $('#miniHourly');
  var shownTotal = 0, targetTotal = 0, rafSim = null;

  function followersFromSlider(v) {
    // 0 -> 1,000 / 100 -> 2,000,000 (log scale)
    return Math.round(1000 * Math.pow(2000, v / 100) / 100) * 100;
  }

  function won(n) {
    return '₩' + Math.round(n).toLocaleString('en-US');
  }

  function num(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function compactFollowers(n) {
    if (state.lang === 'ko') {
      if (n >= 10000) {
        var man = n / 10000;
        return (man >= 100 ? Math.round(man) : man.toFixed(1).replace(/\.0$/, '')) + '만';
      }
      return n.toLocaleString('en-US');
    }
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return Math.round(n / 1000) + 'K';
    return String(n);
  }

  function calc() {
    var h = +hours.value;
    var f = followersFromSlider(+followers.value);
    var d = +diamonds.value;

    var monthlyHours = h * 26;
    var gift = monthlyHours * d * 6.5;
    var brand = Math.pow(f, 0.6) * 280;
    var gross = gift + brand;
    var fee = gross * 0.10;
    var net = gross - fee;
    var viewers = Math.max(1, Math.round(0.02 * Math.pow(f, 0.75)));

    return { h: h, f: f, d: d, monthlyHours: monthlyHours, gift: gift, brand: brand, gross: gross, fee: fee, net: net, viewers: viewers };
  }

  function animateTotal(to) {
    if (reduceMotion) { shownTotal = to; simTotal.textContent = num(to); return; }
    targetTotal = to;
    if (rafSim) return;
    var step = function () {
      shownTotal += (targetTotal - shownTotal) * 0.18;
      if (Math.abs(targetTotal - shownTotal) < 40) shownTotal = targetTotal;
      simTotal.textContent = num(shownTotal);
      if (shownTotal !== targetTotal) rafSim = requestAnimationFrame(step);
      else rafSim = null;
    };
    rafSim = requestAnimationFrame(step);
  }

  function updateSimulator(instant) {
    if (!hours || !followers || !diamonds) return;
    var r = calc();

    $('#hoursVal').textContent = r.h;
    $('#followersVal').textContent = compactFollowers(r.f);
    $('#diamondsVal').textContent = r.d.toLocaleString('en-US');

    if (instant) { shownTotal = r.net; simTotal.textContent = num(r.net); }
    else animateTotal(r.net);

    if (simGross) simGross.textContent = won(r.gross);
    if (simGrossEn) simGrossEn.textContent = won(r.gross);
    if (simFee) simFee.textContent = '-' + won(r.fee);
    if (simFeeEn) simFeeEn.textContent = '-' + won(r.fee);

    var giftShare = r.gross > 0 ? (r.gift / r.gross) * 100 : 0;
    var brandShare = r.gross > 0 ? (r.brand / r.gross) * 100 : 0;
    if (barGift) barGift.style.width = giftShare + '%';
    if (barBrand) barBrand.style.width = brandShare + '%';
    if (barGiftVal) barGiftVal.textContent = won(r.gift);
    if (barBrandVal) barBrandVal.textContent = won(r.brand);

    if (miniViewers) miniViewers.textContent = r.viewers.toLocaleString('en-US');
    if (miniHours) miniHours.textContent = r.monthlyHours + 'h';
    if (miniHourly) miniHourly.textContent = won(r.net / r.monthlyHours);

    [hours, followers, diamonds].forEach(function (el) {
      var min = +el.min, max = +el.max;
      el.style.setProperty('--p', (((+el.value - min) / (max - min)) * 100).toFixed(1) + '%');
    });
  }

  if (hours) {
    [hours, followers, diamonds].forEach(function (el) {
      el.addEventListener('input', function () { updateSimulator(false); });
    });
    updateSimulator(true);
  }

  /* ---------------- application form ---------------- */

  var form = $('#applyForm');
  var success = $('#formSuccess');

  function setError(field, on) {
    if (!field) return;
    var wrap = field.closest('.field');
    if (wrap) wrap.classList.toggle('error', !!on);
  }

  function typeLabel() {
    var sel = $('#fType');
    if (!sel) return '—';
    var opt = sel.options[sel.selectedIndex];
    if (!opt) return '—';
    return opt.getAttribute(state.lang === 'ko' ? 'data-ko' : 'data-en') || opt.textContent;
  }

  function makeCode() {
    var d = new Date();
    var y = String(d.getFullYear()).slice(2);
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    var rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'JR-' + y + m + day + '-' + rnd;
  }

  function confettiBurst(host) {
    if (reduceMotion) return;
    var cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6';
    host.appendChild(cv);
    var c = cv.getContext('2d');
    var r = host.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    c.scale(dpr, dpr);
    var colors = ['#3ef2ff', '#ff2fa0', '#8a5cff', '#c9ff4d', '#ffffff'];
    var bits = [];
    for (var i = 0; i < 90; i++) {
      bits.push({
        x: r.width * (0.3 + Math.random() * 0.4),
        y: r.height * 0.32,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 9 - 2,
        s: 2 + Math.random() * 4,
        c: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.3,
        life: 1
      });
    }
    var start = performance.now();
    function draw(now) {
      var el = (now - start) / 1000;
      c.clearRect(0, 0, r.width, r.height);
      bits.forEach(function (b) {
        b.vy += 0.28;
        b.vx *= 0.99;
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vr;
        b.life = Math.max(0, 1 - el / 1.8);
        c.save();
        c.translate(b.x, b.y);
        c.rotate(b.rot);
        c.globalAlpha = b.life;
        c.fillStyle = b.c;
        c.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 0.6);
        c.restore();
      });
      if (el < 1.9) requestAnimationFrame(draw);
      else cv.remove();
    }
    requestAnimationFrame(draw);
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var type = $('#fType'), id = $('#fId'), name = $('#fName'), contact = $('#fContact'), agree = $('#fAgree');
      var ok = true;
      [type, id, name, contact].forEach(function (f) {
        var bad = !f.value.trim();
        setError(f, bad);
        if (bad) ok = false;
      });
      var agreeErr = $('#agreeErr');
      if (!agree.checked) { ok = false; if (agreeErr) agreeErr.style.display = 'block'; }
      else if (agreeErr) agreeErr.style.display = 'none';

      if (!ok) {
        var firstBad = form.querySelector('.field.error input, .field.error select');
        if (firstBad) firstBad.focus();
        return;
      }

      var record = {
        code: makeCode(),
        type: type.value,
        typeLabel: typeLabel(),
        tiktok: id.value.trim().startsWith('@') ? id.value.trim() : '@' + id.value.trim(),
        name: name.value.trim(),
        contact: contact.value.trim(),
        note: ($('#fNote') || {}).value || '',
        at: new Date().toISOString(),
        lang: state.lang
      };

      var finish = function () {
        $('#ticketCode').textContent = record.code;
        $('#ticketType').textContent = record.typeLabel;
        $('#ticketId').textContent = record.tiktok;
        success.classList.add('show');
        confettiBurst(success);
        var again = $('#successAgain');
        if (again) {
          again.onclick = function () {
            success.classList.remove('show');
            form.reset();
            $$('.field.error').forEach(function (f) { f.classList.remove('error'); });
          };
        }
      };

      if (FORM_ENDPOINT) {
        var btn = $('#submitBtn');
        if (btn) btn.disabled = true;
        fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(record)
        }).then(function (res) {
          if (!res.ok) throw new Error('send failed');
          finish();
        }).catch(function () {
          if (btn) btn.disabled = false;
          var hint = $('.form-hint');
          if (hint) hint.textContent = '전송에 실패했습니다. 잠시 후 다시 시도해 주세요. / Could not send. Please try again.';
        });
      } else {
        try {
          var all = JSON.parse(localStorage.getItem('jrw_applications') || '[]');
          all.push(record);
          localStorage.setItem('jrw_applications', JSON.stringify(all));
        } catch (err) {}
        finish();
      }
    });
  }

  /* live-update the ticket labels when the language changes */
  var origApply = applyLang;
  applyLang = function (lang, persist) {
    origApply(lang, persist);
    if (success && success.classList.contains('show')) {
      var t = $('#ticketType');
      if (t) t.textContent = typeLabel();
    }
  };

  /* paint option labels + placeholders for the initial language */
  applyLang(state.lang, false);

})();
