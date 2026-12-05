// The painting that opens the landing: a real stretched canvas on its stretcher, in a carved water-gilt frame (three.js).
// A blow drives a cone into the canvas, it bursts into a star of tears that run to the stretcher bars, the stiff flaps
// fold back on sharp creases (paint cracking along them), and the camera steps through the frame into the hall,
// which is the iframe behind this transparent canvas. Driven by the page: NS.__toile(u), u = progress through the hero.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
// several paintings can be torn on one page: each import names its canvas (?id=), its set of pictures (?set=), the one shown (?p=),
// and whether the camera may step far back from it (?back=1, U0 from 0 down to -1). The first one keeps the old globals on window.
const Q = new URL(import.meta.url).searchParams, ID = Q.get('id') || 'toile', BACK = Q.get('back') === '1';
const NS = ID === 'toile' ? window : (window['__' + ID] = window['__' + ID] || {});

const canvas = document.getElementById(ID);
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true, premultipliedAlpha:true, powerPreference:'high-performance', stencil:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const FOV = 30, D = 1.0;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 20);
// what the gold reflects: a dim gallery (the viewer's side of it), a long skylight overhead, the picture lamp up to the left,
// a pale wall to the right and a warm floor. Gilding reads as metal only when it mirrors something this contrasty.
{ const es = new THREE.Scene(), em = (c, k) => new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(k), side:THREE.DoubleSide });
  es.add(new THREE.Mesh(new THREE.BoxGeometry(14, 8, 14), new THREE.MeshBasicMaterial({ color:new THREE.Color('#2a2118').multiplyScalar(0.55), side:THREE.BackSide })));
  const panel = (w, h, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), em(c, k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  panel(9, 1.6, '#fff3e0', 5.5, 0, 3.9, 2.6);     // the skylight, a long strip overhead and in front
  panel(1.3, 1.3, '#ffe2b8', 26, -2.6, 3.2, 4.2);  // the picture lamp, small and hot
  panel(2.2, 4.5, '#efe4d2', 1.4, 6.8, 0.4, 3.0);  // the pale wall on the right
  panel(12, 3, '#6b4a2c', 0.9, 0, -3.9, 3.5);      // the floor, warm and dim
  panel(1.0, 3.2, '#fff0dc', 3.0, -6.8, 1.2, 1.5); // a door's light on the left
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.03).texture; pm.dispose(); }
scene.environmentIntensity = 0.9;
const KEYP = new THREE.Vector3(-1.1, 1.7, 2.0), KEY = KEYP.clone().normalize();   // gallery light: above, a little to the left
const key = new THREE.DirectionalLight('#fff0dc', 3.6); key.position.copy(KEYP); scene.add(key);
scene.add(new THREE.HemisphereLight('#fff6ea', '#2a2030', 0.5));

/* ---------- the painting and the tear plan ---------- */
// the six paintings of the Salle des Antiques: the one clicked there hangs here, alone, and is the one you go through
// (asp = the picture's own proportions, the frame is cut to them; foc = where the blow lands, image uv from the bottom left)
const PAINTS = [
  { src:'assets/sculpture/p1_capriccio.jpg', crop:[0.5,0.55], name:'Architectural Capriccio', asp:1075 / 746, foc:[0.5, 0.56] },
  { src:'assets/sculpture/p2_portrait.jpg', crop:[0.45,0.68], name:'Portrait of a Man', asp:768 / 1024, foc:[0.42, 0.36] },
  { src:'assets/sculpture/p3_myth.jpg', crop:[0.55,0.7], name:'Venus and Cupid', asp:969 / 746, foc:[0.3, 0.62] },
  { src:'assets/sculpture/p4_stilllife.jpg', crop:[0.5,0.5], name:'Still Life with Fruit', asp:923 / 746, foc:[0.42, 0.68] },
  { src:'assets/sculpture/p5_arcadia.jpg', crop:[0.45,0.5], name:'Arcadian Landscape', asp:1019 / 746, foc:[0.55, 0.55] },
  { src:'assets/sculpture/p6_lady.jpg', crop:[0.47,0.72], name:'Portrait of a Lady', asp:734 / 746, foc:[0.25, 0.62] },
];
if (Q.get('set') === 'galerie') PAINTS.splice(0, PAINTS.length,
  { src:'assets/galerie/t8.jpg', crop:[0.5,0.5], name:'The Walker on the Ridge', asp:1024 / 576, foc:[0.55, 0.52] },
  { src:'assets/galerie/sd1.jpg', crop:[0.5,0.5], name:'Harbour at Sunset', asp:1019 / 727, foc:[0.5, 0.5] });
let cur = Q.has('p') ? +Q.get('p') : 2;
const IMG_ASP = PAINTS[cur].asp, FOCUS = new THREE.Vector2(...PAINTS[cur].foc);
const ready = { tex:false }; let nLoaded = 0;
PAINTS.forEach(p => { p.tex = new THREE.TextureLoader().load(p.src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  if (++nLoaded === PAINTS.length){ ready.tex = true; lastU = NaN; if (NS.__toileU !== undefined) NS.__toile(NS.__toileU); } }); p.tex.colorSpace = THREE.SRGBColorSpace; });
const tex = PAINTS[cur].tex;
const NR = 7;
// the tears follow the weave as often as not: near-horizontal, near-vertical, a few diagonals
const TEAR = (() => { let sd = 23; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, deg = Math.PI / 180;
  const ang = [-168, -96, -42, 4, 52, 92, 138].map(a => (a + (r() - 0.5) * 18) * deg).sort((a, b) => a - b);
  return { ang, len:Array.from({ length:NR }, () => 0.8 + r() * 0.45), fold:Array.from({ length:NR }, () => 0.92 + r() * 0.2) }; })();
const WOB = '(0.022 * sin(t * 11.0 + i * 1.7) + 0.006 * sin(t * 47.0 + i * 3.1) + 0.0025 * sin(t * 131.0 + i * 5.3)) * min(1.0, t / 0.08)';
const wobJS = (r, i, S) => { const t = r / S; return (0.022 * Math.sin(t * 11 + i * 1.7) + 0.006 * Math.sin(t * 47 + i * 3.1) + 0.0025 * Math.sin(t * 131 + i * 5.3)) * Math.min(1, t / 0.08); };

const U = {
  uTex:{ value:tex }, uAp:{ value:new THREE.Vector2(1, 1) }, uImg:{ value:IMG_ASP }, uFoc:{ value:FOCUS.clone() }, uCrop:{ value:new THREE.Vector2(0.5, 0.5) }, uS:{ value:0.2 },
  uF:{ value:new THREE.Vector2() }, uTip:{ value:Array.from({ length:NR }, () => new THREE.Vector2()) }, uAng:{ value:TEAR.ang.slice() },
  uFold:{ value:new Array(NR).fill(0) }, uR:{ value:0.004 }, uDent:{ value:0 }, uRd:{ value:0.1 }, uCorner:{ value:[0, 1, 2, 3].map(() => new THREE.Vector2()) },
  uBurst:{ value:0 }, uR0:{ value:0.02 }, uGap:{ value:0 }, uPre:{ value:0 }, uDentK:{ value:0 }, uCrk:{ value:0 }, uKey:{ value:KEY }, uRes:{ value:new THREE.Vector2(1, 1) }, uTitle:{ value:1 },
};
const COMMON = `
  uniform vec2 uF, uAp; uniform float uS; uniform vec2 uTip[${NR}]; uniform float uAng[${NR}]; uniform float uFold[${NR}];
  float wob(float r, float i){ float t = r / uS; return ${WOB}; }
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  uniform float uDent, uRd; uniform vec2 uCorner[4];
    // the blow: a cone pushed into the canvas, and straight tension ridges running from it to the stretcher's corners
  float Hgt(vec2 P){
    vec2 d = P - uF; float r = length(d), z = -uDent * pow(max(0.0, 1.0 - r / uRd), 1.7);
    for (int j = 0; j < 4; j++){ vec2 c = uCorner[j] - uF; float lc = length(c); vec2 cd = c / lc; float al = dot(d, cd);
      if (al > 0.0 && al < lc){ float lat = cd.x * d.y - cd.y * d.x, w = uS * 0.045 * (1.0 + 1.5 * al / lc);
        z += uDent * 0.08 * exp(-lat * lat / (w * w)) * (1.0 - al / lc) * smoothstep(0.0, uRd * 0.25, al); } }
    // a point load on a stretched cloth throws sharp radial wrinkles out of the hollow, each a narrow ridge
    float a = atan(d.y, d.x), rr = r / uRd;
    for (int j = 0; j < 7; j++){ float aj = float(j) * 0.898 + 0.35 * sin(float(j) * 2.7) + 0.3, da = atan(sin(a - aj), cos(a - aj)) * r, w = uS * (0.016 + 0.03 * rr);
      z += uDent * 0.06 * exp(-da * da / (w * w)) * smoothstep(0.15, 0.4, rr) * (1.0 - smoothstep(0.55, 1.4, rr)) * (0.6 + 0.4 * sin(float(j) * 4.1)); }
    return z;
  }
  int flapAt(vec2 P){   // which flap a point of the canvas belongs to (the tears wander a little)
    vec2 d = P - uF; float r = max(length(d), 1e-5), a = atan(d.y, d.x); int ni = 0; float best = 9.0, bd = 0.0;
    for (int i = 0; i < ${NR}; i++){ float dd = a - uAng[i]; dd = atan(sin(dd), cos(dd)); if (abs(dd) < best){ best = abs(dd); bd = dd; ni = i; } }
    float a2 = uAng[ni] + bd - wob(r, float(ni)) * uS / r; a2 = atan(sin(a2), cos(a2));
    int k = ${NR - 1}; for (int i = 0; i < ${NR}; i++){ if (a2 >= uAng[i]) k = i; } if (a2 < uAng[0]) k = ${NR - 1}; return k;
  }`;
