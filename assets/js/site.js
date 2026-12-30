(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };

  /* ---- التمرير الناعم ---- */
  var lenis = null;
  if (!still && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, anchors: { offset: 0 } });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }

  /* ---- الحركة مع التمرير ---- */
  var root = document.documentElement, head = $('.top'), live = !still;
  if (live) root.classList.add('live');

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

  var hero = $('.hero'), man = $('.hero .man'), ghost = $('.hero .ghost'), name = $('.hero .name'), talk = $('.hero .talk'), pola = $('.pola'), heroImg = $('.hero-img');
  var fin = $('.fin-card'), finMan = $('.fin-card .man'), finGhost = $('.fin-card .ghost'), belt = $('.belt-in'), stars = $$('.state .star'), stateImg = $('.state-img');
  var journey = $('.journey'), band = $('.band'), shots = $$('.shots div'), steps = $$('.steps li'), ticks = $$('.ticks i'), fab = $('.wa-fab');
  var cards = $$('.card'), pans = $$('.pan'), projs = $$('.proj-img'), grow = $$('.cover,.cine'), drift = $$('.cell img,.plan-img img');
  var heads = [], inks = [];
  if (live) {
    heads = $$('[data-w]').map(function (el) { return { el: el, words: split(el, function (w) { var o = span('w'), i = span('wi', w); o.appendChild(i); return [o, i]; }) }; });
    inks = $$('[data-ink]').map(function (el) { return { el: el, words: split(el, function (w) { var s = span('wd', w); return [s, s]; }) }; });
  }

  var vh = innerHeight, vw = innerWidth;
  function measure() {
    vh = innerHeight; vw = root.clientWidth; if (!live) return;
    pans.forEach(function (p) { p.track = $('.track', p); p.dist = Math.max(0, p.track.scrollWidth - vw); p.style.height = vh + p.dist + 'px'; p.ol = p.matches('.path') ? $('ol', p) : null; p.cases = $$('.case', p); });
  }
  var out3 = function (x) { return 1 - Math.pow(1 - x, 3); }, io = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var vel = 0, seen = scrollY, lastY = scrollY, born = performance.now(), mx = 0, my = 0, sx = 0, sy = 0, beltX = 0;
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', function (e) { mx = e.clientX / vw - .5; my = e.clientY / vh - .5; }, { passive: true });
  function t3(el, x, y, s) { if (el) el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (s || 1).toFixed(4) + ')'; }
  function on(r) { return r.top < vh && r.bottom > 0; }

  function tick(now) {
    requestAnimationFrame(tick);
    var y = scrollY, d = y - seen; seen = y; vel += (d - vel) * .12;
    sx += (mx - sx) * .06; sy += (my - sy) * .06;
    var boot = function (a, l) { return out3(clamp((now - born - a) / l)); };

    if (hero) { var gone = y > hero.offsetHeight + 40 && root.classList.contains('live'); if (hero.gone !== gone) { hero.gone = gone; hero.style.visibility = gone ? 'hidden' : ''; } }
    if (hero && y < vh * 1.3) {
      var p = clamp(y / vh);
      t3(man, sx * -22, (1 - boot(80, 1300)) * vh * .2 + p * vh * .05 + sy * -8, 1 + p * .12);
      t3(ghost, sx * 34, (1 - boot(0, 1200)) * -60 + p * vh * .22, 1);
      t3(name, sx * -8, p * vh * -.16);
      t3(talk, sx * 16, (1 - boot(500, 1000)) * 160 + p * vh * -.3); t3(pola, sx * 46, (1 - boot(350, 1100)) * vh * .5 + p * vh * -.5 + sy * 26);
      if (pola) pola.style.transform += ' rotate(' + (-3 + sx * 5 - p * 6).toFixed(2) + 'deg)';
      if (heroImg) t3(heroImg, sx * -18, p * vh * .16, 1.12 - boot(0, 1800) * .06 + p * .06);
    }
    if (belt) { beltX = (beltX + .7 + Math.abs(vel) * .35) % (belt.scrollWidth / 3); belt.style.transform = 'translate3d(' + beltX.toFixed(1) + 'px,0,0)'; }
    stars.forEach(function (s) { s.style.transform = 'rotate(' + (y * .16).toFixed(1) + 'deg)'; });
    if (stateImg) { var sr = stateImg.parentNode.getBoundingClientRect(); if (on(sr)) stateImg.style.transform = 'translate3d(0,' + ((sr.top / vh - .3) * 90).toFixed(1) + 'px,0)'; }

    heads.forEach(function (h) {
      if (h.done) return;
      var r = h.el.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) { if (r.bottom < 0) { h.words.forEach(function (w) { w.style.transform = ''; }); h.done = 1; } else h.words.forEach(function (w) { if (!w.hid) { w.hid = 1; w.style.transform = 'translateY(125%)'; } }); return; }
      var q = clamp((vh * .98 - r.top) / (vh * .42)), all = 1;
      h.words.forEach(function (w, i) { var k = out3(clamp(q * (1 + h.words.length * .22) - i * .22)); if (k < 1) all = 0; w.style.transform = k === 1 ? '' : 'translateY(' + ((1 - k) * 125).toFixed(1) + '%)'; });
      if (all) h.done = 1;
    });
    inks.forEach(function (k) {
      var r = k.el.getBoundingClientRect(); if (!on(r)) return;
      var n = Math.round(clamp((vh * .84 - r.top) / (r.height + vh * .28)) * k.words.length); if (n === k.n) return; k.n = n;
      k.words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    });
    drift.forEach(function (i) { var r = i.parentNode.getBoundingClientRect(); if (on(r)) i.style.transform = 'translate3d(0,' + (-clamp((vh - r.top) / (vh + r.height)) * r.height * .14).toFixed(1) + 'px,0)'; });

    var hideFab = !!talk && y < vh * .5;
    if (journey) {
      var jr = journey.getBoundingClientRect();
      if (on(jr)) {
        band.style.setProperty('--o', io(clamp((vh * .75 - jr.top) / (vh * .85))).toFixed(4));
        var run = clamp(-jr.top / (jr.height - vh)) * 6 * 1.0001, cur = Math.min(5, Math.floor(run)); if (run > 0 && run < 6) hideFab = hideFab || vw < 801;
        shots.forEach(function (s, i) {
          var k = i ? io(clamp((run - i + .28) / .46)) : 1, seenBy = i < 5 && run > i + 1.3;
          s.style.visibility = k > 0 && !seenBy ? 'visible' : 'hidden'; s.style.clipPath = k < 1 ? 'inset(' + ((1 - k) * 100).toFixed(2) + '% 0 0 0)' : '';
          s.firstChild.style.transform = 'translate3d(' + (sx * -14).toFixed(1) + 'px,' + ((1 - k) * vh * .24).toFixed(1) + 'px,0) scale(' + (1.22 - clamp((run - i + .3) / 1.6) * .18).toFixed(4) + ')';
        });
        steps.forEach(function (s, i) {
          var a = i ? out3(clamp((run - i + .1) / .3)) : 1, b = i < 5 ? clamp((run - i - .72) / .2) : 0, v = a > 0 && b < 1;
          s.style.visibility = v ? 'visible' : 'hidden'; if (!v) return; s.style.opacity = (a * (1 - b)).toFixed(3);
          s.children[0].style.transform = 'translate3d(0,' + ((1 - a) * 90 - b * 80).toFixed(1) + 'px,0)'; s.children[1].style.transform = 'translate3d(0,' + ((1 - a) * 150 - b * 50).toFixed(1) + 'px,0)';
        });
        ticks.forEach(function (t, i) { t.style.setProperty('--f', clamp(run - i).toFixed(3)); });
      }
    }
    cards.forEach(function (c, i) { var nx = cards[i + 1]; if (nx) c.style.setProperty('--s', clamp((vh - nx.getBoundingClientRect().top) / (vh * .86)).toFixed(3)); });
    pans.forEach(function (p) {
      var r = p.getBoundingClientRect(); if (!on(r)) return;
      var q = clamp(-r.top / (r.height - vh || 1)); p.track.style.transform = 'translate3d(' + (q * p.dist).toFixed(1) + 'px,0,0)';
      p.cases.forEach(function (c) { var cr = c.getBoundingClientRect(); c.style.setProperty('--r', Math.max(-1, Math.min(1, (cr.left + cr.width / 2 - vw / 2) / vw)).toFixed(3)); });
      if (p.ol) p.ol.style.setProperty('--p', clamp(q * 1.04 + .06).toFixed(4));
    });
    projs.forEach(function (p) { var r = p.getBoundingClientRect(); if (on(r)) p.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height)).toFixed(3)); });
    grow.forEach(function (g) { var r = g.getBoundingClientRect(); if (on(r)) g.style.setProperty('--in', out3(clamp((vh - r.top) / (vh * .85))).toFixed(3)); });
    if (fin) { var fr = fin.getBoundingClientRect(); if (on(fr)) { var f = clamp((vh - fr.top) / fr.height); t3(finMan, sx * -20, (1 - out3(f)) * vh * .24, 1); t3(finGhost, sx * 26, (1 - f) * -110, 1); } }
    fab.classList.toggle('hide', hideFab);
  }

  var dark = $('.hero.pic');
  function bar() {
    var y = scrollY, past = hero ? y > hero.offsetHeight - 70 : y > 60;
    head.dataset.on = dark && !past ? 'light' : 'dark'; head.classList.toggle('solid', past);
    if (head.classList.contains('open')) return;
    if (y > lastY + 4 && y > 200) head.classList.add('away'); else if (y < lastY - 4 || y < 200) head.classList.remove('away');
    lastY = y;
  }
  addEventListener('scroll', bar, { passive: true }); bar(); measure();
  if (live) {
    addEventListener('resize', measure); addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    requestAnimationFrame(tick);
  }

  /* ---- القائمة ---- */
  var btn = $('#menuBtn');
  function menu(open) {
    head.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'إغلاق' : 'القائمة');
    if (lenis) lenis[open ? 'stop' : 'start'](); document.body.style.overflow = open ? 'hidden' : '';
  }
  btn.addEventListener('click', function () { menu(!head.classList.contains('open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && head.classList.contains('open')) { menu(false); btn.focus(); } });
  addEventListener('pageshow', function (e) { if (e.persisted) menu(false); });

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
      root.classList.add('filtering');
      document.startViewTransition(apply).finished.then(function () { $$('.proj', list).forEach(function (p) { p.style.viewTransitionName = ''; }); root.classList.remove('filtering'); });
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
