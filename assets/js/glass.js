/* الزجاج: لوحة ثلاثية الأبعاد واحدة ثابتة خلف الصفحة، وكل قسم يحرّك ما فيها مع التمرير.
   الأقسام: .story (الرئيسية)، .works (المشاريع)، .hero[data-scene] (بقية الصفحات)، [data-slot]، .finale (الختام).
   بلا WebGL أو مع تقليل الحركة لا يعمل الملف، وتظهر الصفحة بنصوصها وصورها كاملة. */
(function () {
  'use strict';
  var T = window.THREE, root = document.documentElement;
  if (!T || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  if (!$('.story,.works,.hero[data-scene],[data-slot],.finale')) return;

  var clamp = function (x, a, b) { a = a || 0; b = b === undefined ? 1 : b; return x < a ? a : x > b ? b : x; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (a, b, x) { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
  var out = function (x) { return 1 - Math.pow(1 - clamp(x), 4); };
  var phone = Math.min(innerWidth, innerHeight) < 700, Z = 9, FOV = 30, VH = 2 * Z * Math.tan(FOV * Math.PI / 360);
  var NIGHT = '#0c0b0a', GOLD = '#E9B44C';

  var canvas = document.createElement('canvas'), gl;
  canvas.id = 'glass'; canvas.setAttribute('aria-hidden', 'true');
  try { gl = new T.WebGLRenderer({ canvas: canvas, antialias: !phone, powerPreference: 'high-performance' }); } catch (e) { return; }
  gl.toneMapping = T.NoToneMapping; gl.transmissionResolutionScale = phone ? .7 : .85;
  document.body.insertBefore(canvas, document.body.firstChild); root.classList.add('gl');

  var scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .1, 60), night = new T.Color(NIGHT), gold = new T.Color(GOLD);
  cam.position.z = Z; scene.background = night.clone(); scene.environment = studio();
  var W, H, VW, port, vh, scale = 1;
  function size() {
    W = root.clientWidth; H = canvas.clientHeight || innerHeight; vh = innerHeight; port = W / vh < .8; VW = VH * W / H;
    gl.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 1.75) * scale); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();

  /* ---- إضاءة استوديو تنعكس على الحواف ---- */
  function studio() {
    var e = new T.Scene(); e.background = new T.Color('#060505');
    [['#ffffff', 7, 9, 1.2, 0, 9, 2], ['#ffffff', 5, .8, 9, -9, 1, 3], ['#ffd48a', 6, .7, 9, 9, 0, 1], [GOLD, 2.2, 7, 5, 3, -8, -4], ['#ffffff', 2.4, 3, 3, -5, 5, 8]].forEach(function (c) {
      var m = new T.Mesh(new T.PlaneGeometry(c[2], c[3]), new T.MeshBasicMaterial({ color: new T.Color(c[0]).multiplyScalar(c[1]), side: T.DoubleSide }));
      m.position.set(c[4], c[5], c[6]); m.lookAt(0, 0, 0); e.add(m);
    });
    var g = new T.PMREMGenerator(gl), r = g.fromScene(e, .012, .1, 60).texture; g.dispose(); return r;
  }

  /* ---- زجاج: انكسار حقيقي لما خلفه، وحافة مضيئة. morph يحوّل المكعب إلى كرة ---- */
  function glass(thick, ior, sheen, morph) {
    var m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0, transmission: 1, thickness: thick, ior: ior, dispersion: 5, envMapIntensity: 1.4 }), c = new T.Color('#fff3dc');
    m.onBeforeCompile = function (h) {
      if (morph) {
        h.uniforms.uM = morph;
        h.vertexShader = h.vertexShader.replace('void main() {', 'attribute vec3 ball;uniform float uM;void main() {')
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(mix(normal,ball,uM));').replace('#include <begin_vertex>', 'vec3 transformed=mix(position,ball,uM);');
      }
      h.fragmentShader = h.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' +
        'float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.4)*.8*(.45+.55*smoothstep(-.7,.9,dot(normal,normalize(vec3(-.45,.8,.3)))));' +
        'gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(' + [c.r, c.g, c.b].map(function (x) { return x.toFixed(4); }) + '),clamp(edge+' + sheen.toFixed(4) + ',0.,1.));');
    };
    m.customProgramCacheKey = function () { return sheen + (morph ? 'm' : ''); }; return m;
  }
  var all = [];
  function add(o) { scene.add(o); all.push(o); return o; }
  function bytes(b, A) { var x = atob(b), u = new Uint8Array(x.length), i; for (i = 0; i < x.length; i++) u[i] = x.charCodeAt(i); return new A(u.buffer); }
  function part(m) {
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(bytes(m.p, Int16Array), function (v) { return v / 4000; }), 3));
    g.setAttribute('normal', new T.BufferAttribute(bytes(m.n, Int8Array), 3, true)); g.setIndex(new T.BufferAttribute(bytes(m.t, m.w === 2 ? Uint16Array : Uint32Array), 1)); return g;
  }

  /* ---- الحرف: جسم الشعار وريشته، ونقطته كرة مستقلة ---- */
  var logo = null, bowl, wedge;
  if (window.MARK) { var lg = glass(.9, 1.4, .035); bowl = new T.Mesh(part(MARK.bowl), lg); wedge = new T.Mesh(part(MARK.wedge), lg); logo = add(new T.Group()); logo.add(bowl, wedge); }
  function setLogo(x, y, s, rx, ry, u) {
    if (!logo || u >= 1) return; logo.visible = true; logo.scale.setScalar(s); logo.position.set(x, y, 0); logo.rotation.set(rx, ry, 0);
    bowl.position.set(-u * 2.2, -u * 4.6, u * 1.5); bowl.rotation.set(u * .9, -u * .8, u * .7);
    wedge.position.set(u * 3.4, -u * 3.6, u * 2.4); wedge.rotation.set(-u * .8, u * 1.3, -u * .9);
  }
  var eu = new T.Euler();
  function tip(x, y, s, rx, ry, v) { return v.set(.017, 1.065, 0).multiplyScalar(s).applyEuler(eu.set(rx, ry, 0)).add(new T.Vector3(x, y, 0)); }
  var ballGeo = new T.SphereGeometry(1, 96, 64), ballMat = glass(1.5, 1.26, 0);
  var dot = add(new T.Mesh(ballGeo, ballMat)), dot2 = add(new T.Mesh(ballGeo, ballMat)), dot3 = add(new T.Mesh(ballGeo, ballMat));

  /* ---- ضوء ذهبي خلف الزجاج ---- */
  var PLAIN = 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  function sunny() {
    return add(new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ depthWrite: false, blending: T.CustomBlending, vertexShader: PLAIN,
      fragmentShader: 'varying vec2 u;void main(){float d=length(u),c=smoothstep(.302,.292,d),g=pow(max(0.,1.-d),2.6)*.42;gl_FragColor=vec4(mix(vec3(.56,.30,.06),vec3(.81,.455,.072),c),max(c,g));\n#include <colorspace_fragment>\n}' })));
  }
  var sun = sunny(), sun2 = sunny(), sun3 = sunny();
  function put(o, x, y, z, s) { o.visible = s > .001; o.position.set(x, y, z); o.scale.setScalar(s); }

  /* ---- ثماني قطع زجاجية: عقد ثم لبنات ثم أعمدة ثم مدار ---- */
  var N = 8, morph = { value: 1 }, bits = add(new T.InstancedMesh(brick(), glass(.55, 1.3, .03, morph), N)), M = new T.Matrix4(), P = new T.Vector3(), Sc = new T.Vector3(), Q0 = new T.Quaternion();
  bits.frustumCulled = false;
  function brick() {
    var g = new T.BoxGeometry(2, 2, 2, 18, 18, 18), p = g.attributes.position, n = g.attributes.normal, b = new Float32Array(p.count * 3), r = .26, v = new T.Vector3(), c = new T.Vector3(), i;
    for (i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); c.copy(v).normalize(); b.set([c.x, c.y, c.z], i * 3);
      c.set(clamp(v.x, r - 1, 1 - r), clamp(v.y, r - 1, 1 - r), clamp(v.z, r - 1, 1 - r)); v.sub(c).normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.setAttribute('ball', new T.BufferAttribute(b, 3)); return g;
  }
  var GRID = [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1]];
  /* لكل تشكيل: مكان القطعة وأبعادها */
  var FORM = {
    none: function (i, t, a) { a[0] = a[1] = a[2] = 0; a[3] = a[4] = a[5] = 0; },
    plan: function (i, t, a) { a[0] = GRID[i][0] * .92; a[1] = GRID[i][1] * .92; a[2] = Math.sin(t * .8 + i * 2) * .12; a[3] = a[4] = a[5] = .23; },
    cubes: function (i, t, a) { var o = .37 + .02 * Math.sin(t); a[0] = (i & 1 ? 1 : -1) * o; a[1] = (i & 2 ? 1 : -1) * o; a[2] = (i & 4 ? 1 : -1) * o; a[3] = a[4] = a[5] = .345; },
    columns: function (i, t, a) { var h = .16 + i * i * .021 + .02 * Math.sin(t * 1.2 + i); a[0] = i * .38 - 1.33; a[1] = h - 1.05; a[2] = 0; a[3] = a[5] = .155; a[4] = h; },
    ring: function (i, t, a) { var g = i / N * 6.2832 + t * .45; a[0] = Math.cos(g) * 1.45; a[1] = 0; a[2] = Math.sin(g) * 1.45; a[3] = a[4] = a[5] = .15 + .04 * Math.sin(g * 2); }
  };
  var A = [0, 0, 0, 0, 0, 0], B = [0, 0, 0, 0, 0, 0];
  function form(a, b, f, t, x, y, s, rx, ry, rz) {
    var seen = 0;
    for (var i = 0; i < N; i++) {
      FORM[a](i, t, A); FORM[b](i, t, B); var k = a === b ? 0 : ease(i * .035, .72 + i * .035, f), q = [0, 1, 2, 3, 4, 5].map(function (j) { return mix(A[j], B[j], k); });
      P.set(q[0], q[1] + (a === b ? 0 : Math.sin(k * Math.PI) * .25), q[2]); Sc.set(Math.max(q[3], .0001), Math.max(q[4], .0001), Math.max(q[5], .0001)); seen += q[3]; bits.setMatrixAt(i, M.compose(P, Q0, Sc));
    }
    bits.instanceMatrix.needsUpdate = true; bits.visible = seen > .01; bits.position.set(x, y, 0); bits.scale.setScalar(s); bits.rotation.set(rx, ry, rz || 0);
  }
  /* خطوط ذهبية رفيعة: مخطط وشبكة ومدار */
  function lines(pts, loop) { var g = new T.BufferGeometry().setFromPoints(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2] || 0); })), m = new T.LineBasicMaterial({ color: GOLD, blending: T.CustomBlending, depthWrite: false }); return add(loop ? new T.LineLoop(g, m) : new T.LineSegments(g, m)); }
  var net = lines([-1, 0, 1].reduce(function (l, k) { k *= .92; return l.concat([[-.92, k], [.92, k], [k, -.92], [k, .92]]); }, [])), orbit = lines(Array.apply(null, Array(120)).map(function (_, i) { var a = i / 120 * 6.2832; return [Math.cos(a) * 1.45, 0, Math.sin(a) * 1.45]; }), true);
  function wire(o, a) { o.visible = a > .01; o.material.opacity = a * .75; o.position.copy(bits.position); o.rotation.copy(bits.rotation); o.scale.setScalar(bits.scale.x); }

  /* ---- كلمات كبيرة داخل المشهد، فتنكسر حين يمر الزجاج أمامها ---- */
  function type(text, color) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), px = phone ? 260 : 400, font = '700 ' + px + 'px "IBM Plex Sans Arabic"'; g.font = font;
    var w = Math.ceil(g.measureText(text).width), full = w + px * .3; c.width = Math.min(full, 4096); c.height = Math.ceil(px * 1.7);
    g.font = font; g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.translate(c.width / 2, px * 1.12); g.scale(c.width / full, 1); g.fillText(text, 0, 0);
    var map = new T.CanvasTexture(c); map.anisotropy = 8; map.minFilter = T.LinearMipmapLinearFilter;
    var m = add(new T.Mesh(new T.PlaneGeometry(full / px, 1.7), new T.MeshBasicMaterial({ color: color || '#fff', map: map, blending: T.CustomBlending, depthWrite: false }))); m.w = w / px; return m;
  }
  var D = -1.1, K = (Z - D) / Z; /* عمق النص وتصحيح حجمه */
  /* يضع الكلمة ويمينها عند حافة الصفحة. off إزاحة أفقية */
  function word(m, h, right, y, off, rx) { m.visible = Math.abs(off) < VW * 1.3; m.scale.setScalar(h * K); m.position.set((right - m.w * h / 2 + off) * K, y * K, D); m.rotation.x = rx || 0; }
  function pad() { return VW / 2 - clamp(W * .04, 18, 72) / H * VH; }

  /* ---- لقطات المشاريع بزوايا مستديرة ---- */
  function pull(im, src) { im.src = src; }
  function shot(src) {
    var tex = new T.Texture(), im = new Image(), m = add(new T.Mesh(new T.PlaneGeometry(1, 1, 24, 1), new T.ShaderMaterial({ depthWrite: false, blending: T.CustomBlending, uniforms: { map: { value: tex }, r: { value: 1.6 }, on: { value: 0 }, bend: { value: 0 } },
      vertexShader: 'varying vec2 v;uniform float bend;void main(){v=uv;vec3 p=position;p.z-=bend*(p.x*p.x)*1.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'varying vec2 v;uniform sampler2D map;uniform float r,on;void main(){vec2 q=abs(v-.5)*vec2(r,1.)-vec2(r,1.)*.5+.035;float d=length(max(q,0.))-.035,w=fwidth(d)+.0005;gl_FragColor=vec4(texture2D(map,v).rgb,(1.-smoothstep(-w,w,d))*on);\n#include <colorspace_fragment>\n}' })));
    m.ratio = 1.6; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    m.load = function () { if (m.asked) return; m.asked = 1; im.onload = function () { m.ratio = m.material.uniforms.r.value = im.naturalWidth / im.naturalHeight; tex.image = im; tex.needsUpdate = true; m.at = now; }; pull(im, src); }; return m;
  }

  /* ---- أسطر النص العادي تصعد كلمة كلمة ---- */
  function say(el) {
    var ws = [], last = -1; el.classList.add('say');
    if (el.children.length) return function (i, o) { i = clamp(i) * (1 - clamp(o || 0)); el.style.opacity = i; el.style.transform = 'translateY(' + ((1 - out(i)) * 24).toFixed(1) + 'px)'; }; /* فيه روابط: يظهر كاملاً */
    var t = el.textContent.trim().split(/\s+/); el.textContent = '';
    t.forEach(function (x, i) { var o = document.createElement('span'), n = document.createElement('span'); o.className = 'w'; n.className = 'wi'; n.textContent = x; o.appendChild(n); el.appendChild(o); if (i < t.length - 1) el.appendChild(document.createTextNode(' ')); ws.push(n); });
    return function (i, o) {
      i = clamp(i); o = clamp(o || 0); var key = i * 1000 + o; if (key === last) return; last = key; el.style.visibility = i > 0 && o < 1 ? 'visible' : 'hidden';
      ws.forEach(function (n, j) { var q = out(i * (1 + ws.length * .03) - j * .03), r = clamp(o * (1 + ws.length * .012) - j * .012); n.style.transform = 'translateY(' + ((1 - q) * 115 - r * r * 115).toFixed(1) + '%)'; });
    };
  }

  var acts = [], now = 0, t = 0, mx = 0, my = 0, tx = 0, ty = 0, born = 0, goldBg = 0;
  function act(el, fn, stage) { acts.push({ el: el, stage: stage || el, fn: fn, p: null }); }
  var v1 = new T.Vector3(), v2 = new T.Vector3();

  /* ============ الرئيسية: من الحرف إلى النقطة إلى المراحل الست ثم الحرف من جديد ============ */
  function story(el) {
    var intro = say($('.story-hero p', el)), steps = $$('li', el), says = steps.map(function (l) { return say($('p', l)); }), words = steps.map(function (l) { return type($('h2', l).textContent); });
    var l1 = type('كل نظام'), l2 = type('يبدأ من نقطة'), S0 = 3.3;
    var kf = [['none', 1, .72, 0, 0, 1.75], ['plan', 1, .3, -.62, .5, 1.3], ['cubes', 0, 0, .5, .7, 2.2], ['columns', 0, 0, .22, -.5, 3], ['ring', 1, .62, .42, 0, 1.7], ['none', 1, 0, .4, 0, 3]];
    el.style.height = (S0 + 5 + .75 + 1) * 100 + 'svh';
    act(el, function (p, cy) {
      var i = out(t / 2.2), S = port ? VW / 4.1 : VH / 4.6, x0 = port ? 0 : -VW * .1, y0 = (port ? VH * .1 : 0) + cy, u = ease(.15, 1.25, p), rx = -my * .16 + Math.sin(t * .5) * .06, ry = mx * .32 + Math.sin(t * .37) * .2 + (1 - i) * -2.4;
      var g = ease(2.3, 3.05, p), w = ease(1.15, 2.25, p), f = port ? VW / 5.1 : VW / 7.6, s = clamp(p - S0, 0, 5), k = Math.min(4, Math.floor(s)), fr = clamp((s - k - .24) / .52), e = ease(0, 1, fr), a = kf[k], b = kf[k + 1];
      var cx = port ? 0 : -VW * .235, cY = (port ? -VH * .06 : VH * .03) + cy, Q = port ? VW * .27 : Math.min(VH * .25, VW * .15), back = ease(4.35, 4.95, s), SE = port ? VW / 5 : VH / 5.4;
      setLogo(mix(x0, cx, back ? 1 : 0), mix(y0, cY, back ? 1 : 0), back ? SE : S * mix(.8, 1, i), rx, ry, back ? 1 - back : u);
      /* النقطة */
      tip(x0, y0, S * mix(.8, 1, i), rx, ry, v1); v1.y += (1 - out((t - .5) / 1.6)) * VH * .7 + Math.sin(t * 1.1) * .03;
      v2.set(mix(VW * .3, port ? -VW * .36 : -VW * .4, w) + mx * .3, mix(.75, -.6, ease(.15, .85, w)) * f * 1.1 + my * .25 + Math.sin(t * .9) * .05 + cy, .3); v1.lerp(v2, u);
      v2.set(cx + mx * .12, cY + my * .1 + Math.sin(t * .9) * .05, 0); v1.lerp(v2, g);
      if (back) { tip(cx, cY, SE, rx, ry, v2); v1.lerp(v2, back); }
      var r = mix(mix(S * .51, S * .51 * (port ? 1.15 : 1.35), u), Q * mix(a[2], b[2], e), g); if (back) r = mix(r, SE * .51, back);
      put(dot, v1.x, v1.y, v1.z, r);
      /* الضوء */
      var sx = mix(x0 + S * (1.25 + mx * .5), v1.x * 1.25, u), sy = mix(y0 + S * (.35 + my * .4), (v1.y - cy) * 1.25 + cy, u), ss = S * mix(7.4, port ? 1.7 : 3, u) * i;
      put(sun, mix(sx, cx * 1.29 + Q * mix(k ? .5 : 0, .5, e) + mx * .3, g), mix(sy, (cY - cy) * 1.29 + cy + Q * mix(k ? .25 : 0, .25, e) + my * .2, g), -2.6, mix(ss, Q * mix(a[5], b[5], e) * 1.9, g));
      /* القطع */
      if (s > .01) { morph.value = mix(a[1], b[1], ease(.15, .85, fr)); form(a[0], b[0], fr, t, cx, cY, Q, mix(a[3], b[3], e) - my * .15, mix(a[4], b[4], e) + mx * .3 + Math.sin(t * .3) * .12 + e * (k === 1 ? 3.1416 : 0) + (k > 1 ? 3.1416 : 0)); }
      var pl = k === 0 ? ease(.6, 1, fr) : k === 1 ? 1 - ease(0, .3, fr) : 0, ob = k === 3 ? ease(.6, 1, fr) : k === 4 ? 1 - ease(0, .3, fr) : 0; if (pl) wire(net, pl); if (ob) wire(orbit, ob);
      /* الجملة ثم أسماء المراحل */
      var en = ease(.75, 1.65, p), lv = ease(2.25, 2.95, p);
      if (en > 0 && lv < 1) [l1, l2].forEach(function (l, j) { var d = j ? -1 : 1; l.visible = true; l.scale.setScalar(f * K * (j && port ? .8 : 1)); l.position.set(d * ((1 - en) * VW * 1.25 - lv * VW * 1.3 + (p - 1.9) * VW * (port ? .015 : .07)), ((j ? -.62 : .72) * f + cy) * K, D); });
      words.forEach(function (m, j) {
        var q = p - S0 - j, n = ease(-.62, -.16, q), o = j < 5 ? ease(.32, .66, q) : 0; if (!n || o === 1) return;
        var h = Math.min((port ? VW * .84 : VW * .58) / m.w, VH * (port ? .15 : .27)); word(m, h, port ? pad() - (VW * .92 - m.w * h) * .12 : pad(), (port ? VH * .215 : VH * .02) + cy, -(1 - n) * VW * 1.15 + o * VW * .95, 0);
      });
      intro((t - .5) / 1.1, (p - .35) / .3); says.forEach(function (f, j) { var q = p - S0 - j; f((q + .3) / .32, j < 5 ? (q - .36) / .22 : 0); });
    }, $('[data-stage]', el));
  }

  /* ============ المشاريع: شاشة حقيقية وعدسة تمر فوقها ============ */
  function works(el) {
    var arts = $$('article', el), shots = arts.map(function (a) { return shot($('img', a).getAttribute('src')); }), says = arts.map(function (a) { return say($('p', a)); }), heads = arts.map(function (a) { return say($('h3', a)); }), gap = 1.15;
    el.style.height = (gap * (arts.length - 1) + 1.7) * 100 + 'svh';
    act(el, function (p, cy) {
      shots.forEach(function (m, j) {
        if (p > -1.5) m.load(); var q = p - .3 - j * gap, n = ease(-.8, -.12, q), o = j < arts.length - 1 ? ease(.3, .85, q) : 0; m.visible = m.at && n > 0 && o < 1; if (!m.visible) return;
        var h = Math.min((port ? VW * .98 : VW * .56) / m.ratio, VH * (port ? .4 : .58)); m.scale.set(h * m.ratio, h, h); m.material.uniforms.on.value = clamp((now - m.at) / 500); m.material.uniforms.bend.value = (1 - n) + o;
        m.position.set((port ? 0 : -VW * .2) * 1.08, ((port ? VH * .16 : VH * .02) + (1 - n) * -VH * 1.15 + o * VH * 1.15) * 1.08 + cy, -.7); m.rotation.set((1 - n) * -1.1 + o * .9 - my * .08, (port ? .12 : .34) + mx * .14, (1 - n) * -.12);
      });
      var a = p * 2.6, r = port ? VW * .17 : VH * .165, near = ease(-.6, .1, p); put(dot, (port ? 0 : -VW * .2) + Math.cos(a) * (port ? VW * .24 : VW * .17) + mx * .5, (port ? VH * .16 : VH * .02) + Math.sin(a * 1.4) * VH * (port ? .07 : .15) + my * .4 + cy, .9, r * near);
      arts.forEach(function (x, j) { var q = p - .3 - j * gap, i = (q + .25) / .35, o = j < arts.length - 1 ? (q - .32) / .22 : 0; heads[j](i, o); says[j](i - .15, o); x.classList.toggle('on', i > .6 && o < .4); });
    }, $('[data-stage]', el));
  }

  /* ============ بداية الصفحات الأخرى ============ */
  function hero(el) {
    var kind = el.dataset.scene, box = $('.hero-say', el), title = $('h1', el).textContent.trim(), lead = say($('.hero-say p', el)), ws = title.split(' '), rows = [title];
    if (title.length > 12) { var best = 1e9; ws.forEach(function (_, i) { if (!i) return; var a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), d = Math.max(a.length, b.length); if (d < best) { best = d; rows = [a, b]; } }); }
    var ms = rows.map(function (r) { return type(r); });
    act(el, function (p, cy, rc) {
      var i = out(t / 1.9), big = Math.max.apply(null, ms.map(function (m) { return m.w; })), n = rows.length - 1, low = (rc.top + rc.height / 2 - box.getBoundingClientRect().top) / H * VH + VH * .03, h = Math.min((port ? VW * .88 : VW * .56) / big, VH * (n ? port ? .14 : .2 : .3), ((rc.height / 2 - 84) / H * VH - low) / (n * 1.28 + 1.12)), y = Math.max(port ? VH * .2 : VH * .06, low + (n * .64 + .62) * h) + cy * 1.06;
      ms.forEach(function (m, j) { word(m, h, pad(), y + ((rows.length - 1) / 2 - j) * h * 1.28, -(1 - out((t - .1 - j * .12) / 1.5)) * VW * 1.1 + (j ? -1 : 1) * p * VW * .12, 0); });
      var tb = y - (n * .64 + .5) * h, room = tb - low - cy, cx = port ? 0 : -VW * .25, cY = port ? (tb + low + cy) / 2 : VH * .02 + cy * 1.12, Q = (port ? Math.min(VW * .27, room / 2.7) : Math.min(VH * .27, VW * .16)) * mix(.6, 1, i), rx = -my * .15 + Math.sin(t * .5) * .06 + p * .9, ry = mx * .35 + Math.sin(t * .37) * .2 - (1 - i) * 2 + p * 1.2, S = Q * .8;
      if (kind === 'logo' || kind === 'letter') { setLogo(cx, cY, S, rx, ry, 0); if (kind === 'logo') { tip(cx, cY, S, rx, ry, v1); put(dot, v1.x, v1.y + (1 - i) * VH, v1.z, S * .51); } put(sun, (cx + Q * .7) * 1.29, cY + Q * .3, -2.6, Q * 4 * i); }
      else if (kind === 'lens') { var a = t * .35 + p * 3; put(dot, (port ? 0 : VW * .02) + Math.cos(a) * VW * (port ? .2 : .24) + mx * VW * .12, y + Math.sin(a * 1.6) * h * .5 + my * .4, .5, (port ? VW * .19 : VH * .19) * i); put(sun, dot.position.x * 1.3 + .1, dot.position.y * 1.28, -2.6, dot.scale.x * 1.7); }
      else {
        morph.value = kind === 'ring' ? 1 : 0; var tilt = kind === 'cubes' ? [.5, .7 + t * .15] : kind === 'columns' ? [.22, -.5 + 3.1416] : [.42, 0]; form(kind, kind, 0, t, cx, cY, Q, tilt[0] - my * .15 + p * .8, tilt[1] + mx * .35 + (1 - i) * -2 + p);
        if (kind === 'ring') { put(dot, cx, cY + Math.sin(t) * .04, 0, Q * .62 * i); wire(orbit, i); } put(sun, cx * 1.29 + Q * (kind === 'ring' ? 0 : .5) + mx * .3, cY * 1.29 + (kind === 'ring' ? 0 : Q * .3), -2.6, Q * (kind === 'ring' ? 3 : 4) * i);
      }
      lead((t - .4) / 1.1, 0);
    });
  }

  /* ============ شكل زجاجي في مكان عنصر من الصفحة ============ */
  function slot(el) {
    var kind = el.dataset.slot;
    act(el, function (p, cy, r) {
      if (!r.width) return; var x = (r.left + r.width / 2 - W / 2) / H * VH, s = Math.min(r.width, r.height) / H * VH, q = clamp((r.top + r.height / 2) / vh, -1, 2) - .5, rx = q * .9 - my * .15, ry = q * -1.1 + mx * .35 + Math.sin(t * .4) * .15;
      if (kind === 'letter') setLogo(x, cy + s * .1, s / 3.1, rx, ry, 0); else { put(dot2, x + mx * .1, cy + Math.sin(t * .9) * .04, 0, s * .34); put(sun2, x * 1.29 + Math.sin(t * .6) * s * .14, cy * 1.29 + q * s * .8, -2.6, s * 1.3); }
    });
  }

  /* ============ الختام: النقطة تكبر حتى تملأ الصفحة ============ */
  function finale(el) {
    var h = say($('h2', el)), b = say($('.fin-in>p', el)), acts2 = $('.acts', el); el.style.height = '215svh';
    act(el, function (p, cy) {
      var g = ease(.05, .72, p), r = (port ? VW * .2 : VH * .17); if (g < .985) { put(dot3, mx * .3 * (1 - g), cy + my * .2 * (1 - g), 2 * g, r * mix(1, 14, g * g)); put(sun3, mx * .4 * (1 - g), cy * 1.29, -2.6, r * mix(2.6, 90, g * g)); }
      goldBg = ease(.52, .7, p); h((p - .6) / .3); b((p - .68) / .35); acts2.classList.toggle('on', p > .85);
    }, $('[data-stage]', el));
  }

  /* ---- الحلقة ---- */
  var slow = 0, blank = false, was = 0;
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
  function loop(n) {
    requestAnimationFrame(loop); if (document.hidden) { was = n; return; }
    var dt = Math.min(50, n - was || 16); was = now = n; born = born || n; t = (n - born) / 1000; mx += (tx - mx) * .06; my += (ty - my) * .06; goldBg = 0;
    all.forEach(function (o) { o.visible = false; });
    acts.forEach(function (a) {
      var r = a.el.getBoundingClientRect(); if (r.bottom < -vh * .25 || r.top > vh * 1.5) { a.p = null; return; }
      var raw = -r.top / vh, s = a.stage === a.el ? r : a.stage.getBoundingClientRect(); a.p = a.p === null ? raw : a.p + (raw - a.p) * (1 - Math.pow(.8, dt / 16.7));
      a.fn(a.p, (H / 2 - s.top - s.height / 2) / H * VH, r);
    });
    root.classList.toggle('gold', goldBg > .5); scene.background.copy(night).lerp(gold, goldBg);
    var any = goldBg > 0 || all.some(function (o) { return o.visible; }); if (!any && blank) return; blank = !any;
    if (any && dt > 30 && dt < 50) slow++; else if (slow > 0) slow -= .5; if (slow > 45 && scale > .5) { scale *= .78; slow = 0; size(); }
    gl.render(scene, cam); if (!canvas.dataset.ready) { canvas.dataset.ready = 1; }
  }
  document.fonts.load('700 100px "IBM Plex Sans Arabic"', 'النذير').catch(function () {}).then(function () {
    $$('.story').forEach(story); $$('.works').forEach(works); $$('.hero[data-scene]').forEach(hero); $$('[data-slot]').forEach(slot); $$('.finale').forEach(finale);
    window.dispatchEvent(new Event('resize')); requestAnimationFrame(loop);
  });
})();