const canvasMat = new THREE.ShaderMaterial({
  uniforms:U, side:THREE.DoubleSide,
  vertexShader:`
    attribute float aFlap;
    uniform float uR, uBurst;
    varying vec2 vBase; varying vec3 vN, vW; varying float vFlap, vBend, vHinge, vReach;
    ${COMMON}
    void main(){
      vec2 P = position.xy; vBase = P; vFlap = aFlap; vHinge = -1.0; vReach = 0.0;
      int k = int(aFlap + 0.5); int k2 = k == ${NR - 1} ? 0 : k + 1;
      float e = uS * 0.004, z0 = Hgt(P);
      vec3 pos = vec3(P, z0), nrm = normalize(vec3(-(Hgt(P + vec2(e, 0.0)) - Hgt(P - vec2(e, 0.0))) / (2.0 * e), -(Hgt(P + vec2(0.0, e)) - Hgt(P - vec2(0.0, e))) / (2.0 * e), 1.0));
      vBend = 0.0;
      if (uBurst > 0.5){
        vec2 A = uTip[k], B = uTip[k2], ev = B - A, nIn = normalize(vec2(-ev.y, ev.x)); if (dot(nIn, uF - A) < 0.0) nIn = -nIn;
        float d = dot(P - A, nIn), s0 = dot(P - A, normalize(ev));
        d -= (n(vec2(s0 / uS * 9.0, aFlap * 3.1)) - 0.5) * uS * 0.07 + (n(vec2(s0 / uS * 31.0, aFlap * 7.3)) - 0.5) * uS * 0.018;   // the root of a flap is as ragged as the canvas that held it   // a stiff crease: near straight, kinked once in the middle
        if (d > 0.0){   // torn free: a stiff flap folding back on a tight crease along the chord of the two tear tips
          float al = uFold[k], R = uR; vec2 Pc = P - nIn * d; vec3 N2 = vec3(nIn, 0.0), back = vec3(0.0, 0.0, -1.0);
          vec3 base = vec3(Pc, Hgt(Pc)); float a;
          if (d < R * al){ a = d / R; pos = base + N2 * R * sin(a) + back * R * (1.0 - cos(a)); }
          else { a = al; pos = base + N2 * (R * sin(al) + (d - R * al) * cos(al)) + back * (R * (1.0 - cos(al)) + (d - R * al) * sin(al)); }
          // primed canvas does not stretch; it only buckles a little across its width
          vec2 tg = normalize(ev); float s = dot(P - A, tg);
          float buck = 0.0 * s;
          vec3 Nf = normalize(vec3(0.0, 0.0, 1.0) * cos(a) + N2 * sin(a));
          pos += Nf * buck;
          float sc = max(0.0, d - R * al) / uS;
          pos -= Nf * 0.6 * sc * sc * uS; Nf = normalize(Nf + (N2 * cos(al) + back * sin(al)) * 1.2 * sc);
          nrm = Nf; vBend = a; vHinge = d; vReach = R * al;
        }
      }
      vec4 w = modelMatrix * vec4(pos, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * nrm);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader:`
    uniform sampler2D uTex; uniform vec2 uFoc, uRes, uCrop; uniform float uImg, uBurst, uR0, uGap, uPre, uTitle, uDentK, uCrk; uniform vec3 uKey;
    varying vec2 vBase; varying vec3 vN, vW; varying float vFlap, vBend, vHinge, vReach;
    ${COMMON}
    vec2 paintUV(vec2 P){ vec2 c = P / (2.0 * uAp) + 0.5; float sx = (uAp.x / uAp.y) / uImg; vec2 t = c - 0.5;
      if (sx > 1.0) t.y /= sx; else t.x *= sx; t += 0.5; if (sx < 1.0) t.x += clamp(uCrop.x, sx * 0.5, 1.0 - sx * 0.5) - 0.5; else t.y += clamp(uCrop.y, 0.5 / sx, 1.0 - 0.5 / sx) - 0.5; return t; }
    void main(){
      vec2 P = vBase, d = P - uF; float r = length(d);
      int k = int(vFlap + 0.5); int k2 = k == ${NR - 1} ? 0 : k + 1;
      if (flapAt(P) != k) discard;   // each flap keeps exactly its own canvas: the torn lip is smooth, never stair-stepped
      float gesso = 0.0, linen = 0.0, fibre = 0.0, crk = 0.0;
      // before it gives: the paint film crazes in fine radial cracks round the point of the blow
      { float ca = atan(d.y, d.x), q = ca * 14.0 / 6.2832 + (n(vec2(r / uS * 5.0, 3.0)) - 0.5) * 0.45 + (n(vec2(r / uS * 60.0, 9.0)) - 0.5) * 0.12, cl = abs(fract(q) - 0.5) * 6.2832 / 14.0 * r;
        crk = (1.0 - smoothstep(uS * 0.0008, uS * 0.0022, cl)) * step(r, uRd * 0.42 * uCrk * (0.35 + 0.65 * h(vec2(floor(q), 5.0)))) * step(uS * 0.01, r); }
      if (uBurst > 0.5){
        if (r < uR0 * (0.75 + 0.5 * n(vec2(atan(d.y, d.x) * 5.0, 2.0)))) discard;   // gone where the fist went through
        float edge = 1.0;
        for (int j = 0; j < 2; j++){
          int ri = j == 0 ? k : k2; float aj = uAng[ri]; vec2 dj = vec2(cos(aj), sin(aj));
          float along = dot(d, dj), tip = length(uTip[ri] - uF);
          if (along > 0.0 && along < tip){
            float off = abs(dj.x * d.y - dj.y * d.x - wob(along, float(ri)) * uS) + (n(vec2(along / uS * 160.0, float(ri))) - 0.5) * uS * 0.003;
            float g = uGap * smoothstep(0.0, uS * 0.08, along) * (1.0 - smoothstep(tip * 0.8, tip, along));
            if (off < g){   // the gap: only frayed threads hang into it from the lip, one every couple of pixels, of every length
              float sl = along / (uS * 0.0042), sid = floor(sl), tl = h(vec2(sid, float(ri * 2 + j))), cl = smoothstep(0.38, 0.8, n(vec2(along / uS * 20.0, float(ri * 2 + j) * 3.7)));
              if (abs(fract(sl) - 0.5) > 0.2 + 0.15 * h(vec2(sid, 3.0)) || g - off > g * 0.8 * tl * cl) discard;
              fibre = 1.0; }
            edge = min(edge, (off - g) / uS);
          }
        }
        if (r < uR0 * 1.6) edge = min(edge, (r - uR0) / uS);
        // the lip: a hairline of linen, then the white ground where the paint film broke away, a narrow band that now and
        // then widens into a chip; inside it the paint is crazed by the tear
        float gw = 0.0012 + 0.011 * pow(n(P / uS * 38.0), 3.0) + 0.002 * n(P / uS * 210.0) + 0.016 * exp(-r / (uS * 0.12)) * n(P / uS * 70.0);   // round the impact the paint shattered off wider
        linen = max(linen, 1.0 - smoothstep(0.0007, 0.0016, edge));
        gesso = 1.0 - smoothstep(gw - 0.0007, gw, edge);
        float cz = 1.0 - smoothstep(0.012, 0.045, edge), cell = abs(n(P / uS * 95.0) - 0.5) + 0.3 * abs(n(P / uS * 240.0) - 0.5);
        crk = max(crk, cz * (1.0 - smoothstep(0.012, 0.03, cell)));
        // and along the crease where each flap folded
        if (vHinge > 0.0){ float cr = 1.0 - smoothstep(0.0, vReach + uS * 0.03, vHinge), bent = smoothstep(0.15, 0.7, vBend);
          float c2 = 1.0 - smoothstep(0.0, 0.06, abs(n(P / uS * 420.0) - 0.5));
          crk = max(crk, c2 * cr * bent); gesso = max(gesso, step(0.93, n(P / uS * 160.0)) * cr * bent * 0.7); }
      }
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW), col;
      if (vBend < 0.001 && uDent > 0.0){ float e = uS * 0.0015; N = normalize(vec3(-(Hgt(P + vec2(e, 0.0)) - Hgt(P - vec2(e, 0.0))) / (2.0 * e), -(Hgt(P + vec2(0.0, e)) - Hgt(P - vec2(0.0, e))) / (2.0 * e), 1.0)); if (!gl_FrontFacing) N = -N; }
      if (gl_FrontFacing){
        vec2 t = paintUV(P); vec3 c = texture2D(uTex, t).rgb;
        vec2 px = 1.5 / vec2(2752.0, 1536.0);
        float l0 = dot(texture2D(uTex, t + vec2(px.x, 0.0)).rgb, vec3(0.3, 0.59, 0.11)) - dot(texture2D(uTex, t - vec2(px.x, 0.0)).rgb, vec3(0.3, 0.59, 0.11));
        float l1 = dot(texture2D(uTex, t + vec2(0.0, px.y)).rgb, vec3(0.3, 0.59, 0.11)) - dot(texture2D(uTex, t - vec2(0.0, px.y)).rgb, vec3(0.3, 0.59, 0.11));
        vec3 Np = normalize(N + vec3(-l0, -l1, 0.0) * 1.4);
        float wv = sin(gl_FragCoord.x * 1.7) * sin(gl_FragCoord.y * 1.7) * 0.5 + 0.5;
        float dif = max(dot(Np, uKey), 0.0), spec = pow(max(dot(reflect(-uKey, Np), V), 0.0), 28.0) * (1.0 - smoothstep(uRd * 0.5, uRd * 1.1, r) * step(0.001, uDent));
        col = c * (0.36 + 0.8 * dif) * (0.975 + 0.05 * wv) + vec3(1.0, 0.95, 0.88) * spec * 0.12;
        // the canvas's own shape, lit by the lamp: the far wall of the hollow falls into shade, the near wall and the
        // wrinkles' crests catch it, and the varnish throws a hard little highlight off every slope that faces the lamp
        float g0 = 0.18 + dot(vec3(0.0, 0.0, 1.0), uKey), g1 = 0.18 + max(dot(N, uKey), 0.0);
        col *= clamp(pow(g1 / g0, 2.2), 0.18, 1.1); col += c * vec3(0.05, 0.035, 0.06) * smoothstep(0.3, 1.0, vBend);
        col += vec3(1.0, 0.96, 0.9) * pow(max(dot(reflect(-uKey, N), V), 0.0), 40.0) * 0.12 * (1.0 - step(0.01, vBend)) * (1.0 - smoothstep(uRd * 0.5, uRd * 1.1, r));
        col = mix(col, col * 0.45 + vec3(0.86, 0.83, 0.76) * 0.12 * (0.6 + 0.5 * dif), clamp(crk, 0.0, 1.0) * 0.75);   // crazing: dark hairlines with the ground showing
        col = mix(col, vec3(0.86, 0.82, 0.72) * (0.5 + 0.45 * dif), clamp(gesso, 0.0, 1.0));                         // white ground
        col = mix(col, vec3(0.62, 0.53, 0.4) * (0.6 + 0.5 * dif), clamp(linen, 0.0, 1.0));                            // the linen's cut edge
        col += vec3(1.0, 0.78, 0.5) * uPre * exp(-r * r / (uS * uS * 0.06)) * (0.1 + 0.16 * wv);       // light behind, through the weave
        vec2 su = gl_FragCoord.xy / uRes; float asp = uRes.x / uRes.y;
        col *= 1.0 + 0.1 * smoothstep(0.2, 1.0, P.y / uAp.y) - 0.06 * smoothstep(0.2, -1.0, P.y / uAp.y);   // the picture lamp above
      } else {   // the back: dull raw linen, a little hairy
        N = -N; float dif = max(dot(N, uKey), 0.0), wv = sin(P.x / uS * 900.0) * sin(P.y / uS * 900.0) * 0.5 + 0.5;
        col = vec3(0.6, 0.5, 0.36) * (0.85 + 0.15 * wv) * (0.88 + 0.12 * n(P / uS * 300.0)) * (0.32 + 0.72 * dif);
      }
      // loose threads: linen-brown, lit from behind by the hall
      if (fibre > 0.5) col = vec3(0.3, 0.24, 0.17) + vec3(1.0, 0.76, 0.48) * 0.08;
      // the hollow of the blow is in its own shade
      col *= 1.0 - uDentK * 0.3 * pow(max(0.0, 1.0 - r / uRd), 2.0);
      // the frame's sight edge throws a soft shadow onto the canvas, deepest along the top and the left
      if (vBend < 0.01){ vec2 e = uAp - abs(P); float sh = 0.55 * exp(-(uAp.y - P.y) / (uS * 0.05)) + 0.42 * exp(-(P.x + uAp.x) / (uS * 0.05)) + 0.22 * exp(-min(e.x, e.y) / (uS * 0.022)); col *= 1.0 - min(sh, 0.72); }
      // warm light from the hall comes round the edges of the bent flaps; a flap folded deep sits evenly in shade (it is a flat sheet)
      col += vec3(1.0, 0.78, 0.52) * pow(1.0 - abs(dot(N, V)), 3.0) * 0.22 * smoothstep(0.4, 1.4, vBend);
      col *= 1.0 - 0.22 * smoothstep(0.6, 1.4, vBend);
      { float sh = smoothstep(0.0, uS * 0.3, -vW.z) * step(0.01, vBend); float l = dot(col, vec3(0.3, 0.59, 0.11));
        col = mix(col, mix(vec3(l * 0.9 + 0.05), col, 0.6) * vec3(0.42, 0.34, 0.32) + vec3(0.035, 0.02, 0.025), sh); }
      if (vHinge > 0.0){ float q = vHinge / max(vReach, 1e-5); col += vec3(1.0, 0.93, 0.8) * 0.3 * (1.0 - smoothstep(0.2, 0.9, q)) * smoothstep(0.0, 0.25, q) * smoothstep(0.2, 0.8, vBend); }
      col += vec3(1.0, 0.8, 0.55) * (linen + gesso * 0.35) * 0.08 * smoothstep(0.2, 0.9, vBend);   // the lip glows against the hall
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});

