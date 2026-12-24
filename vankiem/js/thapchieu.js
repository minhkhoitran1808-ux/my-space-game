// Vân Kiếm Lục — Trấn Yêu Tháp: mục tiêu từng loại tầng (OBJ) và dị biến (MUT)
// OBJ[k] = { own, start(g,T), update(g,T,dt) -> true|false|undefined, end(g,T), hud(g,T) -> { t, v, m }, auto(g,T,u,dt) -> Vector3|null|undefined }
//   own: true thì tự gọi yêu thú (g.towerSpawn), không dùng các đợt của game.js. Dữ liệu tạm để trong T.data.
// MUT[k] = { n, d, c, start, update, mob(g,u), end }. mob gọi khi một yêu thú vừa ra đời.
// Bẫy tính theo phần trăm máu tối đa của người chơi (xem BAY), không theo công yêu thú.
import * as THREE from 'three';
import { MOBS } from './data.js';
import { sigilMesh, shieldMat, glowMat, warnDisc } from './fxlib.js';
import { sfx } from './audio.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cl = (v, a, b) => Math.min(b, Math.max(a, v));
const pick = L => L[Math.floor(Math.random() * L.length)];
const flat = (x, z) => { const l = Math.hypot(x, z) || 1; return new V3(x / l, 0, z / l); };

export const BAY = {
  hit: 0.1,                                             // một cú trúng bẫy mất ngần này máu tối đa
  giu: { r: 4.8, need: 42, tranh: 0.75, moi: 6.5 },      // bán kính trận nhãn, số giây phải giữ, tốc độ khi có yêu thú tranh, nhịp gọi thêm
  ho: { dot: 5, gian: 14, can: 1.1, canTA: 2.2, nhip: 1.4, r: 1.3 }, // số đợt, giây giữa hai đợt, linh thạch mất mỗi nhát (trên 100), nhịp chém
  san: { tru: 5, r: 8.5, gan: 2.3, nap: 1.5, set: 2.5, tia: 6.5 }, // số lôi trụ, khoảng cách tới tâm, tầm dẫn lôi, giây nạp, nhịp sét đuổi, nhịp tia quét
  tinhanh: { hp: 4.5, hp0: 8, nua: 0.5, cho: 25, nhip: 7 },              // nhân máu so với tinh anh thường (hp0 cho khu đầu); con thứ hai ra khi con đầu còn nửa máu hoặc sau ngần này giây; nhịp dùng ấn
  chuong: 10, chuongMat: 0.03,                          // Chướng Khí: bán kính còn sạch, máu mất mỗi giây khi đứng ngoài
};

// ---------- đồ nghề chung ----------
const ended = (g, T) => g.tower !== T || T.over;
/** kẻ ra đòn vô hình cho bẫy: công luôn bằng k lần máu tối đa của người chơi sau khi trừ phòng ngự. Tầng xong thì bẫy còn sót không làm đau ai */
function bay(g, T, k = 1) {
  return (T.data.bay ||= {})[k] ||= {
    kind: 'bay', name: 'Bẫy tháp', lv: T.F.lv, fast: 1, r: 0, pos: new V3(), D: { look: {} },
    get team() { return ended(g, T) ? 0 : 1; },
    get atk() { const p = g.player, K = 120 + 12 * T.F.lv; return !p || ended(g, T) ? 0 : p.mhp * k * (T.data.bayK || 1) * (K + p.st.def) / K; },
  };
}
/** vòng đỏ rồi sét đánh. o: r, delay, k (phần máu mất), col, hit(p), no: hàm vẽ thay tia sét */
function strike(g, T, x, z, o = {}) {
  const c = g.caster; g.caster = null;
  g.telegraph(x, z, o.r ?? 2.3, o.delay ?? 1.1, t => {
    if (ended(g, T)) return; const p = g.player, B = bay(g, T);
    if (o.no) o.no(t); else g.lightning({ x: t.x, y: 0, z: t.z }, o.col ?? 0xe0d0ff);
    g.ring(t, o.col ?? 0xb48aff, t.r, 0.4);
    if (p && !p.dead && d2(p.pos, t) < t.r + p.r * 0.5) { const d = g.damage(B, p, o.k ?? BAY.hit); if (d > 0 && !p.dead) o.hit?.(p, t); }
  });
  g.caster = c;
}
const lead = (p, k) => { const s = Math.min(6.2, p.spd || 0) * k; return cap({ x: p.pos.x + Math.sin(p.yaw) * s, z: p.pos.z + Math.cos(p.yaw) * s }, 15); };
const cap = (q, r) => { const l = Math.hypot(q.x, q.z); return l > r ? { x: q.x * r / l, z: q.z * r / l } : q; };
const mobs = g => g.units.filter(u => u.kind === 'mob' && !u.dead);
/** thêm vật vào cảnh, ghi sổ để dọn trong end */
const put = (g, T, o) => { g.scene.add(o); (T.data.vat ||= []).push(o); return o; };
function drop(g, T, o) {
  const L = T.data.vat, i = L ? L.indexOf(o) : -1; if (i < 0) return; L.splice(i, 1); g.scene.remove(o);
  if (o.userData.free) return o.userData.free();
  o.traverse(m => { if (m.isInstancedMesh) m.dispose(); if (m.material && !m.material.__chung) m.material.dispose(); });
}
const sweep = (g, T) => { for (const o of (T.data.vat || []).slice()) drop(g, T, o); };
// hình và vật liệu dùng chung cả ván, chỉ dựng một lần
const kho = {}, once = (k, f) => kho[k] ||= f();
const chung = (k, f) => once(k, () => { const m = f(); m.__chung = true; return m; });
const beam = (g, T, col) => { const m = put(g, T, new THREE.Mesh(once('beam', () => { const q = new THREE.CylinderGeometry(0.22, 0.5, 14, 10, 1, true); q.translate(0, 7, 0); return q; }), glowMat(col, 1.2, 0.24))); return m; };
const say = (g, u, t, col = '#ffe08a') => g.text((u.root || u).position || u, t, 'react', (u.h || 1.5) + 0.8, col);

