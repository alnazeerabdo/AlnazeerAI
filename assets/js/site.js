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

  /* ---- بداية قصيرة، مرة واحدة في الزيارة ---- */
  var first = false;
  try { first = !sessionStorage.seen; sessionStorage.seen = 1; } catch (x) {}
  if (first && !still && $('.hero') && scrollY < 10) {
    var c = document.createElement('div'), b = document.createElement('b'); c.className = 'intro'; b.appendChild($('.face img').cloneNode()); b.appendChild($('.ink3').cloneNode(true)); c.appendChild(b);
    document.body.appendChild(c); root.style.setProperty('--in', '1s'); setTimeout(function () { c.remove(); }, 1500);
  } else first = false;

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
    setTimeout(function () { rs.forEach(function (e) { io.observe(e); }); }, first ? 950 : 60);
  }

  /* ---- العنوان ---- */
  var rot = $$('.rot em'), ri = 0;
  if (!still && rot.length) setInterval(function () { rot[ri].className = 'off'; ri = (ri + 1) % rot.length; rot[ri].className = ''; void rot[ri].offsetWidth; rot[ri].className = 'on'; }, 3400);

  /* ---- حركة خفيفة مع التمرير: الصورة تميل، وكلمة الختام تنزلق ---- */
  var tilt = $('[data-tilt]'), talk = $('.talk .t');
  if (!still) {
    var move = function () {
      var h = innerHeight, r;
      if (tilt && (r = tilt.getBoundingClientRect()).bottom > -80 && r.top < h + 80) tilt.style.rotate = (-7 + 9 * clamp(1 - (r.top + r.height / 2) / h)).toFixed(2) + 'deg';
      if (talk && (r = talk.parentNode.getBoundingClientRect()).top < h) talk.style.transform = 'translate3d(' + (-innerWidth * .07 * (1 - clamp((h - r.top) / (r.height * 1.2)))).toFixed(1) + 'px,0,0)';
    };
    addEventListener('scroll', move, { passive: true }); addEventListener('resize', move); move();
  }
  var up = $('#up'); if (up) up.addEventListener('click', function () { lenis ? lenis.scrollTo(0) : scrollTo(0, 0); });

  /* ---- الخدمتان: المرور أو التركيز يبدّل الصورة ---- */
  var tabs = $$('.tabs a'), panes = $$('.pane');
  tabs.forEach(function (t, i) { function on() { tabs.forEach(function (o, k) { o.classList.toggle('on', k === i); panes[k].classList.toggle('on', k === i); }); } t.addEventListener('mouseenter', on); t.addEventListener('focus', on); t.addEventListener('click', function (e) { if (matchMedia('(hover:none)').matches) { e.preventDefault(); on(); } }); });

  /* ---- من أين إلى أين ---- */
  var trips = $$('.trip'), at = 0;
  $$('[data-go]').forEach(function (b) { b.addEventListener('click', function () { var d = +b.dataset.go; at = (at + d + trips.length) % trips.length; trips.forEach(function (t, i) { t.classList.toggle('on', i === at); t.classList.toggle('was', d > 0 ? i !== at && i === (at - 1 + trips.length) % trips.length : i !== at && i !== (at + 1) % trips.length); }); $('.pager b').textContent = at + 1 + ' / ' + trips.length; }); });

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
