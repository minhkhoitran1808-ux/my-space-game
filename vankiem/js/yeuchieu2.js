// Vân Kiếm Lục — chiêu của yêu thú Huyết Phong Lâm. Dùng chung đồ nghề với yeuchieu.js (truyền vào qua H).
import * as THREE from 'three';
import { rnd } from './state.js';
import { warnFan, warnDisc } from './fxlib.js';
import { eye, sight, autoSees, watch } from './nedon.js';

const V3 = THREE.Vector3, TAU = 6.2832, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cl = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const keep = m => (m.__keep = true, m), cache = {}, once = (k, f) => cache[k] ||= f();
const glowM = (c, k = 1.7) => keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));

// ---------- lửa cáo: các đốm lửa xanh bay vòng quanh rồi lần lượt phóng ra ----------
const HOA = 0x63c8ff;
function flame() { const G = new THREE.Group(), g = once('fl', () => { const q = new THREE.IcosahedronGeometry(0.2, 1), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > 0) P.setXYZ(i, P.getX(i) * (1 - y * 2.6), y * 2.7, P.getZ(i) * (1 - y * 2.6)); } return q; }); const a = new THREE.Mesh(g, once('flA', () => keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3aa0ff).multiplyScalar(1.6), transparent: true, opacity: 0.62, depthWrite: false })))), b = new THREE.Mesh(g, once('flB', () => glowM(0xe4f8ff, 1.5))); b.scale.setScalar(0.55); b.position.y = -0.02; G.add(a, b); return G; }
function flames(g, u, n, at) {
  const a = u.act, G = new THREE.Group(), L = Array.from({ length: n }, () => { const f = flame(); G.add(f); return f; }), s = u.boss || u.bong ? 1.7 : 1; g.scene.add(G);
  g.fx.push({ kind: 'x', mesh: G, t: 0, upd: f => { const p = u.atkT / u.atkDur; if (u.act !== a || u.dead) return true; const k = sst(0.1, 0.26, p); G.position.set(u.pos.x, u.pos.y, u.pos.z); L.forEach((m, i) => { m.visible = p < at[i]; const w = f.t * 3.4 + i / n * TAU, R = u.r + (0.5 + 0.35 * k) * s; m.position.set(Math.sin(w) * R, u.h * (0.55 + 0.28 * k) + Math.sin(f.t * 5 + i * 2) * 0.08, Math.cos(w) * R); m.scale.set(s * k * (0.9 + 0.12 * Math.sin(f.t * 23 + i * 3)), s * k * (1 + 0.2 * Math.sin(f.t * 19 + i * 5)), s * k); }); return p > at[n - 1]; } });
}
function shootFlame(g, u, t, mul, ang = 0) { g.mobShot(u, t, { col: HOA, mul, spd: u.boss ? 13 : 11.5, life: 1.7, ang }); const P = g.projs[g.projs.length - 1], m = flame(); m.rotation.x = -Math.PI / 2; m.scale.setScalar(u.boss || u.bong ? 2.1 : 1.35); const G = new THREE.Group(); G.add(m); G.position.copy(P.mesh.position); G.rotation.y = Math.atan2(P.vel.x, P.vel.z) + Math.PI; g.scene.remove(P.mesh); P.mesh.material.dispose(); P.mesh = G; G.material = { dispose() {} }; g.scene.add(G); }

