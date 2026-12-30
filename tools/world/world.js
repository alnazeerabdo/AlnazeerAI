/* المدينة: مشهد واحد حي تطير فيه الكاميرا مع التمرير.
   كل قسم في الصفحة يحمل data-scene، وكل مشهد هنا لقطة (كاميرا + سماء + حالة المدينة)،
   والتمرير ينتقل بين اللقطات. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, InstancedMesh, InstancedBufferAttribute, BoxGeometry, PlaneGeometry, SphereGeometry,
  ShaderMaterial, Mesh, Points, BufferGeometry, BufferAttribute, LineSegments, Vector3, Color, Matrix4, AdditiveBlending, BackSide,
  DoubleSide, CanvasTexture, Texture, SRGBColorSpace, LinearFilter, LinearMipmapLinearFilter, Group, Sprite, SpriteMaterial, NoToneMapping, LinearSRGBColorSpace, ColorManagement
} from 'three';

ColorManagement.enabled = false;

/* ---------- اللقطات ----------
   cam/at: موضع الكاميرا وهدفها. top/hor: ألوان السماء. fg: لون النص (1 فاتح، 0 داكن).
   build: نصف قطر ما بُني. plan: خطوط المخطط. pulse: موجة المراقبة. fault: أبراج فيها خلل. grow: نمو. lit: نوافذ مضاءة. link: خيوط الضوء. */
