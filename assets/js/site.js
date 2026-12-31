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
  $$('.kb i,.kh i,.wire i').forEach(function (e) { e.style.setProperty('--k', [].indexOf.call(e.parentNode.children, e)); });
  $$('.cols3 i').forEach(function (e, i) { e.style.setProperty('--k', i); e.style.setProperty('--m', [.6, 1, .8, 1.4, 1.7, 2.3][i]); });
  $$('[data-od]').forEach(function (el) {
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', el.dataset.od); el.textContent = '';
    el.dataset.od.split('').forEach(function (ch, k) {
      if (!/\d/.test(ch)) return el.appendChild(document.createTextNode(ch));
      var o = document.createElement('span'), i = document.createElement('i'); o.className = 'od'; for (var n = 0; n <= 10 + +ch; n++) i.innerHTML += '<u>' + n % 10 + '</u>';
      i.style.setProperty('--n', 10 + +ch); i.style.setProperty('--k', k); o.appendChild(i); el.appendChild(o);
    });
  });
  function count(el) {
    var n = +el.dataset.c, t0 = performance.now();
    (function f(t) { var q = clamp((t - t0) / 1600); q = 1 - Math.pow(1 - q, 4); el.textContent = '+' + Math.round(n * q) + (el.dataset.s || ''); if (q < 1) requestAnimationFrame(f); })(t0);
  }
  var rs = $$('[data-r]');
  function show(el) { el.classList.add('in'); setTimeout(function () { el.classList.add('done'); }, 1700); if (!still) $$('[data-c]', el).forEach(count); }
  if (still || !window.IntersectionObserver) rs.forEach(function (e) { e.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { io.unobserve(e.target); show(e.target); } }); }, { rootMargin: '0px 0px -7% 0px' });
    setTimeout(function () { rs.forEach(function (e) { io.observe(e); }); }, first && $('.intro') ? 800 : 60);
  }

  /* ما هو خارج الشاشة يتوقف */
  if (!still && window.IntersectionObserver) {
    var away = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('rest', !e.isIntersecting); }); });
    $$('.gridbg,.demo,.bx-d,.scene,.floor,.frame,.hero .acts,.dash-w').forEach(function (e) { away.observe(e); });
  }

  /* ---- العنوان واللوحة ---- */
  var rot = $$('.rot em'), ri = 0, dl = $$('.dash li'), di = 0, tip = $('.ds-tip'), line = $('.ln1');
  if (!still && rot.length) setInterval(function () { rot[ri].className = 'off'; ri = (ri + 1) % rot.length; rot[ri].className = ''; void rot[ri].offsetWidth; rot[ri].className = 'on'; }, 3400);
  function dash() {
    if (!dl.length) return; dl.forEach(function (l, i) { l.classList.toggle('on', i === di); });
    var q = [.14, .3, .42, .62, .8, .93][di], p = line.getPointAtLength(line.getTotalLength() * q), s = line.ownerSVGElement;
    tip.style.transform = 'translate(' + (s.parentNode.clientWidth * 0 + 12 + p.x / 600 * s.clientWidth) + 'px,' + (41 + p.y / 190 * 190) + 'px)';
    di = (di + 1) % dl.length;
  }
  dash(); if (!still && dl.length) setInterval(dash, 2200);

  /* ---- القصة ---- */
  var proc = $('.proc'), panel = $('#proc'), lis = $$('.stp li'), lbs = $$('.lbs'), stp = $('.stp'), cur = -1;
  function step(n) { if (n === cur) return; cur = n; panel.dataset.step = n; lis.forEach(function (l, i) { l.classList.toggle('on', i === n); }); lbs.forEach(function (l, i) { l.classList.toggle('on', i === n); }); }
  if (proc) {
    step(still ? 2 : 0);
    if (still) { proc.style.height = 'auto'; }
    lis.forEach(function (l, i) { l.style.cursor = 'pointer'; l.addEventListener('click', function () {
      if (still) return step(i); var y = proc.getBoundingClientRect().top + scrollY + (proc.offsetHeight - innerHeight) * (i + .4) / 6; lenis ? lenis.scrollTo(y) : scrollTo(0, y);
    }); });
  }

  /* ---- الإطار المتحرك ---- */
  var vh = innerHeight, vw = root.clientWidth, pans = $$('.pan'), runs = $$('.run'), rx = [0, 0], seen = scrollY, vel = 0, last = 0;
  var wall = $('#wall'), chs = $('#chs'), figs = wall ? $$('.sharp figure', wall) : [], cap = wall && $('.cap b'), ptr = null, L = { x: .5, y: .5 }, frame = 0;
  function measure() {
    vh = innerHeight; vw = root.clientWidth;
    pans.forEach(function (p) { p.track = $('.track', p); p.dist = Math.max(0, p.track.scrollWidth - vw); p.style.height = vh + p.dist + 'px'; });
    runs.forEach(function (r) { r.third = r.scrollWidth / 3; });
  }
  if (wall && matchMedia('(hover:hover)').matches) { wall.addEventListener('pointermove', function (e) { var r = wall.getBoundingClientRect(); ptr = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; }); wall.addEventListener('pointerleave', function () { ptr = null; }); }
  function tick(now) {
    requestAnimationFrame(tick); frame++;
    var y = scrollY, dt = Math.min(50, now - last); last = now; vel += (y - seen - vel) * .1; seen = y;
    if (proc) { var r = proc.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) { var q = clamp(-r.top / (r.height - vh)); step(Math.min(5, Math.floor(q * 6))); stp.style.setProperty('--p', q.toFixed(4)); } }
    if (chs) { var a = chs.getBoundingClientRect(); if (a.top < vh && a.bottom > 0) { var c = clamp((vh * .82 - a.top) / (a.height + vh * .2)); chs.style.setProperty('--p', c.toFixed(3)); $$('li', chs).forEach(function (l, i, s) { l.classList.toggle('on', c > i / (s.length - 1) - .04); }); } }
    pans.forEach(function (p) { var r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return; p.track.style.transform = 'translate3d(' + (clamp(-r.top / (r.height - vh || 1)) * p.dist).toFixed(1) + 'px,0,0)'; });
    runs.forEach(function (r, i) { rx[i] = (rx[i] + dt * .035 + Math.abs(vel) * .3) % (r.third || 1); r.style.transform = 'translate3d(' + (i ? r.third - rx[i] : rx[i]).toFixed(1) + 'px,0,0)'; });
    if (wall) {
      var w = wall.getBoundingClientRect(); if (w.top < vh && w.bottom > 0) {
        var t = now / 1000, g = ptr || { x: .5 + .24 * Math.sin(t * .42), y: .46 + .15 * Math.sin(t * .61 + 1) }; L.x += (g.x - L.x) * .06; L.y += (g.y - L.y) * .06;
        wall.style.setProperty('--lx', (L.x * 100).toFixed(2) + '%'); wall.style.setProperty('--ly', (L.y * w.height).toFixed(1) + 'px'); wall.style.setProperty('--ty', ((w.top / vh - .3) * 60).toFixed(1) + 'px');
        if (frame % 12 === 0) { var best = null, bd = 1e9; figs.forEach(function (f) { var b = f.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - w.left - L.x * w.width, b.top + b.height / 2 - w.top - L.y * w.height); if (d < bd) { bd = d; best = f; } }); if (cap.textContent !== best.dataset.n) cap.textContent = best.dataset.n; }
      }
    }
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