canvasMat.stencilWrite = true; canvasMat.stencilRef = 1; canvasMat.stencilFunc = THREE.AlwaysStencilFunc; canvasMat.stencilZPass = THREE.ReplaceStencilOp;   // marks where the canvas is, for the title's shadow

/* ---------- the frame: a carved, water-gilt profile, mitred at the corners ---------- */
// profile [o (out from the sight edge), z (toward the viewer)] in units of the frame's width; bands give each moulding its carving
const PROFILE = (() => { const pr = [], band = {}, add = (o, z) => pr.push([o, z]), mark = (k, f) => { band[k] = band[k] || [pr.length - 1, 0]; if (f) band[k][1] = pr.length - 1; };
  add(-0.05, 0.02); add(-0.05, 0.08);
  mark('bead'); for (let i = 1; i <= 10; i++){ const a = Math.PI - Math.PI * i / 10; add(0.05 * Math.cos(a), 0.08 + 0.055 * Math.sin(a)); } mark('bead', 1);   // sight bead
  add(0.07, 0.095);
  mark('frieze'); add(0.22, 0.11); mark('frieze', 1);                                                                                                       // flat frieze
  mark('run'); for (let i = 1; i <= 16; i++){ const a = Math.PI * i / 16; add(0.22 + 0.28 * (1 - Math.cos(a)) / 2, 0.11 + 0.27 * Math.sin(a)); } mark('run', 1);   // carved run
  mark('cove'); for (let i = 1; i <= 12; i++){ const a = Math.PI / 2 * i / 12; add(0.5 + 0.25 * Math.sin(a), 0.13 + 0.33 * (1 - Math.cos(a))); } mark('cove', 1);  // deep scotia
  mark('torus'); for (let i = 1; i <= 14; i++){ const a = Math.PI - Math.PI * i / 14; add(0.845 + 0.095 * Math.cos(a), 0.46 + 0.09 * Math.sin(a)); } mark('torus', 1); // outer bead
  add(0.97, 0.4); add(1.0, 0.32); add(1.0, -0.78);   // the outer side runs back to the wall
  const L = [0]; for (let i = 1; i < pr.length; i++) L.push(L[i - 1] + Math.hypot(pr[i][0] - pr[i - 1][0], pr[i][1] - pr[i - 1][1])); const LT = L[L.length - 1];
  const bv = {}; for (const k in band) bv[k] = [L[band[k][0]] / LT, L[band[k][1]] / LT];
  return { pr, L, LT, bv }; })();
