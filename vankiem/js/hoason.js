// Vân Kiếm Lục — ba luật riêng của Hỏa Diệm Sơn: nện búa đúng nhịp, chạy trước dung nham, vật dụng của map 4
import * as THREE from 'three';
import { emit, rnd } from './state.js';
import { U } from './look.js';
import { sfx, vib } from './audio.js';
import { LAP } from './quest4.js';

const hot = (c, k = 1.5) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
// ---------- vật tương tác ----------
export function prop4(kind, add, tm) {
  if (kind === 'mam') { const d = tm(0x4a342a), s = tm(0x6ab04a), l = tm(0x9ad86a); add(new THREE.SphereGeometry(0.62, 12, 6, 0, 6.3, 0, 1.57), d, 0, 0, 0, [1, 0.42, 1]); add(new THREE.CylinderGeometry(0.04, 0.06, 0.6, 6), s, 0, 0.5, 0); for (let i = 0; i < 4; i++) { const a = i * 1.57, o = add(new THREE.SphereGeometry(0.27, 8, 5), i % 2 ? s : l, Math.cos(a) * 0.24, 0.78 + (i % 2) * 0.12, Math.sin(a) * 0.24, [1, 0.18, 0.5]); o.rotation.set(0, -a, 0.6); } return true; }
  if (kind === 'bua') { const w = tm(0x5e3a2a), s = tm(0x6a5c60), y = tm(0xf0d890), r = hot(0xff4a2a, 1.1); add(new THREE.CylinderGeometry(0.55, 0.7, 0.35, 8), s, 0, 0.15, 0); add(new THREE.BoxGeometry(0.42, 2.5, 0.42), w, 0, 1.45, 0); add(new THREE.BoxGeometry(0.62, 0.2, 0.62), s, 0, 2.75, 0); for (const k of [-1, 1]) { add(new THREE.BoxGeometry(0.34, 0.95, 0.03), y, 0, 1.75, k * 0.23); add(new THREE.BoxGeometry(0.06, 0.7, 0.04), r, 0, 1.75, k * 0.235); add(new THREE.BoxGeometry(0.2, 0.06, 0.04), r, 0, 1.95, k * 0.235); } return true; }
  if (kind === 'xich') { const k = tm(0x3a3238), g = tm(0x7a5a4a), r = hot(0xff5a1a); add(new THREE.CylinderGeometry(0.95, 1.2, 0.5, 6), k, 0, 0.2, 0); add(new THREE.CylinderGeometry(0.4, 0.62, 2.8, 6), g, 0, 1.7, 0); for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.6 - i * 0.06, 0.09, 6, 14).rotateX(Math.PI / 2 + 0.18 * (i - 1)), r, 0, 1 + i * 0.7, 0); for (let i = 0; i < 7; i++) { const o = add(new THREE.TorusGeometry(0.27, 0.075, 5, 10), i % 3 ? k : r, 0, 2.9 - i * 0.36, 0.62 + i * 0.33); o.rotation.set(0.8, i % 2 ? 1.57 : 0, 0); } add(new THREE.ConeGeometry(0.45, 0.8, 6), k, 0, 3.45, 0); return true; }
  if (kind === 'datran') { const k = tm(0x4a4046), r = hot(0xff6a1a); add(new THREE.CylinderGeometry(1.05, 1.25, 0.4, 8), k, 0, 0.15, 0); add(new THREE.DodecahedronGeometry(0.85, 0), k, 0, 1.05, 0, [1, 1.25, 1]); add(new THREE.TorusGeometry(0.86, 0.09, 6, 20).rotateX(Math.PI / 2), r, 0, 0.95, 0); add(new THREE.BoxGeometry(0.16, 0.9, 0.05), r, 0, 1.2, 0.78); return true; }
  return false;
}
// tảng đá nung nứt lửa, đứng yên như một yêu thú để chiêu nào cũng đánh trúng
let dg;
export function rockModel() {
  dg ||= new THREE.DodecahedronGeometry(1.6, 1).toNonIndexed(); const m = new THREE.MeshToonMaterial({ color: 0x4a3a3c }), c = hot(0xff6a1a, 1.3), root = new THREE.Group(), n = 5;
  c.transparent = m.transparent = true; for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 1 : 0, s = i ? 0.42 + (i % 3) * 0.12 : 1, o = new THREE.Mesh(dg, m), h = new THREE.Mesh(dg, c); o.position.set(Math.cos(a) * r * 1.3, i ? 0.35 : 1.05, Math.sin(a) * r * 1.3); o.scale.set(s, s * 1.05, s * 0.95); o.rotation.set(i, i * 2, 0); o.castShadow = true; h.position.copy(o.position); h.scale.copy(o.scale).multiplyScalar(0.962); h.rotation.set(i + 0.5, i * 2 + 0.7, 0.4); root.add(o, h); }
  return { root, M: { list: [m, c], flash(v) { m.emissive.setRGB(v * 0.5, v * 0.25, v * 0.1); }, fade(a) { m.opacity = c.opacity = a; }, dispose() { m.dispose(); c.dispose(); } }, height: 3, radius: 1.7, anim() { } };
}

