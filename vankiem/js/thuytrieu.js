// Vân Kiếm Lục — hai luật riêng của Thương Hải Long Cung: mò ngọc lúc triều rút, và xếp phiến đá thành kênh dẫn triều
import * as THREE from 'three';
import { emit } from './state.js';
import { sfx, vib } from './audio.js';
import { gradMap } from './models.js';
import { patch } from './look.js';
import { holdTide, freeTide } from './trieu.js';

const toon = (c, o = {}, be) => patch(new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o }), be ? { be } : {}); // be: vân bề mặt trong look.js, chỉ hiện ở bậc Vừa và Cao
const hot = (c, k = 1.3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), glass = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
const wipe = r => { r.removeFromParent(); r.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); };
const shoo = (g, c, r) => { for (const u of g.units) if (u.kind === 'mob' && !u.boss && !u.dead && Math.hypot(u.pos.x - c[0], u.pos.z - c[1]) < r) { u.dead = true; u.deadT = 1; u.silent = true; } };

// ---------- vật tương tác ----------
export function prop7(kind, add, tm) {
  if (kind === 'luoi') { const w = tm(0x8a5a3a), n = tm(0xe8d8a8), t = tm(0x4a8a5a), s = tm(0x7ab86a); for (const [x, z, a] of [[-1.1, 0.5, 0.25], [1.1, -0.4, -0.3]]) add(new THREE.CylinderGeometry(0.07, 0.1, 1.9, 6), w, x, 0.85, z).rotation.z = a; for (let i = -4; i <= 4; i++) { const a = add(new THREE.BoxGeometry(2.3, 0.045, 0.045), n, 0, 0.5 + Math.abs(i) * -0.05, i * 0.2), b = add(new THREE.BoxGeometry(0.045, 0.045, 1.8), n, i * 0.25, 0.52 - Math.abs(i) * 0.05, 0); a.rotation.y = 0.12; b.rotation.y = 0.12; } for (const [x, z, k] of [[-0.4, 0.15, 1], [0.45, -0.25, 0.8]]) { add(new THREE.SphereGeometry(0.34, 10, 7), t, x, 0.18, z, [k, 0.6 * k, 1.15 * k]); add(new THREE.SphereGeometry(0.13, 8, 6), s, x, 0.17, z + 0.48 * k); } return true; }
  if (kind === 'hopnk') { const w = tm(0x5a4634), b = tm(0xc8a04a), s = tm(0xf0e2bc), g = hot(0x7affd8); add(new THREE.BoxGeometry(1.15, 0.55, 0.8), w, 0, 0.27, 0); for (const x of [-0.42, 0.42]) add(new THREE.BoxGeometry(0.12, 0.6, 0.85), b, x, 0.28, 0); add(new THREE.BoxGeometry(0.62, 0.1, 0.46), s, 0, 0.62, 0).rotation.y = 0.3; add(new THREE.BoxGeometry(0.05, 0.12, 0.5), g, 0, 0.64, 0).rotation.y = 0.3; for (const [x, z] of [[0.7, 0.4], [-0.65, -0.35]]) add(new THREE.ConeGeometry(0.17, 0.3, 6), tm(0xe88a7a), x, 0.12, z); return true; }
  return false;
}

