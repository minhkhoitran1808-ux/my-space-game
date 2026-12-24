// Vân Kiếm Lục — chiêu và lối đánh của yêu thú map 1.
// Mỗi chiêu: lấy đà (báo trước) → khoá hướng → ra đòn → hở sườn. Khoá hướng rồi thì không đuổi theo người chơi nữa, nên né sang bên là thoát.
import * as THREE from 'three';
import { rnd } from './state.js';
import { sfx } from './audio.js';
import { crescentGeo, crescentMat, warnFan } from './fxlib.js';
import { eye, sight, autoSees, watch, hint, MOVE } from './nedon.js';
import { softRamp } from './foliage.js';
import { map2Sk } from './yeuchieu2.js';
import { map3Sk } from './yeuchieu3.js';
import { map4Sk } from './yeuchieu4.js';
import { map5Sk } from './yeuchieu5.js';
import { map6Sk } from './yeuchieu6.js';
import { map7Sk, ZONE7, MOVE7 } from './yeuchieu7.js';
import { map8Sk, ZONE8, MOVE8 } from './yeuchieu8.js';

const V3 = THREE.Vector3, TAU = 6.2832, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cl = (v, a, b) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const fwd = (u, k = 1, s = 0) => ({ x: u.pos.x + Math.sin(u.yaw) * k + Math.cos(u.yaw) * s, z: u.pos.z + Math.cos(u.yaw) * k - Math.sin(u.yaw) * s });
const near = (g, p, r = 26) => g.player && d2(g.player.pos, p) < r;
const snd = (g, u, k, a) => { if (near(g, u.pos)) sfx(k, a); };
const cache = {}, once = (k, f) => cache[k] ||= f();
const keep = m => (m.__keep = true, m), tm = c => keep(new THREE.MeshToonMaterial({ color: c, gradientMap: softRamp() })); // vật liệu dùng chung, không huỷ theo hiệu ứng

