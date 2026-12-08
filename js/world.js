// One continuous 3D world. The camera flies through it as the page scrolls.
// Stations: gift box → "Hi" bubble (morphs into a photo) → floating polaroids
// → photo tunnel → cake with 29 balloons → dreamy heart field → particle finale.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { buildCake, buildBalloons } from './cake.js';

const FONT_URL = 'https://unpkg.com/three@0.160.0/examples/fonts/helvetiker_bold.typeface.json';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const rand = (a, b) => a + Math.random() * (b - a);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PAL = [0xf06ba0, 0x9b6bd6, 0xf7a8c6, 0xc9b5ef, 0xe8b860];

const HI_Z = -26, FR_Z = -50, TUN_A = -62, TUN_B = -122, CAKE_Z = -150, FIN_Z = -236;

// camera path: p = section index + progress inside that section
const KEYS = [
  { p: 0, pos: V(0, 1.5, 9.2), look: V(0, 0.55, 0) },
  { p: 0.34, pos: V(0, 1.35, 7.4), look: V(0, 0.5, 0) }, // slow push-in while cupid's arrow flies
  { p: 0.55, pos: V(0, 3.6, 1.2), look: V(0, 0.4, -14) },
  { p: 1.0, pos: V(0, 0.2, -17.5), look: V(0, 0, HI_Z) },
  { p: 1.62, pos: V(0, 0, -19.4), look: V(0, 0, HI_Z) },
  { p: 2.0, pos: V(0, 0.3, -41.5), look: V(0, 0, FR_Z) },
  { p: 2.62, pos: V(0.7, 0.1, -43.6), look: V(0, 0, FR_Z) },
  { p: 3.0, pos: V(0, 0, -54), look: V(0, 0, -70) },
  { p: 3.9, pos: V(0, 0, -123), look: V(0, 0, -145) },
  { p: 4.0, pos: V(0, 2.0, -137.2), look: V(0, 0.75, CAKE_Z) },
  { p: 4.65, pos: V(0.5, 1.7, -138.4), look: V(0, 0.75, CAKE_Z) },
  { p: 5.0, pos: V(0, 0, -163), look: V(0, 0, -186) },
  { p: 7.6, pos: V(0, 0, -203), look: V(0, 0, -226) },
  { p: 8.0, pos: V(0, 0, -215), look: V(0, 0, FIN_Z) },
  { p: 8.7, pos: V(0, 0, -219), look: V(0, 0, FIN_Z) },
];

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function glowTexture(inner = 'rgba(255,230,190,1)', outer = 'rgba(255,170,210,0)') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function loadImage(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}
function heartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.6, bevelSegments: 5, curveSegments: 16 });
  g.center();
  g.rotateZ(Math.PI);
  g.scale(0.03, 0.03, 0.03);
  return g;
}

// ---------- morphing particles (used for the "Hi" photo + finale text) ----------
const MORPH_VS = /* glsl */`
  attribute vec3 aStart; attribute float aRand;
  uniform float uMix, uTime, uSize, uScale, uStart;
  uniform vec3 uTint;
  varying vec3 vColor;
  void main() {
    float m = clamp(uMix * 1.5 - aRand * 0.5, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(aStart * uStart, position, m);
    float s = sin(m * 3.14159);
    p.z += s * (aRand - 0.5) * 7.0;
    p.x += s * sin(aRand * 40.0 + uTime) * 0.7;
    p.y += s * cos(aRand * 31.0 + uTime) * 0.7;
    p += (1.0 - m) * vec3(sin(uTime * 0.7 + aRand * 20.0), cos(uTime * 0.6 + aRand * 17.0), 0.0) * 0.12;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uScale / -mv.z * mix(1.6, 1.0, m);
    vColor = mix(uTint, color, smoothstep(0.35, 0.9, m));
  }`;
const MORPH_FS = /* glsl */`
  uniform float uOpacity;
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.3, d) * uOpacity);
  }`;
