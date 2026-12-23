// Vân Kiếm Lục — rương giấu ở ngõ cụt của map mê cung: mỗi ngày mở được một lần
import * as THREE from 'three';
import { S, dayKey, saveLocal, emit } from './state.js';
import { gradMap } from './models.js';

const mat = c => new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap() });
export class Chests {
  constructor(g) { this.g = g; this.L = []; }
  enter() {
    this.L = []; const g = this.g, M = g.mode === 'zone' && g.world.map; if (!M?.chests) return;
    const wood = mat(0x8a3a24), gold = mat(0xf0bf4a), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    this.L = M.chests.map(([x, z], n) => { const i = n + (M.qs - 1) * 10; // mỗi map đếm riêng
      const o = new THREE.Group(), lid = new THREE.Group(), put = (p, geo, m, X, Y, Z) => { const k = new THREE.Mesh(geo, m); k.position.set(X, Y, Z); k.castShadow = true; p.add(k); };
      put(o, box(1.3, 0.6, 0.85), wood, 0, 0.3, 0); for (const s of [-0.5, 0.5]) put(o, box(0.12, 0.64, 0.9), gold, s, 0.31, 0);
      put(lid, new THREE.CylinderGeometry(0.43, 0.43, 1.3, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), wood, 0, 0, 0.42); put(lid, box(0.24, 0.28, 0.08), gold, 0, 0, 0.87); lid.position.set(0, 0.6, -0.42); o.add(lid);
      o.position.set(x, g.ground(x, z), z); o.rotation.y = Math.atan2(M.boss[0] - x, -100 - z); o.scale.setScalar(1.25); g.world.group.add(o); g.world.colliders.push({ x, z, r: 0.8 }); g.world.grid = null;
      return { i, o, lid, pos: o.position, D: { chest: i, use: 1, n: 'Rương bỏ quên', btn: 'Mở rương' } };
    });
  }
  used(i) { return S.chest?.d === dayKey() && S.chest.u.includes(i); }
  near(p) { return this.L.find(c => !this.used(c.i) && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 3.2) || null; }
  open(c) {
    if (!c || this.used(c.i)) return; const d = dayKey(); if (S.chest?.d !== d) S.chest = { d, u: [] }; S.chest.u.push(c.i);
    const silver = 300 + S.lv * 60, iron = 6 + Math.floor(S.lv / 3); S.silver += silver; S.iron += iron; S.stones += 15; S.potions += 1; saveLocal(); emit('equip');
    emit('loot', [{ txt: '15 Linh thạch', c: '#9fe8ff' }, { txt: `${silver} Bạc`, c: '#e8e8e8' }, { txt: `${iron} Tinh thiết`, c: '#c9d4dc' }, { txt: '1 Hồi Khí Đan', c: '#bfe6a0' }]); this.g.ring(c.pos, 0xffd76a, 3, 0.7);
  }
  update(dt) { const p = this.g.player?.pos; for (const c of this.L) { if (p) c.o.visible = Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 45; c.lid.rotation.x += ((this.used(c.i) ? -1.9 : 0) - c.lid.rotation.x) * Math.min(1, dt * 6); } }
}