// ---------- hiệu ứng riêng ----------
// đất đá văng: cục đất thật (một lần vẽ cho tất cả) và khói bụi mờ, không phát sáng
const NC = 110, NP = 36, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _p = new V3(), _c = new THREE.Color();
function dirt(g) {
  if (g.dirt?.scene === g.scene) return g.dirt; const D = g.dirt = { scene: g.scene, c: [], p: [], i: 0, j: 0 };
  D.im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: softRamp(), flatShading: true }), NC); D.im.frustumCulled = false; D.im.castShadow = false;
  D.pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: {}, vertexShader: 'attribute float aO; varying vec2 vU; varying float vO; varying vec3 vC; void main(){ vU = uv - 0.5; vO = aO; vC = instanceColor; vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); float s = length(instanceMatrix[0].xyz); c.xy += position.xy * s; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; varying float vO; varying vec3 vC; void main(){ float r = length(vU) * 2.0, a = atan(vU.y, vU.x); r += 0.1 * sin(a * 5.0 + vO * 9.0); gl_FragColor = vec4(vC * (0.85 + 0.35 * vU.y), smoothstep(1.0, 0.25, r) * vO); }' }), NP); D.pm.frustumCulled = false; D.ao = new THREE.InstancedBufferAttribute(new Float32Array(NP), 1); D.pm.geometry.setAttribute('aO', D.ao);
  for (let i = 0; i < NC; i++) { D.c.push({ l: 0 }); D.im.setMatrixAt(i, _m.makeScale(0, 0, 0)); D.im.setColorAt(i, _c.set(0x7a5a3a)); } for (let i = 0; i < NP; i++) { D.p.push({ l: 0 }); D.pm.setMatrixAt(i, _m.makeScale(0, 0, 0)); D.pm.setColorAt(i, _c.set(0xb79a6a)); }
  g.scene.add(D.im, D.pm); return D;
}
export function dirtStep(g, dt) {
  const D = g.dirt; if (!D || !D.on) return; let n = 0;
  D.c.forEach((c, i) => { if (c.l <= 0) return; c.l -= dt; n++; c.vy -= 16 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (c.y < c.g) { c.y = c.g; c.vy *= -0.3; c.vx *= 0.5; c.vz *= 0.5; } c.a += dt * 9; const k = c.l <= 0 ? 0 : c.s * Math.min(1, c.l * 4); D.im.setMatrixAt(i, _m.compose(_p.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(c.a, c.a * 0.7, 0)), _s.setScalar(k))); });
  D.p.forEach((c, i) => { if (c.l <= 0) return; c.l -= dt; n++; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const f = Math.pow(0.12, dt); c.vx *= f; c.vz *= f; const k = 1 - Math.max(0, c.l) / c.L; D.ao.setX(i, c.l <= 0 ? 0 : 0.42 * Math.min(1, k * 9) * (1 - k)); D.pm.setMatrixAt(i, _m.makeScale(1, 1, 1).multiplyScalar(c.s * (0.5 + k)).setPosition(c.x, c.y, c.z)); });
  D.im.instanceMatrix.needsUpdate = D.pm.instanceMatrix.needsUpdate = D.ao.needsUpdate = true; D.im.visible = D.pm.visible = n > 0; D.on = n > 0;
}
function dust(g, p, n = 14, col = 0xb79a6a, spd = 4) {
  if (!near(g, p, 34)) return; const D = dirt(g), y = g.ground(p.x, p.z), sp = Math.min(spd, 9); D.on = true;
  for (let i = 0, m = Math.ceil(n * 0.6); i < m; i++) { const a = rnd(0, TAU), v = rnd(0.2, 0.62) * sp, k = D.i = (D.i + 1) % NC; D.c[k] = { l: rnd(0.5, 1), x: p.x + Math.sin(a) * 0.3, y: y + 0.1, z: p.z + Math.cos(a) * 0.3, g: y + 0.04, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rnd(0.5, 1.05) * (2 + sp * 0.55), s: rnd(0.1, 0.24) * (0.7 + sp * 0.06), a: a }; D.im.setColorAt(k, _c.set(col).multiplyScalar(rnd(0.5, 0.85))); }
  for (let i = 0, m = Math.max(1, Math.ceil(n * 0.16)); i < m; i++) { const a = rnd(0, TAU), v = rnd(0.3, 0.8) * sp, k = D.j = (D.j + 1) % NP; D.p[k] = { l: 0.8, L: rnd(0.8, 1.1), x: p.x + Math.sin(a) * 0.3, y: y + 0.4, z: p.z + Math.cos(a) * 0.3, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rnd(0.3, 0.9), s: rnd(0.9, 1.5) * (0.7 + sp * 0.09) }; D.pm.setColorAt(k, _c.set(col).lerp(_e2, 0.35)); }
  D.im.instanceColor.needsUpdate = D.pm.instanceColor.needsUpdate = true;
}
const _e2 = new THREE.Color(0xe8d8b0);
// ụ đất trườn theo con thỏ lúc độn thổ
function mound(g, u) {
  const G = new THREE.Group(), R = once('rockG', rockGeo); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, m = new THREE.Mesh(R, once(i % 2 ? 'mdA' : 'mdB', () => tm(i % 2 ? 0x7a5a3a : 0x94714a))), q = i ? 0.42 : 0; m.position.set(Math.sin(a) * q, i ? 0 : 0.12, Math.cos(a) * q); m.scale.setScalar(i ? 0.34 : 0.55); m.rotation.set(a, a * 2, a); m.castShadow = true; G.add(m); } G.scale.setScalar(0.01); g.scene.add(G);
  g.fx.push({ kind: 'x', mesh: G, t: 0, upd: (f, dt) => { const p = u.act?.s.a === 'dao' ? u.atkT / u.atkDur : 1, k = sst(0.1, 0.2, p) * (1 - sst(0.68, 0.76, p)); G.position.set(u.pos.x, u.pos.y - 0.12, u.pos.z); G.scale.setScalar(Math.max(0.01, k * (1 + 0.12 * Math.sin(f.t * 26)) * (u.elite ? 1.5 : 1.1))); G.rotation.y += dt * 5; return p >= 0.8 || u.dead; } });
}
// ba vệt cào song song
export function claw(g, u, o = {}) {
  const G = new THREE.Group(), p = fwd(u, o.f ?? u.r * 0.7), mats = [], s = o.s ?? 1; G.position.set(p.x, u.pos.y + (o.y ?? u.h * 0.5), p.z); G.rotation.set(0, u.yaw, 0);
  for (let i = 0; i < 3; i++) { const m = crescentMat(o.col ?? 0xffb070, 0.95), M = new THREE.Mesh(crescentGeo(false), m); M.scale.set(s * (1 - Math.abs(i - 1) * 0.12), 1, s * (1 - Math.abs(i - 1) * 0.12)); M.position.y = (i - 1) * 0.2 * s; mats.push(m); G.add(M); }
  G.rotation.order = 'YXZ'; G.rotation.z = (o.tilt ?? 0.6) * (o.side ?? 1); G.rotation.x = o.pitch ?? 0.15; g.scene.add(G);
  g.fx.push({ kind: 'x', mesh: G, t: 0, upd: f => { const k = f.t / 0.26; for (const m of mats) m.uniforms.uOp.value = 0.95 * (1 - k); G.scale.setScalar(0.8 + k * 0.45); if (k >= 1) mats.forEach(m => m.dispose()); return k >= 1; } });
}
// đòn quét trước mặt: hình quạt
function sweep(g, u, r, arc, mul, kb = 3, off = 0) { for (const o of g.foes(u)) { const d = d2(o.pos, u.pos); if (d < r + o.r && Math.abs(angD(u.yaw + off, Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z))) < arc / 2 + (d < u.r + 0.6 ? 0.8 : 0)) g.damage(u, o, mul, { kb: new V3(o.pos.x - u.pos.x, 0, o.pos.z - u.pos.z).normalize().multiplyScalar(kb) }); } }
// vệt quạt báo trước, đi theo thân cho tới lúc đòn giáng xuống (mốc p1 của chiêu)
function fan(g, u, r, arc, p1, col = 0xff3a3a, soft, off = 0) {
  const a = u.act, m = warnFan(col, r, arc), p0 = Math.max(0, u.atkT / u.atkDur), U = m.material.uniforms; m.place(g.gy, u.pos.x, u.pos.z, (u.yaw + off)); g.scene.add(m);
  g.fx.push({ kind: 'x', mesh: m, t: 0, danger: soft ? null : function (o) { if (o.team === u.team || u.act !== a || !autoSees(this, u, 0.7) || p1 - u.atkT / u.atkDur > 0.3 / u.atkDur || u.atkT / u.atkDur > p1) return null; const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1; return d < r + o.r + 0.4 && Math.abs(angD((u.yaw + off), Math.atan2(dx, dz))) < arc / 2 + 0.2 ? new V3(dx / d, 0, dz / d) : null; },
    upd: f => { const p = u.atkT / u.atkDur; if (u.act !== a || u.dead || p >= p1) return true; const k = (p - p0) / (p1 - p0); U.uK.value = k; U.uOp.value = Math.min(1, k * 6) * sight(u, k) * (soft ? 0.7 : 1); if (soft !== 2) watch(g, u, o => { const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z; return Math.hypot(dx, dz) < r + o.r && Math.abs(angD((u.yaw + off), Math.atan2(dx, dz))) < arc / 2; }, k, f); m.place(g.gy, u.pos.x, u.pos.z, (u.yaw + off)); return false; } });
}
// chùm rễ nhọn trồi lên rồi rút xuống
function roots(g, u, x, z, r, delay, mul) {
  g.telegraph(x, z, r, delay, t => {
    const G = new THREE.Group(), M = once('rootM', () => tm(0x6a4a30)), M2 = once('rootT', () => tm(0xb99763)); const y = g.ground(x, z);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rnd(-0.2, 0.2), q = i < 2 ? 0.15 : r * rnd(0.4, 0.8), h = (i < 2 ? 2.1 : 1.25) * rnd(0.8, 1.15), c = new THREE.Mesh(once('rootG', () => { const c = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0.05, 0.35, 0.02), new V3(-0.03, 0.7, 0.06), new V3(0.1, 1, 0.12)]), g0 = new THREE.TubeGeometry(c, 7, 0.13, 6), P = g0.attributes.position; for (let k = 0; k < P.count; k++) { const t = Math.floor(k / 7) / 7, v = c.getPoint(t); P.setXYZ(k, v.x + (P.getX(k) - v.x) * (1 - t * 0.94), P.getY(k), v.z + (P.getZ(k) - v.z) * (1 - t * 0.94)); } g0.computeVertexNormals(); return g0; }), i % 3 ? M : M2); c.position.set(Math.sin(a) * q, 0, Math.cos(a) * q); c.scale.set(1.3, h, 1.3); c.rotation.set(Math.cos(a) * 0.35, a, -Math.sin(a) * 0.35); c.castShadow = true; G.add(c); }
    G.position.set(x, y - 2.2, z); g.scene.add(G); g.fx.push({ kind: 'x', mesh: G, t: 0, upd: f => { G.position.y = y - 2.2 * (f.t < 0.1 ? 1 - f.t / 0.1 : f.t < 0.75 ? 0 : (f.t - 0.75) / 0.35); return f.t > 1.1; } });
    for (const o of g.foes(u)) if (Math.hypot(o.pos.x - x, o.pos.z - z) < r + o.r * 0.5) { g.damage(u, o, mul); if (!(o.invul > 0)) o.slowT = Math.max(o.slowT || 0, 1.6); } dust(g, { x, z }, 18, 0x7a5a3a, 5); if (near(g, { x, z }, 9)) g.shake = Math.max(g.shake, 0.18); if (near(g, { x, z })) sfx('root');
  }, 0xffb04a);
}
// lá phi đao
function leaf(g, u, tgt, ang, mul) { g.mobShot(u, tgt, { ang, mul, col: 0xa6e05a, spd: 12, life: 1.8 }); const P = g.projs[g.projs.length - 1], o = P.mesh, m = new THREE.Mesh(once('leafG', () => { const s = new THREE.Shape(); s.moveTo(0, -0.42); s.quadraticCurveTo(0.26, 0, 0, 0.5); s.quadraticCurveTo(-0.26, 0, 0, -0.42); return new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2); }), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa6e05a).multiplyScalar(1.35), side: THREE.DoubleSide })); m.position.copy(o.position); g.scene.remove(o); o.material.dispose(); m.scale.setScalar(1.9); g.scene.add(m); P.mesh = m; const y = Math.atan2(P.vel.x, P.vel.z); m.rotation.y = y; m.onBeforeRender = () => { m.rotation.z += 0.35; }; }
const rockGeo = () => { const q = new THREE.IcosahedronGeometry(0.75, 1), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(P.getX(i) * 7.3 + P.getY(i) * 5.1 + P.getZ(i) * 9.7)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } q.computeVertexNormals(); return q; };
// đá rơi từ vách
function rock(g, u, x, z, delay, mul) {
  const y = g.ground(x, z), m = new THREE.Mesh(once('rockG', rockGeo), once('rockM', () => keep(new THREE.MeshToonMaterial({ color: 0x8a8278, gradientMap: softRamp(), flatShading: true })))); m.position.set(x, y + 16, z); m.castShadow = true; g.scene.add(m);
  g.fx.push({ kind: 'x', mesh: m, t: 0, upd: (f, dt) => { const k = f.t / delay; m.rotation.x += dt * 5; m.rotation.z += dt * 3; m.visible = k > 0.55; m.position.y = y + 0.3 + 18 * (1 - sst(0.55, 1, k)); return k >= 1; } });
  g.telegraph(x, z, 1.9, delay, t => { g.blast(u, x, z, 1.9, mul); dust(g, { x, z }, 16, 0x9a9084, 6); });
}
// nhảy vọt theo cung từ chỗ đang đứng tới đích
function leap(u, a, p, p0, p1, h) { if (p < p0 || !a.to) return; const k = cl((p - p0) / (p1 - p0), 0, 1); a.from ||= { x: u.pos.x, z: u.pos.z }; if (k < 1) { u.pos.x = a.from.x + (a.to.x - a.from.x) * k; u.pos.z = a.from.z + (a.to.z - a.from.z) * k; u.hop = 4 * h * k * (1 - k); } else u.hop = 0; }
const aim = (u, tgt, max, short = 0) => { const dx = tgt.pos.x - u.pos.x, dz = tgt.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1, k = cl(d - short, 0, max) / d; return { x: u.pos.x + dx * k, z: u.pos.z + dz * k }; };
const mix = (g, u, n) => { if (u.boss && !u.veil) { if (eye(u)) g.text(u.root.position, n, 'sig', u.h + 1.1); u.sigN = (u.sigN || 0) + 1; } };

