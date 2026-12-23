// Vân Kiếm Lục — bãi thử nhiệm vụ map 7, chỉ dùng cho trang thu-nhiemvu7.html: bãi biển dựng tạm và yêu thú thế chỗ.
// Khi map7.js và yêu thú thật đã ghép vào game thì bỏ tệp này, trang thử chuyển sang startZone(6) thật.
import * as THREE from 'three';
import { ZONES, MOBS } from './data.js';
import { QSET } from './quest2.js';
import { MapQuests } from './quest1.js';
import { S } from './state.js';
import { YSK } from './yeuchieu.js';
import { V, mix, sm, fbm, tm } from './map1.js';
import { buildVillage } from './village.js';
import { buildNpcs, mergeByMat } from './npc.js';
import { place7, SET7, openN7 } from './quest7.js';
import { KIT7, prop7 } from './thuytrieu.js';
import { TIDE, tickTide } from './trieu.js';

export const PLACES = [['bencang', 'Bến Cảng', -56, -38, 20, 1.2], ['langchai', 'Làng Chài', 56, -36, 20, 1.2], ['haidang', 'Hải Đăng', 66, -94, 18, 1.6], ['bairan', 'Bãi Rạn', 0, -82, 24, 0], ['tauma', 'Tàu Ma', -62, -102, 18, 0.4], ['rungsanho', 'Rừng San Hô', -50, -160, 23, 0], ['thuytrieu', 'Thủy Triều Động', 52, -156, 16, 1], ['longcung', 'Long Cung', 0, -220, 30, 0.6]].map(([id, n, x, z, r, h]) => ({ id, n, x, z, r: r * 0.7, R: r, h, d: 'Bãi thử dựng tạm' }));
const FLAT = [...PLACES, { x: 0, z: 4, R: 36, h: 1.4 }, { x: 0, z: -162, R: 14, h: 1.2 }];
const field = (x, z) => { let y = -0.55 + (fbm(x * 0.06 + 3, z * 0.06) - 0.5) * 0.5; for (const p of FLAT) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.R + 7) y = mix(y, p.h, sm(p.R + 7, p.R - 1, d)); } return y; };
const water = () => mix(-1.5, 0.12, TIDE.k), edge = (x, z) => Math.max(Math.abs(x) - 92, z - 38, -252 - z);
const M7T = {
  openN: openN7, boss: [0, -220], sun: [3, 1.25], walls: false, qs: 6, q1: true, nav: [-93, -252, 125, 194], places: PLACES,
  inside: (x, z, pad = 0) => edge(x, z) < -Math.max(0, pad) * 0.3, clamp(p) { p.x = Math.max(-91, Math.min(91, p.x)); p.z = Math.max(-251, Math.min(37, p.z)); },
  ok: (x, z) => edge(x, z) < -4 && Math.hypot(x, z - 4) > 34, mob: () => Math.random() * 3 | 0, depth: z => Math.min(1, Math.max(0, -z / 220)), wet: (x, z) => field(x, z) < water() - 0.25,
};
function build(world) {
  world.clear(); world.mode = 'zone'; const Z = ZONES[6], G = world.group = new THREE.Group(); world.scene.add(G); world.scene.userData.ray = 0.2; world.scene.userData.split = 0.25; world.palette(Z.pal); world.map = M7T; world.lava = []; world.sun.color.set(0xfff0d8); world.lit(); world.skyMat.uniforms.sunK.value = 1; world.skyMat.uniforms.cloudK.value = 1; world.scene.fog.near = 60; world.scene.fog.far = 300; const C = world.colliders;
  const g = new THREE.PlaneGeometry(300, 400, 200, 266).rotateX(-Math.PI / 2).translate(0, 0, -107), P = g.attributes.position, A = new Float32Array(P.count * 3), a = new THREE.Color(0xdcc8a0), b = new THREE.Color(0xb09a78), w = new THREE.Color(0x8fc47a), t = new THREE.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), e = edge(x, z), y = field(x, z) - Math.max(0, e) * 0.25; P.setY(i, y); t.copy(b).lerp(a, sm(-0.8, 0.5, y)).lerp(w, sm(0.9, 1.35, y) * 0.75).multiplyScalar(0.92 + fbm(x * 0.2, z * 0.2) * 0.16); A.set([t.r, t.g, t.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(A, 3)); g.computeVertexNormals(); const land = new THREE.Mesh(g, tm(0xffffff, { vertexColors: true }, { ground: true })); land.receiveShadow = true; G.add(land);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, 0, -107), new THREE.MeshBasicMaterial({ color: 0x3aa6c8, transparent: true, opacity: 0.68, depthWrite: false })); sea.renderOrder = 2; G.add(sea); world.anim.push({ o: sea, f: (o, t, dt) => { tickTide(dt); o.position.y = water() + Math.sin(t * 1.3) * 0.03; } });
  buildVillage(world, G, 'bamboo', () => 1.4, tm);
  const add = (p, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; }, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (x, y, h, n = 10) => new THREE.CylinderGeometry(x, y, h, n), wd = tm(0x8a5a3a), dk = tm(0x4a3a34), pale = tm(0xf0ece0), red = tm(0xd8453a), gold = tm(0xe8b84a), st = tm(0x9aa8ac), site = (id, x, z) => { const p = PLACES.find(q => q.id === id), o = new THREE.Group(); o.position.set(p.x + x, field(p.x + x, p.z + z), p.z + z); G.add(o); return o; };
  { const o = site('bencang', 0, -15); add(o, box(5, 0.3, 14), wd, 0, 0.5, 0); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(o, cyl(0.18, 0.2, 2.4, 6), dk, s * 2.4, 0.2, -6 + i * 4); mergeByMat(o); }
  for (const [x, z] of [[-10, -4], [9, -8], [12, 4]]) { const o = site('langchai', x, z); add(o, box(4.4, 2.4, 3.6), wd, 0, 1.2, 0); add(o, new THREE.ConeGeometry(3.7, 2, 4), tm(0xc8a05a), 0, 3.3, 0, 0, Math.PI / 4); mergeByMat(o); C.push({ x: o.position.x, z: o.position.z, r: 2.6 }); }
  { const o = site('haidang', 5, -6); add(o, cyl(1.7, 2.6, 11, 14), pale, 0, 5.4, 0); for (const y of [3, 7]) add(o, cyl(2.05, 2.2, 1.3, 14), red, 0, y, 0); add(o, cyl(1.5, 1.5, 1.8, 10), new THREE.MeshBasicMaterial({ color: 0xffe8a0 }), 0, 11.8, 0); add(o, new THREE.ConeGeometry(2.3, 1.8, 10), red, 0, 13.6, 0); mergeByMat(o); C.push({ x: 71, z: -100, r: 3 }); }
  { const o = site('tauma', 0, -4); add(o, box(4.6, 3, 13), dk, 0, 1, 0, 0.04, 0, 0.16); add(o, box(3, 2.4, 3.4), wd, 0.3, 3, 4.6, 0, 0, 0.16); add(o, cyl(0.2, 0.3, 10, 7), wd, -0.8, 6, -1, 0, 0, 0.22); add(o, box(5, 3.4, 0.08), tm(0x8ab8b0), -1.2, 7, -0.9, 0, 0, 0.22); mergeByMat(o); for (let i = -2; i <= 2; i++) C.push({ x: -62, z: -106 + i * 2.6, r: 2.5 }); }
  { const o = site('rungsanho', 0, 0); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 21.5 + (i % 4), c = [0xff7a7a, 0xffb070, 0xd87ad8, 0x70c8c0][i % 4]; for (let j = 0; j < 4; j++) add(o, cyl(0.1, 0.24, 2 + (i % 3) * 0.6, 6), tm(c), Math.cos(a) * r + Math.sin(j * 1.6) * 0.4, 0.9, Math.sin(a) * r + Math.cos(j * 1.6) * 0.4, Math.cos(j * 1.6) * 0.4, 0, -Math.sin(j * 1.6) * 0.4); } mergeByMat(o); }
  { const o = site('thuytrieu', 0, -11); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; add(o, new THREE.IcosahedronGeometry(2.6, 0), st, Math.cos(a) * 7, Math.sin(a) * 6, 0, i, i, 0); } add(o, new THREE.CircleGeometry(6, 20), new THREE.MeshBasicMaterial({ color: 0x0c2434 }), 0, 0.6, -0.8); mergeByMat(o); for (let i = -3; i <= 3; i++) C.push({ x: 52 + i * 2.4, z: -167, r: 1.7 }); }
  { const o = site('longcung', 0, -24); add(o, box(20, 1.4, 7), st, 0, 0.5, 0); add(o, box(15, 5, 4), tm(0x3a8ab8), 0, 3.6, -0.6); for (let i = 0; i < 6; i++) add(o, cyl(0.4, 0.45, 5.4, 9), red, -7.5 + i * 3, 3.6, 2.2); add(o, new THREE.ConeGeometry(12.5, 4, 4), tm(0x2a6a9a), 0, 8, 0, 0, Math.PI / 4).scale.z = 0.5; add(o, new THREE.SphereGeometry(0.8, 14, 10), gold, 0, 10.6, 0); mergeByMat(o); for (let i = -4; i <= 4; i++) C.push({ x: i * 2.4, z: -243, r: 2.4 }); }
  buildNpcs(world, G, field); world.portal = null; return G;
}
// nối bộ nhiệm vụ map 7 vào game đang chạy, không sửa tệp nào
export function sanThu(g) {
  const like = (k, o, n, look) => { MOBS[k] ||= { ...MOBS[o], n, look: { ...MOBS[o].look, ...look } }; YSK[k] ||= YSK[o]; }; like('cuada', 'khoiloi', 'Cua Đá', { body: 0xd88a5a, acc: 0x7a4a3a }); like('suadien', 'phongdieu', 'Sứa Điện', { body: 0x8ac8f0, acc: 0xc69bff }); like('nguyen', 'loithu', 'Ngư Nhân', { body: 0x3a8a8a, acc: 0x9affd8 }); like('haigiao', 'loilong', 'Hải Giao Vương', { body: 0x1f7a9a, acc: 0x9affe8 });
  ZONES[6] ||= { n: 'Thương Hải Long Cung', res: 'bang', weak: 'loi', lv: [60, 70], mobs: ['cuada', 'suadien', 'nguyen'], boss: 'haigiao', flora: 'cloud', pal: { sky: 0x3f9ae0, fog: 0xc4e6f4, ground: 0xf2d9a4, ground2: 0xc9a878, rock: 0x9aa8ac, leaf: 0x5aa86a, trunk: 0x8a5a3a }, d: '' };
  place7(PLACES); QSET[6] = SET7(PLACES); S.q7 ||= { i: 0, cur: null, n: 0, g: 0 };
  const P = MapQuests.prototype, gear = P.gear, find = P.find, use = P.use, dress = (Q, s) => { // vật mới của map 7: dựng trước, quest1.js thấy đã có thì thôi
    if (s?.t !== 'use' || !['luoi', 'hopnk'].includes(s.o) || Q.objs.length) return; s.p.forEach(([x, z], i) => { const m = new THREE.Group(), used = !!Q.cur.u?.includes(i); prop7(s.o, (geo, mt, a, b, c, k) => { const q = new THREE.Mesh(geo, mt); q.position.set(a, b, c); if (k) q.scale.set(...k); q.castShadow = true; m.add(q); return q; }, tm); mergeByMat(m); m.position.set(x, field(x, z), z); m.rotation.y = i * 1.3; m.visible = !(used && s.o === 'luoi'); g.world.group.add(m); Q.objs.push({ i, m, used, pos: m.position, D: { use: 1, n: s.on, btn: s.act } }); }); };
  P.gear = function (s, dt) { const K = KIT7[s?.t]; if (!K) { gear.call(this, s, dt); return dress(this, s); } if (this.kitS !== s) { this.kit?.end(); this.kit = new K(this, s); this.kitS = s; this.objs = this.kit.os; } this.kit.update(dt); };
  P.find = function () { const s = this.step(), p = this.g.player.pos; return KIT7[s?.t] ? this.kit && this.kitS === s ? this.kit.goalOf((x, z, l, o) => ({ x, z, l, ...o }), p) : null : find.call(this); };
  P.use = function (o) { const s = this.step(); use.call(this, o); if (s?.o === 'luoi' && o?.used) o.m.visible = false; };
  const wb = g.world.build.bind(g.world), gr = g.ground.bind(g); g.world.build = zi => zi === 6 ? build(g.world) : wb(zi); g.ground = (x, z) => g.mode === 'zone' && g.world.map === M7T ? field(x, z) : gr(x, z);
}
