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

  /* ---- العالم الحي: كل قسم له data-scene، والتمرير يطير بالكاميرا من مشهد إلى مشهد ---- */
  var root = document.documentElement, head = $('.top'), lerp = function (a, b, k) { return a + (b - a) * k; };
  var beats = $$('[data-scene]').map(function (el) { return { el: el, scene: el.dataset.scene, say: $('.say', el), words: [], man: $('.man', el) }; });
  var world = null;
  if (!still && window.World && beats.length) {
    try {
      world = World.create($('#world'), { screens: $('.case') ? [
        { src: '/images/mudif/conversations.webp', pos: [-1.6, 22.2, 28], w: 8.6, rot: .2 }, { src: '/images/mudif/bookings.webp', pos: [-1.3, 19.9, 31.5], w: 3.3, rot: -.12 },
        { src: '/images/almadar/dashboard.webp', pos: [-1.6, 22.2, 8], w: 8.6, rot: .2 }, { src: '/images/almadar/deals.webp', pos: [-1.3, 19.9, 11.5], w: 3.3, rot: -.12 },
        { src: '/images/sijilpro/screen-1.webp', pos: [-3.1, 22, -12], w: 3.3, rot: .2 }, { src: '/images/sijilpro/screen-2.webp', pos: [.4, 21.5, -11.4], w: 3, rot: -.1 }
      ] : [] });
      root.classList.add('live');
    } catch (e) { world = null; }
  }
  var live = !!world;

  /* النص كلمة كلمة: لا نقسم الحروف لأن العربية متصلة */
  function split(el, cls) {
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], out = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(function (n) {
      var f = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach(function (w) {
        if (!w.trim()) { if (w) f.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span'); s.className = cls; s.textContent = w; f.appendChild(s); out.push(s);
      });
      n.parentNode.replaceChild(f, n);
    });
    return out;
  }
  var inks = [], slides = $$('.slide'), cards = $$('.card'), pans = $$('.pan'), projs = $$('.proj-img'), cover = $('.cover'), sheets = $$('.sheet');
  if (live) {
    beats.forEach(function (b) { b.el.dataset.fg = world.scenes[b.scene].fg > .5 ? 'light' : 'dark'; var t = $('[data-w]', b.el); if (t) b.words = split(t, 'w'); });
    inks = $$('[data-ink]').map(function (el) { return { el: el, words: split(el, 'wd') }; });
  }

  /* القياسات: تُحسب مرة وعند تغيّر الحجم */
  var vh = innerHeight, vw = innerWidth;
  function box(el) { var y = 0, e = el; while (e) { y += e.offsetTop; e = e.offsetParent; } return { y: y, h: el.offsetHeight }; }
  function measure() {
    vh = innerHeight; vw = root.clientWidth;
    if (!live) return;
    pans.forEach(function (p) { var t = $('.track', p); p.dist = Math.max(0, t.scrollWidth - vw); p.style.height = vh + p.dist * (vw < 800 ? 1.15 : 1) + 'px'; p.track = t; p.figs = $$('figure', t); p.ol = p.matches('.path') ? $('ol', t) : null; });
    beats.forEach(function (b) { var r = box(b.el); b.y = r.y; b.h = r.h; b.from = r.y; b.to = Math.max(r.y, r.y + r.h - vh); });
    sheets.forEach(function (s) { var r = box(s); s._y = r.y; s._h = r.h; s.tone = s.classList.contains('light') ? 'light' : 'dark'; });
    pans.forEach(function (p) { p._y = box(p).y; });
    projs.concat(cover || []).forEach(function (p) { var r = box(p); p._y = r.y; p._h = r.h; });
  }

  var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };
  var vel = 0, lastY = scrollY, lastSeen = scrollY, born = performance.now(), mx = 0, my = 0, sx = 0, sy = 0, haze = '';
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', function (e) { mx = e.clientX / vw - .5; my = e.clientY / vh - .5; }, { passive: true });

  function state(y) {
    // نبقى في المشهد معظم القسم، ثم نطير إلى التالي حول حدّ القسمين
    var i = 0; while (i < beats.length - 1 && y > (beats[i].to + beats[i + 1].from) / 2) i++;
    var j = i, k = 0;
    for (var n = 0; n < beats.length - 1; n++) {
      var A = beats[n], B = beats[n + 1], s = lerp(A.from, A.to, .62), e = lerp(B.from, B.to, .22);
      if (y <= s) { i = j = n; k = 0; break; }
      if (y < e) { i = n; j = n + 1; k = (y - s) / (e - s); break; }
      i = j = n + 1; k = 0;
    }
    var d = function (b) { return (y - (b.from + b.to) / 2) / vh; };
    return { a: beats[i].scene, b: beats[j].scene, k: k, drift: lerp(d(beats[i]), d(beats[j]), k), vel: vel };
  }

  function paint(y, now) {
    var boot = easeOut(clamp((now - born - 150) / 1500));
    beats.forEach(function (b, n) {
      if (y + vh < b.y || y > b.y + b.h) return;
      var into = clamp((y + vh - b.y) / vh), out = b.h > vh * 1.05 ? clamp((y - b.to) / (vh * .8)) : 0;
      if (n === 0) into = boot;
      b.words.forEach(function (w, i) {
        var q = easeOut(clamp((into - .42 - i * .06) / .4)); if (w.q === q) return; w.q = q;
        w.style.opacity = q; w.style.transform = q === 1 ? '' : 'translate3d(0,' + (1 - q) * 70 + '%,' + (1 - q) * -260 + 'px) rotateX(' + (q - 1) * 70 + 'deg)';
      });
      if (b.say) { var o = out * out; b.say.style.transform = o ? 'translate3d(0,0,' + o * 460 + 'px)' : ''; b.say.style.opacity = o ? Math.max(0, 1 - out * 1.7) : ''; }
      if (b.man) { var hp = clamp((y - b.y) / (b.h - vh || 1)); b.man.style.transform = 'translate3d(' + (sx * -26) + 'px,' + (sy * -12 + hp * hp * vh * .2 + (1 - boot) * 90) + 'px,0) scale(' + (1 + hp * .16) + ')'; b.man.style.opacity = boot * (1 - clamp(out * 1.5)); }
    });
    inks.forEach(function (k) {
      var r = k.el.getBoundingClientRect(), n, host = k.el.closest('.tale');
      if (r.bottom < 0 || r.top > vh) return;
      if (host) { var hr = host.getBoundingClientRect(); n = clamp((vh * .45 - hr.top) / (hr.height - vh * .75)); } else n = clamp((vh * .86 - r.top) / (r.height + vh * .3));
      n = Math.round(n * k.words.length); if (n === k.n) return; k.n = n;
      k.words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    });
    slides.forEach(function (s) { var r = s.parentNode.getBoundingClientRect(); if (r.top < vh && r.top > -vh) s.style.setProperty('--p', easeOut(clamp((vh - r.top) / (vh * .95))).toFixed(4)); });
    cards.forEach(function (c, i) { var nx = cards[i + 1]; if (nx) { var r = nx.getBoundingClientRect(); c.style.setProperty('--s', clamp((vh - r.top) / (vh * .86)).toFixed(3)); } });
    pans.forEach(function (p) {
      if (y + vh < p._y || y > p._y + p.offsetHeight) return;
      var q = clamp((y - p._y) / (p.offsetHeight - vh || 1)); p.track.style.transform = 'translate3d(' + q * p.dist + 'px,0,0)';
      p.track.style.setProperty('--v', vel.toFixed(3));
      p.figs.forEach(function (f) { f.style.setProperty('--r', Math.max(-1, Math.min(1, (f.offsetLeft + f.offsetWidth / 2 + p.dist * q - vw / 2) / vw)).toFixed(3)); });
      if (p.ol) p.ol.style.setProperty('--p', clamp(q * 1.04 + .06).toFixed(4));
    });
    projs.forEach(function (p) { if (y + vh < p._y || y > p._y + p._h) return; p.style.setProperty('--in', easeOut(clamp((y + vh - p._y) / (vh * .7))).toFixed(3)); p.style.setProperty('--p', clamp((y + vh - p._y) / (vh + p._h)).toFixed(3)); });
    if (cover) cover.style.setProperty('--in', easeOut(clamp((y + vh - cover._y) / (vh * .8))).toFixed(3));
  }

  function headTone(y) {
    var on = null;
    sheets.forEach(function (s) { if (s._y <= y + 40 && s._y + s._h > y + 40) on = 1; });
    return on;
  }
  function tick(now) {
    requestAnimationFrame(tick);
    var y = scrollY, dv = (y - lastSeen) / vh * 9; lastSeen = y;
    vel += (Math.max(-1, Math.min(1, dv)) - vel) * .14; if (Math.abs(vel) < .0008) vel = 0;
    sx += (mx - sx) * .06; sy += (my - sy) * .06;
    paint(y, now);
    var mid = y + vh * .5, near = null, best = 1e9, covered;
    sheets.forEach(function (s) { var d = mid < s._y ? s._y - mid : mid > s._y + s._h ? mid - s._y - s._h : 0; if (d < best) { best = d; near = s; } });
    // نوقف الرسم حين تغطي الأقسام الشاشة كلها
    covered = !beats.some(function (b) { return b.y < y + vh + 40 && b.y + b.h > y - 40; });
    if (near && root.dataset.tone !== near.tone) root.dataset.tone = near.tone;
    var over = headTone(y), fg;
    if (!covered) {
      var c = world.render(state(y), now), dark = c.fg > .5, m = dark ? c.top : c.hor, t = dark ? 0 : 255, mixk = dark ? .35 : .45;
      var hz = [m.r, m.g, m.b].map(function (v) { return Math.round(lerp(v * 255, t, mixk)); }).join(' ');
      if (hz !== haze) { haze = hz; root.style.setProperty('--haze', hz); }
      fg = dark ? 'light' : 'dark'; tick.fg = fg;
    }
    if (over) fg = near && root.dataset.tone === 'light' ? 'dark' : 'light'; else fg = tick.fg;
    if (head.dataset.on !== fg) head.dataset.on = fg;
  }
  function bar() {
    var y = scrollY; if (head.classList.contains('open')) return;
    if (y > lastY + 4 && y > 200) head.classList.add('away'); else if (y < lastY - 4 || y < 200) head.classList.remove('away');
    lastY = y;
  }
  addEventListener('scroll', bar, { passive: true });
  measure();
  if (live) {
    addEventListener('resize', measure); addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe($('main'));
    requestAnimationFrame(tick);
  } else {
    var flat = function () { var on = 'light'; beats.concat(sheets.map(function (s) { return { el: s }; })).forEach(function (b) { var r = b.el.getBoundingClientRect(); if (r.top <= 38 && r.bottom > 38) on = b.el.classList.contains('light') || /^(build|scale|improve|finale|contact)$/.test(b.scene) ? 'dark' : 'light'; }); head.dataset.on = on; };
    addEventListener('scroll', flat, { passive: true }); flat();
  }

  /* ---- القائمة ---- */
  var btn = $('#menuBtn');
  function menu(open) {
    head.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'إغلاق' : 'القائمة';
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
