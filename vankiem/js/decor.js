// Vân Kiếm Lục — trang trí cảnh: thảm cỏ, hoa, bụi cây, hồ sen, bướm, lá/cánh hoa rơi
import * as THREE from 'three';
import { gradMap } from './models.js';
import { patch } from './look.js';

const tmat = (c, o = {}, fx) => patch(new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o }), fx);
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), C = new THREE.Color();

// hồ trong mỗi vùng (toạ độ tránh đình, trận truyền tống và chỗ xuất hiện)
export const PONDS = {
  bamboo: { x: -21, z: -15, r: 8, t: 'water' },
  maple: { x: 21, z: -18, r: 7, t: 'water' },
  cloud: { x: -20, z: 19, r: 7.5, t: 'water' },
  pine: { x: 19, z: 17, r: 9, t: 'ice' },
  grave: { x: -19, z: -18, r: 7, t: 'swamp' },
};
export const pondLevel = () => -0.25;

// ---------- hình học: một khóm cỏ gồm 3 lá cong, pháp tuyến hướng lên để sáng đều như mặt đất ----------
function tuftGeo() {
  const pos = [], col = [], idx = [];
  for (let b = 0; b < 3; b++) {
    const a = b / 3 * Math.PI * 2 + 0.4, h = 0.34 + b * 0.09, w = 0.045, lean = 0.1 + b * 0.05;
    const dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, base = pos.length / 3;
    const ox = dx * 0.05, oz = dz * 0.05;
    // gốc (2), giữa (2), ngọn (1)
    pos.push(ox - px * w, 0, oz - pz * w, ox + px * w, 0, oz + pz * w);
    pos.push(ox + dx * lean * 0.4 - px * w * 0.7, h * 0.55, oz + dz * lean * 0.4 - pz * w * 0.7, ox + dx * lean * 0.4 + px * w * 0.7, h * 0.55, oz + dz * lean * 0.4 + pz * w * 0.7);
    pos.push(ox + dx * lean, h, oz + dz * lean);
    col.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85, 1.2, 1.2, 1.12);
    idx.push(base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  g.setIndex(idx);
  return g;
}

// bông hoa: 5 cánh dẹt quanh nhụy, có cuống
function flowerGeo() {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 0.32, 4); stem.translate(0, 0.16, 0); parts.push([stem, 0.45]);
  for (let i = 0; i < 5; i++) {
    const p = new THREE.SphereGeometry(0.06, 6, 4); p.scale(1.3, 0.25, 0.7); p.translate(0.07, 0, 0); p.rotateY(i / 5 * Math.PI * 2); p.translate(0, 0.33, 0);
    parts.push([p, 1]);
  }
  const c = new THREE.SphereGeometry(0.035, 6, 4); c.translate(0, 0.345, 0); parts.push([c, 2]);
  // gộp, mã hoá vai trò vào màu đỉnh: cuống xanh, cánh = màu instance, nhụy vàng
  const pos = [], nor = [], col = [], idx = [];
  for (const [g, role] of parts) {
    const gi = g.toNonIndexed(), b = pos.length / 3;
    const pa = gi.attributes.position.array, na = gi.attributes.normal.array;
    for (let i = 0; i < pa.length; i += 3) {
      pos.push(pa[i], pa[i + 1], pa[i + 2]); nor.push(na[i], na[i + 1], na[i + 2]);
      if (role === 0.45) col.push(0.32, 0.62, 0.28); else if (role === 2) col.push(1.6, 1.3, 0.3); else col.push(1, 1, 1);
    }
    for (let i = 0; i < pa.length / 3; i++) idx.push(b + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

const ZCFG = {
  bamboo: { grass: 9000, gA: 0x4f9a3c, gB: 0x9cc95a, flowers: [0xffffff, 0xfff1a8, 0xd9b8ff, 0xffc2d6], fl: 36, bush: 26, fall: 'leaf', fallCol: [0x9fd36a, 0xc8e67e, 0x6fae4a], fly: 'butterfly' },
  maple: { grass: 6500, gA: 0x7a6a34, gB: 0xc49a4a, flowers: [0xffb347, 0xffe08a, 0xff7a5a], fl: 26, bush: 20, fall: 'leaf', fallCol: [0xd2452f, 0xe8783a, 0xf0a040, 0xb8302a], fly: 'butterfly' },
  pine: { grass: 0, flowers: [], fl: 0, bush: 0, fall: null, fly: null },
  dead: { grass: 0, flowers: [], fl: 0, bush: 0, fall: null, fly: 'ember' },
  grave: { grass: 3500, gA: 0x34402f, gB: 0x6a7656, flowers: [0x7affd0, 0x9ad8ff], fl: 18, glowFl: true, bush: 0, fall: null, fly: 'wisp' },
  cloud: { grass: 8000, gA: 0x6aa85a, gB: 0xc8e69a, flowers: [0xffffff, 0xffc2e0, 0xb8dcff, 0xfff1a8], fl: 40, bush: 22, fall: 'petal', fallCol: [0xffc2dc, 0xffe0ee, 0xf2a6c8], fly: 'butterfly' },
};

export function decorate(world, G, kind, pal, rand, heightAt, clearOf) {
  const cfg = ZCFG[kind] || ZCFG.bamboo;
  const pond = PONDS[kind];
  const free = (x, z, pad = 0) => clearOf(x, z, pad) && (!pond || Math.hypot(x - pond.x, z - pond.z) > pond.r + 1.2 + pad);
  const noise = (x, z) => (Math.sin(x * 0.13 + z * 0.07) + Math.sin(x * 0.05 - z * 0.17 + 2.1) + Math.sin((x + z) * 0.21 + 4.3) * 0.5) / 2.5;

  // --- thảm cỏ ---
  if (cfg.grass) {
    const n = cfg.grass, im = new THREE.InstancedMesh(tuftGeo(), tmat(0xffffff, { vertexColors: true, side: THREE.DoubleSide }, { wind: { amp: 0.3 }, up: true }), n);
    const cA = new THREE.Color(cfg.gA), cB = new THREE.Color(cfg.gB);
    let k = 0;
    for (let tries = 0; k < n && tries < n * 4; tries++) {
      const a = rand() * Math.PI * 2, d = 3 + Math.sqrt(rand()) * 56, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const dens = noise(x, z) * 0.5 + 0.5;
      if (rand() > 0.12 + dens * dens * 0.88 || !free(x, z)) continue;
      const s = 0.55 + rand() * 0.45 + dens * 0.45;
      im.setMatrixAt(k, M4.compose(V.set(x, heightAt(x, z) - 0.02, z), Q.setFromEuler(E.set((rand() - 0.5) * 0.2, rand() * 6.3, (rand() - 0.5) * 0.2)), S3.set(s, s * (0.8 + rand() * 0.5), s)));
      im.setColorAt(k, C.copy(cA).lerp(cB, Math.min(1, rand() * 0.6 + dens * 0.5)));
      k++;
    }
    im.count = k; im.receiveShadow = true;
    G.add(im);
  }

  // --- cụm hoa ---
  if (cfg.fl) {
    const per = 14, n = cfg.fl * per;
    const mat = cfg.glowFl ? new THREE.MeshBasicMaterial({ vertexColors: true }) : tmat(0xffffff, { vertexColors: true }, { wind: { amp: 0.25 } });
    const im = new THREE.InstancedMesh(flowerGeo(), mat, n);
    let k = 0;
    for (let c = 0; c < cfg.fl; c++) {
      let cx, cz, t = 0;
      do { const a = rand() * Math.PI * 2, d = 7 + Math.sqrt(rand()) * 46; cx = Math.cos(a) * d; cz = Math.sin(a) * d; t++; } while (t < 10 && !free(cx, cz, 1));
      const col = cfg.flowers[Math.floor(rand() * cfg.flowers.length)];
      for (let i = 0; i < per; i++) {
        const r = Math.sqrt(rand()) * 2.2, a = rand() * 6.3, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (!free(x, z)) continue;
        const s = 1.2 + rand() * 0.9;
        im.setMatrixAt(k, M4.compose(V.set(x, heightAt(x, z), z), Q.setFromEuler(E.set((rand() - 0.5) * 0.3, rand() * 6.3, (rand() - 0.5) * 0.3)), S3.set(s, s, s)));
        im.setColorAt(k, C.set(col).multiplyScalar(cfg.glowFl ? 1.6 : 1));
        k++;
      }
    }
    im.count = k;
    G.add(im);
  }

  // --- bụi cây tròn ---
  if (cfg.bush) {
    const n = cfg.bush * 3, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), tmat(0xffffff, {}, { wind: { amp: 0.04, off: 1 }, occl: true }), n);
    im.castShadow = true; im.receiveShadow = true;
    const base = new THREE.Color(pal.leaf);
    let k = 0;
    for (let b = 0; b < cfg.bush; b++) {
      let x, z, t = 0;
      do { const a = rand() * Math.PI * 2, d = 9 + Math.sqrt(rand()) * 46; x = Math.cos(a) * d; z = Math.sin(a) * d; t++; } while (t < 10 && !free(x, z, 1.5));
      const y = heightAt(x, z), s = 0.7 + rand() * 0.5;
      for (let j = 0; j < 3; j++) {
        const ox = (j - 1) * 0.75 * s, oz = (rand() - 0.5) * 0.6, ss = s * (j === 1 ? 1 : 0.72);
        im.setMatrixAt(k, M4.compose(V.set(x + ox, y + ss * 0.55, z + oz), Q.setFromEuler(E.set(rand(), rand() * 6, rand())), S3.set(ss, ss * 0.8, ss)));
        im.setColorAt(k, C.copy(base).multiplyScalar(0.72 + rand() * 0.25).lerp(new THREE.Color(0x2f5a3a), 0.25));
        k++;
      }
      world.colliders.push({ x, z, r: 1.1 * s });
    }
    G.add(im);
  }

  if (pond) buildPond(world, G, pond, pal, rand);
  if (cfg.fall) fallers(world, G, cfg);
  if (cfg.fly === 'butterfly') butterflies(world, G, rand, false);
  if (cfg.fly === 'wisp') butterflies(world, G, rand, true);
}

// ---------- hồ: nước hoạt hoạ, viền bọt, sen & lá sen ----------
function buildPond(world, G, P, pal, rand) {
  const lvl = pondLevel(), R = P.r + 0.24;
  if (P.t === 'ice') {
    const ice = new THREE.Mesh(new THREE.CircleGeometry(P.r + 1.5, 48), tmat(0xbfe4f2, { transparent: true, opacity: 0.92 }));
    ice.rotation.x = -Math.PI / 2; ice.position.set(P.x, lvl, P.z); ice.receiveShadow = true; G.add(ice);
    const cr = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 9; i++) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 2 + rand() * 4), cr);
      l.rotation.set(-Math.PI / 2, 0, rand() * 3); l.position.set(P.x + (rand() - 0.5) * P.r, lvl + 0.01, P.z + (rand() - 0.5) * P.r); G.add(l);
    }
    world.colliders.push({ x: P.x, z: P.z, r: P.r - 0.8 });
    return;
  }
  const swamp = P.t === 'swamp';
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, C: { value: new THREE.Vector2(P.x, P.z) }, R: { value: R },
      cDeep: { value: new THREE.Color(swamp ? 0x0f2a2a : 0x1f6f8a) }, cShallow: { value: new THREE.Color(swamp ? 0x2f5a4a : 0x5fc8c0) }, cFoam: { value: new THREE.Color(swamp ? 0x8adfc0 : 0xf2fbff) },
    }]),
    vertexShader: `varying vec3 wp;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform vec2 C; uniform float R; uniform vec3 cDeep, cShallow, cFoam; varying vec3 wp;
      #include <common>
      #include <fog_pars_fragment>
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1.,0.)), f.x), mix(h2(i+vec2(0.,1.)), h2(i+vec2(1.,1.)), f.x), f.y); }
      void main(){
        float d = length(wp.xz - C) / R;
        float n = n2(wp.xz * 0.55 + uTime * 0.25) + n2(wp.xz * 1.4 - uTime * 0.2);
        vec3 col = mix(cDeep, cShallow, smoothstep(0.15, 1.0, d + (n - 1.0) * 0.1));
        float rip = sin(d * R * 2.6 - uTime * 1.4 + n * 2.5);
        col += smoothstep(0.93, 1.0, rip) * 0.07 * (1.0 - d);
        float sp = smoothstep(0.86, 0.96, n2(wp.xz * 2.4 + vec2(uTime * 0.5, -uTime * 0.35))) * smoothstep(0.7, 0.95, n2(wp.xz * 4.1 - uTime * 0.45));
        col += sp * vec3(0.9, 0.95, 1.0) * 1.6;
        float f = smoothstep(0.91, 0.985, d + (n - 1.0) * 0.03);
        float band = smoothstep(0.7, 0.74, d + n * 0.03) * (1.0 - smoothstep(0.74, 0.79, d + n * 0.03)) * (0.5 + 0.5 * sin(uTime * 1.1 + n * 3.0));
        col = mix(col, cFoam, max(f * 0.85, band * 0.35));
        gl_FragColor = vec4(col, mix(0.84, 0.96, f));
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(P.r + 1.5, 64), mat);
  water.rotation.x = -Math.PI / 2; water.position.set(P.x, lvl, P.z); water.renderOrder = 2;
  G.add(water);
  world.anim.push({ o: water, f: (o, t) => { mat.uniforms.uTime.value = t; } });
  world.colliders.push({ x: P.x, z: P.z, r: P.r - 0.6 });

  // lá sen + hoa sen
  const padM = tmat(swamp ? 0x2f5a3a : 0x4f9a4a, { side: THREE.DoubleSide });
  const padG = new THREE.CircleGeometry(0.55, 14, 0.35, Math.PI * 2 - 0.7); padG.rotateX(-Math.PI / 2);
  const pads = new THREE.InstancedMesh(padG, padM, 22);
  const lotus = [];
  for (let i = 0; i < 22; i++) {
    const a = rand() * 6.3, d = (0.25 + rand() * 0.6) * P.r, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, s = 0.7 + rand() * 0.9;
    pads.setMatrixAt(i, M4.compose(V.set(x, lvl + 0.03, z), Q.setFromEuler(E.set(0, rand() * 6.3, 0)), S3.set(s, 1, s)));
    if (i % 3 === 0) lotus.push([x + 0.1, z, s]);
  }
  G.add(pads);
  const petal = new THREE.SphereGeometry(0.16, 8, 6); petal.scale(0.55, 1, 0.3); petal.translate(0, 0.15, 0);
  const pm = swamp ? new THREE.MeshBasicMaterial({ color: 0x9affe0 }) : tmat(0xffb8d0, {}, { rim: true });
  const inner = swamp ? pm : tmat(0xfff0f4);
  const core = new THREE.MeshBasicMaterial({ color: swamp ? 0xe8fff8 : 0xffd84a });
  for (const [x, z, s] of lotus) {
    const L = new THREE.Group();
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(petal, ring ? inner : pm), a = i / 7 * Math.PI * 2 + ring * 0.45;
      m.position.set(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08); m.rotation.set(0, -a + Math.PI / 2, 0); m.rotateX(ring ? 0.35 : 0.8);
      m.scale.setScalar(ring ? 0.8 : 1); L.add(m);
    }
    const cc = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), core); cc.position.y = 0.1; L.add(cc);
    L.position.set(x, lvl + 0.05, z); L.scale.setScalar(0.9 + s * 0.4); G.add(L);
    const ph = rand() * 6;
    world.anim.push({ o: L, f: (o, t) => { o.position.y = lvl + 0.05 + Math.sin(t * 1.2 + ph) * 0.02; o.rotation.y = Math.sin(t * 0.3 + ph) * 0.2; } });
  }
}

// ---------- lá / cánh hoa rơi quanh người chơi ----------
function fallers(world, G, cfg) {
  const n = 170, petal = cfg.fall === 'petal';
  const g = petal ? new THREE.CircleGeometry(0.07, 6) : new THREE.PlaneGeometry(0.2, 0.07);
  if (petal) g.scale(1, 0.7, 1);
  const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95 }), n);
  im.frustumCulled = false;
  const P = [];
  for (let i = 0; i < n; i++) {
    P.push({ x: (Math.random() - 0.5) * 44, y: Math.random() * 14, z: (Math.random() - 0.5) * 44, rx: Math.random() * 6, ry: Math.random() * 6, sp: 0.5 + Math.random() * 0.7, ph: Math.random() * 6, rs: 1 + Math.random() * 3 });
    im.setColorAt(i, C.set(cfg.fallCol[i % cfg.fallCol.length]));
  }
  G.add(im);
  world.anim.push({ o: im, f: (o, t, dt, c) => {
    for (let i = 0; i < n; i++) {
      const p = P[i];
      p.y -= p.sp * dt; p.x += (Math.sin(t * 0.9 + p.ph) * 0.6 + 0.35) * dt; p.z += Math.cos(t * 0.7 + p.ph) * 0.4 * dt;
      p.rx += p.rs * dt; p.ry += p.rs * 0.7 * dt;
      if (p.y < -1) { p.y = 12 + Math.random() * 3; p.x = (Math.random() - 0.5) * 44; p.z = (Math.random() - 0.5) * 44; }
      // gói quanh người chơi
      if (p.x > 22) p.x -= 44; else if (p.x < -22) p.x += 44;
      if (p.z > 22) p.z -= 44; else if (p.z < -22) p.z += 44;
      o.setMatrixAt(i, M4.compose(V.set(c.x + p.x, c.y + p.y, c.z + p.z), Q.setFromEuler(E.set(p.rx, p.ry, Math.sin(t * 2 + p.ph))), S3.set(1, 1, 1)));
    }
    o.instanceMatrix.needsUpdate = true;
  } });
}

// ---------- bướm (hoặc hồn đăng ma trơi ở U Minh) ----------
function butterflies(world, G, rand, wisp) {
  const cols = wisp ? [0x7affd0, 0x9ad8ff] : [0xffd84a, 0xff9ac8, 0x9ad8ff, 0xffffff, 0xffa64a];
  const wg = new THREE.PlaneGeometry(0.22, 0.18); wg.translate(0.11, 0, 0); wg.rotateX(-Math.PI / 2);
  for (let i = 0; i < (wisp ? 10 : 12); i++) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % cols.length]).multiplyScalar(wisp ? 2 : 1), side: THREE.DoubleSide });
    const b = new THREE.Group(), L = new THREE.Mesh(wg, mat), R = new THREE.Mesh(wg, mat);
    R.scale.x = -1; b.add(L); b.add(R);
    if (wisp) { const glow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat); b.add(glow); }
    b.scale.setScalar(wisp ? 0.8 : 1);
    const st = { x: (rand() - 0.5) * 30, z: (rand() - 0.5) * 30, y: 1, tx: 0, tz: 0, ty: 1, ph: rand() * 6, t: 0 };
    b.position.set(st.x, 1, st.z); G.add(b);
    world.anim.push({ o: b, f: (o, t, dt, c) => {
      st.t -= dt;
      if (st.t <= 0 || Math.hypot(st.x - c.x, st.z - c.z) > 22) {
        // bay tới điểm mới gần người chơi
        const a = Math.random() * 6.3, d = 3 + Math.random() * 12;
        st.tx = c.x + Math.cos(a) * d; st.tz = c.z + Math.sin(a) * d; st.ty = c.y + 0.6 + Math.random() * 1.8; st.t = 2 + Math.random() * 3;
        if (Math.hypot(st.x - c.x, st.z - c.z) > 30) { st.x = st.tx; st.z = st.tz; }
      }
      const dx = st.tx - st.x, dz = st.tz - st.z, dist = Math.hypot(dx, dz) || 1, sp = wisp ? 1.2 : 2;
      st.x += dx / dist * Math.min(dist, sp * dt); st.z += dz / dist * Math.min(dist, sp * dt);
      st.y += (st.ty - st.y) * dt * 1.5;
      o.position.set(st.x, st.y + Math.sin(t * 5 + st.ph) * 0.12, st.z);
      o.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
      const f = Math.sin(t * (wisp ? 8 : 20) + st.ph) * 1.1;
      L.rotation.z = f; R.rotation.z = -f;
    } });
  }
}
