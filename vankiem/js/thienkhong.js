// Vân Kiếm Lục — hai luật riêng của Thiên Không Đảo: cưỡi mây xuyên vòng gió nhặt đá nối cầu, và nhử sét đánh vào cột đồng
import * as THREE from 'three';
import { S, emit } from './state.js';
import { sfx, vib } from './audio.js';

const hot = (c, k = 1.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), glass = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
const wipe = r => { r.removeFromParent(); r.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); };
// ---------- vật tương tác ----------
export function prop6(kind, add, tm) {
  if (kind === 'chuonggio') { const r = tm(0xc23a34), y = tm(0xeabc50), w = tm(0xf4efe4), g = hot(0x9fe8ff); add(new THREE.CylinderGeometry(0.5, 0.62, 0.3, 8), w, 0, 0.12, 0); for (const s of [-0.9, 0.9]) add(new THREE.CylinderGeometry(0.08, 0.1, 3, 7), r, s, 1.5, 0); add(new THREE.BoxGeometry(2.3, 0.16, 0.24), r, 0, 2.95, 0); add(new THREE.ConeGeometry(0.34, 0.3, 8), y, 0, 2.7, 0); for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.055, 0.055, 0.8 + (i % 3) * 0.22, 6), i % 2 ? y : g, -0.44 + i * 0.22, 2.1 - (i % 3) * 0.11, 0); return true; }
  if (kind === 'sachda') { const w = tm(0xe8e2d4), d = tm(0x8a86a4), g = hot(0x7ad8ff); add(new THREE.CylinderGeometry(0.62, 0.8, 0.4, 8), d, 0, 0.16, 0); add(new THREE.CylinderGeometry(0.3, 0.44, 0.8, 8), w, 0, 0.75, 0); for (const s of [-1, 1]) { const o = add(new THREE.BoxGeometry(0.72, 0.1, 1), w, s * 0.34, 1.5, 0); o.rotation.set(0.45, 0, s * 0.26); for (let i = 0; i < 3; i++) { const l = add(new THREE.BoxGeometry(0.46, 0.03, 0.07), g, s * 0.34, 1.6 + i * 0.11, 0.22 - i * 0.24); l.rotation.set(0.45, 0, s * 0.26); } } return true; }
  return false;
}
let gC; // cụm mây: vài quả cầu dẹt gộp lại
function cloud(mat, k = 1) { gC ||= new THREE.IcosahedronGeometry(1, 2); const g = new THREE.Group(); for (const [x, y, z, s] of [[0, 0, 0, 1], [0.95, -0.08, 0.1, 0.72], [-0.95, -0.05, -0.05, 0.76], [0.35, 0.05, 0.75, 0.66], [-0.4, 0.02, -0.75, 0.62], [0.1, 0.02, -1.25, 0.42]]) { const o = new THREE.Mesh(gC.clone(), mat); o.position.set(x * k, y * k, z * k); o.scale.set(s * k, s * 0.52 * k, s * k); g.add(o); } return g; }