function frameGeo(aw, ah, fw){
  const { pr, L, LT } = PROFILE, pos = [], nrm = [], uv = [], idx = [];
  [[0, 1, 2 * aw], [0, -1, 2 * aw], [1, 0, 2 * ah], [-1, 0, 2 * ah]].forEach(([ox, oy, len]) => { const base = pos.length / 3;
    pr.forEach(([o0, z0], i) => { const o = o0 * fw, z = z0 * fw, pa = pr[Math.max(0, i - 1)], pb = pr[Math.min(pr.length - 1, i + 1)]; let to = pb[0] - pa[0], tz = pb[1] - pa[1]; const tl = Math.hypot(to, tz) || 1; to /= tl; tz /= tl;
      const no = -tz, nz = to, ext = len / 2 + o;
      [-1, 1].forEach(e => { const t = e * ext; let x, y; if (oy){ x = t; y = oy * (ah + o); } else { x = ox * (aw + o); y = t; }
        pos.push(x, y, z); nrm.push(ox * no, oy * no, nz); uv.push((t + 10) / (fw * 9.0), L[i] / LT); }); });
    for (let i = 0; i < pr.length - 1; i++){ const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      const V = j => new THREE.Vector3(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]), nn = new THREE.Vector3(nrm[a * 3], nrm[a * 3 + 1], nrm[a * 3 + 2]);
      const f = new THREE.Vector3().subVectors(V(b), V(a)).cross(new THREE.Vector3().subVectors(V(c), V(a)));
      if (f.dot(nn) >= 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// carving, burnish and wear as maps: beads on the sight edge, acanthus on the run, a burnished scotia, pearls on the outer bead;
// grime in the hollows, red bole where the gold has worn through on the high points
const gilt = (() => { const W = 1024, H = 256, hgt = new Float32Array(W * H), cav = new Float32Array(W * H), bv = PROFILE.bv;
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, noise = new Float32Array(128 * 32).map(() => r());
  const nz = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, s = t => t * t * (3 - 2 * t), N = (a, b) => noise[((b & 31) * 128) + (a & 127)];
    return N(xi, yi) + (N(xi + 1, yi) - N(xi, yi)) * s(fx) + (N(xi, yi + 1) - N(xi, yi)) * s(fy) + (N(xi, yi) - N(xi + 1, yi) - N(xi, yi + 1) + N(xi + 1, yi + 1)) * s(fx) * s(fy); };
  const inB = (v, k) => (v - bv[k][0]) / Math.max(1e-4, bv[k][1] - bv[k][0]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const u = x / W, v = y / H; let hh = 0, cv = 0;
    let b = inB(v, 'bead'); if (b > 0 && b < 1){ const f = (u * 64) % 1; hh += 0.7 * Math.max(0, 1 - Math.hypot((f - 0.5) * 2.2, (b - 0.5) * 2.2)); cv = 1 - hh; }
    b = inB(v, 'run'); if (b > 0 && b < 1){ const f = (u * 14) % 1, vv = (b - 0.5) * 2;                                   // acanthus leaves, each with a midrib and lobes
      const leaf = Math.max(0, 1 - Math.pow(Math.abs(f - 0.5) * 2.2, 1.6) - vv * vv * 0.9), lobes = 0.25 * Math.sin(f * Math.PI * 9) * leaf, rib = 0.45 * Math.max(0, 1 - Math.abs(f - 0.5) * 26) * leaf;
      hh += leaf * 0.9 + lobes - rib; cv = Math.max(0, 0.7 - leaf * 1.2); }
    b = inB(v, 'cove'); if (b > 0 && b < 1){ cv = 0.55 * (1 - b); }
    b = inB(v, 'torus'); if (b > 0 && b < 1){ const f = (u * 80) % 1; hh += 0.55 * Math.max(0, 1 - Math.hypot((f - 0.5) * 2.1, (b - 0.5) * 2.0)); cv = Math.max(cv, 0.6 - hh); }
    b = inB(v, 'frieze'); if (b > 0 && b < 1){ hh += 0.05 * nz(u * 400, v * 90); cv = 0.25; }   // punched, matte ground
    hh += 0.06 * nz(u * 260, v * 24);
    hgt[y * W + x] = hh; cav[y * W + x] = cv; }
  const nrm = new ImageData(W, H), rough = new ImageData(W, H), col = new ImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const i = y * W + x, v = y / H, H0 = hgt[i], hx = hgt[y * W + ((x + 1) % W)] - hgt[y * W + ((x - 1 + W) % W)], hy = hgt[Math.min(H - 1, y + 1) * W + x] - hgt[Math.max(0, y - 1) * W + x];
    const nx = -hx * 2.6, ny = -hy * 2.6, l = Math.hypot(nx, ny, 1);
    nrm.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; nrm.data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; nrm.data[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nrm.data[i * 4 + 3] = 255;
    const burnished = (inB(v, 'bead') > 0 && inB(v, 'bead') < 1) || (inB(v, 'torus') > 0 && inB(v, 'torus') < 1) || (inB(v, 'cove') > 0.2 && inB(v, 'cove') < 1);
    const ro = (burnished ? 0.18 : 0.5) + 0.25 * cav[i] + 0.08 * nz(x / 7, y / 7); rough.data[i * 4] = rough.data[i * 4 + 1] = rough.data[i * 4 + 2] = Math.min(255, ro * 255); rough.data[i * 4 + 3] = 255;
    const wear = Math.max(0, H0 - 0.55) * 2.2 * (nz(x / 13, y / 5) > 0.62 ? 1 : 0) * (inB(v, 'run') > 0 && inB(v, 'run') < 1 ? 1 : 0);
    let R = 226, G = 178, B = 98;                                             // gold leaf
    const gr = Math.min(1, cav[i] * 1.1); R = R + (70 - R) * gr; G = G + (48 - G) * gr; B = B + (24 - B) * gr;   // grime in the hollows
    const bo = Math.min(1, wear) * 0.35; R = R + (150 - R) * bo; G = G + (62 - G) * bo; B = B + (40 - B) * bo;           // red bole through worn gold
    col.data[i * 4] = R; col.data[i * 4 + 1] = G; col.data[i * 4 + 2] = B; col.data[i * 4 + 3] = 255; }
  const mk = (d, srgb) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; /* rows are profile positions: never flip them */ t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { normal:mk(nrm), rough:mk(rough), color:mk(col, true) }; })();
const goldMat = new THREE.MeshPhysicalMaterial({ color:0xffffff, map:gilt.color, metalness:1.0, roughness:1.0, roughnessMap:gilt.rough, normalMap:gilt.normal, normalScale:new THREE.Vector2(1.7, 1.7),
  clearcoat:0.15, clearcoatRoughness:0.4, envMapIntensity:1.3 });
// carved cartouches in real relief: a ribbed shell on the mitre with acanthus running out along both rails (corners), and a
// shell with leaves either side on the long rails' middles. Heights in units of the frame's width; the grid is cut to the carving.
const shellH = (u, v, hu, hv, ax, ay, R0) => { const dx = u - hu, dy = v - hv, r = Math.hypot(dx, dy), th = Math.atan2(dx * ay - dy * ax, dx * ax + dy * ay);
  if (Math.abs(th) > 1.3) return 0; const R = R0 * (0.9 + 0.1 * Math.cos(th * 11)); if (r >= R) return 0;
  return 0.4 * Math.sqrt(1 - (r / R) * (r / R)) * (0.74 + 0.26 * Math.abs(Math.cos(th * 5.5))) * (0.75 + 0.25 * Math.cos(th * 0.9)); };
const leafH = (s0, lat0, len) => { const s = s0 / len; if (s < 0 || s > 1) return 0; const W = 0.33 * Math.pow(1 - s, 0.7) * (0.82 + 0.18 * Math.sin(s * Math.PI * 7)) + 0.02;
  const lat = Math.abs(lat0) / W; if (lat >= 1) return 0; return (0.27 * (1 - lat * lat) * (1 - 0.45 * s) - 0.07 * Math.exp(-lat * lat * 60) * (1 - s)) * Math.min(1, s * 6 + 0.3); };
const boss = (u, v, cu, cv, R, H) => { const r = Math.hypot(u - cu, v - cv) / R; return r < 1 ? H * Math.sqrt(1 - r * r) : 0; };
const cornerH = (u, v) => Math.max(shellH(u, v, 0.8, 0.8, -0.7071, -0.7071, 0.66), leafH(u - 0.72, v - 0.5, 1.25), leafH(v - 0.72, u - 0.5, 1.25),
  boss(u, v, 2.02, 0.5, 0.12, 0.17), boss(u, v, 0.5, 2.02, 0.12, 0.17), boss(u, v, 0.86, 0.86, 0.15, 0.3));
const midH = (u, v) => Math.max(shellH(u, v, 0, 0.84, 0, -1, 0.64), leafH(Math.abs(u) - 0.42, v - 0.5, 1.15), boss(u, v, 1.62, 0.5, 0.11, 0.15), boss(u, v, -1.62, 0.5, 0.11, 0.15), boss(u, v, 0, 0.9, 0.14, 0.28));
function reliefGeo(fn, u0, u1, v0, v1, n){ const nu = n, nv = Math.round(n * (v1 - v0) / (u1 - u0)), pos = [], col = [], H = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){ const u = u0 + (u1 - u0) * i / nu, v = v0 + (v1 - v0) * j / nv, h = fn(u, v); H.push(h);
    pos.push(u, v, h > 0 ? h : -0.06); const c = 0.3 + 0.7 * Math.min(1, h / 0.1); col.push(c, c * 0.97, c * 0.92); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){ const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    if (H[a] > 0 || H[b] > 0 || H[c] > 0) idx.push(a, b, c); if (H[b] > 0 || H[d] > 0 || H[c] > 0) idx.push(b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g; }
const cornerGeo = reliefGeo(cornerH, 0, 2.2, 0, 2.2, 200), midGeo = reliefGeo(midH, -1.8, 1.8, 0, 1.0, 260);
const carveMat = new THREE.MeshPhysicalMaterial({ color:new THREE.Color('#e0b25e'), vertexColors:true, metalness:1.0, roughness:0.26, clearcoat:0.1, clearcoatRoughness:0.4, side:THREE.DoubleSide });
// the stretcher: four wooden bars behind the canvas, seen inside the hole once it opens
const woodTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#9a7650'; g.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 90; i++){ g.strokeStyle = `rgba(${70 + Math.random() * 40},${48 + Math.random() * 25},${28 + Math.random() * 15},${0.18 + Math.random() * 0.25})`; g.lineWidth = 0.5 + Math.random() * 1.5;
    g.beginPath(); const y = Math.random() * 64; g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + i) * 3); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const woodMat = new THREE.MeshStandardMaterial({ map:woodTex, roughness:0.85, metalness:0.0 });
const rabbetMat = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uAp:U.uAp, uS:U.uS },
  vertexShader:'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader:'uniform vec2 uAp; uniform float uS; varying vec2 vP; void main(){ vec2 e = uAp - abs(vP); float d = min(e.x, e.y); gl_FragColor = vec4(0.0, 0.0, 0.0, 0.55 * exp(-max(d, 0.0) / (uS * 0.25))); }' });


/* ---------- the chips: flakes of paint and ground knocked into the hall by the blow, tumbling as they fall ---------- */
const chipMat = new THREE.ShaderMaterial({ uniforms:{ ...U, uChip:{ value:0 } }, side:THREE.DoubleSide,
  vertexShader:`
    attribute vec2 aO, aC; attribute vec3 aV, aAx; attribute float aSp;
    uniform vec2 uF; uniform float uS, uChip; varying vec2 vO; varying vec3 vN;
    vec3 rot(vec3 p, vec3 k, float a){ return p * cos(a) + cross(k, p) * sin(a) + k * dot(k, p) * (1.0 - cos(a)); }
    void main(){ float t = uChip; vec3 k = normalize(aAx); float a = aSp * t * 9.0;
      vec3 c = rot(vec3(aC * uS, 0.0), k, a); vN = rot(vec3(0.0, 0.0, 1.0), k, a); vO = uF + aO * uS;
      vec3 p = vec3(vO, -0.002) + aV * uS * t + vec3(0.0, -1.6, 0.0) * uS * t * t + c;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  fragmentShader:`
    uniform sampler2D uTex; uniform vec2 uAp, uFoc, uCrop; uniform float uImg; uniform vec3 uKey; varying vec2 vO; varying vec3 vN;
    vec2 paintUV(vec2 P){ vec2 c = P / (2.0 * uAp) + 0.5; float sx = (uAp.x / uAp.y) / uImg; vec2 t = c - 0.5;
      if (sx > 1.0) t.y /= sx; else t.x *= sx; t += 0.5; if (sx < 1.0) t.x += clamp(uCrop.x, sx * 0.5, 1.0 - sx * 0.5) - 0.5; else t.y += clamp(uCrop.y, 0.5 / sx, 1.0 - 0.5 / sx) - 0.5; return t; }
    void main(){ vec3 N = normalize(gl_FrontFacing ? vN : -vN); float dif = max(dot(N, uKey), 0.0);
      vec3 c = gl_FrontFacing ? texture2D(uTex, paintUV(vO)).rgb : vec3(0.9, 0.87, 0.8);
      gl_FragColor = vec4(c * (0.3 + 0.85 * dif), 1.0);
      #include <colorspace_fragment>
    }` });
const chips = (() => { let sd = 91; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, NC = 70, O = [], C = [], V = [], AX = [], SP = [];
  for (let i = 0; i < NC; i++){ const a = r() * Math.PI * 2, rr = 0.02 + r() * 0.07, o = [Math.cos(a) * rr, Math.sin(a) * rr], sz = 0.004 + Math.pow(r(), 2) * 0.014;
    const v = [Math.cos(a) * (0.25 + r() * 0.9), Math.sin(a) * (0.25 + r() * 0.9) + 0.35, -(0.4 + r() * 1.4)], ax = [r() - 0.5, r() - 0.5, r() - 0.5], sp = 0.6 + r() * 1.6;
    const b0 = r() * 6.28; for (let j = 0; j < 3; j++){ const bb = b0 + j * 2.09 + (r() - 0.5) * 0.9, l = sz * (0.6 + r() * 0.7);
      O.push(...o); C.push(Math.cos(bb) * l, Math.sin(bb) * l); V.push(...v); AX.push(...ax); SP.push(sp); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NC * 9), 3));
  g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('aV', new THREE.Float32BufferAttribute(V, 3));
  g.setAttribute('aAx', new THREE.Float32BufferAttribute(AX, 3)); g.setAttribute('aSp', new THREE.Float32BufferAttribute(SP, 1));
  const m = new THREE.Mesh(g, chipMat); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();

/* ---------- the title: LUMIÈRE cut in pale limestone, standing a hand's width in front of the canvas ---------- */
// it rises into place on load, shudders when the blow lands, and flies off the top of the shot as the camera dives
const stoneTex = (() => { const W = 512, H = 512; let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, nn = new Float32Array(64 * 64).map(() => r());
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, f = t => t * t * (3 - 2 * t), N = (a, b) => nn[((b & 63) * 64) + (a & 63)];
    return N(xi, yi) + (N(xi + 1, yi) - N(xi, yi)) * f(fx) + (N(xi, yi + 1) - N(xi, yi)) * f(fy) + (N(xi, yi) - N(xi + 1, yi) - N(xi, yi + 1) + N(xi + 1, yi + 1)) * f(fx) * f(fy); };
  const fb = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.25 + vn(x * 4.3, y * 4.3) * 0.125 + vn(x * 8.7, y * 8.7) * 0.0625;
  const hgt = new Float32Array(W * H), col = new ImageData(W, H), nrm = new ImageData(W, H), pits = [];
  for (let i = 0; i < 60; i++) pits.push([r() * W, r() * H, 0.5 + Math.pow(r(), 4) * 2.2]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const u = x / W * 8, v = y / H * 8;
    const band = 0.5 + 0.5 * Math.sin(v * 2.4 + fb(u * 0.6, v * 0.6) * 4.0);   // the bedding of the stone
    hgt[y * W + x] = fb(u * 2, v * 2) * 0.45 + fb(u * 9, v * 9) * 0.18 + band * 0.2; }
  for (const [px, py, pr] of pits) for (let y = Math.max(0, Math.floor(py - pr)); y < Math.min(H, py + pr); y++) for (let x = Math.max(0, Math.floor(px - pr)); x < Math.min(W, px + pr); x++){ const d = Math.hypot(x - px, y - py) / pr; if (d < 1) hgt[y * W + x] -= 0.16 * (1 - d * d); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const i = y * W + x, h0 = hgt[i], hx = hgt[y * W + (x + 1) % W] - hgt[y * W + (x - 1 + W) % W], hy = hgt[((y + 1) % H) * W + x] - hgt[((y - 1 + H) % H) * W + x];
    const l = Math.hypot(hx * 4, hy * 4, 1); nrm.data[i * 4] = (-hx * 4 / l * 0.5 + 0.5) * 255; nrm.data[i * 4 + 1] = (-hy * 4 / l * 0.5 + 0.5) * 255; nrm.data[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nrm.data[i * 4 + 3] = 255;
    const mo = fb(x / W * 3 + 7, y / H * 3), vein = Math.pow(1 - Math.min(1, Math.abs(Math.sin((x / W * 5 + y / H * 2.2) * Math.PI + fb(x / W * 4, y / H * 4) * 5)) * 6), 3), k = 0.92 + 0.08 * h0 - 0.1 * vein, wc = mo - 0.5;   // white stone, faint grey veins
    col.data[i * 4] = Math.min(255, (246 + wc * 8) * k); col.data[i * 4 + 1] = Math.min(255, (244 + wc * 6) * k); col.data[i * 4 + 2] = Math.min(255, (238 + wc * 2) * k); col.data[i * 4 + 3] = 255; }
  const mk = (d, srgb) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(0.3, 0.3); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map:mk(col, true), normal:mk(nrm) }; })();
const stoneMat = new THREE.MeshPhysicalMaterial({ color:0xffffff, map:stoneTex.map, normalMap:stoneTex.normal, normalScale:new THREE.Vector2(0.55, 0.55), roughness:0.55, metalness:0, envMapIntensity:0.75 });
stoneMat.onBeforeCompile = sh => {   // light falls from above: each letter a little darker toward its foot, and its sides darker still
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;')
    .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(0.74, 1.04, smoothstep(-0.02, 0.78, vOP.y)) * mix(0.82, 1.0, smoothstep(0.0, 0.4, vOP.z));'); };
// the shadow: each letter's mesh flattened onto the canvas along the lamp's direction, ten jittered copies for a soft edge,
// and only where the canvas still is (stencil), so it never darkens the hall through the hole
const SH_PZ = { value:0.0015 }, SH_N = 10, shadowMat = i => new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uPZ:SH_PZ, uL:{ value:KEY }, uJ:{ value:new THREE.Vector2(Math.cos(i * 2.4) * Math.sqrt((i + 0.5) / SH_N), Math.sin(i * 2.4) * Math.sqrt((i + 0.5) / SH_N)) }, uA:{ value:0.09 } },
  vertexShader:'uniform vec3 uL; uniform vec2 uJ; uniform float uPZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float t = max(w.z - uPZ, 0.0) / uL.z; vec3 p = w.xyz - uL * t; p.xy += uJ * t * 0.35; p.z = uPZ; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
  fragmentShader:'uniform float uA; void main(){ gl_FragColor = vec4(0.04, 0.025, 0.02, uA); }',
  stencilWrite:true, stencilRef:1, stencilFunc:THREE.EqualStencilFunc, stencilFail:THREE.KeepStencilOp, stencilZFail:THREE.KeepStencilOp, stencilZPass:THREE.KeepStencilOp });
const SHM = Array.from({ length:SH_N }, (_, i) => shadowMat(i));
const title = { group:new THREE.Group(), letters:[], width:1, capH:0.7, t0:0, ready:false };
scene.add(title.group); title.group.visible = false;   /* no LUMIÈRE lettering on the wall: the painting alone */
new FontLoader().load('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/fonts/optimer_bold.typeface.json', font => {
  const TXT = 'LUMIÈRE', res = font.data.resolution, opt = { font, size:1, depth:0.42, curveSegments:8, bevelEnabled:true, bevelThickness:0.06, bevelSize:0.04, bevelSegments:2 };
  let x = 0; const track = 0.16;
  for (const ch of TXT){
    let g, adv;
    if (font.data.glyphs[ch]){ g = new TextGeometry(ch, opt); adv = font.data.glyphs[ch].ha / res; }
    else {   // no È in the face: an E with a grave accent cut from the same stone
      const base = ch === 'È' ? 'E' : ch; g = new TextGeometry(base, opt); adv = font.data.glyphs[base].ha / res;
      const sh = new THREE.Shape(); sh.moveTo(0.36, 0.86); sh.lineTo(0.54, 0.86); sh.lineTo(0.38, 1.04); sh.lineTo(0.14, 1.04); sh.closePath();   // grave: high on the left, down to the right
      const ag = new THREE.ExtrudeGeometry(sh, { depth:0.42, bevelEnabled:true, bevelThickness:0.06, bevelSize:0.03, bevelSegments:2, curveSegments:4 });
      const parts = [g.toNonIndexed(), ag.toNonIndexed()]; parts.forEach(p => { p.deleteAttribute('uv'); });
      const merged = new THREE.BufferGeometry(); const pos = [], nor = [];
      parts.forEach(p => { pos.push(...p.attributes.position.array); nor.push(...p.attributes.normal.array); });
      merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const uv = []; for (let i = 0; i < pos.length; i += 3){ const nz = Math.abs(nor[i + 2]) > 0.5; uv.push(nz ? pos[i] : pos[i] + pos[i + 2], nz ? pos[i + 1] : pos[i + 1]); }
      merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g = merged; }
    g.computeBoundingBox(); const m = new THREE.Mesh(g, stoneMat); const L = new THREE.Group(); L.add(m);
    SHM.forEach(sm => { const s2 = new THREE.Mesh(g, sm); s2.renderOrder = 5; s2.frustumCulled = false; L.add(s2); });
    L.userData = { x, w:adv }; title.letters.push(L); title.group.add(L); x += adv + track; }
  title.width = x - track; title.letters.forEach(L => L.position.x = L.userData.x - title.width / 2);
  title.ready = true; title.t0 = performance.now(); layoutTitle();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduce) title.t0 = -1e9;
  const intro = () => { lastU = NaN; NS.__toile(NS.__toileU ?? 0); if (performance.now() - title.t0 < 2600) requestAnimationFrame(intro); }; requestAnimationFrame(intro);
});
function layoutTitle(){
  if (!title.ready) return; const L = A.titleLay(title.width);
  title.group.scale.set(L.sc, L.sc, L.sc * 0.6); title.group.position.set(0, L.y, A.WZ + 0.003);   // lettering fixed to the wall under the painting
}

/* ---------- the wall the painting hangs on: dark limewash, the picture lamp's pool, the frame's shadow ---------- */
const wallMat = new THREE.ShaderMaterial({ uniforms:{ uFh:{ value:new THREE.Vector2(1, 1) }, uSP:{ value:1 }, uSlide:{ value:0 }, uHole:{ value:0 } },
  vertexShader:'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader:`
    uniform vec2 uFh; uniform float uSP, uSlide, uHole; varying vec2 vP;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.03; a *= 0.5; } return s; }
    float box(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
    void main(){
      vec2 P = vP; float k = uFh.y;
      vec2 Q = P / k;                                                                                       // a painted gallery wall: one deep colour, a fine grain, a breath of unevenness
      vec3 alb = vec3(0.085, 0.058, 0.05) * (0.95 + 0.08 * fbm(Q * 2.0) + 0.06 * fbm(Q * 18.0) + 0.05 * (n(Q * 140.0) - 0.5));
      if (uHole > 0.5 && box(P, uFh - 0.002) < 0.0) discard;                                                // behind the torn canvas: the hall
      float pool = 0.0, sh = 1.0;
      for (int i = -2; i <= 2; i++){ vec2 R = P - vec2(float(i) * uSP + uSlide, 0.0);
        float lx = R.x / (uFh.x * 1.1), ab = R.y - uFh.y;                                                    // each picture lamp's pool
        pool += exp(-lx * lx * 2.2) * (ab > 0.0 ? exp(-ab / (k * 0.16)) : exp(ab / (k * 1.6)));
        sh *= 1.0 - 0.62 * (1.0 - smoothstep(-0.02 * k, 0.2 * k, box(R - vec2(0.045, -0.08) * k, uFh)));    // each frame's shadow, down and right
        sh *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.035 * k, box(R, uFh))); }                                // and its contact shade
      float fill = 0.32 + 0.18 * clamp(0.5 - P.x / (k * 8.0) + P.y / (k * 6.0), 0.0, 1.0);                // gallery light from the upper left
      vec3 col = alb * (fill + 5.5 * pool + 0.8 * exp(-pow(length(P / vec2(uFh.x * 1.6, k * 1.5)), 2.0))) * sh;
      col *= 1.0 - 0.6 * smoothstep(1.1, 3.2, length(P / vec2(uFh.x * 1.25, k * 1.1)));                          // the room falls away into the dark
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, stencilWrite:true, stencilRef:1, stencilFunc:THREE.AlwaysStencilFunc, stencilZPass:THREE.ReplaceStencilOp });
const brass = new THREE.MeshStandardMaterial({ color:'#b8925a', metalness:1, roughness:0.32 });
const lampGlow = new THREE.MeshBasicMaterial({ color:new THREE.Color('#ffe6bf').multiplyScalar(2.2) });
let wall = null, lamp = null; const spot = new THREE.SpotLight('#ffe2b8', 0, 0, 0.95, 0.85, 2);
const rig = new THREE.Group(); scene.add(rig); rig.add(spot, spot.target);
let slide = 0, SP = 1, sliding = false;
const sideMats = new Map(), sideMat = pi => { if (!sideMats.has(pi)) sideMats.set(pi, new THREE.ShaderMaterial({
    uniforms:{ ...U, uTex:{ value:PAINTS[pi].tex }, uFoc:{ value:new THREE.Vector2(...PAINTS[pi].foc) }, uBurst:{ value:0 }, uDent:{ value:0 }, uDentK:{ value:0 }, uCrk:{ value:0 }, uGap:{ value:0 }, uPre:{ value:0 } },
    vertexShader:canvasMat.vertexShader, fragmentShader:canvasMat.fragmentShader.replace('if (flapAt(P) != k) discard;', ''), side:THREE.DoubleSide,
    stencilWrite:true, stencilRef:1, stencilFunc:THREE.AlwaysStencilFunc, stencilZPass:THREE.ReplaceStencilOp })); return sideMats.get(pi); };
