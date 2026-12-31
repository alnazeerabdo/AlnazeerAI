(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };

  /* ---- التمرير الناعم ---- */
  var lenis = null;
  if (!still && window.Lenis) {
    lenis = window.lenis = new Lenis({ lerp: 0.085, anchors: { offset: 0 } });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }

  var root = document.documentElement;
  root.classList.add('js'); if (!still) root.classList.add('live');

  /* ---- الترويسة والقائمة ---- */
  var top = $('#top'), btn = $('#menuBtn');
  function bar() { top.classList.toggle('on', scrollY > 12); }
  addEventListener('scroll', bar, { passive: true }); bar();
  function menu(o) { top.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); btn.setAttribute('aria-label', o ? 'أغلق القائمة' : 'افتح القائمة'); }
  btn.addEventListener('click', function () { menu(!top.classList.contains('open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && top.classList.contains('open')) { menu(false); btn.focus(); } });
  document.addEventListener('click', function (e) { if (!top.contains(e.target) || e.target.closest('nav a')) menu(false); });

  /* ---- الستارة: مرة واحدة في الزيارة ---- */
  var first = false;
  try { first = !sessionStorage.seen; sessionStorage.seen = 1; } catch (x) {}
  if (first && !still && $('.hero') && scrollY < 10) {
    var c = document.createElement('div'); c.className = 'intro'; c.innerHTML = '<img src="' + $('.foot img').getAttribute('src') + '" alt="">';
    document.body.appendChild(c); root.style.setProperty('--in', '1s');
    setTimeout(function () { c.remove(); }, 1750);
  }

  /* ---- الكلمات والظهور ---- */
  $$('[data-load]').forEach(function (el) {
    var i = 0; [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var f = document.createDocumentFragment();
      n.nodeValue.split(/\s+/).forEach(function (w) { if (!w) return; var o = document.createElement('span'), s = document.createElement('span'); o.className = 'w'; s.className = 'wi'; s.textContent = w; s.style.setProperty('--i', i++); o.appendChild(s); f.appendChild(o); f.appendChild(document.createTextNode(' ')); });
      el.replaceChild(f, n);
    });
  });
  $$('[data-od]').forEach(function (el) {
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.dataset.od); el.textContent = '';
    el.dataset.od.split('').forEach(function (ch, k) {
      if (!/\d/.test(ch)) return el.appendChild(document.createTextNode(ch));
      var o = document.createElement('span'), i = document.createElement('i'); o.className = 'od'; for (var n = 0; n <= 10 + +ch; n++) i.innerHTML += '<u>' + n % 10 + '</u>';
      i.style.setProperty('--n', 10 + +ch); i.style.setProperty('--k', k); o.appendChild(i); el.appendChild(o);
    });
  });
  var rs = $$('[data-r]');
  function show(el) { el.classList.add('in'); setTimeout(function () { el.classList.add('done'); }, 1700); }
  if (still || !window.IntersectionObserver) rs.forEach(function (e) { e.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { io.unobserve(e.target); show(e.target); } }); }, { rootMargin: '0px 0px -7% 0px' });
    setTimeout(function () { rs.forEach(function (e) { io.observe(e); }); }, first && $('.intro') ? 800 : 60);
  }

  /* ما هو خارج الشاشة يتوقف */
  if (!still && window.IntersectionObserver) {
    var away = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('rest', !e.isIntersecting); }); });
    $$('.gridbg,.ship,.end-r,.hero .acts').forEach(function (e) { away.observe(e); });
  }

  /* ---- العنوان ---- */
  var rot = $$('.rot em'), ri = 0;
  if (!still && rot.length) setInterval(function () { rot[ri].className = 'off'; ri = (ri + 1) % rot.length; rot[ri].className = ''; void rot[ri].offsetWidth; rot[ri].className = 'on'; }, 3400);

  /* ---- الرحلة: الأقسام تتحرك مع الصاروخ (rocket.js) ---- */
  var flight = window.flight = window.flight || { stage: -1, night: 0 };
  var vh = innerHeight, vw = root.clientWidth, narrow = vw < 860, pans = $$('.pan');
  var skies = $$('[data-sky]'), who = $('.who-s'), chs = $$('.chs li'), how = $('.how'), lis = $$('.stp li'), stp = $('.stp'), cur = -1, footY = 1e9;
  var built = $('.built'), cards = $$('.pj'), hero = $('.go-up .hero-t'), route = $('#route'), ra = $$('#route a'), flies = $$('[data-fly]').map(function (e) { return { e: e, d: e.dataset.fly, v: -1 }; });
  function step(n) { if (n === cur) return; cur = n; lis.forEach(function (l, i) { l.classList.toggle('on', i === n); }); }
  function prog(s) { var r = s.getBoundingClientRect(); return { r: r, q: clamp(-r.top / (r.height - vh || 1)), on: r.top < vh && r.bottom > 0 }; }
  function go(y) { lenis ? lenis.scrollTo(y) : scrollTo(0, y); }
  if (how) lis.forEach(function (l, i) { if (!still) l.addEventListener('click', function () { go(how.getBoundingClientRect().top + scrollY + (how.offsetHeight - vh) * (i + .95) / 6.3); }); });
  function measure() {
    vh = innerHeight; vw = root.clientWidth; narrow = vw < 860;
    pans.forEach(function (p) { p.track = $('.track', p); p.dist = Math.max(0, p.track.scrollWidth - vw); p.style.height = vh + p.dist + 'px'; });
    flies.forEach(function (f) { var y = 0, e = f.e; while (e) { y += e.offsetTop; e = e.offsetParent; } f.y = y; f.h = f.e.offsetHeight; f.v = -1; });
    footY = $('.foot').offsetTop; if (built) flight.nightAt = how.offsetTop;
  }
  function tick() {
    requestAnimationFrame(tick);
    var y = scrollY, p;
    if (skies.length) {
      var s = skies[0], ch = -1; skies.forEach(function (e) { var t = e.getBoundingClientRect().top; if (t < vh * .55) { s = e; ch = e.dataset.ch === undefined ? -1 : +e.dataset.ch; } });
      if (root.dataset.sky !== s.dataset.sky) { root.dataset.sky = s.dataset.sky; flight.night = s.dataset.sky === 'ink' ? 1 : 0; }
      if (y + vh > footY + 60) ch = -1;
      if (route.cur !== ch) { route.cur = ch; route.classList.toggle('on', ch >= 0); ra.forEach(function (a, i) { a.classList.toggle('on', i === ch); a.classList.toggle('past', i < ch); }); }
      route.style.setProperty('--p', clamp(y / (root.scrollHeight - vh)).toFixed(4));
    }
    if (hero && y < vh * 1.2) { p = clamp(y / (vh * .62)); hero.style.transform = p ? 'translate3d(0,' + (p * p * vh * .42).toFixed(1) + 'px,0) scale(' + (1 - p * .1).toFixed(4) + ')' : ''; hero.style.opacity = p ? (1 - p * 1.1).toFixed(3) : ''; }
    if (who && (p = prog(who)).on) {
      who.style.setProperty('--w', (clamp(p.q / .06) * clamp((1 - p.q) / .07)).toFixed(3));
      who.style.setProperty('--t', clamp((vh * .34 - p.r.top) / (vh * .36)).toFixed(3)); var c = clamp((p.q - .14) / .66); who.style.setProperty('--p', c.toFixed(3)); chs.forEach(function (l, i) { l.classList.toggle('on', c > i / (chs.length - 1) - .04); });
    }
    if (how) { p = prog(how); flight.stage = p.r.top > 0 ? -1 : Math.min(5.92, -.4 + p.q * 6.33); if (p.on) { step(Math.max(0, Math.min(5, Math.floor(flight.stage + .02)))); stp.style.setProperty('--p', p.q.toFixed(4)); } }
    if (built && (p = prog(built)).on) {
      var n = cards.length, k = p.q * (n + 1.5) - 1.35; built.style.setProperty('--h', clamp(1 - (k + .95) * 2.2).toFixed(3));
      cards.forEach(function (c, i) {
        var u = k - i, vis = u > -2.7 && u < .82; if (c.vis !== vis) { c.vis = vis; c.style.visibility = vis ? 'visible' : 'hidden'; } if (!vis) return;
        var z = (u < 0 ? -1700 : 1250) * Math.pow(Math.abs(u), 1.55), side = i % 2 ? -1 : 1, x = side * (narrow ? vw * .035 : vw * .235) * (1 + Math.max(0, u) * .6), yy = narrow ? -vh * .1 - Math.max(0, u) * vh * .12 : ((i % 3) - 1) * vh * .05;
        c.style.transform = 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + yy.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateY(' + (narrow ? 0 : side * 13 * (1 - Math.abs(u) * .4)).toFixed(2) + 'deg)';
        c.style.opacity = (u < 0 ? clamp((u + 2.7) / 1.5) : clamp((.8 - u) / .3)).toFixed(3); c.style.zIndex = 20 - i; c.style.pointerEvents = Math.abs(u) < .5 ? 'auto' : 'none';
      });
    }
    flies.forEach(function (f) {
      var a = clamp((y + vh - f.y - 20) / (vh * .5)), o = clamp((f.y + f.h - y - 40) / (vh * .3)), v = 1 - Math.pow(1 - a, 3), w = f.d === 'u' ? v : v; o = o < 1 ? 1 - Math.pow(1 - o, 2) : 1; var key = v + o * 10; if (f.v === key) return; f.v = key;
      var m = 1 - w, x = f.d === 'u' ? 0 : (f.d === 'r' ? 1 : -1), amp = narrow ? 60 : vw * .2;
      f.e.style.transform = m + (1 - o) < .001 ? '' : 'perspective(1400px) translate3d(' + (x * (m * amp + (1 - o) * amp * .5)).toFixed(1) + 'px,' + (m * vh * (x ? .06 : .16) - (1 - o) * 40).toFixed(1) + 'px,0) rotateY(' + (x * m * -26).toFixed(2) + 'deg) rotateX(' + (x ? 0 : m * 24).toFixed(2) + 'deg)';
      f.e.style.opacity = (Math.min(1, a * 1.8) * (.25 + .75 * o)).toFixed(3);
    });
    pans.forEach(function (p) { var r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; p.track.style.transform = 'translate3d(' + (clamp(-r.top / (r.height - vh || 1)) * p.dist).toFixed(1) + 'px,0,0)'; });
  }
  if (!still) { measure(); addEventListener('resize', measure); addEventListener('load', measure); if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body); requestAnimationFrame(tick); }

  /* ---- تصفية المشاريع ---- */
  var list = $('.grid2.list');
  $$('.filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      function apply() {
        $$('.filter button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        $$('.cardx', list).forEach(function (p) { p.hidden = !(b.dataset.f === 'all' || p.dataset.role === b.dataset.f || p.dataset.role === 'both'); });
      }
      if (still || !document.startViewTransition) return apply();
      $$('.cardx', list).forEach(function (p, i) { p.style.viewTransitionName = 'p' + i; });
      root.classList.add('filtering');
      document.startViewTransition(apply).finished.then(function () { $$('.cardx', list).forEach(function (p) { p.style.viewTransitionName = ''; }); root.classList.remove('filtering'); });
    });
  });

  /* ---- نموذج التواصل: يُرسل إلى Google Sheet عبر Apps Script ---- */
  var FORM_URL = 'https://script.google.com/macros/s/AKfycbxR1B9QCCZF-9gN-_uexloBwxDDKl8qf9CzVYaN9K0NQZstVnLnwPR6ANpYCseyTgp1/exec';
  var form = $('#bookingForm');
  if (form) {
    var note = $('#bookingNote'), sent = $('#bookingSuccess'), submit = $('button[type=submit]', form);
    var NAMES = { software: 'مهندس برمجيات', ai: 'مهندس ذكاء اصطناعي', unsure: 'لا أعرف بعد' };
    var want = new URLSearchParams(location.search).get('service');
    var map = { 'smart-employee': 'ai', 'digital-presence': 'software', 'technical-partner': 'software', 'business-management': 'software' };
    var pick = form.querySelector('input[value="' + (NAMES[want] ? want : map[want] || 'unsure') + '"]');
    if (pick) pick.checked = true;
    form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null, v = {};
      ['problem', 'fullName', 'phone', 'email', 'workSize'].forEach(function (id) {
        var el = document.getElementById(id); v[id] = el.value.trim();
        var wrong = id === 'email' ? v[id] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v[id]) : !v[id];
        if (wrong) { el.setAttribute('aria-invalid', 'true'); bad = bad || el; } else el.removeAttribute('aria-invalid');
      });
      if (bad) {
        note.textContent = bad.id === 'email' ? 'تأكد من البريد الإلكتروني، أو اتركه فارغاً.' : 'أكمل الحقول المحددة بالأحمر حتى أستطيع التواصل معك.';
        bad.focus(); return;
      }
      note.textContent = ''; submit.disabled = true; submit.textContent = 'جارٍ الإرسال…';
      var fd = new FormData();
      fd.append('form', 'booking'); fd.append('name', v.fullName); fd.append('phone', v.phone); fd.append('email', v.email); fd.append('work', '');
      fd.append('problem', 'الخدمة: ' + NAMES[form.elements.service.value] + '\n' + v.problem); fd.append('size', v.workSize);
      fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body: fd }).then(function () {
        $('#successName').textContent = v.fullName; form.hidden = true; sent.hidden = false; sent.focus(); form.reset();
      }).catch(function () {
        note.textContent = 'لم يصل طلبك بسبب مشكلة في الاتصال. جرّب مرة أخرى أو راسلني على واتساب.';
      }).then(function () { submit.disabled = false; submit.textContent = 'أرسل طلبك'; });
    });
    $('#bookAgain').addEventListener('click', function () { sent.hidden = true; form.hidden = false; });
  }
})();