// ---------- cưỡi mây: bay theo một vòng định sẵn, tự lái sang trái phải lên xuống ----------
const RX = 7.5, RY = 4.6;
export class Glide {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.st = 'idle'; this.T = 0; const g = Q.g, [ax, az] = s.at, y = g.ground(ax, az), G = this.root = new THREE.Group(); g.scene.add(G);
    const a = new THREE.Vector3(ax, y + 1, az), P = s.path.map(p => new THREE.Vector3(...p)); this.C = new THREE.CatmullRomCurve3([a, ...P, a.clone().add(new THREE.Vector3(0, 0.4, 0))], false, 'centripetal'); this.C.arcLengthDivisions = 300; this.len = this.C.getLength();
    const m = new THREE.Group(); m.position.set(ax, y, az); this.pad = cloud(new THREE.MeshToonMaterial({ color: 0xffffff, emissive: 0x6a7aa0 }), 1.05); this.pad.position.y = 0.75; const r = this.halo = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.12, 40).rotateX(-Math.PI / 2), glass(0x9fe8ff, 0.8)); r.position.y = 0.14; m.add(this.pad, r); G.add(m); this.m = m;
    this.o = { i: 0, m, used: false, pos: m.position, D: { use: 1, n: 'Mây cưỡi', btn: 'Lên mây' }, on: () => this.begin() }; this.os = [this.o];
    this.gR = new THREE.TorusGeometry(2.5, 0.21, 8, 40); this.gS = new THREE.OctahedronGeometry(0.55, 0); this.lay();
  }
  get calm() { return this.st === 'fly'; }
  frame(u) { const T = this.C.getTangentAt(Math.min(0.9999, u)), R = new THREE.Vector3(-T.z, 0, T.x).normalize(); return { p: this.C.getPointAt(Math.min(1, u)), T, R, U: new THREE.Vector3().crossVectors(R, T).normalize() }; }
  // xếp vòng gió so le, vòng sau luôn kịp lái tới; mây đen nằm giữa các vòng
  lay() {
    for (const o of this.L || []) o.m.removeFromParent(); const s = this.s; this.L = []; let x = 0, y = 0; const put = (u, x, y, bad) => { const F = this.frame(u), m = new THREE.Group(); m.position.copy(F.p).addScaledVector(F.R, x).addScaledVector(F.U, y); m.lookAt(m.position.clone().add(F.T));
      if (bad) { const c = cloud(new THREE.MeshToonMaterial({ color: 0x4a4668, emissive: 0x14122a }), 1.5); m.add(c); const z = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), hot(0xfff06a, 1.6)); z.scale.set(0.5, 2.6, 0.5); z.position.y = -1.2; m.add(z); m.userData.z = z; } else { m.add(new THREE.Mesh(this.gR, hot(0xe8962a, 1)), new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: 0x3aa8e8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })), new THREE.Mesh(this.gS, hot(0x2a8ae0, 1))); }
      this.root.add(m); this.L.push({ u, x, y, bad, m, st: 0 }); };
    const U0 = 0.09, D = 0.86 / s.all, reach = this.len * D / s.spd * 6.2; for (let i = 0; i < s.all; i++) { const a = Math.random() * 6.28, d = Math.min(reach, 3 + Math.random() * 5); x = Math.max(-RX + 0.8, Math.min(RX - 0.8, x + Math.cos(a) * d)); y = Math.max(-RY + 0.6, Math.min(RY - 0.6, y + Math.sin(a) * d * 0.6)); put(U0 + i * D, x, y); }
    const G = this.L.slice(); for (let i = 0; i < s.bad; i++) { const k = 1 + Math.floor((i + Math.random() * 0.8) / s.bad * (s.all - 2)), a = G[k], b = G[k + 1]; let x, y, n = 0; do { x = (a.x + b.x) / 2 + (Math.random() - 0.5) * 9; y = (a.y + b.y) / 2 + (Math.random() - 0.5) * 6; } while (++n < 9 && Math.hypot(x - (a.x + b.x) / 2, y - (a.y + b.y) / 2) < (s.g ? 1.4 : 2.6)); put((a.u + b.u) / 2, x, y, 1); }
    this.L.sort((a, b) => a.u - b.u);
  }
  begin() {
    const g = this.Q.g, p = g.player; if (this.st === 'fly' || p.dead) return; if (this.used) this.lay(); this.used = 1; this.st = 'fly'; this.u = 0; this.ox = this.oy = this.vx = this.vy = 0; this.got = 0; this.hit = 0; this.o.used = true; this.Q.goal = null; this.Q.path = null; this.keep = [g.cam.pitch, g.cam.dist]; p.fly = { kit: this }; g.fence?.(null);
    for (const u of g.units) if (u.kind === 'mob' && !u.boss && !u.dead && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 22) { u.dead = true; u.deadT = 1; u.silent = true; } sfx('dodge'); emit('banner', { t: 'Cưỡi mây', s: `Bay xuyên ít nhất ${this.s.need} vòng gió` });
  }
  land() { const g = this.Q.g, p = g.player; if (p?.fly?.kit === this) { p.fly = null; p.pos.y = g.ground(p.pos.x, p.pos.z); } if (this.keep) { [g.cam.pitch, g.cam.dist] = this.keep; this.keep = null; } }
  // lái: tay người chơi, hoặc Auto nhắm vòng kế tiếp và lách mây đen
  want(g) {
    const K = g.input.keys; let x = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0) + g.input.joy.x, y = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0) + g.input.joy.z; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    if (l < 0.12 && g.auto) { const n = this.L.find(o => !o.bad && o.u > this.u), b = this.L.find(o => o.bad && o.u > this.u && o.u - this.u < 0.045); let tx = n ? n.x : 0, ty = n ? n.y : 0; if (b && (!n || b.u < n.u)) { const dx = this.ox - b.x, dy = this.oy - b.y, d = Math.hypot(dx, dy) || 1; if (d < 3.6) { tx = b.x + dx / d * 4.2; ty = b.y + dy / d * 4.2; } } x = Math.max(-1, Math.min(1, (tx - this.ox) * 0.9)); y = Math.max(-1, Math.min(1, (ty - this.oy) * 0.9)); }
    return [x, y];
  }
  ride(g, u, dt) {
    const s = this.s, [x, y] = this.want(g), k = Math.min(1, dt * 6), sp = s.spd * (this.slow > 0 ? 0.72 : 1); this.slow = (this.slow || 0) - dt; this.vx += (x * 9 - this.vx) * k; this.vy += (y * 7 - this.vy) * k; this.ox = Math.max(-RX, Math.min(RX, this.ox + this.vx * dt)); this.oy = Math.max(-RY, Math.min(RY, this.oy + this.vy * dt));
    const u0 = this.u; this.u = Math.min(1, u0 + sp * dt / this.len); const e = Math.min(1, this.u / 0.05, (1 - this.u) / 0.05), F = this.frame(this.u), p = F.p.clone().addScaledVector(F.R, this.ox * e).addScaledVector(F.U, this.oy * e); p.y = Math.max(p.y, g.ground(p.x, p.z) + 0.9); u.pos.copy(p); u.invul = Math.max(u.invul, 0.3); u.kb.set(0, 0, 0); u.dodgeT = 0; u.atkT = -1; u.queued = 0;
    u.yaw = Math.atan2(F.T.x, F.T.z); u.model.pose({ ...u.state, mode: 'idle', spd: 0 }, dt); u.root.position.copy(p); u.root.rotation.y = u.yaw + this.vx * -0.05; this.m.position.set(p.x, p.y - 0.75, p.z); this.m.rotation.set(0, u.yaw, -this.vx * 0.03); this.halo.visible = false;
    const C = g.cam, w = Math.atan2(Math.sin(u.yaw - C.yaw), Math.cos(u.yaw - C.yaw)); C.yaw += w * Math.min(1, dt * 4); C.pitch += (0.2 - F.T.y * 0.6 - C.pitch) * Math.min(1, dt * 3); C.dist += ((g.W < g.H ? 12 : 9) - C.dist) * Math.min(1, dt * 2); C.touched = g.t;
    if (Math.random() < 0.8) g.parts.emit(p.x + (Math.random() - 0.5) * 1.6, p.y - 0.3, p.z + (Math.random() - 0.5) * 1.6, { n: 1, col: 0xffffff, col2: 0xcfe8ff, spd: 0.6, up: 0, life: 0.7, size: 0.4, grav: 0 });
    for (const o of this.L) if (!o.st && o.u > u0 && o.u <= this.u) { const d = Math.hypot(o.x - this.ox, o.y - this.oy); o.st = 1;
      if (o.bad) { if (d < 2.3) { this.hit++; this.slow = 0.8; const q = Math.round(u.mhp * 0.05); u.hp = Math.max(1, u.hp - q); g.text(u.root.position, `Mây sét −${q}`, 'hurt', 2.4); emit('hurt'); sfx('thunder'); vib('hurt'); g.shake = Math.max(g.shake, 0.45); g.parts.emit(p.x, p.y + 1, p.z, { n: 26, col: 0xfff06a, col2: 0xffffff, spd: 6, up: 2, life: 0.5, size: 0.24 }); } }
      else if (d < 2.6) { this.got++; o.st = 2; sfx('an', this.got % 8); g.text(u.root.position, s.need > 50 ? '+1' : `${this.got}/${s.need}`, 'link', 2.5, '#ffe27a'); g.parts.emit(o.m.position.x, o.m.position.y, o.m.position.z, { n: 22, col: 0xffd76a, col2: 0x9fe8ff, spd: 6, up: 1, life: 0.6, size: 0.26, grav: 0 }); } else { o.st = 3; g.text(u.root.position, 'Hụt', 'miss', 2.4, '#c8d4e8'); } }
    if (this.u >= 1) { this.land(); u.pos.set(s.at[0], 0, s.at[1]); u.pos.y = g.ground(...s.at); this.m.position.set(s.at[0], u.pos.y, s.at[1]); this.m.rotation.set(0, 0, 0); this.halo.visible = true; this.Q.path = null; this.Q.goal = null; this.Q.T = 0; C.init = false;
      if (this.got >= s.need) { this.st = 'done'; this.won = 1; if (s.g !== undefined) { S.q6.g = Math.max(S.q6.g || 0, s.g + 1); emit('banner', { t: 'Cầu đã nối', s: 'Đá vân bay về đúng chỗ' }); } sfx('shieldBreak'); g.shake = Math.max(g.shake, 0.25); this.Q.add(1); } else { this.st = 'idle'; this.o.used = false; this.fail = (this.fail || 0) + 1; emit('toast', `Mới được ${this.got}/${s.need} vòng. Lên mây bay lại nhé`); } }
    return true;
  }
  update(dt) {
    const g = this.Q.g, t = g.t; this.pad.position.y = 0.75 + (this.st === 'fly' ? 0 : Math.sin(t * 1.8) * 0.1); this.halo.scale.setScalar(1 + Math.sin(t * 3) * 0.05); if (this.st === 'fly' && g.player.fly?.kit !== this) { this.st = 'idle'; this.o.used = false; this.land(); }
    const nx = this.st === 'fly' && this.L.find(o => !o.bad && o.u > this.u); for (const o of this.L) { const on = this.st !== 'fly' || o.u > this.u - 0.02; o.m.visible = on && o.st !== 2; if (o.bad) { o.m.userData.z.visible = Math.sin(t * 9 + o.x * 5) > 0.1; o.m.children[0].rotation.y += dt * 0.4; } else { const k = o === nx ? 1 + Math.sin(t * 8) * 0.05 : 0.94; o.m.children[0].scale.setScalar(k); o.m.children[0].material.color.set(o === nx ? 0xff4a1a : 0xe8962a); o.m.children[2].rotation.y += dt * 3; } }
  }
  goalOf(at) { return this.st === 'fly' ? null : at(this.o.pos.x, this.o.pos.z, 'Mây cưỡi', { use: this.o }); }
  text() { return this.st === 'fly' ? `Vòng gió ${this.got}/${this.s.need}` : null; }
  sub() { return `Còn ${this.L.filter(o => !o.bad && o.u > this.u).length} vòng. Né mây đen`; }
  end() { this.land(); wipe(this.root); }
}