// ---------- dải tơ dính trên mặt đất ----------
function webStrip(g, x, z, yaw, len, w) {
  const P = [], sn = Math.sin(yaw), cs = Math.cos(yaw), at = (a, s) => { const X = x + sn * a + cs * s, Z = z + cs * a - sn * s; return [X, g.ground(X, Z) + 0.12, Z]; }; const seg = (a, b) => P.push(...a, ...b);
  for (const s of [-1, -0.35, 0.3, 1]) for (let i = 0; i < len; i++) seg(at(i, s * w * (0.4 + 0.1 * Math.sin(i * 1.7 + s * 3))), at(i + 1, s * w * (0.4 + 0.1 * Math.sin((i + 1) * 1.7 + s * 3)))); for (let i = 0.5; i < len; i += 0.7) { const q = Math.sin(i * 5) * 0.4; seg(at(i, -w * 0.45), at(i + q, 0)); seg(at(i + q, 0), at(i - q * 0.6, w * 0.45)); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(G, new THREE.LineBasicMaterial({ color: 0xf6f2ff, transparent: true, opacity: 0.95, depthWrite: false })); m.frustumCulled = false; g.scene.add(m);
  g.fx.push({ kind: 'x', mesh: m, t: 0, upd: f => { m.material.opacity = 0.95 * Math.min(1, (3 - f.t) * 1.4); const p = g.player; if (p && !p.dead && !(p.invul > 0)) { const dx = p.pos.x - x, dz = p.pos.z - z, a = dx * sn + dz * cs; if (a > 0 && a < len && Math.abs(dx * cs - dz * sn) < w * 0.55) p.slowT = Math.max(p.slowT || 0, 0.25); } if (f.t > 3) { G.dispose(); return true; } return false; } });
}
// sợi tơ treo và bóng tròn đi theo dưới đất lúc nhện ở trên cao
function thread(g, u, r) {
  const a = u.act, l = new THREE.Mesh(once('thr', () => new THREE.CylinderGeometry(0.022, 0.022, 1, 4).translate(0, 0.5, 0)), once('thrM', () => glowM(0xf4efff, 1))), s = new THREE.Mesh(once('shd', () => new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0x0a0614, transparent: true, opacity: 0.5, depthWrite: false })), G = new THREE.Group(); G.add(l, s); g.scene.add(G);
  g.fx.push({ kind: 'x', mesh: G, t: 0, upd: () => { const p = u.atkT / u.atkDur; if (u.act !== a || u.dead || p > 0.74) { s.material.dispose(); return true; } const y = u.pos.y + (u.hop || 0); l.position.set(u.pos.x, y + u.h * 0.8, u.pos.z); l.scale.y = Math.max(0.01, 16 - (u.hop || 0)); l.visible = p > 0.12 && p < 0.7; s.position.set(u.pos.x, g.ground(u.pos.x, u.pos.z) + 0.14, u.pos.z); s.scale.setScalar(r * (0.55 + 0.45 * sst(0.2, 0.66, p))); s.material.opacity = 0.55 * sst(0.14, 0.3, p); return false; } });
}

