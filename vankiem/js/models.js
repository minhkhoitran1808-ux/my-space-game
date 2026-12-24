// Vân Kiếm Lục — mô hình 3D dựng bằng code (phong cách hoạt hình cel-shading)
import { THE } from './thechieu.js';
import { buildYeu } from './yeuthu.js';
import * as THREE from 'three';
import { patch } from './look.js';
import { dressHero, lop } from './hero.js';
import { buildLinh } from './linhthu.js';
import { buildItem, isSword } from './weapon.js';

// ---------- vật liệu & hình khối dùng chung ----------
let gradTex;
export function gradMap() {
  if (gradTex) return gradTex;
  const d = new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradTex = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter;
  gradTex.needsUpdate = true;
  return gradTex;
}
const WHITE = new THREE.Color(1, 1, 1);
export class Mats {
  constructor() { this.list = []; }
  get(c, o = {}) {
    const m = patch(new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o }), { rim: true });
    m.userData.em = m.emissive.clone();
    this.list.push(m);
    return m;
  }
  // vật liệu theo màu đỉnh và loại chất liệu của người, linh thú (xem lop trong hero.js)
  da(o = {}) { const m = lop(new THREE.MeshToonMaterial({ vertexColors: true, ...o })); m.userData.em = m.emissive.clone(); this.list.push(m); return m; }
  flash(v) { for (const m of this.list) m.emissive.copy(m.userData.em).lerp(WHITE, v); }
  fade(a) {
    for (const m of this.list) { const f = m.userData.plate; m.transparent = f || a < 1; m.opacity = a; m.depthWrite = !f && a >= 1; }
  }
  dispose() { for (const m of this.list) m.dispose(); }
}
const G = {};
const geo = (k, f) => G[k] || (G[k] = f());
export const SPH = () => geo('sph', () => new THREE.SphereGeometry(1, 16, 12));
const SPH_TOP = () => geo('spht', () => new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
const CYL = () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12));
const CONE = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 12));
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const CAP = () => geo('cap', () => new THREE.CapsuleGeometry(0.5, 1, 4, 10)); // cao 2 đơn vị
const TOR = () => geo('tor', () => new THREE.TorusGeometry(1, 0.25, 8, 20));

