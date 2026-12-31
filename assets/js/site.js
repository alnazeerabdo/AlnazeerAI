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
  function menu(o) { top.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); btn.setAttribute('aria-label', o ? 'أغلق القائمة' : 'افتح القائمة'); }
  btn.addEventListener('click', function () { menu(!top.classList.contains('open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && top.classList.contains('open')) { menu(false); btn.focus(); } });
  document.addEventListener('click', function (e) { if (!top.contains(e.target) || e.target.closest('nav a')) menu(false); });

  /* ---- الترويسة تنكمش إلى شريط في المنتصف ---- */
  var min = null;
  function bar() { var m = scrollY > 90; if (m !== min) root.classList.toggle('min', min = m); }
  addEventListener('scroll', bar, { passive: true }); bar();

  /* ---- الظهور، وستارة الصور، والعدّ ---- */
  var rs = $$('[data-r],[data-b],[data-n]');
  function count(box) {
    $$('[data-c]', box).forEach(function (el) {
      var n = +el.dataset.c, t0 = performance.now();
      (function f(t) { var k = clamp((t - t0) / 1400); el.textContent = '+' + Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
    });
  }
  function show(el) { el.classList.add('in'); if (el.hasAttribute('data-n')) count(el); setTimeout(function () { el.classList.add('done'); }, 1700); }
  if (still || !window.IntersectionObserver) rs.forEach(function (e) { e.classList.add('in', 'done'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { io.unobserve(e.target); show(e.target); } }); }, { rootMargin: '0px 0px -9% 0px' });
    rs.forEach(function (e) { e.closest('.hero') ? requestAnimationFrame(function () { show(e); }) : io.observe(e); });
  }

  /* ---- الأسئلة والمراحل القابلة للفتح ---- */
  $$('.qa button').forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-expanded', b.closest('.qa').classList.toggle('open')); }); });

  /* ---- قائمة الخدمات بلوحة المفاتيح ---- */
  var sub = $('.sub'), sb = sub && $('button', sub);
  if (sb) { sb.addEventListener('click', function () { sb.setAttribute('aria-expanded', sub.classList.toggle('open')); }); sub.addEventListener('mouseleave', function () { sub.classList.remove('open'); sb.setAttribute('aria-expanded', false); }); }

  /* ---- صورة صفحة «من أنا» تتبدل مع القصة ---- */
  var sw = $('[data-swap]'), st = $('.abs');
  if (sw && st) addEventListener('scroll', function () { sw.classList.toggle('two2', st.getBoundingClientRect().top < innerHeight * .55); }, { passive: true });

  /* ---- تصفية المشاريع ---- */
  var list = $('.plist');
  $$('.filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      function apply() {
        $$('.filter button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        $$('.stk', list).forEach(function (p) { p.hidden = !(b.dataset.f === 'all' || p.dataset.role === b.dataset.f || p.dataset.role === 'both'); });
      }
      if (still || !document.startViewTransition) return apply();
      $$('.stk', list).forEach(function (p, i) { p.style.viewTransitionName = 'p' + i; });
      root.classList.add('filtering');
      document.startViewTransition(apply).finished.then(function () { $$('.stk', list).forEach(function (p) { p.style.viewTransitionName = ''; }); root.classList.remove('filtering'); });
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
        var el = document.getElementById(id); if (!el) { v[id] = ''; return; } v[id] = el.value.trim();
        var wrong = id === 'email' ? v[id] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v[id]) : !v[id];
        if (wrong) { el.setAttribute('aria-invalid', 'true'); bad = bad || el; } else el.removeAttribute('aria-invalid');
      });
      if (bad) {
        note.textContent = bad.id === 'email' ? 'تأكد من البريد الإلكتروني، أو اتركه فارغاً.' : 'أكمل الحقول المحددة بالأحمر حتى أستطيع التواصل معك.';
        bad.focus(); return;
      }
      note.textContent = ''; submit.disabled = true; submit.firstElementChild.textContent = 'جارٍ الإرسال…';
      var fd = new FormData();
      fd.append('form', 'booking'); fd.append('name', v.fullName); fd.append('phone', v.phone); fd.append('email', v.email); fd.append('work', '');
      fd.append('problem', 'الخدمة: ' + NAMES[form.elements.service ? form.elements.service.value : 'unsure'] + '\n' + v.problem); fd.append('size', v.workSize || 'غير محدد');
      fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body: fd }).then(function () {
        $('#successName').textContent = v.fullName; form.hidden = true; sent.hidden = false; sent.focus(); form.reset();
      }).catch(function () {
        note.textContent = 'لم يصل طلبك بسبب مشكلة في الاتصال. جرّب مرة أخرى أو راسلني على واتساب.';
      }).then(function () { submit.disabled = false; submit.firstElementChild.textContent = 'أرسل طلبك'; });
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