function morphPoints(targets, starts, colors, size) {
  const n = targets.length / 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(targets, 3));
  geo.setAttribute('aStart', new THREE.BufferAttribute(starts, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const r = new Float32Array(n);
  for (let i = 0; i < n; i++) r[i] = Math.random();
  geo.setAttribute('aRand', new THREE.BufferAttribute(r, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: size }, uScale: { value: 800 }, uOpacity: { value: 0 }, uStart: { value: 1 }, uTint: { value: new THREE.Color(0xffd6ea) } },
    vertexShader: MORPH_VS, fragmentShader: MORPH_FS, vertexColors: true, transparent: true, depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

export function createWorld(canvas, { photos }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf6e4f2, 16, 46);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf3d9ff, 1.1));
  const key = new THREE.DirectionalLight(0xfff4ec, 1.6);
  key.position.set(4, 8, 6);
  scene.add(key);
  const tuneEnv = (root, v) => root.traverse((o) => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { if ('envMapIntensity' in m) m.envMapIntensity = v; });
  });
  const loader = new THREE.TextureLoader();
  const texCache = {};
  const tex = (src) => texCache[src] || (texCache[src] = new Promise((res) => loader.load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, () => res(null))));

  // ---------- ambient sparkles + floating hearts along the whole path ----------
  {
    const N = 1500, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      pos.set([rand(-15, 15), rand(-9, 9), rand(14, -250)], i * 3);
      c.setHex(PAL[i % PAL.length]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var sparkles = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.14, map: dotTexture(), vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
    scene.add(sparkles);
  }
  const HEARTS = 110;
  const hearts = new THREE.InstancedMesh(heartGeometry(), new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) }), HEARTS);
  const heartData = [];
  {
    const c = new THREE.Color();
    for (let i = 0; i < HEARTS; i++) {
      const z = rand(6, -250);
      const field = z < -158 && z > -228; // more hearts in the dream field
      const side = Math.random() < 0.5 ? -1 : 1;
      heartData.push({
        p: V(side * rand(field ? 2.6 : 3.4, 10), rand(-5, 5), z),
        r: V(rand(0, 6), rand(0, 6), rand(0, 6)), sp: rand(0.2, 0.7), s: rand(0.5, 1.4), ph: rand(0, 6),
      });
      hearts.setColorAt(i, c.setHex([0xf06ba0, 0xf7a8c6, 0x9b6bd6, 0xc9b5ef][i % 4]));
    }
  }
  scene.add(hearts);
  const dummy = new THREE.Object3D();

  // ---------- 1. gift box ----------
  const gift = new THREE.Group();
  const lid = new THREE.Group();
  const giftGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,236,200,1)', 'rgba(255,160,210,0)'), transparent: true, opacity: 0, depthWrite: false }));
  {
    const purple = new THREE.MeshPhysicalMaterial({ color: 0x7a3fc4, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.25, sheenColor: new THREE.Color(0xffc6ef) });
    const ribbon = new THREE.MeshPhysicalMaterial({ color: 0xf7a3c4, roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
    gift.add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.8, 2.2, 5, 0.1), purple));
    gift.add(new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.82, 0.38), ribbon));
    gift.add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.82, 2.24), ribbon));
    lid.position.y = 1.1;
    lid.add(new THREE.Mesh(new RoundedBoxGeometry(2.42, 0.42, 2.42, 5, 0.1), purple));
    lid.add(new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.44, 0.4), ribbon));
    lid.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.44, 2.46), ribbon));
    const loopG = new THREE.TorusGeometry(0.42, 0.13, 20, 48);
    [-1, 1].forEach((s) => {
      const loop = new THREE.Mesh(loopG, ribbon);
      loop.scale.set(1, 0.65, 0.6);
      loop.position.set(s * 0.44, 0.5, 0);
      loop.rotation.z = s * 0.4;
      lid.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.6, 0.05), ribbon);
      tail.position.set(s * 0.22, 0.12, 0.25);
      tail.rotation.set(-0.5, 0, s * 0.5);
      lid.add(tail);
    });
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 24), ribbon);
    knot.position.y = 0.38;
    lid.add(knot);
    gift.add(lid);
    giftGlow.position.y = 1.2;
    giftGlow.scale.setScalar(0.1);
    gift.add(giftGlow);
    gift.position.y = -0.9;
    tuneEnv(gift, 0.55);
    scene.add(gift);
  }
  let giftOpen = false;
  // burst particles from the box
  const BURST = 500;
  const burst = (() => {
    const pos = new Float32Array(BURST * 3), col = new Float32Array(BURST * 3), c = new THREE.Color();
    for (let i = 0; i < BURST; i++) { c.setHex(PAL[i % PAL.length]); col.set([c.r, c.g, c.b], i * 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.22, map: dotTexture(), vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
    p.userData.vel = new Float32Array(BURST * 3);
    p.userData.life = 0;
    p.frustumCulled = false;
    scene.add(p);
    return p;
  })();
  function fireBurst(at = null) {
    const pos = burst.geometry.attributes.position.array, vel = burst.userData.vel;
    for (let i = 0; i < BURST; i++) {
      if (at) { // radial pop (arrow hitting the heart)
        const d = tmpB.randomDirection(), sp = rand(1.5, 5);
        pos.set([at.x + d.x * 0.3, at.y + d.y * 0.3, at.z + d.z * 0.3], i * 3);
        vel.set([d.x * sp, d.y * sp + 2, d.z * sp], i * 3);
        continue;
      }
      pos.set([rand(-0.6, 0.6), 0.8, rand(-0.6, 0.6)], i * 3);
      const a = rand(0, Math.PI * 2), sp = rand(2, 7);
      vel.set([Math.cos(a) * sp * 0.6, rand(4, 11), Math.sin(a) * sp * 0.6 + 1.5], i * 3);
    }
    burst.geometry.attributes.position.needsUpdate = true;
    burst.userData.life = 3;
    burst.material.opacity = 1;
  }

  // ---------- 1b. cupid: a heart rises from the box, scrolling shoots an arrow through it ----------
  const tmpB = V(0, 0, 0);
  const cupid = new THREE.Group();
  cupid.visible = false;
  scene.add(cupid);
  const heartRoot = new THREE.Group(); // pulse / intro scale lives here
  const bigHeart = new THREE.Mesh(heartGeometry(), new THREE.MeshPhysicalMaterial({
    color: 0xd42a63, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.35, sheenColor: new THREE.Color(0xffc6dd),
    emissive: 0x8a0f3c, emissiveIntensity: 0.35,
  }));
  bigHeart.scale.setScalar(1.45);
  heartRoot.add(bigHeart);
  const heartGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,150,195,0.9)', 'rgba(255,120,180,0)'), transparent: true, opacity: 0.5, depthWrite: false }));
  heartGlow.scale.setScalar(2.6);
  heartGlow.position.z = -0.4;
  heartRoot.add(heartGlow);
  cupid.add(heartRoot);
  const arrow = new THREE.Group(); // points along +X, origin at shaft centre
  {
    const gold = new THREE.MeshPhysicalMaterial({ color: 0xf3c96b, metalness: 0.7, roughness: 0.25, clearcoat: 1, emissive: 0x6a4a10, emissiveIntensity: 0.35 });
    // shaft runs from the nock (x = -1.05) to the tip (x = 2.1), long enough to show through the heart
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.15, 12), gold);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.x = 0.525;
    arrow.add(shaft);
    // heart-shaped arrow tip, cupid style
    const head = new THREE.Mesh(heartGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xff2e6e, roughness: 0.2, clearcoat: 1, emissive: 0x8a0f3c, emissiveIntensity: 0.4 }));
    head.scale.setScalar(0.55);
    head.rotation.z = Math.PI / 2;
    head.position.x = 2.2;
    arrow.add(head);
    const fs = new THREE.Shape();
    fs.moveTo(0, 0); fs.lineTo(-0.42, 0); fs.lineTo(-0.56, 0.2); fs.lineTo(-0.12, 0.2); fs.lineTo(0, 0);
    const featherG = new THREE.ShapeGeometry(fs);
    const featherM = new THREE.MeshPhysicalMaterial({ color: 0xf7a8c6, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide });
    [0, 1, 2].forEach((k) => {
      const f = new THREE.Mesh(featherG, featherM);
      f.position.x = -0.68;
      f.rotation.x = (k * Math.PI * 2) / 3;
      arrow.add(f);
    });
    tuneEnv(arrow, 0.9);
    cupid.add(arrow);
  }
  tuneEnv(heartRoot, 0.7);
  const ARROW_DIR = V(1, -0.13, 0.32).normalize();
  const arrowQ = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), ARROW_DIR);
  const cupidState = { heartIn: 0, arrowIn: 0, hit: false, released: false, releaseT: 0, pulse: 0, shake: 0, far: 4.2, onHit: null, onRelease: null };
  const heartC = V(0, 0, 0), arrowEnd = V(0, 0, 0), rigO = V(0, 0, 0), launch = V(0, 0, 0), tmpV2 = V(0, 0, 0);
  const flyQ = new THREE.Quaternion();
  // fly-in bezier control points, relative to the aiming spot (the last point is the spot itself)
  const FLY = [V(9, 4.5, -20), V(7, 3.2, 3), V(-4, -0.6, 2.5)];

  // the little cupid. `rig` is in the arrow's frame (+X = towards the heart, arrow nock at x = -1.05);
  // `torso` sits inside it but is counter-rotated so he always stays upright.
  const rig = new THREE.Group();
  const torso = new THREE.Group();
  const UP = V(0, 1, 0), tmpL = V(0, 0, 0), tmpA = V(0, 0, 0), tmpC = V(0, 0, 0);
  const limb = (m, a, b) => {
    tmpL.subVectors(b, a);
    const len = tmpL.length() || 1e-3;
    m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, tmpL.divideScalar(len));
    m.scale.set(1, len, 1);
  };
  const BOW_R = 1.1, BOW_A = 1.0, BOW_GRIP = 0.5, DRAW = -1.0;
  const bowTip = V(BOW_GRIP - BOW_R + BOW_R * Math.cos(BOW_A), BOW_R * Math.sin(BOW_A), 0);
  const bowTipB = V(bowTip.x, -bowTip.y, 0);
  const stringPt = V(0, 0, 0);
  const cup = {};
  {
    const skin = new THREE.MeshPhysicalMaterial({ color: 0xffcfb8, roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color(0xffe4ea) });
    const pink = new THREE.MeshPhysicalMaterial({ color: 0xf06ba0, roughness: 0.4, sheen: 0.8, sheenColor: new THREE.Color(0xffffff) });
    const hair = new THREE.MeshPhysicalMaterial({ color: 0xf2c25a, roughness: 0.35, metalness: 0.2, clearcoat: 0.6 });
    const dark = new THREE.MeshBasicMaterial({ color: 0x3a1d33 });
    const blush = new THREE.MeshBasicMaterial({ color: 0xff8fb0, transparent: true, opacity: 0.7 });
    const gold = new THREE.MeshPhysicalMaterial({ color: 0xe8b860, metalness: 0.85, roughness: 0.25, clearcoat: 1 });
    const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
      m.position.set(x, y, z); m.scale.set(sx, sy, sz);
      torso.add(m);
      return m;
    };
    // chibi head (big!), golden curls with one curl on top
    const H = 0.27; // head centre height
    sph(0.42, skin, 0, H, 0);
    [[-0.12, 0.33, 0.17], [-0.12, 0.33, -0.17], [0.08, 0.38, 0], [-0.28, 0.2, 0], [0.16, 0.32, 0.2], [0.16, 0.32, -0.2],
      [-0.26, 0.08, 0.26], [-0.26, 0.08, -0.26], [-0.08, 0.38, 0.02], [-0.3, 0.28, 0.13], [-0.3, 0.28, -0.13]]
      .forEach(([x, y, z]) => sph(0.14, hair, x, H + y, z));
    sph(0.09, hair, 0.12, H + 0.52, 0, 1.4, 0.8, 0.8);
    // big sparkly eyes: dark iris + two white highlights each
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [0.15, -0.15].forEach((z) => {
      sph(0.085, dark, 0.36, H + 0.03, z, 0.55, 1.15, 0.9);
      sph(0.028, white, 0.41, H + 0.07, z + 0.025);
      sph(0.014, white, 0.41, H - 0.01, z - 0.03);
    });
    // rosy cheeks + happy open smile
    sph(0.085, blush, 0.33, H - 0.11, 0.25, 0.4, 0.7, 1);
    sph(0.085, blush, 0.33, H - 0.11, -0.25, 0.4, 0.7, 1);
    const mouthM = new THREE.MeshBasicMaterial({ color: 0xc23a6a });
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mouthM);
    mouth.position.set(0.4, H - 0.12, 0);
    mouth.scale.set(0.5, 1, 1.2);
    torso.add(mouth);
    // small chubby body, pink sash with a heart, little legs
    sph(0.25, skin, -0.03, -0.3, 0, 1, 1.1, 1);
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.23, 0.17, 24), pink);
    sash.position.set(-0.03, -0.46, 0);
    torso.add(sash);
    const chest = new THREE.Mesh(heartGeometry(), new THREE.MeshPhysicalMaterial({ color: 0xff2e6e, roughness: 0.25, clearcoat: 1 }));
    chest.scale.setScalar(0.3);
    chest.rotation.y = Math.PI / 2;
    chest.position.set(0.24, -0.27, 0);
    torso.add(chest);
    cup.legs = [0.1, -0.1].map((z) => sph(0.095, skin, 0.03, -0.62, z, 1, 1.35, 1));
    // wings
    const ws = new THREE.Shape();
    ws.moveTo(0, 0);
    ws.quadraticCurveTo(-0.12, 0.55, -0.62, 0.66);
    ws.quadraticCurveTo(-0.46, 0.42, -0.66, 0.34);
    ws.quadraticCurveTo(-0.42, 0.18, -0.54, 0.02);
    ws.quadraticCurveTo(-0.26, 0.02, 0, 0);
    const wingG = new THREE.ShapeGeometry(ws, 12);
    const wingM = new THREE.MeshPhysicalMaterial({ color: 0xfff0f6, roughness: 0.4, sheen: 1, sheenColor: new THREE.Color(0xffc6e0), side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
    cup.wings = [1, -1].map((side) => {
      const pivot = new THREE.Group();
      pivot.position.set(-0.18, -0.16, side * 0.1);
      pivot.scale.setScalar(0.8);
      pivot.add(new THREE.Mesh(wingG, wingM));
      pivot.userData.side = side;
      torso.add(pivot);
      return pivot;
    });
    rig.add(torso);
    // arms + hands (rig frame, re-aimed every frame)
    const armG = new THREE.CylinderGeometry(0.065, 0.065, 1, 10);
    cup.bowArm = new THREE.Mesh(armG, skin);
    cup.drawArm = new THREE.Mesh(armG, skin);
    cup.bowHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), skin);
    cup.drawHand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), skin);
    rig.add(cup.bowArm, cup.drawArm, cup.bowHand, cup.drawHand);
    // bow + string
    const bow = new THREE.Mesh(new THREE.TorusGeometry(BOW_R, 0.035, 8, 48, BOW_A * 2), gold);
    bow.rotation.z = -BOW_A;
    bow.position.x = BOW_GRIP - BOW_R;
    rig.add(bow);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12), pink);
    grip.position.x = BOW_GRIP;
    rig.add(grip);
    [bowTip, bowTipB].forEach((p) => { const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), pink); k.position.copy(p); rig.add(k); });
    const strM = new THREE.MeshBasicMaterial({ color: 0xfff3f8 });
    const strG = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
    cup.strA = new THREE.Mesh(strG, strM);
    cup.strB = new THREE.Mesh(strG, strM);
    rig.add(cup.strA, cup.strB);
    tuneEnv(rig, 0.6);
    cupid.add(rig);
  }
  const bowShoulder = V(0.04, -0.17, 0.18), drawShoulder = V(-0.02, -0.17, -0.18), gripPt = V(BOW_GRIP, 0, 0);
  const torsoAt = (p, out) => out.copy(p).multiply(torso.scale).applyQuaternion(torso.quaternion).add(torso.position);
  function aimCupid(aspect, halfW) {
    // steeper shot on tall phones so cupid fits above-left of the heart
    ARROW_DIR.set(1, -0.13 - 0.6 * clamp((1.4 - aspect) / 0.9), 0.32).normalize();
    arrowQ.setFromUnitVectors(V(1, 0, 0), ARROW_DIR);
    cupidState.far = clamp(halfW * 0.68, 2.3, 5.2);
    cupidState.halfW = halfW;
    const yaw = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-ARROW_DIR.z, ARROW_DIR.x) - 0.85); // turn his face towards the viewer
    torso.quaternion.copy(arrowQ).invert().multiply(yaw);
    torso.position.set(-0.5, -0.08, -0.32);
    torso.scale.setScalar(1.25);
  }

  // ---------- 2. "Hi" bubble → photo particles ----------
  const hiGroup = new THREE.Group();
  hiGroup.position.set(0, 0.75, HI_Z);
  scene.add(hiGroup);
  const bubble = new THREE.Group();
  {
    const w = 4.4, h = 2.6, r = 0.7, x0 = -w / 2, y0 = -h / 2, x1 = w / 2, y1 = h / 2;
    const s = new THREE.Shape();
    s.moveTo(x0 + r, y0);
    s.lineTo(x0 + w * 0.2, y0);
    s.lineTo(x0 + w * 0.08, y0 - 0.75);
    s.lineTo(x0 + w * 0.38, y0);
    s.lineTo(x1 - r, y0);
    s.quadraticCurveTo(x1, y0, x1, y0 + r);
    s.lineTo(x1, y1 - r);
    s.quadraticCurveTo(x1, y1, x1 - r, y1);
    s.lineTo(x0 + r, y1);
    s.quadraticCurveTo(x0, y1, x0, y1 - r);
    s.lineTo(x0, y0 + r);
    s.quadraticCurveTo(x0, y0, x0 + r, y0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 6, curveSegments: 24 });
    g.translate(0, 0, -0.175);
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xf7b6d2), transparent: true });
    bubble.add(new THREE.Mesh(g, m));
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 560;
    const tm = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.3), tm);
    plane.position.z = 0.33;
    bubble.add(plane);
    bubble.userData.draw = () => {
      const x = c.getContext('2d');
      x.clearRect(0, 0, 1024, 560);
      const grd = x.createLinearGradient(260, 0, 760, 0);
      grd.addColorStop(0, '#f06ba0'); grd.addColorStop(1, '#8a55cf');
      x.fillStyle = grd;
      x.font = 'italic 600 330px Fraunces, Georgia, serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('Hi', 455, 290);
      x.font = '210px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      x.fillText('👋', 735, 300);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      tm.map = t; tm.needsUpdate = true;
    };
    bubble.userData.mats = [m, tm];
    tuneEnv(bubble, 0.8);
    hiGroup.add(bubble);
  }
  let hiPoints = null, hiSize = 0.04;
  loadImage(photos.hi).then((img) => {
    if (!img) return;
    const cols = 150, rows = Math.round(cols * img.height / img.width);
    const c = document.createElement('canvas');
    c.width = cols; c.height = rows;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0, cols, rows);
    const d = x.getImageData(0, 0, cols, rows).data;
    let W = 4.6, H = W * rows / cols;
    if (H > 3.7) { H = 3.7; W = H * cols / rows; }
    const n = cols * rows, tgt = new Float32Array(n * 3), st = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let r = 0, i = 0; r < rows; r++) for (let k = 0; k < cols; k++, i++) {
      tgt.set([(k / cols - 0.5) * W, (0.5 - r / rows) * H, 0], i * 3);
      st.set([rand(-2.2, 2.2), rand(-1.3, 1.3), rand(-0.3, 0.3)], i * 3);
      col.set([d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255], i * 3);
    }
    hiSize = (W / cols) * 1.3;
    hiPoints = morphPoints(tgt, st, col, hiSize);
    hiGroup.add(hiPoints);
    layout();
  });

  // ---------- 3. floating polaroids ----------
  const friends = new THREE.Group();
  friends.position.z = FR_Z;
  scene.add(friends);
  const polaroids = photos.friends.map((src, i) => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 610;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.38), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide }));
    loadImage(src).then((img) => {
      const x = c.getContext('2d');
      x.fillStyle = '#fffdfa'; x.fillRect(0, 0, 512, 610);
      if (img) {
        const s = Math.max(464 / img.width, 464 / img.height);
        x.save(); x.beginPath(); x.rect(24, 24, 464, 464); x.clip();
        x.drawImage(img, 24 + (464 - img.width * s) / 2, 24 + (464 - img.height * s) / 2, img.width * s, img.height * s);
        x.restore();
      }
      x.save(); x.translate(256, 18); x.rotate((i % 2 ? 1 : -1) * 0.06);
      x.fillStyle = 'rgba(247,168,198,0.8)'; x.fillRect(-70, -16, 140, 36); x.restore();
      x.fillStyle = ['#f06ba0', '#9b6bd6'][i % 2];
      x.font = '54px "Segoe UI Symbol", sans-serif'; x.textAlign = 'right';
      x.fillText('♥', 478, 572);
      t.needsUpdate = true;
    });
    m.userData = { ph: rand(0, 6), start: V(rand(-9, 9), rand(-6, 6), rand(4, 9)), rot: V(rand(-2, 2), rand(-3, 3), rand(-2, 2)), tilt: rand(-0.16, 0.16) };
    friends.add(m);
    return m;
  });

  // ---------- 4. photo tunnel ----------
  const tunnel = new THREE.Group();
  scene.add(tunnel);
  const tunnelItems = photos.tunnel.map((src, i) => {
    const holder = new THREE.Group();
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    frame.position.z = -0.01;
    holder.add(frame, photo);
    tex(src).then((t) => {
      if (!t) return;
      photo.material.map = t; photo.material.needsUpdate = true;
      holder.userData.aspect = t.image.width / t.image.height;
      layout();
    });
    holder.userData = { i, aspect: 0.8, a: i * 2.4 };
    tunnel.add(holder);
    return holder;
  });
  const rings = [];
  for (let z = TUN_A + 2; z > TUN_B - 4; z -= 6) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: rings.length % 2 ? 0x9b6bd6 : 0xf06ba0, transparent: true, opacity: 0.55 }));
    ring.position.z = z;
    tunnel.add(ring);
    rings.push(ring);
  }

  // ---------- 5. cake + 29 balloons ----------
  const cakeRoot = new THREE.Group();
  cakeRoot.position.set(0, -1.2, CAKE_Z);
  scene.add(cakeRoot);
  const { cake, candles } = buildCake(glowTexture());
  candles.forEach((c) => { c.group.visible = false; });
  tuneEnv(cake, 0.45);
  cakeRoot.add(cake);
  {
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(120,60,110,0.35)', 'rgba(120,60,110,0)'), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = -0.24;
    cakeRoot.add(sh);
    var cakeHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,0.9)', 'rgba(255,220,240,0)'), transparent: true, depthWrite: false }));
    cakeHalo.scale.set(9, 9, 1);
    cakeHalo.position.set(0, 1.4, -2);
    cakeRoot.add(cakeHalo);
  }
  let balloons = null;
  new FontLoader().load(FONT_URL, (font) => {
    balloons = buildBalloons(font, TextGeometry, '29');
    tuneEnv(balloons.group, 1.1);
    cakeRoot.add(balloons.group);
    layout();
  });

  // ---------- 6. finale: particle text ----------
  let finPoints = null, finSize = 0.08;
  const finGroup = new THREE.Group();
  finGroup.position.set(0, 1.1, FIN_Z);
  let giftY = -0.9, bubbleBase = 1;
  scene.add(finGroup);
  function buildFinale(narrow) {
    if (finPoints) { finGroup.remove(finPoints); finPoints.geometry.dispose(); }
    const lines = narrow ? ['HAPPY', 'BIRTHDAY', 'SUDHAN'] : ['HAPPY BIRTHDAY', 'SUDHAN'];
    const CW = 1200, LH = 250, CH = LH * lines.length;
    const c = document.createElement('canvas');
    c.width = CW; c.height = CH;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, i) => {
      let fs = 230;
      x.font = `italic 700 ${fs}px Fraunces, Georgia, serif`;
      const w = x.measureText(l).width;
      if (w > CW * 0.94) fs = Math.floor(fs * CW * 0.94 / w);
      x.font = `italic 700 ${fs}px Fraunces, Georgia, serif`;
      x.fillText(l, CW / 2, LH * i + LH / 2);
    });
    const d = x.getImageData(0, 0, CW, CH).data;
    const step = 5, worldW = narrow ? 7.5 : 14, k = worldW / CW;
    const tg = [], cl = [];
    const a = new THREE.Color(0xff6fae), b = new THREE.Color(0xa070ff), gold = new THREE.Color(0xffc24d), tmp = new THREE.Color();
    for (let yy = 0; yy < CH; yy += step) for (let xx = 0; xx < CW; xx += step) {
      if (d[(yy * CW + xx) * 4 + 3] < 128) continue;
      tg.push((xx - CW / 2) * k, (CH / 2 - yy) * k, 0);
      tmp.copy(a).lerp(b, xx / CW);
      if (Math.random() < 0.12) tmp.copy(gold);
      cl.push(tmp.r, tmp.g, tmp.b);
    }
    const n = tg.length / 3, st = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(rand(6, 18));
      st.set([v.x, v.y, v.z], i * 3);
    }
    finSize = step * k * 1.35;
    finPoints = morphPoints(new Float32Array(tg), st, new Float32Array(cl), finSize);
    finGroup.add(finPoints);
  }

  // ---------- layout / resize ----------
  let narrow = false, distK = 1, builtNarrow = null;
  function layout() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    narrow = camera.aspect < 0.85;
    distK = camera.aspect < 1 ? clamp(0.82 / camera.aspect, 1, 1.9) : 1;
    aimCupid(camera.aspect, 3.35 * camera.aspect * distK);
    const scale = renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    if (hiPoints) { hiPoints.material.uniforms.uScale.value = scale; hiPoints.material.uniforms.uStart.value = narrow ? 0.78 : 1; }
    if (finPoints) finPoints.material.uniforms.uScale.value = scale;
    hiGroup.scale.setScalar(narrow ? 0.92 : 1);
    bubbleBase = narrow ? 0.74 : 1;
    finGroup.position.y = narrow ? 4.8 : 1.1;
    giftY = narrow ? -0.15 : -0.9;
    gift.scale.setScalar(narrow ? 0.86 : 1);
    const homes = narrow
      ? [[-1.25, 0.8, 0], [1.25, 0.5, -0.5], [-1.3, -1.7, 0.4], [1.3, -1.9, -0.3], [-1.2, -4.0, 0.2], [1.25, -4.1, -0.4]]
      : [[-4.2, 1.3, 0], [0, 1.7, -0.8], [4.2, 1.2, 0.2], [-2.4, -1.5, 0.9], [2.3, -1.6, 0.6], [6.2, -1.2, -1.2]];
    polaroids.forEach((m, i) => { m.userData.home = V(...homes[i]); m.scale.setScalar(narrow ? 0.8 : 1); });
    const R = narrow ? 2.3 : 3.4, len = TUN_B - TUN_A;
    tunnelItems.forEach((hd) => {
      const { i, a, aspect } = hd.userData;
      const z = TUN_A + (i / (tunnelItems.length - 1)) * len;
      hd.position.set(Math.cos(a) * R, Math.sin(a) * R, z);
      hd.lookAt(0, 0, z + 9);
      const ph = narrow ? 1.7 : 2.5;
      hd.scale.set(ph * aspect, ph, 1);
    });
    rings.forEach((r) => r.scale.setScalar(R + (narrow ? 1.1 : 1.6)));
    if (balloons) balloons.items.forEach((b, i) => {
      const side = i === 0 ? -1 : 1;
      b.userData.home = narrow ? V(side * 1.05, 4.6, -0.8) : V(side * 3.5, 1.5, -0.8);
      b.scale.setScalar(narrow ? 0.62 : 1);
    });
    if (builtNarrow !== narrow && document.fonts) {
      builtNarrow = narrow;
      document.fonts.ready.then(() => { buildFinale(narrow); finPoints.material.uniforms.uScale.value = scale; });
    }
  }
  addEventListener('resize', layout);
  layout();
  document.fonts && document.fonts.ready.then(() => bubble.userData.draw());

  // ---------- loop ----------
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });
  let target = 0, p = 0;
  const camPos = V(0, 0, 0), camLook = V(0, 0, 0), tmpV = V(0, 0, 0);
  function camAt(pp) {
    let i = 0;
    while (i < KEYS.length - 2 && pp > KEYS[i + 1].p) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const t = smooth(clamp((pp - a.p) / (b.p - a.p)));
    camPos.lerpVectors(a.pos, b.pos, t);
    camLook.lerpVectors(a.look, b.look, t);
    if (distK > 1) camPos.sub(camLook).multiplyScalar(distK).add(camLook);
  }
  const clock = new THREE.Clock();
  const beat = { level: 0, kick: 0 };
  let dark = false;
  const FOG = { light: new THREE.Color(0xf6e4f2), dark: new THREE.Color(0x1b0f2e) };
  function setTheme(d) {
    dark = d;
    scene.fog.color.copy(d ? FOG.dark : FOG.light);
    sparkles.material.blending = d ? THREE.AdditiveBlending : THREE.NormalBlending;
    sparkles.material.needsUpdate = true;
    burst.material.blending = sparkles.material.blending;
    burst.material.needsUpdate = true;
    renderer.toneMappingExposure = d ? 1.2 : 1.05;
    rings.forEach((r) => { r.material.blending = sparkles.material.blending; r.material.needsUpdate = true; });
  }
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    p += (target - p) * Math.min(1, dt * 6);
    mouse.sx += (mouse.x - mouse.sx) * 0.06;
    mouse.sy += (mouse.y - mouse.sy) * 0.06;

    camAt(p);
    camera.position.copy(camPos).add(tmpV.set(mouse.sx * 0.8, -mouse.sy * 0.5, 0));
    camera.lookAt(camLook);
    const fov = 40 - beat.kick * 1.4;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const inTunnel = clamp((p - 3) / 0.9);
    if (inTunnel > 0 && inTunnel < 1) camera.rotateZ(Math.sin(inTunnel * Math.PI) * 0.45);

    // gift
    if (!giftOpen) { gift.rotation.y = t * 0.5; gift.position.y = giftY + Math.sin(t * 1.6) * 0.08; }
    else gift.rotation.y += dt * 0.15;
    if (burst.userData.life > 0) {
      burst.userData.life -= dt;
      const pos = burst.geometry.attributes.position.array, vel = burst.userData.vel;
      for (let i = 0; i < BURST * 3; i += 3) {
        vel[i + 1] -= 6 * dt;
        pos[i] += vel[i] * dt; pos[i + 1] += vel[i + 1] * dt; pos[i + 2] += vel[i + 2] * dt;
      }
      burst.geometry.attributes.position.needsUpdate = true;
      burst.material.opacity = clamp(burst.userData.life / 1.2);
    }

    // cupid: heart floats out of the open box; scroll 0 → 0.32 flies the arrow through it
    if (cupid.visible) {
      const s = gift.scale.x, lift = smooth(clamp((p - 0.38) / 0.4));
      heartC.set(0, giftY + (0.25 + cupidState.heartIn * 1.15) * s + lift * 1.4, 0.2);
      const beatS = 1 + Math.pow(Math.max(0, Math.sin(t * 4.2)), 6) * 0.08 + beat.kick * 0.12 + cupidState.pulse;
      heartRoot.position.copy(heartC);
      heartRoot.scale.setScalar(Math.max(0.001, cupidState.heartIn * s * beatS));
      heartRoot.rotation.set(0, Math.sin(t * 0.8) * 0.35 + lift * 2, Math.sin(t * 1.1) * 0.05);
      heartGlow.material.opacity = 0.45 + beat.level * 0.3 + cupidState.pulse * 1.5;
      // scroll 0 → 0.1: cupid draws the bow · 0.1: release · 0.1 → 0.34: arrow flies · 0.34: hit
      const sc = s * 0.7, intro = cupidState.arrowIn;
      const draw = 0.4 + 0.6 * smooth(clamp(p / 0.1)); // idle: half-drawn, aiming
      const k = Math.pow(clamp((p - 0.1) / 0.24), 1.3);
      if (!cupidState.released && p >= 0.1) {
        cupidState.released = true;
        cupidState.releaseT = t;
        cupidState.onRelease && cupidState.onRelease();
      } else if (cupidState.released && p < 0.095) cupidState.released = false;
      const rel = cupidState.released, since = t - cupidState.releaseT;
      arrowEnd.copy(heartC).addScaledVector(ARROW_DIR, -1.25 * sc); // heart sits on the front of the shaft
      rigO.copy(arrowEnd).addScaledVector(ARROW_DIR, -cupidState.far * s);
      const hop = rel ? Math.sin(Math.min(1, since * 1.6) * Math.PI) * 0.3 : 0;
      const away = smooth(clamp((p - 0.4) / 0.35));
      rig.position.copy(rigO);
      rig.position.y += Math.sin(t * 2.2) * 0.08 + hop + away * 2.6;
      rig.position.x -= away * 1.5;
      rig.quaternion.copy(arrowQ);
      if (intro < 1) {
        // fly in out of the misty sky (top-right, far behind), swoop down and up into the aiming spot
        const u = intro, iu = 1 - u, wx = Math.min(1, cupidState.halfW / 4);
        const b0 = iu * iu * iu, b1 = 3 * iu * iu * u, b2 = 3 * iu * u * u;
        rig.position.x += (FLY[0].x * b0 + FLY[1].x * b1 + FLY[2].x * b2) * wx;
        rig.position.y += FLY[0].y * b0 + FLY[1].y * b1 + FLY[2].y * b2;
        rig.position.z += FLY[0].z * b0 + FLY[1].z * b1 + FLY[2].z * b2;
        // face the way he's flying, then turn to aim at the heart
        const d0 = 3 * iu * iu, d1 = 6 * iu * u, d2 = 3 * u * u;
        tmpV2.set(
          ((FLY[1].x - FLY[0].x) * d0 + (FLY[2].x - FLY[1].x) * d1 - FLY[2].x * d2) * wx, 0,
          (FLY[1].z - FLY[0].z) * d0 + (FLY[2].z - FLY[1].z) * d1 - FLY[2].z * d2);
        flyQ.setFromAxisAngle(UP, Math.atan2(-tmpV2.z, tmpV2.x));
        rig.quaternion.copy(flyQ).slerp(arrowQ, smooth(clamp((u - 0.55) / 0.45)));
      }
      rig.scale.setScalar(sc);
      rig.visible = intro > 0.001;
      // bowstring: pulled back with the arrow, then twangs after release
      stringPt.set(rel ? Math.sin(since * 45) * 0.16 * Math.exp(-since * 7) : DRAW * draw, 0, 0);
      limb(cup.strA, bowTip, stringPt);
      limb(cup.strB, stringPt, bowTipB);
      cup.bowHand.position.copy(gripPt);
      if (rel) cup.drawHand.position.set(DRAW * 0.85, 0.14, -0.12); // follow-through by the cheek
      else cup.drawHand.position.copy(stringPt);
      limb(cup.bowArm, torsoAt(bowShoulder, tmpA), gripPt);
      limb(cup.drawArm, torsoAt(drawShoulder, tmpC), cup.drawHand.position);
      const flap = Math.sin(t * (intro < 1 ? 26 : 14)) * (intro < 1 ? 0.5 : 0.35);
      cup.wings.forEach((w) => { w.rotation.set(0, w.userData.side * (0.6 + flap), 0.15); });
      cup.legs.forEach((l, i) => { l.position.x = 0.03 + Math.sin(t * 5 + i * Math.PI) * 0.04; });
      // arrow: rides on the bow until released, then flies to the heart
      if (!rel) {
        arrow.position.copy(rig.position).add(tmpV2.set((1.05 + stringPt.x) * sc, 0, 0).applyQuaternion(rig.quaternion));
        arrow.quaternion.copy(rig.quaternion);
      } else {
        launch.copy(rigO).addScaledVector(ARROW_DIR, (1.05 + DRAW) * sc);
        launch.y += Math.sin(t * 2.2) * 0.08;
        arrow.position.lerpVectors(launch, arrowEnd, k);
        arrow.quaternion.copy(arrowQ);
      }
      if (cupidState.shake > 0) arrow.rotateZ(Math.sin(t * 60) * cupidState.shake * 0.08);
      arrow.scale.setScalar(sc);
      arrow.visible = rig.visible;
      if (!cupidState.hit && rel && k >= 0.999) {
        cupidState.hit = true;
        gsap.fromTo(cupidState, { pulse: 0.4 }, { pulse: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' });
        gsap.fromTo(cupidState, { shake: 1 }, { shake: 0, duration: 0.7, ease: 'power2.out' });
        fireBurst(heartC);
        cupidState.onHit && cupidState.onHit();
      } else if (cupidState.hit && k < 0.85) cupidState.hit = false; // scrolled back up: re-arm
    }

    // hi
    const mix = clamp((p - 1.1) / 0.32);
    bubble.position.y = Math.sin(t * 1.4) * 0.08;
    bubble.rotation.set(mouse.sy * 0.2, mouse.sx * 0.35, 0);
    const bo = 1 - clamp(mix * 4);
    bubble.userData.mats.forEach((m) => { m.opacity = bo; });
    bubble.visible = bo > 0.01 && p > 0.4;
    bubble.scale.setScalar(bubbleBase * (1 + (1 - bo) * 0.3));
    if (hiPoints) {
      const u = hiPoints.material.uniforms;
      u.uMix.value = mix; u.uTime.value = t; u.uOpacity.value = clamp(mix * 6);
      hiPoints.visible = mix > 0.001;
      hiPoints.rotation.y = mouse.sx * 0.25;
    }

    // friends: polaroids fly in
    const fFr = clamp((p - 1.78) / 0.62);
    polaroids.forEach((m, i) => {
      const u = m.userData;
      if (!u.home) return;
      const k = smooth(clamp(fFr * 1.8 - i * 0.14));
      m.position.lerpVectors(u.start, u.home, k);
      m.position.y += Math.sin(t * 1.1 + u.ph) * 0.1;
      m.rotation.set(u.rot.x * (1 - k) + mouse.sy * 0.25, u.rot.y * (1 - k) + mouse.sx * 0.5, u.rot.z * (1 - k) + u.tilt);
      m.visible = k > 0.001;
    });

    // tunnel
    tunnel.rotation.z = Math.sin(t * 0.12) * 0.22;
    rings.forEach((r) => { r.material.opacity = 0.4 + beat.level * 0.5; });
    tunnel.children.forEach((c) => { if (c.userData.aspect) { const k = 1 + beat.kick * 0.06; c.children.forEach((ch) => ch.scale.set(k, k, 1)); } });
    cakeHalo.scale.setScalar(9 + beat.kick * 2.5);
    cakeHalo.material.opacity = dark ? 0.35 + beat.level * 0.4 : 1;

    // cake
    cake.rotation.y = t * 0.3;
    if (balloons) balloons.items.forEach((b) => {
      const u = b.userData;
      if (!u.home) return;
      b.position.set(u.home.x, u.home.y + Math.sin(t * 1.1 + u.ph) * 0.15, u.home.z);
      b.rotation.y = Math.sin(t * 0.6 + u.ph) * 0.35;
      b.children[0].scale.setScalar(1 + beat.kick * 0.12);
    });

    // finale
    if (finPoints) {
      const u = finPoints.material.uniforms;
      u.uMix.value = clamp((p - 7.95) / 0.55);
      u.uTime.value = t;
      u.uOpacity.value = clamp((p - 7.3) * 2) * (1 - clamp((p - 8.8) * 5));
      u.uSize.value = u.uSize.value * 0 + finSize * (1 + beat.kick * 0.5);
      finPoints.visible = p > 7.2;
    }

    // ambient
    sparkles.rotation.z = Math.sin(t * 0.1) * 0.05;
    sparkles.position.y = Math.sin(t * 0.3) * 0.3;
    sparkles.material.size = (dark ? 0.2 : 0.14) * (1 + beat.level * 0.9 + beat.kick * 0.6);
    if (hiPoints) hiPoints.material.uniforms.uSize.value = hiSize * (1 + beat.kick * 0.35);
    heartData.forEach((h, i) => {
      dummy.position.set(h.p.x, h.p.y + Math.sin(t * h.sp + h.ph) * 0.5, h.p.z);
      dummy.rotation.set(h.r.x + t * h.sp * 0.5, h.r.y + t * h.sp, h.r.z);
      const near = clamp((Math.abs(camera.position.z - h.p.z) - 2) / 6);
      dummy.scale.setScalar(h.s * near * (1 + beat.kick * 0.4));
      dummy.updateMatrix();
      hearts.setMatrixAt(i, dummy.matrix);
    });
    hearts.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  return {
    setProgress(v) { target = v; },
    debug: () => ({ p, fin: !!finPoints, op: finPoints && finPoints.material.uniforms.uOpacity.value, mix: finPoints && finPoints.material.uniforms.uMix.value, n: finPoints && finPoints.geometry.attributes.position.count, narrow, distK, cam: camera.position.toArray().map((v) => +v.toFixed(1)) }),
    setBeat(b) { beat.level = b.level; beat.kick = b.kick; },
    setTheme,
    onArrowHit(fn) { cupidState.onHit = fn; },
    onArrowRelease(fn) { cupidState.onRelease = fn; },
    jump(v) { target = p = v; },
    shakeGift() {
      gsap.fromTo(gift.rotation, { z: 0 }, { z: 0.12, duration: 0.07, yoyo: true, repeat: 5, ease: 'sine.inOut', onComplete: () => { gift.rotation.z = 0; } });
    },
    openGift(fast) {
      giftOpen = true;
      const tl = gsap.timeline({ timeScale: fast ? 4 : 1 });
      if (fast) tl.timeScale(4);
      tl.to(gift.rotation, { y: Math.round(gift.rotation.y / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 4, duration: 0.6, ease: 'power2.out' })
        .to(gift.scale, { x: 1.1, y: 0.86, z: 1.1, duration: 0.14, yoyo: true, repeat: 3, ease: 'sine.inOut' })
        .addLabel('pop')
        .call(fireBurst, null, 'pop')
        .to(lid.position, { y: 7, x: 2.4, z: 1.5, duration: 1.4, ease: 'power2.out' }, 'pop')
        .to(lid.rotation, { x: -1.4, z: 1.2, duration: 1.4, ease: 'power2.out' }, 'pop')
        .to(lid.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5 }, 'pop+=1')
        .to(giftGlow.material, { opacity: 1, duration: 0.3 }, 'pop')
        .to(giftGlow.scale, { x: 7, y: 7, duration: 1.2, ease: 'expo.out' }, 'pop')
        .to(giftGlow.scale, { x: 3.2, y: 3.2, duration: 1.4, ease: 'sine.inOut' }, 'pop+=1.2')
        .to(giftGlow.material, { opacity: 0.75, duration: 1.4 }, 'pop+=1.2')
        .call(() => { cupid.visible = true; }, null, 'pop+=0.35')
        .to(cupidState, { heartIn: 1, duration: 1.3, ease: 'back.out(1.8)' }, 'pop+=0.35')
        .to(cupidState, { arrowIn: 1, duration: 3, ease: 'sine.inOut' }, 'pop+=0.8');
      return tl;
    },
  };
}