// ---------- Auto ----------
// Lấy nước đi của Auto thường (đánh, dùng chiêu, uống thuốc, né) rồi mới bẻ lái theo mục tiêu. T.data.re chặn gọi vòng.
// voi(g,T,u) trả true thì đang vội: chỉ né, dùng chiêu và chạy, không dừng lại chém thường.
const auto = (f, voi) => (g, T, u, dt) => {
  const D = T.data; if (D.re) return undefined;
  let v; const a0 = u.atkT; D.re = true; try { v = g.heroAI(u, 0); } finally { D.re = false; }
  if (u.dodgeT >= 0.299 && T.data.c) lui(g, T, u);
  if (u.dodgeT > 0 || u.castT > 0) return null;
  if (voi?.(g, T, u) && a0 < 0 && u.atkT === 0) u.atkT = -1;
  if (!mobs(g).length) v = null; // hết yêu thú thì Auto thường đi lang thang, bỏ
  if (f) v = f(g, T, u, v, dt);
  return lanh(g, T, u, v);
};
/** đang giữ trận nhãn mà phải lướt: chọn hướng lướt xong vẫn ở trong vòng và không rơi vào vòng đỏ nào */
function lui(g, T, u) {
  let best = null, bd = 1e9;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU, q = { x: u.pos.x + Math.sin(a) * 6.4, z: u.pos.z + Math.cos(a) * 6.4 }, d = d2(q, T.data.c) + (g.teles.some(t => d2(q, t) < t.r + 0.4) ? 6 : 0);
    if (d < bd) { bd = d; best = a; }
  }
  u.dodgeDir.set(Math.sin(best), 0, Math.cos(best)); u.yaw = best;
}
/** bước ra khỏi vòng bẫy đang chờ, không tự đi vào vòng đỏ hay chướng khí */
function lanh(g, T, u, v) {
  let x = 0, z = 0, n = 0;
  for (const t of g.teles) {
    if (t.src) continue; const dx = u.pos.x - t.x, dz = u.pos.z - t.z, d = Math.hypot(dx, dz), R = t.r + u.r * 0.5 + 0.3;
    if (d < R) { const q = d > 0.3 ? flat(dx, dz) : v || flat(-u.pos.x || 1, -u.pos.z); x += q.x; z += q.z; n++; }
    else if (v && Math.hypot(dx + v.x * 0.7, dz + v.z * 0.7) < R) v = null;
  }
  if (n) return flat(x, z);
  if (T.F.muts.includes('chuong')) { const r = Math.hypot(u.pos.x, u.pos.z); if (r > BAY.chuong - 0.5) return flat(-u.pos.x, -u.pos.z); if (v && Math.hypot(u.pos.x + v.x, u.pos.z + v.z) > BAY.chuong - 0.5) return null; }
  return v;
}
const toward = (u, p) => flat(p.x - u.pos.x, p.z - u.pos.z);

