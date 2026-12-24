// Vân Kiếm Lục — Tân Thủ Thôn: làng nơi người chơi xuất hiện & hồi sinh ở mỗi vùng đất
import * as THREE from 'three';
import { mergeByMat, buildNpcs } from './npc.js';

// vùng làng (hình chữ nhật) — san phẳng đất, không mọc cây, không sinh quái
export const VILLAGE = { x0: -16, x1: 16, z0: -13, z1: 25 };
// khoảng cách từ điểm tới vùng làng (0 nếu ở trong)
export function villageDist(x, z) {
  const dx = Math.max(0, VILLAGE.x0 - x, x - VILLAGE.x1), dz = Math.max(0, VILLAGE.z0 - z, z - VILLAGE.z1);
  return Math.hypot(dx, dz);
}
export const inVillage = (x, z, pad = 0) => villageDist(x, z) <= pad;

// mái cong kiểu cổ trang: mặt cắt lõm, đầu đao hất lên; ridge song song mặt tiền (trục x)
const roofCache = new Map();
function roofGeo(W, D, H) {
  const k = `${W}|${D}|${H}`;
  if (roofCache.has(k)) return roofCache.get(k);
  const D2 = D / 2, s = new THREE.Shape(), t = 0.26;
  s.moveTo(-D2 - 0.25, 0.3);
  s.quadraticCurveTo(-D2 * 0.45, H * 0.18, 0, H);
  s.quadraticCurveTo(D2 * 0.45, H * 0.18, D2 + 0.25, 0.3);
  s.lineTo(D2 + 0.1, 0.3 - t);
  s.quadraticCurveTo(D2 * 0.45, H * 0.18 - t * 1.2, 0, H - t * 1.4);
  s.quadraticCurveTo(-D2 * 0.45, H * 0.18 - t * 1.2, -D2 - 0.1, 0.3 - t);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -W / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals();
  roofCache.set(k, g);
  return g;
}

// bảng chữ vẽ bằng canvas
function signTex(txt) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2a1a12'; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = '#e6c068'; x.lineWidth = 8; x.strokeRect(8, 8, 496, 112);
  x.fillStyle = '#f2d27a'; x.font = 'bold 64px "Noto Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// màu mái theo vùng
const ROOF = { bamboo: 0x2f5a52, maple: 0x6a2a22, pine: 0xe4ecf2, dead: 0x2a2020, grave: 0x3a3442, cloud: 0x9a3a52 };
const WALL = { bamboo: 0xeee4cf, maple: 0xeadac0, pine: 0xdfe3e6, dead: 0x9a8a80, grave: 0xb8b4a8, cloud: 0xf4ece0 };