// ---------- bảng chiêu ----------
// a: tư thế, dur: độ dài, lock: mốc khoá hướng, ev: [mốc, việc], cd: hồi, min/max: tầm, w: độ hay dùng, open: mốc hở sườn
export const YSK = {
  tho: { want: 1.5, gap: [0.9, 1.5], sk: [
    { a: 'can', dur: 0.85, lock: 0.35, cd: 0, min: 0, max: 1.9, w: 3, ev: [[0.04, (g, u) => fan(g, u, u.r + 1.35, 1.7, 0.46, 0xff3a3a, 1)], [0.46, (g, u) => { sweep(g, u, u.r + 1.35, 1.7, 1, 2); claw(g, u, { s: 0.4, y: 0.55, col: 0xffc9a0 }); }]] },
    { a: 'nhay', dur: 1.35, lock: 0.3, cd: 5, min: 2.6, max: 9, w: 3, start(g, u, t, a) { a.to = aim(u, t, 8.5, 0.3); g.telegraph(a.to.x, a.to.z, u.elite ? 2.3 : 1.5, 0.63 * 1.35, k => { g.blast(u, k.x, k.z, k.r, 1.15); dust(g, k, 12); if (u.elite) g.shockRing(u, 0.05, 6, 10, 0.5, 0xffb070); }); }, tick: (g, u, t, a, p) => leap(u, a, p, 0.38, 0.63, 1.8), ev: [[0.38, (g, u) => { dust(g, u.pos, 8); snd(g, u, 'hop'); }]], open: 0.68 },
    // Thổ Độn: chui xuống đất, ụ đất đuổi theo rồi trồi lên dưới chân
    { a: 'dao', dur: 2.3, lock: 1, cd: 13, min: 3, max: 12, w: 1.2, ok: u => u.lv >= 3 || u.elite, tick(g, u, t, a, p, dt) { if (p < 0.1) return; u.invul = Math.max(u.invul, p < 0.7 ? 0.1 : 0); u.hop = p < 0.22 ? -1.9 * sst(0.1, 0.22, p) : p < 0.68 ? -1.9 : -1.9 * (1 - sst(0.68, 0.72, p)); if (p < 0.24) { if (Math.random() < 0.6) dust(g, u.pos, 3, 0x7a5a3a, 5); } else if (p < 0.52) { const d = d2(t.pos, u.pos); if (d > 0.4) { const k = Math.min(1, dt * 7.5 / d); u.pos.x += (t.pos.x - u.pos.x) * k; u.pos.z += (t.pos.z - u.pos.z) * k; } dust(g, u.pos, 2, 0x8a6a44, 2); } }, ev: [[0.1, (g, u) => { snd(g, u, 'root'); mound(g, u); }], [0.52, (g, u) => g.telegraph(u.pos.x, u.pos.z, 1.8, 0.17 * 2.3, k => { g.blast(u, k.x, k.z, k.r, 1.35); dust(g, k, 26, 0x7a5a3a, 8); snd(g, u, 'root'); })]], open: 0.76 }] },
  moclinh: { want: 7.5, back: 4, gap: [1.4, 2.1], sk: [
    { a: 'quat', dur: 1.25, lock: 0.42, cd: 3, min: 0, max: 3.1, w: 6, ev: [[0.1, (g, u) => fan(g, u, 3.4, 2.7, 0.46)], [0.46, (g, u) => { snd(g, u, 'whoosh'); claw(g, u, { s: 1.35, y: 1.2, col: 0xd8ff9a, tilt: 0.12, f: 0.7 }); sweep(g, u, 3.2, 2.7, 1.2, 8); }]], open: 0.7 },
    { a: 'hat', dur: 1.05, lock: 0.5, cd: 0, min: 0, max: 13, w: 2.4, ev: [[0.06, (g, u) => fan(g, u, 11, 0.16, 0.52, 0xff3a3a, 2)], [0.52, (g, u, t) => g.mobShot(u, t, { col: 0xffc64a, mul: 1 })]] },
    { a: 'la', dur: 1.3, lock: 0.5, cd: 6, min: 3, max: 13, w: 2, ev: [[0.06, (g, u) => fan(g, u, 11, u.elite ? 1.15 : 0.7, 0.56, 0xff3a3a, 2)], [0.56, (g, u, t) => { for (const a of u.elite ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.27, 0, 0.27]) leaf(g, u, t, a, 0.75); g.parts.emit(u.pos.x, u.pos.y + u.h, u.pos.z, { n: 16, col: 0x8fd06a, col2: 0xe0ff9a, spd: 4, life: 0.9, size: 0.3 }); snd(g, u, 'whoosh'); }]] },
    // Rễ Xuyên Địa: nện đất, rễ trồi ba lần đuổi theo bước chân
    { a: 're', dur: 2.1, lock: 0.38, cd: 9, min: 0, max: 12, w: 1.8, ok: u => u.lv >= 2 || u.elite, ev: [[0.4, (g, u, t) => { snd(g, u, 'slam'); dust(g, fwd(u, 1), 16, 0x7a5a3a, 5); roots(g, u, t.pos.x, t.pos.z, 1.4, 0.75, 1); }], [0.52, (g, u, t) => roots(g, u, t.pos.x, t.pos.z, 1.4, 0.75, 1)], [0.64, (g, u, t) => { roots(g, u, t.pos.x, t.pos.z, 1.4, 0.75, 1); if (u.elite) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; roots(g, u, t.pos.x + Math.sin(a) * 3.2, t.pos.z + Math.cos(a) * 3.2, 1.2, 1.05, 0.9); } }]], open: 0.7 }] },
  soi: { want: 1.7, gap: [0.9, 1.7], pack: 1, sk: [
    { a: 'can', dur: 1.25, lock: 0.26, cd: 0, min: 0, max: 2.4, w: 3, lock2: [0.42, 0.54], ev: [[0.03, (g, u) => fan(g, u, u.r + 1.5, 1.5, 0.31, 0xff3a3a, 1)], [0.31, (g, u) => { sweep(g, u, u.r + 1.5, 1.5, 0.5, 1.5); claw(g, u, { s: 0.55, y: 0.95, col: 0xbfeaff, side: 1 }); snd(g, u, 'whoosh'); }], [0.36, (g, u) => fan(g, u, u.r + 1.6, 1.5, 0.66, 0xff3a3a, 1)], [0.66, (g, u) => { sweep(g, u, u.r + 1.6, 1.5, 0.65, 3); claw(g, u, { s: 0.65, y: 0.95, col: 0xbfeaff, side: -1 }); snd(g, u, 'whoosh'); }]], tick(g, u, t, a, p, dt) { if ((p > 0.24 && p < 0.33) || (p > 0.56 && p < 0.68)) { const d = d2(t.pos, u.pos); if (d > u.r + t.r + 0.2) { u.pos.x += Math.sin(u.yaw) * 6 * dt; u.pos.z += Math.cos(u.yaw) * 6 * dt; } } }, open: 0.74 },
    { a: 'vo', dur: 1.5, lock: 0.34, cd: 5.5, min: 3.6, max: 10.5, w: 4, start(g, u) { snd(g, u, 'growl'); }, tick(g, u, t, a, p) { if (p > 0.36 && !a.to) { a.to = fwd(u, cl(d2(t.pos, u.pos) + 1.6, 4, 11)); } leap(u, a, p, 0.38, 0.58, 1.1); if (a.to && !a.hit && p > 0.42 && p < 0.62) for (const o of g.foes(u)) if (d2(o.pos, u.pos) < u.r + o.r + 0.55) { a.hit = 1; g.damage(u, o, 1.15, { kb: new V3(Math.sin(u.yaw), 0, Math.cos(u.yaw)).multiplyScalar(6) }); } }, ev: [[0.33, (g, u) => g.telegraphLine(u, 10, 1.6, 0.4)], [0.5, (g, u) => { claw(g, u, { s: 0.75, y: 0.9, col: 0x9fe0ff, pitch: 0.5 }); snd(g, u, 'whoosh'); }], [0.59, (g, u) => dust(g, u.pos, 10)]], open: 0.62 },
    // Hú Nguyệt: đẩy lùi kẻ đứng sát, cả bầy hăng máu
    { a: 'hu', dur: 1.9, lock: 0, cd: 18, min: 0, max: 14, w: 1.6, ok: (u, g) => u.elite || g.units.some(o => o !== u && o.key === 'soi' && !o.dead && d2(o.pos, u.pos) < 14), ev: [[0.42, (g, u) => { snd(g, u, 'howl'); g.ring(u.pos, 0x7fd8ff, 5, 0.9); }], [0.5, (g, u) => { g.shockRing(u, 0, 4.2, 9, 0.35, 0x8fdcff); for (const o of g.units) if (o.key === 'soi' && !o.dead && d2(o.pos, u.pos) < 14) { o.howlT = 6; o.aggro = true; g.ring(o.pos, 0x7fd8ff, 1.6, 0.6); } }]], open: 0.8 }] },
  gau: { want: 3.1, gap: [1, 1.7], sk: [
    { a: 'tat', dur: 1.9, lock: 0.24, cd: 0, min: 0, max: 4.6, w: 4, lock2: [0.42, 0.56], ev: [[0.02, (g, u) => { snd(g, u, 'growl', 0.6); fan(g, u, u.r + 3.2, 2.3, 0.3); }], [0.3, (g, u) => { snd(g, u, 'whoosh'); claw(g, u, { s: 1.7, y: 1.5, f: 1.4, side: 1 }); sweep(g, u, u.r + 3, 2.3, 0.62, 5); }], [0.36, (g, u) => fan(g, u, u.r + 3.4, 2.3, 0.62)], [0.62, (g, u) => { snd(g, u, 'whoosh'); claw(g, u, { s: 1.9, y: 1.5, f: 1.6, side: -1 }); sweep(g, u, u.r + 3.3, 2.3, 0.78, 8); }]], tick(g, u, t, a, p, dt) { if ((p > 0.22 && p < 0.34) || (p > 0.54 && p < 0.66)) { const d = d2(t.pos, u.pos); if (d > u.r + 1.2) { u.pos.x += Math.sin(u.yaw) * 5 * dt; u.pos.z += Math.cos(u.yaw) * 5 * dt; } } }, open: 0.7 },
    { a: 'lao', dur: 2.3, lock: 0.32, cd: 7, min: 5, max: 16, w: 4, start(g, u) { snd(g, u, 'growl', 0.6); }, ev: [[0.3, (g, u) => g.telegraphLine(u, 15, 3, 0.75)], [0.4, (g, u) => snd(g, u, 'roar', 1.2)], [0.8, (g, u) => dust(g, fwd(u, 2), 26, 0xb79a6a, 7)]], tick(g, u, t, a, p, dt) { if (p > 0.18 && p < 0.34 && Math.random() < 0.3) dust(g, fwd(u, 1.6), 3); if (p > 0.38 && p < 0.79) { const v = 15.5 * sst(0.37, 0.44, p) * (1 - sst(0.72, 0.8, p) * 0.7); u.pos.x += Math.sin(u.yaw) * v * dt; u.pos.z += Math.cos(u.yaw) * v * dt; a.sp = v; if (Math.random() < 0.6) dust(g, u.pos, 3); if (!a.hit) for (const o of g.foes(u)) if (d2(o.pos, u.pos) < u.r + o.r + 0.9) { a.hit = 1; g.damage(u, o, 1.5, { kb: new V3(Math.sin(u.yaw), 0, Math.cos(u.yaw)).multiplyScalar(12) }); g.shake = Math.max(g.shake, 0.5); } } else a.sp = 0; }, open: 0.82 },
    // Địa Chấn: đứng dậy bổ cả người xuống
    { a: 'dam', dur: 2.3, lock: 0.38, cd: 8, min: 0, max: 7, w: 3.5, n: 'Địa Chấn', start(g, u) { snd(g, u, 'growl', 0.5); }, ev: [[0.18, (g, u, t, a) => { a.p = fwd(u, 2.6); a.T = g.telegraph(a.p.x, a.p.z, 4.6, 0.33 * 2.3, k => { g.blast(u, k.x, k.z, 4.6, 1.8); dust(g, k, 50, 0xb79a6a, 11); snd(g, u, 'slam', 1.4); g.shake = Math.max(g.shake, 0.6); g.shockAt?.({ x: k.x, y: u.pos.y, z: k.z }, 0.6); if (u.rage) { g.shockRing(u, 0.1, 12, 13, 0.6, 0xff9a4a); for (let i = 0; i < 5; i++) { const A = rnd(0, TAU), r = i ? rnd(2.5, 7) : 0, q = g.player?.pos || k; rock(g, u, q.x + Math.cos(A) * r, q.z + Math.sin(A) * r, 1.2 + i * 0.16, 1.1); } } }); }]], tick(g, u, t, a, p) { if (a.T && p < 0.38) { const q = fwd(u, 2.6); a.T.x = q.x; a.T.z = q.z; a.T.mesh.place(q.x, q.z); } }, open: 0.55 },
    { a: 'gam', dur: 2.0, lock: 0, cd: 13, min: 0, max: 14, w: 2.5, n: 'Gầm Chấn Sơn', ev: [[0.04, (g, u) => fan(g, u, 6, 6.28, 0.3, 0xff3a3a, 2)], [0.3, (g, u) => { snd(g, u, 'roar'); g.shake = Math.max(g.shake, 0.45); for (let k = 0; k < 3; k++) g.shockRing(u, 0.15 + k * 0.5, u.rage ? 14 : 11, 13, 0.6, 0xffb070); }]], open: 0.8 },
    // Liệt Địa Trảo: ba rãnh đất nứt chạy thẳng
    { a: 'cao', dur: 1.9, lock: 0.36, cd: 6.5, min: 3.5, max: 15, w: 3.5, n: 'Liệt Địa Trảo', ev: [[0.36, (g, u) => { for (const a of u.rage ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0, 0.3]) g.lineAttack(u, u.pos.x, u.pos.z, u.yaw + a, 15, 1.7, 0.38, 1.15, 0xff8a3a); }], [0.5, (g, u) => { claw(g, u, { s: 2.1, y: 1.4, f: 1.6, side: 1, col: 0xff9a4a }); snd(g, u, 'whoosh'); }], [0.56, (g, u) => { snd(g, u, 'slam'); g.shake = Math.max(g.shake, 0.35); for (let i = 2; i < 15; i += 2.4) for (const a of [-0.3, 0, 0.3]) dust(g, { x: u.pos.x + Math.sin(u.yaw + a) * i, z: u.pos.z + Math.cos(u.yaw + a) * i }, 4, 0x9a7a4a, 4); }]], open: 0.62 },
    // Thái Sơn Áp Đỉnh: nhảy bổ từ trên cao, chỉ khi nổi cuồng
    { a: 'troi', dur: 2.3, lock: 0.3, cd: 10, min: 4, max: 15, w: 4, n: 'Thái Sơn Áp Đỉnh', ok: u => u.rage, ev: [[0.3, (g, u, t, a) => { a.to = aim(u, t, 14, 0.5); g.telegraph(a.to.x, a.to.z, 5, 0.3 * 2.3, k => { g.blast(u, k.x, k.z, 5, 1.9); dust(g, k, 60, 0xb79a6a, 12); snd(g, u, 'slam', 1.4); g.shake = Math.max(g.shake, 0.8); g.shockRing(u, 0.05, 11, 14, 0.6, 0xff9a4a); }); }], [0.37, (g, u) => { snd(g, u, 'roar', 1.2); dust(g, u.pos, 20); }]], tick: (g, u, t, a, p) => leap(u, a, p, 0.37, 0.6, 5.5), open: 0.64 },
    // nổi cuồng: chỉ dùng một lần khi còn nửa máu
    { a: 'gam', dur: 2.4, lock: 0, cd: 999, min: 0, max: 99, w: 0, id: 'bien', ev: [[0.3, (g, u) => { snd(g, u, 'roar', 0.8); g.shake = Math.max(g.shake, 0.7); g.text(u.root.position, 'Hắc Hùng nổi cuồng!', 'sig', u.h + 1.2); g.shockRing(u, 0.1, 9, 12, 0.4, 0xff7a1e); g.pillar?.(u.pos, 0xff7a1e, 3, 1); g.parts.emit(u.pos.x, u.pos.y + 1.6, u.pos.z, { n: 80, col: 0xff7a1e, col2: 0xffe08a, spd: 9, up: 4, life: 1, size: 0.5 }); }]], tick: (g, u, t, a, p) => { if (p < 0.7) u.invul = Math.max(u.invul, 0.05); } }] },
};
const KIT = { fan, sweep, claw, dust, roots, leap, aim, fwd, snd, near, begin: (...a) => begin(...a) }, { after, ...SK2 } = map2Sk(KIT); Object.assign(YSK, SK2, map3Sk(KIT), map4Sk(KIT), map5Sk(KIT), map6Sk(KIT), map7Sk(KIT), map8Sk(KIT)); Object.assign(MOVE, MOVE7, MOVE8);
for (const k in YSK) YSK[k].sk.forEach((s, i) => { s.id ||= s.a; });