// ======================================================================
// MỤC TIÊU
// ======================================================================
// ---------- Giữ trận nhãn: đứng trong vòng cho đầy, vòng dời chỗ hai lần ----------
const giu = {
  own: true,
  start(g, T) {
    const D = T.data; D.p = 0; D.i = -1; D.sp = 0; D.a0 = rnd(0, TAU);
    D.sig = put(g, T, sigilMesh(0x7fe6ff, BAY.giu.r)); D.sig.position.y = 0.06; D.sig.material.opacity = 0.6;
    D.beam = beam(g, T, 0x7fe6ff); giu.move(g, T);
  },
  move(g, T) {
    const D = T.data, a = D.a0 + ++D.i * 2.2, r = D.i ? 5.5 : 0; D.c = { x: Math.sin(a) * r, z: Math.cos(a) * r };
    D.sig.position.x = D.beam.position.x = D.c.x; D.sig.position.z = D.beam.position.z = D.c.z;
    if (D.disc) drop(g, T, D.disc); D.disc = put(g, T, warnDisc(0x59dcff, g.gy, D.c.x, D.c.z, BAY.giu.r));
    if (D.i) { sfx('learn'); g.ring(D.c, 0x7fe6ff, BAY.giu.r, 0.7); g.text(new V3(D.c.x, 0, D.c.z), 'Trận nhãn dời tới đây', 'react', 2, '#7fe6ff'); }
  },
  update(g, T, dt) {
    const D = T.data, B = BAY.giu, F = T.F, p = g.player, L = mobs(g);
    if ((D.sp -= dt) <= 0 || (!L.length && D.sp > 1.5 && (D.sp = 1.5))) {
      if (D.sp <= 0) { D.sp = B.moi; const n = D.first ? 2 : F.n - 1; D.first = 1; for (let i = 0; i < n && L.length + i < F.n; i++) g.towerSpawn({ elite: Math.random() < F.elite }); }
    }
    D.on = !p.dead && d2(p.pos, D.c) < B.r; D.foe = L.some(u => d2(u.pos, D.c) < B.r + u.r * 0.5);
    if (D.on) D.p += dt * (D.foe ? B.tranh : 1);
    const col = !D.on ? 0x8fa3ad : D.foe ? 0xffb04a : 0x59dcff, U = D.disc.material.uniforms;
    U.uC.value.set(col); U.uT.value = T.dur; U.uK.value = (D.p % (B.need / 3)) / (B.need / 3);
    D.sig.material.color.set(col).multiplyScalar(1.6); D.sig.rotation.z += dt * (D.on ? 0.9 : 0.2);
    if (D.p >= B.need) return true;
    if (D.p >= B.need / 3 * (D.i + 1)) giu.move(g, T);
  },
  hud: (g, T) => { const D = T.data; return { t: !D.on ? 'Vào vòng trận nhãn' : D.foe ? 'Yêu thú tranh trận nhãn' : 'Đang giữ trận nhãn', v: Math.min(100, Math.floor((D.p || 0) / BAY.giu.need * 100)), m: 100 }; },
  end: sweep,
  auto: auto((g, T, u, v) => {
    const D = T.data, R = BAY.giu.r;
    if (d2(u.pos, D.c) > R - 0.4) return toward(u, D.c); // ở ngoài thì quay về đã
    if (v && d2({ x: u.pos.x + v.x, z: u.pos.z + v.z }, D.c) > R - 0.6) return null; // không đuổi ra khỏi vòng
    return v;
  }, (g, T, u) => d2(u.pos, T.data.c) > BAY.giu.r - 0.2),
};

