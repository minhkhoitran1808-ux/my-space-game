// Vân Kiếm Lục — chiêu cao cấp (cấp 25 tới 65), bốn chiêu nối và hai hộ thân thêm ở 0.38
// Con số nằm ở data.js (mul, p, up). Ở đây chỉ có cách chiêu chạy và hình vẽ.
import * as THREE from 'three';
import { ELEM, GUARDS } from './data.js';
import { rnd } from './state.js';
import { crescentGeo, crescentMat, flyingSword, setOpacity, rich } from './fxlib.js';
import { net, chay, vut, loe, nut, vanh } from './vetdanh.js';

const V3 = THREE.Vector3;
const baseMul = id => GUARDS.find(x => x.id === id).mul;
// đích có nằm trong dải thẳng từ p0 theo hướng (sx, sz) không
const onLine = (o, p0, sx, sz, len, w) => { const x = o.pos.x - p0.x, z = o.pos.z - p0.z, q = x * sx + z * sz; return q > -0.6 - o.r && q < len + o.r * 0.6 && Math.abs(x * sz - z * sx) < w + o.r * 0.6; };
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function chieuMoi(H, CAST, LINK, GUARD) {
  const { fx, later, hit, foesNear, arc, spikes, iceSpikes, whirl, sigil, ring, field, fwd, d2 } = H;
  H.onLine = onLine;

  // biển lửa cháy tại chỗ
  H.firePool = (g, u, c, r, T, ctx, mul) => {
    let tick = 0.5; const y = g.ground(c.x, c.z);
    sigil(g, c, 0xff5a2a, r * 0.8, T + 0.2, 0.5); field(g, c, ELEM.hoa.c, r, T + 0.2);
    fx(g, null, (f, dt) => {
      const a = rnd(0, 6.28), q = Math.sqrt(Math.random()) * r;
      g.parts.emit(c.x + Math.cos(a) * q, y + 0.2, c.z + Math.sin(a) * q, { n: 2, col: ELEM.hoa.c, col2: 0xffe08a, spd: 0.5, up: 2, life: 0.6, size: 0.5, grav: -2 });
      if ((tick -= dt) <= 0) { tick += 0.5; for (const o of foesNear(g, u, c, r)) hit(g, u, o, ctx, mul); }
      return f.t >= T + 0.05;
    });
  };

  Object.assign(CAST, {
    // Thiên Lôi Dẫn: lôi ấn bám mục tiêu, sét giáng theo
    thienloi(g, u, ctx) {
      u.castT = 0.35;
      const P = ctx.p, col = ELEM.loi.c, c = ctx.c.clone(), T = P.n * P.every + 0.1;
      let t = ctx.locked ? null : ctx.t, k = 0;
      sigil(g, u.pos, col, 1.6, 0.6, 3);
      const mark = new THREE.Mesh(H.once('lvR', () => { const r = new THREE.RingGeometry(0.5, 0.57, 6); r.rotateX(-Math.PI / 2); return r; }), H.addMat(col, 0.9));
      if (rich()) { // mây dông cuộn trên đầu mục tiêu, dày lên trước tia cuối
        const may = net('tam', 'xoay', col, 'loi'); may.renderOrder = 4;
        chay(g, may, T + 0.35, (q, N) => { const s = q * (T + 0.35); may.position.set(c.x, g.ground(c.x, c.z) + (t ? t.h : 1) + 2.9, c.z); may.quaternion.copy(g.camera.quaternion); const w = 1 + vut(s / 0.5); may.scale.set(1.5 * w, 0.55 * w, 1); N.uL.value = 1.2; N.uOp.value = 0.9 * Math.min(1, s * 7) * Math.min(1, (T + 0.35 - s) * 4); });
      }
      fx(g, mark, f => {
        if (t && t.dead) t = g.foes(u).filter(o => d2(o.pos, c) < 6).sort((a, b) => d2(a.pos, c) - d2(b.pos, c))[0] || null; // mục tiêu gục thì ấn nhảy sang kẻ gần nhất
        if (t) c.set(t.pos.x, 0, t.pos.z);
        mark.position.set(c.x, g.ground(c.x, c.z) + (t ? t.h + 0.7 : 0.3), c.z); mark.rotation.y = f.t * 5; mark.scale.setScalar(1 + 0.2 * Math.sin(f.t * 16));
        while (k < P.n && f.t >= 0.1 + k * P.every) {
          const last = ++k === P.n, big = last && P.last > 1, y = g.ground(c.x, c.z), at = new V3(c.x, y, c.z);
          for (let i = 0; i < (big ? 3 : 1); i++) g.lightning(at, 0xe0c8ff);
          ring(g, at, col, P.r * (big ? 1.5 : 1), 0.3); loe(g, at.x, y + 0.7, at.z, col, 'loi', big ? 2.4 : 1.4, big ? 0.26 : 0.16);
          if (last) nut(g, at, col, 'loi', P.r * 1.15, 1.2);
          if (u.isPlayer) g.shake = Math.max(g.shake, big ? 0.35 : 0.1);
          for (const o of foesNear(g, u, c, P.r)) hit(g, u, o, ctx, ctx.mul * (last ? P.last : 1));
        }
        return f.t >= T;
      });
    },
    // Xích Viêm Tức: phun lửa hình quạt theo hướng nhìn
    xichviem(g, u, ctx) {
      u.castT = 0.15;
      const P = ctx.p, col = ELEM.hoa.c, T = P.n * P.every, y0 = u.yaw, p0 = u.pos.clone(), t = ctx.locked || ctx.cos ? null : ctx.t;
      let k = 0, yaw = y0;
      u.spinT = Math.max(u.spinT || 0, T);
      const R = rich(), rong = P.len * Math.tan(Math.min(1.2, P.arc / 2));
      if (R) for (const [w, h, l, o] of [[1, 1.1, 1.12, 0.78], [0.42, 0.45, 0.7, 0.8]]) { // luồng lửa ngoài và lõi nóng bên trong
        const m = net('phun', 'lua', col, 'hoa'); chay(g, m, T + 0.22, (q, N) => {
          const s = q * (T + 0.22), from = ctx.locked ? p0 : u.pos, dai = vut(s / 0.16); N.uL.value = 2.4; if (u.dead) N.uOp.value = 0;
          m.position.set(from.x + Math.sin(yaw) * 0.6, from.y + 1.15, from.z + Math.cos(yaw) * 0.6); m.rotation.set(0.09, yaw, 0, 'YXZ'); m.scale.set(rong * w * (0.4 + 0.6 * dai), h, P.len * l * (0.15 + 0.85 * dai)); if (!u.dead) N.uOp.value = o * Math.min(1, (T + 0.22 - s) / 0.22);
        });
      }
      fx(g, null, f => {
        if (u.dead) return true;
        const from = ctx.locked ? p0 : u.pos;
        if (!ctx.locked) { const want = t && !t.dead ? Math.atan2(t.pos.x - from.x, t.pos.z - from.z) : u.yaw; yaw += angDiff(yaw, want) * 0.2; }
        const n = f.t < T ? R ? 2 : 5 : 0;
        for (let i = 0; i < n; i++) { const a = yaw + rnd(-0.5, 0.5) * P.arc, s = P.len * rnd(1.4, 2.1), sx = Math.sin(a), sz = Math.cos(a); g.parts.emit(from.x + sx * 0.9, from.y + 1.15, from.z + sz * 0.9, { n: 2, col, col2: Math.random() < 0.5 ? 0xffe08a : 0xff4a1a, spd: 0.8, up: 0.2, vx: sx * s, vz: sz * s, life: 0.55, size: R ? 0.32 : 0.75, grav: -1.5, spread: 0.25 }); }
        while (k < P.n && f.t >= (k + 0.5) * P.every) {
          const boom = ++k === P.n && P.burst;
          if (boom) { const s = fwd(yaw).multiplyScalar(P.len * 0.55).add(from); ring(g, s, col, P.len * 0.55, 0.45); g.parts.emit(s.x, g.ground(s.x, s.z) + 0.6, s.z, { n: R ? 40 : 60, col, col2: 0xffe08a, spd: 10, up: 5, life: 0.7, size: R ? 0.36 : 0.6, grav: -1 }); vanh(g, s, col, 'hoa', 0.6, P.len * 0.5, 2, 0.5); nut(g, s, col, 'hoa', P.len * 0.5, 1.1); if (u.isPlayer) g.shake = Math.max(g.shake, 0.3); }
          for (const o of g.foes(u)) { const d = d2(o.pos, from); if (d > P.len + o.r || (d > 1.2 + o.r && Math.abs(angDiff(yaw, Math.atan2(o.pos.x - from.x, o.pos.z - from.z))) > P.arc / 2 + o.r / d)) continue; hit(g, u, o, ctx, ctx.mul * (boom ? P.burst : 1)); }
        }
        return f.t >= T;
      });
    },
    // Băng Xuyên Phá: hàng băng nhọn mọc dần ra xa
    bangxuyen(g, u, ctx) {
      u.castT = 0.45;
      const P = ctx.p, p0 = u.pos.clone(), T = 0.35;
      const row = (yaw, k, len) => {
        const s = fwd(yaw), n = Math.round(len * 1.7), done = new Set();
        spikes(g, p0, n, i => { const q = 1 + (i / (n - 1)) * (len - 1), w = rnd(-0.55, 0.55) * P.w; return { x: s.x * q + s.z * w, z: s.z * q - s.x * w, d: q / len * T, s: (0.8 + 0.7 * i / n) * (k < 1 ? 0.75 : 1) }; }, 0.75);
        if (rich()) { // sương giá rẽ đất chạy trước hàng gai
          const m = net('san', 'nut', ELEM.bang.c, 'bang'), x = p0.x + s.x * len / 2, z = p0.z + s.z * len / 2; m.position.set(x, g.ground(x, z) + 0.06, z); m.rotation.y = yaw; m.renderOrder = 1;
          chay(g, m, 1.25, (q, N) => { N.uK.value = q; N.uL.value = 1.1; const l = Math.min(1, q * 1.25 / T); m.scale.set(P.w * 1.1, 1, len / 2 * l + 0.01); m.position.set(p0.x + s.x * len / 2 * l, m.position.y, p0.z + s.z * len / 2 * l); });
          if (k === 1) later(g, T, () => loe(g, p0.x + s.x * len, g.ground(p0.x + s.x * len, p0.z + s.z * len) + 1, p0.z + s.z * len, ELEM.bang.c, 'bang', 2, 0.3));
        }
        fx(g, null, f => {
          const q = Math.min(1, f.t / T) * len, x = p0.x + s.x * q, z = p0.z + s.z * q;
          g.parts.emit(x, g.ground(x, z) + 0.4, z, { n: 5, col: 0xbfefff, col2: 0xffffff, spd: 4, up: 3, life: 0.5, size: rich() ? 0.2 : 0.35 });
          if (!ctx.cos) for (const o of g.foes(u)) if (!done.has(o) && onLine(o, p0, s.x, s.z, q, P.w)) { done.add(o); hit(g, u, o, ctx, ctx.mul * k, { st: P.st }); }
          return f.t >= T + 0.05;
        });
      };
      row(u.yaw, 1, P.len);
      if (P.side) { row(u.yaw - 0.45, P.side, P.len * 0.75); row(u.yaw + 0.45, P.side, P.len * 0.75); }
      ring(g, p0, ELEM.bang.c, 2.4, 0.4);
      if (u.isPlayer) g.shake = Math.max(g.shake, 0.25);
    },
    // Phong Nhận Hồi Hoàn: lưỡi gió bay ra rồi quay về
    phongnhan(g, u, ctx) {
      u.castT = 0.3;
      const P = ctx.p, col = ELEM.phong.c, p0 = u.pos.clone(), y0 = p0.y + 0.9;
      let healed = 0;
      for (let j = 0; j < P.n; j++) {
        const s = fwd(u.yaw + (j - (P.n - 1) / 2) * P.gap), out = new Set(), back = new Set();
        const R = rich(), m = R ? net('san', 'xoay', col, 'phong') : new THREE.Mesh(crescentGeo(), crescentMat(col, 1)); m.scale.setScalar(R ? 1.35 : 0.85); if (R) m.material.uniforms.uL.value = 0.9; m.position.set(p0.x, y0, p0.z);
        const far = new V3(p0.x + s.x * P.len, 0, p0.z + s.z * P.len);
        if (R && j < 3) { // vệt gió kéo sau lưỡi, dài theo tốc độ
          const v = net('vet', 'tia', col, 'phong'), cu = new V3().copy(m.position); let l = 0;
          chay(g, v, P.T, (q, N, dt) => { const dx = m.position.x - cu.x, dz = m.position.z - cu.z, w = Math.hypot(dx, dz); if (dt > 0 && w > 1e-4) { l += (Math.min(3.2, w / dt * 0.16) - l) * Math.min(1, dt * 14); v.rotation.y = Math.atan2(dx, dz); } cu.copy(m.position); v.position.copy(m.position); v.scale.set(1.5, 0.5, l + 0.01); N.uOp.value = 0.75 * Math.min(1, l) * Math.min(1, (1 - q) * 8); });
        }
        fx(g, m, (f, dt) => {
          const k = Math.min(1, f.t / P.T), home = ctx.locked ? p0 : u.pos, go = k < 0.5;
          if (go) { const e = Math.sin(k * Math.PI); m.position.x = p0.x + (far.x - p0.x) * e; m.position.z = p0.z + (far.z - p0.z) * e; }
          else { const e = 1 - Math.sin(k * Math.PI); m.position.x = far.x + (home.x - far.x) * e; m.position.z = far.z + (home.z - far.z) * e; }
          m.position.y = g.ground(m.position.x, m.position.z) + 0.95; m.rotation.y += dt * (R ? 14 : 24); if (R) { m.rotation.z = 0.22 * Math.sin(f.t * 9 + j); }
          m.material.uniforms.uOp.value = Math.min(1, (1 - k) * 8);
          if (Math.random() < 0.6) g.parts.emit(m.position.x, m.position.y, m.position.z, { n: 1, col, col2: 0xffffff, spd: 1, life: 0.35, size: R ? 0.2 : 0.35, grav: 0, up: 0.3 });
          const seen = go ? out : back;
          if (!ctx.cos) for (const o of g.foes(u)) if (!seen.has(o) && d2(o.pos, m.position) < 1.2 + o.r) {
            seen.add(o); hit(g, u, o, ctx, ctx.mul, { air: 0.5 });
            if (!go && P.heal && healed < P.n) { healed++; g.heal(u, u.mhp * P.heal); }
          }
          return k >= 1;
        });
      }
    },
    // Ngự Kiếm Thuật: kiếm xòe sau lưng rồi lần lượt tự tìm địch
    ngukiem(g, u, ctx) {
      u.castT = 0.35;
      const P = ctx.p, col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a), up = new V3(0, 1, 0), dir = new V3(), q = new THREE.Quaternion();
      ring(g, u.pos, col, 2.6, 0.4, 0); sigil(g, u.pos, ELEM.kiem.c, 2, 0.9, 2);
      if (rich()) { // kiếm luân sau lưng: bừng lên cùng kiếm, tắt khi thanh cuối rời đi
        const T = 0.45 + (P.n - 1) * P.every, m = net('tam', 'xoay', col, 'kiem'); m.renderOrder = 3;
        chay(g, m, T + 0.2, (k, N) => { const s = k * (T + 0.2), b = fwd(u.yaw); m.position.set(u.pos.x - b.x * 0.65, u.pos.y + 1.25, u.pos.z - b.z * 0.65); m.rotation.y = u.yaw; m.scale.setScalar(1.45 * vut(s / 0.3) + 0.01); N.uL.value = 0.35; N.uOp.value = u.dead ? 0 : 0.26 * Math.min(1, (T + 0.2 - s) * 5); });
      }
      const near = p => g.foes(u).filter(o => !o.web && d2(o.pos, p) < P.r + o.r).sort((a, b) => d2(a.pos, p) - d2(b.pos, p))[0];
      for (let i = 0; i < P.n; i++) {
        const sw = flyingSword(col), t0 = 0.45 + i * P.every, side = i - (P.n - 1) / 2; sw.scale.setScalar(0.62);
        let on = false, to = null, end = -1; const at = new V3();
        fx(g, sw, (f, dt) => {
          if (u.dead) return true;
          if (!on) { // chờ: xòe hình quạt sau lưng
            const a = side * (2.2 / P.n), b = fwd(u.yaw), k = Math.min(1, f.t * 4);
            sw.position.set(u.pos.x - b.x * 0.55 + b.z * Math.sin(a) * 1.1 * k, u.pos.y + 1.1 + Math.cos(a) * 0.7 * k + Math.sin(f.t * 5 + i) * 0.05, u.pos.z - b.z * 0.55 - b.x * Math.sin(a) * 1.1 * k);
            dir.set(b.z * Math.sin(a), Math.cos(a), -b.x * Math.sin(a)); sw.quaternion.setFromUnitVectors(up, dir);
            if (f.t < t0) return false;
            to = ctx.cos || ctx.locked ? null : near(u.pos);
            if (!to && !ctx.cos && !ctx.locked) return f.t > t0 + 2; // chưa có ai trong tầm: nán lại một lúc
            on = true; sw.scale.set(0.62, 0.85, 0.62); // lao đi: thân kiếm kéo dài
          }
          if (end >= 0) { setOpacity(sw, Math.max(0, 1 - (f.t - end) * 5)); return f.t - end > 0.2; }
          if (to && to.dead) to = near(sw.position) || null;
          if (to) at.set(to.pos.x, to.pos.y + to.h * 0.55, to.pos.z); else if (ctx.cos || ctx.locked) at.set(ctx.c.x, g.ground(ctx.c.x, ctx.c.z) + 0.6, ctx.c.z); else { end = f.t; return false; }
          dir.copy(at).sub(sw.position); const d = dir.length(), step = 30 * dt; dir.normalize();
          sw.quaternion.slerp(q.setFromUnitVectors(up, dir), Math.min(1, dt * 22));
          if (d > step + 0.4) { sw.position.addScaledVector(dir, step); return false; }
          sw.position.copy(at); end = f.t;
          g.parts.emit(at.x, at.y, at.z, { n: 12, col, col2: 0xffffff, spd: 6, life: 0.35, size: rich() ? 0.18 : 0.28, vx: dir.x * 5, vz: dir.z * 5 }); loe(g, at.x, at.y, at.z, col, 'kiem', i === P.n - 1 ? 2 : 1.25, 0.18);
          if (to) hit(g, u, to, ctx); else if (ctx.locked) for (const o of foesNear(g, u, ctx.c, 2.2)) hit(g, u, o, ctx);
          if (P.last && i === P.n - 1) { ring(g, at, col, P.lastR + 0.5, 0.4, 0); nut(g, at, col, 'kiem', P.lastR, 1); for (const o of foesNear(g, u, at, P.lastR)) hit(g, u, o, ctx, ctx.mul * P.last); if (u.isPlayer) g.shake = Math.max(g.shake, 0.25); }
          return false;
        });
      }
    },
  });

  Object.assign(LINK, {
    // Cự Kiếm Trấn Thế
    cukiem(g, u, ctx) {
      u.castT = 0.45;
      const P = ctx.p, c = ctx.c.clone(), y = g.ground(c.x, c.z), col = u.isPlayer ? g.weaponGlow() : (u.glowCol || 0xff8a8a), T = 0.4;
      const sw = flyingSword(col); sw.scale.setScalar(4.2); sw.rotation.set(Math.PI, u.yaw, 0); sw.position.set(c.x, y + 20, c.z);
      sigil(g, c, col, P.r, 1.2, 1.5, 0);
      let hitIt = false;
      fx(g, sw, f => {
        const k = Math.min(1, f.t / T), q = Math.max(0, (k - 0.55) / 0.45); // hiện trên không, nhấc lên lấy đà rồi bổ xuống. Chạm đất đúng lúc T
        sw.position.y = y + 5.4 + (3.4 + 1.5 * vut(k / 0.55)) * (1 - q * q * q); sw.scale.set(4.2, 4.2 * (1 + 0.18 * q * (hitIt ? 0 : 1)), 4.2);
        if (!hitIt) setOpacity(sw, Math.min(1, k * 3.2)); else { const s = f.t - T; sw.rotation.x = Math.PI + 0.025 * Math.exp(-s * 8) * Math.sin(s * 75); }
        if (k >= 1 && !hitIt) {
          hitIt = true; loe(g, c.x, y + 0.9, c.z, col, 'kiem', 3.6, 0.3); nut(g, c, col, 'kiem', P.r * 1.2, 1.5); vanh(g, c, col, 'kiem', 0.6, P.r * 0.95, 1.7, 0.45);
          if (!rich()) ring(g, c, 0xffffff, P.r, 0.35); ring(g, c, col, P.r * 1.4, 0.5, 0);
          g.parts.emit(c.x, y + 0.3, c.z, { n: 60, col, col2: 0xffffff, spd: 11, life: 0.6, size: rich() ? 0.24 : 0.42, flat: true });
          for (const o of foesNear(g, u, c, P.r)) hit(g, u, o, ctx, ctx.mul, { st: P.st });
          if (u.isPlayer) { g.shake = Math.max(g.shake, 0.45); g.shockAt(new V3(c.x, y, c.z), 0.6); }
        }
        if (hitIt) setOpacity(sw, Math.max(0, 1 - Math.max(0, f.t - T - 0.25) * 2.5));
        return f.t > T + 0.65;
      });
    },
    // Hỏa Hoàn Liệt Địa
    hoahoan(g, u, ctx) {
      u.castT = 0.35;
      const P = ctx.p, c = u.pos.clone(), done = new Set(), T = 0.45, col = ELEM.hoa.c;
      sigil(g, c, 0xff5a2a, 2.6, 0.8, 3); ring(g, c, col, P.r, T);
      if (rich()) { // tường lửa lan đúng theo vòng trúng đòn
        const m = net('vanh', 'lua', col, 'hoa'); m.position.set(c.x, g.ground(c.x, c.z), c.z);
        chay(g, m, T + 0.3, (k, N) => { const s = k * (T + 0.3), r = Math.min(1, s / T) * P.r, tan = Math.max(0, s - T) / 0.3; m.scale.set(r + 0.05, 0.6 + 0.8 * Math.min(1, s / 0.2) - tan * 0.5, r + 0.05); N.uOp.value = 0.85 * (1 - tan); });
        nut(g, c, col, 'hoa', P.r * 0.8, 1.4);
      } else ring(g, c, 0xffe08a, P.r * 0.8, T);
      fx(g, null, f => {
        const r = Math.min(1, f.t / T) * P.r, a0 = f.t * 9;
        const R = rich(); for (let i = 0; i < 10; i += R ? 2 : 1) { const a = a0 + i * 0.628, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; g.parts.emit(x, g.ground(x, z) + 0.25, z, { n: 1, col, col2: 0xffe08a, spd: 1, up: 3.5, life: 0.55, size: R ? 0.28 : 0.6, grav: -1 }); }
        for (const o of foesNear(g, u, c, r)) if (!done.has(o)) { done.add(o); hit(g, u, o, ctx, ctx.mul, { kb: new V3(o.pos.x - c.x, 0, o.pos.z - c.z).normalize().multiplyScalar(4) }); }
        return f.t >= T + 0.03;
      });
      if (u.isPlayer) g.shake = Math.max(g.shake, 0.3);
    },
    // Lôi Ảnh Truy Hồn
    loianh(g, u, ctx) {
      u.castT = 0.3;
      const P = ctx.p, col = ELEM.loi.c, cnt = new Map(), mid = o => new V3(o.pos.x, o.pos.y + o.h * 0.55, o.pos.z);
      let from = new V3(u.pos.x, u.pos.y + 1.1, u.pos.z), prev = null;
      if (ctx.cos || ctx.locked) {
        const c = new V3(ctx.c.x, g.ground(ctx.c.x, ctx.c.z) + 1, ctx.c.z);
        for (let i = 0; i < 3; i++) arc(g, from, new V3(c.x + rnd(-1.5, 1.5), c.y, c.z + rnd(-1.5, 1.5)), col, 0.3);
        ring(g, c, col, 3, 0.35); loe(g, c.x, c.y, c.z, col, 'loi', 2.2, 0.26); nut(g, c, col, 'loi', 2.2, 1);
        for (const o of foesNear(g, u, ctx.c, 3)) hit(g, u, o, ctx, ctx.mul * P.same);
        return;
      }
      const pickOne = () => {
        const p = prev ? prev.pos : u.pos, L = g.foes(u).filter(o => !o.web && (cnt.get(o) || 0) < P.same && d2(o.pos, p) < P.r + (prev ? 0 : 5) + o.r);
        return L.sort((a, b) => (cnt.get(a) || 0) - (cnt.get(b) || 0) || (a === prev) - (b === prev) || d2(a.pos, p) - d2(b.pos, p))[0];
      };
      for (let i = 0; i < P.n; i++) later(g, i * 0.11, () => {
        const o = pickOne(); if (!o) return;
        const to = mid(o); if (o === prev) from = new V3(to.x + rnd(-1.6, 1.6), to.y + 2.4, to.z + rnd(-1.6, 1.6));
        arc(g, from, to, col, 0.28);
        if (rich()) { // tàn ảnh lao từ kẻ này sang kẻ khác thay cho tia trắng thứ hai
          const v = net('vet', 'tia', col, 'loi'), a = from.clone(), b = to.clone(), l = Math.max(0.5, a.distanceTo(b)); v.position.copy(a); v.lookAt(b.x * 2 - a.x, b.y * 2 - a.y, b.z * 2 - a.z);
          chay(g, v, 0.24, (k, N) => { const q = vut(k * 2.4); v.position.lerpVectors(a, b, q); v.scale.set(0.9 * (1 - k * 0.6), 0.9 * (1 - k * 0.6), l * Math.max(0.05, q)); N.uOp.value = 1 - k * k; });
        } else arc(g, from, to, 0xffffff, 0.18);
        ring(g, o.pos, col, 1.6, 0.25); loe(g, to.x, to.y, to.z, col, 'loi', i === P.n - 1 ? 2.2 : 1.3, i === P.n - 1 ? 0.26 : 0.17);
        if (i === P.n - 1) nut(g, o.pos, col, 'loi', 1.9, 1);
        cnt.set(o, (cnt.get(o) || 0) + 1); prev = o; from = to; hit(g, u, o, ctx);
      });
    },
    // Thiên Băng Liệt
    bangliet(g, u, ctx) {
      u.castT = 0.4;
      const P = ctx.p, c = ctx.c.clone(), done = new Set(), T = 0.3, dirs = [0, 1, 2, 3].map(i => fwd(u.yaw + Math.PI / 4 + i * Math.PI / 2));
      spikes(g, c, 32, i => { const s = dirs[i % 4], q = 0.4 + (i >> 2) / 7 * (P.len - 0.4), w = rnd(-0.35, 0.35); return { x: s.x * q + s.z * w, z: s.z * q - s.x * w, d: q / P.len * T, s: 1.5 - 0.6 * q / P.len }; });
      sigil(g, c, ELEM.bang.c, 2.4, 1, -1.5); ring(g, c, 0xffffff, P.len, 0.45);
      nut(g, c, ELEM.bang.c, 'bang', P.len * 0.95, 1.4); loe(g, c.x, g.ground(c.x, c.z) + 1.3, c.z, ELEM.bang.c, 'bang', 3, 0.34); vanh(g, c, ELEM.bang.c, 'bang', 0.5, P.len * 0.6, 1.3, 0.5);
      g.parts.emit(c.x, g.ground(c.x, c.z) + 0.5, c.z, { n: 40, col: 0xbfefff, col2: 0xffffff, spd: 9, life: 0.6, size: rich() ? 0.2 : 0.35, flat: true });
      fx(g, null, f => {
        const q = Math.min(1, f.t / T) * P.len;
        if (!ctx.cos) for (const o of g.foes(u)) if (!done.has(o) && (d2(o.pos, c) < 1.4 + o.r || dirs.some(s => onLine(o, c, s.x, s.z, q, 1)))) { done.add(o); hit(g, u, o, ctx, ctx.mul, { st: P.st }); }
        return f.t >= T + 0.05;
      });
      if (u.isPlayer) g.shake = Math.max(g.shake, 0.3);
    },
  });

  Object.assign(GUARD, {
    // Huyền Băng Giáp
    huyenbang(g, u, ctx) {
      u.castT = 0.4;
      const P = ctx.p; let tick = P.every;
      if (!ctx.cos) { u.shieldT = P.T; g.heal(u, u.mhp * P.heal); }
      g.goldShield(u, ELEM.bang.c); ring(g, u.pos, ELEM.bang.c, P.r, 0.5);
      if (rich()) { // sáu phiến giáp băng ghép vào quanh người, xoay chậm; hết giờ thì văng ra
        const m = net('giap', 'giap', ELEM.bang.c, 'bang');
        chay(g, m, P.T + 0.22, (k, N, dt) => { const s = k * (P.T + 0.22), no = Math.max(0, s - P.T) / 0.22, r = 1 + 1.4 * (1 - vut(s / 0.3)) + 1.6 * vut(no); m.position.copy(u.pos); m.rotation.y += dt * (1.1 + 9 * Math.exp(-s * 6)); m.scale.set(r, 1, r); N.uOp.value = u.dead ? 0 : Math.min(1, s * 6) * (1 - no) * 0.8; });
      }
      fx(g, null, (f, dt) => {
        if (u.dead) return true;
        if (f.t < P.T) {
          if ((tick -= dt) <= 0) { tick += P.every; ring(g, u.pos, ELEM.bang.c, P.r, 0.5); for (const o of foesNear(g, u, u.pos, P.r)) hit(g, u, o, ctx, ctx.mul * P.tick / baseMul('huyenbang')); }
          return false;
        }
        iceSpikes(g, u.pos, 18, 1, P.r, 1.1); ring(g, u.pos, 0xffffff, P.r + 1, 0.45); nut(g, u.pos, ELEM.bang.c, 'bang', P.r, 1.2); vanh(g, u.pos, ELEM.bang.c, 'bang', 0.8, P.r, 1.4, 0.45);
        for (const o of foesNear(g, u, u.pos, P.r)) hit(g, u, o, ctx, ctx.mul, { st: 2 });
        if (u.isPlayer) g.shake = Math.max(g.shake, 0.3);
        return true;
      });
    },
    // Phong Thần Bộ
    phongthan(g, u, ctx) {
      u.castT = 0.3;
      const P = ctx.p, col = ELEM.phong.c;
      if (!ctx.cos) { u.swiftT = P.T; u.swiftP = P; u.dodgeCd = 0; g.heal(u, u.mhp * P.heal); }
      whirl(g, u, u.pos, col, 0.6, 2.2, 2.6, null); ring(g, u.pos, col, 4.5, 0.5); vanh(g, u.pos, col, 'phong', 0.5, 3.2, 0.8, 0.4);
      if (rich()) { // gió cuốn dưới chân suốt thời gian hiệu lực
        const m = net('san', 'xoay', col, 'phong'); m.renderOrder = 1;
        fx(g, m, f => { m.position.set(u.pos.x, u.pos.y + 0.08, u.pos.z); m.scale.setScalar(1.25 * vut(f.t / 0.3) + 0.01); m.material.uniforms.uL.value = 1.1; m.material.uniforms.uOp.value = 0.55 * Math.min(1, (P.T - f.t) * 3); return u.dead || f.t >= P.T; });
      }
      for (const o of foesNear(g, u, u.pos, 4)) hit(g, u, o, ctx, ctx.mul, { air: 0.8, kb: new V3(o.pos.x - u.pos.x, 0, o.pos.z - u.pos.z).normalize().multiplyScalar(5) });
      fx(g, null, f => {
        if (u.dead) return true;
        const a = f.t * 11; for (const b of [0, Math.PI]) g.parts.emit(u.pos.x + Math.cos(a + b) * 0.6, u.pos.y + 0.25 + (f.t * 1.3 % 1.4), u.pos.z + Math.sin(a + b) * 0.6, { n: 1, col, col2: 0xffffff, spd: 0.3, life: 0.5, size: 0.3, grav: 0, up: 0.2 });
        return f.t >= P.T;
      });
    },
  });
}