const S = {
  hero:     { cam: [0, 7, 44],    at: [0, 9, 0],    top: '#0c1236', hor: '#e2745c', fg: 1, sun: .1, build: 26, plan: 0,  pulse: 0, fault: 0, grow: .25, lit: 1,   link: 0,  orb: [0, 15.5, 0, 1.5] },
  tale:     { cam: [-14, 13, 30], at: [0, 7, 0],    top: '#1b2158', hor: '#d9637a', fg: 1, sun: .25, build: 18, plan: 0,  pulse: 0, fault: 0, grow: 0,  lit: .9,  link: 0,  orb: [0, 13, 0, 1.3] },
  idea:     { cam: [0, 3.2, 12],  at: [0, 3.4, 0],  top: '#1a2160', hor: '#8a4f9e', fg: 1, sun: .2, build: 0,  plan: 0,  pulse: 0, fault: 0, grow: 0,  lit: .4,  link: 0,  orb: [0, 3.4, 0, 1.1] },
  plan:     { cam: [6, 25, 16],   at: [0, 0, 0],    top: '#0a2a8c', hor: '#1d4fd0', fg: 1, sun: .3, build: 0,  plan: 1,  pulse: 0, fault: 0, grow: 0,  lit: 0,   link: 0,  orb: [0, 2.2, 0, .7] },
  build:    { cam: [19, 11, 19],  at: [0, 3, 0],    top: '#4fa3ea', hor: '#ffe2c7', fg: 0, sun: 1,  build: 11, plan: .4, pulse: 0, fault: 0, grow: 0,  lit: 0,   link: 0,  orb: [0, 11, 0, .8] },
  scale:    { cam: [34, 27, 34],  at: [0, 0, 0],    top: '#2f8ae6', hor: '#d8eeff', fg: 0, sun: 1,  build: 44, plan: 0,  pulse: 0, fault: 0, grow: .1, lit: 0,   link: 0,  orb: [0, 14, 0, 1] },
  monitor:  { cam: [-21, 15, 25], at: [0, 2, 0],    top: '#170f45', hor: '#8e2f6a', fg: 1, sun: .12, build: 44, plan: 0,  pulse: 1, fault: 1, grow: .1, lit: 1,   link: 0,  orb: [0, 14, 0, 1] },
  improve:  { cam: [-28, 8, 20],  at: [0, 8, 0],    top: '#3f8df0', hor: '#ffdcae', fg: 0, sun: 1, build: 44, plan: 0,  pulse: .3, fault: 0, grow: 1,  lit: 0, link: 0, orb: [0, 21, 0, 1.4] },
  roles:    { cam: [-8, 23, 31],  at: [0, 8, 0],    top: '#060a2c', hor: '#3c55c4', fg: 1, sun: .08, build: 44, plan: 0,  pulse: 0, fault: 0, grow: .6, lit: 1.25,   link: .35, orb: [0, 17, 0, 1.6] },
  software: { cam: [2, 3.4, 27],  at: [2, 5.4, 0],  top: '#071530', hor: '#1f6f86', fg: 1, sun: .1, build: 44, plan: 0,  pulse: 0, fault: 0, grow: .8, lit: 1.15, link: 0, orb: [0, 19, 0, 1.2] },
  ai:       { cam: [0, 17, 17],   at: [0, 13, 0],   top: '#0e0630', hor: '#5a2ea6', fg: 1, sun: .08, build: 44, plan: 0,  pulse: .4, fault: 0, grow: .5, lit: .8, link: 1,  orb: [0, 14, 0, 3] },
  work:     { cam: [0, 22, 56],   at: [0, 21, 0],   top: '#070a22', hor: '#2b2f74', fg: 1, sun: .08, build: 44, plan: 0,  pulse: 0, fault: 0, grow: .5, lit: 1,   link: 0,  orb: [0, 40, -10, 1.6] },
  case0:    { cam: [0, 22, 40],   at: [0, 21.6, 0], top: '#04201f', hor: '#137a66', fg: 1, sun: .08, build: 44, plan: 0,  pulse: 0, fault: 0, grow: .5, lit: 1,   link: 0,  orb: [0, 40, -10, 1.6] },
  case1:    { cam: [0, 22, 20],   at: [0, 21.6, -20], top: '#0a1748', hor: '#3a63d8', fg: 1, sun: .08, build: 44, plan: 0, pulse: 0, fault: 0, grow: .5, lit: 1,   link: 0,  orb: [0, 40, -10, 1.6] },
  case2:    { cam: [0, 22, 0],    at: [0, 21.6, -40], top: '#17301a', hor: '#6fa24a', fg: 1, sun: .08, build: 44, plan: 0, pulse: 0, fault: 0, grow: .5, lit: 1,   link: 0,  orb: [0, 40, -10, 1.6] },
  finale:   { cam: [0, 5, 33],    at: [0, 11, 0],   top: '#4a8df0', hor: '#ffc9a3', fg: 0, sun: .95, build: 44, plan: 0,  pulse: 0, fault: 0, grow: .7, lit: .1,  link: .3, orb: [0, 15, 0, 3.4] },
  /* صفحات داخلية */
  page:     { cam: [20, 12, 30],  at: [0, 7, 0],    top: '#0c1236', hor: '#c65f74', fg: 1, sun: .12, build: 44, plan: 0, pulse: .5, fault: 0, grow: .5, lit: 1,   link: 0,  orb: [0, 17, 0, 1.6] },
  about:    { cam: [-10, 8, 40],  at: [0, 9, 0],    top: '#0c1236', hor: '#e2745c', fg: 1, sun: .1, build: 44, plan: 0,  pulse: 0, fault: 0, grow: .4, lit: 1,   link: 0,  orb: [0, 17, 0, 1.5] },
  contact:  { cam: [0, 9, 24],    at: [0, 12, 0],   top: '#4a8df0', hor: '#ffc9a3', fg: 0, sun: .95, build: 44, plan: 0,  pulse: .4, fault: 0, grow: .6, lit: .1,  link: .4, orb: [0, 15, 0, 2.6] }
};
const NUM = ['spin', 'fg', 'sun', 'build', 'plan', 'pulse', 'fault', 'grow', 'lit', 'link'];
Object.entries(S).forEach(([n, s]) => { s.spin = /^(software|case|work)/.test(n) ? 0 : 1; s.top = new Color(s.top); s.hor = new Color(s.hor); s.cam = new Vector3(...s.cam); s.at = new Vector3(...s.at); });