// ---------- nện búa đúng nhịp ----------
const GOLD = 1.35;
export class Forge {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.t = 0; this.hit = 0; const g = Q.g, G = this.root = new THREE.Group(), ringG = new THREE.RingGeometry(0.93, 1.07, 56).rotateX(-Math.PI / 2), mt = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false });
    this.a = new THREE.Mesh(ringG, mt(0xffd76a, 0.95)); this.b = new THREE.Mesh(ringG, mt(0xff5a1a, 0.9)); this.a.scale.setScalar(GOLD); this.a.renderOrder = this.b.renderOrder = 7; this.bar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.15), hot(0xff7a2a)); this.bar.position.y = 0.06; G.add(this.a, this.b, this.bar); const y = g.ground(...s.at); G.position.set(s.at[0], y + 1.24, s.at[1]); g.scene.add(G);
    this.o = { i: 0, m: G, used: false, forge: this, pos: new THREE.Vector3(s.at[0], y, s.at[1]), D: { use: 1, n: s.on, btn: 'Nện búa' } };
  }
  get r() { return 3.1 - this.t / this.s.T * 2.6; } // vòng lửa thu từ ngoài vào
  get err() { return Math.abs(this.r - GOLD); }
  update(dt) {
    const p = this.Q.g.player, d = Math.hypot(p.pos.x - this.o.pos.x, p.pos.z - this.o.pos.z), on = d < 3.4 && !p.dead; this.a.visible = this.b.visible = on; if (this.wait > 0) { this.wait -= dt; this.b.visible = false; return; } if (!on) { this.t = 0; return; } this.t += dt; if (this.r < 0.5) this.t = 0; this.b.scale.setScalar(this.r); this.b.material.color.set(this.err < 0.24 ? 0xfff0b0 : 0xff5a1a);
    this.bar.material.color.setRGB(1.7, 0.45 + this.hit * 0.9, 0.1 + this.hit * 0.5); this.hit = Math.max(0, this.hit - dt * 3);
  }
  strike() {
    if (this.wait > 0) return; const g = this.Q.g, e = this.err, n = e < 0.24 ? 2 : e < 0.6 ? 1 : 0, P = this.root.position; this.t = 0; this.wait = 0.22; this.hit = n / 2; g.text(g.player.root.position, ['Lệch nhịp', 'Được', 'Chuẩn nhịp!'][n], n ? 'link' : 'miss', 2.6, ['#c8b8b0', '#ffb36a', '#ffe08a'][n]); this.last = n;
    g.player.yaw = Math.atan2(P.x - g.player.pos.x, P.z - g.player.pos.z); sfx('hit', n > 1); if (n) { vib('crit'); g.shake = Math.max(g.shake, 0.08 * n); g.parts.emit(P.x, P.y + 0.1, P.z, { n: 14 * n, col: 0xffb04a, col2: 0xfff0b0, spd: 5, up: 4, life: 0.6, size: 0.15 }); this.Q.add(n); }
  }
  end() { this.root.removeFromParent(); this.root.traverse(o => o.material?.dispose()); }
}