const slots = [-2, -1, 1, 2].map(k => { const g = new THREE.Group(); scene.add(g); return { k, g }; });
function buildSlots(){ const { aw, ah } = A, plane = new THREE.PlaneGeometry(2 * aw * 1.03, 2 * ah * 1.03);
  slots.forEach(sl => { sl.g.traverse(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.geometry.dispose(); }); sl.g.clear();
    const m = new THREE.Mesh(plane, sideMat((cur + sl.k + 30) % PAINTS.length)); sl.g.add(m, frameGroup.clone(), lamp.clone()); });
  placeSlots(); }
function placeSlots(){ rig.position.x = slide; slots.forEach(sl => sl.g.position.x = sl.k * SP + slide); wallMat.uniforms.uSlide.value = slide; wallMat.uniforms.uSP.value = SP; }

let canvasMesh = null, frameGroup = null, stretcher = null, rabbet = null, A = { aw:1, ah:1, fw:0.05, S:0.2, lmax:new Array(NR).fill(1) };
function build(){
  const W = innerWidth, H = innerHeight, asp = W / H;
  camera.aspect = asp; camera.updateProjectionMatrix();
  const hh = D * Math.tan(THREE.MathUtils.degToRad(FOV / 2)), hw = hh * asp;
  const fw = Math.max(0.03, 0.16 * Math.min(hw, hh) * (asp < 1 ? 0.72 : 1)), ia = PAINTS[cur].asp;   // the frame fits the screen at D, cut to the picture's proportions
  let aw = hw - fw, ah = hh - fw;   /* the opening keeps the screen's shape: the picture is cropped around its focus to fill the view */
  const S = Math.min(aw, ah), sw = 0.11 * S;   // stretcher bars sw wide
  A = { aw, ah, fw, S, sw, lmax:[] };
  U.uAp.value.set(aw, ah); U.uS.value = S; U.uImg.value = ia;
  const sx = (aw / ah) / ia; let fx = FOCUS.x, fy = FOCUS.y;
  const C = PAINTS[cur].crop || [0.5, 0.5]; U.uCrop.value.set(C[0], C[1]);
  if (sx > 1){ const cy = Math.min(1 - 0.5 / sx, Math.max(0.5 / sx, C[1])); fy = (FOCUS.y - cy) * sx + 0.5; } else { const cx = Math.min(1 - sx / 2, Math.max(sx / 2, C[0])); fx = (FOCUS.x - cx) / sx + 0.5; }
  fx = Math.min(0.78, Math.max(0.22, fx)); fy = Math.min(asp < 1 ? 0.5 : 0.78, Math.max(0.22, fy));   /* the blow always lands on screen (on a phone, below the faces) */
  const F = new THREE.Vector2((fx - 0.5) * 2 * aw, (fy - 0.5) * 2 * ah); U.uF.value.copy(F);
  U.uRd.value = 0.75 * S; U.uR.value = 0.012 * S; U.uR0.value = 0.045 * S;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => U.uCorner.value[i].set(a * (aw - sw), b * (ah - sw)));
  // the tears stop where the canvas meets the stretcher bars
  TEAR.ang.forEach(a => { const dx = Math.cos(a), dy = Math.sin(a), ex = aw - sw, ey = ah - sw; let t = 1e9;
    if (dx > 1e-6) t = Math.min(t, (ex - F.x) / dx); if (dx < -1e-6) t = Math.min(t, (-ex - F.x) / dx); if (dy > 1e-6) t = Math.min(t, (ey - F.y) / dy); if (dy < -1e-6) t = Math.min(t, (-ey - F.y) / dy); A.lmax.push(t); });
  // the canvas: a fine grid; a triangle that straddles a tear is kept by both flaps, and the shader trims each to its own side
  if (canvasMesh){ rig.remove(canvasMesh); canvasMesh.geometry.dispose(); }
  const flapOf = (x, y) => { const r = Math.max(Math.hypot(x - F.x, y - F.y), 1e-5), a = Math.atan2(y - F.y, x - F.x); let ni = 0, best = 9, bd = 0;
    TEAR.ang.forEach((t, i) => { const dd = Math.atan2(Math.sin(a - t), Math.cos(a - t)); if (Math.abs(dd) < best){ best = Math.abs(dd); bd = dd; ni = i; } });
    let a2 = TEAR.ang[ni] + bd - wobJS(r, ni, S) * S / r; a2 = Math.atan2(Math.sin(a2), Math.cos(a2)); let k = NR - 1; for (let i = 0; i < NR; i++) if (a2 >= TEAR.ang[i]) k = i; if (a2 < TEAR.ang[0]) k = NR - 1; return k; };
  const nx = Math.round(asp >= 1 ? 240 : 140), ny = Math.max(60, Math.round(nx * ah / aw)), x0 = -aw * 1.03, x1 = aw * 1.03, y0 = -ah * 1.03, y1 = ah * 1.03;
  const P = [], FL = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
    const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx, ya = y0 + (y1 - y0) * j / ny, yb = y0 + (y1 - y0) * (j + 1) / ny;
    [[[xa, ya], [xb, ya], [xb, yb]], [[xa, ya], [xb, yb], [xa, yb]]].forEach(tri => { const ks = new Set(); tri.forEach(([x, y]) => ks.add(flapOf(x, y)));
      ks.add(flapOf((tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][1] + tri[1][1] + tri[2][1]) / 3));
      ks.forEach(k => tri.forEach(([x, y]) => { P.push(x, y, 0); FL.push(k); })); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlap', new THREE.Float32BufferAttribute(FL, 1));
  canvasMesh = new THREE.Mesh(g, canvasMat); canvasMesh.frustumCulled = false; rig.add(canvasMesh);
  // frame, shells, stretcher
  if (frameGroup){ rig.remove(frameGroup); frameGroup.traverse(o => { if (o.geometry && o.geometry !== cornerGeo && o.geometry !== midGeo) o.geometry.dispose(); }); }
  frameGroup = new THREE.Group(); frameGroup.position.z = 0.003; rig.add(frameGroup);
  frameGroup.add(new THREE.Mesh(frameGeo(aw, ah, fw), goldMat));
  const z0 = 0.26 * fw;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const m = new THREE.Mesh(cornerGeo, carveMat); m.scale.set(-a * fw, -b * fw, fw); m.position.set(a * (aw + fw), b * (ah + fw), z0); frameGroup.add(m); });
  if (asp >= 1) [1, -1].forEach(b => { const m = new THREE.Mesh(midGeo, carveMat); m.scale.set(fw, -b * fw, fw); m.position.set(0, b * (ah + fw), z0); frameGroup.add(m); });
  if (stretcher){ rig.remove(stretcher); stretcher.traverse(o => o.geometry && o.geometry.dispose()); }
  stretcher = new THREE.Group(); rig.add(stretcher); const depth = 0.12 * S;
  const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), woodMat); m.position.set(x, y, -depth / 2 - 0.0015); stretcher.add(m); };
  bar(2 * aw + 0.02, sw + 0.01, 0, ah - sw / 2 + 0.005); bar(2 * aw + 0.02, sw + 0.01, 0, -(ah - sw / 2 + 0.005)); bar(sw + 0.01, 2 * ah, aw - sw / 2 + 0.005, 0); bar(sw + 0.01, 2 * ah, -(aw - sw / 2 + 0.005), 0);
  if (!rabbet){ rabbet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rabbetMat); rig.add(rabbet); }
  rabbet.scale.set(aw * 2.06, ah * 2.06, 1); rabbet.position.z = -depth - 0.004;
  // the wall, with the frame's opening cut out of it (behind the canvas is the hall, not plaster)
  const FX = aw + fw, FY = ah + fw, WZ = 0.003 - 0.74 * fw, por = asp < 1; A.WZ = WZ;
  if (wall){ scene.remove(wall); wall.geometry.dispose(); }
  wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), wallMat); wall.position.z = WZ; wall.frustumCulled = false; scene.add(wall); wallMat.uniforms.uFh.value.set(FX, FY);
  // the picture lamp: a brass hood on two arms over the top of the frame
  if (lamp){ rig.remove(lamp); lamp.traverse(o => o.geometry && o.geometry.dispose()); }
  lamp = new THREE.Group(); rig.add(lamp); lamp.visible = false; const ll = FX * (por ? 0.9 : 0.62), hy = FY + 0.05 * FY, hz = 0.075 * FY;
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * FY, 0.05 * FY, ll, 40, 1, false, Math.PI * 0.1, Math.PI * 1.3), brass); hood.material.side = THREE.DoubleSide; hood.rotation.z = Math.PI / 2; hood.rotation.x = Math.PI * 0.35; hood.position.set(0, hy, hz); lamp.add(hood);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(ll * 0.96, 0.006 * FY, 0.03 * FY), lampGlow); glow.position.set(0, hy - 0.034 * FY, hz + 0.006 * FY); lamp.add(glow);
  [-1, 1].forEach(sd => { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * FY, 0.006 * FY, 1, 10), brass); const p0 = new THREE.Vector3(sd * ll * 0.32, FY + 0.16 * FY, WZ), p1 = new THREE.Vector3(sd * ll * 0.32, hy, hz);
    a.scale.y = p0.distanceTo(p1); a.position.copy(p0).add(p1).multiplyScalar(0.5); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); lamp.add(a);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * FY, 0.022 * FY, 0.012 * FY, 24), brass); plate.rotation.x = Math.PI / 2; plate.position.copy(p0); lamp.add(plate); });
  spot.position.set(0, hy, hz + 0.02 * FY); spot.target.position.set(0, FY * 0.1, 0); spot.intensity = 1.6 * FY * FY / 0.07; spot.angle = 1.05;
  // the lettering under the painting, and where the camera starts: far enough back to see lamp, painting and name on the wall
  const TW = por ? 2 * FX : 2 * Math.max(FX, 0.8 * hw) * 1.06;   /* on a phone the name stays within the frame's width, never cut at the walk-up */ A.titleLay = tw => { const sc = TW / tw, capH = sc * 0.72; return { sc, capH, y:-FY - FY * 0.07 - capH * 1.47 }; };   // the È's accent rises 0.45 cap above the letters
  const tl = A.titleLay(title.ready ? title.width : 6.3), top = hy + 0.06 * FY, bot = tl.y - 0.85 * tl.capH, t15 = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  A.zEnd = 0.995 * Math.min(aw / (t15 * asp), ah / t15);
  { const ia2 = PAINTS[cur].asp, hv = 0.995 * Math.min(ah, aw / asp);   // how much of the picture the full view shows (for a matching hand-over)
    NS.__toileFrac = (aw / ah) / ia2 > 1 ? [hv * asp / aw, hv * ia2 / aw] : [hv * asp / (ah * ia2), hv / ah]; } A.cam0 = { y:0, z:A.zEnd * 1.07 };   /* the canvas fills the screen edge to edge */
  SP = 1e4;   // no neighbours on the wall any more: one painting, one lamp
  SH_PZ.value = WZ + 0.0008;
  buildSlots();
  if (typeof layoutTitle === 'function') layoutTitle();
  const dpr = Math.min(devicePixelRatio, 1.75); renderer.setSize(W, H, false); U.uRes.value.set(W * dpr, H * dpr);
}
build();
addEventListener('resize', () => { build(); lastU = NaN; if (NS.__toileU !== undefined) NS.__toile(NS.__toileU); });

