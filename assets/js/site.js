(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };

  /* ---- التمرير الناعم ---- */
  var lenis = null;
  if (!still && window.Lenis) {
    lenis = window.lenis = new Lenis({ lerp: 0.12, anchors: { offset: 0 } });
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
    $$('.ship,.end-r,.hero .acts,.stack').forEach(function (e) { away.observe(e); });
  }

  /* ---- العنوان ---- */
  var rot = $$('.rot em'), ri = 0;
  if (!still && rot.length) setInterval(function () { rot[ri].className = 'off'; ri = (ri + 1) % rot.length; rot[ri].className = ''; void rot[ri].offsetWidth; rot[ri].className = 'on'; }, 3400);

  /* ---- رحلة الصاروخ: صور جاهزة من نموذج ثلاثي الأبعاد (_src)، لا محرك ثلاثي الأبعاد في المتصفح ---- */
  var ship = $('#ship'), vh = innerHeight, vw = root.clientWidth, pans = $$('.pan');
  function pageBox(e) { var y = 0, x = 0, w = e.offsetWidth, h = e.offsetHeight; while (e) { y += e.offsetTop; x += e.offsetLeft; e = e.offsetParent; } return { x: x, y: y, w: w, h: h }; }
  function sm(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  if (ship && !still) (function () {
    var cv = $('canvas', ship), g = cv.getContext('2d'), fl = $('.fl', ship), pad = $('.pad-i'), path = $('#track path'), svg = $('#track'), main = $('#main');
    if (!g) return;
    var sheet = new Image(), ready = false, pts = [], S = 1, S0 = 1, Y0 = 0, X0 = 0, Yend = 0, cur = null, turn = 0, want = 0, acc = 0, py = scrollY, last = 0, frame = -1, thrust = 0, idle = 0, busy = false;
    function measure() {
      vh = innerHeight; vw = root.clientWidth; var phone = vw < 900, p = pageBox(pad);
      S = (phone ? Math.min(118, vh * .15) : Math.min(270, vh * .36)) / 480; S0 = p.h * .965 / 480; X0 = p.x + p.w / 2; Y0 = p.y + p.h * .39;
      pts = [[X0, Y0, .5], [X0, Math.max(Y0, vh * .9), .5]];
      $$('[data-lane]').forEach(function (e, i) {
        var b = pageBox(e), x = b.x + b.w / 2, fy = phone ? +e.dataset.fy || .5 : .5;
        if (phone && !b.w) { b = pageBox(e.parentNode); x = vw * .5; }
        if (phone) x = vw * (i % 2 ? .3 : .7);
        pts.push([x, b.y + 60, fy], [x, b.y + b.h - 60, fy]);
      });
      var e = pageBox($('[data-end]')); Yend = e.y + e.h / 2; pts.push([e.x + e.w / 2, Yend - 130, .5], [e.x + e.w / 2, Yend, .5]);
      for (var i = 1; i < pts.length; i++) if (pts[i][1] <= pts[i - 1][1]) pts[i][1] = pts[i - 1][1] + 1;
      var d = 'M' + X0.toFixed(1) + ' ' + Y0.toFixed(1), top0 = pageBox(main).y; for (var y = Y0; y < Yend; y += 28) d += 'L' + at(y)[0].toFixed(1) + ' ' + y.toFixed(0);
      path.setAttribute('d', d); svg.setAttribute('height', Math.ceil(Yend)); svg.setAttribute('width', vw); svg.style.top = -top0 + 'px'; cur = null; wake();
    }
    function at(y) { var i = 1; while (i < pts.length - 1 && y > pts[i][1]) i++; var a = pts[i - 1], b = pts[i], t = sm((y - a[1]) / (b[1] - a[1])); return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]; }
    function draw(yaw) { var n = Math.max(0, Math.min(24, Math.round(yaw * 12) + 12)); if (n === frame || !ready) return; frame = n; g.clearRect(0, 0, 288, 480); g.drawImage(sheet, n % 5 * 288, Math.floor(n / 5) * 480, 288, 480, 0, 0, 288, 480); }
    function tick(now) {
      var dt = Math.min(.05, (now - last) / 1000), y = scrollY, dy = y - py; last = now; py = y;
      /* اتجاه الأنف: إلى الأسفل مع النزول وإلى الأعلى مع الصعود */
      acc = dy * acc < 0 ? dy : Math.max(-60, Math.min(60, acc + dy)); if (acc > 8) want = 1; else if (acc < -8) want = 0;
      var q = sm(y / (vh * .7)), fy = at(y + vh * .5)[1], Yf = y + fy * vh, Y = Y0 + (Yf - Y0) * q - Math.sin(Math.PI * clamp(y / (vh * .55))) * vh * (vw < 900 ? .08 : .2);
      var goal = want, near = clamp((Yf - (Yend - vh * .34)) / (vh * .3)); if (y < vh * .3 || near > .12) goal = 0; Y = Math.min(Y, Yend);
      turn += (goal - turn) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(goal - turn) < .002) turn = goal;
      var x = at(Y)[0], slope = Math.atan((at(Y + 40)[0] - at(Y - 40)[0]) / 80) * (1 - near) * q, sy = Y - y, sc = S0 + (S - S0) * sm(y / (vh * .75)); sc *= 1 + near * .25;
      if (!cur) cur = { x: x, y: sy, a: slope, s: sc }; var k = 1 - Math.exp(-dt * 13); cur.x += (x - cur.x) * k; cur.y += (sy - cur.y) * (y < 4 || near > .98 ? 1 : k); cur.a += (slope - cur.a) * (1 - Math.exp(-dt * 7)); cur.s += (sc - cur.s) * k;
      var th = y < 3 || near > .97 ? 0 : .55 + Math.min(.6, Math.abs(dy) / 45); thrust += (th - thrust) * (1 - Math.exp(-dt * 9));
      ship.style.transform = 'translate3d(' + (cur.x - 144).toFixed(2) + 'px,' + (cur.y - 240).toFixed(2) + 'px,0) rotate(' + (turn * 180 - cur.a * 57.3).toFixed(2) + 'deg) scale(' + cur.s.toFixed(4) + ')';
      fl.style.transform = 'scale(' + (.8 + thrust * .25).toFixed(3) + ',' + thrust.toFixed(3) + ')';
      draw((Math.sin(Math.PI * turn) * .9 + Math.sin(Y / 520) * .5 + cur.a * .5) * q * (1 - near));
      var moved = Math.abs(dy) > .05 || Math.abs(goal - turn) > 0 || Math.abs(x - cur.x) > .1 || Math.abs(sy - cur.y) > .1 || Math.abs(th - thrust) > .005 || Math.abs(slope - cur.a) > .001 || Math.abs(sc - cur.s) > .0005;
      idle = moved ? 0 : idle + 1; if (idle < 4) requestAnimationFrame(tick); else busy = false;
      pad.parentNode.classList.toggle('lift', y > vh * .04);
    }
    function wake() { if (busy || !ready) return; busy = true; idle = 0; last = performance.now() - 16; requestAnimationFrame(tick); }
    addEventListener('scroll', wake, { passive: true });
    function start() { ready = true; root.classList.add('fly'); measure(); addEventListener('resize', measure); if (window.ResizeObserver) new ResizeObserver(measure).observe(main); }
    sheet.src = $('.pad-i').getAttribute('src').replace('pad.webp', 'rocket-sheet.webp'); (sheet.decode ? sheet.decode() : new Promise(function (r) { sheet.onload = r; })).then(start, function () {});
  })();

  /* ---- الشاشات الأفقية في صفحات الخدمات والمشاريع ---- */
  if (pans.length && !still) {
    var size = function () { vh = innerHeight; vw = root.clientWidth; pans.forEach(function (p) { p.track = $('.track', p); p.dist = Math.max(0, p.track.scrollWidth - vw); p.style.height = vh + p.dist + 'px'; }); slide(); };
    var slide = function () { pans.forEach(function (p) { var r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; p.track.style.transform = 'translate3d(' + (clamp(-r.top / (r.height - vh || 1)) * p.dist).toFixed(1) + 'px,0,0)'; }); };
    size(); addEventListener('resize', size); addEventListener('load', size); addEventListener('scroll', slide, { passive: true });
  }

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
