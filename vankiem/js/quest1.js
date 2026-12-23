// Vân Kiếm Lục — nhiệm vụ map 1: 12 việc nối tiếp ở năm nơi, bảng cáo thị vô hạn, chỉ đường và tự tìm đường.
import * as THREE from 'three';
import { MOBS, ZONES, Q1, NPC1, expNeed } from './data.js';
import { S, emit, on, rnd, ri, pick, gainExp, saveLocal } from './state.js';
import { mergeByMat } from './npc.js';
import { gradMap } from './models.js';

const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const BOARD = { x: -3.6, z: -14.4 }, HARBOR = [-25.5, -165]; // bảng cáo thị cạnh cổng; chỗ ngư ông dừng chân
const PLACE = { thon: [4, -22], tra: [38, -18], truc: [-42, -72], thu: [-4, -66], ho: [44, -62], mieu: [50, -124], thac: [-26, -158] };

// ---------- tìm đường trên lưới 1,5 m: né vật cản, ngại lội nước và leo dốc ----------
const G0 = 1.5; let GX = -90, GZ = -222, GW = 126, GH = 182; // khung lưới lấy theo từng map
class Nav {
  constructor(g) {
    [GX, GZ, GW, GH] = g.world.map.nav; const n = GW * GH, w = g.world; this.g = g; this.ok = new Uint8Array(n); this.h = new Float32Array(n); this.wet = new Uint8Array(n);
    for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) { const x = GX + k * G0, z = GZ + j * G0; if (!w.map.inside(x, z, 1)) continue; let f = 1; for (const c of w.near(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.r + 0.5) { f = 0; break; } this.ok[i] = f; this.h[i] = g.ground(x, z); this.wet[i] = w.map.wet(x, z) ? 1 : 0; }
    // chỉ giữ vùng đi tới được từ cổng thôn: hốc kín sát tường không được nhận làm điểm xuất phát
    const seen = new Uint8Array(n), Q = [this.cell(0, -8)]; seen[Q[0]] = 1; for (let q = 0; q < Q.length; q++) for (const d of [1, -1, GW, -GW]) { const j = Q[q] + d; if (j >= 0 && j < n && this.ok[j] && !seen[j]) { seen[j] = 1; Q.push(j); } } if (Q.length > 2000) this.ok = seen;
  }
  cell(x, z) { // ô đi được gần nhất
    const a = clamp(Math.round((x - GX) / G0), 0, GW - 1), b = clamp(Math.round((z - GZ) / G0), 0, GH - 1); let best = -1, bd = 1e9;
    for (let r = 0; r < 7 && best < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const u = a + i, v = b + j; if (u < 0 || v < 0 || u >= GW || v >= GH || !this.ok[v * GW + u]) continue; const d = Math.hypot(GX + u * G0 - x, GZ + v * G0 - z); if (d < bd) { bd = d; best = v * GW + u; } }
    return best;
  }
  // đang ở hốc ngoài vùng đi được: dò lưới mịn 0,5 m quanh mình để tìm khe ra; bị vây kín thì trả về chỗ trống gần nhất để nhấc ra
  escape(p, r = 0.42) {
    const c0 = this.cell(p.x, p.z); if (c0 < 0) return null; const main = (x, z) => { const a = Math.round((x - GX) / G0), b = Math.round((z - GZ) / G0), i = b * GW + a; return this.ok[i] && Math.hypot(GX + a * G0 - x, GZ + b * G0 - z) < 0.45; };
    const R = 30, W = 2 * R + 1, seen = new Int32Array(W * W).fill(-1), w = this.g.world, free = (x, z) => { for (const c of w.near(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.r + r) return false; return true; }, Q = [R * W + R]; seen[Q[0]] = Q[0];
    for (let q = 0; q < Q.length; q++) { const i = Q[q], a = i % W, b = i / W | 0, x = p.x + (a - R) * 0.5, z = p.z + (b - R) * 0.5; if (main(x, z)) { const P = [{ x, z }]; for (let k = i; seen[k] !== k; k = seen[k]) P.push({ x: p.x + (k % W - R) * 0.5, z: p.z + ((k / W | 0) - R) * 0.5 }); return { P: P.reverse() }; } for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = a + u, n = b + v, j = n * W + m; if (m < 0 || n < 0 || m >= W || n >= W || seen[j] >= 0 || !free(p.x + (m - R) * 0.5, p.z + (n - R) * 0.5)) continue; seen[j] = i; Q.push(j); } }
    return { out: { x: GX + c0 % GW * G0, z: GZ + (c0 / GW | 0) * G0 } };
  }
  path(a, b) {
    const s = this.cell(a.x, a.z), e = this.cell(b.x, b.z); if (s < 0 || e < 0) return null;
    const n = GW * GH, C = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1), ex = e % GW, ez = e / GW | 0, H = [], F = []; // đống nhị phân
    const push = (i, f) => { let k = H.length; H.push(i); F.push(f); while (k) { const p = k - 1 >> 1; if (F[p] <= f) break; H[k] = H[p]; F[k] = F[p]; k = p; } H[k] = i; F[k] = f; };
    const pop = () => { const r = H[0], i = H.pop(), f = F.pop(), m = H.length; if (m) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[k] = H[c]; F[k] = F[c]; k = c; } H[k] = i; F[k] = f; } return r; };
    const est = i => Math.hypot(i % GW - ex, (i / GW | 0) - ez); C[s] = 0; push(s, est(s)); const done = new Uint8Array(n);
    while (H.length) {
      const i = pop(); if (i === e) break; if (done[i]) continue; done[i] = 1; const x = i % GW, z = i / GW | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= GW || v >= GH) continue; const j = v * GW + u; if (!this.ok[j] || done[j] || (dx && dz && !(this.ok[z * GW + u] && this.ok[v * GW + x]))) continue; const c = C[i] + Math.hypot(dx, dz) * (this.wet[j] ? 2.6 : 1) + Math.abs(this.h[j] - this.h[i]) * 0.7; if (c < C[j]) { C[j] = c; from[j] = i; push(j, c + est(j)); } }
    }
    if (from[e] < 0 && s !== e) return null; const P = []; for (let i = e; i >= 0; i = from[i]) P.push({ x: GX + i % GW * G0, z: GZ + (i / GW | 0) * G0 }); P.reverse(); P.push({ x: b.x, z: b.z }); return P;
  }
}