/* ---------- the timeline ---------- */
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
let lastU = NaN;
const T0 = 0.06;   // the walk up to the painting
NS.__toile = U0 => {
  NS.__toileU = U0;
  const gone = U0 > 0.25 + T0 || U0 < (BACK ? -1.01 : -0.5), u = U0 - T0, w = sm(U0 / T0), we = w * w * (3 - 2 * w);
  wallMat.uniforms.uHole.value = U0 > 0.004 && !sliding ? 1 : 0; slots.forEach(sl => sl.g.visible = false);
  canvas.style.visibility = gone ? 'hidden' : 'visible';
  if (gone || !ready.tex || Math.abs(U0 - lastU) < 1e-5) return; lastU = U0;
  const S = A.S;
  // the blow: the canvas is driven in to a cone, deeper and deeper, until it gives
  const punch = sm((u - 0.012) / 0.052), burst = u >= 0.066;
  U.uPre.value = 0;
  U.uDent.value = burst ? 0.3 * S * (1 - 0.55 * sm((u - 0.07) / 0.09)) : 0.34 * S * Math.pow(punch, 1.3);
  U.uDentK.value = burst ? 1 - 0.7 * sm((u - 0.07) / 0.09) : Math.pow(punch, 1.2);
  U.uCrk.value = burst ? 1 : clamp((punch - 0.55) / 0.45, 0, 1);
  U.uBurst.value = burst ? 1 : 0;
  // the tears: a sharp first split, then they run out to the stretcher while the flaps fold back past the vertical
  const rip = burst ? 1 - Math.pow(1 - clamp((u - 0.066) / 0.012, 0, 1), 3) : 0, run = clamp((u - 0.072) / 0.07, 0, 1);
  const L = (0.34 * rip + 0.4 * sm(run)) * S;   // the star splits out at once, runs a little further, and stops well short of the bars
  TEAR.ang.forEach((a, i) => { const l = Math.min(L * TEAR.len[i], A.lmax[i]); U.uTip.value[i].set(U.uF.value.x + Math.cos(a) * l, U.uF.value.y + Math.sin(a) * l);
    U.uFold.value[i] = (0.3 * rip + 0.62 * sm(run)) * TEAR.fold[i]; });
  U.uGap.value = burst ? (0.013 * rip * (1 - 0.35 * sm(run)) + 0.006 * sm(run)) * S : 0;   // the tension lets go: the slits gape
  U.uTitle.value = 0;
  const tc = burst ? (u - 0.066) / 0.07 : 0; chips.visible = burst && tc < 2.2; chipMat.uniforms.uChip.value = tc;
  // a small jolt as the blow lands (a few pixels, never a flash), then the camera steps through the frame
  const jolt = Math.sin(clamp((u - 0.06) / 0.012, 0, 1) * Math.PI) * 0.002;
  const through = Math.pow(sm((u - 0.1) / 0.145), 1.25), aim = sm(through * 1.6);   // the camera dives at the hole, not the hole at the camera
  const cx = U.uF.value.x * 0.85 * aim, cy = U.uF.value.y * 0.85 * aim - jolt * 0.4;
  const cy0 = A.cam0.y * (1 - we), cz = (A.cam0.z + (A.zEnd - A.cam0.z) * we) * (BACK && U0 < 0 ? 1 + 1.6 * sm(-U0) : 1);   // ?back: step away until the painting hangs whole on its wall   // from across the room to the painting filling the view
  camera.position.set(cx, cy + cy0, cz - through * (D + 0.3) - jolt);
  camera.lookAt(cx, cy + cy0, -5);
  // the letters: rise into place one by one (load), shudder at the blow (scroll)
  if (title.ready){ const now = performance.now();
    title.letters.forEach((L, i) => { const k = clamp((now - title.t0 - 250 - i * 110) / 1100, 0, 1), e = 1 - Math.pow(1 - k, 3);
      const q = clamp((u - 0.064) / 0.035, 0, 1), shake = Math.sin(q * Math.PI * 4) * (1 - q) * (q > 0 ? 1 : 0);
      L.position.y = -(1 - e) * 1.3; L.position.z = 0; L.rotation.x = (1 - e) * 0.9; L.rotation.z = shake * 0.035 * (i % 2 ? 1 : -1);
      L.visible = k > 0; }); }
  renderer.render(scene, camera);
};

