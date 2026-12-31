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

  /* ---- الحركة مع التمرير ---- */
  var root = document.documentElement, live = !still;
  if (live) root.classList.add('live');
  var out3 = function (x) { return 1 - Math.pow(1 - clamp(x), 3); };
  var io = function (a, b, x) { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
  var back = function (x) { x = clamp(x) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x; };
  var mix = function (a, b, t) { return a + (b - a) * t; };

  /* نقسم النص كلمة كلمة، لا حرفاً حرفاً، لأن العربية متصلة */
  function split(el, make) {
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], out = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(function (n) {
      var f = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(function (w) {
        if (!w.trim()) { if (w) f.appendChild(document.createTextNode(' ')); return; }
        var r = make(w); f.appendChild(r[0]); out.push(r[1]);
      });
      n.parentNode.replaceChild(f, n);
    });
    return out;
  }
  function span(c, t) { var s = document.createElement('span'); s.className = c; if (t) s.textContent = t; return s; }
  function rise(w) { var o = span('w'), i = span('wi', w); o.appendChild(i); return [o, i]; }

  var vh = innerHeight, vw = root.clientWidth, tasks = [];
  /* يقيس مكان العنصر بلا تحويلاته، ثم ينادي fn(مكان أعلاه في النافذة، ارتفاعه) */
  function each(sel, fn) { $$(sel).forEach(function (el) { tasks.push({ el: el, fn: fn, y: 0, h: 0 }); }); }
  function measure() {
    vh = innerHeight; vw = root.clientWidth;
    pans.forEach(function (p) { p.track = $('.track', p); p.dist = Math.max(0, p.track.scrollWidth - vw); p.style.height = vh + p.dist + 'px'; p.ol = p.matches('.path') ? $('ol', p) : null; });
    tasks.forEach(function (t) { var y = 0, e = t.el; while (e) { y += e.offsetTop; e = e.offsetParent; } t.y = y; t.h = t.el.offsetHeight; });
  }
  var pans = $$('.pan');

  if (live) {
    $$('[data-load]').forEach(function (el) { split(el, rise).forEach(function (w, i) { w.style.setProperty('--i', i); }); });
    each('[data-w]', function (el, top) {
      var ws = el.ws || (el.ws = split(el, rise)), q = clamp((vh * .96 - top) / (vh * .36)); if (q === el.q) return; el.q = q;
      ws.forEach(function (w, i) { w.style.transform = 'translateY(' + ((1 - out3(q * (1 + ws.length * .2) - i * .2)) * 125).toFixed(1) + '%)'; });
    });
    each('[data-ink]', function (el, top, h) {
      var ws = el.ws || (el.ws = split(el, function (w) { var s = span('wd', w); return [s, s]; })), n = Math.round(clamp((vh * .82 - top) / (h + vh * .22)) * ws.length); if (n === el.n) return; el.n = n;
      ws.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    });
    /* البطاقات تصعد من تحت */
    each('[data-up]', function (el, top) { var q = out3((vh - top) / (vh * .42) - el.dataset.up * .16); if (q === el.q) return; el.q = q; el.style.transform = q === 1 ? '' : 'translateY(' + ((1 - q) * 110).toFixed(1) + 'px) rotate(' + ((1 - q) * (el.dataset.up % 2 ? -3 : 3)).toFixed(2) + 'deg)'; el.style.opacity = clamp(q * 2.2); });
    /* الأرقام تنقلب وتعدّ */
    each('[data-flip]', function (el, top) {
      var q = out3((vh * .98 - top) / (vh * .36) - el.dataset.flip * .18); if (q === el.q) return; el.q = q; el.style.transform = q === 1 ? '' : 'rotateX(' + ((1 - q) * -70).toFixed(1) + 'deg) translateY(' + ((1 - q) * 60).toFixed(1) + 'px)'; el.style.opacity = clamp(q * 2);
      var b = $('[data-n]', el); if (b) b.textContent = '+' + Math.round(b.dataset.n * q) + (b.dataset.s || '');
    });
    /* الخدمتان تبدآن بطاقة واحدة ثم تنفتحان */
    each('[data-spread]', function (el, top) {
      var a = el.children, q = io(0, 1, (vh * .9 - top) / (vh * .62)), wide = a[0].offsetTop === a[1].offsetTop;
      for (var i = 0; i < 2; i++) { var d = i ? -1 : 1; a[i].style.transform = q === 1 ? '' : wide ? 'translate(' + (-d * (1 - q) * (a[i].offsetWidth / 2 + 5)).toFixed(1) + 'px,' + ((1 - q) * 90).toFixed(1) + 'px) rotate(' + ((1 - q) * d * 7).toFixed(2) + 'deg)' : 'translateY(' + ((1 - out3((vh - a[i].offsetTop + el.offsetTop - top) / (vh * .5))) * 120).toFixed(1) + 'px)'; }
    });
    /* المشروع: من رسم على الورق إلى نظام حقيقي */
    each('.draws', function (el, top, h) { var q = io(0, 1, (vh * .78 - top) / (h + vh * .12)); el.style.setProperty('--d', q.toFixed(4)); el.style.setProperty('--e', q < 1 && q > 0 ? 0 : 1); });
    each('.services,.about,.head+.body .path', function (el, top) { el.classList.add('grow'); el.style.setProperty('--in', out3((vh - top) / (vh * .7)).toFixed(3)); });
    each('.cover', function (el, top) { el.style.setProperty('--in', out3((vh - top) / (vh * .85)).toFixed(3)); });
    each('.foot-logo', function (el, top) { el.style.setProperty('--in', io(0, 1, (vh - top) / (vh * .5)).toFixed(3)); });
    each('.me-img', function (el, top) { el.style.transform = 'translateY(' + ((1 - out3((vh - top) / (vh * .8))) * 0).toFixed(1) + 'px)'; el.firstElementChild.style.transform = 'translateY(' + ((1 - out3((vh - top) / (vh * .75))) * 60).toFixed(1) + '%)'; });
    each('.chaps', function (el, top, h) { el.style.setProperty('--z', clamp(-top / (h - vh || 1)).toFixed(3)); });
    each('.hero', function (el, top, h) { var q = clamp(-top / h); el.lastElementChild.style.transform = 'translateY(' + (q * 90).toFixed(1) + 'px) scale(' + (1 - q * .12).toFixed(4) + ')'; el.firstElementChild.style.transform = vw > 760 ? 'translateY(' + (q * 190).toFixed(1) + 'px)' : ''; });
  }

  /* ---- القصة: ورقة ثم مخطط ثم نظام يعمل ويُراقب ويتحسّن ---- */
  var tale = $('.tale'), acts = [], lis = [];
  function act(sel, fn) { $$(sel, tale).forEach(function (e, i, all) { acts.push(function (t) { fn(e, t, i, all.length); }); }); }
  function op(e, v) { e.style.opacity = v = clamp(v); e.style.visibility = v ? 'visible' : 'hidden'; }
  function tf(e, x, y, s, r) { e.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')' + (r ? ' rotate(' + r.toFixed(2) + 'deg)' : ''); }
  function pen(e, v) { v = clamp(v); e.style.strokeDasharray = '1 1'; e.style.strokeDashoffset = 1 - v; e.style.visibility = v ? 'visible' : 'hidden'; }
  if (live && tale) {
    /* t: من 0 (قبل الفكرة) إلى 6 (التحسين). كل مرحلة خطوة */
    act('.d-hand', function (e, t, i) { pen(e, (t + .55 - i * .1) / .22); });
    act('.d-note', function (e, t) { op(e, 1 - io(1, 1.35, t)); });
    act('.d-sheet', function (e, t) { var q = io(.95, 1.45, t); [['x', 150, 40], ['y', 50, 50], ['width', 340, 560], ['height', 400, 400], ['rx', 6, 16]].forEach(function (a) { e.setAttribute(a[0], mix(a[1], a[2], q)); }); e.setAttribute('transform', 'rotate(' + -4 * (1 - q) + ' 320 250)'); op(e, 1 - io(2.05, 2.2, t)); });
    act('.d-grid', function (e, t) { op(e, io(1, 1.3, t) * (1 - io(2.2, 2.7, t))); });
    act('.d-line', function (e, t, i) { pen(e, (t - 1.2 - i * .07) / .25); e.style.opacity = e.classList.contains('d-slot') ? 1 - io(5.2, 5.4, t) : 1 - io(2.1 + i * .06, 2.3 + i * .06, t); if (e.classList.contains('d-slot') && t > 2.1) e.style.strokeDasharray = '.04 .025'; });
    act('.d-wires path', function (e, t, i) { pen(e, (t - 1.6 - i * .05) / .15); e.style.opacity = 1 - io(2, 2.25, t); });
    act('.d-win', function (e, t) { var a = io(3.05, 3.4, t), b = io(4, 4.35, t), c = io(5, 5.3, t); tf(e, a * (1 - b) * 26, a * (1 - b) * -4 + b * (1 - c) * 26, 1 - a * (1 - b) * .16 + b * (1 - c) * -.03, 0); op(e, t > 1 ? 1 : 0); });
    act('.d-bg', function (e, t) { op(e, io(2, 2.1, t)); });
    act('.d-chrome', function (e, t) { op(e, io(2.1, 2.3, t)); });
    act('.d-side', function (e, t) { var q = io(2.1, 2.45, t); tf(e, (1 - q) * 60, 0, 1); op(e, q); });
    act('.d-fill', function (e, t, i) { op(e, io(2.2 + i * .07, 2.4 + i * .07, t)); });
    act('.d-k', function (e, t, i) { var q = back((t - 2.35 - i * .08) / .25); tf(e, 0, (1 - q) * 16, mix(.6, 1, q)); op(e, (t - 2.35 - i * .08) / .1); });
    act('.d-bar', function (e, t, i, n) { var q = out3((t - 2.45 - (n - i) * .04) / .3), u = back((t - 5.15 - (n - i) * .05) / .35); e.style.transform = 'scaleY(' + (q * (.62 + .1 * Math.sin(i * 2)) + u * .42).toFixed(4) + ')'; e.style.fill = t > 5.15 + (n - i) * .05 ? '#E9B44C' : ''; });
    act('.d-row', function (e, t, i) { var q = out3((t - 2.6 - i * .07) / .25); tf(e, (1 - q) * 30, 0, 1); op(e, q); });
    act('.d-phone', function (e, t) { var q = back((t - 3.1) / .4), o = io(4, 4.3, t); tf(e, -o * 60, (1 - q) * 240 + o * 260, 1, (1 - q) * -14); op(e, t > 3.08 ? 1 - o : 0); });
    act('.d-p', function (e, t, i) { var q = back((t - 3.3 - i * .06) / .22), o = io(4 + i * .02, 4.2 + i * .02, t); tf(e, 0, 0, Math.max(0, q * (1 - o))); op(e, t > 3.3 + i * .06 ? 1 : 0); });
    act('.d-trend', function (e, t) { pen(e, (t - 4.2) / .5); e.style.opacity = 1 - io(5, 5.2, t); });
    act('.d-scan', function (e, t) { var q = (t - 4.2) / .5; e.setAttribute('x', 463 - clamp(q) * 408); op(e, q > 0 && q < 1 ? 1 : 0); });
    act('.d-toast', function (e, t) { var q = back((t - 4.4) / .28), o = io(5, 5.25, t); tf(e, 0, (1 - q) * -90 - o * 100, 1); op(e, t > 4.4 ? 1 - o : 0); });
    act('.d-warn', function (e, t) { var o = io(4.68, 4.76, t); tf(e, 0, 0, 1 - o * .5); op(e, 1 - o); });
    act('.d-ok', function (e, t) { tf(e, 0, 0, mix(.5, 1, back((t - 4.72) / .14))); op(e, (t - 4.72) / .05); });
    act('.d-ok path', function (e, t) { pen(e, (t - 4.78) / .12); });
    act('.d-new', function (e, t) { var q = back((t - 5.3) / .3); tf(e, (1 - q) * -120, (1 - q) * -60, mix(1.25, 1, q), (1 - q) * -10); op(e, (t - 5.3) / .08); });
    lis = $$('.steps li', tale).map(function (li) { return { el: li, a: split($('h2', li), rise), b: split($('p', li), rise) }; });
    each('.tale', function (el, top, h) {
      if (top > vh || top + h < 0) return;
      var t = top > 0 ? -top / vh * .62 : -top / (h - vh) * 6; if (t === el.t) return; el.t = t;
      acts.forEach(function (f) { f(t); }); el.style.setProperty('--p', clamp(t / 6).toFixed(4));
      lis.forEach(function (l, i) {
        var q = i ? (t - i + .02) / .3 : (t + .45) / .4, o = i < 5 ? (t - i - .8) / .18 : 0; l.el.style.visibility = q > 0 && o < 1 ? 'visible' : 'hidden'; if (q <= 0 || o >= 1) return; o = clamp(o); q = clamp(q);
        l.a.concat(l.b).forEach(function (w, j) { w.style.transform = 'translateY(' + ((1 - out3(q * 1.9 - j * .045)) * 125 - o * o * 125).toFixed(1) + '%)'; });
      });
    });
  }

  /* ---- شريط الأسماء يسرع مع التمرير ---- */
  var run = $('.run'), rx = 0, seen = scrollY, vel = 0, last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    var y = scrollY, dt = Math.min(50, now - last); last = now; vel += (y - seen - vel) * .1; seen = y;
    tasks.forEach(function (t) { var top = t.y - y; if (top < vh * 1.3 && top + t.h > -vh * .3) { t.off = 0; t.fn(t.el, top, t.h); } else if (!t.off) { t.off = 1; t.fn(t.el, top, t.h); } });
    pans.forEach(function (p) {
      var r = p.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return;
      var q = clamp(-r.top / (r.height - vh || 1)); p.track.style.transform = 'translate3d(' + (q * p.dist).toFixed(1) + 'px,0,0)'; if (p.ol) p.ol.style.setProperty('--p', clamp(q * 1.04 + .06).toFixed(4));
    });
    if (run) { rx = (rx + dt * .05 + Math.abs(vel) * .35) % (run.scrollWidth / 4 || 1); run.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,0,0)'; }
  }
  if (live) {
    measure(); addEventListener('resize', measure); addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);
    requestAnimationFrame(tick);
  }

  /* ---- القائمة العائمة ---- */
  var float = $('#float'), lastY = scrollY;
  function bar() { var y = scrollY; float.classList.toggle('on', y > 300 && !(y > lastY + 3 && tale && y > tale.offsetTop && y < tale.offsetTop + tale.offsetHeight)); lastY = y; }
  addEventListener('scroll', bar, { passive: true }); bar();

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