// ---------- chín đuôi nện quanh sân: mỗi đuôi một múi, chừa một khe trăng ----------
function wedge(g, u, x, z, yaw, arc, r, delay, mul, gap) {
  const a = u.act, m = warnFan(0xff3148, r, arc), U = m.material.uniforms; m.place(g.gy, x, z, yaw); g.scene.add(m); delay /= u.fast || 1;
  const inside = o => { const dx = o.pos.x - x, dz = o.pos.z - z; return Math.hypot(dx, dz) < r + o.r * 0.5 && Math.abs(angD(yaw, Math.atan2(dx, dz))) < arc / 2 + 0.02; };
  g.fx.push({ kind: 'x', mesh: m, t: 0, danger(o) { if (o.team === u.team || this.off || delay - this.t > 0.95 || !autoSees(this, u, this.t / delay) || !inside(o)) return null; const an = Math.atan2(o.pos.x - x, o.pos.z - z), s = angD(an, gap) >= 0 ? 1 : -1; return new V3(Math.cos(an) * s, 0, -Math.sin(an) * s); },
    upd: f => { if (!f.off && (u.dead || u.act !== a)) return true; const k = f.t / delay; if (k < 1) { U.uK.value = k; U.uOp.value = Math.min(1, k * 6) * sight(u, k); watch(g, u, inside, k, f); return false; }
      if (!f.off) { f.off = 1; for (const o of g.foes(u)) if (inside(o)) g.damage(u, o, mul, { kb: new V3(o.pos.x - x, 0, o.pos.z - z).normalize().multiplyScalar(7) }); } U.uK.value = 1; U.uOp.value = 0.9 * (1 - (f.t - delay) / 0.3); return f.t > delay + 0.3; } });
}
// đuôi khổng lồ bổ xuống: hình cong màu máu nằm dọc múi
function tailHit(g, H, x, z, yaw, r) {
  const m = new THREE.Mesh(once('tl', () => { const c = new THREE.CatmullRomCurve3([new V3(0, 1.4, 0), new V3(0, 1.1, 0.35), new V3(0, 0.35, 0.72), new V3(0, 0.1, 1)]), q = new THREE.TubeGeometry(c, 14, 0.075, 8), P = q.attributes.position; for (let i = 0; i <= 14; i++) { const t = i / 14, C = c.getPoint(t), k = 0.35 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; P.setXYZ(n, (P.getX(n) - C.x) * k, C.y + (P.getY(n) - C.y) * k * 3, C.z + (P.getZ(n) - C.z) * k); } } q.computeVertexNormals(); return q; }), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3a50).multiplyScalar(1.4), transparent: true, opacity: 0.55, depthWrite: false }));
  m.position.set(x, g.ground(x, z), z); m.rotation.y = yaw; g.scene.add(m); g.fx.push({ kind: 'x', mesh: m, t: 0, upd: f => { const k = f.t / 0.45; m.scale.set(r * 0.3 * (1 + k * 0.3), r * 0.26 * Math.max(0.1, 1 - k * 2.2), r); m.material.opacity = 0.55 * (1 - k) * (1 - k); if (k >= 1) m.material.dispose(); return k >= 1; } });
  for (const q of [0.35, 0.65, 0.9]) H.dust(g, { x: x + Math.sin(yaw) * r * q, z: z + Math.cos(yaw) * r * q }, 5, 0xa04a34, 5);
}
// vệt trăng soi vào khe an toàn: luôn nhìn thấy, kể cả khi chưa đọc được đòn
function moonGap(g, u, x, z, yaw, arc, r, dur) { const m = warnFan(0xcfe6ff, r, arc), U = m.material.uniforms, a = u.act; m.place(g.gy, x, z, yaw); g.scene.add(m); g.fx.push({ kind: 'x', mesh: m, t: 0, upd: f => { U.uK.value = 1; U.uOp.value = 0.75 * Math.min(1, f.t * 3); return f.t > dur || u.act !== a || u.dead; } }); }