/* ---------- the carousel: slide the wall to bring another painting to the middle ---------- */
function setPainting(){ FOCUS.set(...PAINTS[cur].foc); U.uTex.value = PAINTS[cur].tex; U.uFoc.value.copy(FOCUS); build(); lastU = NaN; NS.__toile(NS.__toileU ?? 0);
  if (NS.__toileOnChange) NS.__toileOnChange(cur, PAINTS[cur].name, PAINTS.length); }
NS.__toilePaints = PAINTS.map(p => p.name); NS.__toileCur = () => cur;
NS.__toileSet = i => { if (i === cur || !(i >= 0 && i < PAINTS.length)) return; cur = i; setPainting(); };
// the lettering rises again each time the painting comes into view
NS.__toileIntro = () => { if (!title.ready) return; title.t0 = performance.now(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) title.t0 = -1e9;
  const go = () => { lastU = NaN; NS.__toile(NS.__toileU ?? 0); if (performance.now() - title.t0 < 2600) requestAnimationFrame(go); }; requestAnimationFrame(go); };
NS.__toileNav = dir => {
  if (sliding || (NS.__toileU ?? 0) > 0.004 || !ready.tex) return false;
  sliding = true; const t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 950;
  const step = () => { const t = clamp((performance.now() - t0) / dur, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    slide = -dir * SP * e; placeSlots(); lastU = NaN; NS.__toile(NS.__toileU ?? 0);
    if (t < 1) requestAnimationFrame(step); else { cur = (cur + dir + PAINTS.length) % PAINTS.length; slide = 0; sliding = false; setPainting(); } };
  requestAnimationFrame(step); return true; };
