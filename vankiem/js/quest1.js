// Vân Kiếm Lục — nhiệm vụ map 1: 12 việc nối tiếp ở năm nơi, bảng cáo thị vô hạn, chỉ đường và tự tìm đường.
import * as THREE from 'three';
import { MOBS, ZONES, REALMS, expNeed } from './data.js';
import { QSET } from './quest2.js';
import { FIRE_Q } from './quest3.js';
import { prop4, Forge, Lava } from './hoason.js';
import { prop5, Souls, Seal } from './minhmo.js';
import { prop6, Glide, Rods } from './thienkhong.js';
import { prop7, KIT7 } from './thuytrieu.js';
import { prop8, KIT8 } from './samac.js';
import { S, emit, on, rnd, ri, pick, gainExp, saveLocal, maxedRealm } from './state.js';
import { mergeByMat, rig, skinJoin } from './npc.js';
import { gradMap } from './models.js';

const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const BOARD = { x: -3.6, z: -14.4 }, HARBOR = [-25.5, -165]; // bảng cáo thị cạnh cổng; chỗ ngư ông dừng chân

// ---------- tìm đường trên lưới 1,5 m: né vật cản, ngại lội nước và leo dốc ----------
const G0 = 1.5; let GX = -90, GZ = -222, GW = 126, GH = 182; // khung lưới lấy theo từng map
class Nav {
  constructor(g) {
    [GX, GZ, GW, GH] = g.world.map.nav; const n = GW * GH, w = g.world; this.g = g; this.ok = new Uint8Array(n); this.h = new Float32Array(n); this.wet = new Uint8Array(n);
    for (let j = 0, i = 0; j < GH; j++) for (let k = 0; k < GW; k++, i++) { const x = GX + k * G0, z = GZ + j * G0; if (!w.map.inside(x, z, 1) || w.map.lava?.(x, z, 1.1)) continue; let f = 1; for (const c of w.near(x, z)) if (Math.hypot(c.x - x, c.z - z) < c.r + 0.5) { f = 0; break; } this.ok[i] = f; this.h[i] = g.ground(x, z); this.wet[i] = w.map.wet(x, z) ? 1 : 0; }
    // chỉ giữ vùng đi tới được từ cổng thôn: hốc kín sát tường không được nhận làm điểm xuất phát
    const seen = new Uint8Array(n), Q = [this.cell(0, -8)]; seen[Q[0]] = 1; for (let q = 0; q < Q.length; q++) for (const d of [1, -1, GW, -GW]) { const j = Q[q] + d; if (j >= 0 && j < n && this.ok[j] && !seen[j]) { seen[j] = 1; Q.push(j); } } if (Q.length > 2000) this.ok = seen;
  }
  xy(c) { return [GX + c % GW * G0, GZ + (c / GW | 0) * G0]; }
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
  if (kind === 'track' || kind === 'dau') { const m = new THREE.MeshBasicMaterial({ color: kind === 'dau' ? 0x3a5a8a : 0x2c1c10, transparent: true, opacity: 0.75, depthWrite: false }), c = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2); for (let i = 0; i < 3; i++) for (const [x, z, s] of [[0, 0, 0.19], [-0.2, -0.27, 0.085], [-0.07, -0.33, 0.09], [0.08, -0.33, 0.09], [0.21, -0.26, 0.085]]) add(c, m, x + (i % 2 ? 0.3 : -0.3), 0.07 + i * 0.002, z - i * 0.95 + 0.9, [s, 1, s * 1.15]).castShadow = false; }
  else if (kind === 'dinh') { const b = tm(0x9a7a3c), d = tm(0x5a4222); add(new THREE.CylinderGeometry(0.52, 0.36, 0.6, 12), b, 0, 0.85, 0); add(new THREE.TorusGeometry(0.52, 0.07, 6, 18).rotateX(Math.PI / 2), d, 0, 1.15, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; add(new THREE.CylinderGeometry(0.07, 0.05, 0.6, 6), d, Math.cos(a) * 0.34, 0.3, Math.sin(a) * 0.34); } for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.15, 0.04, 6, 12), d, s * 0.45, 1.32, 0); for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 4), tm(0xb23a2a), (i - 1) * 0.12, 1.4, 0); }
  else if (kind === 'ong') { const w = tm(0x6b4a34), y = tm(0xe0a83a), k = tm(0x8a5a1c); add(new THREE.CylinderGeometry(0.42, 0.52, 0.75, 9), w, 0, 0.35, 0); for (const [h, r] of [[0.85, 0.36], [1.08, 0.42], [1.31, 0.38], [1.51, 0.26]]) add(new THREE.SphereGeometry(r, 12, 8), y, 0, h, 0, [1, 0.42, 1]); add(new THREE.SphereGeometry(0.1, 8, 6), k, 0, 1.05, 0.38); }
  else if (kind === 'board') { const w = tm(0x6e4530), p = tm(0xf0e6c8), r = tm(0xa8352a); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.11, 2.5, 8), w, s * 1.05, 1.2, 0); add(new THREE.BoxGeometry(2.1, 1.25, 0.1), tm(0x8a5c3c), 0, 1.5, 0); add(new THREE.BoxGeometry(2.7, 0.14, 0.7), r, 0, 2.42, 0); for (const [x, y, a, b] of [[-0.62, 1.55, 0.55, 0.8], [0.08, 1.65, 0.6, 0.6], [0.7, 1.45, 0.45, 0.75], [0.1, 1.13, 0.5, 0.28]]) add(new THREE.BoxGeometry(a, b, 0.03), p, x, y, 0.075); }
  else if (kind === 'riu') { const w = tm(0x7d4f33), l = tm(0xe8c896), i = tm(0xb8c0c8); add(new THREE.CylinderGeometry(0.4, 0.52, 1.5, 9), w, 0, 0.7, 0); add(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 9), l, 0, 1.46, 0); for (const y of [0.75, 1.05]) add(new THREE.BoxGeometry(0.5, 0.1, 0.2), l, 0, y, 0.4).rotation.z = 0.5; add(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), w, 0.1, 1.85, 0).rotation.z = -0.6; add(new THREE.BoxGeometry(0.34, 0.2, 0.06), i, -0.12, 1.55, 0).rotation.z = -0.6; }
  else if (kind === 'la') { const s = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283, r = i % 4 === 0 ? 0.75 : i % 2 ? 0.45 : 0.3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd81f1a).multiplyScalar(1.25), side: THREE.DoubleSide }), 0, 0.06, 0); }
  else if (kind === 'ken') { const c = tm(0xf0eaf6), d = tm(0xcfc4dc); add(new THREE.SphereGeometry(1, 14, 10), c, 0, 1.1, 0, [0.55, 1.15, 0.55]); for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.5 - Math.abs(i - 2) * 0.09, 0.05, 5, 16).rotateX(Math.PI / 2 + (i % 2 ? 0.25 : -0.2)), d, 0, 0.45 + i * 0.34, 0); add(new THREE.CylinderGeometry(0.03, 0.03, 5, 4), d, 0, 4.6, 0); }
  else if (kind === 'cui') { const w = tm(0x5a3a28), e = tm(0xd8b078), l = tm(0xd2452f); for (const [x, y, z] of [[-0.5, 0.25, 0], [0, 0.25, 0.05], [0.5, 0.25, 0], [-0.25, 0.68, 0], [0.25, 0.68, 0.04], [0, 1.1, 0]]) { add(new THREE.CylinderGeometry(0.25, 0.25, 1.7, 9).rotateX(Math.PI / 2), w, x, y, z); add(new THREE.CircleGeometry(0.2, 9), e, x, y, z + 0.86); } for (const [x, z] of [[-0.4, 0.3], [0.35, -0.2]]) add(new THREE.IcosahedronGeometry(0.2, 0), l, x, 1.25, z); }
  else if (kind === 'bia') { const s = tm(0xb8b2a2), d = tm(0x8a4a3a); add(new THREE.BoxGeometry(1.5, 0.35, 0.9), s, 0, 0.15, 0); add(new THREE.BoxGeometry(1.1, 1.8, 0.32), s, 0, 1.15, 0); add(new THREE.BoxGeometry(1.35, 0.2, 0.5), d, 0, 2.12, 0); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.1, 1.1, 0.02), d, -0.28 + i * 0.28, 1.2, 0.17); }
  else if (kind === 'nhua') { const r = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4a22).multiplyScalar(1.3) }), w = tm(0x5c3a30); add(new THREE.CylinderGeometry(0.16, 0.34, 0.8, 7), w, 0, 0.35, 0); add(new THREE.SphereGeometry(0.26, 12, 9), r, 0, 0.95, 0, [1, 1.25, 1]); add(new THREE.ConeGeometry(0.16, 0.34, 9), r, 0, 1.33, 0); }
  else if (kind === 'den') { const s = tm(0xa8a294), r = tm(0xb23a2a), k = tm(0x3a2a26); add(new THREE.CylinderGeometry(0.5, 0.62, 0.35, 8), s, 0, 0.17, 0); add(new THREE.CylinderGeometry(0.17, 0.22, 1, 8), s, 0, 0.8, 0); add(new THREE.CylinderGeometry(0.5, 0.3, 0.3, 8), r, 0, 1.4, 0); add(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8), k, 0, 1.56, 0); }
  else if (kind === 'sam') { const l = tm(0x58b0a0), w = tm(0xeaf6ff), k = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8ae8ff).multiplyScalar(1.4) }); add(new THREE.ConeGeometry(0.2, 0.55, 7), w, 0, 0.2, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; const o = add(new THREE.SphereGeometry(0.3, 8, 5), l, Math.cos(a) * 0.32, 0.62, Math.sin(a) * 0.32, [1, 0.16, 0.42]); o.rotation.set(0, -a, 0.55); } add(new THREE.CylinderGeometry(0.03, 0.04, 0.6, 5), l, 0, 0.8, 0); for (const [x, y, z] of [[0, 1.2, 0], [0.12, 1.1, 0.05], [-0.1, 1.08, 0.07], [0.02, 1.08, -0.12]]) add(new THREE.SphereGeometry(0.1, 8, 6), k, x, y, z); }
  else if (kind === 'hom') { const w = tm(0x6a4a38), i = tm(0x8a98a8), c = new THREE.MeshStandardMaterial({ color: 0x9fdcff, emissive: 0x2a6aa8, emissiveIntensity: 0.4, roughness: 0.2, flatShading: true, transparent: true, opacity: 0.75 }); add(new THREE.BoxGeometry(1.4, 0.75, 0.95), w, 0, 0.42, 0).rotation.z = 0.1; add(new THREE.BoxGeometry(1.46, 0.16, 1), w, 0, 0.88, 0).rotation.z = 0.1; for (const s of [-0.45, 0.45]) add(new THREE.BoxGeometry(0.12, 0.95, 1.03), i, s, 0.46, 0).rotation.z = 0.1; for (const [x, z, k] of [[-0.7, 0.4, 0.6], [0.75, -0.3, 0.75], [0.5, 0.5, 0.45], [-0.6, -0.45, 0.5]]) add(new THREE.OctahedronGeometry(0.5, 0), c, x, 0.25, z, [k, k * 1.5, k]); }
  else if (kind === 'tru') { const s = tm(0x5a7a9c), c = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ad0ff).multiplyScalar(1.5) }); add(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 6), s, 0, 0.2, 0); add(new THREE.CylinderGeometry(0.42, 0.6, 2.4, 6), s, 0, 1.5, 0); for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(0.62 - i * 0.07, 0.05, 5, 18).rotateX(Math.PI / 2 + 0.15 * (i - 1)), c, 0, 0.9 + i * 0.65, 0); add(new THREE.OctahedronGeometry(0.5, 0), c, 0, 3.3, 0, [0.8, 1.5, 0.8]); }
  else if (kind === 'lua') { const s = tm(0x6a6a72), w = tm(0x5a3a28); for (let i = 0; i < 8; i++) add(new THREE.IcosahedronGeometry(0.22, 0), s, Math.cos(i * 0.785) * 0.7, 0.12, Math.sin(i * 0.785) * 0.7); for (let i = 0; i < 4; i++) { const o = add(new THREE.CylinderGeometry(0.08, 0.1, 1, 6), w, 0, 0.32, 0); o.rotation.set(0.9, i * 1.57, 0, 'YXZ'); } }
  else prop4(kind, add, tm) || prop5(kind, add, tm) || prop6(kind, add, tm) || prop7(kind, add, tm) || prop8(kind, add, tm);
  mergeByMat(g); return g;
}
const HIDE = ['mam', 'track', 'dau', 'sam', 'la', 'nhua', 'ken', 'cui', 'khach', 'luoi'];
const leafAt = (i, t) => { const a = i * 2.4 + t * (0.05 + (i % 3) * 0.02), r = 3 + (i % 4) * 0.7; return [55.5 + Math.cos(a) * r * 1.15, -59.5 + Math.sin(a) * r * 0.8]; };
const KH = [{ robe: 0xc8b088, robe2: 0x5a4632, hs: 3 }, { robe: 0x9ab0c8, robe2: 0x3a4a6a, sex: 1, hs: 4 }, { robe: 0xd8c0a0, robe2: 0x8a4a3a, hs: 2 }, { robe: 0xa8b890, robe2: 0x4a5a3a, hs: 1 }, { robe: 0xd8a8b0, robe2: 0x7a3a4a, sex: 1, hs: 0 }];
function khach(i) { const { h } = rig({ look: KH[i % 5], prop: ['hat', 'gourd', 'hat', '', 'gourd'][i % 5] }), g = new THREE.Group(); skinJoin(h.root); g.add(h.root); g.userData.h = h; return g; }

