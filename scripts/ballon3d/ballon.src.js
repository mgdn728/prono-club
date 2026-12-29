/* PronoClub 4.0 — ballon métallique de l'accueil (Three.js)
   Source du fichier vendor/ballon.js. Pour le reconstruire : voir LISEZMOI.md dans ce dossier.
   Aucun modèle 3D à télécharger : les 32 panneaux (12 pentagones, 20 hexagones), les coutures
   et le relief sont calculés dans le shader à partir d'une simple sphère. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, SphereGeometry, MeshStandardMaterial, MeshBasicMaterial, BackSide,
  PlaneGeometry, PMREMGenerator, Color, Vector4, Points, BufferGeometry, BufferAttribute, ShaderMaterial, NormalBlending,
  ACESFilmicToneMapping, Group, DoubleSide
} from 'three';

/* ---------- Géométrie du ballon : centres des 32 faces ---------- */
function faces() {
  const P = (1 + Math.sqrt(5)) / 2, L = [], S = [-1, 1];
  const add = (x, y, z, d) => { const n = Math.hypot(x, y, z); L.push(new Vector4(x / n, y / n, z / n, 1 / d)); };
  for (const a of S) for (const b of S) { add(0, a, b * P, 1); add(a, b * P, 0, 1); add(b * P, 0, a, 1); }           // pentagones
  const D = 2.26728 / 2.32744;                                                                                        // les hexagones sont un peu plus près du centre
  for (const a of S) for (const b of S) for (const c of S) add(a, b, c, D);
  for (const a of S) for (const b of S) { add(a / P, 0, b * P, D); add(0, b * P, a / P, D); add(b * P, a / P, 0, D); } // hexagones
  return L;
}