// ---------- Hộ linh thạch: yêu thú chỉ nhắm linh thạch; đánh trúng thì nó quay sang người chơi ----------
const HO_POS = { x: 0, z: 0 };
const ho = {
  own: true,
  start(g, T) {
    const D = T.data; D.hp = 100; D.w = 0; D.next = 0; D.fl = 0;
    const o = new THREE.Group();
    D.gem = new THREE.Mesh(once('gem', () => { const q = new THREE.OctahedronGeometry(1); q.scale(0.75, 1.5, 0.75); return q; }), new THREE.MeshLambertMaterial({ color: 0x7fe6d8, emissive: 0x2a8f88, flatShading: true }));
    D.gem.position.y = 2.3; D.gem.castShadow = true;
    const de = new THREE.Mesh(once('de', () => { const q = new THREE.CylinderGeometry(0.75, 1.1, 0.7, 8); q.translate(0, 0.35, 0); return q; }), chung('da', () => new THREE.MeshLambertMaterial({ color: 0x6a6478, flatShading: true })));
    D.bub = new THREE.Mesh(once('bub', () => new THREE.IcosahedronGeometry(1.9, 3)), shieldMat(0x7fe6d8)); D.bub.position.y = 2; D.bub.material.uniforms.uOp.value = 0.6;
    o.add(D.gem, de, D.bub); D.o = put(g, T, o); D.o.position.set(HO_POS.x, 0, HO_POS.z);
  },
  /** yêu thú vây đá: aggro bị khoá ở false để dùng dáng đi có sẵn, tới khi bị chọc giận */
  raider(u) {
    u.vay = { hp: u.hp, cd: rnd(0.4, 1), spd: u.spd, tough: u.elite ? 0.5 : 1 }; u.spd = Math.max(3, u.spd) * 2;
    Object.defineProperty(u, 'aggro', { configurable: true, enumerable: true, get: () => false, set() {} });
  },
  provoke(g, u) {
    u.spd = u.vay.spd; u.vay = null; Object.defineProperty(u, 'aggro', { configurable: true, enumerable: true, writable: true, value: true }); u.home.copy(u.pos);
    g.text(u.root.position, 'Nổi giận!', 'miss', u.h + 0.4, '#ff9a8a');
  },
  update(g, T, dt) {
    const D = T.data, B = BAY.ho, F = T.F, L = mobs(g);
    D.next -= dt; if (D.w && !L.length) D.next = Math.min(D.next, 1);
    if (D.w >= B.dot && !L.length) return true;
    if (D.next <= 0 && D.w < B.dot) {
      D.w++; D.next = B.gian; const n = 3 + (F.zi > 1) + (D.w === B.dot), a0 = rnd(0, TAU), keys = F.mobs.filter(k => !MOBS[k].still);
      for (let i = 0; i < n; i++) ho.raider(g.towerSpawn({ key: pick(keys), a: a0 + i / n * TAU, r: 13, elite: D.w === B.dot && !i || Math.random() < F.elite }));
      g.text(new V3(HO_POS.x, 0, HO_POS.z), `Đợt ${D.w}/${B.dot}`, 'react', 4.6, '#7fe6d8');
    }
    for (const u of L) {
      const A = u.vay; if (!A) continue;
      if (u.hp < u.mhp * A.tough - 0.5 && u.hp < A.hp) { ho.provoke(g, u); continue; } // tinh anh phải mất nửa máu mới chịu bỏ đá
      A.hp = u.hp; const q = flat(u.pos.x - HO_POS.x, u.pos.z - HO_POS.z), R = B.r + u.r, d = d2(u.pos, HO_POS);
      u.wanderT = 9; u.wander.set(HO_POS.x + q.x * R, 0, HO_POS.z + q.z * R); u.home.copy(u.wander);
      if (d > R + 0.7 || u.stunT > 0 || u.frozenT > 0 || u.airT > 0) { A.k = 0; continue; }
      u.yaw = Math.atan2(-q.x, -q.z); A.cd -= dt; A.k = Math.max(0, (A.k || 0) - dt * 3.5);
      if (A.cd <= 0) {
        A.cd = B.nhip * rnd(0.9, 1.1); A.k = 1; D.fl = 1; D.hp -= u.elite ? B.canTA : B.can;
        g.parts.emit(HO_POS.x + q.x, 2, HO_POS.z + q.z, { n: 8, col: 0x7fe6d8, col2: 0xffffff, spd: 4, life: 0.4, size: 0.22 });
        if (!D.warn && D.hp < 50) { D.warn = 1; g.text(new V3(HO_POS.x, 0, HO_POS.z), 'Linh thạch sắp vỡ!', 'react', 4.6, '#ff8a7a'); g.shake = Math.max(g.shake, 0.3); }
        if (D.hp <= 0) { D.hp = 0; g.parts.emit(HO_POS.x, 2.3, HO_POS.z, { n: 90, col: 0x7fe6d8, col2: 0xffffff, spd: 11, life: 1, size: 0.4 }); D.o.visible = false; return false; }
      }
      const s = Math.sin(A.k * Math.PI) * 0.7; u.root.position.x -= q.x * s; u.root.position.z -= q.z * s; // chồm tới lúc chém
    }
    D.fl = Math.max(0, D.fl - dt * 4); const h = D.hp / 100; D.gem.rotation.y += dt * 0.8; D.gem.position.y = 2.3 + Math.sin(T.dur * 1.6) * 0.12;
    D.gem.material.emissive.setRGB(0.16 + (1 - h) * 0.55 + D.fl * 0.4, 0.56 * h + D.fl * 0.3, 0.53 * h + D.fl * 0.3);
    const U = D.bub.material.uniforms; U.uT.value = T.dur; U.uOp.value = 0.25 + 0.45 * h + D.fl * 0.8;
    if (T.t <= 0.05) return true; // hết giờ mà đá chưa vỡ là giữ được
  },
  hud: (g, T) => ({ t: `Linh thạch · đợt ${T.data.w || 0}/${BAY.ho.dot}`, v: Math.max(0, Math.ceil(T.data.hp ?? 100)), m: 100 }),
  end(g, T) { for (const u of g.units) if (u.vay) { u.vay = null; Object.defineProperty(u, 'aggro', { configurable: true, enumerable: true, writable: true, value: false }); } sweep(g, T); },
  auto: auto((g, T, u, v) => {
    let t = null, bd = 1e9; for (const o of mobs(g)) if (o.vay) { const d = d2(o.pos, HO_POS) + d2(o.pos, u.pos) * 0.5; if (d < bd) { bd = d; t = o; } }
    if (t && d2(t.pos, u.pos) > 3 + t.r) return u.atkT >= 0 && mobs(g).some(o => o.vay && d2(o.pos, u.pos) < 3) ? v : toward(u, t.pos); // cứu đá trước, con đang đuổi mình tính sau
    return v;
  }),
};

