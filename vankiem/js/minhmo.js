// Vân Kiếm Lục — hai luật riêng của U Minh Cổ Mộ: dẫn vong hồn đi theo đèn, giải phong ấn theo thứ tự linh thú; vật dụng của map 5
import * as THREE from 'three';
import { S, emit, rnd } from './state.js';
import { sfx, vib } from './audio.js';

const hot = (c, k = 1.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
// ---------- vật tương tác ----------
export function prop5(kind, add, tm) {
  if (kind === 'moc') { const s = tm(0x8a90a8), d = tm(0x5a6078), g = hot(0x58ffd6); add(new THREE.BoxGeometry(1.7, 0.35, 1), d, 0, 0.12, 0); add(new THREE.BoxGeometry(1.15, 2.1, 0.34), s, 0, 1.25, 0); add(new THREE.BoxGeometry(1.45, 0.24, 0.6), d, 0, 2.38, 0); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(i % 2 ? 0.34 : 0.5, 0.09, 0.03), g, i % 2 ? 0.06 : -0.03, 1.8 - i * 0.32, 0.18); return true; }
  if (kind === 'quan') { const w = tm(0x5a3040), k = tm(0x33202e), y = tm(0xf0d050), g = hot(0x58ffd6); add(new THREE.BoxGeometry(1.7, 0.3, 3.2), tm(0x6a7088), 0, 0.1, 0); add(new THREE.BoxGeometry(1.15, 0.85, 2.6), w, 0, 0.65, 0); add(new THREE.BoxGeometry(1.05, 0.08, 2.4), g, 0, 1.1, 0); const l = add(new THREE.BoxGeometry(1.4, 0.24, 2.85), k, 0.14, 1.24, 0.06); l.rotation.set(0, 0.1, 0.07); for (const s of [-0.8, 0.8]) add(new THREE.BoxGeometry(1.2, 0.1, 0.12), y, 0, 0.65, s); return true; }
  return false;
}
// vong hồn: giọt sáng có đuôi, hai mắt, má hồng
let gB, gE, gT;
function soulModel(c = 0x9affe4) {
  gB ||= new THREE.LatheGeometry([[0, 0.62], [0.17, 0.58], [0.3, 0.42], [0.33, 0.2], [0.29, 0], [0.33, -0.2], [0.24, -0.27], [0.16, -0.18], [0, -0.22]].map(a => new THREE.Vector2(...a)), 14); gE ||= new THREE.SphereGeometry(0.05, 7, 6); gT ||= new THREE.SphereGeometry(0.62, 12, 9);
  const g = new THREE.Group(), b = new THREE.Mesh(gB, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.15), transparent: true, opacity: 0.92 })), a = new THREE.Mesh(gT, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })), k = new THREE.MeshBasicMaterial({ color: 0x14303a }), p = new THREE.MeshBasicMaterial({ color: 0xff9ab0 }); a.position.y = 0.15; g.add(b, a);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(gE, k), q = new THREE.Mesh(gE, p); e.position.set(s * 0.11, 0.27, 0.3); e.scale.set(1, 1.5, 0.6); q.position.set(s * 0.19, 0.17, 0.275); q.scale.set(0.9, 0.5, 0.4); g.add(e, q); } return g;
}
// quỷ sai: áo choàng khói đen, mắt đỏ, tay dài
function huntModel() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x140c24, transparent: true, opacity: 0.94 }), h = new THREE.MeshBasicMaterial({ color: 0x5a2a8a, transparent: true, opacity: 0.35, side: THREE.BackSide, depthWrite: false }), r = hot(0xff3a4a, 1.6), geo = new THREE.LatheGeometry([[0, 1.05], [0.24, 1], [0.36, 0.76], [0.34, 0.5], [0.55, 0.1], [0.72, -0.55], [0.5, -0.4], [0.3, -0.62], [0, -0.4]].map(a => new THREE.Vector2(...a)), 9);
  g.add(new THREE.Mesh(geo, m)); const o = new THREE.Mesh(geo, h); o.scale.setScalar(1.18); g.add(o); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), r); e.position.set(s * 0.13, 0.78, 0.31); e.scale.set(1.5, 0.7, 0.6); e.rotation.z = s * 0.4; const a = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.95, 6), m); a.position.set(s * 0.46, 0.3, 0.42); a.rotation.set(1.9, 0, s * -0.25); g.add(e, a); } return g;
}
const free = o => o.traverse(m => { m.material?.dispose(); if (m.geometry && ![gB, gE, gT].includes(m.geometry)) m.geometry.dispose(); });