export class MapQuests {
  constructor(g) {
    this.g = g; this.goal = null; this.path = null; this.nav = null; this.objs = []; this.fly = []; this.T = 0; this.live = null; this.auto = false;
    const m = new THREE.MeshBasicMaterial({ color: 0xffd04a, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cy = new THREE.CylinderGeometry(0.4, 0.6, 22, 18, 6, true).translate(0, 11, 0), P = cy.attributes.position, A = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) A.set([1, 1, 1, Math.pow(1 - P.getY(i) / 22, 1.3)], i * 4); cy.setAttribute('color', new THREE.BufferAttribute(A, 4)); // đậm ở chân, tan dần lên trời
    this.beam = new THREE.Group(); this.beam.add(new THREE.Mesh(cy, m), new THREE.Mesh(new THREE.RingGeometry(0.9, 1.12, 40).rotateX(-Math.PI / 2).translate(0, 0.12, 0), new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }))); this.beam.visible = false; this.beam.renderOrder = 6; g.scene.add(this.beam);
    on('cloudLoaded', () => this.reset());
  }
  get on() { return this.g.mode === 'zone' && !!this.g.world.map?.q1; }
  get set() { return QSET[this.g.world.map?.qs || 0]; }
  get st() { return S[this.set.k]; }
  get bossOk() { return !this.on || this.step()?.t !== 'boss' && (this.set.z ? S.unlocked > this.set.z + 1 || !this.next() : S.lv >= 9); }
  get cur() { return this.st.cur; }
  regrid() { this.grid = new Nav(this.g); this.path = null; }
  def(c = this.cur) { return !c ? null : c.b || this.set.Q[c.k]; }
  step() { const c = this.cur, q = this.def(); return c && q.s[c.st] || null; }
  get done() { return !!this.cur && !this.step(); }
  npc(id) { return this.g.world.npcs.find(n => n.D.id === id); }
  // vào map: dựng bảng cáo thị, xếp ngư ông đúng chỗ, dọn trạng thái dở
  enter() {
    this.reset(); this.gn = this.g.world.map?.openN?.(); this.grid = this.g.mode === 'zone' && this.g.world.map ? new Nav(this.g) : null; if (!this.on) { this.beam.visible = false; return; }
    const b = prop('board'), y = this.g.ground(BOARD.x, BOARD.z); b.position.set(BOARD.x, y, BOARD.z); b.rotation.y = Math.PI * 0.86; this.g.world.group.add(b);
    this.board = { D: { board: 1, n: 'Bảng cáo thị', btn: 'Xem cáo thị' }, pos: b.position };
    this.place(); this.marks(); this.towers();
  }
  // người giao việc đứng đúng chỗ theo mạch truyện
  place() {
    if (!this.on) return; const i = this.st.i; if (!this.set.z) { if (i >= 10) this.moveNpc('ngu', HARBOR[0], HARBOR[1]); return; }
    for (const n of this.g.world.npcs) if (n.D.from) { n.D.hide = i < n.D.from; n.root.visible = !n.D.hide; }
    const s = this.step(); for (const H of this.set.N) if (H.x0) { const P = s?.t === 'escort' && s.who === H.id ? s.from : H.late?.(i, this.done) || [H.x0, H.z0]; this.moveNpc(H.id, P[0], P[1], P[0] === H.x0 ? (H.yaw0 ??= H.yaw) : 0.2); }
  }
  prop(k) { return prop(k); }
  // lò rèn và cuộc chạy đua với dung nham: dựng khi tới bước, dọn khi rời bước
  gear(s, dt) { const k = s?.t === 'forge' ? Forge : s?.t === 'run' ? Lava : s?.t === 'soul' ? Souls : s?.t === 'seal' ? Seal : s?.t === 'glide' ? Glide : s?.t === 'rod' ? Rods : KIT7[s?.t] || KIT8[s?.t] || null; if (this.kit && this.kitS !== s) { if (this.kit.on || !this.kit.won || !this.kit.mesh?.visible) { this.kit.end(); this.kit = null; this.objs = []; } else this.objs = []; } if (k && this.kitS !== s) { this.kit?.end(); this.kit = new k(this, s); this.kitS = s; this.objs = this.kit.os || [this.kit.o]; } this.kit?.update(dt); }
  ungear() { this.kit?.end(); this.kit = this.kitS = null; }
  reset() { this.ungear(); this.torch?.m.removeFromParent(); this.torch = null; for (const o of this.objs) o.m.removeFromParent(); for (const f of this.fly) f.m.removeFromParent(); this.objs = []; this.fly = []; this.live = null; this.goal = null; this.path = null; this.nav = null; if (this.g.world) this.g.world.night = 0; for (const u of this.g.units) if (u.q) { u.silent = true; u.dead = true; u.deadT = 1; } }
  moveNpc(id, x, z, yaw) { const n = this.npc(id); if (!n) return; n.D.x = x; n.D.z = z; if (yaw !== undefined) n.D.yaw = yaw; n.root.position.set(x, this.g.ground(x, z) + 0.03, z); }
  // ---------- nhận / trả ----------
  next() { return this.set.Q[this.st.i] || null; }
  info(D) { // tình trạng của người này với chuỗi nhiệm vụ
    const c = this.cur, q = this.def(), n = this.next();
    if (c && !c.b && this.done && q.to === D.id) return { st: 'done', q };
    if (c && !c.b && (q.by === D.id || q.to === D.id)) return { st: 'busy', q };
    if (!c && n?.by === D.id) return { st: 'offer', q: n }; if (c?.b && n?.by === D.id) return { st: 'wait', q: n };
    return { st: '' };
  }
  accept() { const n = this.next(); if (this.cur || !n) return; this.st.cur = { k: this.st.i, st: 0, v: 0 }; this.place(); this.changed(); emit('q1', { t: 'new', q: n }); }
  offerBoard() { // một tờ cáo thị ngẫu nhiên
    const X = this.set, cap = X.cap, k = pick(ZONES[X.z].mobs), M = MOBS[k].n, w = ri(0, X.soi ? 4 : 3), L = pick(Object.keys(X.at).filter(p => p !== 'thon')), P = this.g.world.map.places.find(p => p.id === L);
    const [it, ic] = X.it[k], n = w === 1 ? ri(5, 7) : w === 2 ? 0 : ri(7, 11);
    const q = w === 4 ? { n: 'Cáo trong đám đông', s: [{ t: 'use', o: 'khach', on: 'Người đi đường', act: 'Soi chân tướng', n: 2, p: X.soi, m: [['hoyeu', 'hoyeu'], ['hoyeu', 'hoyeu']], elite: 1, x: 'Tìm hai con cáo giả dạng', w: 'Cáo hiện nguyên hình!' }], d: 'Lại có cáo giả làm khách qua đường. Nhìn chân: người thật bước thì lá bay.' } : w === 0 ? { n: `Truy lùng ${M}`, s: [{ t: 'kill', k, n, x: `Hạ ${M}` }], d: `${M} quấy phá người đi đường. Ai hạ được ${n} con, thôn có thưởng.` }
      : w === 1 ? { n: `Thu mua ${it}`, s: [{ t: 'drop', k, n, it, c: ic, x: `Nhặt ${it}` }], d: `Bạch Chỉ cần ${n} ${it} để làm thuốc, giá cao.` }
      : w === 2 ? { n: `Dẹp loạn ${P.n}`, s: [{ t: 'wave', at: X.at[L], w: [3, 4], x: `Dẹp loạn ở ${P.n}` }], d: `Yêu thú kéo về ${P.n}. Hãy tới đó dẹp giúp.` }
      : { n: 'Giữ đường trong cốc', s: [{ t: 'kill', n, x: 'Hạ yêu thú bất kỳ' }], d: `Hạ ${n} yêu thú bất kỳ để đường đi được yên.` };
    return { ...q, lv: Math.min(cap, S.lv), pct: 20, r: { silver: 120 + 40 * Math.min(cap, S.lv), iron: ri(2, 5) }, seed: Math.random() };
  }
  takeBoard(q) { if (this.cur) return; this.st.cur = { b: q, st: 0, v: 0 }; this.changed(); emit('q1', { t: 'new', q }); }
  drop() { if (!this.cur) return; this.reset(); this.st.cur = null; if (!this.set.z && this.st.i === 9) this.home(); this.place(); this.changed(); }
  home() { const D = this.set.N.find(n => n.id === 'ngu'); this.moveNpc('ngu', D.x0, D.z0); }
  exp(q) { const l = Math.min(S.lv, q.lv + 3); return Math.round(expNeed(l) * q.pct / 100 / 5) * 5; }
  claim() {
    const c = this.cur, q = this.def(); if (!c || !this.done) return null; const r = q.r || {}, x = this.exp(q);
    S.silver += r.silver || 0; S.iron += r.iron || 0; S.stones += r.stones || 0; S.potions += r.potions || 0; S.tickets.beast += r.beast || 0; S.tickets.weapon += r.weapon || 0;
    if (!c.b) this.st.i++; else this.st.n = (this.st.n || 0) + 1; this.st.cur = null; this.reset(); this.place(); gainExp(x); emit('equip'); this.changed(); emit('q1', { t: 'claim', q, x }); return { q, x };
  }
  gates() { const n = this.g.world.map?.openN?.(); if (n !== undefined && this.gn !== n && this.grid) this.regrid(); this.gn = n; } // cổng mở thêm thì dò lại lối đi
  changed() { this.gates(); this.goal = null; this.path = null; this.T = 0; this.idle = 0; this.marks(); saveLocal(); }
  marks() { for (const n of this.g.world.npcs) if (n.D.q1) { const s = this.info(n.D).st; n.m1.visible = s === 'offer'; n.m2.visible = s === 'done'; } }
  advance() { const c = this.cur; c.st++; c.v = 0; this.gates(); delete c.u; this.live = null; for (const o of this.objs) o.m.removeFromParent(); this.objs = []; this.goal = null; this.path = null; this.T = 0; this.idle = 0; this.marks(); saveLocal(); if (this.done) { if (this.def().auto || this.cur.b) this.claim(); else emit('q1', { t: 'ready', q: this.def() }); } }
  add(n = 1) { const c = this.cur, s = this.step(); c.v = Math.min(s.n || 1, c.v + n); this.idle = 0; if (c.v >= (s.n || 1)) this.advance(); }
  // ---------- sự kiện ----------
  kill(u) {
    if (!this.on || !this.cur) return; const s = this.step(); if (!s) return;
    if (s.t === 'kill' && (!s.k || s.k === u.key)) this.add();
    else if (s.t === 'drop' && s.k === u.key && Math.random() < 0.8) this.item(u.pos, s);
    else if (s.t === 'boss' && u.boss) this.advance();
  }
  item(p, s) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(s.c).multiplyScalar(1.3) })); m.position.set(p.x, p.y + 0.6, p.z); this.g.scene.add(m); this.fly.push({ m, t: 0, s, c: this.cur }); }
  // gọi một toán yêu thú quanh điểm p, lao vào người chơi
  spawn(p, keys, o = {}) { const g = this.g, l = []; keys.forEach((k, i) => { let x, z, n = 0; do { const a = i / keys.length * 6.28 + rnd(-0.5, 0.5), r = rnd(6.5, 9.5) + n * 0.15; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; } while (++n < 24 && (!g.world.map.inside(x, z, 3) || g.world.map.wet(x, z) || g.world.map.lava?.(x, z, 1.4) || g.world.near(x, z).some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.7))); const M = g.world.map; if (M.walls && (!M.inside(x, z, 3) || !g.los(p, { x, z }))) { const c = this.grid.cell(p.x + rnd(-3, 3), p.z + rnd(-3, 3)); if (c >= 0) [x, z] = this.grid.xy(c); } const e = o.elite && i === 0, u = g.addMob(k, clamp(S.lv + ri(-1, 0), ...ZONES[this.set.z].lv), x, z, { elite: e }); u.q = 1; u.aggro = true; g.ring?.(u.pos, 0xff8a5a, 1.6, 0.5); l.push(u); }); return l; }
  mix(n) { return Array.from({ length: n }, () => pick(ZONES[this.set.z].mobs)); }
  alive() { return this.live.m.filter(u => !u.dead && this.g.units.includes(u)).length; }
  near() { // thứ có thể bấm trong tầm với
    if (!this.on) return null; const p = this.g.player.pos; if (this.board && hyp(this.board.pos, p) < 2.6) return this.board;
    if (!this.live) for (const o of this.objs) if (!o.used && hyp(o.pos, p) < 2.6) return o; return null;
  }
  use(o) {
    if (!o || o.used || this.live || !this.step()) return; const s = this.step(), c = this.cur; if (o.forge) return o.forge.strike(); if (o.on) return o.on(); o.used = true; if (s.t === 'run') { this.goal = null; this.path = null; this.T = 0; return this.kit.pull(); }
    if (s.t === 'fire') { const p = this.g.player; this.torch = { t: s.legs[c.v][2], hp: p.hp, m: this.blaze(0, 0, 0, 0.6) }; this.g.scene.add(this.torch.m); this.goal = null; this.path = null; this.T = 0; emit('toast', `Có lửa rồi! Chạy tới đài trong ${s.legs[c.v][2]} giây`); return; }
    (c.u ||= []).push(o.i);
    this.g.ring?.(o.pos, 0xffd76a, 2, 0.6); if (s.o === 'dinh') { const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 7).translate(0, 1.55, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9a3a).multiplyScalar(1.6) })); o.m.add(f); o.f = f; } else o.m.visible = !['track', 'la', 'nhua', 'ken', 'dau', 'sam', 'tru', 'xich', 'luoi'].includes(s.o);
    if (s.o === 'khach' && !c.f.includes(o.i)) { this.real(o); return; }
    if (s.o === 'mam') { o.m.visible = true; o.m.scale.setScalar(1.6); } if (s.o === 'bua') { const f = this.blaze(0, 2.9, 0, 0.42); o.m.add(f); } if (s.o === 'khach' || s.o === 'cui') o.m.visible = false; if (s.o === 'den') this.light(o); if (s.o === 'bia' && this.set.z === 1) { S.q2.map = 1; emit('toast', 'Bản đồ nhỏ đã hiện hết mọi lối trong khe'); }
    const k = s.m?.[c.v]; if (k) { this.live = { m: this.spawn(o.pos, Array.isArray(k) ? k : this.mix(k), { elite: s.elite }), use: 1 }; emit('toast', s.w || 'Yêu thú kéo tới!'); } else this.add();
  }
  // lối đi chỗ này chạy theo hướng nào: dò tám hướng, lấy hướng thoáng nhất
  along(x, z) { const g = this.g, free = a => { let d = 0; while (d < 9 && g.world.map.inside(x + Math.cos(a) * d, z + Math.sin(a) * d, 4)) d += 0.8; return d; }; let b = 0, bd = -1; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 8, d = Math.min(free(a), free(a + Math.PI)); if (d > bd) { bd = d; b = a; } } return b; }
  // người đi đường: người thật giẫm lá bay lên, cáo giả dạng thì lá nằm im
  stroll(o, dt) {
    const g = this.g, p = g.player.pos, far = hyp(o.pos, p); if (o.used) { o.m.visible = false; return; } o.m.visible = far < 46; if (!o.m.visible) return; o.t += dt; const T = o.t % 12, go = T < 4 || T > 6 && T < 10, dir = T < 6 ? 1 : -1, k = T < 4 ? T / 4 : T < 6 ? 1 : T < 10 ? 1 - (T - 6) / 4 : 0, s = (k - 0.5) * 5.2;
    const x = o.x + Math.cos(o.a) * s, z = o.z + Math.sin(o.a) * s; o.m.position.set(x, g.ground(x, z), z); const want = go ? Math.atan2(Math.cos(o.a) * dir, Math.sin(o.a) * dir) : far < 6 ? Math.atan2(p.x - x, p.z - z) : o.m.rotation.y; o.m.rotation.y += Math.atan2(Math.sin(want - o.m.rotation.y), Math.cos(want - o.m.rotation.y)) * Math.min(1, dt * 6);
    if (far < 26) o.m.userData.h.pose({ mode: go ? 'run' : 'idle', t: o.t, spd: go ? 1.3 : 0 }, dt);
    if (go && !o.fake && (o.lt = (o.lt || 0) - dt) <= 0) { o.lt = 0.22; g.parts.emit(x, o.m.position.y + 0.12, z, { n: 4, col: 0xd8200c, col2: 0xff6a20, spd: 1.7, up: 2.8, life: 1, size: 0.42 }); }
  }
  // soi trúng người thật: họ mách chỗ rương
  real(o) { const g = this.g, i = [0, 1, 2].find(i => !g.ruong.used(i) && !g.ruong.hint?.includes(i)); S.stones += 10; emit('equip'); this.path = null; o.m.visible = false; if (i === undefined) emit('toast', 'Người thật! Họ cảm ơn, biếu 10 Linh thạch'); else { (g.ruong.hint ||= []).push(i); emit('toast', `Người thật! Họ biếu 10 Linh thạch và mách: có rương ở ngõ cụt phía ${['tây', 'đông', 'tây bắc'][i]}`); } saveLocal(); }
  light(o) { if (o.f) return; const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 7).translate(0, 1.75, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a3a).multiplyScalar(1.8) })); o.m.add(f); o.f = f; }
  // sương trên bản đồ nhỏ: chỗ đã đi qua thì hiện, lên Vọng Phong Đài thì hiện hết
  fog() {
    const M = this.g.world.map, mm = this.g.world.mini, F = S.q2; if (!M?.walls || !mm || F.map || S.unlocked > 2 || S.q2.i > 8) return null;
    if (this.fg?.mm !== mm) { const c = document.createElement('canvas'); c.width = mm.c.width; c.height = mm.c.height; const x = c.getContext('2d'); x.fillStyle = 'rgba(46,24,20,.94)'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-out'; this.fg = { mm, c, x, n: 0 }; }
    const p = this.g.player.pos, k = Math.round((p.x + 160) / 8) + Math.round((p.z + 280) / 8) * 64; if (!F.fog.includes(k)) F.fog.push(k);
    for (const f = this.fg; f.n < F.fog.length; f.n++) { const a = F.fog[f.n], X = ((a % 64) * 8 - 160 - mm.x) / mm.s, Z = ((a / 64 | 0) * 8 - 280 - mm.z) / mm.s, r = 24 / mm.s, g = f.x.createRadialGradient(X, Z, r * 0.5, X, Z, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); f.x.fillStyle = g; f.x.fillRect(X - r, Z - r, r * 2, r * 2); }
    return this.fg.c;
  }
  // ---------- mỗi khung ----------
  update(dt) {
    const g = this.g, p = g.player; if (!this.on || !p) { this.beam.visible = false; return; } for (const [i, f] of (this.tw || []).entries()) { f.scale.set(2.6 * (1 + Math.sin(g.t * 7 + i) * 0.1), 2.6 * (1.1 + Math.sin(g.t * 5 + i * 2) * 0.18), 2.6); f.rotation.y += dt; }
    for (const f of this.fly.slice()) { f.t += dt; const m = f.m; m.rotation.y += dt * 5; if (f.t < 0.45) m.position.y += dt * 1.6; else { const k = Math.min(1, dt * (4 + f.t * 6)); m.position.x += (p.pos.x - m.position.x) * k; m.position.y += (p.pos.y + 1 - m.position.y) * k; m.position.z += (p.pos.z - m.position.z) * k; if (hyp(m.position, p.pos) < 0.7 || f.t > 3) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); this.fly.splice(this.fly.indexOf(f), 1); if (this.cur === f.c && this.step() === f.s) { g.text(p.root.position, `+1 ${f.s.it}`, 'exp', 2.3); this.add(); } } } }
    const s = this.step(), c = this.cur; this.idle = (this.idle || 0) + dt; g.world.night = 0;
    if (p.dead && this.live) { for (const u of this.live.m || []) { u.silent = true; u.dead = true; u.deadT = 1; } if (this.live.use) { const i = c.u?.pop(), o = this.objs.find(o => o.i === i); if (o) { o.used = false; o.m.visible = true; o.f?.removeFromParent(); } } if (this.live.w !== undefined) c.v = 0; this.live = null; emit('toast', 'Hồi phục rồi quay lại làm tiếp nhé'); }
    if (g.gorge.site?.k === s?.k && s && g.gorge.alive() < s.n - c.v) g.gorge.respawn();
    if (s?.night) g.world.night = 1; this.gear(s, dt);
    if (s?.t === 'use') {
      if (s.o === 'khach' && !c.f) { const a = ri(0, 4); c.f = [a, (a + ri(1, 4)) % 5]; }
      if (!this.objs.length) (s.p || Array.from({ length: s.n }, (_, i) => leafAt(i, 0))).forEach(([x, z], i) => { if (g.world.map.walls && s.p) { const q = this.grid.cell(x, z); if (q >= 0) [x, z] = this.grid.xy(q); } const m = s.o === 'khach' ? khach(i) : prop(s.o), y = g.ground(x, z); m.position.set(x, y, z); m.rotation.y = i * 1.3; g.world.group.add(m); const used = !!c.u?.includes(i); if (used && HIDE.includes(s.o)) m.visible = false; const o = { i, m, used, pos: m.position, D: { use: 1, n: s.on, btn: s.act } }; if (s.o === 'khach') Object.assign(o, { x, z, t: i * 2, a: this.along(x, z), fake: c.f.includes(i) }); if (used && s.o === 'den') this.light(o); this.objs.push(o); });
      if (s.o === 'la') for (const o of this.objs) { const [x, z] = leafAt(o.i, g.t); o.m.position.set(x, 0.02 + Math.sin(g.t * 2 + o.i) * 0.03, z); o.m.rotation.y += dt * 0.3; }
      if (s.o === 'ken') for (const o of this.objs) o.m.rotation.z = Math.sin(g.t * 3 + o.i * 2) * 0.09 * Math.max(0, Math.sin(g.t * 0.8 + o.i));
      if (s.o === 'khach') for (const o of this.objs) this.stroll(o, dt);
      for (const o of this.objs) o.f?.scale.set(1 + Math.sin(g.t * 11 + o.i) * 0.15, 1 + Math.sin(g.t * 8) * 0.2, 1);
      if (this.live && !this.alive()) { this.live = null; this.add(); }
    } else if (s?.t === 'wave') {
      const at = { x: s.at[0], z: s.at[1] }; 
      if (!this.live) { if ((this.rest = (this.rest || 0) - dt) <= 0 && !p.dead && hyp(p.pos, at) < 9) { this.live = { m: this.spawn(at, s.k ? Array(s.w[c.v]).fill(s.k) : this.mix(s.w[c.v]), { elite: s.elite && c.v === s.w.length - 1 }), w: 1 }; emit('banner', { t: `Đợt ${c.v + 1}/${s.w.length}`, s: s.x }); } }
      else if (!this.alive()) { this.live = null; s.n = s.w.length; this.rest = 3; this.add(); }
    } else if (s?.t === 'fire') this.carry(s, dt);
    else if (s?.t === 'escort') this.escort(s, dt);
    else if (s?.t === 'boss' && !g.boss && !p.dead) { const [x, z] = g.world.map.boss; if (hyp(p.pos, { x, z }) < 20) { g.zoneKills = 99; g.summonBoss(); } }
    if ((this.T -= dt) <= 0) { this.T = 0.3; this.goal = this.find(); }
    const G = this.goal, far = G && !G.mob && hyp(G, p.pos) > 5; this.beam.visible = !!far && g.mode === 'zone' && !g.med; if (far) { this.beam.position.set(G.x, g.ground(G.x, G.z), G.z); this.beam.children[0].material.opacity = 0.62 + Math.sin(g.t * 2.4) * 0.12; this.beam.children[1].scale.setScalar(1 + (g.t * 0.7 % 1) * 0.6); }
  }
  // hộ tống: ngư ông đi theo đường, dừng khi khách ở xa hoặc có phục kích
  escort(s, dt) {
    const g = this.g, p = g.player, w = s.who || 'ngu', n = this.npc(w); if (!n) return; let L = this.live;
    if (!L) { if (p.dead || hyp(p.pos, n.D) > 7) return; const P = this.grid.path(n.D, { x: s.to[0], z: s.to[1] }); if (!P) return; let len = 0; for (let i = 1; i < P.length; i++) len += hyp(P[i], P[i - 1]); L = this.live = { m: [], P, i: 1, len, w: 0, hit: 0 }; emit('toast', `${n.D.n}: Đi thôi, ngươi nhớ theo sát ta!`); }
    if (this.alive()) { L.go = 0; if ((L.cry = (L.cry || 0) - dt) <= 0) { L.cry = 5; g.text(n.root.position, 'Cứu ta với!', 'exp', 2.6); } return; }
    if (hyp(p.pos, n.D) > 11) { if ((L.cry = (L.cry || 0) - dt) <= 0) { L.cry = 6; g.text(n.root.position, 'Đợi ta với!', 'exp', 2.6); } return; }
    const q = L.P[L.i]; if (!q) { n.D.yaw = 0.4; this.add(1); return; }
    const d = hyp(q, n.D), v = Math.min(d, 3.7 * dt); if (d < 0.3) { L.i++; } else { this.moveNpc(w, n.D.x + (q.x - n.D.x) / d * v, n.D.z + (q.z - n.D.z) / d * v); n.D.yaw = Math.atan2(q.x - n.D.x, q.z - n.D.z); n.root.rotation.y = n.D.yaw; n.root.position.y += Math.abs(Math.sin(g.t * 8)) * 0.07; L.w += v; }
    if (L.hit < s.m.length && L.w > L.len * (L.hit + 1) / (s.m.length + 1.2)) { L.m = this.spawn(n.D, this.mix(s.m[L.hit]), { elite: s.elite && L.hit > 1 }); L.hit++; emit('toast', `Phục kích! Che chở cho ${n.D.n}!`); }
  }
  // ---------- mang lửa thắp Phong Hỏa Đài ----------
  blaze(x, y, z, k, col = 0xff8a2a) { const G = new THREE.Group(), geo = this.fgeo ||= new THREE.ConeGeometry(0.5, 1.7, 9, 3).translate(0, 0.72, 0); for (const [c, s] of [[col, 1], [0xffe08a, 0.6]]) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.7), transparent: true, opacity: 0.85, depthWrite: false })); m.scale.setScalar(s); G.add(m); } G.position.set(x, y, z); G.scale.setScalar(k); G.userData.k = k; return G; }
  towers() { // đài nào đã thắp thì cháy mãi
    for (const o of this.tw || []) o.removeFromParent(); this.tw = []; const g = this.g; if (this.set.k !== 'q3') return; const n = S.q3.i > FIRE_Q || S.unlocked > 3 ? 3 : this.step()?.t === 'fire' ? this.cur.v : this.done && this.cur.k === FIRE_Q ? 3 : 0;
    this.set.Q[FIRE_Q].s[0].legs.slice(0, n).forEach(([, [x, z]]) => { const f = this.blaze(x, g.ground(x, z) + 5.2, z, 2.6); g.world.group.add(f); this.tw.push(f); });
  }
  douse(why) { this.torch?.m.removeFromParent(); this.torch = null; this.goal = null; this.path = null; this.T = 0; if (this.objs[0]) this.objs[0].used = false; if (why) { emit('toast', why); this.g.parts.emit(this.g.player.pos.x, this.g.player.pos.y + 2, this.g.player.pos.z, { n: 20, col: 0xb8c0c8, col2: 0xffffff, spd: 2, up: 2, life: 1, size: 0.5 }); } }
  carry(s, dt) {
    const g = this.g, p = g.player, c = this.cur, [a, b, sec] = s.legs[c.v];
    if (!this.objs.length) { const [x, z] = a, m = prop('lua'), y = g.ground(x, z); m.position.set(x, y, z); const f = this.blaze(0, 0.35, 0, 0.8); m.add(f); g.world.group.add(m); this.objs.push({ i: c.v, m, f, used: false, pos: m.position, D: { use: 1, n: 'Ngọn lửa mồi', btn: 'Lấy lửa' } }); }
    const F = this.objs[0].f; F.scale.set(0.8 + Math.sin(g.t * 11) * 0.1, 0.8 + Math.sin(g.t * 8) * 0.16, 0.8); const T = this.torch; if (!T) return; T.t -= dt; this.idle = 0;
    if (p.dead) return this.douse('Lửa tắt rồi. Quay lại lấy lửa mới nhé'); if (p.hp < T.hp - 1) { T.t -= 2; g.text(p.root.position, 'Lửa −2 giây', 'miss', p.h + 0.5, '#ffb36a'); } T.hp = p.hp;
    if (g.world.map.wet(p.pos.x, p.pos.z)) return this.douse('Rơi xuống nước, lửa tắt mất rồi'); if (T.t <= 0) return this.douse('Lửa cháy hết. Quay lại lấy lửa mới nhé');
    const k = 0.35 + 0.35 * Math.min(1, T.t / sec * 1.4), w = p.yaw + 1.2; T.m.position.set(p.pos.x + Math.sin(w) * 0.9, p.root.position.y + p.h * 0.72 + Math.sin(g.t * 4) * 0.08, p.pos.z + Math.cos(w) * 0.9); T.m.scale.set(k * (1 + Math.sin(g.t * 13) * 0.12), k * (1 + Math.sin(g.t * 9) * 0.2), k);
    if ((T.e = (T.e || 0) - dt) <= 0) { T.e = 0.07; g.parts.emit(T.m.position.x, T.m.position.y + 0.3, T.m.position.z, { n: 1, col: 0xffa040, col2: 0xffe08a, spd: 0.8, up: 1.6, life: 0.6, size: 0.2 }); }
    if (Math.hypot(p.pos.x - b[0], p.pos.z - b[1]) < 5.2) { this.douse(); g.shake = Math.max(g.shake, 0.3); g.ring?.({ x: b[0], y: g.ground(...b), z: b[1] }, 0xffa040, 8, 0.9); g.parts.emit(b[0], g.ground(...b) + 6, b[1], { n: 70, col: 0xff8a2a, col2: 0xffe08a, spd: 6, up: 6, life: 1.4, size: 0.5 }); emit('banner', { t: `Đài thứ ${['nhất', 'hai', 'ba'][c.v]} rực cháy`, s: c.v < 2 ? 'Lấy lửa dưới chân đài, mang sang đài kế tiếp' : 'Dưới băng có tiếng gầm' }); for (const o of this.objs) o.m.removeFromParent(); this.objs = []; this.add(); this.towers(); }
  }
  // ---------- mục tiêu hiện tại ----------
  find() {
    const g = this.g, p = g.player.pos, c = this.cur, q = this.def(), s = this.step(), at = (x, z, l, o) => ({ x, z, l, ...o }), who = id => { const n = this.npc(id); return n && at(n.D.x, n.D.z, n.D.n, { npc: id }); };
    if (!c) { const n = this.next(); return n ? { ...who(n.by), offer: 1 } : at(BOARD.x, BOARD.z, 'Bảng cáo thị', { board: 1, offer: 1 }); }
    if (!s) return who(q.to);
    const mob = k => { let b = null, bd = 1e9; for (const u of g.units) if (u.kind === 'mob' && !u.dead && (!u.web || k === u.key) && (!k || (k === 'q' ? u.q : u.key === k))) { let d = hyp(u.pos, p); if (g.world.map.walls && !g.los(p, u.pos)) d = d * 2 + 12; if (u === this.mk) d = Math.min(d * 0.5, d - 14); if (d < bd) { bd = d; b = u; } } this.mk = b; return b; }; // giữ con đã chọn, khỏi lưỡng lự giữa hai con cách nhau một bức vách. atS: đã tới bãi săn rồi thì đuổi được tới 85 trượng, khỏi quay đi quay lại ở mép 45
    if (s.t === 'kill' || s.t === 'drop') { if (s.at) { const [x, z] = s.at, d = Math.hypot(p.x - x, p.z - z); if (d < 44) this.atS = s; if (d > (this.atS === s ? 85 : 45)) { this.atS = null; return at(x, z, s.x); } } const u = mob(s.k); return u ? at(u.pos.x, u.pos.z, MOBS[u.key].n, { mob: 1, k: s.k || '*', late: this.idle > 20 }) : at(p.x, p.z, '', { mob: 1, k: s.k || '*', none: 1 }); }
    if (this.live && this.alive()) { const u = mob('q'); if (u) return at(u.pos.x, u.pos.z, 'Yêu thú', { mob: 1, k: 'q', late: 1 }); }
    if (s.t === 'use') { let b = null, bd = 1e9; for (const o of this.objs) if (!o.used) { const d = hyp(o.pos, p); if (d < bd) { bd = d; b = o; } } return b && at(b.pos.x, b.pos.z, s.on, { use: b }); }
    if (s.t === 'fire') { const o = this.objs[0], b = s.legs[c.v]?.[1]; return this.torch ? at(b[0], b[1], 'Phong Hỏa Đài', { hold: 4.6 }) : o && at(o.pos.x, o.pos.z, 'Ngọn lửa mồi', { use: o }); }
    if (s.t === 'forge') return at(s.at[0], s.at[1], s.on, { use: this.kit?.o });
    if (s.t === 'run') { const K = this.kit; return !K ? null : K.on ? at(...K.at(K.L + 4), 'Hỏa Thần Miếu', { hold: 1.5 }) : at(K.o.pos.x, K.o.pos.z, 'Đá trấn', { use: K.o }); }
    if (['soul', 'seal', 'glide', 'rod', 'ebb', 'kenh', 'bao', 'guong'].includes(s.t)) return this.kit ? this.kit.goalOf(at, p) : null;
    if (s.t === 'wave') return at(s.at[0], s.at[1], s.x);
    if (s.t === 'escort') { const n = this.npc(s.who || 'ngu'); return at(n.D.x, n.D.z, n.D.n, { hold: 4 }); }
    if (s.t === 'boss') return g.boss ? at(g.boss.pos.x, g.boss.pos.z, MOBS[ZONES[this.set.z].boss].n, { mob: 1, k: 'boss', late: 1 }) : at(...g.world.map.boss, g.world.map.places[g.world.map.places.length - 1].n);
    return null;
  }
  // tới nơi thì tự làm việc cần làm (dùng cho Auto và tự tìm đường)
  touch(auto) {
    const G = this.goal; if (!G) return; const D = G.npc && this.npc(G.npc)?.D;
    if (D) { if (!auto) return emit('talk', D); if (this.info(D).st === 'done') this.claim(); else if (this.info(D).st === 'offer') this.accept(); }
    else if (G.board) { if (auto) this.takeBoard(this.offerBoard()); else emit('talk', this.board.D); }
    else if (G.use?.forge) { if (auto && G.use.forge.err < 0.2) this.use(G.use); } else if (G.use) this.use(G.use);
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
    if (this.set.z && S.lv === this.set.z * 10 && maxedRealm()) return { b: `Đột phá ${REALMS[this.set.z].n}`, t: `Tu vi đã đầy ở cấp ${S.lv}. Bấm để chuẩn bị độ kiếp`, d: '', brk: 1 };
    const c = this.cur, q = this.def(), s = this.step(), G = this.goal, n = this.next(), d = G && !G.none ? Math.round(hyp(G, this.g.player.pos)) + ' m' : '';
    if (!c) return n ? { b: n.n, t: S.lv < n.lv ? `Nên đạt cấp ${n.lv} rồi gặp ${this.set.N.find(x => x.id === n.by).n}` : `Gặp ${this.set.N.find(x => x.id === n.by).n} để nhận việc`, d, i: this.st.i } : { b: 'Cáo thị mới', t: `Xem bảng cáo thị ở ${this.set.brd}`, d };
    if (!s) return { b: q.n, t: `Về gặp ${this.set.N.find(x => x.id === q.to).n}`, d, ok: 1 };
    if (this.torch) return { b: 'Lửa còn ' + Math.ceil(this.torch.t) + ' giây', t: `Chạy tới Phong Hỏa Đài (${c.v}/3)`, d };
    if (this.kit?.on) return { b: `Dung nham cách ${this.kit.left} m`, t: 'Chạy xuống Hỏa Thần Miếu', d };
    if (this.kit?.tail?.length) return { b: `${this.kit.tail.length} hồn đang theo`, t: `Dẫn về ${s.tn} (${c.v}/${s.n})`, d }; if (this.kit?.text?.()) return { b: this.kit.text(), t: this.kit.sub?.() || `Lượt ${this.kit.r + 1}/${s.len.length}`, d: '' };
    const N = s.t === 'wave' ? s.w.length : s.n || 1; return { b: q.n, t: s.x + (N > 1 ? ` (${c.v}/${N})` : ''), d };
  }
}
