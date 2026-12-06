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
  function fireBurst() {
    const pos = burst.geometry.attributes.position.array, vel = burst.userData.vel;
    for (let i = 0; i < BURST; i++) {
      pos.set([rand(-0.6, 0.6), 0.8, rand(-0.6, 0.6)], i * 3);
      const a = rand(0, Math.PI * 2), sp = rand(2, 7);
      vel.set([Math.cos(a) * sp * 0.6, rand(4, 11), Math.sin(a) * sp * 0.6 + 1.5], i * 3);
    }
    burst.geometry.attributes.position.needsUpdate = true;
    burst.userData.life = 3;
    burst.material.opacity = 1;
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
        .to(giftGlow.material, { opacity: 0.75, duration: 1.4 }, 'pop+=1.2');
      return tl;
    },
  };
}
