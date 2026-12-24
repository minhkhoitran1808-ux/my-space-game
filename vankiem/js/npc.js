// Vân Kiếm Lục — cư dân Tân Thủ Thôn: dựng người, gộp khối thành một lưới để vẽ nhẹ, bảng tên & dấu nhiệm vụ
import * as THREE from 'three';
import { buildHero, buildCreature, part, SPH } from './models.js';
import { lop, strand } from './hero.js';
import { NPCS } from './data.js';
import { QSET } from './quest2.js';

// gộp mọi lưới con dùng chung vật liệu thành một (giảm mạnh số lệnh vẽ)
export function mergeByMat(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), by = new Map(), old = [];
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const k = o.material.uuid + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
    if (!by.has(k)) by.set(k, { m: o.material, c: o.castShadow, r: o.receiveShadow, l: [] });
    by.get(k).l.push(o); old.push(o);
  });
  const out = [];
  for (const { m, c, r, l } of by.values()) {
    const g = joinGeo(l, inv, false);
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = c; mesh.receiveShadow = r; out.push(mesh);
  }
  for (const o of old) { o.removeFromParent(); o.geometry.dispose(); }
  root.clear(); root.add(...out);
}
function joinGeo(list, inv, color) {
  const gs = list.map(o => {
    const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    return [g, o.material, o.geometry.userData.lop];
  });
  const n = gs.reduce((a, [g]) => a + g.attributes.position.count, 0);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), C = color ? new Float32Array(n * 3) : null;
  let i = 0;
  for (const [g, m, own] of gs) {
    const k = g.attributes.position.count;
    P.set(g.attributes.position.array.subarray(0, k * 3), i * 3); N.set(g.attributes.normal.array.subarray(0, k * 3), i * 3);
    if (g.attributes.uv) T.set(g.attributes.uv.array.subarray(0, k * 2), i * 2);
    if (C && !own) for (let j = i; j < i + k; j++) T[j * 2] = m.userData.k ?? 6; // đồ nghề, đồng phục: chất liệu trơn
    const v = g.attributes.color;
    if (C) for (let j = 0; j < k; j++) { C[(i + j) * 3] = m.color.r * (v ? v.getX(j) : 1); C[(i + j) * 3 + 1] = m.color.g * (v ? v.getY(j) : 1); C[(i + j) * 3 + 2] = m.color.b * (v ? v.getZ(j) : 1); }
    i += k; g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.computeBoundingSphere();
  return g;
}
// một mẫu vật (người, thú) -> đúng một lưới, màu nằm trong đỉnh
function bake(root) {
  root.updateMatrixWorld(true);
  const l = []; const walk = o => { if (!o.visible) return; if (o.isMesh) l.push(o); o.children.forEach(walk); }; walk(root);
  const mesh = new THREE.Mesh(joinGeo(l, root.matrixWorld.clone().invert(), true), bakeMat());
  mesh.castShadow = true;
  return mesh;
}

// Người sống gồm chừng ba chục mảnh, mỗi mảnh gắn cứng vào một khớp. Gộp hết vào MỘT lưới có xương:
// mỗi mảnh cũ thành một "xương", nên tay chân vẫn cử động y như trước mà chỉ tốn một lệnh vẽ.
export function skinJoin(root, h) { // h: nhân vật chơi được — kiếm để rời vì còn đổi theo đồ đang cầm
  if (h?.joined) return h.joined; const keep = h?.sword;
  root.updateMatrixWorld(true);
  const l = [], walk = o => { if (!o.visible || o === keep) return; if (o.isMesh && !o.isSkinnedMesh && !o.material.transparent && !o.material.map && Math.abs(o.matrixWorld.determinant()) > 1e-12) l.push(o); o.children.forEach(walk); };
  walk(root); if (l.length < 2) return null;
  const inv = root.matrixWorld.clone().invert(), g = joinGeo(l, inv, true), n = g.attributes.position.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  let i = 0; l.forEach((o, b) => { const k = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; for (let j = 0; j < k; j++, i++) { I[i * 4] = b; W[i * 4] = 1; } });
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  const m = new THREE.SkinnedMesh(g, bakeMat()); m.castShadow = true;
  root.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(l));
  m.boundingSphere = g.boundingSphere.clone(); m.boundingSphere.radius *= 1.5; // tay vung ra ngoài vẫn không bị cắt mất
  for (const o of l) o.layers.disableAll(); // mảnh cũ chỉ còn làm xương, không vẽ nữa
  if (h) { m.material.userData.em = m.material.emissive.clone(); h.M.list.push(m.material); h.joined = m; }
  return m;
}
const bakeMat = () => lop(new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide }));