// ---------- dẫn hồn: đi gần thì theo, nối đuôi sau lưng; quỷ sai rình bắt đứa đi cuối ----------
export class Souls {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.os = []; this.t = 0; this.tail = []; this.path = []; this.lost = 0; this.hard = 1; const g = Q.g, G = this.root = new THREE.Group(); g.scene.add(G); const left = s.n - Q.cur.v;
    this.L = s.p.slice(0, s.n).slice(-left).map(([x, z], i) => { const c = Q.grid.cell(x, z); if (c >= 0) [x, z] = Q.grid.xy(c); const m = soulModel([0x9affe4, 0xbfe0ff, 0xd8c8ff][i % 3]); G.add(m); const o = { i, m, x, z, st: 'wait', pos: m.position }; m.position.set(x, g.ground(x, z) + 0.9, z); return o; });
    const [x, z] = s.to, y = g.ground(x, z); this.to = { x, z }; this.gate = new THREE.Group(); this.gate.position.set(x, y + 0.14, z); const mt = o => new THREE.MeshBasicMaterial({ color: 0x7affd8, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); this.r1 = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.6, 48).rotateX(-Math.PI / 2), mt(0.75)); this.r2 = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.32, 6).rotateX(-Math.PI / 2), mt(0.7)); const c = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 5, 32, 1, true).translate(0, 2.5, 0), mt(0.1)); this.gate.add(this.r1, this.r2, c); G.add(this.gate);
    this.H = Array.from({ length: s.hunt || 0 }, (_, i) => { const m = huntModel(), q = s.p[(i * 3 + 1) % s.p.length]; m.position.set(q[0], g.ground(...q) + 1.2, q[1]); G.add(m); return { m, rest: 6 + i * 5, a: i * 3 }; });
  }
  get left() { return this.L.filter(o => o.st !== 'home').length; }
  // điểm cách người d mét, tính ngược theo đường đã đi
  back(d) { const p = this.Q.g.player.pos; let a = p; for (let i = this.path.length - 1; i >= 0; i--) { const b = this.path[i], l = Math.hypot(a.x - b.x, a.z - b.z); if (l >= d) { const k = d / l; return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k]; } d -= l; a = b; } return [a.x, a.z]; }
  drop(o, why) { this.tail.splice(this.tail.indexOf(o), 1); o.st = 'back'; this.lost++; const g = this.Q.g; g.text(o.m.position, why, 'miss', 0.8, '#ff9ab0'); sfx('hurt'); this.Q.goal = null; this.Q.T = 0; }
  update(dt) {
    const Q = this.Q, g = Q.g, p = g.player, P = p.pos; this.t += dt; const q = this.path[this.path.length - 1]; if (!q || Math.hypot(q.x - P.x, q.z - P.z) > 0.35) { if (q && Math.hypot(q.x - P.x, q.z - P.z) > 8) this.path = []; this.path.push({ x: P.x, z: P.z }); if (this.path.length > 90) this.path.shift(); }
    if (p.dead) { while (this.tail.length) this.drop(this.tail[0], 'Lạc mất rồi'); }
    if ((this.cool = (this.cool || 0) - dt) <= 0 && this.tail.length && this.hp !== undefined && p.hp < this.hp - p.mhp * 0.07) { this.cool = 4; this.drop(this.tail[this.tail.length - 1], 'Sợ quá, chạy mất!'); } this.hp = p.hp;
    for (const o of this.L) { const m = o.m.position; let x = m.x, z = m.z, k = 5; if (o.st === 'home') { if (!o.m.visible) continue; m.y += dt * 4.5; o.m.scale.multiplyScalar(1 - dt * 0.9); o.m.rotation.y += dt * 7; if ((o.h -= dt) <= 0) o.m.visible = false; continue; }
      if (o.st === 'wait') { x = o.x + Math.cos(this.t * 0.6 + o.i * 2) * 0.7; z = o.z + Math.sin(this.t * 0.6 + o.i * 2) * 0.7; if (!p.dead && Math.hypot(P.x - m.x, P.z - m.z) < 2.4) { o.st = 'tail'; this.tail.push(o); g.text(m, ['Đợi ta với!', 'Có đèn kìa!', 'Ta đi cùng!'][o.i % 3], 'exp', 0.9); sfx('an', this.tail.length); g.parts.emit(m.x, m.y, m.z, { n: 14, col: 0x9affe4, col2: 0xffffff, spd: 2, up: 2.5, life: 0.7, size: 0.2 }); Q.idle = 0; Q.goal = null; Q.T = 0; } }
      else if (o.st === 'tail') { [x, z] = this.back(1.5 * (this.tail.indexOf(o) + 1) + 0.3); k = 9; }
      else { const d = Math.hypot(o.x - m.x, o.z - m.z), v = Math.min(1, dt * 9 / Math.max(d, 0.01)); m.x += (o.x - m.x) * v; m.z += (o.z - m.z) * v; if (d < 0.6) o.st = 'wait'; x = m.x; z = m.z; }
      const f = Math.min(1, dt * k), dx = x - m.x, dz = z - m.z; m.x += dx * f; m.z += dz * f; m.y += (g.ground(m.x, m.z) + 0.85 + Math.sin(this.t * 2.6 + o.i) * 0.14 - m.y) * Math.min(1, dt * 7); const w = o.st === 'tail' && Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : Math.atan2(P.x - m.x, P.z - m.z); o.m.rotation.y += Math.atan2(Math.sin(w - o.m.rotation.y), Math.cos(w - o.m.rotation.y)) * Math.min(1, dt * 8); o.m.scale.set(1, 1 + Math.sin(this.t * 5 + o.i) * 0.05, 1); }
    // quỷ sai: bám đứa đi cuối, thấy đèn (người chơi) tới gần thì lùi
    for (const h of this.H) { const m = h.m.position, T = this.tail[this.tail.length - 1], dp = Math.hypot(P.x - m.x, P.z - m.z); let tx, tz, v = 2.2; h.rest -= dt; h.flee = (h.flee || 0) - dt; if (dp < 3.1 && h.flee <= 0) { h.flee = 2.2; if (h.rest <= 0) { g.text(m, 'Chói mắt!', 'miss', 1.2, '#c8a0ff'); sfx('dodge'); } }
      if (h.flee > 0) { tx = m.x + (m.x - P.x) * 4; tz = m.z + (m.z - P.z) * 4; v = 6.5; } else if (T && h.rest <= 0) { tx = T.m.position.x; tz = T.m.position.z; v = 4.5 * this.hard; if (Math.hypot(tx - m.x, tz - m.z) < 0.95) { h.rest = 7; h.flee = 1.4; this.drop(T, 'Bị quỷ sai bắt mất!'); g.parts.emit(m.x, m.y, m.z, { n: 22, col: 0x6a3aa0, col2: 0xff4a5a, spd: 3.5, up: 2, life: 0.8, size: 0.3 }); } } else { const C = T ? T.m.position : { x: this.to.x, z: this.to.z - 12 }; tx = C.x + Math.cos(this.t * 0.5 + h.a) * 11; tz = C.z + Math.sin(this.t * 0.5 + h.a) * 11; }
      const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz) || 1, s = Math.min(d, v * dt); m.x += dx / d * s; m.z += dz / d * s; m.y += (g.ground(m.x, m.z) + 1.15 + Math.sin(this.t * 2 + h.a) * 0.2 - m.y) * Math.min(1, dt * 5); h.m.rotation.y = Math.atan2(dx, dz); const a = h.rest > 0 ? 0.45 : 0.94; h.m.children[0].material.opacity += (a - h.m.children[0].material.opacity) * Math.min(1, dt * 3); }
    this.r2.rotation.y += dt * 0.7; const u = 1 + Math.sin(this.t * 2.4) * 0.04; this.r1.scale.set(u, 1, u);
    if (this.tail.length && !p.dead && Math.hypot(P.x - this.to.x, P.z - this.to.z) < 3.6) { const n = this.tail.length; for (const o of this.tail) { o.st = 'home'; o.h = 1.6; } this.tail = []; sfx('win'); g.shake = Math.max(g.shake, 0.1); g.ring?.({ x: this.to.x, y: this.gate.position.y, z: this.to.z }, 0x7affd8, 5, 0.8); g.text(p.root.position, `Đưa về ${n} hồn`, 'link', 2.6, '#7affd8'); this.got = (this.got || 0) + n; Q.add(n); }
  }
  goalOf(at, p) { // Auto và mũi tên: gom vài hồn rồi mang về
    const W = this.L.filter(o => o.st === 'wait'), n = this.tail.length, to = () => at(this.to.x, this.to.z, this.s.tn, { hold: 2.2 }); if (n && (n >= 3 || !W.length)) return to(); let b = null, bd = 1e9; for (const o of W) { const d = Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z); if (d < bd) { bd = d; b = o; } } return b && !(n && bd > 45) ? at(b.x, b.z, 'Vong hồn lạc', { hold: 1.4 }) : n ? to() : null;
  }
  end() { this.root.removeFromParent(); free(this.root); }
}