/* ===== Blog enhancements: FAQ, table of contents, copy link ===== */
(function () {
  'use strict';

  // FAQ accordion
  document.querySelectorAll('.post-faq .faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q');
    var a = item.querySelector('.faq-a');
    if (!q || !a) return;
    q.addEventListener('click', function () {
      var open = item.classList.toggle('open');
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      a.style.maxHeight = open ? a.scrollHeight + 'px' : '';
    });
  });

  // Table of contents, built from the article's H2 headings.
  var tocNav = document.getElementById('postTocNav');
  var toc = document.getElementById('postToc');
  var prose = document.querySelector('.prose');
  if (tocNav && toc && prose) {
    var headings = Array.prototype.slice.call(prose.querySelectorAll('h2'));
    if (headings.length >= 2) {
      headings.forEach(function (h, i) {
        if (!h.id) h.id = 'section-' + (i + 1);
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.setAttribute('href', '#' + h.id);
        a.setAttribute('data-target', '#' + h.id);
        a.textContent = h.textContent;
        li.appendChild(a);
        toc.appendChild(li);
      });
      tocNav.hidden = false;
      var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
      if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            links.forEach(function (l) {
              l.classList.toggle('active', l.getAttribute('data-target') === '#' + en.target.id);
            });
          });
        }, { rootMargin: '-100px 0px -70% 0px', threshold: 0 });
        headings.forEach(function (h) { spy.observe(h); });
      }
    }
  }

  // Copy article link
  document.querySelectorAll('.share-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = btn.getAttribute('data-copy-url') || location.href;
      function done() {
        var old = btn.textContent;
        btn.textContent = 'تم النسخ';
        setTimeout(function () { btn.textContent = old; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () {});
      } else {
        var input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(input);
      }
    });
  });
})();