// ---------- vật tương tác ----------
const tm = (c, o = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o });
function prop(kind) {
  const g = new THREE.Group(), add = (geo, m, x, y, z, s) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (s) o.scale.set(...s); o.castShadow = true; g.add(o); return o; };
  if (kind === 'track') { const m = new THREE.MeshBasicMaterial({ color: 0x2c1c10, transparent: true, opacity: 0.75, depthWrite: false }), c = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2); for (let i = 0; i < 3; i++) for (const [x, z, s] of [[0, 0, 0.19], [-0.2, -0.27, 0.085], [-0.07, -0.33, 0.09], [0.08, -0.33, 0.09], [0.21, -0.26, 0.085]]) add(c, m, x + (i % 2 ? 0.3 : -0.3), 0.07 + i * 0.002, z - i * 0.95 + 0.9, [s, 1, s * 1.15]).castShadow = false; }
  else if (kind === 'dinh') { const b = tm(0x9a7a3c), d = tm(0x5a4222); add(new THREE.CylinderGeometry(0.52, 0.36, 0.6, 12), b, 0, 0.85, 0); add(new THREE.TorusGeometry(0.52, 0.07, 6, 18).rotateX(Math.PI / 2), d, 0, 1.15, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; add(new THREE.CylinderGeometry(0.07, 0.05, 0.6, 6), d, Math.cos(a) * 0.34, 0.3, Math.sin(a) * 0.34); } for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.15, 0.04, 6, 12), d, s * 0.45, 1.32, 0); for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 4), tm(0xb23a2a), (i - 1) * 0.12, 1.4, 0); }
  else if (kind === 'ong') { const w = tm(0x6b4a34), y = tm(0xe0a83a), k = tm(0x8a5a1c); add(new THREE.CylinderGeometry(0.42, 0.52, 0.75, 9), w, 0, 0.35, 0); for (const [h, r] of [[0.85, 0.36], [1.08, 0.42], [1.31, 0.38], [1.51, 0.26]]) add(new THREE.SphereGeometry(r, 12, 8), y, 0, h, 0, [1, 0.42, 1]); add(new THREE.SphereGeometry(0.1, 8, 6), k, 0, 1.05, 0.38); }
  else if (kind === 'board') { const w = tm(0x6e4530), p = tm(0xf0e6c8), r = tm(0xa8352a); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.11, 2.5, 8), w, s * 1.05, 1.2, 0); add(new THREE.BoxGeometry(2.1, 1.25, 0.1), tm(0x8a5c3c), 0, 1.5, 0); add(new THREE.BoxGeometry(2.7, 0.14, 0.7), r, 0, 2.42, 0); for (const [x, y, a, b] of [[-0.62, 1.55, 0.55, 0.8], [0.08, 1.65, 0.6, 0.6], [0.7, 1.45, 0.45, 0.75], [0.1, 1.13, 0.5, 0.28]]) add(new THREE.BoxGeometry(a, b, 0.03), p, x, y, 0.075); }
  mergeByMat(g); return g;
}