// ---------- phân thân: ba ảo ảnh giống hệt, chỉ chân thân làm tung lá ----------
export function split(g, u) {
  const n = 4, a0 = rnd(0, TAU), c = { x: u.pos.x, z: u.pos.z }, me = Math.floor(rnd(0, n)), M = g.world.map, L = []; g.parts.emit(c.x, u.pos.y + 1.4, c.z, { n: 90, col: 0xff2f4a, col2: 0xffd0d0, spd: 9, life: 0.9, size: 0.5 }); g.ring(u.pos, 0xff2f4a, 9, 0.7);
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; let x = c.x + Math.sin(a) * 5.5, z = c.z + Math.cos(a) * 5.5; if (g.mode === 'zone' && M && !M.ok(x, z)) { x = c.x + Math.sin(a) * 2.5; z = c.z + Math.cos(a) * 2.5; }
    if (i === me) { u.pos.x = x; u.pos.z = z; continue; } const b = g.addMob(u.key, u.lv, x, z); Object.assign(b, { boss: false, bong: u, noLoot: true, aggro: true, hp: 1, mhp: 1, ghp: 1, atk: u.atk * 0.45, invul: 0.6, cd: rnd(0.8, 2.4), ph: 2, yaw: u.yaw, spd: u.spd, def: 0 }); L.push(b); }
  u.veil = { L, t: 0, hp: u.hp }; u.cd = rnd(1, 2); if (u.sigil) u.sigil.visible = false; g.text(u.root.position, 'Huyết Ảnh Phân Thân', 'sig', u.h + 1.2); if (g.player) g.text(g.player.root.position, 'Con nào làm tung lá?', 'link', g.player.h + 0.7, '#ffd0c0');
}
export function bongBoom(g, b) { const u = b.bong; if (!u || b.popped) return; b.popped = 1; b.deadT = 0.55; const { x, z } = b.pos; g.caster = u; g.text(b.root.position, 'Ảo ảnh!', 'miss', b.h + 0.3, '#ff9aa8'); g.telegraph(x, z, 3.2, 0.6, t => { if (u.dead) return; g.blast(u, t.x, t.z, t.r, 0.8); g.parts.emit(t.x, g.ground(t.x, t.z) + 1, t.z, { n: 50, col: 0xff2f4a, col2: 0xffe0e0, spd: 9, life: 0.7, size: 0.45 }); }, 0xff4a62); }
function unveil(g, u, hit) { const V = u.veil; u.veil = null; u.splitT = rnd(20, 26); if (u.sigil) u.sigil.visible = true; for (const b of V.L) if (!b.dead) { b.popped = 1; b.silent = true; b.dead = true; b.deadT = 0.6; g.parts.emit(b.pos.x, b.pos.y + 1.2, b.pos.z, { n: 30, col: 0xff2f4a, col2: 0xffffff, spd: 5, life: 0.6, size: 0.35 }); } if (hit) { u.stunT = Math.max(u.stunT || 0, 2.2); g.text(u.root.position, 'Lộ chân thân!', 'react', u.h + 1.2, '#ffe08a'); g.ring(u.pos, 0xffe08a, 5, 0.6); g.shake = Math.max(g.shake, 0.3); } }
// lá phong tung dưới chân chân thân khi nó đi
function kick(g, u, sp, dt) { u.lkT = (u.lkT || 0) - dt * (sp > 0.3 ? 1 : 0.25); if (u.lkT > 0) return; u.lkT = 0.09; g.parts.emit(u.pos.x + rnd(-0.6, 0.6), u.pos.y + 0.25, u.pos.z + rnd(-0.6, 0.6), { n: 3, col: 0xe8562a, col2: 0xffb04a, spd: 2.6, up: 3.2, life: 0.9, size: 0.34 }); }

