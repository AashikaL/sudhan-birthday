// Premium two-tier drip cake: lavender + blush tiers, cream drip, macarons,
// meringue kisses, sprinkles, bead border, twisted candles, glossy heart topper,
// porcelain cake stand. Everything inside the front wedge goes into `sliceGroup`
// so the slice can be cut out later.
import * as THREE from 'three';

const rand = (a, b) => a + Math.random() * (b - a);

export const WEDGE = 0.62;
export const FRONT = Math.PI / 2; // world angle that faces the camera (+z)

const C = {
  lavender: 0xc9b4f0, lavenderTop: 0xdccdf7, bead: 0xb79ae6,
  blush: 0xf5b2c6, cream: 0xfff3f0, icing: 0xfff6f3,
  macarons: [0xa9dcc2, 0xf5d98e, 0xf3a9bb, 0xc9b5ef],
  sprinkles: [0xf6d27f, 0x9ed8bf, 0xf49cb6, 0x9cc6f2, 0xc4a8f0, 0xffffff],
  candles: [0xf3cf6e, 0xf39ab6, 0xb9a0ee, 0x8fd3b6, 0xf39ab6],
};

const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, sheen: 0.6, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.6, ...o });

function inWedge(a) {
  return Math.abs(Math.atan2(Math.sin(a - FRONT), Math.cos(a - FRONT))) < WEDGE / 2;
}

function sector(r, a0, a1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, r, a0, a1, false);
  s.lineTo(0, 0);
  return s;
}

function stripeTexture(color) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fffaf6';
  g.fillRect(0, 0, 64, 256);
  g.strokeStyle = '#' + new THREE.Color(color).getHexString();
  g.lineWidth = 16;
  for (let y = -64; y < 320; y += 40) { g.beginPath(); g.moveTo(-10, y); g.lineTo(74, y + 44); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function meringueGeometry() {
  const pts = [[0, 0], [0.15, 0], [0.165, 0.035], [0.15, 0.09], [0.115, 0.15], [0.075, 0.21], [0.04, 0.27], [0.012, 0.32], [0, 0.34]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 48);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const th = Math.atan2(z, x);
    const k = 1 + 0.1 * Math.sin(8 * th + y * 22);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(5, 5);
  s.bezierCurveTo(5, 5, 4, 0, 0, 0);
  s.bezierCurveTo(-6, 0, -6, 7, -6, 7);
  s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19);
  s.bezierCurveTo(12, 15.4, 16, 11, 16, 7);
  s.bezierCurveTo(16, 7, 16, 0, 10, 0);
  s.bezierCurveTo(7, 0, 5, 5, 5, 5);
  return s;
}