// ---------- Vượt lôi trận: dẫn lôi vào năm trụ giữa sét đuổi, tia quét và sóng chấn ----------
const san = {
  own: true,
  start(g, T) {
    const D = T.data, B = BAY.san; D.n = 0; D.nap = 0; D.set = 1.6; D.tia = 5; D.song = 11;
    D.nhanh = 1 + 0.1 * T.F.muts.filter(m => MUT[m].yeu).length; // tầng này không có yêu thú: dị biến của yêu thú dồn vào nhịp sét
    if (T.F.muts.includes('cuong')) D.bayK = 1.2;
    D.tru = Array.from({ length: B.tru }, (_, i) => { const a = (i + 0.5) / B.tru * TAU; return { x: Math.sin(a) * B.r, z: Math.cos(a) * B.r, ok: false }; });
    D.im = put(g, T, new THREE.InstancedMesh(once('tru', () => { const q = new THREE.CylinderGeometry(0.22, 0.45, 2.6, 6); q.translate(0, 1.3, 0); return q; }), chung('tru', () => new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), B.tru));
    const M = new THREE.Matrix4(); D.im.frustumCulled = false; D.tru.forEach((t, i) => { D.im.setMatrixAt(i, M.makeTranslation(t.x, 0, t.z)); D.im.setColorAt(i, san.c.set(0x5a5470)); });
    D.sig = put(g, T, sigilMesh(0xffe08a, B.gan)); D.sig.position.y = 0.07; D.sig.material.opacity = 0.8; D.beam = beam(g, T, 0xffe08a); san.next(g, T);
  },
  c: new THREE.Color(),
  next(g, T) {
    const D = T.data, p = g.player.pos, L = D.tru.filter(t => !t.ok).sort((a, b) => d2(b, p) - d2(a, p)); D.cur = pick(L.slice(0, 2)); D.nap = 0; D.hut = 0;
    D.sig.position.x = D.beam.position.x = D.cur.x; D.sig.position.z = D.beam.position.z = D.cur.z; D.im.setColorAt(D.tru.indexOf(D.cur), san.c.set(0xffe08a)); D.im.instanceColor.needsUpdate = true;
  },
  update(g, T, dt) {
    const D = T.data, B = BAY.san, p = g.player, b = bay(g, T), q = dt * D.nhanh, late = D.n >= B.tru / 2;
    if (d2(p.pos, D.cur) < B.gan) {
      D.nap += dt; if (!D.hut && D.nap > 0.35) { D.hut = 1; strike(g, T, D.cur.x, D.cur.z, { r: 3, delay: 1.2 }); D.set = Math.max(D.set, 1.5); } // trụ đang nạp thì hút sét: phải lui ra một nhịp
      if (Math.random() < dt * 25) g.parts.emit(D.cur.x, 2.6, D.cur.z, { n: 2, col: 0xffe08a, col2: 0xffffff, spd: 2.5, life: 0.4, size: 0.2 });
      if (D.nap >= B.nap) {
        D.cur.ok = true; D.n++; D.im.setColorAt(D.tru.indexOf(D.cur), san.c.set(0x7fe6ff)); D.im.instanceColor.needsUpdate = true; sfx('learn'); g.ring(D.cur, 0x7fe6ff, 4, 0.5); g.text(new V3(D.cur.x, 0, D.cur.z), `Dẫn lôi ${D.n}/${B.tru}`, 'react', 3, '#7fe6ff');
        if (D.n >= B.tru) return true; san.next(g, T);
      }
    }
    if ((D.set -= q) <= 0) { D.set = B.set * rnd(0.85, 1.15); const a = lead(p, 0.45); strike(g, T, a.x, a.z, { r: 2.4, delay: 1.1 }); }
    if ((D.tia -= q) <= 0) { // ba tia song song, chừa khe giữa để đứng
      D.tia = B.tia * rnd(0.9, 1.1); D.set = Math.max(D.set, 1); const y = rnd(0, TAU), sn = Math.sin(y), cs = Math.cos(y), k0 = rnd(-1.5, 1.5);
      for (const k of late ? [-2, -1, 0, 1, 2] : [-1, 0, 1]) { const o = k0 + k * 5.4; g.lineAttack(b, cs * o - sn * 17, -sn * o - cs * 17, y, 34, 1.9, 1.25, BAY.hit, 0xd8c8ff, null); }
    }
    if (late && (D.song -= q) <= 0) { D.song = 9; D.set = Math.max(D.set, 1.8); b.pos.set(0, 0, 0); g.shockRing(b, 0.9, 17, 8.5, BAY.hit, 0xb48aff); g.pillar(b.pos, 0xb48aff, 0.9, 1.2); }
    D.sig.rotation.z += dt; D.sig.material.opacity = 0.55 + 0.35 * Math.min(1, D.nap / B.nap);
  },
  hud: (g, T) => ({ t: T.data.nap > 0 ? 'Đang dẫn lôi, coi chừng sét' : 'Chạy tới lôi trụ sáng', v: T.data.n || 0, m: BAY.san.tru }),
  end: sweep,
  auto: auto((g, T, u) => { const c = T.data.cur, d = d2(u.pos, c); return d > 1.7 ? toward(u, c) : null; }),
};