export function map2Sk(H) {
  const { fan, sweep, claw, dust, roots, leap, aim, fwd, snd, near } = H;
  // một cú vồ chéo: rơi xuống chỗ định trước
  const pounce = (g, u, t, a, i, side, delay, r, mul) => { const f = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z), d = cl(d2(t.pos, u.pos), 3, 9), o = side * 1.7; const to = { x: u.pos.x + Math.sin(f) * d + Math.cos(f) * o, z: u.pos.z + Math.cos(f) * d - Math.sin(f) * o }; a.h ||= []; a.h[i] = { to }; g.telegraph(to.x, to.z, r, delay * u.act.s.dur, k => { if (u.dead) return; g.blast(u, k.x, k.z, r, mul); dust(g, k, 22, 0xa8603a, 8); snd(g, u, 'slam', 1); g.shake = Math.max(g.shake, near(g, u.pos, 12) ? 0.28 : 0); }); };
  const hopTo = (u, a, i, p, p0, p1, h) => { const J = a.h?.[i]; if (!J || p < p0 || p > p1 + 0.06) return; leap(u, J, p, p0, p1, h); if (p < p1) u.yaw += angD(u.yaw, Math.atan2(J.to.x - (J.from?.x ?? u.pos.x), J.to.z - (J.from?.z ?? u.pos.z))) * 0.35; };
  return {
    hoyeu: { want: 1.6, gap: [0.9, 1.6], pack: 1, sk: [
      { a: 'can', dur: 0.9, lock: 0.34, cd: 0, min: 0, max: 2, w: 2.4, ev: [[0.04, (g, u) => fan(g, u, u.r + 1.5, 1.5, 0.47, 0xff3a3a, 1)], [0.47, (g, u) => { sweep(g, u, u.r + 1.5, 1.5, 0.9, 2); claw(g, u, { s: 0.45, y: 0.8, col: 0xffd0a0 }); snd(g, u, 'whoosh'); }]] },
      // Ba Bước Vờn: nhảy chéo trái, chéo phải rồi mới cắn thật
      { a: 'von', dur: 2.1, lock: 0.58, cd: 5.5, min: 2.4, max: 9.5, w: 4, start(g, u, t, a) { a.sd = Math.random() < 0.5 ? 1 : -1; },
        tick(g, u, t, a, p) { const go = (i, s, k) => { if (a.h?.[i]) return; const f = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z), d = cl(d2(t.pos, u.pos) - 1.9, 0.4, 3.6) * k; (a.h ||= [])[i] = { to: { x: u.pos.x + Math.sin(f) * d + Math.cos(f) * s * 2.1, z: u.pos.z + Math.cos(f) * d - Math.sin(f) * s * 2.1 } }; dust(g, u.pos, 6, 0xb0603a, 4); snd(g, u, 'hop'); };
          if (p > 0.1) go(0, a.sd, 0.55); if (p > 0.28) go(1, -a.sd * 1.3, 0.8); leap(u, a.h?.[0] || {}, p, 0.1, 0.19, 0.55); if (p > 0.28) leap(u, a.h?.[1] || {}, p, 0.28, 0.37, 0.55); if (p > 0.6 && !a.h?.[2]) (a.h ||= [])[2] = { to: fwd(u, 2.2) }; if (p > 0.6) leap(u, a.h[2], p, 0.6, 0.68, 0.25); },
        ev: [[0.42, (g, u) => fan(g, u, u.r + 3.6, 0.95, 0.67)], [0.67, (g, u) => { sweep(g, u, u.r + 1.7, 1.7, 1.35, 4); claw(g, u, { s: 0.65, y: 0.8, col: 0xffb070 }); snd(g, u, 'whoosh'); }]], open: 0.74 },
      // Hồ Hỏa: ba đốm lửa xanh bay vòng rồi lần lượt phóng
      { a: 'hoa', dur: 2.6, lock: 0.8, cd: 9, min: 3.5, max: 12.5, w: 2.2, start(g, u) { flames(g, u, 3, [0.42, 0.57, 0.72]); }, ev: [[0.2, (g, u) => fan(g, u, 12, 0.13, 0.42, 0xff3a3a, 2)], [0.42, (g, u, t) => { shootFlame(g, u, t, 0.8); snd(g, u, 'whoosh'); fan(g, u, 12, 0.13, 0.57, 0xff3a3a, 2); }], [0.57, (g, u, t) => { shootFlame(g, u, t, 0.8); snd(g, u, 'whoosh'); fan(g, u, 12, 0.13, 0.72, 0xff3a3a, 2); }], [0.72, (g, u, t) => { shootFlame(g, u, t, 0.8); if (u.elite) for (const q of [-0.4, 0.4]) shootFlame(g, u, t, 0.8, q); snd(g, u, 'whoosh'); }]], open: 0.8 },
    ] },
    nhendoc: { want: 5.5, back: 3, gap: [1.1, 1.9], sk: [
      { a: 'can', dur: 1.05, lock: 0.36, cd: 0, min: 0, max: 2.6, w: 4, ev: [[0.04, (g, u) => fan(g, u, u.r + 1.8, 1.3, 0.48)], [0.48, (g, u) => { sweep(g, u, u.r + 1.8, 1.3, 1.1, 3); claw(g, u, { s: 0.6, y: 0.7, col: 0xc8ff9a }); snd(g, u, 'whoosh'); }]] },
      { a: 'doc', dur: 1.2, lock: 0.48, cd: 1.5, min: 3, max: 12, w: 2.2, ev: [[0.08, (g, u) => fan(g, u, 11, 0.15, 0.5, 0xff3a3a, 2)], [0.5, (g, u, t) => { g.mobShot(u, t, { col: 0xa6ff4e, mul: 0.95 }); if (u.elite) for (const q of [-0.22, 0.22]) g.mobShot(u, t, { col: 0xa6ff4e, mul: 0.7, ang: q }); }]] },
      // Phun Tơ: một đường thẳng, dính là chậm
      { a: 'to', dur: 1.9, lock: 0.24, cd: 7, min: 2.5, max: 12, w: 3, ev: [[0.24, (g, u) => { const { x, z } = u.pos, y = u.yaw, L = 12.5; g.lineAttack(u, x, z, y, L, 1.7, 0.26 * 1.9, 0.65, 0xf0eaff, o => { o.slowT = Math.max(o.slowT || 0, 2.6); g.text(o.root.position, 'Dính tơ!', 'miss', o.h, '#efe6ff'); }); }], [0.5, (g, u) => { webStrip(g, u.pos.x, u.pos.z, u.yaw, 12, 1.7); snd(g, u, 'whoosh'); }]], open: 0.62 },
      // Thả Mình: leo tơ lên tán cây, cái bóng tròn đuổi theo rồi rơi
      { a: 'tha', dur: 3.3, lock: 1, cd: 13, min: 2, max: 12, w: 1.8, ok: u => u.lv >= 10 || u.elite, start(g, u) { thread(g, u, 2.3); }, tick(g, u, t, a, p, dt) {
          if (p < 0.12) return; if (p < 0.7) u.invul = Math.max(u.invul, 0.12); u.hop = p < 0.3 ? 9.5 * sst(0.12, 0.3, p) : p < 0.62 ? 9.5 : p < 0.7 ? 9.5 * (1 - Math.pow((p - 0.62) / 0.08, 2)) : 0;
          if (p > 0.24 && p < 0.46) { const d = d2(t.pos, u.pos); if (d > 0.1) { const v = Math.min(d, 8.5 * dt); u.pos.x += (t.pos.x - u.pos.x) / d * v; u.pos.z += (t.pos.z - u.pos.z) / d * v; } } },
        ev: [[0.47, (g, u) => g.telegraph(u.pos.x, u.pos.z, u.elite ? 2.9 : 2.3, 0.23 * 3.3, k => { if (u.dead) return; g.blast(u, k.x, k.z, k.r, 1.35); dust(g, k, 26, 0x8a5a3a, 8); snd(g, u, 'slam'); if (near(g, k, 10)) g.shake = Math.max(g.shake, 0.28); })]], open: 0.74 },
    ] },
    mocyeu: { want: 2.6, gap: [1.2, 2], sk: [
      { a: 'quat', dur: 1.5, lock: 0.38, cd: 0, min: 0, max: 3.6, w: 3, ev: [[0.06, (g, u) => fan(g, u, u.r + 2.9, 2.5, 0.47)], [0.47, (g, u) => { snd(g, u, 'whoosh'); claw(g, u, { s: 1.5, y: 1.3, col: 0xffb27a, tilt: 0.1, f: 1 }); sweep(g, u, u.r + 2.8, 2.5, 1.1, 8); }]], open: 0.7 },
      // Rễ Trồi: hàng rễ chạy thẳng từ tay nó tới
      { a: 're', dur: 2.4, lock: 0.3, cd: 7.5, min: 2.5, max: 12.5, w: 3, ev: [[0.3, (g, u) => { const n = u.elite ? 7 : 6; for (const q of u.elite ? [-0.32, 0.32] : [0]) for (let i = 0; i < n; i++) { const p = { x: u.pos.x + Math.sin(u.yaw + q) * (2.3 + i * 1.85), z: u.pos.z + Math.cos(u.yaw + q) * (2.3 + i * 1.85) }; roots(g, u, p.x, p.z, 1.15, 0.36 + i * 0.13, 1); } }], [0.43, (g, u) => { snd(g, u, 'slam'); dust(g, fwd(u, 1.4), 22, 0x7a5a3a, 6); }]], open: 0.62 },
      // Đổ Thân: ngửa ra rồi sập cả người xuống; hụt thì mắc kẹt hai giây
      { a: 'dap', dur: 3.9, lock: 0.2, cd: 9, min: 0, max: 5.2, w: 3.2, start(g, u) { snd(g, u, 'growl', 0.7); }, ev: [[0.05, (g, u, t, a) => { const q = fwd(u, u.r + 1.7); a.T = g.telegraph(q.x, q.z, 3, 0.265 * 3.9, k => { if (u.dead) return; const h0 = g.player?.hp; g.blast(u, k.x, k.z, 3, 1.65); dust(g, k, 40, 0x7a5a3a, 10); snd(g, u, 'slam', 1.3); if (near(g, k, 12)) g.shake = Math.max(g.shake, 0.45); if (g.player && g.player.hp < h0) a.ok = 1; else { a.stuck = 1; g.text(u.root.position, 'Mắc kẹt!', 'link', u.h * 0.7, '#ffe08a'); } }); }]],
        tick(g, u, t, a, p) { if (p > 0.05 && p < 0.2 && a.T) { const q = fwd(u, u.r + 1.7); a.T.x = q.x; a.T.z = q.z; a.T.mesh.place?.(q.x, q.z); } if (a.ok && p > 0.42 && p < 0.8) u.atkT = u.atkDur * 0.84; if (a.stuck && p > 0.34) u.openT = 0.1; } },
    ] },
    huyetho: { want: 2.7, gap: [1, 1.7],
      // ba giai đoạn: vồ ba nhịp → phân thân → đêm trăng máu
      tick(g, u, tgt, dt) {
        if (u.bong) return false; u.ph ||= 1; const k = u.hp / u.mhp, V = u.veil;
        if (V) { V.t += dt; const hit = V.hp - u.hp > u.mhp * 0.035; if (hit) { unveil(g, u, true); u.act = null; u.atkT = -1; u.hop = 0; return true; } if (V.t > 20 || V.L.every(b => b.dead)) unveil(g, u, false); }
        if (u.act || u.atkT >= 0 || u.stunT > 0) return false; u.splitT = (u.splitT ?? 0) - dt;
        if (k < 0.3 && u.ph < 3) { if (u.veil) unveil(g, u, false); u.ph = 3; u.rage = true; u.moon = 1; (u.scd ||= {}).nen = 0; H.begin(g, u, this.sk.find(s => s.id === 'trang'), tgt); return true; }
        if (k < 0.65 && k >= 0.3 && !V && !u.esh && u.splitT <= 0) { u.ph = 2; u.splitT = 9; H.begin(g, u, this.sk.find(s => s.id === 'anh'), tgt); return true; }
        return false;
      },
      sk: [
        // Tam Vồ: trái, phải, rồi giữa
        { a: 'vo3', dur: 3.3, lock: 0.12, cd: 4.5, min: 2, max: 13, w: 4, start(g, u) { snd(g, u, 'growl', 1.2); }, lock2: [0.26, 0.36], ev: [[0.04, (g, u, t, a) => pounce(g, u, t, a, 0, 1, 0.17, 2.1, 0.75)], [0.27, (g, u, t, a) => pounce(g, u, t, a, 1, -1, 0.18, 2.1, 0.75)], [0.5, (g, u, t, a) => pounce(g, u, t, a, 2, 0, 0.23, 2.9, 1.25)]],
          tick(g, u, t, a, p) { hopTo(u, a, 0, p, 0.12, 0.21, 1.5); hopTo(u, a, 1, p, 0.36, 0.45, 1.5); hopTo(u, a, 2, p, 0.63, 0.73, 2.4); }, open: 0.8 },
        // Quét Đuôi: chín đuôi quét sạch phía sau
        { a: 'quet', dur: 1.75, lock: 0, cd: 5, min: 0, max: 5, w: 3, ok: (u, g) => { const p = g.player; if (!p) return false; return Math.abs(angD(u.yaw, Math.atan2(p.pos.x - u.pos.x, p.pos.z - u.pos.z))) > 1 || Math.random() < 0.03; }, ev: [[0.03, (g, u) => fan(g, u, 5.6, 3.7, 0.46, 0xff3a3a, 0, Math.PI)], [0.46, (g, u) => { snd(g, u, 'whoosh'); sweep(g, u, 5.4, 3.7, 1.15, 9, Math.PI); for (const q of [-0.9, 0, 0.9]) dust(g, { x: u.pos.x - Math.sin(u.yaw + q) * 3.8, z: u.pos.z - Math.cos(u.yaw + q) * 3.8 }, 9, 0xa8503a, 7); }]], open: 0.6 },
        { a: 'can', dur: 0.95, lock: 0.34, cd: 0, min: 0, max: 3.4, w: 2, ev: [[0.04, (g, u) => fan(g, u, u.r + 2.5, 1.6, 0.47, 0xff3a3a, 1)], [0.47, (g, u) => { sweep(g, u, u.r + 2.5, 1.6, 0.85, 3); claw(g, u, { s: 1, y: 1.4, col: 0xffa0b0 }); snd(g, u, 'whoosh'); }]] },
        { a: 'hoa', dur: 2.8, lock: 0.8, cd: 10, min: 4, max: 16, w: 2.4, n: 'Hồ Hỏa Liên Châu', ok: u => !u.bong && !u.veil, start(g, u) { flames(g, u, 6, [0.36, 0.36, 0.5, 0.5, 0.64, 0.64]); }, ev: [0.36, 0.5, 0.64].flatMap(q => [[q - 0.13, (g, u) => fan(g, u, 13, 0.5, q, 0xff3a3a, 2)], [q, (g, u, t) => { for (const s of [-0.16, 0.16]) shootFlame(g, u, t, 0.7, s); snd(g, u, 'whoosh'); }]]), open: 0.72 },
        // Cửu Vĩ Trấn Nguyệt: chín đuôi nện chín hướng, khe có ánh trăng là chỗ sống
        { a: 'nen', dur: 3.6, lock: 0.1, cd: 13, min: 0, max: 15, w: 5, n: 'Cửu Vĩ Trấn Nguyệt', ok: u => u.ph >= 3 && !u.bong, start(g, u) { snd(g, u, 'growl', 0.8); }, ev: [[0.14, (g, u, t, a) => { const f = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z), G = a.g = f + (Math.random() < 0.5 ? 1 : -1) * rnd(0.75, 1.35), arc = TAU / 10, { x, z } = u.pos; moonGap(g, u, x, z, G, arc, 14, 0.7 * 3.6); for (let i = 1; i < 10; i++) wedge(g, u, x, z, G + i * arc, arc, 14, 0.64 * 3.6 + (Math.min(i, 10 - i) - 1) * 0.035, 1.5, G); }], [0.78, (g, u, t, a) => { snd(g, u, 'slam', 1.4); g.shake = Math.max(g.shake, 0.7); g.shockAt?.(u.pos, 0.6); for (let i = 1; i < 10; i++) tailHit(g, H, u.pos.x, u.pos.z, a.g + i * TAU / 10, 13); }]], open: 0.82 },
        { a: 'anh', dur: 1.9, lock: 0, cd: 0, min: 0, max: 99, w: 0, id: 'anh', ev: [[0.42, (g, u) => { snd(g, u, 'howl'); u.invul = Math.max(u.invul, 0.8); }], [0.62, (g, u) => split(g, u)]] },
        { a: 'anh', dur: 2.6, lock: 0, cd: 999, min: 0, max: 99, w: 0, id: 'trang', ev: [[0.36, (g, u) => { snd(g, u, 'howl'); snd(g, u, 'roar', 0.8); g.text(u.root.position, 'Huyết Nguyệt giáng lâm!', 'sig', u.h + 1.3); g.shake = Math.max(g.shake, 0.6); g.shockRing(u, 0.1, 9, 12, 0.4, 0xff2f4a); g.pillar?.(u.pos, 0xff2f4a, 3, 1); g.parts.emit(u.pos.x, u.pos.y + 1.6, u.pos.z, { n: 80, col: 0xff2f4a, col2: 0xffd0d0, spd: 9, up: 4, life: 1, size: 0.5 }); }]] },
      ] },
    after(g, u, sp, dt) { if (u.veil) kick(g, u, sp, dt); },
  };
}