// ---------- nhử sét: vòng ngắm bám theo mình, khóa lại rồi đánh; cho nó trúng cột đồng ----------
const HIT = 2.7, ROD = 3.5;
export class Rods {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.st = 'off'; this.T = 0; this.miss = 0; const g = Q.g, G = this.root = new THREE.Group(); g.scene.add(G); this.k = 1;
    const v = Q.cur.v; this.R = s.rods.map(([x, z, h], i) => { const y = g.ground(x, z), o = { i, x, z, y, h, on: i < v }; o.ring = new THREE.Mesh(new THREE.RingGeometry(ROD - 0.35, ROD - 0.1, 40).rotateX(-Math.PI / 2), glass(0xffd76a, 0.5)); o.ring.position.set(x, y + 0.2, z); o.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, h + 9, 12, 1, true), glass(0x7ad8ff, 0)); o.beam.position.set(x, y + (h + 9) / 2, z); G.add(o.ring, o.beam); return o; });
    this.mk = new THREE.Group(); this.a = new THREE.Mesh(new THREE.RingGeometry(HIT - 0.22, HIT, 44).rotateX(-Math.PI / 2), glass(0x9fe8ff, 0.95)); this.b = new THREE.Mesh(new THREE.CircleGeometry(HIT, 36).rotateX(-Math.PI / 2), glass(0x9fe8ff, 0.3)); this.mk.add(this.a, this.b); this.mk.visible = false; G.add(this.mk);
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe8f6ff).multiplyScalar(1.6), transparent: true, side: THREE.DoubleSide, depthWrite: false })); this.bolt.frustumCulled = false; this.bolt.visible = false; G.add(this.bolt); this.os = [];
  }
  get calm() { return this.st !== 'off'; }
  re() { this.Q.goal = null; this.Q.T = 0; this.Q.path = null; }
  strike(x, y, z, h) { const n = 14, p = [], id = []; let X = x, Z = z; for (let i = 0; i <= n; i++) { const w = 0.16 + i * 0.03; p.push(X - w, y + h + i * 2.6, Z + w, X + w, y + h + i * 2.6, Z - w); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); X += (Math.random() - 0.5) * 2.2; Z += (Math.random() - 0.5) * 2.2; } this.bolt.geometry.dispose(); const g = this.bolt.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); this.bolt.visible = true; this.bl = 0.3; }
  update(dt) {
    const g = this.Q.g, p = g.player, P = p.pos, s = this.s, near = !p.dead && Math.hypot(P.x - s.at[0], P.z - s.at[1]) < s.far; if ((this.bl = (this.bl || 0) - dt) <= 0) this.bolt.visible = false; else this.bolt.material.opacity = Math.min(1, this.bl * 7);
    for (const o of this.R) { o.ring.visible = !o.on; o.ring.scale.setScalar(1 + Math.sin(g.t * 3 + o.i) * 0.03); const q = o.on ? 0.34 + Math.sin(g.t * 5 + o.i) * 0.08 : 0; o.beam.material.opacity += (q - o.beam.material.opacity) * Math.min(1, dt * 5); }
    if (!near) { if (this.st !== 'off') { this.st = 'off'; this.mk.visible = false; this.re(); } return; }
    if (this.st === 'off') { this.st = 'rest'; this.T = 1.2; emit('toast', 'Đứng sát cột, vòng đổi sang đỏ thì chạy ra'); for (const u of g.units) if (u.kind === 'mob' && !u.boss && !u.dead) { u.dead = true; u.deadT = 1; u.silent = true; } }
    this.T -= dt; const m = this.mk.position, col = c => { this.a.material.color.set(c); this.b.material.color.set(c); };
    if (this.st === 'rest') { if (this.T <= 0) { this.st = 'aim'; this.T = s.aim * this.k; this.mk.visible = true; m.copy(P); col(0x9fe8ff); this.re(); } }
    else if (this.st === 'aim') { const k = Math.min(1, dt * 9); m.x += (P.x - m.x) * k; m.z += (P.z - m.z) * k; m.y = g.ground(m.x, m.z) + 0.24; this.b.scale.setScalar(1 - Math.max(0, this.T / (s.aim * this.k)) * 0.9); if (this.T <= 0) { this.st = 'lock'; this.T = s.lock * this.k; col(0xff4a4a); sfx('tick'); this.re(); } }
    else if (this.st === 'lock') { this.a.material.opacity = Math.sin(g.t * 30) > 0 ? 1 : 0.5; if (this.T <= 0) { this.a.material.opacity = 0.95; this.mk.visible = false; this.st = 'rest'; this.T = 0.55; this.fire(m, p); this.re(); } }
  }
  fire(m, p) {
    const g = this.Q.g; let b = null, bd = ROD; for (const o of this.R) if (!o.on) { const d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd) { bd = d; b = o; } } const inx = Math.hypot(p.pos.x - m.x, p.pos.z - m.z) < HIT && !(p.invul > 0); sfx('thunder'); g.shake = Math.max(g.shake, 0.4);
    if (b) this.strike(b.x, b.y, b.z, b.h); else this.strike(m.x, m.y, m.z, 0); g.parts.emit(m.x, m.y + 0.4, m.z, { n: 30, col: 0x9fe8ff, col2: 0xfff06a, spd: 7, up: 3, life: 0.6, size: 0.26 }); g.ring?.({ x: m.x, y: m.y, z: m.z }, 0x9fe8ff, 4, 0.5);
    if (inx) { this.miss++; const q = Math.round(p.mhp * 0.12); p.hp = Math.max(1, p.hp - q); p.hurtT = 0.4; p.slowT = Math.max(p.slowT, 1); g.text(p.root.position, `Sét đánh −${q}`, 'hurt', 2.4); emit('hurt'); vib('hurt'); }
    if (b) { b.on = true; this.got = (this.got || 0) + 1; vib('crit'); g.text({ x: b.x, y: b.y + 2, z: b.z }, 'Cột đã nạp sét', 'link', 1, '#7ad8ff'); this.Q.add(1); } else if (!inx) g.text(p.root.position, 'Đánh hụt cột', 'miss', 2.4, '#c8d4e8');
  }
  goalOf(at, p) { // Auto: tới cột chưa nạp, khóa rồi thì lùi vào giữa
    const c = this.s.at, m = this.mk.position; if (this.st === 'lock') { const d = Math.hypot(c[0] - m.x, c[1] - m.z) || 1; return at(m.x + (c[0] - m.x) / d * 6, m.z + (c[1] - m.z) / d * 6, 'Chạy ra', { hold: 1 }); }
    let b = null, bd = 1e9; for (const o of this.R) if (!o.on) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } return b && at(b.x, b.z, 'Cột chưa nạp sét', { hold: 3 });
  }
  text() { return this.st === 'lock' ? 'Chạy ra!' : this.st === 'aim' ? 'Sét đang ngắm, đứng sát cột' : null; }
  sub() { return `Đã nạp ${this.R.filter(o => o.on).length}/${this.s.n} cột`; }
  end() { wipe(this.root); }
}
