// Vân Kiếm Lục — bãi thử nhiệm vụ map 7, chỉ dùng cho trang thu-nhiemvu7.html: nối map7.js và nhiệm vụ vào game đang chạy, yêu thú thì mượn hình map 6.
// Khi map 7 đã ghép vào game chính thì bỏ tệp này, trang thử gọi thẳng startZone(6).
import * as THREE from 'three';
import { ZONES, MOBS } from './data.js';
import { QSET } from './quest2.js';
import { MapQuests } from './quest1.js';
import { S } from './state.js';
import { YSK } from './yeuchieu.js';
import { tm } from './map1.js';
import { mergeByMat } from './npc.js';
import { QS7 } from './quest7.js';
import { KIT7, prop7 } from './thuytrieu.js';
import { M7, buildMap7, field } from './map7.js';

function build(W) {
  const pal = ZONES[6].pal; W.clear(); W.mode = 'zone'; W.scene.userData.ray = 0.25; W.scene.userData.split = 0.25; W.palette(pal); W.sun.color.set(0xfff2da); const sk = W.skyMat.uniforms; sk.sunC.value.set(0xffe8c0); sk.sunK.value = 1.1; sk.cloudK.value = 1;
  const G = W.group = new THREE.Group(); W.scene.add(G); W.map = M7; W.pathB = null; W.lava = []; W.scene.fog.near = 55; W.scene.fog.far = 340; W.lit();
  const C = CanvasRenderingContext2D.prototype, f = C.fillText; C.fillText = function (s, ...a) { return f.call(this, s === undefined ? 'Vọng Hải Trấn' : s, ...a); }; buildMap7(W, G, pal, { decor: () => W.embers(G, 0xfff6d8, 3, 1.2, 80) }); C.fillText = f; // village.js chưa có tên trấn thứ bảy
  W.pavilion(G, pal); G.children.at(-1).position.y = field(0, 10); W.portal = W.circle(G, 0, 6, 0x9fe8ff); W.portal.position.y = field(0, 6) + 0.06; return G;
}
// nối bộ nhiệm vụ map 7 vào game đang chạy, không sửa tệp nào
export function sanThu(g) {
  const like = (k, o, n, look) => { MOBS[k] ||= { ...MOBS[o], n, look: { ...MOBS[o].look, ...look } }; YSK[k] ||= YSK[o]; }; like('cuada', 'khoiloi', 'Cua Đá', { body: 0xd88a5a, acc: 0x7a4a3a }); like('suadien', 'phongdieu', 'Sứa Điện', { body: 0x8ac8f0, acc: 0xc69bff }); like('nguyen', 'loithu', 'Ngư Nhân', { body: 0x3a8a8a, acc: 0x9affd8 }); like('haigiao', 'loilong', 'Hải Giao Vương', { body: 0x1f7a9a, acc: 0x9affe8 });
  ZONES[6] ||= { n: 'Thương Hải Long Cung', res: 'bang', weak: 'loi', lv: [60, 70], mobs: ['cuada', 'suadien', 'nguyen'], boss: 'haigiao', flora: 'sea', pal: { sky: 0x3f9fe6, fog: 0xbfe6f0, ground: 0xd8c898, ground2: 0x8fc47a, rock: 0x7f8a90, leaf: 0x5fc08a, trunk: 0x8a6a4a }, d: '' };
  QSET[6] ||= QS7; S.q7 ||= { i: 0, cur: null, n: 0, g: 0 };
  const P = MapQuests.prototype, gear = P.gear, find = P.find, use = P.use, dress = (Q, s) => { // vật mới của map 7: dựng trước, quest1.js thấy đã có thì thôi
    if (s?.t !== 'use' || !['luoi', 'hopnk'].includes(s.o) || Q.objs.length) return; s.p.forEach(([x, z], i) => { const m = new THREE.Group(), used = !!Q.cur.u?.includes(i); prop7(s.o, (geo, mt, a, b, c, k) => { const q = new THREE.Mesh(geo, mt); q.position.set(a, b, c); if (k) q.scale.set(...k); q.castShadow = true; m.add(q); return q; }, tm); mergeByMat(m); m.position.set(x, field(x, z), z); m.rotation.y = i * 1.3; m.visible = !(used && s.o === 'luoi'); g.world.group.add(m); Q.objs.push({ i, m, used, pos: m.position, D: { use: 1, n: s.on, btn: s.act } }); }); };
  P.gear = function (s, dt) { const K = KIT7[s?.t]; if (!K) { gear.call(this, s, dt); return dress(this, s); } if (this.kitS !== s) { this.kit?.end(); this.kit = new K(this, s); this.kitS = s; this.objs = this.kit.os; } this.kit.update(dt); };
  P.find = function () { const s = this.step(), p = this.g.player.pos; return KIT7[s?.t] ? this.kit && this.kitS === s ? this.kit.goalOf((x, z, l, o) => ({ x, z, l, ...o }), p) : null : find.call(this); };
  P.use = function (o) { const s = this.step(); use.call(this, o); if (s?.o === 'luoi' && o?.used) o.m.visible = false; };
  const wb = g.world.build.bind(g.world), gr = g.ground.bind(g); g.world.build = zi => zi === 6 ? build(g.world) : wb(zi); g.ground = (x, z) => g.mode === 'zone' && g.world.map === M7 ? field(x, z) + 0.6 * Math.min(1, Math.max(0, (4.9 - Math.hypot(x, z - 10)) / 0.7)) : gr(x, z);
}
