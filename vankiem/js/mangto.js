// Vân Kiếm Lục — hai luật riêng của Huyết Phong Lâm: màn tơ chắn lối (sợ Hỏa) và ấn đỏ trên Đường Đèn
import * as THREE from 'three';
import { S, emit } from './state.js';
import { SEAL_Q } from './quest2.js';
import { COTS } from './quest3.js';
import { DADA } from './quest4.js';

// x, z, hướng lối đi (dx, dz)
const WEBS = [[-43, -49, -1, -0.9], [-45, -72, 14, -18], [-64, -71, -18, -20], [-75, -57, -1, 0.1], [75, -52, 1, 0.1]];
const SITE = { 1: { L: WEBS, k: 'mangto', hp: 3, fire: 3 }, 2: { L: COTS, k: 'cotbang', hp: 6, fire: 3 }, 3: { L: DADA, k: 'dada', hp: 6 } };
let geo, tex;
function webTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.translate(128, 128); q.strokeStyle = '#fff'; const n = 14, R = i => 126 * (0.86 + 0.14 * Math.sin(i * 2.7));
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; q.lineWidth = 3; q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a) * R(i), Math.sin(a) * R(i)); q.stroke(); }
  for (let k = 1; k < 10; k++) { q.lineWidth = 2; q.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.283, r = R(i % n) * k / 10, p = (i - 0.5) / n * 6.283; if (i) q.quadraticCurveTo(Math.cos(p) * r * 0.86, Math.sin(p) * r * 0.86, Math.cos(a) * r, Math.sin(a) * r); else q.moveTo(Math.cos(a) * r, Math.sin(a) * r); } q.stroke(); }
  q.globalAlpha = 0.2; q.fillStyle = '#fff'; q.beginPath(); q.arc(0, 0, 105, 0, 7); q.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// dựng màn tơ như một "yêu thú" đứng yên để mọi chiêu thức đều đánh trúng được