export function buildCake(glowTex) {
  const cake = new THREE.Group();
  const sliceGroup = new THREE.Group();
  cake.add(sliceGroup);
  const host = (a) => (inWedge(a) ? sliceGroup : cake);

  // ---------- porcelain stand ----------
  const standProfile = [[0, -1.45], [1.05, -1.45], [1.12, -1.38], [0.95, -1.28], [0.42, -1.12], [0.24, -0.9], [0.2, -0.55], [0.26, -0.32], [0.5, -0.24], [2.05, -0.2], [2.2, -0.13], [2.18, -0.05], [2.05, -0.02], [0, -0.02]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 96), new THREE.MeshPhysicalMaterial({ color: 0xd9d3dc, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }));
  cake.add(stand);

  // ---------- tiers ----------
  const tiers = [
    { r: 1.5, h: 1.0, y: 0, side: C.lavender, top: C.lavenderTop },
    { r: 1.05, h: 0.85, y: 1.0, side: C.blush, top: C.icing },
  ];
  const c = -Math.PI / 2; // shape angle -PI/2 -> world +z after rotateX(-PI/2)
  tiers.forEach((t) => {
    const mats = [phys(t.top, { roughness: 0.45 }), phys(t.side)];
    const opts = { depth: t.h, bevelEnabled: false, curveSegments: 96 };
    const mainG = new THREE.ExtrudeGeometry(sector(t.r, c + WEDGE / 2, c - WEDGE / 2 + Math.PI * 2), opts);
    const sliceG = new THREE.ExtrudeGeometry(sector(t.r, c - WEDGE / 2, c + WEDGE / 2), { ...opts, curveSegments: 16 });
    [mainG, sliceG].forEach((g) => g.rotateX(-Math.PI / 2));
    const main = new THREE.Mesh(mainG, mats);
    const slice = new THREE.Mesh(sliceG, mats);
    main.position.y = slice.position.y = t.y;
    cake.add(main);
    sliceGroup.add(slice);
  });

  // ---------- cream drip on top tier ----------
  const icingMat = phys(C.icing, { roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const topY = 1.85, R2 = 1.05;
  const rim = (start, arc, parent) => {
    const g = new THREE.TorusGeometry(R2 - 0.01, 0.055, 14, Math.max(8, Math.round(arc * 30)), arc);
    g.rotateX(Math.PI / 2);
    g.rotateY(-start);
    const m = new THREE.Mesh(g, icingMat);
    m.position.y = topY;
    parent.add(m);
  };
  rim(FRONT + WEDGE / 2, Math.PI * 2 - WEDGE, cake);
  rim(FRONT - WEDGE / 2, WEDGE, sliceGroup);
  const dripN = 46;
  for (let i = 0; i < dripN; i++) {
    const a = (i / dripN) * Math.PI * 2 + rand(-0.03, 0.03);
    const len = i % 3 === 0 ? rand(0.32, 0.5) : rand(0.12, 0.3);
    const rad = rand(0.045, 0.065);
    const d = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 6, 12), icingMat);
    d.position.set(Math.cos(a) * (R2 + 0.005), topY - len / 2, Math.sin(a) * (R2 + 0.005));
    d.scale.set(1, 1, 0.6);
    d.lookAt(d.position.x * 3, d.position.y, d.position.z * 3);
    host(a).add(d);
  }

  // ---------- sprinkles ----------
  {
    const geo = new THREE.CapsuleGeometry(0.013, 0.05, 3, 6);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.4 });
    const items = { main: [], slice: [] };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const add = (r, y0, y1, n) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const y = rand(y0, y1);
        e.set(rand(0, 6), rand(0, 6), rand(0, 6));
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(Math.cos(a) * (r + 0.012), y, Math.sin(a) * (r + 0.012)), q, new THREE.Vector3(1, 1, 1));
        (inWedge(a) ? items.slice : items.main).push({ m: m4.clone(), col: C.sprinkles[(Math.random() * C.sprinkles.length) | 0] });
      }
    };
    add(1.5, 0.18, 0.95, 420);
    add(1.05, 1.08, 1.45, 140);
    // sprinkles on the top of the bottom-tier ledge
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2, r = rand(1.1, 1.45);
      e.set(Math.PI / 2, 0, rand(0, 6));
      q.setFromEuler(e);
      m4.compose(new THREE.Vector3(Math.cos(a) * r, 1.012, Math.sin(a) * r), q, new THREE.Vector3(1, 1, 1));
      (inWedge(a) ? items.slice : items.main).push({ m: m4.clone(), col: C.sprinkles[(Math.random() * C.sprinkles.length) | 0] });
    }
    [['main', cake], ['slice', sliceGroup]].forEach(([k, parent]) => {
      const list = items[k];
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      const col = new THREE.Color();
      list.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, col.set(it.col)); });
      parent.add(im);
    });
  }

  // ---------- bead borders ----------
  const beadMat = phys(C.bead, { roughness: 0.3, clearcoat: 0.6 });
  const beads = (r, y, size, n, mat) => {
    const g = new THREE.SphereGeometry(size, 16, 12);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = new THREE.Mesh(g, mat);
      b.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      host(a).add(b);
    }
  };
  beads(1.53, 0.08, 0.085, 64, beadMat);
  beads(1.07, 1.05, 0.05, 54, icingMat);

  // ---------- macarons & meringues ----------
  const meringueG = meringueGeometry();
  const meringueMat = phys(0xfffbf6, { roughness: 0.6, sheen: 1 });
  const shellG = new THREE.SphereGeometry(0.15, 28, 16);
  const fillG = new THREE.CylinderGeometry(0.13, 0.13, 0.05, 28);
  const fillMat = phys(C.cream, { roughness: 0.5 });
  const macMats = C.macarons.map((col) => phys(col, { roughness: 0.65, sheen: 0.8 }));
  const upV = new THREE.Vector3(0, 1, 0);

  function macaron(i) {
    const g = new THREE.Group();
    const m = macMats[i % macMats.length];
    const top = new THREE.Mesh(shellG, m); top.scale.set(1, 0.45, 1); top.position.y = 0.055;
    const bot = new THREE.Mesh(shellG, m); bot.scale.set(1, 0.45, 1); bot.position.y = -0.055;
    const fill = new THREE.Mesh(fillG, fillMat);
    g.add(top, bot, fill);
    return g;
  }
  function placeRing(r, y, n, offset, skip) {
    for (let i = 0; i < n; i++) {
      const a = offset + (i / n) * Math.PI * 2;
      if (skip && skip(a)) continue;
      const radial = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      let obj;
      if (i % 2 === 0) {
        obj = macaron(i / 2);
        const dir = radial.clone().multiplyScalar(0.75).add(upV.clone().multiplyScalar(0.65)).normalize();
        obj.quaternion.setFromUnitVectors(upV, dir);
        obj.position.copy(radial).multiplyScalar(r).setY(y + 0.15);
      } else {
        obj = new THREE.Mesh(meringueG, meringueMat);
        obj.position.copy(radial).multiplyScalar(r).setY(y);
        obj.rotation.y = rand(0, 6);
      }
      host(a).add(obj);
    }
  }
  placeRing(1.27, 1.0, 14, 0.12);
  placeRing(0.78, topY, 10, 0.3, (a) => Math.sin(a) < -0.35); // leave the back free for candles

  // ---------- heart topper ----------
  const heartGeo = new THREE.ExtrudeGeometry(heartShape(), { depth: 4, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 1.8, bevelSegments: 8, curveSegments: 24 });
  heartGeo.center();
  heartGeo.rotateZ(Math.PI);
  const heart = new THREE.Mesh(heartGeo, new THREE.MeshPhysicalMaterial({ color: 0xd81e3c, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }));
  heart.scale.setScalar(0.028);
  heart.position.set(0, topY + 0.34, 0.05);
  heart.rotation.set(-0.15, 0, 0.08);
  cake.add(heart);

  // ---------- twisted candles ----------
  const candles = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.6), toneMapped: false });
  const flameCore = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.8, 2.4), toneMapped: false });
  const N = C.candles.length;
  for (let i = 0; i < N; i++) {
    const a = Math.PI * 1.5 + (i - (N - 1) / 2) * 0.42; // back arc
    const r = i % 2 ? 0.42 : 0.55;
    const h = 0.62 + (i % 3) * 0.08;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * r, topY, Math.sin(a) * r);
    const tex = stripeTexture(C.candles[i]);
    tex.repeat.set(1, h * 2);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, h, 20), phys(0xffffff, { map: tex, roughness: 0.35, clearcoat: 0.6 }));
    stick.position.y = h / 2;
    g.add(stick);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.07), new THREE.MeshBasicMaterial({ color: 0x2a2020 }));
    wick.position.y = h + 0.03;
    g.add(wick);
    const flame = new THREE.Group();
    flame.position.y = h + 0.11;
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), flameMat);
    outer.scale.set(1, 2.1, 1);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), flameCore);
    inner.scale.set(1, 1.8, 1);
    inner.position.y = -0.02;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb35c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(0.5, 0.65, 1);
    flame.add(outer, inner, halo);
    flame.visible = false;
    flame.userData.s = 0.01;
    g.add(flame);
    cake.add(g);
    candles.push({ group: g, flame, lit: false, ph: rand(0, 10), top: h + 0.11 });
  }

  return { cake, sliceGroup, candles, heart };
}

// ---------- foil number balloons ----------
export function buildBalloons(font, TextGeometry, text) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xf4a3b8, metalness: 0.75, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08,
    iridescence: 0.9, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600],
  });
  const strMat = new THREE.LineBasicMaterial({ color: 0xf6d6e2, transparent: true, opacity: 0.6 });
  const items = [];
  [...text].forEach((ch, i) => {
    const g = new TextGeometry(ch, { font, size: 1.5, height: 0.28, curveSegments: 24, bevelEnabled: true, bevelThickness: 0.26, bevelSize: 0.16, bevelSegments: 10 });
    g.center();
    const m = new THREE.Mesh(g, mat);
    const holder = new THREE.Group();
    holder.add(m);
    const str = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1, 0), new THREE.Vector3(0.1, -2.2, 0), new THREE.Vector3(-0.05, -3.4, 0)]), strMat);
    holder.add(str);
    holder.userData = { i, ph: Math.random() * 6 };
    group.add(holder);
    items.push(holder);
  });
  return { group, items };
}