// ---------- chạy trước dung nham ----------
const ST = 0.004, W = 4.4;
export class Lava {
  constructor(Q, s) {
    this.Q = Q; this.s = s; const g = Q.g, P = this.P = []; let d = 0; for (let k = s.from + 0.05; k > s.to - 0.02; k -= ST) { const [x, z] = LAP(k), q = P[P.length - 1]; if (q) d += Math.hypot(x - q.x, z - q.z); P.push({ x, z, d, k }); }
    this.D0 = P.find(p => p.k <= s.from).d; this.L = P.find(p => p.k <= s.to).d; const [x, z] = this.at(this.D0), y = g.ground(x, z);
    this.start = [x, z]; this.end4 = this.at(this.L); this.o = { i: 0, m: Q.prop('datran'), used: false, D: { use: 1, n: 'Đá trấn', btn: 'Rút đá trấn' } }; this.o.m.position.set(...this.side(this.D0, 2)); this.o.m.position.y = g.ground(this.o.m.position.x, this.o.m.position.z); this.o.pos = this.o.m.position; g.world.group.add(this.o.m); this.y0 = y;
    // dải dung nham trải sẵn theo đường, chỉ vẽ phần đã chảy tới
    const n = P.length, A = new Float32Array(n * 5 * 3), B = new Float32Array(n * 5 * 2), I = []; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l; for (let j = 0; j < 5; j++) { const v = (j / 2 - 1) * W, X = P[i].x + nx * v, Z = P[i].z + nz * v, k = i * 5 + j; A.set([X, g.ground(X, Z) + 0.42 - Math.abs(j - 2) * 0.12, Z], k * 3); B.set([P[i].d, v], k * 2); if (i && j) I.push(k - 6, k - 1, k - 5, k - 1, k, k - 5); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(A, 3)); geo.setAttribute('aD', new THREE.BufferAttribute(B, 2)); geo.setIndex(I); this.u = { uTime: U.uTime, uF: { value: -99 }, uC: { value: 0 } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec2 aD; uniform float uF, uTime; varying vec2 v; void main(){ v = aD; vec3 p = position; float f = uF - aD.x; p.y += smoothstep(0.0, 1.5, f) * (0.5 * smoothstep(9.0, 1.0, f) + 0.1 * sin(aD.x * 1.3 - uTime * 3.0 + aD.y)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform float uF, uC, uTime; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 437.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main(){ vec2 q = vec2(v.x - uTime * 2.2, v.y); float a = n(q * 0.55) * 0.6 + n(q * 1.5 + 3.0) * 0.4, f = uF - v.x + (n(vec2(v.y * 1.2, uTime * 1.5)) - 0.5) * 2.2; if (f < 0.0) discard; float e = abs(v.y) + (n(vec2(v.x * 0.8, 2.0)) - 0.5) * 1.2; if (e > ${(W - 0.3).toFixed(1)}) discard;
          float k = smoothstep(0.62, 0.3, a) + smoothstep(5.0, 0.0, f) * 0.7; k *= 1.0 - uC; vec3 c = mix(vec3(0.12, 0.03, 0.03), vec3(1.0, 0.22, 0.03), smoothstep(0.05, 0.5, k)); c = mix(c, vec3(1.25, 0.72, 0.16), smoothstep(0.45, 1.0, k)); c = mix(c, vec3(1.4, 1.15, 0.6), smoothstep(1.0, 1.6, k)); gl_FragColor = vec4(c, 1.0 - smoothstep(0.75, 1.0, uC)); }` })); this.mesh.frustumCulled = false; this.mesh.visible = false; g.scene.add(this.mesh); this.F = -99; this.rocks = []; this.hard = 1; this.n = 0;
  }
  at(d) { const p = this.P[Math.min(this.P.length - 1, Math.max(0, this.P.findIndex(q => q.d >= d)))]; return [p.x, p.z]; }
  side(d, k) { const i = Math.max(1, this.P.findIndex(q => q.d >= d)), a = this.P[i - 1], b = this.P[Math.min(this.P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [a.x - (b.z - a.z) / l * k, 0, a.z + (b.x - a.x) / l * k]; }
  prog(p) { let b = 1e9, d = 0; for (const q of this.P) { const e = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (e < b) { b = e; d = q.d; } } return [d, Math.sqrt(b)]; }
  pull() { // rút đá trấn: dung nham vỡ bờ
    const g = this.Q.g; this.on = 1; this.T = 0; this.F = this.D0 - 15; this.rT = 1.6; this.u.uC.value = 0; this.mesh.visible = true; this.o.m.visible = false; g.shake = Math.max(g.shake, 0.6); sfx('slam', 1.5); for (const u of g.units) if (u.kind === 'mob' && !u.boss && !u.web && !u.dead) { u.dead = true; u.deadT = 1; u.silent = true; } emit('banner', { t: 'Dung nham vỡ bờ!', s: 'Chạy xuống Hỏa Thần Miếu, đừng ngoái lại' });
  }
  get left() { return Math.max(0, Math.round(this.pd - this.F)); }
  fail(why) { const g = this.Q.g, p = g.player; this.on = 0; this.cool = 0; this.o.used = false; this.o.m.visible = true; this.clear(); p.hp = Math.max(1, Math.round(p.hp - p.mhp * 0.25)); const [x, z] = this.at(this.D0 + 5); p.pos.set(x, g.ground(x, z), z); p.kb?.set(0, 0, 0); g.cam.init = false; this.Q.path = null; g.parts.emit(x, this.y0 + 1, z, { n: 30, col: 0xffa040, col2: 0xffffff, spd: 4, up: 3, life: 0.8, size: 0.3 }); emit('toast', why); }
  clear() { for (const r of this.rocks) r.removeFromParent(); this.rocks = []; }
  update(dt) {
    const g = this.Q.g, p = g.player; for (const r of this.rocks.slice()) { r.position.y -= dt * 17; r.rotation.x += dt * 5; if (r.position.y < r.userData.y) { r.removeFromParent(); this.rocks.splice(this.rocks.indexOf(r), 1); } }
    if (!this.on) { if (this.mesh.visible) { this.cool = (this.cool || 0) + dt; this.u.uC.value = Math.min(1, this.cool / 3); if (this.cool > 3) this.mesh.visible = false; } return; }
    this.T += dt; const [d, off] = this.prog(p.pos), dash = p.dodgeT > 0; this.pd = d; const gap = d - this.F, v = 5.35 * this.hard + Math.max(0, gap - 20) * 0.28; // bỏ xa quá thì dung nham chảy nhanh hơn, luôn đuổi sát lưng
    if (this.T > 1) this.F += v * dt; this.u.uF.value = this.F; g.shake = Math.max(g.shake, gap < 9 ? 0.16 : 0.07);
    const [fx, fz] = this.at(this.F), fy = g.ground(fx, fz); if ((this.e = (this.e || 0) - dt) <= 0) { this.e = 0.05; const [sx, , sz] = this.side(Math.max(0, this.F), rnd(-3.6, 3.6)); g.parts.emit(sx, fy + 0.8, sz, { n: 4, col: 0xffa030, col2: 0xff4a10, spd: 3, up: 4.5, life: 0.8, size: 0.42 }); }
    if (p.dead) { this.on = 0; this.o.used = false; this.o.m.visible = true; return this.clear(); }
    if (gap < 0.6) return this.fail('Dung nham đuổi kịp rồi. Rút đá trấn chạy lại nhé'); if (off > 14) return this.fail('Đi lạc khỏi đường rồi. Rút đá trấn chạy lại nhé');
    if (d >= this.L - 1) { this.on = 0; this.cool = 0; this.clear(); emit('banner', { t: 'Thoát rồi!', s: `Chạy hết ${this.T.toFixed(1).replace('.', ',')} giây, dung nham nguội lại sau lưng` }); this.won = this.T; sfx('win'); this.Q.add(1); return; }
    // đá rơi phía trước: thấy vòng đỏ thì tránh hoặc lướt qua
    if ((this.rT -= dt) <= 0 && d < this.L - 14) { this.rT = rnd(1.0, 1.5) / this.hard; const [x, , z] = this.side(d + 7.5 + rnd(0, 3), rnd(-2.6, 2.6)); if (g.world.map.bridge(x, z)) { this.rT = 0.25; return; } const T = 1.25, R = 1.9, y = g.ground(x, z), r = new THREE.Mesh(dg ||= new THREE.DodecahedronGeometry(1.6, 1).toNonIndexed(), this.rm ||= new THREE.MeshToonMaterial({ color: 0x4a3a3c, emissive: 0x401004 })); r.position.set(x, y + 17 * T, z); r.scale.setScalar(0.75); r.userData.y = y; g.scene.add(r); this.rocks.push(r);
      const k = g.caster; g.caster = null; g.telegraph(x, z, R, T, t => { g.parts.emit(x, y + 0.5, z, { n: 26, col: 0xff8a3a, col2: 0x6a5a5a, spd: 6, up: 4, life: 0.7, size: 0.35 }); g.shake = Math.max(g.shake, 0.25); if (this.on && Math.hypot(p.pos.x - x, p.pos.z - z) < R && p.dodgeT <= 0 && !p.dead) { const q = Math.round(p.mhp * 0.06); p.hp = Math.max(1, p.hp - q); p.slowT = Math.max(p.slowT, 0.9); g.text(p.root.position, `-${q}`, 'hurt'); emit('hurt'); this.n++; } }, 0xff5a2a); g.caster = k; }
  }
  end() { this.clear(); this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.rm?.dispose(); this.o.m.removeFromParent(); }
}