// ---------- giải phong ấn: bốn trụ linh thú sáng lần lượt, chạm lại đúng thứ tự ----------
export const BEAST = [['Thanh Long', '龍', 0x4aa8ff], ['Chu Tước', '雀', 0xff5a4a], ['Bạch Hổ', '虎', 0xfff0b8], ['Huyền Vũ', '武', 0xb07aff]], POS = [[-2.5, -2.4], [2.5, -2.4], [-2.5, 2.4], [2.5, 2.4]];
function sigil(ch) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); x.font = "900 76px 'Noto Serif','Noto Serif CJK SC',serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export class Seal {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.st = 'idle'; this.r = 0; this.i = 0; this.T = 0; this.miss = 0; this.beat = 0.62; const g = Q.g, G = this.root = new THREE.Group(); g.world.group.add(G); const [cx, cz] = s.at; this.c = { x: cx, z: cz };
    const tm = c => new THREE.MeshToonMaterial({ color: c }), st = tm(0x7a80a0), dk = tm(0x3e425c), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n), put = (o, geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; o.add(k); return k; };
    const M = new THREE.Group(), y0 = g.ground(cx, cz); M.position.set(cx, y0, cz); put(M, cyl(1.15, 1.3, 0.3, 8), dk, 0, 0.1, 0); this.core = put(M, new THREE.TorusGeometry(0.8, 0.07, 6, 36).rotateX(Math.PI / 2), hot(0x58ffd6), 0, 0.3, 0); put(M, new THREE.OctahedronGeometry(0.3, 0), this.core.material, 0, 0.62, 0); G.add(M);
    const mk = (m, btn, n) => ({ i: 0, m, used: false, pos: m.position, D: { use: 1, n, btn } }); this.o = { ...mk(M, 'Khởi ấn', 'Mắt trận'), on: () => this.begin() };
    this.P = BEAST.map(([n, ch, col], i) => { const m = new THREE.Group(), x = cx + POS[i][0], z = cz + POS[i][1]; m.position.set(x, g.ground(x, z), z); put(m, cyl(0.62, 0.78, 0.35, 6), dk, 0, 0.12, 0); put(m, cyl(0.4, 0.54, 1.25, 6), st, 0, 0.9, 0); const glow = new THREE.MeshBasicMaterial({ color: col }), orb = put(m, new THREE.IcosahedronGeometry(0.36, 1), glow, 0, 1.9, 0), t = sigil(ch), sm = new THREE.SpriteMaterial({ map: t, color: col, transparent: true, depthWrite: false }), sp = new THREE.Sprite(sm); sp.position.y = 2.85; sp.scale.setScalar(0.95); m.add(sp); const bm = new THREE.Mesh(cyl(0.45, 0.6, 9, 16, 1, true).translate(0, 4.6, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.add(bm); G.add(m); return { ...mk(m, 'Chạm ấn', n), i: i + 1, k: i, col: new THREE.Color(col), glow, orb, sm, sp, bm, v: 0, on: () => this.hit(i) }; }); this.os = [this.o, ...this.P];
    this.P.forEach(o => { o.used = true; });
  }
  get len() { return this.s.len[this.r]; }
  get calm() { return this.st !== 'idle' && this.st !== 'done'; } // đang giải thì yêu thú không kéo tới
  begin() { this.seq = Array.from({ length: this.len }, () => Math.random() * 4 | 0); for (let i = 1; i < this.seq.length; i++) if (this.seq[i] === this.seq[i - 1]) this.seq[i] = (this.seq[i] + 1 + (Math.random() * 3 | 0)) % 4; this.show(); const P = this.Q.g.player.pos; for (const u of this.Q.g.units) if (u.kind === 'mob' && !u.boss && !u.dead && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 16) { u.dead = true; u.deadT = 1; u.silent = true; } }
  show() { this.st = 'show'; this.T = -0.7; this.i = 0; this.o.used = true; for (const o of this.P) o.used = true; this.re(); }
  re() { this.Q.goal = null; this.Q.T = 0; this.Q.path = null; }
  flash(k) { const o = this.P[k], g = this.Q.g; o.v = 1; sfx('an', [0, 2, 4, 7][k]); g.parts.emit(o.pos.x, o.pos.y + 1.9, o.pos.z, { n: 12, col: o.col.getHex(), col2: 0xffffff, spd: 2.4, up: 2, life: 0.6, size: 0.18 }); }
  hit(k) {
    if (this.st !== 'in') return; const g = this.Q.g, p = g.player; this.flash(k); this.Q.idle = 0;
    if (this.seq[this.i] === k) { if (++this.i < this.seq.length) return this.re(); this.r++; vib('crit'); g.shake = Math.max(g.shake, 0.2); if (this.r >= this.s.len.length) { this.st = 'done'; this.won = 1; if (this.s.g !== undefined) S.q5.g = Math.max(S.q5.g || 0, this.s.g + 1); sfx('shieldBreak'); emit('banner', { t: 'Phong ấn đã giải', s: 'Cổng mở ra rồi' }); g.ring?.({ x: this.c.x, y: this.o.pos.y, z: this.c.z }, 0x7affd8, 9, 1); return this.Q.add(1); } sfx('win'); g.text(p.root.position, `Đúng! Còn ${this.s.len.length - this.r} lượt`, 'link', 2.6, '#7affd8'); this.st = 'wait'; this.T = 0; for (const o of this.P) o.used = true; return this.re(); }
    this.miss++; const q = Math.round(p.mhp * 0.08); p.hp = Math.max(1, p.hp - q); g.text(p.root.position, `Sai thứ tự −${q}`, 'hurt', 2.6); emit('hurt'); g.shake = Math.max(g.shake, 0.25); this.show(); this.T = -1.3;
  }
  update(dt) {
    const g = this.Q.g, p = g.player.pos, d = Math.hypot(p.x - this.c.x, p.z - this.c.z);
    if (this.st !== 'idle' && this.st !== 'done' && (d > 13 || g.player.dead)) { this.st = 'idle'; this.r = 0; this.o.used = false; for (const o of this.P) o.used = true; this.re(); }
    if (this.st === 'wait' && (this.T += dt) > 0.9) this.begin();
    if (this.st === 'show') { this.T += dt; const k = Math.floor(this.T / this.beat); if (this.T >= 0 && k >= this.i) { if (this.i < this.seq.length) this.flash(this.seq[this.i++]); else { this.st = 'in'; this.i = 0; for (const o of this.P) o.used = false; this.re(); } } }
    this.core.scale.setScalar(this.st === 'idle' ? 1 + Math.sin(g.t * 3) * 0.06 : 0.8); for (const o of this.P) { o.v = Math.max(0, o.v - dt * 1.9); const b = 0.32 + o.v * 1.5 + (this.st === 'in' ? 0.2 : 0); o.glow.color.copy(o.col).multiplyScalar(b); o.sm.opacity = Math.min(1, 0.4 + o.v + (this.st === 'in' ? 0.25 : 0)); o.sp.scale.setScalar(0.95 + o.v * 0.7); o.bm.material.opacity = o.v * 0.5; o.orb.rotation.y += dt; o.orb.position.y = 1.9 + Math.sin(g.t * 2 + o.k) * 0.05 + o.v * 0.15; }
  }
  goalOf(at) { const c = this.c; if (this.st === 'idle') return at(c.x, c.z, 'Mắt trận', { use: this.o }); if (this.st === 'in' && this.Q.g.auto) { const o = this.P[this.seq[this.i]]; return at(o.pos.x, o.pos.z, o.D.n, { use: o }); } return at(c.x, c.z, 'Phong ấn', { hold: this.st === 'in' ? 12 : 1.6 }); }
  text() { return this.st === 'show' || this.st === 'wait' ? 'Nhìn kỹ thứ tự sáng' : this.st === 'in' ? `Chạm lại đúng thứ tự (${this.i}/${this.seq.length})` : null; }
  end() { this.root.removeFromParent(); this.root.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
}