function begin(g, u, s, tgt) { g.caster = u; u.plan = null; u.act = { s, ev: 0 }; u.atkT = 0; u.atkDur = s.dur; u.atkKind = 'yeu'; u.hitDone = true; (u.scd ||= {})[s.id] = s.cd * (u.elite ? 0.75 : u.rage ? 0.75 : 1) * rnd(0.85, 1.2); if (s.n) mix(g, u, s.n); s.start?.(g, u, tgt, u.act); if (s.w && eye(u) >= 3) foresee(g, u, s, tgt); }
// mũi tên đón hướng: hiện từ lúc lấy đà (Nhạy bén) hoặc trước cả lúc đó (Đón trước), tắt khi hướng đã khoá
function foresee(g, u, s, tgt) { const early = !u.act; hint(g, u, early ? MOVE[u.key]?.[s.id] : '', cl(Math.max(s.max, d2(tgt.pos, u.pos) + 1), 3, 14), () => u.act ? u.act.s === s && u.atkT / u.atkDur < Math.max(0.3, s.lock) + 0.06 : u.plan?.s === s, ZONE[u.key]?.[s.id]); }
// vùng trúng đòn để vẽ vòng đỏ đón trước: [bán kính, cách thân mấy mét], không ghi khoảng cách là rơi ngay chỗ người chơi
const ZONE = { tho: { nhay: [1.5], dao: [1.8] }, moclinh: { re: [1.4] }, gau: { dam: [4.6, 2.6], troi: [5] }, nhendoc: { tha: [2.3] }, mocyeu: { dap: [3, 2.6] }, huyetho: { vo3: [2.1] }, bangtinh: { gai: [1.5] }, tuyetnhan: { nen: [2.9, 1.9], nem: [2.2] }, banggiaoboss: { lan: [4.4], goi: [1.7] }, dungnham: { nen: [2.7, 2], nem: [2.1], giap: [4.3, 0] }, hoanhayeu: { mua: [1.35] }, hoakylan: { van: [4.4], mua: [1.8] }, oanhon: { hoa: [1.45] }, cuongthi: { nhay: [1.6] }, quyvuong: { bo2: [3.7] }, phongdieu: { bo: [2], loc: [1.7] }, loithu: { goi: [1.5], tich: [4, 0] }, khoiloi: { nen: [2.9, 2.3] }, loilong: { vu: [1.9] }, ...ZONE7, ...ZONE8 };