function label(txt, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,18,16,.9)';
  x.font = '700 50px "Noto Serif", serif'; x.lineWidth = 10; x.strokeText(txt, 256, 54); x.fillStyle = '#ffe9b0'; x.fillText(txt, 256, 54);
  x.font = '600 34px "Be Vietnam Pro", sans-serif'; x.lineWidth = 8; x.strokeText(sub, 256, 104); x.fillStyle = '#a9e6d4'; x.fillText(sub, 256, 104);
  return sprite(c, 2.6, 0.65);
}
function mark(ch, col) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 112px "Noto Serif", serif'; x.lineWidth = 16; x.lineJoin = 'round';
  x.strokeStyle = '#3a2408'; x.strokeText(ch, 64, 66); x.fillStyle = col; x.fillText(ch, 64, 66);
  return sprite(c, 0.8, 0.8);
}
function sprite(c, w, h) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(w, h, 1); s.renderOrder = 8;
  return s;
}

// dựng người có đồ nghề; tay giữ theo dáng nghề nghiệp
export function rig(D) {
  const h = buildHero(D.look.kit ? D.look : { ...D.look, lite: 1 });
  h.sword.visible = false;
  h.pose({ mode: 'idle', t: 0.4, spd: 0 }, 9);
  const [L, R] = h.arms, M = h.M, box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), cone = new THREE.ConeGeometry(1, 1, 14);
  const wood = M.get(0x7a4a2a), iron = M.get(0x5a6068); iron.userData.k = 3;
  // râu: hai vế ria và chòm râu nhiều lọn, chừa miệng. l: dài, w: rộng
  const beard = (c, l, w) => {
    const m = M.get(c, { side: THREE.DoubleSide }), f = (p, r) => { const g = strand(p, r, 0.5, [0, 0.2, 1], 9); geos.push(g); part(h.head, g, m); }; m.userData.k = 2;
    for (const s of [-1, 1]) { f([[0.006 * s, -0.052, 0.163], [0.036 * s, -0.062, 0.158], [0.066 * s, -0.1, 0.132], [0.072 * s, -0.11 - l * 0.35, 0.128]], [0.007, 0.012, 0.01, 0.002]); f([[0.128 * s, -0.02, 0.05], [0.112 * s, -0.09, 0.08], [0.082 * s, -0.14, 0.112], [0.05 * s, -0.15 - l * 0.5, 0.125]], [0.008, 0.02, 0.024, 0.003]); }
    for (let i = -2; i <= 2; i++) f([[i * 0.017, -0.118, 0.136], [i * w * 0.5, -0.125 - l * 0.4, 0.158], [i * w * 0.42, -0.125 - l * (1 - Math.abs(i) * 0.14), 0.142]], [0.016, 0.021, 0.002]);
  };
  const geos = [box, cyl, cone];
  L.sh.rotation.set(0.05, 0, -0.12); L.el.rotation.x = -0.15; R.sh.rotation.set(0.05, 0, 0.12); R.el.rotation.x = -0.15;
  if (D.prop === 'elder') {
    if (!D.look.sex) beard(0xe4e4de, 0.34, 0.05);
    R.sh.rotation.set(-0.75, 0, 0.1); R.el.rotation.x = -0.6; // chống gậy
    part(h.root, cyl, wood, [0.36, 0.85, 0.52], [0.03, 1.7, 0.03]); part(h.root, SPH(), M.get(0x6fd0a8), [0.36, 1.74, 0.52], 0.08);
  } else if (D.prop === 'smith') {
    beard(D.look.hair ?? 0x2a1c14, 0.1, 0.05);
    part(h.skirt, box, M.get(0x5a3622), [0, -0.2, 0.31], [0.36, 0.66, 0.03], [-0.28, 0, 0]);
    R.sh.rotation.set(-0.5, 0, 0.2); R.el.rotation.x = -1.2;
    part(R.hand, cyl, wood, [0, 0, 0.16], [0.025, 0.6, 0.025], [Math.PI / 2, 0, 0]); part(R.hand, box, iron, [0, 0, 0.45], [0.16, 0.3, 0.16]);
  } else if (D.prop === 'hat') {
    part(h.head, cone, M.get(0xd8b870), [0, 0.22, 0], [0.42, 0.22, 0.42]);
    L.sh.rotation.set(-0.6, 0, 0.35); L.el.rotation.x = -1.1; R.sh.rotation.set(-0.6, 0, -0.35); R.el.rotation.x = -1.1;
    part(h.chest, box, M.get(0xc0392b), [0, 0.22, 0.42], [0.3, 0.2, 0.2]);
  } else if (D.prop === 'fish') { // nón lá, râu bạc, cần câu vác vai
    part(h.head, cone, M.get(0xd8b870), [0, 0.22, 0], [0.42, 0.22, 0.42]); beard(0xe4e4de, 0.2, 0.045);
    R.sh.rotation.set(-0.7, 0, 0.12); R.el.rotation.x = -1.2; part(h.root, cyl, wood, [0.34, 1.75, -0.25], [0.02, 2.9, 0.02], [-0.75, 0, 0]); part(h.hips, box, M.get(0xa8824a), [-0.32, -0.05, -0.05], [0.2, 0.26, 0.24]);
  } else if (D.prop === 'gourd') {
    const o = M.get(0xc98a3a); part(h.hips, SPH(), o, [-0.3, -0.12, 0.1], 0.1); part(h.hips, SPH(), o, [-0.3, 0.02, 0.1], 0.065);
    part(h.chest, box, M.get(0x8a6a42), [0, 0.3, -0.32], [0.42, 0.5, 0.26]);
    for (let i = 0; i < 4; i++) part(h.chest, cone, M.get(0x6fb050), [-0.14 + i * 0.09, 0.64, -0.32], [0.05, 0.22, 0.05], [0, 0, (i - 1.5) * 0.2]);
  } else if (D.prop === 'sword') {
    h.sword.visible = true; h.arms[1].sh.rotation.set(-0.5, 0, 0.15); h.arms[1].el.rotation.x = -0.5; h.sword.rotation.set(-0.2 + Math.PI / 2 * 1.5, 0, 0);
  } else if (D.prop === 'student') {
    L.sh.rotation.set(0.1, 0, -0.16); L.el.rotation.x = -0.25; R.sh.rotation.set(-0.35, 0, 2.45); R.el.rotation.x = -0.45; // giơ tay chào
  } else if (D.prop === 'pet') {
    L.sh.rotation.set(-0.6, 0, -0.25); L.el.rotation.x = -0.9;
    const c = buildCreature('quad', { body: 0xf4f1ea, acc: 0xffb3c6, ear: 'long', size: 0.6, legs: 0.5 }); c.root.position.set(0.8, 0, 0.35); c.root.rotation.y = -0.4; h.root.add(c.root);
  }
  const arms = [L.sh, L.el, R.sh, R.el].map(o => o.rotation.clone());
  return { h, arms, geos };
}
// bản tĩnh gộp một lưới: dùng khi đứng xa
function person(D) {
  const { h, geos } = rig(D);
  // mặt vẽ là một tấm trong suốt riêng, phần còn lại gộp thành một lưới
  let face; if (h.faceMesh) { h.root.updateMatrixWorld(true); face = new THREE.Mesh(h.faceMesh.geometry, h.faceM); h.root.matrixWorld.clone().invert().multiply(h.faceMesh.matrixWorld).decompose(face.position, face.quaternion, face.scale); face.renderOrder = 1; h.faceMesh.visible = false; }
  const mesh = bake(h.root); for (const m of h.M.list) if (m !== h.faceM) m.dispose();
  if (face) mesh.add(face);
  geos.forEach(g => g.dispose());
  return mesh;
}

