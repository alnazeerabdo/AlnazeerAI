/* نموذج الصاروخ (three.js). لا يُحمّل في الموقع، بل يُصوَّر مرة واحدة إلى صور ثابتة:
   1) esbuild _src/rocket.js --bundle --format=iife --outfile=/tmp/rocket.js
   2) node _src/render.js /tmp/rocket.js /tmp/shots
   3) python3 _src/pack.py /tmp/shots   (يضيف الحد الأسود واللهب المسطّح) */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, LineSegments, Points, BufferGeometry, Float32BufferAttribute, LatheGeometry, TorusGeometry, SphereGeometry, IcosahedronGeometry, CylinderGeometry, BoxGeometry, ExtrudeGeometry, EdgesGeometry, PlaneGeometry, Shape, Vector2, Vector3, Matrix4, Color, CatmullRomCurve3, MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, PointsMaterial, ShaderMaterial, DirectionalLight, PMREMGenerator, DoubleSide, BackSide } from 'three';

(function () {
  var root = document.documentElement, still = window.ROCKET_STILL;
  if (!still && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var docks = [].slice.call(document.querySelectorAll('.dock')); if (!docks.length) return;
  var cv = document.createElement('canvas'), gl; cv.id = 'rocket'; cv.setAttribute('aria-hidden', 'true');
  try { gl = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  document.body.insertBefore(cv, document.body.firstChild);
  
  var F = window.flight = window.flight || { stage: -1, night: 0 };
  var clamp = function (x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); };
  var io = function (a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  var back = function (x) { x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var GOLD = window.WIRE || 0xE9B44C, INK = 0x1b160e, WHITE = 0xfbf8f2;
  var scene = new Scene(), cam = new PerspectiveCamera(20, 1, 10, 20000), W = 1, H = 1, D = 1;

  /* إضاءة استوديو */
  (function () {
    var s = new Scene(), pm = new PMREMGenerator(gl);
    s.add(new Mesh(new SphereGeometry(50, 24, 16), new MeshBasicMaterial({ color: 0x8d877c, side: BackSide })));
    [[0, 30, 10, 34, 14, 7], [-32, 8, 14, 10, 34, 6], [34, 4, 6, 7, 30, 3.4], [6, -28, 10, 40, 14, 1.1], [0, 6, 40, 12, 10, 1.5]].forEach(function (a) {
      var m = new Mesh(new PlaneGeometry(a[3], a[4]), new MeshBasicMaterial({ color: new Color(1, .97, .9).multiplyScalar(a[5]), side: DoubleSide })); m.position.set(a[0], a[1], a[2]); m.lookAt(0, 0, 0); s.add(m);
    });
    scene.environment = pm.fromScene(s, .03).texture;
  })();
  var key = new DirectionalLight(0xfff2d8, 2.1); key.position.set(-.7, 1, 1.1); scene.add(key);
  var rim = new DirectionalLight(0xffc65c, 0); rim.position.set(1, .4, -.8); scene.add(rim);

  /* ---- النموذج ---- */
  /* مظهر مسطّح: لونان لكل مادة، وخط أسود سميك حول كل قطعة */
  var INKV = [21 / 255, 17 / 255, 10 / 255];
  function rgb(c) { return [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; }
  var flat = function (c, shade, hi, edge) { var m = new ShaderMaterial({ side: DoubleSide, uniforms: { c: { value: rgb(c) }, d: { value: rgb(shade) }, h: { value: rgb(hi) } },
    vertexShader: 'varying vec3 n,v;void main(){n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 n,v;uniform vec3 c,d,h;void main(){vec3 m=normalize(n);if(dot(m,v)<0.)m=-m;float l=dot(m,normalize(vec3(-.75,.35,.62)));vec3 o=l<.24?d:c;if(l>.9&&l<.965)o=h;gl_FragColor=vec4(o,1.);}' }); m.edge = edge === undefined ? .042 : edge; return m; };
  function hull(w, solid) { return new ShaderMaterial({ side: solid ? BackSide : DoubleSide, uniforms: { w: { value: w }, k: { value: INKV } },
    vertexShader: 'varying vec3 n,v;uniform float w;void main(){n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position+normalize(normal)*w,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying vec3 n,v;uniform vec3 k;void main(){' + (solid ? '' : 'if(dot(normalize(n),normalize(v))>0.)discard;') + 'gl_FragColor=vec4(k,1.);}' }); }
  var white = flat(0xffffff, 0xd9d2c4, 0xffffff), gold = flat(0xE9B44C, 0xb57a17, 0xffe2a0), ink = flat(0x15110A, 0x15110A, 0x5a5042, 0), steel = flat(0x4a4234, 0x15110A, 0x8b806c), glass = flat(0x15110A, 0x15110A, 0xffffff, 0);
  var curve = new CatmullRomCurve3([[.60, -1.78], [.80, -1.2], [.97, -.35], [1, .3], [.95, 1], [.80, 1.66], [.52, 2.35], [.22, 2.86], [0, 3.05]].map(function (p) { return new Vector3(p[0], p[1], 0); })).getPoints(220);
  function R(y) { for (var i = 1; i < curve.length; i++) if (curve[i].y >= y) { var a = curve[i - 1], b = curve[i]; return Math.max(0, mix(a.x, b.x, (y - a.y) / (b.y - a.y || 1))); } return 0; }
  function shell(y0, y1, grow, n) { var p = []; n = n || 26; for (var i = 0; i <= n; i++) { var y = mix(y0, y1, i / n); p.push(new Vector2(Math.max(.0001, R(y) + grow), y)); } return new LatheGeometry(p, 72); }
  function lathe(a, seg) { return new LatheGeometry(a.map(function (p) { return new Vector2(p[0], p[1]); }), seg || 56); }
  var ship = new Group(), body = new Group(), parts = []; ship.add(body); scene.add(ship);
  function part(off, spin) { var g = new Group(); g.off = new Vector3(off[0], off[1], off[2]); g.spin = spin || 0; body.add(g); parts.push(g); return g; }
  var add = function (g, geo, mat, x, y, z) { var m = new Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); g.add(m); if (mat.edge) m.add(new Mesh(geo, hull(mat.edge, geo.solid))); return m; };
  var pBase = part([0, -2.4, 0], 1.5); add(pBase, shell(-1.78, -1.16, 0), ink); add(pBase, lathe([[.3, -1.74], [.36, -1.86], [.42, -2.02], [.54, -2.3], [.5, -2.3], [.36, -2.02], [.24, -1.8]]), steel); add(pBase, new TorusGeometry(R(-1.16) + .005, .035, 12, 80).rotateX(Math.PI / 2), gold, 0, -1.16);
  var pLow = part([-2.3, -.6, .4], -2); add(pLow, shell(-1.16, .02, 0), white); add(pLow, new TorusGeometry(R(.02), .014, 8, 80).rotateX(Math.PI / 2), steel, 0, .02);
  var pMid = part([2.4, .5, .2], 2.2); add(pMid, shell(.02, 1.5, 0), white); add(pMid, shell(1.5, 1.68, .012, 6), ink);
  var pNose = part([0, 2.5, 0], -1.6); add(pNose, shell(1.68, 3.049, 0, 40), gold); add(pNose, new SphereGeometry(.055, 20, 16), ink, 0, 3.07);
  var WY = .74, WZ = R(WY) + .05;
  var pWin = part([.3, .3, 2.8]); add(pWin, new CylinderGeometry(.47, .47, .3, 64, 1, true).rotateX(Math.PI / 2), gold, 0, WY, WZ - .15); add(pWin, new TorusGeometry(.45, .085, 24, 80), gold, 0, WY, WZ - .02); var pane = add(pWin, new SphereGeometry(.44, 48, 24), glass, 0, WY, WZ - .06); pane.scale.z = .2;
  for (var i = 0; i < 10; i++) add(pWin, new SphereGeometry(.018, 10, 8), steel, Math.cos(i / 10 * 6.283) * .45, WY + Math.sin(i / 10 * 6.283) * .45, WZ + .063);
  var fs = new Shape(); fs.moveTo(0, 0); fs.bezierCurveTo(.3, -.1, .82, -.55, .86, -1.42); fs.bezierCurveTo(.87, -1.56, .72, -1.58, .64, -1.46); fs.bezierCurveTo(.46, -1.2, .24, -1.1, -.1, -1.08); fs.lineTo(-.1, 0);
  var fin = new ExtrudeGeometry(fs, { depth: .1, bevelEnabled: true, bevelSize: .035, bevelThickness: .04, bevelSegments: 5, curveSegments: 24 }); fin.translate(0, 0, -.05); fin.solid = 1;
  for (i = 0; i < 4; i++) { var a = Math.PI / 4 + i * Math.PI / 2, f = part([Math.cos(a) * 2, -1, -Math.sin(a) * 2]), m = add(f, fin, gold, Math.cos(a) * .84, -.62, -Math.sin(a) * .84); m.rotation.y = a; }
  /* معززان يظهران في مرحلة التحسين */
  var boost = [-1, 1].map(function (s) {
    var g = new Group(); add(g, lathe([[.2, -1.5], [.27, -1.2], [.28, .2], [.27, .4]]), white); add(g, lathe([[.27, .4], [.22, .72], [.1, .96], [.0001, 1.04]]), gold); add(g, lathe([[.28, -.9], [.288, -.88], [.288, -.72], [.28, -.7]]), ink); add(g, lathe([[.14, -1.48], [.24, -1.74], [.2, -1.74], [.1, -1.48]]), steel); add(g, new BoxGeometry(.4, .09, .12), steel, -s * .3, -.25); add(g, new BoxGeometry(.4, .09, .12), steel, -s * .3, -.95); g.s = s; body.add(g); return g;
  });
  /* اللهب */
  var fu = { t: { value: 0 }, k: { value: 1 } };
  function flameMat(core) {
    return new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { t: fu.t, k: fu.k, c: { value: core } },
      vertexShader: 'varying vec2 u;varying vec3 n,v;uniform float t,k;void main(){u=uv;vec3 p=position;float d=1.-uv.y;p.xz*=1.+.09*sin(t*31.+d*13.)*d+.06*sin(t*47.+d*29.);p.x+=.07*sin(t*23.+d*7.)*d*d;p.y*=k;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(p,1.);v=-normalize(q.xyz);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float t,c;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float d=1.-u.y,w=s(vec2(u.x*14.,d*5.-t*9.));float e=pow(abs(dot(normalize(n),v)),mix(1.5,.8,c));float a=e*smoothstep(1.,mix(.25,.5,c),d+w*.38*d);vec3 o=mix(vec3(1.,.93,.66),vec3(.98,.66,.16),smoothstep(0.,.45,d));o=mix(o,vec3(.93,.36,.08),smoothstep(.4,1.,d));o=mix(o,vec3(1.,.98,.86),c*(1.-d)*.9);gl_FragColor=vec4(o,a*mix(.92,1.,c));}' });
  }
  function flameGeo(r, l) { var p = [], n = 30; for (var i = 0; i <= n; i++) { var y = i / n; p.push(new Vector2(Math.max(.001, r * Math.pow(y, .62) * (1 + .5 * Math.sin(y * 3.1))), (y - 1) * l)); } return new LatheGeometry(p, 40); }
  var fa = flameMat(0), fb = flameMat(1), flames = new Group(); body.add(flames); flames.position.y = -2.24;
  add(flames, flameGeo(.44, 2.5), fa).renderOrder = 5; add(flames, flameGeo(.25, 1.35), fb).renderOrder = 6;
  boost.forEach(function (g) { g.fl = new Group(); g.fl.position.y = -1.7; add(g.fl, flameGeo(.2, 1.3), fa).renderOrder = 5; add(g.fl, flameGeo(.11, .7), fb).renderOrder = 6; g.add(g.fl); });

  /* المخطط */
  var wm = new LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0 }), wire = new Group(); body.add(wire);
  (function () {
    var p = [], n = 20, ys = []; for (var y = -1.78; y < 3; y += .3) ys.push(y);
    ys.forEach(function (y) { for (var i = 0; i < 48; i++) { var a = i / 48 * 6.2832, b = (i + 1) / 48 * 6.2832, r = R(y); p.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); } });
    for (var i = 0; i < n; i++) { var a = i / n * 6.2832; for (var k = 0; k < 40; k++) { var y0 = mix(-1.78, 3.05, k / 40), y1 = mix(-1.78, 3.05, (k + 1) / 40); p.push(Math.cos(a) * R(y0), y0, Math.sin(a) * R(y0), Math.cos(a) * R(y1), y1, Math.sin(a) * R(y1)); } }
    for (i = 0; i < 48; i++) { var c = i / 48 * 6.2832, d = (i + 1) / 48 * 6.2832; p.push(Math.cos(c) * .45, WY + Math.sin(c) * .45, WZ, Math.cos(d) * .45, WY + Math.sin(d) * .45, WZ); }
    var g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); wire.add(new LineSegments(g, wm)); wire.n = p.length / 3;
    var e = new EdgesGeometry(fin, 24); for (i = 0; i < 4; i++) { var q = Math.PI / 4 + i * Math.PI / 2, l = new LineSegments(e, wm); l.position.set(Math.cos(q) * .84, -.62, -Math.sin(q) * .84); l.rotation.y = q; wire.add(l); }
    var g2 = []; for (i = -6; i <= 6; i++) g2.push(i * .5, 0, -3, i * .5, 0, 3, -3, 0, i * .5, 3, 0, i * .5); var gg = new BufferGeometry(); gg.setAttribute('position', new Float32BufferAttribute(g2, 3)); var fl = new LineSegments(gg, new LineBasicMaterial({ color: GOLD, transparent: true, opacity: .25 })); fl.position.y = -2.5; wire.add(fl); wire.floor = fl;
  })();
  /* النقطة، والمدار والأقمار */
  var dot = add(body, new SphereGeometry(.3, 40, 28), gold, 0, .4);
  var halo = [0, 1].map(function () { return add(body, new TorusGeometry(1, .022, 8, 90), new MeshBasicMaterial({ color: 0x15110A, transparent: true }), 0, .4); });
  var orbit = new Group(); body.add(orbit); orbit.position.y = .5; orbit.rotation.set(.42, 0, .3);
  var om = new MeshBasicMaterial({ color: 0x15110A, transparent: true }); add(orbit, new TorusGeometry(2.05, .03, 8, 140).rotateX(Math.PI / 2), om);
  var sats = [0, 1, 2].map(function () { var g = new Group(); add(g, new BoxGeometry(.2, .2, .2), gold); add(g, new BoxGeometry(.46, .02, .17), ink, .36); add(g, new BoxGeometry(.46, .02, .17), ink, -.36); add(g, new CylinderGeometry(.09, .02, .07, 20), white, 0, .15); orbit.add(g); return g; });
  var scan = add(body, new TorusGeometry(1, .02, 8, 90).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: 0xFFD98A, transparent: true }));

  /* ---- المنصة والدخان ---- */
  var pad = new Group(); scene.add(pad);
  add(pad, lathe([[0, 0], [1.75, 0], [1.82, -.05], [1.82, -.22], [0, -.22]], 90), ink); add(pad, lathe([[1.82, -.22], [2.5, -.22], [2.58, -.28], [2.58, -.44], [0, -.44]], 90), white);
  add(pad, new TorusGeometry(1.4, .03, 10, 100).rotateX(Math.PI / 2), gold, 0, .01); add(pad, new TorusGeometry(2.2, .022, 10, 100).rotateX(Math.PI / 2), gold, 0, -.2);
  var arm = new Group(); pad.add(arm); arm.position.set(1.62, 0, -.35);
  [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]].forEach(function (p) { add(arm, new BoxGeometry(.055, 5, .055), ink, p[0], 2.5, p[1]); });
  for (i = 0; i < 10; i++) { add(arm, new BoxGeometry(.4, .04, .04), ink, 0, .25 + i * .5, .17); add(arm, new BoxGeometry(.04, .04, .4), ink, -.17, .25 + i * .5, 0); var br = add(arm, new BoxGeometry(.03, .6, .03), ink, 0, .5 + i * .47, .17); br.rotation.z = i % 2 ? .62 : -.62; }
  add(arm, new SphereGeometry(.09, 16, 12), gold, 0, 5.08); var clamps = [1.4, 3.1].map(function (y) { var g = new Group(); g.position.set(0, y, .1); add(g, new BoxGeometry(.72, .1, .14), gold, -.4); arm.add(g); return g; });
  var sm = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .96 }), smoke = new InstancedMesh(new IcosahedronGeometry(1, 3), sm, 40), M = new Matrix4(), seeds = []; pad.add(smoke); smoke.frustumCulled = false;
  for (i = 0; i < 40; i++) seeds.push([Math.random() * 6.283, .5 + Math.random() * 1.5, .3 + Math.random() * .5, Math.random()]);
  /* أثر الطيران */
  var tm = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xE9B44C, emissiveIntensity: .12, transparent: true, opacity: .9 }), trail = new InstancedMesh(new IcosahedronGeometry(1, 2), tm, 44), puffs = [], pi = 0; trail.frustumCulled = false; scene.add(trail);
  for (i = 0; i < 44; i++) puffs.push({ x: 0, y: 0, z: 0, r: 0, l: 1 });

  /* ---- القمر: النقطة التالية ---- */
  var moonG = new SphereGeometry(1, 128, 96), cr = [[0, .1, .99, .2], [.55, .5, .67, .15], [-.62, .42, .66, .19], [.22, .72, .65, .1], [-.2, .62, .76, .13], [.8, .1, .6, .17], [-.86, 0, .5, .13], [.35, .3, .88, .08], [-.38, .22, .9, .1], [-.05, .88, .47, .07], [.6, .75, .25, .08], [-.5, .8, .3, .1]].map(function (c) { var v = new Vector3(c[0], c[1], c[2]).normalize(); v.r = c[3]; return v; });
  (function () { var p = moonG.attributes.position, v = new Vector3(); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); var h = .004 * Math.sin(v.x * 23) * Math.sin(v.y * 19 + 1) * Math.sin(v.z * 21); cr.forEach(function (c) { var d = v.distanceTo(c) / c.r; if (d < 1.35) h += d < 1 ? -.03 * c.r * 5 * (1 - d * d) + .008 : .008 * (1.35 - d) / .35; }); v.multiplyScalar(1 + h); p.setXYZ(i, v.x, v.y, v.z); } moonG.computeVertexNormals(); })();
  var moon = new Mesh(moonG, new MeshStandardMaterial({ color: 0xD8982A, roughness: .85, metalness: 0, envMapIntensity: .7 })); scene.add(moon);

  /* ---- النجوم والكواكب ---- */
  var N = 340, sp = new Float32Array(N * 3), sd = []; for (i = 0; i < N; i++) sd.push([Math.random(), Math.random(), .15 + Math.random() * .85]);
  var sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(sp, 3)); var stm = new PointsMaterial({ color: 0xFFF1D2, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }), stars = new Points(sg, stm); stars.frustumCulled = false; stars.renderOrder = -2; scene.add(stars);
  var planets = [[.12, .3, 46, GOLD, .35, 1], [.52, .7, 26, 0xcfc6b4, .5, 0], [.05, .06, 17, 0x8b6a2c, .22, 0], [.4, .9, 12, 0xf6d894, .7, 0]].map(function (a) { var g = new Group(); add(g, new SphereGeometry(1, 48, 32), new MeshStandardMaterial({ color: a[3], roughness: .7 })); if (a[5]) { var r = add(g, new TorusGeometry(1.75, .09, 8, 100), new MeshStandardMaterial({ color: 0xf6e2b4, roughness: .6 })); r.scale.z = .15; r.rotation.set(1.25, .3, 0); } g.a = a; scene.add(g); return g; });

  /* ---- المحطات ---- */
  var CY = .4, TALL = 5.35, stops = [];
  function top(e) { var y = 0; while (e) { y += e.offsetTop; e = e.offsetParent; } return y; }
  function measure() {
    W = root.clientWidth; H = innerHeight; D = H / 2 / Math.tan(cam.fov * Math.PI / 360);
    gl.setSize(W, H, false); cam.aspect = W / H; cam.position.set(0, 0, D); cam.near = D * .05; cam.far = D * 6; cam.updateProjectionMatrix();
    var max = root.scrollHeight - H, prev = -1;
    stops = docks.map(function (d, i) {
      var pin = d.closest('[data-pin]'), a, b, y; if (pin) { y = top(pin); a = y; b = y + pin.offsetHeight - H; } else { y = top(d) + d.offsetHeight / 2; a = y - H * (+d.dataset.at || .5); b = d.dataset.to ? y - H * d.dataset.to : a; }
      if (!i) a = b = 0; if (i === docks.length - 1) a = b = Math.min(a, max - 2);
      a = Math.max(a, prev + 1); b = Math.max(a, b); prev = b;
      return { el: d, first: !i, L: !i && getComputedStyle(d.parentNode).position === 'sticky' ? d.parentNode.parentNode.offsetHeight - H : 0, side: +d.dataset.side || 0, pin: !!pin, a: a, b: b, k: d.dataset.k || '', rot: (+d.dataset.rot || 0) * Math.PI / 180, pitch: +d.dataset.pitch || 0, yaw: +d.dataset.yaw || 0, size: +d.dataset.size || .94, arc: d.dataset.arc === undefined ? 1 : +d.dataset.arc };
    });
  }
  function pose(s, at) {
    var r = s.el.getBoundingClientRect(), x = r.left + r.width / 2 - W / 2, y = H / 2 - r.top - r.height / 2, c;
    /* at: الوضع كما سيكون عند الوصول إلى المحطة أو مغادرتها */
    if (s.first && at !== undefined) y -= Math.max(0, scrollY - s.L); else if (at !== undefined && !(s.pin && scrollY >= s.a && scrollY <= s.b)) y += (s.pin ? (scrollY < s.a ? s.a : s.b) : at) - scrollY;
    if (s.k === 'window') { c = r.width / 2 * 1.02; var z = c * D / (.45 * D + WZ * c), f = D / (D - WZ * z); return { x: x / f, y: y / f - (WY - CY) * z, s: z, rot: 0, pitch: 0, yaw: 0 }; }
    c = Math.min(r.height * s.size / TALL, r.width * s.size / 2.7); return { x: x, y: y, s: c, rot: s.rot, pitch: s.pitch, yaw: s.yaw };
  }
  var P = null, T = 0, last = 0, sy = scrollY, vel = 0, pull = 0, ready = 0, dpr = Math.min(devicePixelRatio || 1, 1.75), slow = 0, fast = 0, lastX = 0, lastY = 0, night = 0;
  gl.setPixelRatio(dpr);
  function target(y) {
    var i = 0; while (i < stops.length - 1 && y > stops[i].b) { if (y < stops[i + 1].a) break; i++; }
    var A = stops[i], B = stops[i + 1], p = pose(A); p.fly = 0; p.i = i; p.t = 0; if (!B || y <= A.b) return p;
    var t = clamp((y - A.b) / (B.a - A.b)), q = pose(B, B.a), p = pose(A, A.b), up = i ? 0 : 1, u = up ? clamp((t - .4) / .6) : t, e = u * u * (3 - 2 * u), bow = Math.sin(Math.PI * u), es = A.k === 'window' ? 1 - Math.pow(1 - t, 2.4) : e, dx = q.x - p.x, dir = Math.abs(dx) > 20 ? Math.sign(dx) : 1;
    var o = { x: mix(p.x, q.x, e) - dir * bow * W * .05 * A.arc + B.side * bow * W * (W < 860 ? 2.1 : 1), y: mix(p.y, q.y, e) + bow * H * .04 * A.arc + up * H * .2 * io(.03, .32, t) * (1 - e), s: Math.exp(mix(Math.log(p.s), Math.log(q.s), es)), rot: mix(p.rot, q.rot, e) - dir * Math.min(1.05, Math.abs(dx) / W * 2.6 + .12) * Math.pow(bow, .8) * A.arc, pitch: mix(p.pitch, q.pitch, e), yaw: mix(p.yaw, q.yaw, e) + (A.arc ? 6.2832 * e * dir : 0), fly: up ? Math.max(bow, io(.02, .1, t) * (1 - e)) : bow, i: i, t: t };
    return o;
  }
  function frame(now) {
    if (!still) requestAnimationFrame(frame);
    if (document.hidden) return;
    var dt = Math.min(.12, (now - last) / 1000 || .016), raw = now - last; last = now; T += dt; fu.t.value = T;
    /* الدقة تنخفض إن تباطأ الجهاز */
    if (ready > 20 && !still) { raw > 24 ? slow++ : fast++; if (slow + fast > 50) { if (slow > 26 && dpr > .75) { dpr = Math.max(.75, dpr * .8); gl.setPixelRatio(dpr); gl.setSize(W, H, false); } slow = fast = 0; } }
    var y = scrollY, dy = y - sy; sy = y; vel += (dy - vel) * .15;
    var g = target(y), S = F.stage, k = still || !P ? 1 : 1 - Math.pow(.0008, dt); if (g.fly < .02 && Math.abs(dy) < .5) k = Math.max(k, .12);
    if (!P) P = g; else ['x', 'y', 's', 'rot', 'pitch', 'yaw'].forEach(function (n) { var d = g[n] - P[n]; if (n === 'yaw' && Math.abs(d) > 4) P.yaw += Math.sign(d) * 6.28318 * Math.round(Math.abs(d) / 6.28318); P[n] += (g[n] - P[n]) * k; });
    night += ((F.night ? 1 : 0) - night) * (still ? 1 : Math.min(1, dt * 4)); rim.intensity = night * 3.2; key.intensity = mix(2.1, 1.7, night); scene.environmentIntensity = mix(1.05, .72, night);
    var stop = stops[g.i], atPad = g.i === 0 ? 1 - g.t : 0, end = stops.length - 1, land = window.NOLAND ? 0 : g.i === end ? 1 : g.i === end - 1 ? io(.82, 1, g.t) : 0, win = (stop.k === 'window' ? 1 - io(0, .25, g.t) : 0) + (stops[g.i + 1] && stops[g.i + 1].k === 'window' ? io(.75, 1, g.t) : 0);
    var calm = Math.max(win, land, g.i === 0 && g.t === 0 ? 1 : 0), wob = (1 - calm) * 1;
    /* الإقلاع */
    var lift = F.stage >= 3 && F.stage < 4 ? Math.sin(io(3, 3.95, F.stage) * Math.PI) : 0, shake = lift + (atPad ? io(0, .1, g.t) * (1 - io(.2, .5, g.t)) : 0);
    ship.visible = !window.NOSHIP; ship.position.set(P.x + Math.sin(T * 1.1) * wob * 5 + (Math.random() - .5) * shake * 4, P.y + Math.sin(T * 1.7) * wob * 7 + lift * H * .05, 0);
    ship.scale.setScalar(P.s); body.position.y = -CY; body.rotation.y = window.YAW !== undefined ? window.YAW : P.yaw + Math.sin(T * .7) * .22 * wob + (S >= -.2 && S < 6 ? S * 1.05 : 0) * (stop.k === 'build' ? 1 - (g.t || 0) : 0); ship.rotation.set(P.pitch, 0, P.rot + Math.sin(T * 1.3) * .03 * wob);
    /* مراحل البناء */
    var solid = S <= -.35 ? 1 : 1 - io(-.35, 0, S), building = S >= 1.8;
    parts.forEach(function (p, j) { var q = building ? clamp((S - 1.98 - j * .055) / .42) : solid, e = building ? 1 - Math.pow(1 - q, 4) : q; p.visible = q > .001; p.position.copy(p.off).multiplyScalar(building ? 1 - e : 0); p.rotation.y = building ? p.spin * (1 - e) : 0; p.scale.setScalar(building ? Math.min(1, .25 + e * .75) : Math.max(.001, q)); if (!building && q < 1) p.position.set(0, CY * (1 - q), 0); });
    var wo = S < 0 ? 0 : io(.85, 1.1, S) * (1 - io(2.55, 2.85, S)); wire.visible = wo > .01; wm.opacity = wo; wire.floor.material.opacity = wo * .25; wire.children[0].geometry.setDrawRange(0, Math.floor(wire.n / 2 * io(.9, 1.7, S)) * 2); wire.children.forEach(function (c, i) { if (i && c !== wire.floor) c.visible = S > 1.35; });
    var de = S < -.15 ? 0 : back((S + .15) / .3) * (1 - io(.9, 1.15, S)); dot.visible = de > .01; dot.scale.setScalar(Math.max(.001, de * (1 + .08 * Math.sin(T * 3)))); halo.forEach(function (h, i) { var q = (T * .45 + i * .5) % 1; h.visible = de > .1; h.scale.setScalar(.35 + q * 2.1); h.material.opacity = (1 - q) * de; });
    var oo = io(3.9, 4.2, S) * (S > 6.5 ? 0 : 1) * (1 - io(5.1, 5.4, S)); orbit.visible = oo > .01; om.opacity = oo; orbit.children[0].scale.setScalar(.6 + .4 * oo); sats.forEach(function (s, i) { var a = T * .8 + i * 2.094; s.position.set(Math.cos(a) * 2.05, 0, Math.sin(a) * 2.05); s.rotation.set(.3, -a, .2); s.scale.setScalar(Math.max(.001, back(clamp(oo * 1.6 - i * .2)))); });
    var sy2 = (Math.sin(T * 1.6) * .5 + .5) * 4.2 - 1.6; scan.visible = oo > .3; scan.position.y = sy2; scan.scale.setScalar(R(sy2) + .06); scan.material.opacity = oo;
    var be = Math.max(back((S - 5.05) / .4), 0) * (S > 5.05 ? 1 : 0); boost.forEach(function (b) { b.visible = be > .001; b.position.set(b.s * mix(3.4, 1.27, be), -.45, 0); b.fl.scale.setScalar(Math.max(.001, io(5.4, 5.6, S))); });
    /* اللهب بحسب السرعة */
    var ign = g.i === 0 && !window.NOLAND ? io(0, .06, g.t) : 1, fly = g.i === 0 && g.t < .25 ? 1 : g.fly, thr = ign * (1 - io(.55, 1, land)) * (1 - win) * (S > -.3 && S < 2.95 && stop.k === 'build' && g.t === 0 ? 0 : 1); pull += ((.42 + fly * .75 + Math.min(.5, Math.abs(vel) / 60) + lift * .8) * thr - pull) * (still ? 1 : .16);
    flames.visible = pull > .03 && !still; flames.scale.set(.75 + pull * .3, 1, .75 + pull * .3); fu.k.value = Math.max(.01, pull);
    /* المنصة */
    var s0 = pose(stops[0], 0), sink = g.i ? 1 : g.t; s0.y -= H * 1.5 * io(.07, .62, sink); pad.visible = !window.NOPAD && !(stops.length === 1 && stops[0].k === 'x') && s0.y < H * 1.6 && s0.y > -H * 1.3; if (pad.visible) {
      pad.position.set(s0.x, s0.y - (CY + 2.32) * s0.s, 0); pad.scale.setScalar(s0.s); pad.rotation.x = .13; arm.rotation.y = -io(0, .12, g.i ? 1 : g.t) * .9;
      var bl = g.i ? 1 : g.t; smoke.visible = bl > .005; if (smoke.visible) { sm.opacity = .96 * (1 - io(.6, .9, bl)); seeds.forEach(function (q, i) { var u = clamp(bl * 5 - q[3] * .7), r = .7 + u * q[1] * 1.7, z = Math.max(.0001, q[2] * Math.pow(u, .6) * 1.7); M.makeScale(z, z, z); M.setPosition(Math.cos(q[0]) * r, .1 + z * .5 + Math.sin(T * 1.4 + i) * .03 + u * q[3] * .7, Math.sin(q[0]) * r * .6); smoke.setMatrixAt(i, M); }); smoke.instanceMatrix.needsUpdate = true; }
    }
    /* الأثر */
    var mv = Math.hypot(P.x - lastX, P.y - lastY); lastX = P.x; lastY = P.y; if (!still && g.fly > .08 && thr > .5 && mv > 1.2) { var a = ship.rotation.z, t2 = -2.9 * P.s * Math.cos(P.pitch), pf = puffs[pi = (pi + 1) % 44]; pf.x = P.x - Math.sin(a) * t2; pf.y = P.y + Math.cos(a) * t2; pf.z = -P.s; pf.r = P.s * (.16 + Math.random() * .2); pf.l = 0; }
    puffs.forEach(function (p, i) { p.l = Math.min(1, p.l + dt * .75); p.y += dy; var z = Math.max(.0001, p.r * (1 + p.l * 1.2) * (1 - p.l * p.l)); M.makeScale(z, z, z); M.setPosition(p.x, p.y, p.z); trail.setMatrixAt(i, M); }); trail.instanceMatrix.needsUpdate = true;
    /* القمر */
    var L = stops[end], lr = L.el.getBoundingClientRect(); moon.visible = L.k === 'moon' && lr.top < H * 1.3; if (moon.visible) { var lp = pose(L), rr = Math.max(lr.width * .5, H * .62); moon.scale.setScalar(rr); moon.position.set(lp.x, lp.y - (CY + 2.2) * lp.s - rr * .985, 0); moon.rotation.x = -1; moon.rotation.y = (1 - land) * .5; }
    /* الفضاء */
    stm.opacity = night; stars.visible = night > .01; if (stars.visible) { var pa = sg.attributes.position; for (var i = 0; i < N; i++) { var q = sd[i], v = ((q[1] * 1.2 + y * .00028 * q[2] + T * .004 * q[2]) % 1.2) - .1; pa.setXYZ(i, (q[0] - .5) * W * 1.1, (v - .5) * H, -D * .3); } pa.needsUpdate = true; }
    planets.forEach(function (p) { var a = p.a, v = (a[1] - .5) + ((y - (F.nightAt || 0)) * .00016 * a[4]); p.visible = night > .02 && Math.abs(v) < .8; var s = a[2] * Math.min(1.5, W / 1000 + .3) * night * (W < 860 ? io(.02, .14, v) : 1); p.scale.setScalar(Math.max(.001, s)); p.position.set((a[0] - .5) * W, v * H, -D * .2); p.rotation.y = T * .1; p.rotation.z = .3; });
    gl.render(scene, cam); if (++ready === 2) { root.classList.add('gl'); cv.classList.add('on'); window.rocketReady = 1; }
  }
  cv.addEventListener('webglcontextlost', function () { root.classList.remove('gl'); cv.remove(); });
  measure(); addEventListener('resize', measure); addEventListener('load', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);
  if (still) { window.rocketShot = function (stage, n) { F.stage = stage; F.night = n || 0; night = n || 0; P = null; pull = window.NOLAND ? 1 : 0; T = 1.3; ready = 5; frame(1000); frame(1016); }; } else requestAnimationFrame(frame);
})();
