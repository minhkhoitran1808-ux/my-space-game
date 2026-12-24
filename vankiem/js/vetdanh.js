// Vân Kiếm Lục — hình của đòn đánh thường, kiếm khí, mưa kiếm và lóe sáng lúc khởi chiêu
import * as THREE from 'three';
import { ELEM } from './data.js';
import { rnd, pick } from './state.js';
import { sfx } from './audio.js';
import { crescentGeo, crescentMat, sigilMesh, flyingSword, setOpacity, glowMat } from './fxlib.js';

const V3 = THREE.Vector3;
const FXG = {}, fxg = (k, f) => FXG[k] || (FXG[k] = f());
const addMat = (c, o = 0.9) => glowMat(c, 1.7, o);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dirOf = y => new V3(Math.sin(y), 0, Math.cos(y));

// vệt kiếm của đòn đánh thường: 2 nhát quét ngang (trái->phải, phải->trái) và 1 nhát đâm thẳng
export function swingFx(g, u, f) {
  const col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a);
  const y = u.pos.y + 1.05;
  if (u.isPlayer) sfx('swing', u.combo);
  if (u.combo !== 3) {
    const d = u.combo === 1 ? 1 : -1; // 1: trái -> phải
    const mesh = new THREE.Mesh(crescentGeo(), crescentMat(col));
    mesh.position.set(u.pos.x, y, u.pos.z);
    mesh.rotation.set(0, u.yaw + d * 0.9, d * 0.14); mesh.scale.set(1.15, 1, 0.55); mesh.renderOrder = 6;
    g.scene.add(mesh);
    g.fx.push({ kind: 'swing', mesh, t: 0, upd: (fx, dt) => {
      const k = fx.t / 0.22, m = Math.min(1, k * 1.5);
      mesh.rotation.y = u.yaw + d * (0.9 - 1.8 * m);
      mesh.scale.set(1.15 + k * 0.25, 1, 0.55 + m * 0.75);
      mesh.material.uniforms.uOp.value = Math.max(0, 1 - k * k);
      return k >= 1;
    } });
    const sp = u.pos.clone().addScaledVector(f, 1.8);
    g.parts.emit(sp.x, y, sp.z, { n: 8, col, col2: 0xffffff, spd: 4, life: 0.25, size: 0.2, flat: true });
  } else {
    // mũi đâm: cột sáng mảnh phóng dọc hướng nhìn + vòng xung kích ở mũi
    const geo = fxg('thrust', () => { const g = new THREE.ConeGeometry(0.22, 4.6, 10, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 2.3); return g; });
    const mat = glowMat(col, 2.2, 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(u.pos.x, y, u.pos.z); mesh.rotation.y = u.yaw; mesh.renderOrder = 6;
    g.scene.add(mesh);
    g.fx.push({ kind: 'thrust', mesh, t: 0, upd: (fx) => {
      const k = fx.t / 0.24;
      mesh.scale.set(1 - k * 0.6, 1 - k * 0.6, 0.5 + Math.min(1, k * 3) * 0.7);
      mat.opacity = 0.9 * (1 - k);
      return k >= 1;
    } });
    const tp = u.pos.clone().addScaledVector(f, 4.2);
    const rg = new THREE.Mesh(fxg('ring', () => new THREE.RingGeometry(0.6, 0.95, 32)), addMat(col, 0.9));
    rg.position.set(tp.x, y, tp.z); rg.rotation.y = u.yaw; g.scene.add(rg);
    g.fx.push({ kind: 'thrustRing', mesh: rg, t: 0, upd: (fx) => { const k = fx.t / 0.3; rg.scale.setScalar(0.4 + k * 1.6); rg.material.opacity = 0.9 * (1 - k); return k >= 1; } });
    g.parts.emit(tp.x, y, tp.z, { n: 14, col, col2: 0xffffff, spd: 6, life: 0.3, size: 0.24 });
  }
}
export function wave(g, u, mul, scale = 1, cosmetic = false, el = null) {
  const col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a);
  const mesh = new THREE.Mesh(crescentGeo(), crescentMat(col));
  const f = dirOf(u.yaw).clone();
  mesh.position.copy(u.pos).add(f.clone().multiplyScalar(1)); mesh.position.y += 1.0;
  mesh.rotation.set(0, u.yaw, (Math.random() < 0.5 ? -1 : 1) * rnd(0.45, 0.8)); mesh.scale.setScalar(scale * 1.15);
  g.scene.add(mesh);
  g.parts.emit(mesh.position.x, mesh.position.y, mesh.position.z, { n: 16, col, col2: 0xffffff, spd: 5, life: 0.35, size: 0.28, flat: true });
  g.projs.push({ kind: 'wave', src: u, team: u.team, mesh, vel: f.multiplyScalar(24), life: 0.85, r: 1.6 * scale, mul, hit: new Set(), pierce: true, cosmetic, el });
}
export function swordRain(g, u, c, mul, cosmetic = false, o = {}) {
  const col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a);
  const R = o.r || 3.4, N = o.n || 10;
  // trận pháp phù văn dưới chân mục tiêu
  if (o.sigil !== false) {
    const sg = sigilMesh(col, R + 0.4, 0); sg.position.set(c.x, g.ground(c.x, c.z) + 0.07, c.z); g.scene.add(sg);
    g.fx.push({ kind: 'sigil', mesh: sg, t: 0, dur: 1.5, spin: 1.2 });
  }
  for (let i = 0; i < N; i++) {
    const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * R;
    const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, gy = g.ground(x, z);
    const mesh = flyingSword(col);
    mesh.rotation.set(Math.PI + rnd(-0.12, 0.12), rnd(0, 6.28), rnd(-0.12, 0.12)); mesh.position.set(x, gy + 14, z); mesh.visible = false;
    g.scene.add(mesh);
    g.fx.push({ kind: 'sword', mesh, col, t: -i * 0.07 - 0.25, x, z, gy, src: u, mul, cosmetic, el: o.el, aim: !cosmetic && i < N * (o.aim || 0) ? { c, R } : null });
  }
  g.ring(c, col, R + 0.2, 0.9, 0.25);
}
// một thanh kiếm của mưa kiếm: f.t âm là còn chờ. Thời điểm chạm đất (0,22 giây) và sát thương không được đổi
export function kiemRoi(g, f, dt) {
  if (f.t >= 0) {
    if (f.aim) { const L = g.foes(f.src).filter(o => d2(o.pos, f.aim.c) < f.aim.R + 3), o = L.length && pick(L); f.aim = null; if (o) { f.x = o.pos.x + rnd(-0.5, 0.5); f.z = o.pos.z + rnd(-0.5, 0.5); f.gy = g.ground(f.x, f.z); f.mesh.position.set(f.x, f.gy + 14, f.z); } }
    f.mesh.visible = true;
    const k = Math.min(1, f.t / 0.22);
    f.mesh.position.y = f.gy + 14 * (1 - k * k) + 0.2;
    if (k >= 1 && !f.landed) {
      f.landed = true;
      g.parts.emit(f.x, f.gy + 0.2, f.z, { n: 14, col: f.col, col2: 0xffffff, spd: 5, life: 0.45, size: 0.3, flat: true });
      g.ring({ x: f.x, z: f.z }, f.col, 1.6, 0.35);
      if (!f.cosmetic) for (const o of g.foes(f.src)) if (Math.hypot(o.pos.x - f.x, o.pos.z - f.z) < 1.9 + o.r) g.damage(f.src, o, f.mul, { el: f.el });
      if (f.src.isPlayer) g.shake = Math.max(g.shake, 0.08);
    }
    if (f.landed) setOpacity(f.mesh, Math.max(0, 1 - (f.t - 0.22) * 2.6));
    return f.t > 0.6;
  }
  return false;
}
// lóe sáng lúc khởi chiêu, gọi cho mọi chiêu. id: mã chiêu, el: hệ ('kim' là Kim Quang)
export function khoiChieu(g, u, id, el) {
  const c = ELEM[el]?.c || 0xffd76a;
  g.parts.emit(u.pos.x, u.pos.y + 1.1, u.pos.z, { n: 10, col: c, col2: 0xffffff, spd: 3, life: 0.3, size: 0.26, grav: 0, up: 0.4 });
}