// ---------- Đấu tinh anh: mỗi con mang một ấn; hạ con nào trước thì con còn lại nuốt ấn của nó ----------
export const AN = {
  hoa: { n: 'Hỏa Ấn', d: 'Lửa rơi quanh chân', c: 0xff8a3a, cast(g, T) {
    const p = g.player.pos, a0 = rnd(0, TAU); for (let i = 0; i < 3; i++) { const q = cap({ x: p.x + Math.sin(a0 + i * 2.1) * (i ? 3.2 : 0), z: p.z + Math.cos(a0 + i * 2.1) * (i ? 3.2 : 0) }, 15);
      strike(g, T, q.x, q.z, { r: 1.7, delay: 1.1 + i * 0.2, k: 0.08, col: 0xff8a3a, no: t => { g.firePatch(bay(g, T, 0.1), t.x, t.z); g.parts.emit(t.x, 0.4, t.z, { n: 22, col: 0xff8a3a, col2: 0xfff0a0, spd: 6, up: 3, life: 0.6, size: 0.35 }); } }); }
  } },
  loi: { n: 'Lôi Ấn', d: 'Sét đuổi ba nhịp', c: 0xc8a8ff, cast(g, T) { T.data.loi = { n: 3, t: 0 }; } },
  dia: { n: 'Địa Ấn', d: 'Sóng chấn lan từ thân', c: 0xffc070, cast(g, T, u) { const b = bay(g, T); b.pos.set(u.pos.x, 0, u.pos.z); g.shockRing(b, 0.9, 11, 10, 0.09, 0xffb070); g.ring(u.pos, 0xffb070, 2.5, 0.9); } },
  bang: { n: 'Băng Ấn', d: 'Bốn lưỡi băng làm chậm', c: 0x9fe6ff, cast(g, T, u) { const p = g.player.pos, y = Math.atan2(p.x - u.pos.x, p.z - u.pos.z); for (let i = 0; i < 4; i++) g.lineAttack(bay(g, T), u.pos.x, u.pos.z, y + i * Math.PI / 2, 13, 1.9, 1.15, 0.08, 0x9fe6ff, o => { o.slowT = Math.max(o.slowT || 0, 1.8); }); } },
};
const tinhanh = {
  own: true,
  start(g, T) { const D = T.data, k = Object.keys(AN), a = k.splice(Math.floor(Math.random() * k.length), 1)[0]; D.an = [a, pick(k)]; D.L = []; D.a = rnd(0, TAU); },
  call(g, T) {
    const D = T.data, i = D.L.length, k = D.an[i], A = AN[k], u = g.towerSpawn({ elite: true, a: D.a + i * Math.PI, r: 10 }); g.toughen(u, T.F.zi ? BAY.tinhanh.hp : BAY.tinhanh.hp0, 1); D.L.push(u); u.an = [k]; u.anT = 3.5; u.name = `${A.n} ${u.name}`;
    u.anS = put(g, T, sigilMesh(A.c, u.r + 1)); u.anS.material.opacity = 0.75; say(g, u, `${A.n}: ${A.d}`, '#' + new THREE.Color(A.c).getHexString()); g.pillar(u.pos, A.c, 1, 1.4);
  },
  update(g, T, dt) {
    const D = T.data, B = BAY.tinhanh; if (!D.L.length) tinhanh.call(g, T);
    if (D.L.length < 2 && (D.L[0].dead || D.L[0].hp < D.L[0].mhp * B.nua || T.dur > B.cho)) { tinhanh.call(g, T); if (D.L[0].dead) D.L[0].nuot = 1; }
    D.L.forEach((u, i) => {
      if (u.dead) {
        if (u.anS) { drop(g, T, u.anS); u.anS = null; } const o = D.L[1 - i];
        if (!u.nuot && o && !o.dead) { u.nuot = 1; const k = u.an[0]; o.an.push(k); o.anT = Math.min(o.anT, 2); g.ring(o.pos, AN[k].c, 4, 0.7); say(g, o, `Nuốt ${AN[k].n}!`, '#ffb0a0'); }
        return;
      }
      u.anS.position.set(u.pos.x, 0.06, u.pos.z); u.anS.rotation.z += dt * 0.8;
      if (u.stunT > 0 || u.frozenT > 0 || u.airT > 0 || (u.anT -= dt) > 0) return;
      u.anT = B.nhip / (u.an.length > 1 ? 1.2 : 1) * rnd(0.9, 1.1); u.anI = (u.anI ?? -1) + 1; AN[u.an[u.anI % u.an.length]].cast(g, T, u);
    });
    if (D.loi && (D.loi.t -= dt) <= 0) { const a = lead(g.player, 0.3); strike(g, T, a.x, a.z, { r: 1.9, delay: 0.95, k: 0.08 }); D.loi.t = 0.75; if (--D.loi.n <= 0) D.loi = null; }
    if (D.L.length === 2 && D.L[0].dead && D.L[1].dead) return true;
  },
  hud: (g, T) => { const L = T.data.L || [], n = L.filter(u => u.dead).length, u = L.find(u => !u.dead); return { t: u ? `Tinh anh · ${u.an.map(k => AN[k].n).join(', ')}` : 'Đấu tinh anh', v: n, m: 2 }; },
  end(g, T) { for (const u of T.data.L || []) u.anS = null; sweep(g, T); },
  auto: auto(),
};