// dựng cư dân; trả về danh sách để game dò khoảng cách. quest(id) -> 'done' | 'new' | ''
export function buildNpcs(world, G, heightAt) {
  if (world.map) for (const D of QSET[world.map.qs]?.N || []) if (D.x0) { D.x = D.x0; D.z = D.z0; }
  world.npcs = [...NPCS, ...(world.map?.q1 ? QSET[world.map.qs].N : [])].map((D, i) => {
    const g = new THREE.Group(); g.position.set(D.x, heightAt(D.x, D.z) + 0.03, D.z); g.rotation.y = D.yaw; G.add(g);
    const mesh = person(D); g.add(mesh);
    const lb = label(D.n, D.job); lb.position.y = 2.35; g.add(lb);
    const N = { D, pos: g.position, root: g, mesh, lb };
    if (D.quest || D.q1) { N.m1 = mark('!', '#ffd23a'); N.m2 = mark('?', '#8affc0'); for (const m of [N.m1, N.m2]) { m.position.y = 3.0; m.visible = false; g.add(m); } }
    if (D.id !== 'ngu' && D.id !== 'cuu' && !D.from) world.colliders.push({ x: D.x, z: D.z, r: 0.45 });
    // lại gần thì đổi sang người thật: thở, chớp mắt, chuyển trọng tâm, đưa mắt nhìn theo khách
    const live = (on, t, dt, face) => {
      if (on && !N.live) { N.live = rig(D); skinJoin(N.live.h.root); g.add(N.live.h.root); }
      if (N.live) N.live.h.root.visible = on; mesh.visible = !on; if (!on) return;
      const { h, arms } = N.live, A = [h.arms[0].sh, h.arms[0].el, h.arms[1].sh, h.arms[1].el], b = Math.sin(t * 2.2 + i), w = Math.sin(t * 0.7 + i * 1.7);
      h.gaze = face === null ? undefined : (h.gaze || 0) + (Math.max(-0.75, Math.min(0.75, face)) - (h.gaze || 0)) * Math.min(1, dt * 4);
      h.pose({ mode: 'idle', t: t + i * 9, spd: 0 }, dt);
      A.forEach((o, k) => o.rotation.copy(arms[k])); A[0].rotation.x += b * 0.015 + w * 0.02; A[1].rotation.x += w * 0.04; A[2].rotation.x += b * 0.015;
      if (D.prop === 'student') { A[2].rotation.z += Math.sin(t * 5) * 0.16; A[3].rotation.z = Math.sin(t * 5 - 0.6) * 0.22; } // vẫy tay
      if (D.prop === 'smith') { const q = (t * 0.7) % 1, k = q < 0.6 ? Math.sin(q / 0.6 * 1.57) : 1 - Math.pow((q - 0.6) / 0.4, 0.6); A[2].rotation.x -= k * 0.55; A[3].rotation.x -= k * 0.35; } // nện búa
      if (D.prop === 'pet') A[0].rotation.x += Math.max(0, w) * 0.2;
    };
    world.anim.push({ o: g, f: (o, t, dt, c) => {
      if (world.map && !(o.visible = !D.hide && Math.hypot(c.x - D.x, c.z - D.z) < (world.map.walls ? 48 : 62))) return;
      const dx = c.x - D.x, dz = c.z - D.z, d = Math.hypot(dx, dz);
      const want = d < 6 ? Math.atan2(dx, dz) : D.yaw, df = Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y));
      o.rotation.y += df * Math.min(1, dt * 4);
      const near = d < 13 && world.q !== 'ultra' && (d < 7 || world.npcs?.filter(n => n.d < d).length < 3); N.d = d; live(near, t, dt, d < 9 ? Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y)) : null);
      mesh.scale.y = 1 + Math.sin(t * 2 + i) * 0.008; mesh.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.012;
      lb.visible = d < 16;
      if (N.m1) { N.m1.position.y = N.m2.position.y = 3.05 + Math.sin(t * 3) * 0.1; }
    } });
    return N;
  });
}