// ---------- mò ngọc: triều rút thì chạy ra nhặt, triều lên phải về kịp mỏm đá ----------
const SAFE = 4.6, SEG = 72, RIN = [0, 0.55, 3.2, 12];
export class Ebb {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.st = 'off'; this.T = 0; this.bag = 0; this.lost = 0; this.R = s.r || 18; this.W = SAFE; this.k = 1; this.L = []; this.os = []; const g = Q.g, [x, z] = s.at, y = g.ground(x, z), G = this.root = new THREE.Group(); g.scene.add(G);
    const m = this.rock = new THREE.Group(), st = toon(0xb8a890, {}, 'vua'), wd = toon(0x8a5a3a, {}, 'go'), rd = toon(0xd8453a); m.position.set(x, y, z); G.add(m); const add = (geo, mt, X, Y, Z, sc) => { const o = new THREE.Mesh(geo, mt); o.position.set(X, Y, Z); if (sc) o.scale.set(...sc); o.castShadow = true; m.add(o); return o; };
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; add(new THREE.IcosahedronGeometry(0.5, 0), st, Math.cos(a) * SAFE, 0.1, Math.sin(a) * SAFE, [1 + (i % 3) * 0.25, 0.6, 0.9]).rotation.y = i * 1.7; }
    add(new THREE.CylinderGeometry(0.62, 0.45, 0.6, 12, 1, true), toon(0xc89a5a, { side: THREE.DoubleSide }), 0, 0.3, 0); add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 12), wd, 0, 0.16, 0); add(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), wd, 0.95, 1.7, 0); this.flag = add(new THREE.PlaneGeometry(1.1, 0.65, 4, 1).translate(0.55, 0, 0), new THREE.MeshToonMaterial({ color: 0xd8453a, gradientMap: gradMap(), side: THREE.DoubleSide }), 0.98, 3, 0);
    this.heap = Array.from({ length: 9 }, (_, i) => { const o = add(new THREE.SphereGeometry(0.13, 10, 7), hot(s.gold ? 0xffd76a : 0xfff4ea, 1.1), Math.cos(i * 2.4) * 0.28 * (i ? 1 : 0), 0.3 + (i % 3) * 0.09, Math.sin(i * 2.4) * 0.28 * (i ? 1 : 0)); o.visible = false; return o; });
    this.halo = new THREE.Mesh(new THREE.RingGeometry(SAFE - 0.5, SAFE - 0.25, 48).rotateX(-Math.PI / 2), glass(0xffe08a, 0.7)); this.halo.position.y = 0.14; m.add(this.halo);
    const geo = this.geo = new THREE.BufferGeometry(), n = (SEG + 1) * 4, C = new Float32Array(n * 4), ix = [], col = [[1, 1, 1, 0.95], [0.72, 0.95, 1, 0.8], [0.2, 0.66, 0.8, 0.72], [0.1, 0.42, 0.66, 0.0]];
    for (let j = 0; j < 4; j++) for (let i = 0; i <= SEG; i++) { C.set(col[j], (j * (SEG + 1) + i) * 4); if (j < 3 && i < SEG) { const a = j * (SEG + 1) + i, b = a + SEG + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 4)); geo.setIndex(ix); this.sea = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.sea.frustumCulled = false; this.sea.renderOrder = 3; this.sea.visible = false; G.add(this.sea);
  }
  get calm() { return this.st !== 'off'; }
  get tide() { return 0.72 * Math.max(0, Math.min(1, 1 - (this.W - SAFE) / (this.R + 2 - SAFE))); } // không cho mặt biển chung phủ lên mỏm đá
  get left() { return this.st === 'low' ? this.T + (this.R - SAFE) / this.s.spd : this.st === 'back' ? Math.max(0, this.W - SAFE) / this.s.spd : 0; }
  re() { this.Q.goal = null; this.Q.T = 0; this.Q.path = null; }
  far(p) { return Math.hypot(p.x - this.s.at[0], p.z - this.s.at[1]); }
  // mỗi lần triều rút, trai há miệng ở chỗ mới; càng xa mỏm đá càng nhiều
  lay() {
    this.bare(); const g = this.Q.g, M = g.world.map, [X, Z] = this.s.at, n = this.s.c, a0 = Math.random() * 6.28; for (let i = 0; i < n; i++) { let x, z, d, k = 0; do { const a = a0 + (i + Math.random() * 0.7 - 0.35 + k * 0.13) / n * 6.283; d = 7.5 + Math.random() * (this.R - 9.5); x = X + Math.cos(a) * d; z = Z + Math.sin(a) * d; } while (++k < 30 && (!M.inside(x, z, 2) || g.world.near(x, z).some(c => Math.hypot(c.x - x, c.z - z) < c.r + 1.1) || this.L.some(o => Math.hypot(o.x - x, o.z - z) < 2.6))); if (k >= 30) continue;
      const v = d > this.R * 0.68 ? 2 : 1, m = new THREE.Group(), sh = toon(v > 1 ? 0xf0a07a : 0xb8a0c8), sc = v > 1 ? 1.3 : 1, half = () => new THREE.SphereGeometry(0.62, 12, 6, 0, 6.283, 0, 1.45).scale(1, 0.42, 0.85); m.position.set(x, g.ground(x, z) + 0.06, z); m.rotation.y = Math.atan2(X - x, Z - z); const lo = new THREE.Mesh(half().rotateX(Math.PI).translate(0, 0.26, 0), sh), lid = new THREE.Group(), up = new THREE.Mesh(half().translate(0, 0, 0.5), sh); lid.position.set(0, 0.28, -0.5); lid.rotation.x = -0.12; lid.add(up); const pl = []; for (let j = 0; j < v; j++) { const q = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 9), hot(this.s.gold ? 0xffd76a : 0xfff4ea, 1.25)); q.position.set((j - (v - 1) / 2) * 0.36, 0.38, 0.05); m.add(q); pl.push(q); }
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 2.6, 8, 1, true).translate(0, 1.5, 0), glass(v > 1 ? 0xffd070 : 0xe8f8ff, 0.32)); m.add(lo, lid, ray); m.scale.setScalar(sc); m.traverse(o => { if (o.isMesh && o !== ray) o.castShadow = true; }); this.root.add(m); this.L.push({ x, z, d, v, m, lid, ray, pl, t: 0 }); }
  }
  bare() { for (const o of this.L) wipe(o.m); this.L = []; }
  water(t) { // mép nước là một vòng siết dần về mỏm đá
    const g = this.Q.g, P = this.geo.attributes.position, [X, Z] = this.s.at; for (let i = 0; i <= SEG; i++) { const a = i / SEG * 6.283185, w = this.W + (this.W > SAFE + 0.6 ? Math.sin(a * 7 + t * 1.7) * 0.22 + Math.sin(a * 3 - t) * 0.2 : 0), c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 4; j++) { const r = j < 3 ? w + RIN[j] : Math.max(w + 6, this.R + RIN[3]), x = X + c * r, z = Z + s * r; P.setXYZ(j * (SEG + 1) + i, x, g.ground(x, z) + (j ? 0.34 + Math.sin(t * 2 + a * 5 + j) * 0.04 : 0.1), z); } } P.needsUpdate = true;
  }
  update(dt) {
    const g = this.Q.g, p = g.player, s = this.s, d = this.far(p.pos), near = !p.dead && d < this.R + (this.st === 'off' ? 0 : 9); this.halo.material.opacity = 0.5 + Math.sin(g.t * 4) * 0.25; this.flag.rotation.y = Math.sin(g.t * 2) * 0.35;
    if (!near) { if (this.st !== 'off') { if (this.bag) emit('toast', 'Bỏ dở nên ngọc trong giỏ trôi mất'); this.bag = 0; this.st = 'off'; this.W = SAFE; this.sea.visible = false; this.wash = null; this.bare(); freeTide(this); this.re(); } return; }
    if (this.st === 'off') { this.st = 'high'; this.T = 3; this.W = SAFE; this.sea.visible = true; holdTide(this); shoo(g, s.at, this.R + 14); emit('banner', { t: 'Chờ triều rút', s: 'Nước rút thì chạy ra nhặt, thấy bọt trắng thì về mỏm đá' }); this.re(); }
    this.T -= dt; const now = this.st;
    if (now === 'high') { if (this.T <= 0) { this.st = 'out'; this.lay(); sfx('whoosh'); this.re(); } }
    else if (now === 'out') { this.W += dt * 15; if (this.W >= this.R + 2) { this.W = this.R + 2; this.st = 'low'; this.T = s.dry * this.k; } }
    else if (now === 'low') { if (this.T <= 0) { this.st = 'back'; this.W = this.R + 1; sfx('roar', 0.5); emit('toast', 'Triều lên rồi, về mỏm đá!'); this.re(); } }
    else if (now === 'back') { this.W = Math.max(SAFE, this.W - s.spd * dt); if (d > this.W + 0.5 && d > SAFE && !this.wash) this.sweep(p); if (this.W <= SAFE) { this.st = 'high'; this.T = 2.4 * Math.max(0.6, this.k); this.bare(); this.re(); } }
    this.water(g.t);
    if (this.wash) { const w = this.wash, k = Math.min(1, (w.t += dt) / 0.7), e = k * k * (3 - 2 * k); p.pos.x = w.x + (s.at[0] + w.ux * 2.6 - w.x) * e; p.pos.z = w.z + (s.at[1] + w.uz * 2.6 - w.z) * e; p.invul = Math.max(p.invul, 0.2); if (Math.random() < 0.8) g.parts.emit(p.pos.x, p.pos.y + 0.5, p.pos.z, { n: 4, col: 0xffffff, col2: 0x8ad8f0, spd: 3, up: 3, life: 0.5, size: 0.3 }); if (k >= 1) { this.wash = null; this.re(); } return; }
    for (const o of this.L) { if (o.got) continue; const hit = !p.dead && Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < 1.9; o.t = Math.max(0, Math.min(0.45, o.t + (hit ? dt : -dt))); o.lid.rotation.x = -0.35 - o.t / 0.45 * 0.9 - Math.sin(g.t * 2 + o.d) * 0.1; o.ray.material.opacity = 0.26 + Math.sin(g.t * 3 + o.d) * 0.08;
      if (o.t >= 0.45) { o.got = 1; o.ray.visible = false; for (const q of o.pl) q.visible = false; this.bag += o.v; sfx('loot'); vib('hit'); g.text(p.root.position, `+${o.v} ${s.it}`, 'exp', 2.3); g.parts.emit(o.x, o.m.position.y + 0.5, o.z, { n: 14, col: s.gold ? 0xffd76a : 0xffffff, col2: 0x9fe8ff, spd: 2.6, up: 3, life: 0.6, size: 0.2 }); this.re(); } }
    if (this.bag && d < SAFE - 0.4) { const b = this.bag; this.bag = 0; this.sum = (this.sum || 0) + b; this.heap.forEach((o, i) => { o.visible = i < this.Q.cur.v + b; }); g.text(p.root.position, `Đã cất ${b}`, 'link', 2.6, '#ffe08a'); g.ring?.(p.pos, 0xffe08a, 3, 0.5); sfx('shieldBreak'); this.re(); this.Q.add(b); }
  }
  sweep(p) { const g = this.Q.g, [X, Z] = this.s.at, dx = p.pos.x - X, dz = p.pos.z - Z, l = Math.hypot(dx, dz) || 1, q = Math.round(p.mhp * 0.08); this.wash = { t: 0, x: p.pos.x, z: p.pos.z, ux: dx / l, uz: dz / l }; this.lost++; p.hp = Math.max(1, p.hp - q); g.text(p.root.position, this.bag ? `Mất ${this.bag} ${this.s.it}` : `Sóng đánh −${q}`, 'hurt', 2.4); this.bag = 0; emit('hurt'); sfx('slam'); vib('hurt'); g.shake = Math.max(g.shake, 0.5); this.re(); }
  // Auto: chọn con trai gần nhất mà còn kịp, hết giờ thì về
  goalOf(at, p) {
    const s = this.s, [X, Z] = s.at, home = () => at(X, Z, 'Mỏm đá', { hold: 2.4 }); if (this.st === 'off' || this.st === 'high' || this.bag + this.Q.cur.v >= s.n) return home(); let b = null, bs = 1e9;
    for (const o of this.L) if (!o.got) { const w = Math.hypot(o.x - p.x, o.z - p.z), T = this.st === 'back' ? (this.W - o.d) / s.spd : (this.st === 'low' ? this.T : s.dry * this.k) + (this.R + 1 - o.d) / s.spd; if (w / 5.4 + 1 > T) continue; const k = w / o.v; if (k < bs) { bs = k; b = o; } } return b ? at(b.x, b.z, 'Trai há miệng', { hold: 1.4 }) : home();
  }
  text() { return this.st === 'off' ? null : this.st === 'high' ? 'Chờ triều rút' : this.st === 'back' ? `Về mỏm đá! Giỏ có ${this.bag}` : `Giỏ có ${this.bag} ${this.s.it}`; }
  sub() { return `Đã cất ${this.Q.cur?.v || 0}/${this.s.n}` + (this.left > 0 ? `. Triều phủ hết sau ${Math.ceil(this.left)} giây` : ''); }
  end() { freeTide(this); wipe(this.root); }
}