export { begin as yeuCast }; // để phòng thử gọi thẳng một chiêu

// một nhịp của yêu thú đang giao chiến; trả về tốc độ di chuyển để nhân vật bước chân cho khớp
export function yeuStep(g, u, tgt, dist, spd, dt) { const sp = step(g, u, tgt, dist, spd, dt); after(g, u, sp, dt); return sp; }
function step(g, u, tgt, dist, spd, dt) {
  const K = YSK[u.key], st = u.state, face = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z); u.scd ||= {}; for (const k in u.scd) u.scd[k] -= dt; if (u.howlT > 0) { u.howlT -= dt; spd *= 1.25; } if (u.rage) spd *= 1.15; st.alert = 1; st.glow = (u.rage ? 1.1 : 0) + (u.howlT > 0 ? 0.8 : 0) + (u.elite ? 0.35 : 0);
  if (K.tick?.(g, u, tgt, dt)) { st.mode = 'idle'; return 0; }
  if (u.atkT >= 0 && u.act) {
    dt *= u.fast || 1; const a = u.act, s = a.s; u.atkT += dt; const p = u.atkT / u.atkDur; st.mode = 'atk'; st.k = s.a; st.p = p; a.sp = 0; u.openT = s.open && p > s.open ? 0.1 : 0; if (u.openT && !a.op) { a.op = 1; if ((u.boss || u.elite) && near(g, u.pos, 9)) g.text(u.root.position, 'Sơ hở!', 'link', u.h + 0.5, '#ffe08a'); }
    if (p < s.lock || (s.lock2 && p > s.lock2[0] && p < s.lock2[1])) u.yaw += angD(u.yaw, face) * Math.min(1, dt * (u.boss ? 5 : 7));
    s.tick?.(g, u, tgt, a, p, dt); while (u.act === a && a.ev < (s.ev?.length || 0) && p >= s.ev[a.ev][0]) s.ev[a.ev++][1](g, u, tgt, a);
    if (p >= 1 && (!u.act || u.act === a)) { u.atkT = -1; u.act = null; u.hop = 0; u.openT = 0; u.cd = rnd(...K.gap) * (u.elite ? 0.8 : 1) * (u.rage ? 0.6 : 1) * (u.howlT > 0 ? 0.7 : 1); } return a.sp || 0;
  }
  st.mode = 'idle'; u.act = null; u.hop = (u.hop || 0) * 0.8; u.openT = 0;
  if (u.boss && K.sk.some(s => s.id === 'bien') && !u.rage && u.hp < u.mhp * 0.5 && !(u.stunT > 0)) { u.rage = true; begin(g, u, K.sk.find(s => s.id === 'bien'), tgt); return 0; }
  // bầy sói: chỉ hai con lao vào một lúc, số còn lại vờn quanh
  let turn = true; if (K.pack && u.cd <= 0) { let n = 0; for (const o of g.units) if (o !== u && o.key === u.key && !o.dead && o.act && o.act.s.a !== 'hu') n++; turn = n < 2; }
  const can = s => s.w && dist >= s.min && dist <= s.max && !(u.scd[s.id] > 0) && (!s.ok || s.ok(u, g)), choose = () => { const L = K.sk.filter(can); if (!L.length) return null; let r = Math.random() * L.reduce((a, s) => a + s.w, 0); return L.find(s => (r -= s.w) <= 0) || L[0]; };
  // thân pháp vượt xa nó: thấy được chiêu nó định dùng trước khi nó lấy đà
  if (u.plan && ((u.plan.t += dt) > 1.1 || !can(u.plan.s))) u.plan = null;
  if (!u.plan && u.cd > 0.1 && u.cd < 0.6 && eye(u) >= 4) { const s = choose(); if (s) { u.plan = { s, t: 0 }; foresee(g, u, s, tgt); } }
  const diff = Math.abs(angD(u.yaw, face)); if (u.cd <= 0 && turn && diff < 0.7) { const s = u.plan?.s || choose(); if (s) { begin(g, u, s, tgt); st.mode = 'atk'; st.k = s.a; st.p = 0; return 0; } }
  let dx = tgt.pos.x - u.pos.x, dz = tgt.pos.z - u.pos.z, m = Math.hypot(dx, dz) || 1, v = 0, want = u.r + tgt.r + (K.want - 1); dx /= m; dz /= m; let yw = face;
  const wait = (u.cd > 0.15 || !turn) && !u.plan;
  if (K.pack && wait && dist < 7) { u.orb ||= Math.random() < 0.5 ? 1 : -1; if ((u.orbT = (u.orbT ?? rnd(2, 5)) - dt) < 0) { u.orbT = rnd(2, 5); u.orb *= -1; } const R = turn ? 3.4 : 5, k = cl((dist - R) / 1.5, -1, 1), X = dx * k + dz * u.orb, Z = dz * k - dx * u.orb, q = Math.hypot(X, Z) || 1; v = spd * 0.55; u.pos.x += X / q * v * dt; u.pos.z += Z / q * v * dt; yw = face + angD(face, Math.atan2(X, Z)) * 0.55; }
  else if (u.plan && u.cd > 0) v = 0; // đã định ra chiêu thì khựng lại, lời báo trước mới đúng
  else if (dist > want) { v = spd * (K.pack && dist > 7 ? 1.25 : 1); u.pos.x += dx * v * dt; u.pos.z += dz * v * dt; }
  else if (K.back && dist < K.back && u.cd > 0.2) { v = spd * 0.6; u.pos.x -= dx * v * dt; u.pos.z -= dz * v * dt; }
  u.yaw += angD(u.yaw, yw) * Math.min(1, dt * (u.boss ? 4 : 8)); return v;
}