export class MapQuests {
  constructor(g) {
    this.g = g; this.goal = null; this.path = null; this.nav = null; this.objs = []; this.fly = []; this.T = 0; this.live = null; this.auto = false;
    const m = new THREE.MeshBasicMaterial({ color: 0xffd04a, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cy = new THREE.CylinderGeometry(0.4, 0.6, 22, 18, 6, true).translate(0, 11, 0), P = cy.attributes.position, A = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) A.set([1, 1, 1, Math.pow(1 - P.getY(i) / 22, 1.3)], i * 4); cy.setAttribute('color', new THREE.BufferAttribute(A, 4)); // đậm ở chân, tan dần lên trời
    this.beam = new THREE.Group(); this.beam.add(new THREE.Mesh(cy, m), new THREE.Mesh(new THREE.RingGeometry(0.9, 1.12, 40).rotateX(-Math.PI / 2).translate(0, 0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }))); this.beam.visible = false; this.beam.renderOrder = 6; g.scene.add(this.beam);
    on('cloudLoaded', () => this.reset());
  }
  get on() { return this.g.mode === 'zone' && !!this.g.world.map?.q1; }
  get cur() { return S.q1.cur; }
  def(c = this.cur) { return !c ? null : c.b || Q1[c.k]; }
  step() { const c = this.cur, q = this.def(); return c && q.s[c.st] || null; }
  get done() { return !!this.cur && !this.step(); }
  npc(id) { return this.g.world.npcs.find(n => n.D.id === id); }
  // vào map: dựng bảng cáo thị, xếp ngư ông đúng chỗ, dọn trạng thái dở
  enter() {
    this.reset(); this.grid = this.g.mode === 'zone' && this.g.world.map ? new Nav(this.g) : null; if (!this.on) { this.beam.visible = false; return; }
    const b = prop('board'), y = this.g.ground(BOARD.x, BOARD.z); b.position.set(BOARD.x, y, BOARD.z); b.rotation.y = Math.PI * 0.86; this.g.world.group.add(b);
    this.board = { D: { board: 1, n: 'Bảng cáo thị', btn: 'Xem cáo thị' }, pos: b.position };
    if (S.q1.i >= 10) this.moveNpc('ngu', HARBOR[0], HARBOR[1]); this.marks();
  }
  reset() { for (const o of this.objs) o.m.removeFromParent(); for (const f of this.fly) f.m.removeFromParent(); this.objs = []; this.fly = []; this.live = null; this.goal = null; this.path = null; this.nav = null; if (this.g.world) this.g.world.night = 0; for (const u of this.g.units) if (u.q) { u.silent = true; u.dead = true; u.deadT = 1; } }
  moveNpc(id, x, z, yaw) { const n = this.npc(id); if (!n) return; n.D.x = x; n.D.z = z; if (yaw !== undefined) n.D.yaw = yaw; n.root.position.set(x, this.g.ground(x, z) + 0.03, z); }
  // ---------- nhận / trả ----------
  next() { return S.q1.i < Q1.length ? Q1[S.q1.i] : null; }
  info(D) { // tình trạng của người này với chuỗi nhiệm vụ
    const c = this.cur, q = this.def(), n = this.next();
    if (c && !c.b && this.done && q.to === D.id) return { st: 'done', q };
    if (c && !c.b && (q.by === D.id || q.to === D.id)) return { st: 'busy', q };
    if (!c && n?.by === D.id) return { st: 'offer', q: n }; if (c?.b && n?.by === D.id) return { st: 'wait', q: n };
    return { st: '' };
  }
  accept() { const n = this.next(); if (this.cur || !n) return; S.q1.cur = { k: S.q1.i, st: 0, v: 0 }; this.changed(); emit('q1', { t: 'new', q: n }); }
  offerBoard() { // một tờ cáo thị ngẫu nhiên
    const k = pick(ZONES[0].mobs), M = MOBS[k].n, w = ri(0, 3), L = pick(Object.keys(PLACE).filter(p => p !== 'thon')), P = this.g.world.map.places.find(p => p.id === L);
    const it = { tho: 'chân thỏ', moclinh: 'mầm cây', soi: 'nanh sói' }[k], ic = { tho: 0xf4e8d2, moclinh: 0x8fd06a, soi: 0xe8ecf0 }[k], n = w === 1 ? ri(5, 7) : w === 2 ? 0 : ri(7, 11);
    const q = w === 0 ? { n: `Truy lùng ${M}`, s: [{ t: 'kill', k, n, x: `Hạ ${M}` }], d: `${M} quấy phá người đi đường. Ai hạ được ${n} con, thôn có thưởng.` }
      : w === 1 ? { n: `Thu mua ${it}`, s: [{ t: 'drop', k, n, it, c: ic, x: `Nhặt ${it}` }], d: `Bạch Chỉ cần ${n} ${it} để làm thuốc, giá cao.` }
      : w === 2 ? { n: `Dẹp loạn ${P.n}`, s: [{ t: 'wave', at: PLACE[L], w: [3, 4], x: `Dẹp loạn ở ${P.n}` }], d: `Yêu thú kéo về ${P.n}. Hãy tới đó dẹp giúp.` }
      : { n: 'Giữ đường trong cốc', s: [{ t: 'kill', n, x: 'Hạ yêu thú bất kỳ' }], d: `Hạ ${n} yêu thú bất kỳ để đường đi được yên.` };
    return { ...q, lv: Math.min(12, S.lv), pct: 20, r: { silver: 120 + 40 * Math.min(12, S.lv), iron: ri(2, 5) }, seed: Math.random() };
  }
  takeBoard(q) { if (this.cur) return; S.q1.cur = { b: q, st: 0, v: 0 }; this.changed(); emit('q1', { t: 'new', q }); }
  drop() { if (!this.cur) return; this.reset(); S.q1.cur = null; if (S.q1.i === 9) this.home(); this.changed(); }
  home() { const D = NPC1.find(n => n.id === 'ngu'); this.moveNpc('ngu', D.x0, D.z0); }
  exp(q) { const l = Math.min(S.lv, q.lv + 3); return Math.round(expNeed(l) * q.pct / 100 / 5) * 5; }
  claim() {
    const c = this.cur, q = this.def(); if (!c || !this.done) return null; const r = q.r || {}, x = this.exp(q);
    S.silver += r.silver || 0; S.iron += r.iron || 0; S.stones += r.stones || 0; S.potions += r.potions || 0; S.tickets.beast += r.beast || 0; S.tickets.weapon += r.weapon || 0;
    if (!c.b) S.q1.i++; else S.q1.n = (S.q1.n || 0) + 1; S.q1.cur = null; this.reset(); gainExp(x); emit('equip'); this.changed(); emit('q1', { t: 'claim', q, x }); return { q, x };
  }
  changed() { this.goal = null; this.path = null; this.T = 0; this.idle = 0; this.marks(); saveLocal(); }
  marks() { for (const n of this.g.world.npcs) if (n.D.q1) { const s = this.info(n.D).st; n.m1.visible = s === 'offer'; n.m2.visible = s === 'done'; } }
  advance() { const c = this.cur; c.st++; c.v = 0; delete c.u; this.live = null; for (const o of this.objs) o.m.removeFromParent(); this.objs = []; this.goal = null; this.path = null; this.T = 0; this.idle = 0; this.marks(); saveLocal(); if (this.done) { if (this.def().auto || this.cur.b) this.claim(); else emit('q1', { t: 'ready', q: this.def() }); } }
  add(n = 1) { const c = this.cur, s = this.step(); c.v = Math.min(s.n, c.v + n); this.idle = 0; if (c.v >= s.n) this.advance(); }
  // ---------- sự kiện ----------
  kill(u) {
    if (!this.on || !this.cur) return; const s = this.step(); if (!s) return;
    if (s.t === 'kill' && (!s.k || s.k === u.key)) this.add();
    else if (s.t === 'drop' && s.k === u.key && Math.random() < 0.8) this.item(u.pos, s);
    else if (s.t === 'boss' && u.boss) this.advance();
  }
  item(p, s) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(s.c).multiplyScalar(1.3) })); m.position.set(p.x, p.y + 0.6, p.z); this.g.scene.add(m); this.fly.push({ m, t: 0, s, c: this.cur }); }
  // gọi một toán yêu thú quanh điểm p, lao vào người chơi
  spawn(p, keys, o = {}) { const g = this.g, l = []; keys.forEach((k, i) => { let x, z, n = 0; do { const a = i / keys.length * 6.28 + rnd(-0.5, 0.5), r = rnd(6.5, 9.5) + n * 0.15; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; } while (++n < 24 && (!g.world.map.inside(x, z, 3) || g.world.map.wet(x, z) || g.world.near(x, z).some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.7))); const e = o.elite && i === 0, u = g.addMob(k, clamp(S.lv + ri(-1, 0), 1, 10), x, z, { elite: e }); u.q = 1; u.aggro = true; g.ring?.(u.pos, 0xff8a5a, 1.6, 0.5); l.push(u); }); return l; }
  mix(n) { return Array.from({ length: n }, () => pick(ZONES[0].mobs)); }
  alive() { return this.live.m.filter(u => !u.dead && this.g.units.includes(u)).length; }
  near() { // thứ có thể bấm trong tầm với
    if (!this.on) return null; const p = this.g.player.pos; if (this.board && hyp(this.board.pos, p) < 2.6) return this.board;
    if (!this.live) for (const o of this.objs) if (!o.used && hyp(o.pos, p) < 2.6) return o; return null;
  }
  use(o) {
    if (!o || o.used || this.live || !this.step()) return; const s = this.step(), c = this.cur; o.used = true; (c.u ||= []).push(o.i);
    this.g.ring?.(o.pos, 0xffd76a, 2, 0.6); if (s.o === 'dinh') { const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 7).translate(0, 1.55, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9a3a).multiplyScalar(1.6) })); o.m.add(f); o.f = f; } else o.m.visible = s.o !== 'track';
    const k = s.m?.[c.v]; if (k) { this.live = { m: this.spawn(o.pos, Array.isArray(k) ? k : this.mix(k), { elite: s.elite }), use: 1 }; emit('toast', s.w || 'Yêu thú kéo tới!'); } else this.add();
  }
  // ---------- mỗi khung ----------
  update(dt) {
    const g = this.g, p = g.player; if (!this.on || !p) { this.beam.visible = false; return; }
    for (const f of this.fly.slice()) { f.t += dt; const m = f.m; m.rotation.y += dt * 5; if (f.t < 0.45) m.position.y += dt * 1.6; else { const k = Math.min(1, dt * (4 + f.t * 6)); m.position.x += (p.pos.x - m.position.x) * k; m.position.y += (p.pos.y + 1 - m.position.y) * k; m.position.z += (p.pos.z - m.position.z) * k; if (hyp(m.position, p.pos) < 0.7 || f.t > 3) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); this.fly.splice(this.fly.indexOf(f), 1); if (this.cur === f.c && this.step() === f.s) { g.text(p.root.position, `+1 ${f.s.it}`, 'exp', 2.3); this.add(); } } } }
    const s = this.step(), c = this.cur; this.idle = (this.idle || 0) + dt; g.world.night = 0;
    if (p.dead && this.live) { for (const u of this.live.m || []) { u.silent = true; u.dead = true; u.deadT = 1; } if (this.live.use) { const i = c.u?.pop(), o = this.objs.find(o => o.i === i); if (o) { o.used = false; o.m.visible = true; o.f?.removeFromParent(); } } if (this.live.w !== undefined) c.v = 0; this.live = null; emit('toast', 'Hồi phục rồi quay lại làm tiếp nhé'); }
    if (s?.t === 'use') {
      if (!this.objs.length) s.p.forEach(([x, z], i) => { const m = prop(s.o), y = g.ground(x, z); m.position.set(x, y, z); m.rotation.y = i * 1.3; g.world.group.add(m); const used = !!c.u?.includes(i); if (used && s.o === 'track') m.visible = false; this.objs.push({ i, m, used, pos: m.position, D: { use: 1, n: s.on, btn: s.act } }); });
      for (const o of this.objs) o.f?.scale.set(1 + Math.sin(g.t * 11 + o.i) * 0.15, 1 + Math.sin(g.t * 8) * 0.2, 1);
      if (this.live && !this.alive()) { this.live = null; this.add(); }
    } else if (s?.t === 'wave') {
      const at = { x: s.at[0], z: s.at[1] }; if (s.night) g.world.night = 1;
      if (!this.live) { if ((this.rest = (this.rest || 0) - dt) <= 0 && !p.dead && hyp(p.pos, at) < 9) { this.live = { m: this.spawn(at, this.mix(s.w[c.v])), w: 1 }; emit('banner', { t: `Đợt ${c.v + 1}/${s.w.length}`, s: s.x }); } }
      else if (!this.alive()) { this.live = null; s.n = s.w.length; this.rest = 3; this.add(); }
    } else if (s?.t === 'escort') this.escort(s, dt);
    else if (s?.t === 'boss' && !g.boss && !p.dead) { const [x, z] = g.world.map.boss; if (hyp(p.pos, { x, z }) < 20) { g.zoneKills = 99; g.summonBoss(); } }
    if ((this.T -= dt) <= 0) { this.T = 0.3; this.goal = this.find(); }
    const G = this.goal, far = G && !G.mob && hyp(G, p.pos) > 5; this.beam.visible = !!far && g.mode === 'zone' && !g.med; if (far) { this.beam.position.set(G.x, g.ground(G.x, G.z), G.z); this.beam.children[0].material.opacity = 0.62 + Math.sin(g.t * 2.4) * 0.12; this.beam.children[1].scale.setScalar(1 + (g.t * 0.7 % 1) * 0.6); }
  }
  // hộ tống: ngư ông đi theo đường, dừng khi khách ở xa hoặc có phục kích
  escort(s, dt) {
    const g = this.g, p = g.player, n = this.npc('ngu'); if (!n) return; let L = this.live;
    if (!L) { if (p.dead || hyp(p.pos, n.D) > 7) return; const P = this.grid.path(n.D, { x: s.to[0], z: s.to[1] }); if (!P) return; let len = 0; for (let i = 1; i < P.length; i++) len += hyp(P[i], P[i - 1]); L = this.live = { m: [], P, i: 1, len, w: 0, hit: 0 }; emit('toast', 'Ngư Ông: Đi thôi, ngươi nhớ theo sát ta!'); }
    if (this.alive()) { L.go = 0; if ((L.cry = (L.cry || 0) - dt) <= 0) { L.cry = 5; g.text(n.root.position, 'Cứu ta với!', 'exp', 2.6); } return; }
    if (hyp(p.pos, n.D) > 11) { if ((L.cry = (L.cry || 0) - dt) <= 0) { L.cry = 6; g.text(n.root.position, 'Đợi ta với!', 'exp', 2.6); } return; }
    const q = L.P[L.i]; if (!q) { n.D.yaw = 0.4; this.add(1); return; }
    const d = hyp(q, n.D), v = Math.min(d, 3.7 * dt); if (d < 0.3) { L.i++; } else { this.moveNpc('ngu', n.D.x + (q.x - n.D.x) / d * v, n.D.z + (q.z - n.D.z) / d * v); n.D.yaw = Math.atan2(q.x - n.D.x, q.z - n.D.z); n.root.rotation.y = n.D.yaw; n.root.position.y += Math.abs(Math.sin(g.t * 8)) * 0.07; L.w += v; }
    if (L.hit < s.m.length && L.w > L.len * (L.hit + 1) / (s.m.length + 1.2)) { L.m = this.spawn(n.D, this.mix(s.m[L.hit++])); emit('toast', 'Phục kích! Che chở cho Ngư Ông!'); }
  }
  // ---------- mục tiêu hiện tại ----------
  find() {
    const g = this.g, p = g.player.pos, c = this.cur, q = this.def(), s = this.step(), at = (x, z, l, o) => ({ x, z, l, ...o }), who = id => { const n = this.npc(id); return n && at(n.D.x, n.D.z, n.D.n, { npc: id }); };
    if (!c) { const n = this.next(); return n ? { ...who(n.by), offer: 1 } : at(BOARD.x, BOARD.z, 'Bảng cáo thị', { board: 1, offer: 1 }); }
    if (!s) return who(q.to);
    const mob = k => { let b = null, bd = 1e9; for (const u of g.units) if (u.kind === 'mob' && !u.dead && (!k || (k === 'q' ? u.q : u.key === k))) { const d = hyp(u.pos, p); if (d < bd) { bd = d; b = u; } } return b; };
    if (s.t === 'kill' || s.t === 'drop') { if (s.at) { const [x, z] = s.at; if (Math.hypot(p.x - x, p.z - z) > 45) return at(x, z, s.x); } const u = mob(s.k); return u ? at(u.pos.x, u.pos.z, MOBS[u.key].n, { mob: 1, k: s.k || '*', late: this.idle > 20 }) : at(p.x, p.z, '', { mob: 1, k: s.k || '*', none: 1 }); }
    if (this.live && this.alive()) { const u = mob('q'); if (u) return at(u.pos.x, u.pos.z, 'Yêu thú', { mob: 1, k: 'q', late: 1 }); }
    if (s.t === 'use') { let b = null, bd = 1e9; for (const o of this.objs) if (!o.used) { const d = hyp(o.pos, p); if (d < bd) { bd = d; b = o; } } return b && at(b.pos.x, b.pos.z, s.on, { use: b }); }
    if (s.t === 'wave') return at(s.at[0], s.at[1], s.x);
    if (s.t === 'escort') { const n = this.npc('ngu'); return at(n.D.x, n.D.z, 'Ngư Ông', { hold: 4 }); }
    if (s.t === 'boss') return g.boss ? at(g.boss.pos.x, g.boss.pos.z, 'Hắc Hùng Vương', { mob: 1, k: 'boss', late: 1 }) : at(...g.world.map.boss, 'Hắc Hùng Động');
    return null;
  }
  // tới nơi thì tự làm việc cần làm (dùng cho Auto và tự tìm đường)
  touch(auto) {
    const G = this.goal; if (!G) return; const D = G.npc && this.npc(G.npc)?.D;
    if (D) { if (!auto) return emit('talk', D); if (this.info(D).st === 'done') this.claim(); else if (this.info(D).st === 'offer') this.accept(); }
    else if (G.board) { if (auto) this.takeBoard(this.offerBoard()); else emit('talk', this.board.D); }
    else if (G.use) this.use(G.use);
  }
  // hướng đi kế tiếp tới mục tiêu, hoặc null khi đã tới
  steer(u, dt, G = this.goal) {
    if (!G) return null; const d = hyp(G, u.pos), stop = G.hold || (G.npc || G.board || G.use ? 1.9 : 2.2); if (d < stop) { this.path = null; return null; }
    if ((this.stuckT = (this.stuckT || 0) - dt) <= 0) { const o = this.stuckP; if (o && hyp(o, u.pos) < 0.7 && u.dodgeT <= 0) { this.path = null; this.jolt = 0.4 + 0.25 * (this.joltN = Math.min(5, (this.joltN || 0) + 1)); this.joltA = rnd(0, 6.28); } else this.joltN = 0; this.stuckP = { x: u.pos.x, z: u.pos.z }; this.stuckT = 0.9; }
    if ((this.jolt = (this.jolt || 0) - dt) > 0 && !this.trap) return new THREE.Vector3(Math.cos(this.joltA), 0, Math.sin(this.joltA));
    if (!this.path || hyp(this.path.to, G) > 2 || this.path.i >= this.path.P.length) {
      const c = this.grid.cell(u.pos.x, u.pos.z), t = this.g.t;
      if (c >= 0 && Math.hypot(GX + c % GW * G0 - u.pos.x, GZ + (c / GW | 0) * G0 - u.pos.z) > 1.1) {
        if (this.trap && t - this.trap.t1 < 0.6) { this.trap.t1 = t; if (t - this.trap.t0 > 1.6) { const o = this.trap.out; u.pos.x = o.x; u.pos.z = o.z; this.trap = null; this.g.ring?.(u.pos, 0x9fe6ff, 2, 0.5); } return new THREE.Vector3(G.x - u.pos.x, 0, G.z - u.pos.z).normalize(); }
        const E = this.grid.escape(u.pos); if (E?.P?.length > 1) this.path = { P: E.P, i: 0, to: { x: G.x, z: G.z }, fine: 1 }; else if (E?.out) { this.trap = { t0: t, t1: t, out: E.out }; return new THREE.Vector3(0, 0, 1); }
      } else this.trap = null;
      const P = this.path?.fine ? 0 : this.grid.path(u.pos, G); if (P === 0) ; else if (!P) return new THREE.Vector3(G.x - u.pos.x, 0, G.z - u.pos.z).normalize(); else this.path = { P, i: 1, to: { x: G.x, z: G.z } }; }
    const A = this.path; while (A.i < A.P.length - 1 && hyp(A.P[A.i], u.pos) < (A.fine ? 0.3 : 1.25)) A.i++; if (A.fine && A.i >= A.P.length - 1 && hyp(A.P[A.i], u.pos) < 0.5) { this.path = null; return this.steer(u, 0, G); } const q = A.P[Math.min(A.i, A.P.length - 1)]; const v = new THREE.Vector3(q.x - u.pos.x, 0, q.z - u.pos.z); if (A.i >= A.P.length - 1 && v.length() < 0.5) { this.path = null; return null; } return v.normalize();
  }
  walk() { if (!this.on || !this.goal) return false; if (this.goal.mob && !this.goal.late) this.idle = 99; this.nav = 1; this.path = null; return true; } // bấm vào khung nhiệm vụ
  walkMove(u, dt) { if (this.goal?.mob && hyp(this.goal, u.pos) < 4) { this.nav = null; return null; } const v = this.steer(u, dt); if (!v) { this.nav = null; this.touch(false); } return v; }
  // Auto: có nên bỏ qua yêu thú lang thang để đi làm nhiệm vụ không
  want() { if (!this.on || S.set.autoQ === false || !this.goal || this.g.boss && this.goal.k !== 'boss') return null; const n = this.next(); if (!this.cur && n && S.lv < n.lv) return null; return this.goal; }
  hud() { // dòng chữ cho khung nhiệm vụ
    const c = this.cur, q = this.def(), s = this.step(), G = this.goal, n = this.next(), d = G && !G.none ? Math.round(hyp(G, this.g.player.pos)) + ' m' : '';
    if (!c) return n ? { b: n.n, t: S.lv < n.lv ? `Nên đạt cấp ${n.lv} rồi gặp ${NPC1.find(x => x.id === n.by).n}` : `Gặp ${NPC1.find(x => x.id === n.by).n} để nhận việc`, d, i: S.q1.i } : { b: 'Cáo thị mới', t: 'Xem bảng cáo thị ở cổng thôn', d };
    if (!s) return { b: q.n, t: `Về gặp ${NPC1.find(x => x.id === q.to).n}`, d, ok: 1 };
    const N = s.t === 'wave' ? s.w.length : s.n || 1; return { b: q.n, t: s.x + (N > 1 ? ` (${c.v}/${N})` : ''), d };
  }
}
