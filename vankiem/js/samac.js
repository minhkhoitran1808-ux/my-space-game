// Vân Kiếm Lục — luật riêng của Vạn Lý Hoàng Sa: bão cát theo đợt, hố cát lún, chạy vượt bão và xoay gương dẫn nắng
import * as THREE from 'three';
import { S, emit } from './state.js';
import { sfx, vib } from './audio.js';
import { SUN8, DOOR8, MIR8 } from './quest8.js';

const hot = (c, k = 1.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const glass = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
const hyp = (a, b) => Math.hypot(a.x - b[0], a.z - b[1]);
const wipe = r => { r.removeFromParent(); r.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); };

// ---------- bão cát ----------
// k: bão mạnh tới đâu (0..1), hide: người chơi đang nấp kín tới đâu. Map đọc hai số này để đổi sương và màu trời
export const STORM = { ph: 'calm', T: 45, k: 0, hide: 0, hold: 0 };
const CALM = [55, 85], WARN = 8, BLOW = 22, FLOOR = 0.3; // giây lặng, giây báo trước, giây bão; mỗi 1,5 giây mất 4% máu (nhân vật tự hồi khoảng một nửa số đó), không đánh xuống dưới 30%
export function resetStorm() { Object.assign(STORM, { ph: 'calm', T: 45, k: 0, hide: 0, hold: 0 }); }
// mỗi khung, chỉ khi người chơi ở map 8. safe(x, z): chỗ này có che gió không
export function stormTick(g, u, dt, safe) {
  const st = STORM, K = g.q1.kit, kit = K?.storm, hid = safe(u.pos.x, u.pos.z) || !!kit && K.storm(u); st.hold = Math.max(0, st.hold - dt);
  const run = !!kit || st.hold > 0; // đang chạy vượt bão, hoặc yêu vương gọi bão
  if (!run && !g.boss && (st.T -= dt) <= 0) {
    if (st.ph === 'calm') { st.ph = 'warn'; st.T = WARN; emit('banner', { t: 'Bão cát sắp tới', s: 'Tìm ốc đảo, hang đá hoặc chân tường mà nấp' }); sfx('howl', 0.5); }
    else if (st.ph === 'warn') { st.ph = 'blow'; st.T = BLOW; }
    else { st.ph = 'calm'; st.T = CALM[0] + Math.random() * (CALM[1] - CALM[0]); emit('toast', 'Bão tan rồi'); }
  }
  if (g.boss && !run && st.ph !== 'calm') { st.ph = 'calm'; st.T = CALM[0]; }
  const want = run ? 0.85 : st.ph === 'blow' ? 1 : st.ph === 'warn' ? 0.28 : 0; st.k += (want - st.k) * Math.min(1, dt * 0.9); st.hide += ((hid ? 1 : 0) - st.hide) * Math.min(1, dt * 3);
  if (st.ph !== 'blow' || run || hid || u.dead) { u.sandT = 1; return; }
  u.slowT = Math.max(u.slowT, 0.05);
  if ((u.sandT = (u.sandT ?? 1) - dt) <= 0) { u.sandT = 1.5; const q = Math.round(u.mhp * 0.04); if (u.hp - q > u.mhp * FLOOR) { u.hp -= q; g.text(u.root.position, `Cát quất −${q}`, 'miss', 2.4, '#ffd9a0'); } }
}

