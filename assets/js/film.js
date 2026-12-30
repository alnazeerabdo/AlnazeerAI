/* المشهد الواحد: صور حقيقية تتحرك فيها الكاميرا بالعمق، وتعبر من شاشة أو صفحة إلى المشهد التالي مع التمرير */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var BASE = '/images/film/';
  /* p: زوايا البوابة على الصورة (يسار أعلى، يمين أعلى، يمين أسفل، يسار أسفل). f: مركز الإطار. m: تصغير على الجوال. dx: إزاحة نحو اليسار لتفسح للنص. l: ضوء يرتعش (س، ص، نصف القطر، القوة) */
  var SCENES = {
    room: { p: [.376, .399, .517, .392, .527, .568, .3845, .588], f: [.5, .34], fm: .455, l: [.57, .4, .3, .1] },
    idea: { p: [.107, .575, .585, .56, .575, .8, .085, .85], soft: 1, f: [.5, .55], fm: .38, l: [.36, .5, .6, .06] },
    plan: { p: [.2203, .4217, .443, .2238, .5547, .3467, .3336, .534], f: [.5, .42], fm: .4, l: [.4, .4, .6, .06] },
    build: { p: [.146, .121, .773, .259, .792, .63, .146, .603], f: [.5, .42], fm: .5, l: [.857, .45, .3, .3], tw: .25 },
    scale: { p: [.155, .19, .375, .2, .375, .6, .155, .61], soft: 1, f: [.5, .5], fm: .3 },
    city: { p: [.33, .36, .5, .36, .5, .5, .33, .5], soft: 1, f: [.5, .5], fm: .5, tw: .9 },
    watch: { p: [.258, .269, .74, .269, .742, .726, .25, .72], f: [.5, .5], fm: .5, m: .82, dx: .15 },
    dawn: { p: [.15, .314, .889, .314, .884, .664, .148, .661], f: [.5, .48], fm: .5, dx: .12 },
    mudif: { p: [.322, .143, .843, .138, .829, .668, .302, .62], f: [.42, .5], fm: .57, m: .8, dx: .14 },
    deals: { p: [.205, .21, .925, .153, .885, 1.07, .132, .888], f: [.5, .5], fm: .5, m: .62, dx: .16 },
    sijil: { p: [.191, .077, .793, .077, .788, .634, .198, .637], f: [.5, .3], fm: .5, m: .68, dx: .19 }
  };
  /* نفس الحاسوب بشاشات مشاريع مختلفة */
  ['agent', 'adyar', 'asasmakeen', 'rulva', 'shurfat', 'spectrababy'].forEach(function (k) { SCENES[k] = SCENES.sijil; });
  SCENES.agent = Object.assign({}, SCENES.sijil, { dx: .3 });

  var VS = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = '#version 300 es\nprecision highp float;out vec4 o;' +
    'uniform vec2 res;uniform float T,mixB,feather,white,black,port;uniform mat3 iA,iB,iQ;uniform sampler2D A,Ad,B,Bd,N;' +
    'uniform vec4 pA,pB;uniform vec2 sA,sB;uniform vec4 lA,lB;uniform float gA,gB,tA,tB,nG;uniform vec4 nR;' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float tk(vec2 i){float r=h(i);return sin(T*(1.+r*4.)+r*40.);}' +
    'vec2 pr(mat3 m,vec2 s){vec3 v=m*vec3(s,1.);return v.xy/v.z;}' +
    /* نبحث عن نقطة الصورة التي تظهر هنا بعد أن يقترب القريب أسرع من البعيد */
    'vec2 par(sampler2D D,vec2 u,vec4 p,float g,vec2 s){vec2 q=u;for(int i=0;i<6;i++){float d=textureLod(D,q,0.).r-p.z;vec2 n=p.xy+(u-p.xy)/(1.+g*d)-s*d;q=mix(q,n,.7);}return q;}' +
    'vec3 shot(sampler2D I,vec2 q,vec4 l,float tw,float asp){vec3 c=texture(I,q).rgb;' +
    'float fl=.6*sin(T*2.3)+.5*sin(T*5.1+1.7)+.4*sin(T*11.3+.4);vec2 e=(q-l.xy)*vec2(asp,1.);c*=1.+l.w*fl*exp(-dot(e,e)/(l.z*l.z));' +
    'if(tw>0.){vec2 k=q*vec2(asp,1.)*90.,i=floor(k),f=k-i;f=f*f*(3.-2.*f);float b=smoothstep(.5,.95,max(c.r,c.g));c*=1.+tw*b*.6*mix(mix(tk(i),tk(i+vec2(1,0)),f.x),mix(tk(i+vec2(0,1)),tk(i+1.),f.x),f.y);}' +
    'vec2 w=smoothstep(vec2(-.0),vec2(.0001),q)*smoothstep(vec2(1.),vec2(.9999),q);' +
    'float f=mix(1.,smoothstep(1.,.74,q.y)*smoothstep(-.02,.16,q.y),port);c*=f*mix(1.,w.x*w.y,port);return c;}' +
    'void main(){vec2 s=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec2 qa=par(Ad,pr(iA,s),pA,gA,sA);vec3 c=shot(A,qa,lA,tA,pA.w);' +
    'if(nG>0.){vec2 n=(qa-nR.xy)/(nR.zw-nR.xy);if(n.x>0.&&n.x<1.&&n.y>0.&&n.y<1.){float d=texture(Ad,qa).r;float wall=.62-.47*qa.x;float vis=smoothstep(.05,-.01,d-wall);' +
    'vec4 t=texture(N,n);float lum=dot(c,vec3(.3,.6,.1));c+=vec3(1.,.72,.33)*(t.r*(.42+lum*1.15)+t.g*(.05+lum*.55))*vis*nG;}}' +
    'if(mixB>0.){vec2 q=pr(iQ,s);vec2 e=min(q,1.-q);float ed=min(e.x,e.y);float k=feather>.01?smoothstep(0.,feather,ed):smoothstep(-.0015,.0015,ed);if(k>0.){vec2 qb=par(Bd,pr(iB,s),pB,gB,sB);c=mix(c,shot(B,qb,lB,tB,pB.w),k*mixB);}}' +
    'vec2 v=s/res-.5;c*=1.-dot(v,v)*.55*(1.-white);c+=(h(s+fract(T)*91.)-.5)*.035*(1.-white);c*=black;c=mix(c,vec3(.969,.976,.988),white);o=vec4(c,1.);}';

  function pull(im, file) { im.src = BASE + file; }
  function mul(a, b) { var r = [], i, j; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; }
  function inv(m) {
    var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8], A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C;
    return [A / D, (c * h - b * i) / D, (b * f - c * e) / D, B / D, (a * i - c * g) / D, (c * d - a * f) / D, C / D, (b * g - a * h) / D, (a * e - b * d) / D];
  }
  /* تحويل المربع الواحد إلى شكل رباعي */
  function quad(p) {
    var x0 = p[0], y0 = p[1], x1 = p[2], y1 = p[3], x2 = p[4], y2 = p[5], x3 = p[6], y3 = p[7];
    var dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1;
    var g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
  }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function sm(a, b, x) { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  function Film(sec) {
    var cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;
    var names = sec.dataset.film.split(','), n = names.length, single = n === 1, stage = sec.querySelector('[data-stage]') || sec, items = [].slice.call(sec.querySelectorAll('[data-from]'));
    var bars = [].slice.call(sec.querySelectorAll('[data-go]')), W, H, dpr, port, U = {}, tex = [], shown = 0, on = false, cur = -1, born = 0, mx = 0, my = 0, sx = 0, sy = 0, nameTex, last = 0, slow = 0, q = 1, shade = 0, dead = false;
    var small = Math.min(innerWidth, innerHeight) < 700 || (navigator.connection && navigator.connection.saveData);
    cv.setAttribute('aria-hidden', 'true'); stage.insertBefore(cv, stage.firstChild);

    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
    function setup() {
      var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (var i = 0, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < c; i++) { var nm = gl.getActiveUniform(p, i).name; U[nm] = gl.getUniformLocation(p, nm); }
      ['A', 'Ad', 'B', 'Bd', 'N'].forEach(function (k, i) { gl.uniform1i(U[k], i); });
      tex = []; nameTex = null; need(0); if (sec.dataset.name) (document.fonts ? document.fonts.load('700 100px "IBM Plex Sans Arabic"', sec.dataset.name) : Promise.resolve()).then(drawName, drawName);
    }
    function up(img, mip) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
    }
    function need(i) {
      if (i >= n || tex[i]) return; var s = tex[i] = { ok: false }, got = 0;
      ['', '-d'].forEach(function (x) {
        var im = new Image(); im.decoding = 'async';
        im.onload = function () { s[x ? 'd' : 'i'] = im; if (++got < 2 || gl.isContextLost()) return; try { take(); } catch (e) { fail(); } }; function take() { s.asp = s.i.width / s.i.height; s.c = up(s.i, 1); s.z = up(s.d, 0); var v = document.createElement('canvas'); v.width = v.height = 1; var g = v.getContext('2d'), P = SCENES[names[i]].p; g.drawImage(s.d, (P[0] + P[2] + P[4] + P[6]) / 4 * s.d.width, (P[1] + P[3] + P[5] + P[7]) / 4 * s.d.height, 1, 1, 0, 0, 1, 1); s.dp = g.getImageData(0, 0, 1, 1).data[0] / 255; s.i = s.d = null; s.ok = true; need(i + 1); }
        im.onerror = function () { if (!i) fail(); }; pull(im, names[i] + (x || (small ? '-s' : '')) + '.webp');
      });
    }
    /* إن تعذّر الرسم تبقى الصفحة صوراً ونصوصاً عادية */
    function fail() { on = false; dead = true; cv.remove(); sec.classList.remove('film-on', 'ready'); items.forEach(function (el) { el.removeAttribute('style'); [].forEach.call(el.children, function (c) { c.style.transform = ''; }); }); }
    /* الاسم ضوء يسقط على جدار الطوب */
    function drawName() {
      var c = document.createElement('canvas'); c.width = 1600; c.height = 620; var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1600, 620); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      var fs = 460; g.font = '700 ' + fs + 'px "IBM Plex Sans Arabic"'; fs = Math.min(fs, fs * 1360 / g.measureText(sec.dataset.name).width); g.font = '700 ' + fs + 'px "IBM Plex Sans Arabic"';
      g.globalCompositeOperation = 'lighter'; g.shadowColor = '#0f0'; g.shadowBlur = 90; g.fillStyle = '#0f0'; g.fillText(sec.dataset.name, 800, 420); g.shadowBlur = 2; g.shadowColor = '#f00'; g.fillStyle = '#f00'; g.fillText(sec.dataset.name, 800, 420);
      nameTex = up(c, 1);
    }
    function size() {
      dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6) * q; W = stage.clientWidth; H = stage.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); port = W / H < .8; gl.viewport(0, 0, cv.width, cv.height);
    }
    /* وضع الصورة عند السكون: تغطي الشاشة، وعلى الجوال تأخذ أعلاها وتترك أسفلها للنص */
    function rest(i) {
      var S = SCENES[names[i]], a = tex[i].asp, w, h, x, y;
      if (port) { h = H * .72 * (S.m || 1); w = h * a; if (w < W * 1.04) { w = W * 1.04; h = w / a; } x = W / 2 - S.fm * w; x = Math.min(-W * .01, Math.max(W * 1.01 - w, x)); y = S.m ? H * .09 : 0; }
      else { w = Math.max(W, H * a) * 1.05; h = w / a; x = Math.min(0, Math.max(W - w, W / 2 - S.f[0] * w)) - W * (S.dx || 0); y = Math.min(0, Math.max(H - h, H / 2 - S.f[1] * h)); }
      return [w, 0, x, 0, h, y, 0, 0, 1];
    }
    function camera(i, t) {
      var S = SCENES[names[i]], R = rest(i), Q = quad(S.p), P0 = [], P = [], k, a = tex[i].asp, c0 = [0, 0];
      for (k = 0; k < 4; k++) { P0[2 * k] = R[0] * S.p[2 * k] + R[2]; P0[2 * k + 1] = R[4] * S.p[2 * k + 1] + R[5]; c0[0] += P0[2 * k] / 4; c0[1] += P0[2 * k + 1] / 4; }
      var L = function (a, b) { return Math.hypot(P0[2 * a] - P0[2 * b], P0[2 * a + 1] - P0[2 * b + 1]); }, pw = (L(0, 1) + L(3, 2)) / 2, ph = (L(0, 3) + L(1, 2)) / 2, ar = pw / ph;
      var h1 = Math.max(H, W / ar) * 1.002, w1 = h1 * ar, X = (W - w1) / 2, Y = (H - h1) / 2, P1 = [X, Y, X + w1, Y, X + w1, Y + h1, X, Y + h1];
      var s1 = h1, s0 = ph, s = s0 * Math.pow(s1 / s0, t), f = s1 === s0 ? t : (s - s0) / (s1 - s0), e = t * t * (3 - 2 * t), cx = c0[0] + (W / 2 - c0[0]) * f, cy = c0[1] + (H / 2 - c0[1]) * f;
      for (k = 0; k < 4; k++) { P[2 * k] = cx + s * ((P0[2 * k] - c0[0]) / s0 * (1 - e) + (P1[2 * k] - W / 2) / s1 * e); P[2 * k + 1] = cy + s * ((P0[2 * k + 1] - c0[1]) / s0 * (1 - e) + (P1[2 * k + 1] - H / 2) / s1 * e); }
      var iq = inv(quad(P));
      return { uv: mul(Q, iq), q: iq, M: mul(quad(P1), iq), pc: [(S.p[0] + S.p[2] + S.p[4] + S.p[6]) / 4, (S.p[1] + S.p[3] + S.p[5] + S.p[7]) / 4], z: s / s0 };
    }
    var D = function () { return [1 / dpr, 0, 0, 0, 1 / dpr, 0, 0, 0, 1]; };
    function m3(u, m) { gl.uniformMatrix3fv(u, true, m); }
    function bind(u, t) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }

    function draw(now) {
      if (!on || dead) return; requestAnimationFrame(draw);
      if (gl.isContextLost()) return;
      var r = sec.getBoundingClientRect(), run = single ? 0 : clamp(-r.top / (r.height - innerHeight)) * n * .99999, dt = Math.min(60, now - last); last = now;
      cur = cur < 0 ? run : cur + (run - cur) * (1 - Math.pow(.88, dt / 16.7)); if (Math.abs(run - cur) < .0004) cur = run;
      sx += (mx - sx) * .05; sy += (my - sy) * .05;
      paint(run);
      /* إن كان الجهاز بطيئاً نخفّض الدقة بدل أن تتقطع الحركة */
      if (dt > 30 && dt < 60) slow++; else if (slow > 0) slow -= .5; if (slow > 40 && q > .5) { q *= .75; slow = 0; size(); }
      var i = Math.min(n - 1, Math.floor(cur)), u = cur - i; need(i + 1); need(i + 2);
      var a = tex[i]; if (!a || !a.ok) return;
      if (!born) { born = now; sec.classList.add('ready'); }
      var t = single ? .08 * clamp(-r.top / r.height) * 4 + .015 : .05 * u + .95 * Math.pow(sm(.42, 1.0, u), 1.35), T = now / 1000, b = tex[i + 1], hasB = b && b.ok && t > .05, C = camera(i, t), S = SCENES[names[i]];
      if (single) hasB = false;
      var swx = sx * .05 + Math.sin(T * .42) * .012, swy = sy * .035 + Math.sin(T * .31 + 1) * .008;
      gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.T, T % 1000); gl.uniform1f(U.port, port ? 1 : 0);
      m3(U.iA, mul(C.uv, D())); m3(U.iQ, mul(C.q, D())); gl.uniform4f(U.pA, C.pc[0], C.pc[1], a.dp, a.asp); gl.uniform1f(U.gA, Math.min(1.5, Math.log(C.z) * .8));
      gl.uniform2f(U.sA, swx / Math.sqrt(C.z), swy / Math.sqrt(C.z)); gl.uniform4fv(U.lA, S.l || [0, 0, 1, 0]); gl.uniform1f(U.tA, (S.tw || 0) * (1 - sm(.02, .3, Math.log(C.z)))); bind(0, a.c); bind(1, a.z);
      if (hasB) {
        var E = SCENES[names[i + 1]], R0 = camera(i + 1, 0);
        m3(U.iB, mul(mul(inv(rest(i + 1)), C.M), D())); gl.uniform4f(U.pB, R0.pc[0], R0.pc[1], b.dp, b.asp); gl.uniform1f(U.gB, 0); gl.uniform2f(U.sB, swx, swy); gl.uniform4fv(U.lB, E.l || [0, 0, 1, 0]); gl.uniform1f(U.tB, E.tw || 0); bind(2, b.c); bind(3, b.z);
      }
      gl.uniform1f(U.mixB, hasB ? sm(.06, .5, t) : 0); gl.uniform1f(U.feather, S.soft ? .5 * (1 - sm(.35, .97, t)) + .0101 * (t < .97 ? 1 : 0) : 0);
      var wh = !single && i === n - 1 ? sm(.35, .96, t) : 0; gl.uniform1f(U.white, wh); if (wh !== shade) { shade = wh; stage.style.setProperty('--shade', (1 - wh).toFixed(3)); } gl.uniform1f(U.black, sec.dataset.name || single ? sm(0, 900, now - born) : 1);
      var g = i === 0 && nameTex ? sm(500, 1500, now - born) * (1 - .22 * (Math.sin(T * 31) > .4 ? 1 : 0) * (1 - sm(900, 2100, now - born))) : 0;
      gl.uniform1f(U.nG, g); if (g) { bind(4, nameTex); var nw = port ? .41 : .64, nh = nw * a.asp * 620 / 1600, nx = port ? .455 : .47, ny = port ? .235 : .235; gl.uniform4f(U.nR, nx - nw / 2, ny - nh / 2, nx + nw / 2, ny + nh / 2); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function paint(run) {
      items.forEach(function (el) {
        var f = +el.dataset.from, to = +el.dataset.to, a = f ? sm(f - .1, f + .14, cur) : 1, b = sm(to - .52, to - .3, cur), v = a > 0 && b < 1;
        el.style.visibility = v ? 'visible' : 'hidden'; if (!v) return; el.style.opacity = (a * (1 - b)).toFixed(3);
        [].forEach.call(el.children, function (c, k) { c.style.transform = 'translate3d(0,' + ((1 - a) * (46 + k * 34) - b * (50 + k * 16)).toFixed(1) + 'px,0)'; });
      });
      bars.forEach(function (x, k) { var f = +x.dataset.go, nx = bars[k + 1] ? +bars[k + 1].dataset.go : n; x.style.setProperty('--f', clamp((cur - f + .1) / (nx - f)).toFixed(3)); x.classList.toggle('now', cur >= f - .1 && cur < nx - .1); });
    }
    bars.forEach(function (x) { x.addEventListener('click', function (e) { e.preventDefault(); var y = sec.offsetTop + (+x.dataset.go + .12) / n * (sec.offsetHeight - innerHeight); if (window.lenis) window.lenis.scrollTo(y, { duration: 2.4 }); else scrollTo({ top: y, behavior: 'smooth' }); }); });

    try { setup(); } catch (e) { cv.remove(); if (window.console) console.warn(e); return; }
    if (!single) sec.style.setProperty('--n', n);
    sec.classList.add('film-on'); size();
    addEventListener('resize', size);
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    cv.addEventListener('webglcontextrestored', function () { setup(); size(); });
    new IntersectionObserver(function (es) { var v = es[es.length - 1].isIntersecting; if (dead) return; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(draw); } on = v; }, { rootMargin: '10%' }).observe(sec);
  }
  [].forEach.call(document.querySelectorAll('[data-film]'), function (s) { Film(s); });
})();
