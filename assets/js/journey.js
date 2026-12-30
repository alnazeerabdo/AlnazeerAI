/* رحلة النقطة: 169 نقطة تتحول من فكرة إلى خارطة إلى واجهة إلى نظام يتوسّع ويُراقَب ويتحسن. */
window.Journey = (function () {
  'use strict';
  var N = 169, INTRO = 0.7, SCENES = 6, OUTRO = 0.75, TOTAL = INTRO + SCENES + OUTRO;
  var SUN = [246, 192, 90], WHITE = [255, 255, 255], HAZE = [141, 149, 207];
  var TAU = Math.PI * 2;

  /* كل تشكيل يعيد: x, y, w, h, radius, alpha, color. الوحدة = S، والمركز = (0,0). */
  function dot(x, y, r, a, c) { return [x, y, r * 2, r * 2, r, a, c]; }

  function seed(i) { return i === 0 ? dot(0, 0, 0.09, 1, SUN) : dot(0, 0, 0.02, 1, SUN); }

  // خارطة: عُقد متصلة بخطوط منقّطة
  var nodes = [[0.62, 0, 0.075], [0.18, -0.36, 0.05], [0.18, 0, 0.05], [0.18, 0.36, 0.05], [-0.3, -0.46, 0.036], [-0.3, -0.2, 0.036], [-0.3, 0.06, 0.036], [-0.3, 0.36, 0.036], [-0.72, -0.07, 0.06]];
  var edges = [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [3, 7], [4, 8], [5, 8], [6, 8], [7, 8]];
  function plan(i) {
    if (i < nodes.length) { var n = nodes[i]; return dot(n[0], n[1], n[2], 1, i === 0 || i === 8 ? SUN : WHITE); }
    var k = i - nodes.length, e = edges[k % edges.length], per = Math.ceil((N - nodes.length) / edges.length);
    var q = (Math.floor(k / edges.length) + 1) / (per + 1), a = nodes[e[0]], b = nodes[e[1]];
    return dot(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, 0.007, 0.9, HAZE);
  }

  // واجهة: النقاط تصير كتل نظام حقيقي
  var ui = [];
  (function () {
    function box(x, y, w, h, r, a, c) { ui.push([x, y, w, h, r, a, c]); }
    box(0.6, -0.4, 0.09, 0.09, 0.045, 1, SUN);
    for (var s = 0; s < 5; s++) box(0.6, -0.22 + s * 0.12, 0.2, 0.034, 0.017, s === 1 ? 1 : 0.55, s === 1 ? SUN : HAZE);
    box(0.24, -0.4, 0.3, 0.05, 0.025, 1, WHITE); box(-0.62, -0.4, 0.18, 0.06, 0.03, 1, SUN);
    [0.23, -0.2, -0.63].forEach(function (x) { box(x, -0.2, 0.36, 0.2, 0.03, 0.16, WHITE); });
    [0.32, -0.11, -0.54].forEach(function (x) { box(x, -0.235, 0.14, 0.028, 0.014, 0.6, HAZE); });
    [0.29, -0.14, -0.57].forEach(function (x) { box(x, -0.17, 0.2, 0.05, 0.02, 1, WHITE); });
    [0.16, 0.26, 0.2, 0.34, 0.29, 0.4, 0.36, 0.46].forEach(function (h, k) { box(0.35 - k * 0.095, 0.44 - h / 2, 0.056, h, 0.014, 1, k === 7 ? SUN : HAZE); });
    for (var r = 0; r < 4; r++) box(-0.63, 0.06 + r * 0.115, 0.34, 0.04, 0.02, 0.45, WHITE);
  })();
  function build(i) {
    if (i < ui.length) return ui[i];
    var W = 1.7, H = 1.12, P = 2 * (W + H), q = (i - ui.length) / (N - ui.length) * P, x, y;
    if (q < W) { x = W / 2 - q; y = -H / 2; } else if (q < W + H) { x = -W / 2; y = -H / 2 + (q - W); }
    else if (q < 2 * W + H) { x = -W / 2 + (q - W - H); y = H / 2; } else { x = W / 2; y = H / 2 - (q - 2 * W - H); }
    return dot(x, y, 0.007, 0.8, HAZE);
  }

  // توسّع: حلقات تكبر من المركز
  var rings = [[0, 0]];
  for (var k = 1; k <= 7; k++) for (var j = 0; j < 6 * k; j++) rings.push([k, j / (6 * k) * TAU + k * 0.26]);
  function scale(i, t) {
    var g = rings[i], w = 0.5 + 0.5 * Math.sin(t * 2 - g[0] * 0.85);
    return dot(Math.cos(g[1]) * g[0] * 0.123, Math.sin(g[1]) * g[0] * 0.123, g[0] ? 0.011 + 0.015 * w : 0.075, g[0] ? 1 - g[0] * 0.07 : 1, g[0] === 0 || w > 0.93 ? SUN : WHITE);
  }

  // مراقبة: نبض حي
  function beat(x) {
    x = x - Math.floor(x);
    return 0.03 * Math.sin(x * TAU) + 0.44 * Math.exp(-Math.pow((x - 0.5) / 0.022, 2)) - 0.17 * Math.exp(-Math.pow((x - 0.56) / 0.02, 2)) + 0.08 * Math.exp(-Math.pow((x - 0.75) / 0.045, 2));
  }
  // نوزّع النقاط على طول المنحنى نفسه حتى تبقى القمم متصلة
  var arc = [0], M = 400;
  for (var s = 1; s <= M; s++) arc.push(arc[s - 1] + Math.hypot(0.88 / M, beat(s / M) - beat((s - 1) / M)));
  function phaseAt(len) {
    var L = arc[M], n = Math.floor(len / L), r = len - n * L, lo = 0, hi = M;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (arc[mid] <= r) lo = mid; else hi = mid; }
    return n + (lo + (r - arc[lo]) / (arc[hi] - arc[lo])) / M;
  }
  function lenAt(ph) { var n = Math.floor(ph), f = (ph - n) * M, i = Math.floor(f); return n * arc[M] + arc[i] + ((arc[i + 1] || arc[M]) - arc[i]) * (f - i); }
  function monitor(i, t) {
    if (i < 130) {
      var q = i / 129, start = t * 0.2, ph = phaseAt(lenAt(start) + q * 2 * arc[M]), head = i === 0;
      return dot(-0.88 + (ph - start) * 0.88, 0.1 - beat(ph), head ? 0.034 : 0.0105, head ? 1 : 1 - q * 0.65, head ? SUN : WHITE);
    }
    var m = i - 130, row = m % 3;
    return dot(-0.88 + Math.floor(m / 3) / 12 * 1.76, -0.5 + row * 0.42, 0.006, 0.6, HAZE);
  }

  // تحسين: حلزون يبدأ من نقطة ويكبر
  function improve(i, t) {
    var q = Math.sqrt(i / (N - 1)), a = q * TAU * 3.1 - t * 0.22;
    return dot(Math.cos(a) * q * 0.62, Math.sin(a) * q * 0.62, 0.007 + q * q * 0.036, 0.45 + q * 0.55, i > N - 26 ? SUN : WHITE);
  }
  var forms = [seed, plan, build, scale, monitor, improve, seed];

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function init(section, scrollTo) {
    var canvas = section.querySelector('canvas'), ctx = canvas.getContext('2d');
    var steps = [].slice.call(section.querySelectorAll('.steps li')), rail = section.querySelector('.rail');
    var W, H, S, cx, cy, dpr, shown = false, raf = 0, P = -1, active = -2, mouse = { x: -999, y: -999 };
    section.classList.add('live');

    steps.forEach(function (li, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = li.querySelector('h2').textContent;
      b.setAttribute('aria-label', b.textContent);
      b.addEventListener('click', function () {
        scrollTo(section.offsetTop + (section.offsetHeight - innerHeight) * (INTRO + i + 0.3) / TOTAL);
      });
      rail.appendChild(b);
    });
    var tabs = [].slice.call(rail.children);

    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      var small = W <= 800;
      S = small ? Math.min(W * 0.5, H * 0.32) : Math.min(W * 0.29, H * 0.6);
      cx = small ? W / 2 : W * 0.32; cy = small ? H * 0.31 : H * 0.47;
    }
    function target() {
      var r = section.getBoundingClientRect();
      return clamp(-r.top / (r.height - innerHeight)) * TOTAL;
    }
    function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }
    function disc(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, Math.max(r, 0), 0, TAU); ctx.fill(); }

    function draw(now) {
      raf = shown ? requestAnimationFrame(draw) : 0;
      var goal = target(); P = P < 0 ? goal : P + (goal - P) * 0.16;
      if (Math.abs(goal - P) < 0.0005) P = goal;
      var t = now / 1000, far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 20;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // الافتتاح: نقطة النهاية في الجملة السابقة تكبر وتصير مسرحاً
      var open = ease(clamp(P / INTRO));
      ctx.fillStyle = open < 1 ? '#EEF1F8' : '#191D45'; ctx.fillRect(0, 0, W, H);
      if (open < 1) disc(cx, cy, S * 0.09 + (far - S * 0.09) * open, '#191D45');

      var u = clamp((P - INTRO) / SCENES) * SCENES, k = Math.min(Math.floor(u), SCENES - 1), f = clamp((u - k - 0.5) / 0.5);
      var A = forms[k], B = forms[k + 1], birth = clamp((P - INTRO * 0.55) / (INTRO * 0.45));
      for (var i = N - 1; i >= 0; i--) {
        var a = A(i, t), b = f > 0 ? B(i, t) : a;
        var d = (i * 7919 % N) / N * 0.35, e = f > 0 ? ease(clamp((f - d) / 0.65)) : 0;
        var x = cx + (a[0] + (b[0] - a[0]) * e) * S, y = cy + (a[1] + (b[1] - a[1]) * e) * S;
        var w = (a[2] + (b[2] - a[2]) * e) * S * birth, h = (a[3] + (b[3] - a[3]) * e) * S * birth;
        var al = a[5] + (b[5] - a[5]) * e, c = [0, 1, 2].map(function (q) { return a[6][q] + (b[6][q] - a[6][q]) * e; });
        var mx = x - mouse.x, my = y - mouse.y, md = Math.hypot(mx, my), R = 90;
        if (md < R && w < S * 0.1) { var push = (1 - md / R) * 26 / (md || 1); x += mx * push; y += my * push; }
        if (w < 0.3) continue;
        var ra = Math.min((a[4] + (b[4] - a[4]) * e) * S * birth, w / 2, h / 2);
        ctx.fillStyle = rgba(c, al.toFixed(3)); ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, ra); else ctx.rect(x - w / 2, y - h / 2, w, h);
        ctx.fill();
      }
      // الختام: النقطة تعود وتكبر لتصير الفصل التالي
      var out = clamp((P - INTRO - SCENES) / (OUTRO * 0.85));
      if (out > 0) disc(cx, cy, S * 0.09 + (far - S * 0.09) * ease(out), '#F6C05A');

      var now_ = P < INTRO * 0.8 ? -1 : P > INTRO + SCENES - 0.2 ? SCENES : Math.min(Math.floor(u + 0.22), SCENES - 1);
      if (now_ !== active) {
        active = now_;
        steps.forEach(function (li, i) { li.classList.toggle('on', i === active); li.classList.toggle('past', i < active); });
        tabs.forEach(function (b, i) { if (i === active) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
        rail.classList.toggle('on', active >= 0 && active < SCENES);
        section.dataset.theme = active < 0 ? 'paper' : active === SCENES ? 'sun' : 'night';
        section.dispatchEvent(new CustomEvent('themechange', { bubbles: true }));
      }
    }
    size(); addEventListener('resize', size);
    section.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; } });
    section.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
    new IntersectionObserver(function (en) {
      shown = en[0].isIntersecting;
      if (shown && !raf) raf = requestAnimationFrame(draw);
    }).observe(section);
  }
  return { init: init };
})();