export function buildVillage(world, G, kind, heightAt, tmat) {
  const groundY = heightAt(0, 4);
  const M = {
    stone: tmat(0xb8b0a0, {}, { be: 'da' }), wood: tmat(0x7a482c, {}, { be: 'go' }), red: tmat(0xa8352a, {}, { be: 'go', gloss: 0.3 }), dark: tmat(0x3a261a), gold: tmat(0xd9b25a),
    wall: tmat(WALL[kind] || 0xeee4cf, {}, { be: 'vua' }), roof: tmat(ROOF[kind] || 0x2f4a48, { side: THREE.DoubleSide, forceSinglePass: true, transparent: true }, { be: 'ngoi', gloss: 0.25 }),
    ridge: tmat(0x2a2a2e, { transparent: true }),
    paper: new THREE.MeshBasicMaterial({ color: 0xffd890 }), lamp: new THREE.MeshBasicMaterial({ color: 0xff9a4a }),
    cloth: tmat(0xc0392b, { side: THREE.DoubleSide }), water: tmat(0x1f4a6a),
  };
  const V = new THREE.Group(); V.name = 'village'; G.add(V);
  const box = (w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = true; o.receiveShadow = true; return o; };
  const cyl = (r0, r1, h, m, seg = 8) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.castShadow = true; return o; };
  const lantern = (grp, x, y, z, s = 1) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.22 * s, 10, 8), M.lamp); l.scale.y = 1.3; l.position.set(x, y, z); grp.add(l);
    const c1 = cyl(0.1 * s, 0.14 * s, 0.08 * s, M.dark); c1.position.set(x, y + 0.3 * s, z); grp.add(c1);
    const c2 = cyl(0.14 * s, 0.1 * s, 0.08 * s, M.dark); c2.position.set(x, y - 0.3 * s, z); grp.add(c2);
  };
  // va chạm: rải vòng tròn dọc các cạnh hình chữ nhật đã xoay
  const rectCollide = (cx, cz, w, d, yaw, pad = 0.2) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), r = 0.75;
    const pts = [];
    for (let x = -w / 2; x <= w / 2 + 1e-3; x += 1.1) { pts.push([x, -d / 2], [x, d / 2]); }
    for (let z = -d / 2; z <= d / 2 + 1e-3; z += 1.1) { pts.push([-w / 2, z], [w / 2, z]); }
    for (const [lx, lz] of pts) world.colliders.push({ x: cx + lx * c + lz * s, z: cz - lx * s + lz * c, r: r + pad });
    world.houses.push({ x: cx, z: cz, w: w + 1.4, d: d + 1.4, yaw });
  };

  // ---------- nhà ----------
  const house = (x, z, yaw, W = 6, D = 4.6, Hw = 2.6, big = false) => {
    if (world.inPool(x, z, Math.max(W, D) / 2 + 1)) return;
    const h = new THREE.Group(); h.position.set(x, groundY, z); h.rotation.y = yaw; V.add(h);
    const base = box(W + 0.9, 0.4, D + 0.9, M.stone); base.position.y = 0.2; h.add(base);
    const step = box(1.9, 0.2, 0.7, M.stone); step.position.set(0, 0.1, D / 2 + 0.75); h.add(step);
    const wall = box(W, Hw, D, M.wall); wall.position.y = 0.4 + Hw / 2; h.add(wall);
    // cột gỗ & xà
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = cyl(0.15, 0.17, Hw, M.wood); p.position.set(sx * W / 2, 0.4 + Hw / 2, sz * D / 2); h.add(p); }
    for (const sx of [-1, 1]) { const p = cyl(0.13, 0.15, Hw, M.red); p.position.set(sx * 1.1, 0.4 + Hw / 2, D / 2 + 0.02); h.add(p); }
    const beam = box(W + 0.2, 0.26, D + 0.2, M.wood); beam.position.y = 0.4 + Hw - 0.05; h.add(beam);
    const sill = box(W + 0.05, 0.16, D + 0.05, M.wood); sill.position.y = 0.48; h.add(sill);
    // cửa & khung đỏ
    const door = box(1.3, 2.0, 0.08, M.dark); door.position.set(0, 0.4 + 1.0, D / 2 + 0.04); h.add(door);
    const seam = box(0.04, 1.9, 0.1, M.gold); seam.position.set(0, 0.4 + 1.0, D / 2 + 0.06); h.add(seam);
    const lint = box(1.8, 0.2, 0.14, M.red); lint.position.set(0, 0.4 + 2.1, D / 2 + 0.06); h.add(lint);
    // cửa sổ song gỗ, giấy sáng ấm
    for (const sx of [-1, 1]) {
      const wx = sx * (W / 2 - 1.15);
      const fr = box(1.0, 0.85, 0.07, M.wood); fr.position.set(wx, 0.4 + 1.55, D / 2 + 0.04); h.add(fr);
      const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.68), M.paper); pp.position.set(wx, 0.4 + 1.55, D / 2 + 0.085); h.add(pp);
      for (let i = -1; i <= 1; i++) { const b = box(0.04, 0.7, 0.04, M.wood); b.position.set(wx + i * 0.22, 0.4 + 1.55, D / 2 + 0.1); h.add(b); }
      const hb = box(0.84, 0.04, 0.04, M.wood); hb.position.set(wx, 0.4 + 1.55, D / 2 + 0.1); h.add(hb);
      const sw = box(0.07, 0.75, 0.9, M.wood); sw.position.set(sx * (W / 2 + 0.03), 0.4 + 1.55, 0); h.add(sw);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.6), M.paper); sp.rotation.y = sx * Math.PI / 2; sp.position.set(sx * (W / 2 + 0.075), 0.4 + 1.55, 0); h.add(sp);
    }
    lantern(h, -1.1, 0.4 + 2.0, D / 2 + 0.35); lantern(h, 1.1, 0.4 + 2.0, D / 2 + 0.35);
    // mái
    const rH = big ? 2.2 : 1.7, top = 0.4 + Hw + 0.1;
    const roof = new THREE.Mesh(roofGeo(W + 1.6, D + 1.9, rH), M.roof); roof.position.y = top; roof.castShadow = true; roof.receiveShadow = true; h.add(roof);
    const ridge = box(W + 0.9, 0.3, 0.34, M.ridge); ridge.position.y = top + rH - 0.12; h.add(ridge);
    for (const sx of [-1, 1]) {
      const o = box(0.5, 0.18, 0.3, M.ridge); o.position.set(sx * (W / 2 + 0.55), top + rH + 0.08, 0); o.rotation.z = sx * 0.5; h.add(o);
    }
    if (big) {
      // đại sảnh: mái hai tầng & biển hiệu
      const r2 = new THREE.Mesh(roofGeo(W * 0.62, D * 0.6, 1.4), M.roof); r2.position.y = top + rH - 0.2; r2.castShadow = true; h.add(r2);
      const rr = box(W * 0.62 + 0.5, 0.26, 0.3, M.ridge); rr.position.y = top + rH + 1.08; h.add(rr);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: signTex('Tàng Kinh Các') })); pl.position.set(0, 0.4 + Hw - 0.42, D / 2 + 0.12); h.add(pl);
    }
    rectCollide(x, z, W + 0.6, D + 0.6, yaw);
    world.fades.push({ x, z, y: groundY + top, r: Math.max(W, D) / 2 + 1.2, mats: [M.roof, M.ridge], o: 1 });
  };

  // ---------- cổng làng ----------
  const gate = (z) => {
    const g = new THREE.Group(); g.position.set(0, groundY, z); V.add(g);
    for (const sx of [-1, 1]) {
      const p = cyl(0.26, 0.3, 4.6, M.red, 10); p.position.set(sx * 2.7, 2.3, 0); g.add(p);
      const b = box(0.9, 0.5, 0.9, M.stone); b.position.set(sx * 2.7, 0.25, 0); g.add(b);
      world.colliders.push({ x: sx * 2.7, z, r: 0.55 });
    }
    // phần trên của cổng tách riêng: camera lùi vào dưới xà thì ẩn đi cho khỏi che mắt
    const top = new THREE.Group(); top.position.copy(g.position); G.add(top); world.anim.push({ o: top, f: o => { const c = world.camPos; o.visible = !(c && Math.abs(c.x) < 5 && Math.abs(c.z - z) < 2.6 && c.y > groundY + 1.6); } });
    const beam1 = box(6.8, 0.36, 0.4, M.red); beam1.position.y = 3.7; top.add(beam1);
    const beam2 = box(7.4, 0.28, 0.46, M.wood); beam2.position.y = 4.45; top.add(beam2);
    const smat = new THREE.MeshBasicMaterial({ map: signTex(['Tân Thủ Thôn', 'Phong Diệp Trấn', 'Tuyết Nguyên Trấn', 'Hỏa Vân Trấn', 'Thủ Mộ Thôn', 'Vân Cảng Trấn', 'Vọng Hải Trấn', 'Đà Linh Trấn'][world.map?.qs || 0]) });
    for (const sz of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), smat); sg.position.set(0, 4.08, sz * 0.23); sg.rotation.y = sz > 0 ? 0 : Math.PI; top.add(sg); }
    const roof = new THREE.Mesh(roofGeo(8.2, 1.9, 0.9), M.roof); roof.position.y = 4.55; roof.castShadow = true; top.add(roof);
    const rd = box(7.6, 0.22, 0.26, M.ridge); rd.position.y = 5.38; top.add(rd);
    lantern(top, -1.6, 3.15, 0, 1.1); lantern(top, 1.6, 3.15, 0, 1.1); mergeByMat(top);
    // hàng rào hai bên cổng
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = sx * (3.6 + i * 1.15);
        const p = box(0.16, 1.2, 0.16, M.wood); p.position.set(x, 0.6, 0); g.add(p);
        world.colliders.push({ x, z, r: 0.45 });
      }
      for (const y of [0.45, 0.95]) { const r = box(6.0, 0.1, 0.08, M.wood); r.position.set(sx * (3.6 + 2.9), y, 0); g.add(r); }
    }
  };

  // ---------- giếng, sạp hàng, đèn đường, thùng gỗ ----------
  const well = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, groundY, z); V.add(g);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.8, 18, 1, true), M.stone); ring.material.side = THREE.DoubleSide; ring.position.y = 0.4; ring.castShadow = true; g.add(ring);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.1, 6, 20), M.stone); lip.rotation.x = Math.PI / 2; lip.position.y = 0.8; g.add(lip);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.9, 18), M.water); w.rotation.x = -Math.PI / 2; w.position.y = 0.35; g.add(w);
    for (const sx of [-1, 1]) { const p = box(0.12, 2.0, 0.12, M.wood); p.position.set(sx * 0.95, 1.0, 0); g.add(p); }
    const ax = cyl(0.06, 0.06, 2.0, M.wood); ax.rotation.z = Math.PI / 2; ax.position.y = 1.55; g.add(ax);
    const roof = new THREE.Mesh(roofGeo(2.6, 1.8, 0.6), M.roof); roof.position.y = 1.95; roof.castShadow = true; g.add(roof);
    world.colliders.push({ x, z, r: 1.15 });
  };
  const stall = (x, z, yaw) => {
    const g = new THREE.Group(); g.position.set(x, groundY, z); g.rotation.y = yaw; V.add(g);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = box(0.1, 2.1, 0.1, M.wood); p.position.set(sx * 1.2, 1.05, sz * 0.7); g.add(p); }
    const t = box(2.3, 0.12, 1.3, M.wood); t.position.y = 0.85; g.add(t);
    const t2 = box(2.2, 0.75, 0.08, M.wood); t2.position.set(0, 0.45, 0.62); g.add(t2);
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.9), M.cloth); cl.rotation.x = -Math.PI / 2 + 0.28; cl.position.y = 2.2; cl.castShadow = true; g.add(cl);
    // hàng hóa: bình, hũ, cuộn vải
    const cols = [0x4a7ab8, 0xd8b25a, 0x7ab86a, 0xb85a4a];
    for (let i = 0; i < 4; i++) { const v = cyl(0.13, 0.16, 0.32, tmat(cols[i]), 8); v.position.set(-0.8 + i * 0.52, 1.07, 0.1); g.add(v); }
    world.colliders.push({ x, z, r: 1.35 }); world.camBlocks.push({ x, z, r: 1.75, h: groundY + 2.9 });
  };
  const lampPost = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, groundY, z); V.add(g);
    const p = cyl(0.07, 0.09, 3.0, M.dark); p.position.y = 1.5; g.add(p);
    const arm = box(0.7, 0.06, 0.06, M.dark); arm.position.set(0.3, 2.9, 0); g.add(arm);
    lantern(g, 0.6, 2.55, 0, 1.1);
    world.colliders.push({ x, z, r: 0.3 });
  };
  const crates = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, groundY, z); V.add(g);
    const a = box(0.8, 0.8, 0.8, M.wood); a.position.set(0, 0.4, 0); g.add(a);
    const b = box(0.6, 0.6, 0.6, M.wood); b.position.set(0.75, 0.3, 0.2); b.rotation.y = 0.4; g.add(b);
    const c = cyl(0.35, 0.35, 0.9, tmat(0x7a4a2a), 12); c.position.set(-0.7, 0.45, 0.3); g.add(c);
    world.colliders.push({ x, z, r: 1.0 });
  };
  // ---------- nền đá lát đường chính ----------
  const road = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 34), tmat(0xb5aa94, {}, { be: 'lat' })); road.rotation.x = -Math.PI / 2; road.position.set(0, groundY + 0.03, 4); road.receiveShadow = true; V.add(road);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32), tmat(0xb5aa94, {}, { be: 'lat' })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, groundY + 0.035, -4); plaza.receiveShadow = true; V.add(plaza);

  // bố cục: hai dãy nhà hai bên đường, đại sảnh cuối làng, cổng làng phía nam
  house(-11.5, -4, Math.PI / 2);
  house(11.5, -4, -Math.PI / 2);
  house(-11.5, 5, Math.PI / 2, 5.4, 4.4);
  house(11.5, 5, -Math.PI / 2, 5.4, 4.4);
  house(-10, 16, Math.PI / 2 - 0.35, 5.6, 4.4);
  house(10, 16, -Math.PI / 2 + 0.35, 5.6, 4.4);
  house(0, 21.5, Math.PI, 9, 5.6, 3.1, true);
  gate(-12);
  well(-5.5, 1.5);
  stall(7.0, -7.2, -Math.PI / 2 + 0.2);
  stall(-7.0, -8.6, Math.PI / 2 - 0.2);
  for (const [x, z] of [[-2.4, -10], [2.4, -10], [-2.4, 0], [2.4, 0], [-2.6, 15], [2.6, 15]]) lampPost(x, z);
  crates(7.8, 1.5); crates(-7.6, 10.5);
  // Tụ Linh Đài: giữa đình làng, bồ đoàn trong vòng linh thạch; ngồi thiền ở đây nhanh hơn
  const A = new THREE.Group(); A.position.set(0, groundY + 0.6, 10); V.add(A);
  const disc = cyl(2.5, 2.55, 0.05, tmat(0xe2dccb), 32), inner = cyl(1.15, 1.2, 0.05, tmat(0x5fb8a4), 32), cushion = cyl(0.52, 0.58, 0.1, tmat(0xc89a4a), 20);
  disc.position.y = 0.02; inner.position.y = 0.045; cushion.position.y = 0.11; disc.receiveShadow = inner.receiveShadow = true; A.add(disc, inner, cushion);
  const spirit = tmat(0x9ff5e0, { emissive: 0x2fae94 });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), spirit); c.position.set(Math.cos(a) * 2.2, 0.2, Math.sin(a) * 2.2); c.scale.y = 1.3; A.add(c); }
  world.altar = { x: 0, z: 10, r: 3.1 };
  mergeByMat(V); // ~380 khối rời -> hơn chục lưới
  buildNpcs(world, G, heightAt);
  return V;
}