export function part(parent, g, mat, p = [0, 0, 0], s = [1, 1, 1], r) {
  const m = new THREE.Mesh(g, mat);
  m.position.set(p[0], p[1], p[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  if (r) m.rotation.set(r[0], r[1], r[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const grp = (parent, p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); parent.add(g); return g; };
const lerp = (a, b, k) => a + (b - a) * k;
const ease = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

// ======================================================================
// NHÂN VẬT KIẾM TU
// ======================================================================
// bộ "Học Sinh": thay phần thân bằng đồng phục & tóc ngắn, giữ nguyên khung xương
const SHIRT = () => geo('shirt', () => new THREE.LatheGeometry([[0.2, -0.1], [0.212, -0.09], [0.205, 0.08], [0.208, 0.25], [0.222, 0.4], [0.215, 0.49], [0.17, 0.56], [0.1, 0.6], [0.06, 0.615]].map(p => new THREE.Vector2(...p)), 24));
const SLV = () => geo('slv', () => new THREE.LatheGeometry([[0.012, 0.085], [0.05, 0.075], [0.082, 0.035], [0.09, -0.04], [0.1, -0.21], [0.092, -0.215]].map(p => new THREE.Vector2(...p)), 16));
const TROU = () => geo('trou', () => new THREE.LatheGeometry([[0.02, 0.06], [0.1, 0.04], [0.108, -0.1], [0.09, -0.42], [0.082, -0.8], [0.07, -0.805]].map(p => new THREE.Vector2(...p)), 16));
const GRIN = () => geo('grin', () => { const s = new THREE.Shape(); s.moveTo(-1, 0.25); s.quadraticCurveTo(0, -0.12, 1, 0.25); s.quadraticCurveTo(0.62, -0.85, 0, -0.85); s.quadraticCurveTo(-0.62, -0.85, -1, 0.25); return new THREE.ShapeGeometry(s, 12); });
const GRIN2 = () => geo('grin2', () => { const s = new THREE.Shape(); s.moveTo(-0.86, 0.13); s.quadraticCurveTo(0, -0.18, 0.86, 0.13); s.quadraticCurveTo(0.55, -0.42, 0, -0.42); s.quadraticCurveTo(-0.55, -0.42, -0.86, 0.13); return new THREE.ShapeGeometry(s, 12); });
function dressStudent(h) {
  const M = h.M, DS = { side: THREE.DoubleSide }, strip = g => { for (const c of g.children.slice()) if (c.isMesh) g.remove(c); };
  h.tail[0].removeFromParent(); h.rigid = true; // chân liền khối, không gập gối
  for (const g of h.legs) g.kn.removeFromParent();
  for (const g of [h.skirt, h.chest, h.head, ...h.legs, ...h.arms.flatMap(a => [a.sh, a.el, a.hand])]) strip(g);
  const skin = M.get(0xf0c49e), hair = M.get(0x211d20), white = M.get(0xf7f6fb, DS), blue = M.get(0x3344cc, DS), pants = M.get(0x20222e, DS),
    shoe = M.get(0xeceef2), dark = M.get(0x1a161c), teeth = M.get(0xffffff, DS), mouth = M.get(0x8a3a3a, DS);
  // quần đen sọc trắng & giày thể thao
  h.legs.forEach((g, i) => {
    const s = i ? 1 : -1;
    part(g, TROU(), pants, [0, 0, 0]);
    part(g, BOX(), white, [0.092 * s, -0.42, 0], [0.012, 0.7, 0.03], [0, 0, -0.03 * s]);
    part(g, SPH(), shoe, [0, -0.85, 0.045], [0.07, 0.06, 0.14]); part(g, SPH(), M.get(0xc8a070), [0, -0.888, 0.045], [0.074, 0.026, 0.146]);
    for (let k = 0; k < 3; k++) part(g, BOX(), dark, [0.064 * s, -0.85, 0.0 + k * 0.035], [0.012, 0.055, 0.012], [0.4, 0, 0]);
  });
  // áo polo: thân thuôn, vai xuôi, tay ngắn xanh
  const c = h.chest;
  part(c, SHIRT(), white, [0, 0, 0], [1, 1, 0.74]);
  part(c, CYL(), skin, [0, 0.63, 0.005], [0.06, 0.16, 0.06]);
  part(c, CONE(), skin, [0, 0.555, 0.098], [0.045, 0.12, 0.02], [Math.PI - 0.75, 0, 0]);
  part(c, TOR(), blue, [0, 0.622, -0.008], [0.076, 0.07, 0.12], [Math.PI / 2 - 0.2, 0, 0]);
  for (const s of [-1, 1]) part(c, BOX(), blue, [0.068 * s, 0.583, 0.1], [0.095, 0.075, 0.02], [-0.85, 0.35 * s, -0.5 * s]);
  part(c, BOX(), M.get(0xdcdcea), [0, 0.43, 0.163], [0.032, 0.16, 0.012], [-0.03, 0, 0]);
  for (const y of [0.46, 0.4]) part(c, SPH(), M.get(0x9a9cb0), [0, y, 0.172], 0.008);
  const bd = grp(c, [0.105, 0.42, 0.143]); bd.rotation.y = 0.42; // phù hiệu hình thoi, không ghi tên trường
  part(bd, BOX(), M.get(0x24407a), [0, 0, 0], [0.066, 0.066, 0.01], [0, 0, Math.PI / 4]); part(bd, BOX(), M.get(0x46a8e0), [0, 0, 0.004], [0.052, 0.052, 0.01], [0, 0, Math.PI / 4]); part(bd, BOX(), white, [0, -0.006, 0.009], [0.034, 0.018, 0.01]);
  h.arms.forEach((a, i) => {
    const s = i ? 1 : -1; a.sh.position.x = 0.215 * s; a.sh.position.y = 0.49;
    part(a.sh, SLV(), blue, [0, 0, 0]);
    part(a.sh, CAP(), skin, [0, -0.21, 0], [0.09, 0.12, 0.09]);
    part(a.el, CAP(), skin, [0, -0.13, 0], [0.08, 0.17, 0.08]);
    part(a.hand, SPH(), skin, [0, -0.02, 0.005], [0.036, 0.058, 0.046]); part(a.hand, CAP(), skin, [-0.02 * s, -0.01, 0.04], [0.022, 0.035, 0.022], [0.4, 0, 0]);
  });
  // đầu to hơn chút cho dáng hoạt hình; mắt cười, mày đậm, cười tươi
  const e = h.head; e.position.y = 0.79; e.scale.setScalar(1.14);
  part(e, SPH(), skin, [0, 0.03, 0], [0.15, 0.165, 0.158]); part(e, SPH(), skin, [0, -0.055, 0.03], [0.112, 0.1, 0.122]);
  for (const s of [-1, 1]) {
    part(e, SPH(), skin, [0.152 * s, 0.005, -0.005], [0.022, 0.042, 0.032]);
    part(e, SPH(), dark, [0.057 * s, 0.022, 0.143], [0.02, 0.024, 0.012], [0, 0.35 * s, 0]); part(e, SPH(), teeth, [0.053 * s, 0.031, 0.155], 0.006);
    part(e, CAP(), hair, [0.058 * s, 0.068, 0.146], [0.013, 0.031, 0.014], [0, 0.3 * s, Math.PI / 2 - 0.16 * s]);
    part(e, SPH(), M.get(0xe8a088), [0.085 * s, -0.03, 0.122], [0.024, 0.013, 0.008], [0, 0.6 * s, 0]);
  }
  part(e, SPH(), skin, [0, -0.012, 0.157], [0.018, 0.017, 0.017]);
  part(e, GRIN(), mouth, [0, -0.062, 0.153], [0.05, 0.036, 1], [0.12, 0, 0]); part(e, GRIN2(), teeth, [0, -0.0615, 0.156], [0.05, 0.036, 1], [0.12, 0, 0]);
  // tóc ngắn dày: mũ tóc ôm đầu, mái rẽ lệch hất hai bên, chỏm tơ dựng trên đỉnh
  part(e, SPH_TOP(), hair, [0, 0.055, -0.02], [0.163, 0.172, 0.17], [-0.42, 0, 0]);
  part(e, SPH(), hair, [0, 0.03, -0.06], [0.15, 0.14, 0.12]);
  for (const [x, y, z, l, w, r] of [[-0.128, 0.125, 0.07, 0.075, 0.042, -0.35], [-0.1, 0.14, 0.105, 0.085, 0.045, -0.6], [-0.058, 0.158, 0.125, 0.085, 0.045, -0.85], [-0.01, 0.175, 0.122, 0.075, 0.045, -1.1],
    [0.055, 0.172, 0.115, 0.075, 0.045, 1.0], [0.1, 0.15, 0.09, 0.075, 0.042, 0.65], [0.13, 0.125, 0.05, 0.065, 0.038, 0.35]]) part(e, SPH(), hair, [x * 0.95, y - 0.004, z - 0.012], [w * 0.8, l * 0.95, 0.03], [-0.35, x * 3, r]);
  for (const [r, l, z] of [[-0.05, 0.16, 0], [-0.45, 0.14, 0.01], [0.25, 0.1, -0.02], [-0.8, 0.1, -0.01]]) { const g = grp(e, [0.045, 0.2, -0.05 + z]); g.rotation.set(-0.25, 0, r); part(g, CONE(), hair, [0, l / 2, 0], [0.016, l, 0.01]); }
}
export function buildHero(o = {}) {
  const M = new Mats(), root = new THREE.Group(), body = grp(root);
  const hips = grp(body, [0, 0.92, 0]), legs = [-1, 1].map(s => { const g = grp(hips, [0.1 * s, 0, 0]); g.kn = grp(g, [0, -0.44, 0]); g.ft = grp(g.kn, [0, -0.42, 0]); return g; }), skirt = grp(hips, [0, 0.02, 0]);
  const chest = grp(hips, [0, 0.02, 0]), head = grp(chest, [0, 0.72, 0]);
  const tail = [grp(head, [0, 0.16, -0.14])]; // tóc dài sau lưng
  const arms = [-1, 1].map(s => { const sh = grp(chest, [0.27 * s, 0.53, 0]), el = grp(sh, [0, -0.3, 0]); return { sh, el, hand: grp(el, [0, -0.3, 0]) }; });
  const sword = grp(arms[1].hand, [0, -0.01, 0.02]); sword.rotation.x = Math.PI / 2;
  const bladeM = M.get(0xf4fbff, { emissive: o.glow ?? 0x9fdcff, emissiveIntensity: 0.55 });
  const tip = grp(sword, [0, 1.05, 0]), base = grp(sword, [0, 0.15, 0]);

  const J = {
    hipsY: 0.92, bodyX: 0, chestY: 0, chestX: 0, chestZ: 0, headX: 0,
    lsx: 0, lsz: 0.12, lsy: 0, lex: 0, rsx: 0, rsz: -0.12, rsy: 0, rex: 0, swx: Math.PI / 2, swz: 0,
    llx: 0, rlx: 0, lk: 0.06, rk: 0.06, lf: 0, rf: 0, lly: 0, rly: 0, hipX: 0, hipZ: 0, hipYaw: 0, headY: 0, lift: 0, foot: 1, skirtX: 0, sit: 0, turn: 0, tiltX: 0, tiltZ: 0, rise: 0,
  };
  let xoay = 0; const cur = { ...J }, sd = Math.random() * 50; let blink = 1 + Math.random() * 3, lid = false; let sitOn = 0, lap = null, shut = false;
  const h = {
    root, M, bladeM, tip, base, sword, arms, legs, chest, head, hips, skirt, tail, body,
    height: 1.9, radius: 0.45,
    setGlow(c) { bladeM.emissive.set(c); bladeM.userData.em.set(c); },
    // s = { mode, p (0..1), combo, t, spd }
    pose(s, dt) {
      const T = { ...J };
      const t = s.t, sp = s.spd || 0;
      T.hipsY = 0.92 + Math.sin(t * 2.2) * 0.012;
      T.chestX = 0.04 + Math.sin(t * 2.2) * 0.015;
      T.rsx = -0.35; T.rex = -0.55; T.lsx = 0.1; T.lex = -0.2; T.swx = Math.PI / 2 - 0.25;
      if (s.mode === 'idle' && sp <= 0.5) { // đứng nghỉ: dồn trọng tâm qua lại, một gối chùng, đầu ngó nghiêng chậm rãi
        const w = Math.sin((t + sd) * 0.42), k = Math.max(-1, Math.min(1, w * 2.4)), b = Math.sin(t * 2.2);
        T.hipX = k * 0.028; T.hipZ = k * 0.045; T.chestZ = -k * 0.055; T.hipYaw = -k * 0.07; T.chestY = k * 0.09;
        T.llx = -0.03 - 0.12 * Math.max(0, k); T.lk = 0.06 + 0.3 * Math.max(0, k); T.rlx = -0.03 - 0.12 * Math.max(0, -k); T.rk = 0.06 + 0.3 * Math.max(0, -k); T.lly = -0.16 - 0.1 * Math.max(0, k); T.rly = 0.16 + 0.1 * Math.max(0, -k);
        T.headY = Math.sin((t + sd) * 0.31) * 0.3 * Math.max(0, Math.sin((t + sd) * 0.13)) - k * 0.05; T.headX = -0.02 + Math.sin((t + sd) * 0.23) * 0.05;
        T.lsz = 0.13 + b * 0.012; T.lsx = 0.08 + k * 0.03; T.lex = -0.24 - b * 0.02; T.rsz = -0.2 - b * 0.012; T.rsx = -0.02 - k * 0.03; T.rex = -0.28 - b * 0.02; T.swx = Math.PI / 2 + 0.72; T.swz = -0.12; // kiếm hạ thấp, mũi chếch ra trước
      }
      if (s.mode === 'run' || (s.mode === 'idle' && sp > 0.5)) {
        const c = t * (6 + sp * 0.9), a = Math.min(1, sp / 5);
        // một chu kỳ chạy: đùi đưa trước, gối gập khi chân bay qua, duỗi khi chạm đất, mũi chân đẩy đi
        const leg = f => { const S = Math.sin(f), C = Math.cos(f), th = -(0.22 + S * 0.78) * a, kn = 0.12 + a * (0.2 + 1.35 * Math.pow(Math.max(0, Math.cos(f + 0.35)), 1.3) + 0.12 * Math.max(0, -C)); return [th, kn, Math.max(-0.35, Math.min(0.75, -(th + kn) * 0.55 + (S < -0.4 ? 0.5 * a * (-S - 0.4) : 0)))]; };
        [T.llx, T.lk, T.lf] = leg(c); [T.rlx, T.rk, T.rf] = leg(c + Math.PI);
        T.lift = 0.05 * a * Math.pow(Math.abs(Math.sin(c + 0.5)), 2); T.hipYaw = -Math.sin(c) * 0.16 * a; T.hipZ = Math.cos(c) * 0.05 * a;
        T.chestX = 0.27 * a; T.chestY = Math.sin(c) * 0.3 * a; T.chestZ = -Math.cos(c) * 0.035 * a; T.headY = -Math.sin(c) * 0.12 * a;
        T.lsx = (Math.sin(c) * 0.85 + 0.1) * a; T.lex = -0.45 - 0.85 * a - Math.sin(c) * 0.2 * a; T.lsz = 0.16; T.lsy = 0.2 * a;
        T.rsx = (0.62 - Math.sin(c) * 0.22) * a; T.rsz = -0.35; T.rex = -0.35 - Math.max(0, Math.sin(c)) * 0.15; T.swx = Math.PI / 2 + 2.1 * a; T.skirtX = 0.2 * a;
      }
      if (s.mode === 'atk') {
        const p = s.p, w = 0.28; // chuẩn bị -> chém -> thu
        const k = p < w ? ease(p / w) : 1, kk = p < w ? 0 : ease(Math.min(1, (p - w) / 0.42));
        if (s.combo === 1 || s.combo === 2) {
          const d = s.combo === 1 ? 1 : -1;
          T.chestY = lerp(lerp(0, 0.95 * d, k), -0.95 * d, kk);
          T.rsx = -1.45; T.rsz = lerp(-0.2, d > 0 ? -1.1 : 0.4, k); T.rsz = lerp(T.rsz, d > 0 ? 0.3 : -1.0, kk);
          T.rsy = lerp(0, 0.6 * d, k); T.rsy = lerp(T.rsy, -0.7 * d, kk);
          T.rex = -0.1; T.swx = 0.3; T.swz = 0;
          T.lsx = -0.6; T.lsz = 0.5; T.lex = -1.2;
          T.llx = d > 0 ? -0.62 : 0.3; T.rlx = d > 0 ? 0.3 : -0.62; T.lk = d > 0 ? 0.62 : 0.28; T.rk = d > 0 ? 0.28 : 0.62; T.hipYaw = lerp(0.2 * d * k, -0.24 * d, kk); T.chestX = 0.2; T.headY = -T.chestY * 0.55;
        } else {
          // đâm tới: rút kiếm về sau hông -> duỗi thẳng tay, trụ chân trước, ngả người về trước
          const ks = p < w ? 0 : Math.min(1, (p - w) / 0.16), back = p > 0.75 ? ease((p - 0.75) / 0.25) : 0;
          T.chestY = lerp(lerp(0, -0.6, k), 0.4, ks) * (1 - back * 0.6);
          T.rsx = lerp(lerp(-0.4, -0.75, k), -1.62, ks); T.rsz = lerp(lerp(-0.2, -0.45, k), -0.05, ks); T.rsy = 0;
          T.rex = lerp(lerp(-0.3, -1.5, k), -0.02, ks);
          T.swx = lerp(lerp(Math.PI / 2 - 0.25, 0.9, k), 0.06, ks); T.swz = 0;
          T.chestX = lerp(lerp(0.05, -0.1, k), 0.42, ks) * (1 - back * 0.5);
          T.hipsY = lerp(lerp(0.92, 0.86, k), 0.76, ks);
          T.lsx = lerp(-0.5, 0.7, ks); T.lsz = lerp(0.5, 0.25, ks); T.lex = -0.5;
          T.llx = lerp(lerp(0, -0.5, k), -1.02, ks); T.lk = lerp(lerp(0.06, 1.0, k), 0.98, ks); T.rlx = lerp(lerp(0, -0.2, k), 0.72, ks); T.rk = lerp(lerp(0.06, 0.5, k), 0.12, ks); T.rf = 0.35 * ks; T.skirtX = 0.2 * ks; T.headY = -T.chestY * 0.6;
        }
      }
      if (s.mode === 'cast') {
        const k = ease(Math.min(1, s.p * 3));
        T.rsx = -2.2 * k; T.lsx = -1.6 * k; T.lsz = 0.35; T.rex = -0.1; T.lex = -0.6; T.swx = Math.PI / 2 - 0.1;
        T.chestX = -0.15 * k; T.headX = -0.2 * k; T.llx = -0.3 * k; T.lk = 0.42 * k; T.rlx = 0.16 * k; T.rk = 0.1;
      }
      // dáng riêng của chiêu: đè lên dáng đang có, chân vẫn theo dáng chạy nếu đang chạy
      const D = s.sk && s.sT < THE[s.sk]?.T && s.mode !== 'dead' && s.mode !== 'med' ? THE[s.sk] : null;
      if (s.mode === 'dodge') {
        T.chestX = 0.72; T.headX = -0.35; T.llx = -1.15; T.lk = 1.25; T.rlx = 0.75; T.rk = 0.35; T.rf = 0.6; T.lsx = 0.9; T.lex = -0.5; T.rsx = 1.1; T.swx = Math.PI / 2 + 1.0; T.skirtX = 0.3;
      }
      if (s.mode === 'hit') { T.chestX = -0.35; T.headX = -0.2; T.llx = -0.35; T.lk = 0.55; T.rlx = 0.1; T.rk = 0.35; T.lsx = -0.5; T.lsz = 0.5; T.lex = -0.9; }
      if (s.mode === 'dead') { T.foot = 0; T.hipsY = 0.44; T.chestX = 0.6; T.headX = 0.45; T.llx = 0.1; T.lk = 1.55; T.rlx = -0.05; T.rk = 1.6; T.lf = T.rf = 0.7; T.lsx = -0.5; T.lsz = 0.25; T.rsx = -0.5; T.rex = -0.2; T.swx = Math.PI / 2 + 0.9; }
      if (s.mode === 'med') { // xếp bằng: hông hạ sát đất, hai chân gập ra hai bên, tay đặt trước đan điền
        const b = Math.sin(t * 1.96);
        T.sit = 1; T.foot = 0; T.hipsY = 0.31 + b * 0.008; T.chestX = 0.02 + b * 0.02; T.headX = 0.1;
        T.llx = T.rlx = -1.45; T.lsx = T.rsx = -0.62 + b * 0.03; T.lsz = 0.2; T.rsz = -0.2; T.lsy = 0.55; T.rsy = -0.55; T.lex = T.rex = -1.05;
      }
      if (D) { const L = s.mode === 'run' && [T.llx, T.rlx, T.lk, T.rk, T.lf, T.rf, T.hipYaw]; D.f(T, s.sT, s.sT / D.T); if (L) [T.llx, T.rlx, T.lk, T.rk, T.lf, T.rf, T.hipYaw] = L; }
      if (h.rigid) { T.foot = 0; T.hipX = T.hipZ = T.hipYaw = T.lly = T.rly = 0; if (sp <= 0.5) T.llx = T.rlx = 0; }
      const kq = 1 - Math.exp(-dt * (s.mode === 'atk' ? 32 : D ? 34 : 14)), turn = D ? xoay = T.turn : xoay = (xoay - Math.round(xoay / 6.2832) * 6.2832) * Math.exp(-dt * 14); T.turn = 0;
      for (const kk in T) cur[kk] = lerp(cur[kk], T[kk], kq);
      // hông cao vừa đủ để bàn chân trụ chạm đất, nên chân không lơ lửng cũng không lún
      const L1 = 0.44, L2 = 0.42, reach = (a, k) => L1 * Math.cos(a) + L2 * Math.cos(a + k), gy = Math.max(reach(cur.llx, cur.lk), reach(cur.rlx, cur.rk)) + 0.062;
      body.rotation.set(cur.tiltX, turn, cur.tiltZ); body.position.y = cur.rise;
      hips.position.set(cur.hipX, lerp(cur.hipsY, gy + cur.lift, cur.foot), 0); hips.rotation.set(0, cur.hipYaw, cur.hipZ);
      chest.rotation.set(cur.chestX, cur.chestY - cur.hipYaw, cur.chestZ - cur.hipZ * 0.6);
      head.rotation.set(cur.headX - cur.chestX * 0.62, h.gaze ?? cur.headY, -cur.chestZ * 0.6);
      if (h.shut && !shut) { // chớp mắt; bị đánh thì nhắm nghiền
        if ((blink -= dt) < 0) blink = 2 + Math.random() * 3.6; const v = blink < 0.13 || s.mode === 'hit' || s.mode === 'dead'; if (v !== lid) { lid = v; h.shut(v); }
      }
      arms[0].sh.rotation.set(cur.lsx, cur.lsy, cur.lsz); arms[0].el.rotation.x = cur.lex;
      arms[1].sh.rotation.set(cur.rsx, cur.rsy, cur.rsz); arms[1].el.rotation.x = cur.rex;
      sword.rotation.set(cur.swx, 0, cur.swz);
      legs[0].rotation.set(cur.llx, cur.lly, -cur.hipZ); legs[1].rotation.set(cur.rlx, cur.rly, -cur.hipZ);
      legs[0].kn.rotation.x = cur.lk; legs[1].kn.rotation.x = cur.rk; legs[0].ft.rotation.x = cur.lf; legs[1].ft.rotation.x = cur.rf;
      skirt.rotation.x = cur.skirtX * 0.3;
      if (h.cloth) { const q = 1 - cur.sit, f = (a, k) => (a * 0.72 + Math.max(0, k - 0.3) * 0.16) * q; h.cloth[0].rotation.x = f(cur.llx, cur.lk); h.cloth[1].rotation.x = f(cur.rlx, cur.rk); }
      if (cur.sit > 0.001 || sitOn) {
        const q = sitOn = cur.sit > 0.001 ? cur.sit : 0;
        skirt.scale.set(1 + 0.5 * q, 1 - 0.5 * q, 1 + 0.5 * q);
        // xếp bằng: áo xòe và mắt nhắm, chỉ dựng khi ngồi lần đầu
        if (!lap && h.seat) lap = h.seat();
        const on = q > 0.45; if (lap) lap.visible = on; skirt.visible = !on; for (const g of legs) g.visible = !on;
        if (h.joined) { if (on) skirt.scale.setScalar(1e-4); for (const g of legs) g.scale.setScalar(on ? 1e-4 : 1); } // đã gộp lưới: ẩn bằng cách thu nhỏ khớp
        if (on !== shut) { shut = on; lid = on; h.shut?.(on); }
      } else skirt.scale.set(1, 1, h.cloth ? 1 : 1 + 0.9 * Math.max(0, Math.abs(cur.llx) - 0.2));
      // tóc đung đưa, chạy nhanh thì bay về sau
      tail[0].rotation.x = 0.33 + Math.sin(t * 2.4) * 0.05 + sp * 0.045; tail[0].rotation.z = Math.sin(t * 1.7) * 0.03 - cur.chestY * 0.12;
    },
  };
  if (o.sex) body.scale.setScalar(0.965);
  if (o.kit === 'student') dressStudent(h); else dressHero(h, o, part);
  return h;
}

// ======================================================================
// YÊU THÚ / LINH THÚ (linh thú dựng ở linhthu.js)
// ======================================================================

// Tạo một sinh vật. Trả về { root, M, height, radius, anim(state,t,dt,speed) }
export function buildCreature(arch, L, scale = 1, lazy = false) {
  const M = new Mats();
  const b = arch === 'yeu' ? buildYeu(L.yeu, M, lazy) : buildLinh(arch, L, M);
  const root = new THREE.Group();
  const s = (L.size || 1) * scale;
  b.g.scale.setScalar(s);
  root.add(b.g);
  if (L.glow) {
    const aura = new THREE.Mesh(geo('aura', () => new THREE.RingGeometry(0.6, 0.95, 32)), new THREE.MeshBasicMaterial({ color: L.glow, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.04; aura.scale.setScalar(s * 1.1);
    root.add(aura); b.aura = aura;
  }
  b.g.traverse(x => { if (x.isMesh) x.castShadow = true; });
  if (b.rig) M.fade = b.fade;
  return { root, M, height: b.height * s, radius: b.radius * s, flyer: !!b.flyer, anim: b.anim, aura: b.aura, rig: b.rig, skel: b.skel, mesh: b.mesh, bones: b.bones, glow: b.glow };
}

// Ảnh chân dung cho giao diện (vẽ một lần vào canvas 2D)
let pr;
function studio() {
  if (!pr) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
    const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 4, 3); scene.add(dl);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    pr = { renderer, scene, cam };
  }
  return pr;
}
export function portrait(arch, L, size = 160, angle = 0.6) {
  studio();
  pr.renderer.setSize(size, size, false);
  const c = arch === 'hero' ? buildHero(L) : buildCreature(arch, L, 1);
  const root = c.root;
  if (c.pose) c.pose({ mode: 'idle', t: 0.5, spd: 0 }, 1);
  else c.anim({ mode: 'idle', p: 0 }, 0.6, 0.016, 0);
  root.rotation.y = angle;
  if (c.aura) c.aura.visible = false;
  pr.scene.add(root);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(c.pose ? root : root.children[0]);
  const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  let d = Math.max(sz.y * 1.2, sz.x * 0.95, sz.z * 0.8) * 1.75 + 0.15; if (L.yeu === 'nha' || L.yeu === 'dieu' || L.yeu === 'long') d *= 0.6; // chim sải cánh rộng: lấy gần thân hơn
  if (arch === 'hero') { const bust = size < 150; ctr.set(bust ? 0.02 : 0.08, bust ? 1.52 : 1.02, 0); d = bust ? 1.5 : 3.9; } // ô nhỏ: chỉ lấy mặt và vai
  pr.cam.position.set(ctr.x + d * 0.15, ctr.y + d * 0.25, ctr.z + d);
  pr.cam.lookAt(ctr);
  pr.renderer.render(pr.scene, pr.cam);
  const url = pr.renderer.domElement.toDataURL('image/png');
  pr.scene.remove(root);
  c.M.dispose();
  return url;
}

// Hình một món trang bị: kiếm nằm chéo, món khác nhìn hơi nghiêng
export function itemShot(key, size = 144, o = {}) {
  studio(); pr.renderer.setSize(size, size, false); const M = new Mats(), sw = isSword(key), g = buildItem(key, M, undefined, 0.22), root = new THREE.Group(); root.add(g);
  if (sw) { g.scale.set(o.up ? 1 : 1.75, 1, o.up ? 1 : 1.5); g.position.y = -0.46; g.rotation.y = -0.42; const t = new THREE.Group(); root.add(t); t.add(g); t.rotation.z = o.up ? 0 : -0.76; } else g.rotation.set(0.12, -0.38, 0);
  pr.scene.add(root); root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(root), c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), d = Math.max(z.x, z.y) * 0.5 / Math.tan(16 * Math.PI / 180) * 1.06 + z.z / 2;
  pr.cam.position.set(c.x, c.y, c.z + d); pr.cam.lookAt(c); pr.renderer.render(pr.scene, pr.cam); const url = pr.renderer.domElement.toDataURL('image/png'); pr.scene.remove(root); M.dispose(); return url;
}