function materiau() {
  const m = new MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .25 });
  m.onBeforeCompile = s => {
    s.uniforms.uF = { value: faces() };
    s.uniforms.uGlow = m.userData.glow = { value: .0 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vO; uniform vec4 uF[32]; uniform float uGlow; uniform mat3 normalMatrix;
        float hs(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
        float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float gSeam,gPent,gN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 oN=normalize(vO); float k1=-9.,k2=-9.; int i1=0; vec3 g1=vec3(0.),g2=vec3(0.);
        for(int i=0;i<32;i++){float k=dot(uF[i].xyz,oN)*uF[i].w; if(k>k1){k2=k1;g2=g1;k1=k;g1=uF[i].xyz*uF[i].w;i1=i;}else if(k>k2){k2=k;g2=uF[i].xyz*uF[i].w;}}
        float ed=k1-k2; gPent=i1<12?1.:0.; gSeam=1.-smoothstep(.010,.022,ed); gN=ns(oN*7.);
        vec3 or1=vec3(.98,.70,.27), noir=vec3(.085,.083,.084);
        vec3 pan=mix(noir*(.92+.16*gN),or1,gPent);
        float bis=smoothstep(.022,.030,ed)*(1.-smoothstep(.030,.046,ed));               // filet d'or le long des hexagones
        pan=mix(pan,or1*.92,bis*(1.-gPent)*.95);
        diffuseColor.rgb=mix(pan,vec3(.012,.010,.008),gSeam);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.27,.13,gPent)+.05*(ns(oN*30.)-.5)+gSeam*.45;`)
      .replace('#include <normal_fragment_maps>', `
        { float w=.055; float t=clamp(ed/w,0.,1.); float dh=t<1.?6.*t*(1.-t)/w:0.;               // arête arrondie des panneaux
          vec3 gr=(g1-g2)*dh*.030-g1*.42; gr-=oN*dot(oN,gr);                                       // + léger bombé vers le centre du panneau
          vec3 fin=vec3(ns(oN*90.)-.5,ns(oN*90.+7.)-.5,ns(oN*90.+13.)-.5)*.011;
          normal=normalize(normalMatrix*normalize(oN-gr+fin)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.66,.22)*uGlow*(1.-smoothstep(.0,.020,ed));`);
  };
  return m;
}

/* ---------- Studio : panneaux de lumière reflétés dans le métal ---------- */
function studio(renderer) {
  const s = new Scene(), box = (w, h, x, y, z, c, k) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.add(new Mesh(new SphereGeometry(30, 16, 12), new MeshBasicMaterial({ color: 0x0b0a09, side: BackSide })));
  box(7, 4, -5.5, 6.5, 4.5, 0xfff3dc, 11);      // boîte à lumière principale
  box(1.4, 12, 7.5, 1, .6, 0xffc56a, 17);    // liseré or à droite
  box(1.3, 11, -8, -1.5, -2.8, 0xffe2ae, 13);      // liseré arrière gauche
  box(9, .7, 0, 8.5, -2, 0xffffff, 9);          // rampe du haut
  box(6, 2.4, 1.5, -7, 2.4, 0xa06a22, 4);       // rebond chaud du sol
  box(.5, 5, 3.6, 3.2, 7.5, 0xffffff, 5);       // reflet fin de face
  const g = new PMREMGenerator(renderer), t = g.fromScene(s, .012).texture; g.dispose();
  s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return t;
}

/* ---------- Particules : profondeur de champ (nettes au point, floues ailleurs) ---------- */
function particules(n) {
  const g = new BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 11; p[i * 3 + 1] = (Math.random() - .5) * 7; p[i * 3 + 2] = (Math.random() - .62) * 8; r[i * 2] = Math.random(); r[i * 2 + 1] = Math.random(); }
  g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('rnd', new BufferAttribute(r, 2));
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: NormalBlending,
    uniforms: { t: { value: 0 }, px: { value: 1 }, a: { value: 0 } },
    vertexShader: `attribute vec2 rnd; uniform float t,px; varying float vA,vB;
      void main(){ vec3 p=position; p.y=mod(p.y+3.5+t*(.05+.10*rnd.x),7.)-3.5; p.x+=sin(t*.25+rnd.y*6.28)*.25;
        vec4 mv=modelViewMatrix*vec4(p,1.); float d=-mv.z, coc=clamp(abs(d-5.2)/3.6,0.,1.);
        vB=coc; vA=(.25+.75*rnd.y)*mix(1.,.16,coc)*(.65+.35*sin(t*(.6+rnd.x)+rnd.y*9.));
        gl_PointSize=px*(mix(1.4,2.6,rnd.x)+coc*17.)*(5.2/d); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float a; varying float vA,vB; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
      float s=mix(exp(-d*d*5.),smoothstep(1.,.72,d)*(.55+.45*smoothstep(.45,.95,d)),vB); gl_FragColor=vec4(mix(vec3(1.,.94,.78),vec3(1.,.74,.32),vB),s*vA*a); }`
  });
  return new Points(g, m);
}

/* ---------- Montage ---------- */
export function monter(canvas, opt = {}) {
  const cfg = Object.assign({ particules: 90, dpr: 1.75, z: 5.2, offX: 0, seg: 96, poster: false }, opt);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: cfg.poster, failIfMajorPerformanceCaveat: false });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.setClearColor(0, 0);
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, .1, 60), pivot = new Group();
  scene.environment = studio(renderer); scene.environmentIntensity = 1;
  const mat = materiau(), ball = new Mesh(new SphereGeometry(1, cfg.seg, Math.round(cfg.seg * .66)), mat);
  ball.rotation.set(.32, .5, .12); pivot.add(ball); scene.add(pivot);
  const pts = cfg.particules ? particules(cfg.particules) : null; if (pts) scene.add(pts);

  // État animé de l'extérieur (GSAP) : distance de la caméra, lumière, apparition, défilement
  const E = { z: cfg.z, y: 0, x: 0, env: 0, light: 1, spin: 0, glow: 0, part: 1, vit: 1 };
  let mx = 0, my = 0, tx = 0, ty = 0, vel = 0, run = false, raf = 0, t0 = 0, T = 0, w = 0, h = 0, dpr = 1, lent = 0, nb = 0, dead = false;
  function taille() {
    const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    w = r.width; h = r.height; dpr = Math.min(window.devicePixelRatio || 1, cfg.dpr);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (pts) pts.material.uniforms.px.value = dpr;
  }
  function dessine(dt) {
    T += dt; mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4); vel *= Math.pow(.18, dt);
    ball.rotation.y += dt * (.22 * E.vit + vel); pivot.rotation.set(my * .28 + E.spin * .35, mx * .42 + E.spin, 0);
    pivot.position.set(E.x, E.y + Math.sin(T * .7) * .025, 0);
    // la caméra garde le ballon entier, quelle que soit la forme de l'écran
    const k = Math.max(1, .92 / cam.aspect); cam.position.set(mx * .35, -my * .22, E.z * k); cam.lookAt(0, 0, 0);
    scene.environmentRotation.set(0, E.env + mx * .5, 0); scene.environmentIntensity = E.light;
    if (mat.userData.glow) mat.userData.glow.value = E.glow;
    if (pts) { pts.material.uniforms.t.value = T; pts.material.uniforms.a.value = E.part; pts.rotation.y = mx * .06; }
    renderer.render(scene, cam);
  }
  function boucle(now) {
    if (!run) return; raf = requestAnimationFrame(boucle);
    const dt = Math.min(.05, (now - t0) / 1000 || .016), brut = now - t0; t0 = now;
    dessine(dt);
    // appareil trop lent : on baisse la définition, puis on rend la main à l'image fixe
    if (nb++ > 12 && brut < 400) { lent += (brut - lent) * .06; if (nb > 70) { if (lent > 48 && cfg.dpr <= 1) { api.arret(); cfg.trop && cfg.trop(); } else if (lent > 30 && cfg.dpr > 1) { cfg.dpr = 1; nb = 0; lent = 0; taille(); } } }
  }
  const api = {
    etat: E,
    joue() { if (run || dead) return; run = true; t0 = performance.now(); if (!w) taille(); raf = requestAnimationFrame(boucle); },
    arret() { run = false; cancelAnimationFrame(raf); },
    vise(x, y) { tx = x; ty = y; },
    elan(v) { vel = Math.max(-9, Math.min(9, vel + v)); },
    taille, image() { taille(); dessine(0); return canvas; },
    pose(x, y, z) { ball.rotation.set(x, y, z); },
    detruit() { dead = true; api.arret(); renderer.dispose(); ball.geometry.dispose(); mat.dispose(); if (pts) { pts.geometry.dispose(); pts.material.dispose(); } }
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.arret(); cfg.trop && cfg.trop(); });
  taille();
  return api;
}
