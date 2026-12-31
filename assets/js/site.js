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
    $$('.ship,.end-r,.tape,.hero .acts').forEach(function (e) { away.observe(e); });
  }

  /* ---- العنوان ---- */
  var rot = $$('.rot em'), ri = 0;
  if (!still && rot.length) setInterval(function () { rot[ri].className = 'off'; ri = (ri + 1) % rot.length; rot[ri].className = ''; void rot[ri].offsetWidth; rot[ri].className = 'on'; }, 3400);

  /* ---- رحلة الصاروخ: صور جاهزة من نموذج ثلاثي الأبعاد (_src)، لا محرك ثلاثي الأبعاد في المتصفح.
     كل مشهد .scene يضع للصاروخ مواضع K(تمرير، س، ص، حجم) كنسب من الشاشة، وبينها يطير. ---- */
  var ship = $('#ship'), vh = innerHeight, vw = root.clientWidth, pans = $$('.pan');
  function topOf(e) { var y = 0; while (e) { y += e.offsetTop; e = e.offsetParent; } return y; }
  function sm(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }
  if (ship && !still) (function () {
    var cv = $('canvas', ship), g = cv.getContext('2d'); if (!g) return;
    var fl = $('.fl', ship), pad = $('.pad-i'), hero = $('.hero-t'), who = $('.who-s'), split = $('.split'), how = $('.how'), built = $('.built'), big = $('.big'), where = $('.where'), spot = $('#spot');
    var halves = $$('.half-in'), stg = $$('.stg li'), dots = $$('.dots i'), reel = $('.reel'), lns = $$('.ln'), trips = $$('.trip'), say = $('.say'), words = [];
    var sheet = new Image(), K = [], T = {}, phone = false, reelD = 0, cur = null, turn = 0, want = 0, acc = 0, py = scrollY, last = 0, fr = -1, thrust = 0, idle = 0, busy = false, ready = false, step = -1, FW = 480, FH = 800;
    say.innerHTML = say.textContent.split(/\s+/).map(function (w) { return '<span>' + w + '</span>'; }).join(' '); words = $$('span', say);
    function measure() {
      vh = innerHeight; vw = root.clientWidth; phone = vw < 900;
      [['who', who], ['split', split], ['how', how], ['built', built], ['big', big], ['where', where]].forEach(function (a) { T[a[0]] = { y: topOf(a[1]), h: a[1].offsetHeight }; });
      T.trips = trips.map(function (t) { return topOf(t) + t.offsetHeight * (phone ? .3 : .5); });
      var r = pad.getBoundingClientRect(), px = (r.left + r.width / 2) / vw, pyy = topOf(pad) + r.height * .39, ps = r.height * .964 / vh, e = spot.getBoundingClientRect(), ey = e.top + scrollY + e.height, ex = (e.left + e.width / 2) / vw;
      var s = phone ? .42 : Math.min(.86, vw * .29 / (.56 * vh)), end = function (o) { return o.y + o.h - vh; };
      reelD = Math.max(0, reel.scrollWidth - $('.film').clientWidth); how.style.setProperty('--F', (s * vh * 1.176).toFixed(0) + 'px'); split.style.setProperty('--R', (s * vh * .27 + 28).toFixed(0) + 'px');
      K = [[0, px, pyy / vh, ps], [vh * .24, px, pyy / vh - (phone ? .25 : .3), ps], [vh * .42, px, pyy / vh - (phone ? .3 : .34), ps * .98]];
      function pin(o, x, v, sc, x2, v2) { K.push([o.y - vh * .06, x, v - .03, sc], [end(o) + vh * .06, x2 === undefined ? x : x2, v2 === undefined ? v + .05 : v2, sc]); }
      if (phone) { pin(T.who, .5, .27, .36); pin(T.split, .5, .53, .34); pin(T.how, .5, .3, s); pin(T.built, .5, .8, .4); K.push([T.big.y - vh * .3, .15, .52, .38], [T.big.y + T.big.h - vh * .7, .12, .5, .38], [T.where.y + vh * .1, 0, .5, .36], [T.where.y + T.where.h - vh * .7, 0, .5, .36]); }
      else { pin(T.who, .85, .53, s); pin(T.split, .5, .53, s * .95); pin(T.how, .27, .54, s); pin(T.built, .145, .53, s); K.push([T.big.y - vh * .25, .145, .54, s], [T.big.y + T.big.h - vh * .8, .16, .54, s], [T.where.y + vh * .05, .5, .54, s * .95], [T.where.y + T.where.h - vh * .75, .5, .54, s * .95]); }
      var ls = phone ? .4 : s * .9, stop = Math.min(ey - vh * .86, root.scrollHeight - vh - 2); K.push([stop, ex, (ey - stop) / vh - ls * .44, ls]); T.stop = stop; T.ey = ey; T.ls = ls;
      for (var i = 1; i < K.length; i++) if (K[i][0] <= K[i - 1][0]) K[i][0] = K[i - 1][0] + 1;
      cur = null; wake();
    }
    function at(y) {
      if (y >= T.stop) { var z = K[K.length - 1]; return [z[1], z[2] - (y - T.stop) / vh, z[3], 0]; }
      var i = 1; while (i < K.length - 1 && y > K[i][0]) i++; var a = K[i - 1], b = K[i], t = (y - a[0]) / (b[0] - a[0]), q = sm(t);
      return [mix(a[1], b[1], q), mix(a[2], b[2], q), mix(a[3], b[3], q), (b[1] - a[1]) * vw / (b[0] - a[0]) * 6 * t * (1 - t)];
    }
    function draw(yaw) {
      var n = Math.max(0, Math.min(30, Math.round(yaw * 15 + 15))); if (n === fr) return; fr = n;
      g.clearRect(0, 0, FW, FH); g.drawImage(sheet, n % 8 * FW, Math.floor(n / 8) * FH, FW, FH, 0, 0, FW, FH);
    }
    function near(o) { return py + vh > o.y && py < o.y + o.h; }
    function prog(o) { return clamp((py - o.y) / (o.h - vh || 1)); }
    function scenes(sy) {
      var y = py, p, e;
      if (y < vh) hero.style.transform = 'translate3d(0,' + (sm(y / vh) * vh * .1).toFixed(1) + 'px,0)';
      if (near(T.who)) { p = clamp((y - T.who.y + vh * .35) / (T.who.h - vh * .85)); var n = Math.ceil(p * words.length); if (n !== T.n) { T.n = n; words.forEach(function (w, i) { w.className = i < n ? i === n - 1 && n < words.length ? 'on now' : 'on' : ''; }); } }
      if (near(T.split)) { e = 1 - sm((y - T.split.y + vh) / (vh * .95)); halves[0].parentNode.style.transform = 'translate3d(' + (phone ? '0,' + -e * 60 + '%' : e * 70 + '%,0') + ',0)'; halves[1].parentNode.style.transform = 'translate3d(' + (phone ? '0,' + e * 60 + '%' : -e * 70 + '%,0') + ',0)'; }
      if (near(T.how)) { var s = Math.min(5, Math.floor(prog(T.how) * 6)); if (s !== step) { step = s; how.dataset.step = s; stg.forEach(function (l, i) { l.className = i === s ? 'on' : i < s ? 'was' : ''; }); dots.forEach(function (d, i) { d.className = i <= s ? 'on' : ''; }); } }
      if (near(T.built)) { p = prog(T.built); reel.style.transform = 'translate3d(' + (p * reelD + (1 - sm((y - T.built.y + vh) / vh)) * -vw * .3).toFixed(1) + 'px,0,0)'; }
      if (near(T.big)) { p = (y + vh - T.big.y) / (T.big.h + vh) - .5; lns.forEach(function (l, i) { l.style.transform = 'translate3d(' + ((i % 2 ? 1 : -1) * p * vw * (phone ? .16 : .1)).toFixed(1) + 'px,0,0)'; }); }
      if (near(T.where)) trips.forEach(function (t, i) { var on = y + vh * .62 > T.trips[i]; if (t.on !== on) { t.on = on; t.classList.toggle('done', on); } });
    }
    function tick(now) {
      var dt = Math.min(.05, (now - last) / 1000), y = scrollY, dy = y - py; last = now; py = y;
      /* الأنف إلى الأسفل مع النزول وإلى الأعلى مع الصعود */
      acc = dy * acc < 0 ? dy : Math.max(-60, Math.min(60, acc + dy)); if (acc > 8) want = 1; else if (acc < -8) want = 0;
      var a = at(y), goal = want, landed = y > T.stop - vh * .42, h0 = T.how.y, h1 = T.how.y + T.how.h - vh, inHow = y > h0 - vh * .1 && y < h1 + vh * .04;
      if (y < vh * .34 || landed || y > h1 - vh * .2 && y < h1 + vh * .1) goal = 0;
      turn += (goal - turn) * (1 - Math.exp(-dt * 5)); if (Math.abs(goal - turn) < .002) turn = goal;
      var tilt = Math.max(-.75, Math.min(.75, Math.atan(a[3]) * .75)), x = a[0] * vw, sy = a[1] * vh, sc = a[2] * vh / 800;
      /* في مشهد المراحل يصير الصاروخ نقطة، ثم يُبنى، ثم يعود */
      var hide = inHow ? y < h0 + vh * .5 ? sm((y - h0 + vh * .1) / (vh * .16)) : 1 - sm((y - h1 + vh * .02) / (vh * .05)) : 0, dotted = y < h0 + vh * .5 ? 1 - hide * .92 : 1;
      if (!cur) cur = { x: x, y: sy, a: tilt, s: sc }; var k = 1 - Math.exp(-dt * 12), stuck = y < 4 || y > T.stop; cur.x += (x - cur.x) * k; cur.y += (sy - cur.y) * (stuck ? 1 : k); cur.a += (tilt - cur.a) * (1 - Math.exp(-dt * 7)); cur.s += (sc - cur.s) * k;
      var th = y < 3 || y > T.stop - vh * .04 || hide > .5 ? 0 : .5 + Math.min(.65, Math.abs(dy) / 40); thrust += (th - thrust) * (1 - Math.exp(-dt * 9));
      ship.style.transform = 'translate3d(' + (cur.x - 240).toFixed(2) + 'px,' + (cur.y - 400).toFixed(2) + 'px,0) rotate(' + (turn * 180 - cur.a * 57.3).toFixed(2) + 'deg) scale(' + (cur.s * dotted).toFixed(4) + ')';
      ship.style.opacity = hide > .99 ? 0 : dotted < 1 ? 1 : (1 - hide).toFixed(3); how.classList.toggle('built-now', hide > .8);
      fl.style.transform = 'scale(' + (.8 + thrust * .25).toFixed(3) + ',' + thrust.toFixed(3) + ')';
      var busyYaw = Math.sin(Math.PI * turn) * .95 + Math.sin(y / vh * 2.2) * .55 * sm((y - vh * .3) / vh) * (landed ? 0 : 1) + cur.a * .5; draw(busyYaw);
      scenes(sy); pad.parentNode.classList.toggle('lift', y > vh * .03);
      var moved = Math.abs(dy) > .05 || goal !== turn || Math.abs(x - cur.x) > .1 || Math.abs(sy - cur.y) > .1 || Math.abs(th - thrust) > .005 || Math.abs(tilt - cur.a) > .001 || Math.abs(sc - cur.s) > .0005;
      idle = moved ? 0 : idle + 1; if (idle < 4) requestAnimationFrame(tick); else busy = false;
    }
    function wake() { if (busy || !ready) return; busy = true; idle = 0; last = performance.now() - 16; requestAnimationFrame(tick); }
    addEventListener('scroll', wake, { passive: true });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { var y = T.how.y + (T.how.h - vh) * (i + .5) / 6; lenis ? lenis.scrollTo(y) : scrollTo(0, y); }); });
    function start() { FW = sheet.naturalWidth / 8; FH = sheet.naturalHeight / 4; cv.width = FW; cv.height = FH; ready = true; root.classList.add('fly'); measure(); addEventListener('resize', measure); addEventListener('load', measure); if (window.ResizeObserver) new ResizeObserver(measure).observe($('#main')); }
    sheet.src = $('.pad-i').getAttribute('src').replace('pad.webp', vw < 900 ? 'rocket-sheet-s.webp' : 'rocket-sheet.webp'); (sheet.decode ? sheet.decode() : new Promise(function (r) { sheet.onload = r; })).then(start, function () {});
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