// ---------- hố cát lún: bị kéo vào giữa, lướt ra là thoát; tới đáy thì cát phun lên bờ ----------
export function pitTick(g, u, dt, pits) {
  const F = u.fly;
  if (F?.pit) {
    F.t += dt; const k = Math.min(1, F.t / 0.8), y0 = g.ground(F.a[0], F.a[1]), y1 = g.ground(F.b[0], F.b[1]); u.pos.set(F.a[0] + (F.b[0] - F.a[0]) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 4.5, F.a[1] + (F.b[1] - F.a[1]) * k);
    u.invul = Math.max(u.invul, 0.2); u.kb.set(0, 0, 0); u.dodgeT = 0; u.state.mode = 'hit'; u.state.spd = 0; if (k >= 1) { u.fly = null; u.pos.y = y1; } u.model.pose(u.state, dt); u.root.position.copy(u.pos); return true;
  }
  if (u.dodgeT > 0 || F) return false;
  for (const p of pits) {
    const dx = p[0] - u.pos.x, dz = p[1] - u.pos.z, d = Math.hypot(dx, dz); if (d > p[2]) continue;
    const v = 1.1 + 1.5 * (1 - d / p[2]); if (d > 0.05) { u.pos.x += dx / d * Math.min(d, v * dt); u.pos.z += dz / d * Math.min(d, v * dt); } u.slowT = Math.max(u.slowT, 0.05);
    if (Math.random() < dt * 14) g.parts.emit(u.pos.x, u.pos.y + 0.15, u.pos.z, { n: 3, col: 0xe8c080, col2: 0xb8854a, spd: 1.6, up: 1.4, life: 0.5, size: 0.24 });
    if (!(u.pitS > g.t)) { u.pitS = g.t + 5; g.text(u.root.position, 'Cát lún! Lướt ra ngoài', 'link', 2.6, '#ffe0a0'); }
    if (d < 0.9) { const a = Math.random() * 6.28, q = Math.round(u.mhp * 0.06); u.hp = Math.max(1, u.hp - q); g.text(u.root.position, `−${q}`, 'hurt', 2.4); emit('hurt'); vib('hurt'); u.fly = { pit: 1, t: 0, a: [u.pos.x, u.pos.z], b: [p[0] + Math.cos(a) * (p[2] + 1.6), p[1] + Math.sin(a) * (p[2] + 1.6)] }; g.parts.emit(p[0], u.pos.y + 0.3, p[1], { n: 40, col: 0xf0cc88, col2: 0xb8854a, spd: 5, up: 8, life: 0.9, size: 0.4 }); return true; }
    return false;
  }
  return false;
}

// ---------- vật tương tác ----------
export const KIND8 = ['chum', 'bialac', 'binhdau'];
export function prop8(kind, add, tm) {
  if (kind === 'chum') { const c = tm(0xb8693a), d = tm(0x7a4226), w = tm(0x5ac0d0), s = tm(0xcdb07c); add(new THREE.CylinderGeometry(0.95, 1.1, 0.24, 10), s, 0, 0.1, 0); add(new THREE.SphereGeometry(0.62, 14, 10), c, 0, 0.78, 0, [1, 1.05, 1]); add(new THREE.CylinderGeometry(0.4, 0.46, 0.22, 14), d, 0, 1.42, 0); add(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 14), w, 0, 1.52, 0); add(new THREE.TorusGeometry(0.6, 0.05, 5, 22).rotateX(Math.PI / 2), d, 0, 0.95, 0); return true; }
  if (kind === 'bialac') { const s = tm(0xcaa26a), d = tm(0x9a7040), g = hot(0xffc85a); add(new THREE.SphereGeometry(1.5, 12, 6), tm(0xe2b878), 0, -0.35, 0, [1, 0.42, 1]); const b = add(new THREE.BoxGeometry(1.2, 2, 0.34), s, 0, 1, 0); b.rotation.set(-0.12, 0, 0.1); const t = add(new THREE.CylinderGeometry(0.6, 0.6, 0.34, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), d, -0.1, 1.98, -0.12); t.rotation.set(-0.12, 0, 0.1); for (let i = 0; i < 4; i++) { const l = add(new THREE.BoxGeometry(0.75 - (i % 2) * 0.22, 0.07, 0.03), g, -0.02 - i * 0.03, 0.75 + i * 0.27, 0.2 - i * 0.032); l.rotation.set(-0.12, 0, 0.1); } return true; }
  if (kind === 'binhdau') { const c = tm(0x5a3a30), r = tm(0xd8482a), g = hot(0xff8a2a); add(new THREE.TorusGeometry(0.95, 0.2, 6, 18).rotateX(Math.PI / 2), tm(0xc89a5a), 0, 0.08, 0); for (const [x, z, k] of [[0, 0, 1], [0.42, 0.25, 0.72], [-0.36, 0.3, 0.66]]) { add(new THREE.SphereGeometry(0.42 * k, 12, 8), c, x, 0.42 * k, z, [1, 1.15, 1]); add(new THREE.CylinderGeometry(0.15 * k, 0.2 * k, 0.24 * k, 10), r, x, 0.96 * k, z); add(new THREE.ConeGeometry(0.07 * k, 0.24 * k, 6), g, x, 1.2 * k, z); } return true; }
  return false;
}