// ---------- xếp kênh: xoay phiến đá cho kênh nối liền từ biển tới cửa ----------
const SP = 3.4, DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0], OPEN = { I: [0, 2], L: [0, 1], T: [0, 1, 3] }; // hướng 0 vào trong, 1 đông, 2 ra biển, 3 tây
const opens = (o, d, r = o.r) => OPEN[o.k].some(a => (a + r) % 4 === d);
export class Kenh {
  constructor(Q, s) {
    this.Q = Q; this.s = s; this.st = 'off'; this.T = 0; this.miss = 0; this.turns = 0; this.cd = 0; this.os = []; this.C = []; this.tide = 0; this.root = new THREE.Group(); Q.g.scene.add(this.root); this.lay();
  }
  get calm() { return this.st !== 'off'; }
  re() { this.Q.goal = null; this.Q.T = 0; this.Q.path = null; }
  spot(i, j) { return [this.s.at[0] + (i - (this.w - 1) / 2) * SP, this.s.at[1] + ((this.h - 1) / 2 - j) * SP]; }
  lay(sz) {
    const s = this.s, g = this.Q.g; for (const o of this.C) wipe(o.m); if (this.ends) wipe(this.ends); [this.w, this.h] = sz || s.sz[Math.min(s.sz.length - 1, this.Q.cur?.v || 0)]; const w = this.w, h = this.h, rnd = n => Math.floor(Math.random() * n), G = Array.from({ length: h }, () => Array(w).fill(null));
    this.a = rnd(w); let x = this.a, from = 2; for (let j = 0; j < h; j++) { let to = rnd(w); if (j < h - 1 && to === x && w > 1 && Math.random() < 0.6) to = (x + 1 + rnd(w - 1)) % w; while (x !== to) { const d = to > x ? 1 : 3; G[j][x] = [from, d]; x += DX[d]; from = (d + 2) % 4; } G[j][x] = [from, 0]; from = 2; } this.b = x; // đường đúng: đi ngang trong hàng rồi tiến lên hàng trên
    this.C = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = G[j][i], k = q ? ((q[0] + q[1]) % 2 ? 'L' : 'I') : ['I', 'L', 'L', 'T'][rnd(4)], o = { i, j, k, r: rnd(4), want: -1 }; if (q) for (let r = 0; r < 4; r++) if (opens(o, q[0], r) && opens(o, q[1], r)) { o.want = r; break; } this.C.push(o); }
    let n = 0; do { for (const o of this.C) o.r = rnd(4); this.flow(); } while (++n < 40 && (this.ok || this.C.filter(o => this.bad(o)).length < Math.min(4, w + h - 3))); if (this.ok) { this.C.find(o => o.i === this.a && !o.j).r++; this.flow(); }
    for (const o of this.C) { const [X, Z] = this.spot(o.i, o.j); this.mesh(o, X, g.ground(X, Z), Z); } this.gates(); this.os = this.C.map(o => o.o); if (this.Q.kit === this) this.Q.objs = this.os; this.T = this.s.sec; this.fl = 0;
  }
  bad(o) { return o.want >= 0 && (o.k === 'I' ? (o.r - o.want) % 2 !== 0 : (o.r - o.want) % 4 !== 0); }
  mesh(o, x, y, z) {
    const m = o.m = new THREE.Group(), slab = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.62, 0.22, 8).rotateY(Math.PI / 8), toon((o.i + o.j) % 2 ? 0xb9c4c0 : 0xa6b4b4, {}, 'vua')); slab.position.y = 0.02; slab.receiveShadow = true; const t = o.t = new THREE.Group(); t.position.y = 0.14; o.w = new THREE.MeshBasicMaterial({ color: 0x33505c }); const rim = toon(0x6a7a80);
    for (const a of OPEN[o.k]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 1.5), o.w), g = new THREE.Group(); c.position.set(0, 0.02, -0.72); g.add(c); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.05), rim); e.position.set(s * 0.45, 0.05, -0.93); g.add(e); } g.rotation.y = -a * Math.PI / 2; t.add(g); } const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 14), o.w); hub.position.y = 0.025; t.add(hub);
    o.ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.68, 32).rotateX(-Math.PI / 2), glass(0xffe08a, 0.9)); o.ring.position.y = 0.17; o.ring.visible = false; m.add(slab, t, o.ring); m.position.set(x, y, z); t.rotation.y = o.vr = -o.r * Math.PI / 2; this.root.add(m); o.o = { i: o.j * this.w + o.i, m, used: false, pos: m.position, D: { use: 1, n: 'Phiến kênh', btn: 'Xoay' }, on: () => this.turn(o) };
  }
  gates() { // đầu biển và cửa nhận nước
    const g = this.Q.g, E = this.ends = new THREE.Group(); this.root.add(E); const put = (i, j, f) => { const [x, z] = this.spot(i, j), m = new THREE.Group(); m.position.set(x, g.ground(x, z), z); E.add(m); f((geo, mt, X, Y, Z) => { const o = new THREE.Mesh(geo, mt); o.position.set(X, Y, Z); o.castShadow = true; m.add(o); return o; }); }, st = toon(0x8a98a0, {}, 'da'), blue = hot(0x3ac0f0, 1.2);
    put(this.a, -0.95, add => { add(new THREE.CylinderGeometry(1.05, 1.2, 0.3, 14), st, 0, 0.08, 0); add(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 14), blue, 0, 0.24, 0); add(new THREE.BoxGeometry(0.74, 0.08, 1.3), blue, 0, 0.17, -1.05); });
    put(this.b, this.h - 0.02, add => { this.lamp = new THREE.MeshBasicMaterial({ color: 0x4a5a64 }); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.5, 2.6, 0.5), st, s * 1.15, 1.2, 0); add(new THREE.ConeGeometry(0.42, 0.5, 4), toon(0xd8a84a), s * 1.15, 2.75, 0); } add(new THREE.BoxGeometry(2.9, 0.4, 0.5), st, 0, 2.3, 0); add(new THREE.OctahedronGeometry(0.4, 0), this.lamp, 0, 3, 0); add(new THREE.BoxGeometry(0.74, 0.06, 1.1), this.lamp, 0, 0.12, 0.5); });
  }
  at(i, j) { return i < 0 || j < 0 || i >= this.w || j >= this.h ? null : this.C[j * this.w + i]; }
  // nước chạy từ đầu biển qua các phiến có miệng kênh khớp nhau
  flow() { for (const o of this.C) o.n = 0; this.ok = false; const f = this.at(this.a, 0); if (!opens(f, 2)) return; f.n = 1; const Q = [f]; for (let q = 0; q < Q.length; q++) { const o = Q[q]; if (o.i === this.b && o.j === this.h - 1 && opens(o, 0)) { this.ok = true; this.len = o.n; } for (let d = 0; d < 4; d++) if (opens(o, d)) { const u = this.at(o.i + DX[d], o.j - DZ[d]); if (u && !u.n && opens(u, (d + 2) % 4)) { u.n = o.n + 1; Q.push(u); } } } }
  turn(o) { if (this.cd > 0 || this.st !== 'set') return; this.cd = 0.22; o.r = (o.r + 1) % 4; o.vt = 1; this.turns++; const n = this.C.filter(c => c.n).length; this.flow(); sfx('tick'); vib('hit'); if (this.C.filter(c => c.n).length > n) sfx('hop'); if (this.ok) { this.st = 'run'; this.fl = 0; for (const c of this.C) c.o.used = true; sfx('whoosh'); } this.re(); }
  update(dt) {
    const g = this.Q.g, p = g.player, s = this.s, near = !p.dead && Math.hypot(p.pos.x - s.at[0], p.pos.z - s.at[1]) < (this.st === 'off' ? 11 : 17); this.cd -= dt;
    if (!near && this.st !== 'run' && this.st !== 'off') { this.st = 'off'; freeTide(this); } if (near && this.st === 'off') { this.st = 'set'; holdTide(this); shoo(g, s.at, 26); emit('toast', 'Xoay phiến đá cho kênh nối liền từ biển tới cửa'); this.re(); }
    let c = null, cd = 2.6; for (const o of this.C) { const d = Math.hypot(o.o.pos.x - p.pos.x, o.o.pos.z - p.pos.z); o.o.d = d; if (d < cd) { cd = d; c = o; } const to = -o.r * Math.PI / 2, df = Math.atan2(Math.sin(to - o.vr), Math.cos(to - o.vr)); o.vr += df * Math.min(1, dt * 14); o.t.rotation.y = o.vr; o.w.color.lerp(COL[!o.n ? 0 : this.st === 'run' && o.n <= this.fl ? 2 : 1], Math.min(1, dt * 8)); }
    this.os.sort((a, b) => a.d - b.d); for (const o of this.C) o.ring.visible = o === c && this.st === 'set'; // nút bấm luôn trúng phiến gần nhất
    if (this.st === 'set') { this.tide = Math.max(0, 1 - this.T / 6) * 0.9; if ((this.T -= dt) <= 0) this.surge(p); }
    else if (this.st === 'run') { this.tide = 1; this.fl += dt * 9; if (this.fl > this.len) this.lamp.color.set(0x5ae0ff); if (this.fl > this.len + 7) this.pass(); }
  }
  surge(p) { // hết giờ mà kênh chưa thông: triều xô lệch hai phiến chưa có nước
    const g = this.Q.g, D = this.C.filter(o => !o.n && o.want >= 0 && !this.bad(o)), E = this.C.filter(o => !o.n && !D.includes(o)); this.miss++; this.T = this.s.sec; for (let i = 0; i < 2; i++) { const L = D.length ? D : E; if (L.length) L.splice(Math.random() * L.length | 0, 1)[0].r++; } for (const o of this.C) o.r %= 4; this.flow(); if (this.ok) { this.st = 'run'; this.fl = 0; for (const c of this.C) c.o.used = true; } p.slowT = Math.max(p.slowT, 1); g.shake = Math.max(g.shake, 0.35); sfx('slam'); emit('toast', 'Triều tràn qua, xô lệch hai phiến đá'); for (const o of this.C) g.parts.emit(o.o.pos.x, o.o.pos.y + 0.3, o.o.pos.z, { n: 7, col: 0xffffff, col2: 0x7ad0f0, spd: 3, up: 3, life: 0.7, size: 0.3 }); this.re();
  }
  pass() {
    const g = this.Q.g, s = this.s, last = this.Q.cur.v + 1 >= s.n, [x, z] = this.spot(this.b, this.h); this.won = 1; this.wins = (this.wins || 0) + 1; g.ring?.({ x, y: g.ground(x, z), z }, 0x5ae0ff, 7, 0.9); g.parts.emit(x, g.ground(x, z) + 1.5, z, { n: 50, col: 0x5ae0ff, col2: 0xffffff, spd: 6, up: 5, life: 1, size: 0.35 }); sfx('shieldBreak'); g.shake = Math.max(g.shake, 0.3);
    if (last && s.g !== undefined) { const q = this.Q.st; q.g = Math.max(q.g || 0, s.g + 1); emit('banner', { t: ['Đường cát đã lộ', 'Cửa động đã mở', 'Long Cung đã mở'][s.g], s: ['Tàu Ma nằm ở cuối đường', 'Màn nước trước động vừa tan', 'Ngọc theo dòng nước vào điện'][s.g] }); }
    this.st = 'off'; freeTide(this); const v = this.Q.cur; this.Q.add(1); if (this.Q.cur === v && !last) { this.lay(); this.re(); }
  }
  goalOf(at) { if (this.st === 'off') return at(...this.s.at, 'Bãi kênh', { hold: 4 }); const o = this.C.filter(o => this.bad(o)).sort((a, b) => a.j - b.j || a.o.d - b.o.d)[0]; return o && this.st === 'set' ? at(o.o.pos.x, o.o.pos.z, 'Phiến kênh', { use: o.o }) : at(...this.s.at, 'Bãi kênh', { hold: 6 }); }
  text() { return this.st === 'off' ? null : this.st === 'run' ? 'Nước đang chảy vào' : `Triều tới sau ${Math.ceil(this.T)} giây`; }
  sub() { return `Kênh ${Math.min(this.s.n, (this.Q.cur?.v || 0) + 1)}/${this.s.n}. Nối từ biển tới cửa`; }
  end() { freeTide(this); wipe(this.root); }
}
const COL = [new THREE.Color(0x33505c), new THREE.Color(0x3ab4e4), new THREE.Color(0xa8f4ff)];
export const KIT7 = { ebb: Ebb, kenh: Kenh };