const COMMON = `
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;

export function create(canvas, opts) {
  const small = innerWidth < 800;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NoToneMapping; renderer.outputColorSpace = LinearSRGBColorSpace;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.75 : 1.75);
  const scene = new Scene(), camera = new PerspectiveCamera(42, 1, .1, 400);
  const U = {
    t: { value: 0 }, top: { value: new Color() }, hor: { value: new Color() }, sun: { value: 0 }, build: { value: 0 }, plan: { value: 0 }, pulse: { value: 0 },
    fault: { value: 0 }, grow: { value: 0 }, lit: { value: 0 }, orb: { value: new Vector3() }, mouse: { value: new Vector3(0, -99, 0) }, vel: { value: 0 }
  };

  /* ---- السماء ---- */
  scene.add(new Mesh(new SphereGeometry(300, 32, 20), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: COMMON + `varying vec3 d;uniform vec3 top,hor;uniform float sun,t;
      void main(){float h=clamp(d.y*1.55+.04,0.,1.);vec3 c=mix(hor,top,pow(h,.62));
        vec2 q=vec2(atan(d.z,d.x)*2.5,d.y*9.);float cl=noise(q*1.4+vec2(t*.02,0.))*.6+noise(q*3.1+vec2(t*.035,3.))*.4;
        c=mix(c,mix(hor,vec3(1.),.35),smoothstep(.52,.95,cl)*(1.-h)*.38);
        vec2 g=d.xz/(abs(d.y)+.25)*46.;float s=step(.988,hash(floor(g)))*smoothstep(.42,.05,length(fract(g)-.5));
        c+=s*(1.-smoothstep(.1,.5,sun))*smoothstep(.12,.5,d.y)*(.5+.5*sin(t*2.+hash(floor(g))*40.));
        gl_FragColor=vec4(c,1.);}`
  })));

  /* ---- المدينة: آلاف المباني في رسمة واحدة ---- */
  const HALF = small ? 27 : 40, cells = [];
  for (let x = -HALF; x <= HALF; x++) for (let z = -HALF; z <= HALF; z++) {
    if (((x % 5) + 5) % 5 === 2 || ((z % 5) + 5) % 5 === 2) continue;
    if (Math.hypot(x, z) > HALF) continue;
    cells.push(x, z);
  }
  const box = new BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
  const count = cells.length / 2, city = new InstancedMesh(box, new ShaderMaterial({
    uniforms: U,
    vertexShader: COMMON + `
      attribute vec2 cell;uniform float t,build,grow;uniform vec3 mouse;
      varying vec3 wp,n,lp;varying float H,on;varying vec2 cv;
      void main(){
        cv=cell;float rnd=hash(cell+7.);float dist=length(cell);
        float dn=noise(cell*.16+3.),core=exp(-dist*dist/210.);
        H=.5+rnd*1.3+pow(dn,2.)*4.2+core*(1.2+pow(rnd,3.)*9.);
        H*=mix(1.,.55,step(dist,3.2));
        H*=1.+grow*(.12+hash(cell+31.)*.55);
        float g=clamp((build*1.25-dist)/7.-rnd*.55,0.,1.);
        on=1.-pow(1.-g,3.);on+=sin(on*3.14159)*.12;
        float sea=.16+.1*sin(dist*.75-t*1.6)+.07*sin(cell.x*.6+t);
        float m=exp(-pow(distance(cell,mouse.xz)/2.4,2.));
        float h=mix(max(sea,.05)+m*.9,H+m*.5,on);
        float w=mix(.9,.62+rnd*.3,on);
        vec3 p=position;float tier=step(.55,rnd)*step(.72,p.y);
        p.xz*=w;p.y*=h;
        wp=vec3(p.x+cell.x,p.y,p.z+cell.y);n=normal;lp=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: COMMON + `
      uniform vec3 top,hor,orb;uniform float t,sun,plan,pulse,fault,lit,build;
      varying vec3 wp,n,lp;varying float H,on;varying vec2 cv;
      void main(){
        vec2 ce=floor(cv+.5);float rnd=hash(ce+7.);vec3 V=normalize(cameraPosition-wp);float roof=step(.5,n.y),dist=length(ce);
        vec3 L=normalize(vec3(.65,.55,.42));
        vec3 base=mix(mix(top*.55,hor,.16),mix(vec3(.93,.95,.98),mix(vec3(1.,.93,.86),vec3(.8,.88,1.),rnd),.6)*1.06,sun);
        float dif=max(dot(n,L),0.);
        vec3 amb=mix(hor,top,.5+.5*n.y);
        vec3 c=base*(amb*.62+.12+dif*mix(hor*.7,vec3(1.,.95,.86),sun)*mix(.45,.72,sun));
        c*=mix(.45,1.,smoothstep(0.,2.6,wp.y));
        // زجاج يعكس السماء
        float fr=pow(1.-max(dot(V,n),0.),3.);c+=(1.-roof)*fr*mix(hor,top,.3)*.55;
        // نوافذ
        float side=abs(n.x)>.5?lp.z:lp.x;vec2 wv=vec2(side*5.,wp.y*3.2);vec2 id=floor(wv),f=fract(wv);
        float win=step(.2,f.x)*step(f.x,.8)*step(.24,f.y)*step(f.y,.76)*(1.-roof)*smoothstep(.35,.8,on);
        float r=hash(id+ce*3.7+floor(n.xz+.5)*11.),live=step(.46,r)*(.55+.45*step(.02,fract(r*71.+t*.03)));
        vec3 warm=mix(vec3(1.,.76,.42),vec3(.62,.86,1.),step(.86,r));
        float far=smoothstep(70.,20.,distance(cameraPosition,wp));
        c+=win*live*warm*lit*mix(.35,.95,far);
        c=mix(c,c*.72+top*.12,win*(1.-live*lit)*sun*.85);
        // ضوء النقطة على ما حولها
        vec3 O=orb-wp;float od=length(O);c+=vec3(1.,.72,.42)*max(dot(n,O/od),0.)*5./(5.+od*od*.35)*(1.-sun*.6);
        // المخطط: حدود كل قطعة
        vec2 e=abs(lp.xz);float edge=smoothstep(.44,.49,max(e.x,e.y))*roof+(1.-roof)*.35;
        float reach=smoothstep(0.,4.,plan*34.-dist);
        c=mix(c,vec3(.03,.13,.48)+edge*vec3(.55,.8,1.)+roof*step(.8,rnd)*vec3(.16,.34,.8)*(.6+.4*sin(t*2.+rnd*30.)),reach*clamp(plan*1.4,0.,1.)*(1.-on*.85));
        // خط البناء المضيء على قمة ما يرتفع الآن
        c+=vec3(1.,.62,.25)*smoothstep(.08,.0,abs(on-.55))*.0+vec3(1.,.66,.3)*roof*(1.-smoothstep(.0,.25,abs(on-.6)))*.9;
        // موجة المراقبة
        float ring=mod(t*9.,58.),b=dist-ring;float wave=smoothstep(1.6,0.,abs(b))+smoothstep(9.,0.,-b)*step(b,0.)*.28;
        c+=pulse*wave*vec3(.25,.95,1.)*.8;
        // الخلل: يحمرّ ثم يُصلَح
        float bad=step(.972,hash(ce+91.))*step(1.6,H)*step(dist,24.)*step(hash(ce+13.),fault*1.02)*step(.01,fault);
        c=mix(c,vec3(1.,.16,.16)*(.75+.35*sin(t*5.+rnd*9.)),bad*.88);
        float fog=1.-exp(-pow(distance(cameraPosition,wp)/62.,2.4));
        c=mix(c,mix(hor,top,.08),fog);
        gl_FragColor=vec4(c,1.);
      }`
  }), count);
  const cellAttr = new Float32Array(cells); box.setAttribute('cell', new InstancedBufferAttribute(cellAttr, 2));
  const I4 = new Matrix4(); for (let i = 0; i < count; i++) city.setMatrixAt(i, I4);
  city.frustumCulled = false; scene.add(city);

  /* ---- الأرض والشوارع وحركة السير ---- */
  const ground = new Mesh(new PlaneGeometry(420, 420), new ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
    fragmentShader: COMMON + `uniform vec3 top,hor,orb;uniform float t,sun,plan,lit,build,pulse;varying vec3 wp;
      float cars(float along,float across,float row){
        float dir=across>0.?1.:-1.;float lane=smoothstep(.1,.03,abs(abs(across)-.2));
        float sp=2.2+hash(vec2(row,dir))*2.4;float x=along*.22+t*sp*.22*dir+hash(vec2(row,dir+4.))*9.;
        float k=step(.45,hash(vec2(floor(x),row+dir)));return lane*k*smoothstep(.0,.05,fract(x))*smoothstep(.24,.06,fract(x));}
      void main(){vec2 p=wp.xz;float dist=length(p);
        vec3 c=mix(mix(top*.35,hor,.1),vec3(.74,.8,.87),sun);
        vec2 q=p-2.;vec2 r=floor((q+2.5)/5.),a=q-r*5.;
        float road=max(step(abs(a.x),.5),step(abs(a.y),.5));
        float alive=smoothstep(0.,6.,build*1.2-dist);
        vec3 w=mix(vec3(1.,.8,.5),vec3(1.,.28,.2),step(0.,a.x));vec3 w2=mix(vec3(1.,.8,.5),vec3(1.,.28,.2),step(0.,a.y));
        c=mix(c,c*.8,road);
        c+=(cars(p.y,a.x,r.x)*w*step(abs(a.x),.5)+cars(p.x,a.y,r.y+50.)*w2*step(abs(a.y),.5))*alive*mix(1.6,.55,sun);
        c+=road*alive*lit*vec3(.5,.28,.1)*.22;
        vec2 g=abs(fract(p)-.5);float line=smoothstep(.47,.5,max(g.x,g.y));
        float reach=smoothstep(0.,4.,plan*34.-dist);
        float flow=road*(step(.7,fract(p.x*.2-t*.5))*step(abs(a.y),.06)+step(.7,fract(p.y*.2+t*.5))*step(abs(a.x),.06));
        c=mix(c,vec3(.03,.12,.46)+line*.12+flow*vec3(.9,.95,1.),reach*clamp(plan*1.4,0.,1.)*(1.-alive*.8));
        vec3 O=orb-wp;float od=length(O);c+=vec3(1.,.72,.42)*(O.y/od)*4./(4.+od*od*.3)*(1.-sun*.6);
        float ring=mod(t*9.,58.);c+=pulse*smoothstep(1.4,0.,abs(dist-ring))*vec3(.25,.95,1.)*.5;
        float fog=1.-exp(-pow(distance(cameraPosition,wp)/62.,2.4));
        gl_FragColor=vec4(mix(c,mix(hor,top,.08),fog),1.);}`
  }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);

  /* ---- النقطة: مصدر الضوء ---- */
  const orb = new Mesh(new SphereGeometry(1, 64, 48), new ShaderMaterial({
    uniforms: U,
    vertexShader: COMMON + `uniform float t;varying vec3 n,v,p0;void main(){vec3 p=position;float d=noise(p.xy*2.2+t*.5)+noise(p.zx*2.6-t*.4);p*=1.+(d-1.)*.035;p0=p;vec4 m=modelMatrix*vec4(p,1.);n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}`,
    fragmentShader: COMMON + `uniform float t;varying vec3 n,v,p0;void main(){float f=max(dot(n,v),0.);float w=noise(p0.xy*3.+t*.6)*.5+noise(p0.yz*5.-t*.5)*.5;
      vec3 c=mix(vec3(1.,.5,.3),vec3(1.,.84,.55),smoothstep(.0,.8,f*.92+w*.2-.05));c=mix(c,vec3(1.,.97,.88),smoothstep(.55,1.15,f*.95+w*.22));gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(orb);
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  const g2 = gc.getContext('2d'), gr = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,200,130,.95)'); gr.addColorStop(.22, 'rgba(255,150,85,.42)'); gr.addColorStop(.55, 'rgba(255,110,80,.1)'); gr.addColorStop(1, 'rgba(255,90,80,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, 256, 256);
  const glow = new Sprite(new SpriteMaterial({ map: new CanvasTexture(gc), blending: AdditiveBlending, depthWrite: false, transparent: true })); scene.add(glow);

  /* ---- خيوط الضوء من النقطة إلى المباني، ونبضات تسير عليها ---- */
  const ARCS = small ? 46 : 90, SEG = 26, ap = [], aq = [], pq = [], pt = [];
  const ends = []; for (let i = 0; i < ARCS; i++) { const a = i * 2.399, r = 5 + Math.sqrt(i / ARCS) * 26; ends.push([Math.cos(a) * r, Math.sin(a) * r]); }
  ends.forEach((e, i) => {
    for (let s = 0; s < SEG; s++) for (const k of [s, s + 1]) { ap.push(e[0], 0, e[1]); aq.push(k / SEG, i / ARCS); }
    for (let k = 0; k < 3; k++) { pt.push(e[0], 0, e[1]); pq.push(k / 3 + i * .37, i / ARCS); }
  });
  const arcV = `attribute vec2 q;uniform vec3 orb;uniform float t,link;varying float k,al;
    vec3 arc(vec3 e,float s){vec3 b=vec3(e.x,2.4,e.z),m=mix(orb,b,.5)+vec3(0.,3.5+length(e.xz)*.13,0.);return mix(mix(orb,m,s),mix(m,b,s),s);}`;
  const arcU = Object.assign({ link: { value: 0 } }, U);
  const ag = new BufferGeometry(); ag.setAttribute('position', new BufferAttribute(new Float32Array(ap), 3)); ag.setAttribute('q', new BufferAttribute(new Float32Array(aq), 2));
  const lines = new LineSegments(ag, new ShaderMaterial({
    uniforms: arcU, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: arcV + 'void main(){k=q.x;al=smoothstep(0.,.15,link*1.4-q.y)*step(q.x,link*1.6);gl_Position=projectionMatrix*viewMatrix*vec4(arc(position,q.x),1.);}',
    fragmentShader: 'varying float k,al;void main(){gl_FragColor=vec4(mix(vec3(1.,.7,.45),vec3(.65,.5,1.),k)*al*.55,1.);}'
  }));
  const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(new Float32Array(pt), 3)); pg.setAttribute('q', new BufferAttribute(new Float32Array(pq), 2));
  const pulses = new Points(pg, new ShaderMaterial({
    uniforms: arcU, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: arcV + 'void main(){k=fract(q.x+t*.22);al=smoothstep(0.,.15,link*1.4-q.y)*step(.5,link);vec4 m=viewMatrix*vec4(arc(position,k),1.);gl_PointSize=min(170./-m.z,16.);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying float k,al;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.85,.6),vec3(.85,.75,1.),k)*smoothstep(.5,.05,d)*al,1.);}'
  }));
  lines.frustumCulled = pulses.frustumCulled = false; scene.add(lines, pulses);

  /* ---- غبار ضوئي ---- */
  const DN = small ? 260 : 600, dp = new Float32Array(DN * 3); for (let i = 0; i < DN; i++) { dp[i * 3] = (Math.random() - .5) * 80; dp[i * 3 + 1] = Math.random() * 38; dp[i * 3 + 2] = (Math.random() - .5) * 100; }
  const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(dp, 3));
  const dust = new Points(dg, new ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'uniform float t;varying float a;void main(){vec3 p=position;p.y=mod(p.y+t*.35,38.);p.x+=sin(t*.3+p.z)*.8;vec4 m=viewMatrix*vec4(p,1.);a=.35+.35*sin(t*1.3+p.x*4.);gl_PointSize=clamp(46./-m.z,1.,5.);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec3 hor;uniform float sun;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(hor,vec3(1.,.85,.65),.6)*smoothstep(.5,.1,d)*a*(1.-sun*.7),1.);}'
  }));
  dust.frustumCulled = false; scene.add(dust);

  /* ---- شاشات المشاريع: ألواح تنحني مع سرعة التمرير ---- */
  const screens = [], gallery = new Group(); scene.add(gallery);
  function screen(src, pos, w, rot) {
    const u = { map: { value: null }, a: { value: 0 }, vel: U.vel, asp: { value: 1.5 }, hor: U.hor };
    const m = new Mesh(new PlaneGeometry(1, 1, 40, 24), new ShaderMaterial({
      uniforms: u, side: DoubleSide, transparent: true,
      vertexShader: 'varying vec2 vu;uniform float vel;void main(){vu=uv;vec3 p=position;float c=p.x*p.x*4.;p.z+=(.05*c)-vel*(1.-c)*.16-vel*(.25-p.y*p.y)*.3;p.y+=sin(p.x*3.14159)*vel*.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec2 vu;uniform sampler2D map;uniform float a,asp;uniform vec3 hor;
        void main(){vec2 q=(vu-.5)*vec2(asp,1.);vec2 h=vec2(asp,1.)*.5-.035;float d=length(max(abs(q)-h+.0,0.))-.035;float al=smoothstep(.004,-.004,d);
        vec3 c=texture2D(map,vu).rgb;if(!gl_FrontFacing)c=hor*.4;gl_FragColor=vec4(c,al*a);}`
    }));
    m.position.set(...pos); m.rotation.y = rot; m.userData.w = w; m.scale.set(w, w / 1.5, 1); m.renderOrder = 5 + screens.length; m.visible = false; gallery.add(m); screens.push(m);
    const im = new Image(); im.src = src;
    im.decode().then(() => createImageBitmap(im, { imageOrientation: 'flipY' })).then(bm => {
      const x = new Texture(bm); x.flipY = false; x.minFilter = LinearMipmapLinearFilter; x.magFilter = LinearFilter; x.anisotropy = 8; x.needsUpdate = true;
      const asp = bm.width / bm.height; u.map.value = x; u.asp.value = asp; m.scale.set(w, w / asp, 1); m.visible = true; m.userData.ready = true;
    }).catch(() => {});
    return m;
  }
  (opts.screens || []).forEach(s => screen(s.src, s.pos, s.w, s.rot || 0));

  /* ---- الحجم والمؤشر ---- */
  let W, H, portrait;
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight; portrait = W < H * .95;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; camera.fov = portrait ? 58 : 42;
    // نزيح مركز المشهد إلى يسار الشاشة لأن النص على اليمين، وإلى أعلاها على الجوال
    const f = opts.offset === undefined ? 1 : opts.offset;
    camera.setViewOffset(W, H, portrait ? 0 : W * .16 * f, portrait ? H * .17 * f : 0, W, H);
  }
  size(); addEventListener('resize', size);
  const ptr = { x: 0, y: 0, sx: 0, sy: 0, live: false };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; ptr.live = true; }, { passive: true });

  /* ---- الإطار ---- */
  const cur = { cam: new Vector3(), at: new Vector3(), top: new Color(), hor: new Color(), orb: [0, 0, 0, 1] };
  const ray = new Vector3(), v = new Vector3(), look = new Vector3();
  const smooth = x => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k;
  function pose(a, b, k) {
    const A = S[a], B = S[b], e = smooth(k);
    cur.cam.lerpVectors(A.cam, B.cam, e); cur.at.lerpVectors(A.at, B.at, e);
    cur.top.copy(A.top).lerp(B.top, k); cur.hor.copy(A.hor).lerp(B.hor, k);
    for (const n of NUM) cur[n] = lerp(A[n], B[n], n === 'build' ? k : e);
    for (let i = 0; i < 4; i++) cur.orb[i] = lerp(A.orb[i], B.orb[i], e);
  }
  let slow = 0, last = 0;
  function render(state, now) {
    // state: { a, b, k, drift, vel }
    const t = now / 1000, dt = Math.min(now - last, 100); last = now;
    if (dt > 30) slow++; else slow = Math.max(0, slow - 2);
    if (slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - .35); slow = 0; size(); }
    pose(state.a, state.b, state.k);
    ptr.sx += (ptr.x - ptr.sx) * .05; ptr.sy += (ptr.y - ptr.sy) * .05;
    U.t.value = t; U.top.value.copy(cur.top); U.hor.value.copy(cur.hor);
    U.sun.value = cur.sun; U.build.value = cur.build; U.plan.value = cur.plan; U.pulse.value = cur.pulse; U.fault.value = cur.fault; U.grow.value = cur.grow; U.lit.value = cur.lit; arcU.link.value = cur.link;
    U.vel.value += (Math.max(-1, Math.min(1, state.vel)) - U.vel.value) * .12;

    // الكاميرا: اللقطة + دوران بطيء دائم + ميل مع المؤشر
    v.copy(cur.cam).sub(cur.at);
    const inCase = /^(case|work)/.test(state.a) && /^(case|work)/.test(state.b);
    const spin = cur.spin * (state.drift * .5 + Math.sin(t * .09) * .06), c = Math.cos(spin), s = Math.sin(spin);
    camera.position.set(cur.at.x + v.x * c - v.z * s, cur.cam.y + Math.sin(t * .4) * .18, cur.at.z + v.x * s + v.z * c);
    if (portrait && !inCase) { v.copy(camera.position).sub(cur.at).multiplyScalar(1.12); camera.position.copy(cur.at).add(v); }
    camera.position.x += ptr.sx * 1.5; camera.position.y = Math.max(1.4, camera.position.y - ptr.sy * .9);
    look.copy(cur.at); camera.lookAt(look); camera.updateMatrixWorld();

    // المؤشر يحرّك المدينة تحته
    if (ptr.live) {
      ray.set(ptr.x, -ptr.y, .5).unproject(camera).sub(camera.position).normalize();
      if (ray.y < -.02) { const d = -camera.position.y / ray.y; if (d < 90) U.mouse.value.lerp(v.copy(camera.position).addScaledVector(ray, d), .15); }
    }
    const o = cur.orb; orb.position.set(o[0], o[1] + Math.sin(t * .8) * .22, o[2]); orb.scale.setScalar(o[3]); U.orb.value.copy(orb.position);
    glow.position.copy(orb.position); glow.scale.setScalar(o[3] * (9 + Math.sin(t * 1.4) * .5)); glow.material.opacity = lerp(.95, .55, cur.sun);

    screens.forEach((m, i) => {
      const show = n => /^case/.test(n) ? 1 : n === 'work' ? .2 : 0, fit = portrait ? Math.min(1, H / W / 2.1) : 1, small2 = portrait && i % 2 && (m.material.uniforms.asp.value > 1 || fit < .95);
      const want = m.userData.ready && !small2 ? lerp(show(state.a), show(state.b), state.k) : 0;
      const z = camera.position.z - m.position.z, near = Math.max(0, Math.min(1, (z - 3) / 3, (23 - z) / 5));
      const u = m.material.uniforms.a; u.value += (want * near - u.value) * (1 - Math.exp(-dt / 130)); m.visible = u.value > .01;
      const h = m.userData.home || (m.userData.home = m.position.clone()), tall = m.material.uniforms.asp.value < 1, w = m.userData.w * (portrait ? .74 * fit * (tall ? fit : 1) : 1);
      m.scale.set(w, w / m.material.uniforms.asp.value, 1);
      m.position.x = portrait ? (tall ? (h.x + 1.35) * .78 * fit : 0) : h.x;
      m.position.y = (portrait ? h.y + (tall ? 1.3 : 1.5) + (1 - fit) * (tall ? 9 : 4) : h.y) + Math.sin(t * .7 + i * 1.7) * .16;
    });
    lines.visible = pulses.visible = cur.link > .01;
    renderer.render(scene, camera);
    return cur;
  }
  return { render, size, scenes: S, portrait: () => portrait, screens };
}
window.World = { create };
