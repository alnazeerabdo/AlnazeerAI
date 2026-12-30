(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };

  /* ---- التمرير الناعم ---- */
  var lenis = null;
  if (!still && window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, anchors: { offset: 0 } });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  function scrollTo(y) { if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo(0, y); }

  /* ---- العناوين المنقوطة: تسقط النقاط عند ظهور العنوان ---- */
  var titles = $$('.dotted');
  if (still || !('IntersectionObserver' in window)) titles.forEach(function (t) { t.classList.add('in'); });
  else {
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); tio.unobserve(e.target); } });
    }, { threshold: 0.35 });
    titles.forEach(function (t) { tio.observe(t); });
  }

  /* ---- النص الذي يُكتب مع التمرير ---- */
  var ink = $('[data-ink]'), words = [];
  if (ink && !still) {
    var full = ink.textContent.trim();
    ink.setAttribute('aria-label', full); ink.setAttribute('role', 'text');
    ink.innerHTML = full.split(/\s+/).map(function (w) { return '<span class="wd" aria-hidden="true">' + w + '</span>'; }).join(' ');
    words = $$('.wd', ink);
  }

  var journey = $('.journey');
  if (journey && window.Journey && !still) Journey.init(journey, scrollTo);

  /* ---- كل ما يتبع موضع التمرير ---- */
  var head = $('.top'), themed = $$('[data-theme]'), cases = $$('.case'), finale = $('[data-finale]'), path = $('.path ol'), lastY = scrollY, queued = false;
  function measurePath() {
    if (!path) return;
    var last = path.lastElementChild;
    path.style.setProperty('--len', (last.offsetTop) + 'px');
  }
  function frame() {
    queued = false;
    var vh = innerHeight, y = scrollY, on = null;
    themed.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= 38 && r.bottom > 38) on = s.dataset.theme; });
    if (on) head.dataset.on = on;
    head.classList.toggle('flat', y < 40);
    if (!head.classList.contains('open')) {
      if (y > lastY + 4 && y > 200) head.classList.add('away'); else if (y < lastY - 4 || y < 200) head.classList.remove('away');
    }
    lastY = y;
    if (still) return;
    if (words.length) {
      var r = ink.getBoundingClientRect(), n = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.3)) * words.length;
      words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    }
    cases.forEach(function (c) { var r = c.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) c.style.setProperty('--p', (1 - Math.pow(1 - clamp((vh - r.top) / vh), 2)).toFixed(3)); });
    if (finale) { var fr = $('.finale-mark', finale).getBoundingClientRect(), q = clamp((vh - fr.top) / (Math.min(fr.height, vh) * 0.95)); finale.style.setProperty('--p', (q * q).toFixed(3)); }
    if (path) { var pr = path.getBoundingClientRect(); path.style.setProperty('--p', clamp((vh * 0.55 - pr.top) / (pr.height)).toFixed(4)); }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { measurePath(); queue(); });
  document.addEventListener('themechange', queue);
  addEventListener('load', function () { measurePath(); queue(); });
  measurePath(); frame();

  /* ---- القائمة ---- */
  var btn = $('#menuBtn');
  function menu(open) {
    head.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'إغلاق' : 'القائمة';
    if (lenis) lenis[open ? 'stop' : 'start'](); document.body.style.overflow = open ? 'hidden' : '';
  }
  btn.addEventListener('click', function () { menu(!head.classList.contains('open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && head.classList.contains('open')) { menu(false); btn.focus(); } });
  addEventListener('pageshow', function (e) { if (e.persisted) menu(false); });

  /* ---- النقطة الكبيرة تميل نحو المؤشر ---- */
  if (!still && matchMedia('(hover: hover)').matches) $$('.big-dot').forEach(function (d) {
    var box = d.parentElement;
    box.addEventListener('pointermove', function (e) {
      var r = box.getBoundingClientRect();
      d.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * 70 + 'px');
      d.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * 70 + 'px');
    });
    box.addEventListener('pointerleave', function () { d.style.setProperty('--mx', '0px'); d.style.setProperty('--my', '0px'); });
  });

  /* ---- تصفية المشاريع ---- */
  var list = $('.proj-list');
  $$('.filter button').forEach(function (b) {
    b.addEventListener('click', function () {
      function apply() {
        $$('.filter button').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        list.classList.toggle('filtered', b.dataset.f !== 'all');
        $$('.proj', list).forEach(function (p) { p.hidden = !(b.dataset.f === 'all' || p.dataset.role === b.dataset.f || p.dataset.role === 'both'); });
      }
      if (still || !document.startViewTransition) return apply();
      $$('.proj', list).forEach(function (p, i) { p.style.viewTransitionName = 'p' + i; });
      document.documentElement.style.setProperty('--from', '50% 50%');
      document.startViewTransition(apply).finished.then(function () { $$('.proj', list).forEach(function (p) { p.style.viewTransitionName = ''; }); });
    });
  });

  /* ---- سحب شريط الشاشات بالمؤشر ---- */
  $$('.shots-row').forEach(function (row) {
    var x0 = null, s0 = 0;
    row.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) { x0 = e.clientX; s0 = row.scrollLeft; } });
    addEventListener('pointermove', function (e) { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 4) row.classList.add('drag'); row.scrollLeft = s0 - (e.clientX - x0); });
    addEventListener('pointerup', function () { x0 = null; row.classList.remove('drag'); });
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