// ---------- vượt bão: chạy qua các bia chắn gió đúng thứ tự, ngoài bia thì mất hơi ----------
const NAP = 2.6;
export class Dash {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.i = Q.cur.v; this.air = 1; this.st = this.i ? 'run' : 'idle'; const g = Q.g, G = this.root = new THREE.Group(); g.scene.add(G); this.os = [];
    this.R = s.run.map(([x, z], i) => { const y = g.ground(x, z), r = new THREE.Mesh(new THREE.RingGeometry(NAP - 0.22, NAP, 40).rotateX(-Math.PI / 2), glass(0xffe08a, 0.8)); r.position.set(x, y + 0.2, z); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 9, 14, 1, true).translate(0, 4.5, 0), glass(0xffc85a, 0.3)); b.position.set(x, y, z); G.add(r, b); return { x, z, r, b, i }; });
  }
  get calm() { return this.st === 'run'; } // đang chạy thì yêu thú không quấy
  storm(u) { return this.R.some(o => Math.hypot(u.pos.x - o.x, u.pos.z - o.z) < NAP); }
  re() { this.Q.goal = null; this.Q.path = null; this.Q.T = 0; }
  update(dt) {
    const g = this.Q.g, p = g.player, s = this.s; for (const o of this.R) { const on = o.i === this.i; o.b.visible = on; o.r.material.opacity = o.i < this.i ? 0.25 : on ? 0.75 + Math.sin(g.t * 5) * 0.2 : 0.4; o.r.scale.setScalar(on ? 1 + Math.sin(g.t * 4) * 0.04 : 1); }
    if (p.dead) { this.air = 1; return; } const n = this.R[this.i]; if (!n) return; const d = Math.hypot(p.pos.x - n.x, p.pos.z - n.z), hid = this.storm(p);
    if (this.st === 'run') {
      for (const u of g.units) if (u.kind === 'mob' && !u.boss && !u.dead && Math.hypot(u.pos.x - p.pos.x, u.pos.z - p.pos.z) < 16) { u.dead = true; u.deadT = 1; u.silent = true; }
      if (hid) this.air = Math.min(1, this.air + dt * 0.75); else { this.air -= dt / s.air; const w = Math.max(0, Math.sin(g.t * 1.4)) * s.push; p.pos.x += w * dt; if (Math.random() < dt * 20) g.parts.emit(p.pos.x - 2, p.pos.y + 0.6 + Math.random(), p.pos.z + (Math.random() - 0.5) * 3, { n: 1, col: 0xf0cc88, col2: 0xd8a45a, spd: 3, up: 0.2, life: 0.5, size: 0.4, grav: 0 }); }
      if (this.air <= 0) { const b = this.R[Math.max(0, this.i - 1)], q = Math.round(p.mhp * 0.08); p.hp = Math.max(1, p.hp - q); p.pos.set(b.x, g.ground(b.x, b.z), b.z); p.kb.set(0, 0, 0); this.air = 1; emit('hurt'); vib('hurt'); emit('toast', 'Hết hơi! Bạn lùi về bia trước. Thở đầy rồi hãy chạy'); this.fail = (this.fail || 0) + 1; this.re(); return; }
    }
    if (d < NAP - 0.4) {
      if (this.st === 'idle') { this.st = 'run'; emit('banner', { t: 'Vượt bão', s: 'Nấp sau bia để lấy hơi, rồi chạy sang bia kế' }); }
      this.i++; sfx('an', this.i % 8); g.ring?.({ x: n.x, y: g.ground(n.x, n.z), z: n.z }, 0xffe08a, 4, 0.6); g.text(p.root.position, `Bia ${this.i}/${s.n}`, 'link', 2.5, '#ffe27a');
      if (this.i >= this.R.length) { this.st = 'done'; this.won = 1; if (s.g !== undefined) { S.q8.g = Math.max(S.q8.g || 0, s.g + 1); emit('banner', { t: 'Tường bão đã tan', s: 'Cát Môn mở lối lên phía bắc' }); g.shake = Math.max(g.shake, 0.4); } } this.re(); this.Q.add(1);
    }
  }
  goalOf(at, p) { const n = this.R[this.i], b = this.R[this.i - 1]; if (!n) return null; if (this.st === 'run' && b && this.air < 0.95 && Math.hypot(p.x - b.x, p.z - b.z) < NAP) return at(b.x, b.z, 'Lấy hơi', { hold: NAP }); return at(n.x, n.z, this.i ? 'Bia chắn gió kế tiếp' : 'Bia chắn gió đầu tiên', { hold: 1.2 }); }
  text() { return this.st === 'run' ? `Còn ${Math.max(0, Math.round(this.air * 100))}% hơi` : null; }
  sub() { return `Bia chắn gió ${this.i}/${this.s.n}`; }
  end() { wipe(this.root); }
}