export const OBJ = { diet: { end: sweep, auto: auto() }, giu, ho, san, tinhanh, boss: { end: sweep, auto: auto() } };

// ======================================================================
// DỊ BIẾN
// ======================================================================
// yeu: true là dị biến chỉ tác động lên yêu thú; ở tầng Vượt lôi trận nó dồn vào nhịp sét (xem san.start)
const mem = (T, k) => (T.data['m_' + k] ||= {});
export const MUT = {
  cuong: { yeu: 1, n: 'Cuồng Nộ', d: 'Yêu thú đánh mạnh hơn 20%', c: '#ff8a7a', mob(g, u) { u.atk *= 1.2; } },
  day: { yeu: 1, n: 'Hậu Giáp', d: 'Yêu thú có thêm 25% sinh lực', c: '#9fc8e8', mob(g, u) { g.toughen(u, 1.25, 1); } },
  toc: { yeu: 1, n: 'Tật Hành', d: 'Yêu thú chạy nhanh hơn 25%, ra đòn dày hơn', c: '#bff0a0', mob(g, u) { u.spd *= 1.25; }, update(g, T, dt) { for (const u of mobs(g)) if (u.cd > 0) u.cd -= dt * 0.35; } },
  loi: { n: 'Thiên Lôi', d: 'Cứ vài giây sét đánh xuống chỗ bạn đứng', c: '#d8c8ff', start(g, T) { mem(T, 'loi').t = 4; }, update(g, T, dt) {
    const M = mem(T, 'loi'); if ((M.t -= dt) > 0) return; M.t = rnd(4.5, 6); const p = g.player.pos; strike(g, T, p.x, p.z, { r: 2.2, delay: 1.15 });
  } },
  chuong: { n: 'Chướng Khí', d: 'Rìa đài phủ khí độc, đứng ngoài vòng sạch thì mất máu dần', c: '#a8e06a', start(g, T) {
    const m = new THREE.Mesh(once('chuong', () => new THREE.RingGeometry(BAY.chuong, 18, 64, 1)), new THREE.MeshBasicMaterial({ color: 0x6fae2a, transparent: true, opacity: 0.3, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.09; mem(T, 'chuong').o = put(g, T, m);
  }, update(g, T, dt) {
    const M = mem(T, 'chuong'), p = g.player; M.o.material.opacity = 0.28 + 0.06 * Math.sin(T.dur * 2);
    if (Math.random() < dt * 14) { const a = rnd(0, TAU), r = rnd(BAY.chuong + 0.5, 16); g.parts.emit(Math.sin(a) * r, 0.3, Math.cos(a) * r, { n: 1, col: 0x9ae04a, spd: 0.4, up: 1.2, life: 1.2, size: 0.45, grav: -0.5 }); }
    if (p.dead || Math.hypot(p.pos.x, p.pos.z) < BAY.chuong || (M.t = (M.t || 0) - dt) > 0) return;
    M.t = 0.5; const q = Math.round(p.mhp * BAY.chuongMat * 0.5); p.hp = Math.max(1, p.hp - q); g.text(p.root.position, `-${q}`, 'hurt', p.h); // bào máu nhưng không giết hẳn
  } },
  no: { yeu: 1, n: 'Bạo Thể', d: 'Yêu thú chết sẽ nổ sau một nhịp', c: '#ffb04a', update(g, T) {
    for (const u of g.units) if (u.kind === 'mob' && u.dead && !u.silent && !u.nof) { u.nof = 1; strike(g, T, u.pos.x, u.pos.z, { r: u.elite || u.boss ? 3.2 : 2.4, delay: 1.1, k: 0.09, col: 0xff8a3a, no: t => { g.parts.emit(t.x, 0.4, t.z, { n: 30, col: 0xff8a3a, col2: 0xfff0a0, spd: 8, life: 0.6, size: 0.4, flat: true }); } }); }
  } },
  hut: { yeu: 1, n: 'Hút Huyết', d: 'Yêu thú đánh trúng bạn thì hồi 6% sinh lực, yêu vương hồi 1%', c: '#ff6a8a', update(g) {
    for (const u of mobs(g)) if (u.hitP !== undefined && u.hitP !== u.hutT) { if (u.hutT === undefined || u.hitP - u.hutT > 0.5) g.heal(u, u.mhp * (u.boss ? 0.01 : 0.06)); u.hutT = u.hitP; }
  } },
  ket: { yeu: 1, n: 'Kết Trận', d: 'Yêu thú đứng sát nhau chịu ít sát thương hơn 25%', c: '#ffe08a', update(g, T, dt) {
    const M = mem(T, 'ket'); if ((M.t = (M.t || 0) - dt) > 0) return; M.t = 0.4; const L = mobs(g);
    for (const u of L) { u.ket0 ??= u.def; const on = L.some(o => o !== u && d2(o.pos, u.pos) < 4); u.def = on ? u.ket0 + (120 + 12 * T.F.lv + u.ket0) / 3 : u.ket0; if (on && (M.n = (M.n || 0) + 1) % 4 === 0) g.ring(u.pos, 0xffe08a, u.r + 0.8, 0.5); }
  } },
  bang: { n: 'Hàn Địa', d: 'Mặt đài đóng băng từng mảng, giẫm vào thì đi chậm', c: '#9fe6ff', start(g, T) { const M = mem(T, 'bang'); M.t = 3; M.L = []; }, update(g, T, dt) {
    const M = mem(T, 'bang'), p = g.player;
    if ((M.t -= dt) <= 0) { M.t = 4; const q = cap({ x: p.pos.x + rnd(-4, 4), z: p.pos.z + rnd(-4, 4) }, 14), o = put(g, T, warnDisc(0x59b8ff, g.gy, q.x, q.z, 3)); o.material.uniforms.uK.value = 1; M.L.push({ o, ...q, t: 0 }); }
    for (const s of M.L.slice()) { s.t += dt; s.o.material.uniforms.uOp.value = Math.min(1, s.t) * cl(9 - s.t, 0, 1); if (s.t > 1 && d2(p.pos, s) < 3) p.slowT = Math.max(p.slowT, 0.15); if (s.t > 9) { drop(g, T, s.o); M.L.splice(M.L.indexOf(s), 1); } }
  } },
  gio: { n: 'Cương Phong', d: 'Gió giật từng cơn, đẩy bạn về một phía', c: '#dff6ff', start(g, T) { mem(T, 'gio').t = 5; }, update(g, T, dt) {
    const M = mem(T, 'gio'), p = g.player; M.t -= dt;
    if (M.t <= 0 && !(M.on > 0)) { M.on = 2.6; M.t = 8; const a = rnd(0, TAU); M.v = new V3(Math.sin(a), 0, Math.cos(a)); g.text(p.root.position, 'Cương phong nổi!', 'miss', p.h + 0.9, '#dff6ff'); }
    if (!(M.on > 0)) return; M.on -= dt; if (p.dodgeT <= 0) p.pos.addScaledVector(M.v, 2.6 * dt);
    if (Math.random() < dt * 40) g.parts.emit(p.pos.x + rnd(-7, 7) - M.v.x * 4, rnd(0.4, 2.2), p.pos.z + rnd(-7, 7) - M.v.z * 4, { n: 1, col: 0xdff6ff, spd: 0.3, up: 0, life: 0.5, size: 0.3, grav: 0 });
  } },
};