export function webModel() {
  geo ||= new THREE.PlaneGeometry(9.6, 6.4, 8, 6).translate(0, 2.9, 0); tex ||= webTex();
  const m = new THREE.MeshBasicMaterial({ map: tex, color: 0xf2ecff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }), root = new THREE.Group(), o = new THREE.Mesh(geo, m); o.renderOrder = 3; root.add(o);
  return { root, M: { list: [m], flash(v) { m.color.setRGB(0.95 + v, 0.92 - v * 0.3, 1 - v * 0.6); }, fade(a) { m.opacity = a * 0.95; }, dispose() { m.dispose(); } }, height: 4.4, radius: 2.4, anim() { } };
}
// cột băng trong suốt, bên trong thấp thoáng bóng người
let cg, bg;
export function pillarModel() {
  if (!cg) { cg = new THREE.CylinderGeometry(0.75, 1.35, 5.2, 7, 5).translate(0, 2.5, 0); const P = cg.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1 + Math.sin(i * 12.9) * 0.1; P.setXYZ(i, P.getX(i) * k + Math.sin(y * 1.3) * 0.12, y + (y > 5 ? Math.sin(P.getX(i) * 4) * 0.35 : 0), P.getZ(i) * k); } cg = cg.toNonIndexed(); cg.computeVertexNormals(); bg = new THREE.CapsuleGeometry(0.33, 1.0, 4, 8).translate(0, 1.35, 0); }
  const m = new THREE.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x2a7ac8, emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.6, flatShading: true }), k = new THREE.MeshBasicMaterial({ color: 0x1c3a5c, transparent: true, opacity: 0.9 }), root = new THREE.Group(), o = new THREE.Mesh(cg, m), b = new THREE.Mesh(bg, k), h = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8).translate(0, 2.42, 0), k); o.castShadow = true; o.renderOrder = 2; root.add(b, h, o);
  return { root, M: { list: [m, k], flash(v) { m.emissiveIntensity = 0.55 + v * 1.6; }, fade(a) { m.opacity = a * 0.6; k.opacity = a * a; }, dispose() { m.dispose(); k.dispose(); } }, height: 4.6, radius: 1.3, anim() { } };
}
export class Gorge {
  constructor(g) { this.g = g; this.W = []; this.seal = null; }
  get site() { return this.g.mode === 'zone' && SITE[this.g.world.map?.qs]; }
  get open() { return S.unlocked > 2 || S.q2.i >= SEAL_Q; }
  enter() {
    this.W = []; this.seal = null; const g = this.g, w = g.world, M = g.mode === 'zone' && w.map; if (M?.qs === 2 || M?.qs === 3) { this.respawn(); return; } if (!M?.walls || M.qs > 1) return; M.sealed = !this.open;
    if (M.sealed) {
      const s = M.gate, o = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: tex ||= webTex(), color: new THREE.Color(0xff3a2a).multiplyScalar(1.4), transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), k = new THREE.MeshBasicMaterial({ color: 0xb01420, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
      const a = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 5.4).translate(0, 2.7, 0), k), b = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), m); b.position.set(0, 2.7, 0.05); o.add(a, b); o.position.set(s.x, g.ground(s.x, s.z), s.z); o.rotation.y = s.a; w.group.add(o); this.seal = { o, b, m, k, t: 0 };
      for (let i = -8; i <= 8; i++) w.colliders.push({ x: s.x + Math.cos(s.a) * i * 0.85, z: s.z - Math.sin(s.a) * i * 0.85, r: 0.9, seal: 1 }); w.grid = null;
    }
    this.respawn();
  }
  alive() { return this.W.filter(u => !u.dead).length; }
  respawn() { const s = this.site; if (!s) return; for (const [i, [x, z, a, b]] of s.L.entries()) if (!this.W[i] || this.W[i].dead) { const u = this.g.addMob(s.k, S.lv, x, z); u.web = 1; u.mhp = u.hp = u.ghp = s.hp; u.yaw = Math.atan2(a, b); u.root.rotation.y = u.yaw; u.root.position.copy(u.pos); this.W[i] = u; } }
  // trúng đòn: Hỏa đốt một nhát, thứ khác ba nhát
  hit(u, o) {
    const g = this.g; if (u.dead || o.dot || g.t - (u.hitT ?? -9) < 0.16) return 0; u.hitT = g.t; const da = u.key === 'dada', fire = o.el === (da ? 'bang' : 'hoa'), cot = u.key === 'cotbang'; u.hp -= fire ? 3 : 1; u.flash = 1;
    g.parts.emit(u.pos.x, u.pos.y + 2, u.pos.z, { n: fire ? 46 : 14, col: da ? fire ? 0x9fe4ff : 0xff8a3a : fire ? 0xff8a3a : cot ? 0x9fe4ff : 0xffffff, col2: da ? fire ? 0xffffff : 0x5a4a4a : fire ? 0xffe08a : 0xd8ccf0, spd: 4, up: 2, life: 0.8, size: 0.3 });
    if (u.hp <= 0) { u.hp = 0; u.dead = true; u.deadT = 0; u.gone = g.t; g.text(u.root.position, da ? fire ? 'Nứt toác!' : 'Vỡ rồi!' : cot ? 'Cứu được rồi!' : fire ? 'Cháy sạch!' : 'Đứt tơ!', 'link', 3, da ? '#ffd08a' : fire ? '#ffb36a' : '#efe6ff'); g.q1.kill(u); } return 1;
  }
  update(dt) {
    const g = this.g, p = g.player; if (this.seal) { const s = this.seal; s.t += dt; s.b.rotation.z += dt * 0.25; s.m.opacity = 0.75 + Math.sin(s.t * 2) * 0.15; const far = !p || Math.hypot(p.pos.x - s.o.position.x, p.pos.z - s.o.position.z); s.o.visible = far < 90;
      if (far < 5 && !p.dead && s.t > (s.say || 0)) { s.say = s.t + 9; emit('toast', 'Ấn đỏ chặn lối. Phải thắp bốn ngọn đèn ấn thì ấn mới tan'); }
      if (this.open) { s.o.removeFromParent(); this.seal = null; const w = g.world; w.colliders = w.colliders.filter(c => !c.seal); w.grid = null; w.map.sealed = false; g.q1.regrid(); emit('banner', { t: 'Ấn đỏ đã tan', s: 'Đường Đèn Hồ Ly mở lối' }); g.shake = 0.5; } }
    if (!this.W.length || !p) return; p.webbed = 0;
    for (const [i, u] of this.W.entries()) {
      if (u.dead) { if (g.t - u.gone > 180 && Math.hypot(p.pos.x - u.pos.x, p.pos.z - u.pos.z) > 45) { this.W[i] = null; this.respawn(); } continue; }
      const dx = p.pos.x - u.pos.x, dz = p.pos.z - u.pos.z, n = Math.abs(dx * Math.sin(u.yaw) + dz * Math.cos(u.yaw)); u.root.visible = dx * dx + dz * dz < 6400;
      if (u.key === 'mangto' && n < 1 && dx * dx + dz * dz < 25 && !p.dead) { p.webbed = 1; if (g.t > (this.say || 0)) { this.say = g.t + 6; g.text(p.root.position, 'Dính tơ!', 'miss', p.h); } }
    }
  }
}