// ---------- xoay gương: tia nắng đi từ cột nắng qua từng gương tới cửa đền ----------
const STEP = Math.PI / 4;
// tia rời gương i phải nhắm tới đâu
const aimOf = i => { const a = MIR8[i], b = MIR8[i + 1] || DOOR8; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
export const mirrorYaw = (i, k) => aimOf(i) + k * STEP; // k = 0 là đúng hướng
export class Mirrors {
  constructor(Q, s) {
    this.Q = Q; this.s = s; const g = Q.g, G = this.root = new THREE.Group(); g.scene.add(G); this.H = g.world.mirrors || []; const v = Q.cur.v;
    this.k = MIR8.map((m, i) => i < v ? 0 : m[2]); this.y = this.k.map((k, i) => mirrorYaw(i, k));
    this.os = MIR8.map(([x, z], i) => { const m = new THREE.Group(); m.position.set(x, g.ground(x, z), z); const r = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.9, 36).rotateX(-Math.PI / 2), glass(0xffe08a, 0.6)); r.position.y = 0.16; m.add(r); G.add(m); return { i, m, r, used: false, pos: m.position, D: { use: 1, n: `Gương đồng ${i + 1}`, btn: 'Xoay gương' }, on: () => this.turn(i) }; });
    this.B = MIR8.concat([0]).map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), glass(0xffd36a, 0.85)); G.add(m); return m; }); this.lit = v;
  }
  turn(i) { if (this.won) return; this.k[i] = (this.k[i] + 7) % 8; sfx('tick'); this.Q.g.ring?.(this.os[i].pos, 0xffe08a, 1.8, 0.4); this.Q.goal = null; this.Q.T = 0; }
  get chain() { let n = 0; while (n < this.k.length && this.k[n] === 0) n++; return n; }
  ray(m, a, b) { m.visible = true; m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b)); }
  update(dt) {
    const g = this.Q.g, top = i => { const [x, z] = MIR8[i]; return new THREE.Vector3(x, g.ground(x, z) + 1.9, z); }, n = this.chain;
    this.k.forEach((k, i) => { const w = mirrorYaw(i, k), d = Math.atan2(Math.sin(w - this.y[i]), Math.cos(w - this.y[i])); this.y[i] += d * Math.min(1, dt * 7); if (this.H[i]) this.H[i].rotation.y = this.y[i]; this.os[i].r.material.color.set(k ? 0xffe08a : 0x9affb0); this.os[i].r.scale.setScalar(k ? 1 + Math.sin(g.t * 3 + i) * 0.05 : 1); this.os[i].used = k === 0; });
    // tia nắng: đoạn i đi từ nguồn (hoặc gương i - 1) tới gương i; gương lệch thì tia văng ra hướng nó đang quay
    this.B.forEach((m, i) => { m.visible = false; if (i > n) return; const a = i ? top(i - 1) : new THREE.Vector3(SUN8[0], g.ground(...SUN8) + 5.2, SUN8[1]); if (i < MIR8.length) this.ray(m, a, top(i)); else this.ray(m, a, new THREE.Vector3(DOOR8[0], g.ground(...DOOR8) + 2.4, DOOR8[1])); m.material.opacity = 0.7 + Math.sin(g.t * 6 + i) * 0.15; });
    if (n < MIR8.length) { const m = this.stray ||= (() => { const q = new THREE.Mesh(this.B[0].geometry.clone(), glass(0xff9a4a, 0.5)); this.root.add(q); return q; })(), a = top(n); this.ray(m, a, a.clone().add(new THREE.Vector3(Math.sin(this.y[n]) * 6, -0.5, Math.cos(this.y[n]) * 6))); } else if (this.stray) this.stray.visible = false;
    if (!this.won && n > this.lit) { const add = n - this.lit; this.lit = n; if (n >= MIR8.length) { this.won = 1; if (this.s.g !== undefined) { S.q8.g = Math.max(S.q8.g || 0, this.s.g + 1); emit('banner', { t: 'Cửa đền đã sáng', s: 'Bức tường cát cuối cùng tan ra' }); } g.shake = Math.max(g.shake, 0.4); } sfx('an', n % 8); this.Q.add(add); }
  }
  goalOf(at) { const o = this.os[Math.min(this.chain, this.os.length - 1)]; return at(o.pos.x, o.pos.z, o.D.n, { use: o }); }
  text() { return this.won ? null : `Tia nắng qua ${this.chain}/${this.k.length} gương`; }
  sub() { return 'Xoay tới khi tia chạm tấm kế tiếp'; }
  end() { wipe(this.root); }
}
export const KIT8 = { bao: Dash, guong: Mirrors };
