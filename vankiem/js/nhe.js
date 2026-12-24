// Vân Kiếm Lục — bậc đồ họa "Siêu nhẹ": gộp cây cỏ, bỏ vật ở xa hoặc ngoài khung hình để bớt lệnh vẽ
// Chỉ bật tắt lớp vẽ (layers) và số bản sao, không đụng tới 'visible' vì nhiều chỗ khác đang tự điều khiển 'visible'.
import * as THREE from 'three';
import { leafMat, treeGeo } from './foliage.js';

export const FAR = 150; // sương che kín từ khoảng cách này
const reach = r => Math.min(FAR, Math.max(34, r * 30)); // vật càng nhỏ càng bị bỏ sớm
const S = new THREE.Sphere(), M = new THREE.Matrix4(), PM = new THREE.Matrix4(), FR = new THREE.Frustum(), P = new THREE.Vector3(), D = new THREE.Vector3(), D0 = new THREE.Vector3();
const show = (o, on) => { if (on) o.layers.enable(0); else o.layers.disable(0); };

export class Lite {
  constructor(world) { this.w = world; this.on = false; this.items = null; this.t = 0; }
  // gọi khi đổi bậc hoặc khi dựng xong một map
  set(on) { this.release(); this.on = on; }
  // trả mọi thứ về như lúc mới dựng
  release() {
    if (!this.items) return;
    for (const I of this.items.land) { const g = I.o.geometry; I.o.removeFromParent(); for (const k in g.attributes) g.deleteAttribute(k); g.dispose(); } // số liệu đỉnh là của chung với các ô đất gốc, chỉ bỏ chỉ mục
    for (const o of this.hid) show(o, true);
    for (const o of this.items.mesh) show(o, true);
    for (const I of this.items.inst) { if (I.own) { I.o.removeFromParent(); I.o.dispose(); continue; } show(I.o, true); I.o.frustumCulled = true; if (I.live) continue; I.o.boundingSphere = null; I.o.instanceMatrix.array.set(I.m); I.o.instanceMatrix.needsUpdate = true; if (I.c) { I.o.instanceColor.array.set(I.c); I.o.instanceColor.needsUpdate = true; } I.o.count = I.n; }
    const f = this.w.scene.fog; if (f && this.fog) { f.near = this.fog[0]; f.far = this.fog[1]; }
    this.items = this.fog = null; this.hid = [];
  }
  scan() {
    const G = this.w.group || this.w.arena; if (!G) return; if (this.G !== G) { this.G = G; this.alone = false; } G.updateMatrixWorld(true); this.hid = []; this.got = []; const mesh = [], inst = [], land = [], kinds = new Map(), grounds = new Map(), cells = new Map();
    const f = this.w.scene.fog; this.fog = [f.near, f.far]; if (this.w.group) { f.far = Math.min(f.far, FAR); f.near = Math.min(f.near, 34); }
    G.traverse(o => {
      if (!(o.layers.mask & 1)) return; // vốn đã không vẽ (xương của dân làng): đừng bật lên
      if (o.userData.lite0) { show(o, false); this.hid.push(o); return; } // sương sát đất và thứ trang trí tốn điểm ảnh
      if (!o.isMesh || o.isSkinnedMesh || !o.frustumCulled) return;
      if (o.userData.tree) { // các ô cây: gộp lại theo loài
        show(o, false); this.hid.push(o); if (o.userData.tree.near) (kinds.get(o.userData.tree.kind) || kinds.set(o.userData.tree.kind, []).get(o.userData.tree.kind)).push(o); return;
      }
      if (o.isInstancedMesh) {
        if (o.count > 0 && o.parent === G && !this.alone) { const k = o.geometry.id + '/' + o.material.id + '/' + !!o.instanceColor; (cells.get(k) || cells.set(k, []).get(k)).push(o); return; }
        if (o.count > 0) inst.push(this.entry(o, o.instanceMatrix.array.slice(0, o.count * 16), o.instanceColor?.array.slice(0, o.count * 3), o.count, o.matrixWorld)); return;
      }
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.parent === G && o.geometry.index && !o.children.length) { const k = o.geometry.attributes.position; (grounds.get(k) || grounds.set(k, []).get(k)).push(o); return; }
      mesh.push(o);
    });
    // các ô đất dùng chung một bảng đỉnh: vẽ một lần, mỗi khi đổi tầm nhìn chỉ ghép lại chỉ mục của những ô đang thấy
    for (const [, L] of grounds) {
      if (L.length < 4 || L.some(o => o.material !== L[0].material)) { mesh.push(...L); continue; }
      const g = new THREE.BufferGeometry(), a = L[0]; for (const k in a.geometry.attributes) g.setAttribute(k, a.geometry.attributes[k]);
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(L.reduce((s, o) => s + o.geometry.index.count, 0)), 1).setUsage(THREE.DynamicDrawUsage)); g.setDrawRange(0, 0);
      const o = new THREE.Mesh(g, a.material); o.frustumCulled = false; o.receiveShadow = a.receiveShadow; G.add(o); for (const q of L) { show(q, false); this.hid.push(q); } land.push({ o, L: L.map(q => ({ a: q.geometry.index.array, s: q.geometry.boundingSphere.clone().applyMatrix4(q.matrixWorld), on: false })) });
    }
    // đá, cột, cây cháy... cũng được chia ô theo cùng một mẫu: gộp lại. Mẫu chỉ có một ô thì để nguyên
    this.src = [];
    for (const [, L] of cells) {
      const a = L[0]; if (L.length < 2) { inst.push(this.entry(a, a.instanceMatrix.array.slice(0, a.count * 16), a.instanceColor?.array.slice(0, a.count * 3), a.count, a.matrixWorld)); continue; }
      const e = this.join(G, L, a.geometry, a.material, !!a.instanceColor); e.o.receiveShadow = a.receiveShadow; e.o.renderOrder = a.renderOrder;
      for (const o of L) { show(o, false); this.hid.push(o); this.src.push([o, o.instanceMatrix.version]); }
    }
    for (const [kind, L] of kinds) {
      this.join(G, L, treeGeo(kind, false), leafMat(), true);
    }
    inst.push(...this.got); this.items = { mesh, inst, land }; this.t = 0; this.last = null;
  }
  join(G, L, geo, mat, col) {
    const n = L.reduce((a, o) => a + o.count, 0), m = new Float32Array(n * 16), c = col ? new Float32Array(n * 3) : null; let i = 0;
    for (const o of L) { for (let j = 0; j < o.count; j++) M.fromArray(o.instanceMatrix.array, j * 16).premultiply(o.matrixWorld).toArray(m, (i + j) * 16); if (c) c.set(o.instanceColor.array.subarray(0, o.count * 3), i * 3); i += o.count; }
    const o = new THREE.InstancedMesh(geo, mat, n); if (c) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); o.userData.keep = true; G.add(o); o.updateMatrixWorld(true);
    const e = this.entry(o, m, c, n, o.matrixWorld); e.own = true; this.got.push(e); return e;
  }
  // tâm và tầm nhìn của từng bản sao, tính sẵn một lần
  entry(o, m, c, n, W) {
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const q = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { S.copy(g.boundingSphere).applyMatrix4(M.fromArray(m, i * 16)).applyMatrix4(W); q[i * 4] = S.center.x; q[i * 4 + 1] = S.center.y; q[i * 4 + 2] = S.center.z; q[i * 4 + 3] = S.radius; }
    o.frustumCulled = false; // three.js nhớ khung bao cũ, còn ở đây số bản sao đổi liên tục
    return { o, m, c, n, q, v: o.instanceMatrix.version, k: -1, ids: new Int32Array(n) };
  }
  // ô đất: xét mỗi khung, nhưng chỉ ghép lại chỉ mục khi có ô vừa vào khung hình mà chưa vẽ
  land(cam) {
    P.setFromMatrixPosition(cam.matrixWorld); const pl = FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
    const see = (s, w) => { const d = Math.max(0, s.center.distanceTo(P) - s.radius), r = s.radius + 1 + w * 2 + d * (0.03 + w * 0.05); if (d > FAR + w * 4) return false; for (let j = 0; j < 4; j++) if (pl[j].distanceToPoint(s.center) < -r) return false; return true; };
    for (const I of this.items.land) {
      if (!I.L.some(q => !q.on && see(q.s, 0))) continue; const g = I.o.geometry, ix = g.index; let k = 0;
      for (const q of I.L) if (q.on = see(q.s, 1)) { ix.array.set(q.a, k); k += q.a.length; }
      g.setDrawRange(0, k); ix.clearUpdateRanges(); ix.addUpdateRange(0, k); ix.needsUpdate = true;
    }
  }
  tick(dt, cam) {
    if (!this.on || !cam) return; if (!this.items) { this.scan(); if (!this.items) return; }
    if (this.items.land.length) { cam.updateMatrixWorld(); this.land(cam); }
    this.t -= dt; cam.getWorldDirection(D); if (this.last && this.t > 0 && D.dot(D0) > 0.994) return; // quay máy nhanh thì xét lại ngay
    if (this.src.some(([o, v]) => o.instanceMatrix.version !== v)) { this.alone = true; this.release(); return; } // có ô tự chuyển động: thôi gộp đá và cột ở map này
    this.t = 0.18; this.last = 1; D0.copy(D); cam.updateMatrixWorld(); P.setFromMatrixPosition(cam.matrixWorld); FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const pl = FR.planes, px = P.x, py = P.y, pz = P.z;
    for (const o of this.items.mesh) { S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); show(o, S.center.distanceTo(P) - S.radius < reach(S.radius)); }
    for (const I of this.items.inst) {
      if (I.live) continue; const o = I.o;
      if (o.instanceMatrix.version !== I.v) { I.live = true; show(o, true); if (o.count === I.k) o.count = I.n; continue; } // có chỗ khác đang tự cập nhật bản sao: để yên
      const q = I.q, ids = I.ids; let k = 0, diff = false;
      for (let i = 0; i < I.n; i++) {
        const x = q[i * 4], y = q[i * 4 + 1], z = q[i * 4 + 2], r = q[i * 4 + 3], d = Math.hypot(x - px, y - py, z - pz) - r; if (d > reach(r)) continue;
        const pad = r + 3 + Math.max(0, d) * 0.16; let ok = true; for (let j = 0; j < 4; j++) { const n = pl[j].normal; if (n.x * x + n.y * y + n.z * z + pl[j].constant < -pad) { ok = false; break; } } if (!ok) continue;
        if (ids[k] !== i) { ids[k] = i; diff = true; } k++;
      }
      if (!diff && k === I.k) continue; I.k = k; show(o, k > 0); o.count = k; if (!k) continue;
      const A = o.instanceMatrix.array, C = I.c && o.instanceColor.array;
      for (let i = 0; i < k; i++) { const s = ids[i]; for (let j = 0, a = s * 16, b = i * 16; j < 16; j++) A[b + j] = I.m[a + j]; if (C) { C[i * 3] = I.c[s * 3]; C[i * 3 + 1] = I.c[s * 3 + 1]; C[i * 3 + 2] = I.c[s * 3 + 2]; } }
      o.instanceMatrix.needsUpdate = true; if (C) o.instanceColor.needsUpdate = true; I.v = o.instanceMatrix.version;
    }
  }
}
