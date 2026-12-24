// Vân Kiếm Lục — vật liệu & hình khối cho hiệu ứng chiêu thức (sáng vượt ngưỡng để ăn bloom)
import * as THREE from 'three';

export const FXK = 2.4; // hệ số "HDR" cho màu hiệu ứng cộng sáng
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

// ---------- kho dùng lại ----------
// Vật liệu hiệu ứng dùng xong thì về kho chứ không huỷ: đỡ rác bộ nhớ, và chương trình shader không bị xoá rồi dịch lại (chỗ hay khựng trên máy yếu).
// Gọi dispose() như thường để trả về kho; gọi hai lần cũng không sao.
const pools = new Map(), POOL_MAX = 48;
export function pooled(key, make, reset) {
  let L = pools.get(key); if (!L) pools.set(key, L = []);
  let m = L.pop();
  if (!m) { m = make(); const kill = m.dispose.bind(m); m.dispose = () => { if (m.__idle) return; if (L.length >= POOL_MAX) { m.__idle = true; kill(); } else { m.__idle = true; L.push(m); } }; }
  m.__idle = false; m.visible = true; if (m.userData.op0 !== undefined) delete m.userData.op0;
  reset?.(m); return m;
}
export const glowMat = (c, k, o) => pooled('add', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true }), m => { m.color.set(c).multiplyScalar(k); m.opacity = o; });

// lưỡi trăng khuyết: dày ở giữa, nhọn hai đầu. e = 1 ở mép ngoài, 0 ở mép trong
export function crescentGeo(vertical = false) {
  return once('cres' + vertical, () => {
    const N = 36, R = 1.8, pos = [], ed = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N, th = (k - 0.5) * 2.5, w = 0.8 * Math.pow(Math.sin(k * Math.PI), 0.8) + 0.02;
      const so = Math.sin(th), co = Math.cos(th);
      if (vertical) { pos.push(so * R, co * R - R * 0.6, 0, so * (R - w), co * (R - w) - R * 0.6, 0); }
      else { pos.push(so * R, 0, co * R, so * (R - w), 0, co * (R - w)); }
      ed.push(1, k, 0, k);
    }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('ek', new THREE.Float32BufferAttribute(ed, 2));
    g.setIndex(idx);
    return g;
  });
}
export function crescentMat(col, op = 1) {
  return pooled('cres', () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
    uniforms: { uC: { value: new THREE.Color(col) }, uOp: { value: op } },
    vertexShader: 'attribute vec2 ek; varying vec2 v; void main(){ v = ek; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uOp; varying vec2 v;
      void main(){ float e = v.x, k = v.y;
        float tip = smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.7, k);
        vec3 c = mix(uC * ${FXK.toFixed(1)} * (0.55 + 0.45 * e), vec3(3.0), smoothstep(0.75, 1.0, e) * 0.85);
        float a = (0.5 + 0.5 * e) * tip * uOp;
        gl_FragColor = vec4(c * a, a); }`,
  }), m => { m.uniforms.uC.value.set(col); m.uniforms.uOp.value = op; });
}

// trận pháp phù văn vẽ bằng canvas (vòng tròn đôi, lục mang tinh, khắc vạch)
export function sigilTex() {
  return once('sigil', () => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), m = S / 2;
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
    const circ = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.stroke(); };
    circ(240, 7); circ(222, 3); circ(150, 5); circ(60, 4);
    // vạch khắc giữa hai vòng ngoài
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, l = i % 4 ? 6 : 12; g.lineWidth = i % 4 ? 2 : 4; g.beginPath(); g.moveTo(m + Math.cos(a) * (222 - l), m + Math.sin(a) * (222 - l)); g.lineTo(m + Math.cos(a) * 222, m + Math.sin(a) * 222); g.stroke(); }
    // lục mang tinh
    g.lineWidth = 4;
    for (const off of [0, Math.PI / 3]) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + i / 3 * Math.PI * 2 - Math.PI / 2; const x = m + Math.cos(a) * 150, y = m + Math.sin(a) * 150; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    // ký hiệu nhỏ quanh vòng giữa (nét kiếm chéo)
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = m + Math.cos(a) * 186, y = m + Math.sin(a) * 186;
      g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); g.moveTo(-7, -4); g.lineTo(7, -4); g.stroke();
      g.beginPath(); g.arc(0, 10, 3, 0, Math.PI * 2); g.fill(); g.restore();
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
  });
}
export function sigilMesh(col, size = 4) {
  const m = new THREE.Mesh(once('sigG', () => new THREE.PlaneGeometry(1, 1)), pooled('sigil', () => new THREE.MeshBasicMaterial({ map: sigilTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), k => { k.color.set(col).multiplyScalar(FXK * 0.8); k.opacity = 0; }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(size * 2);
  return m;
}

// bong bóng hộ thể: sáng ở viền theo fresnel, gợn sóng chạy
export function shieldMat(col) {
  return pooled('shield', () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(col) }, uT: { value: 0 }, uOp: { value: 1 } },
    vertexShader: 'varying vec3 n; varying vec3 vd; varying vec3 lp; void main(){ lp = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); vd = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uC; uniform float uT, uOp; varying vec3 n; varying vec3 vd; varying vec3 lp;
      void main(){ float f = pow(1.0 - abs(dot(n, vd)), 2.2);
        float band = smoothstep(0.85, 1.0, sin(lp.y * 9.0 - uT * 5.0)) * 0.35;
        float a = (f * 0.9 + band * (0.3 + f) + 0.04) * uOp;
        gl_FragColor = vec4(uC * ${FXK.toFixed(1)} * a, a); }`,
  }), m => { m.uniforms.uC.value.set(col); m.uniforms.uT.value = 0; m.uniforms.uOp.value = 1; });
}

// tia sét: dải sáng chữ thập chạy qua các điểm, thon dần về cuối; nhìn từ hướng nào cũng thấy bề dày
export function boltMesh(pts, col, w = 0.09) {
  const pos = [], idx = [], n = pts.length;
  for (const [dx, dy, dz] of [[1, 0, 0], [0, 0.7, 0.7]]) {
    const b = pos.length / 3;
    pts.forEach((p, i) => { const k = w * (1 - 0.5 * i / (n - 1)); pos.push(p.x - dx * k, p.y - dy * k, p.z - dz * k, p.x + dx * k, p.y + dy * k, p.z + dz * k); });
    for (let i = 0; i < n - 1; i++) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return new THREE.Mesh(g, glowMat(col, FXK, 1));
}

// phi kiếm: lưỡi + chắn + chuôi + vệt sáng phía trên, gộp thành một lưới (một lệnh vẽ), màu nướng sẵn vào đỉnh
const swordGeo = col => once('fs' + col, () => {
  const hc = new THREE.Color(col).multiplyScalar(FXK), pos = [], cl = [], idx = [];
  const put = (g, c, k = 1, fade = null) => { const p = g.attributes.position, b = pos.length / 3; for (let i = 0; i < p.count; i++) { const f = fade ? fade(p.getY(i)) * k : k; pos.push(p.getX(i), p.getY(i), p.getZ(i)); cl.push(c.r * f, c.g * f, c.b * f); } for (const i of g.index.array) idx.push(i + b); g.dispose(); };
  const box = (x, y, z, up) => { const b = new THREE.BoxGeometry(x, y, z); b.translate(0, up, 0); return b; };
  put(box(0.11, 1.5, 0.03, 0.75), new THREE.Color(3, 3, 3).lerp(hc, 0.4)); put(box(0.4, 0.07, 0.08, -0.02), hc); put(box(0.06, 0.32, 0.06, -0.2), hc, 0.9);
  // vệt sáng: hai mặt phẳng chéo, mờ dần lên trên (sau khi lật kiếm, "trên" là phía chuôi)
  for (const r of [0, Math.PI / 2]) { const p = new THREE.PlaneGeometry(0.34, 3.2, 1, 6); p.translate(0, -1.9, 0); p.rotateY(r); put(p, hc, 0.48, y => 1 - Math.min(1, (-y - 0.3) / 3.2)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); return g;
});
export function flyingSword(col) {
  const m = new THREE.Mesh(swordGeo(col), pooled('fs', () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true }), m => { m.opacity = 1; }));
  m.userData.col = col;
  return m;
}

export function setOpacity(obj, k) {
  obj.traverse(m => {
    const mt = m.material; if (!mt) return;
    if (mt.uniforms?.uOp) mt.uniforms.uOp.value = k;
    else { if (mt.userData.op0 === undefined) mt.userData.op0 = mt.opacity; mt.opacity = mt.userData.op0 * k; }
  });
}

// ---------- dấu cảnh báo ôm theo mặt đất ----------
const warnMat = (col, frag, op = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(col) }, uK: { value: 0 }, uOp: { value: op }, uT: { value: 0 }, uL: { value: 1 } },
  vertexShader: 'attribute vec2 rk; varying vec2 v; void main(){ v = rk; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 uC; uniform float uK, uOp, uT, uL; varying vec2 v; void main(){ float a; vec3 c = uC; ${frag} a = min(a * uOp, 1.6); gl_FragColor = vec4(c * a * 1.5, min(a * 0.9, 1.0)); }`,
});
const warnPool = new Map();
// key: cùng loại thì cùng lưới đỉnh, nên cả hình lẫn vật liệu đều dùng lại được; free() trả về kho
// solid: sàn đấu sáng màu thì vẽ đè hẳn lên chứ không cộng sáng
function warnMesh(key, col, rk, idx, frag, solid) {
  if (solid) key += 's';
  let L = warnPool.get(key); if (!L) warnPool.set(key, L = []);
  let m = L.pop();
  if (!m) {
    const g = new THREE.BufferGeometry(); rk = rk(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rk.length / 2 * 3), 3)); g.setAttribute('rk', new THREE.Float32BufferAttribute(rk, 2)); g.setIndex(idx());
    const mat = warnMat(col, frag); mat.__keep = true; if (solid) mat.fragmentShader = mat.fragmentShader.replace('vec4(c * a * 1.5, min(a * 0.9, 1.0))', 'vec4(mix(c, uC, 0.8) * min(a, 1.0) * 0.95, min(a, 1.0))');
    m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 2;
    m.userData.free = () => { if (m.__idle) return; m.__idle = true; if (L.length < 12) L.push(m); else { g.dispose(); mat.dispose(); } };
  }
  m.__idle = false; m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0);
  const U = m.material.uniforms; U.uC.value.set(col); U.uK.value = 0; U.uOp.value = 1; U.uT.value = 0; return m;
}
const lattice = (nu, nv) => { const I = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return I; };
// vòng tròn: viền sáng cố định, lòng đỏ lan dần ra tới viền là lúc đòn giáng xuống
export function warnDisc(col, gy, x, z, r, solid) {
  const NA = 44, NR = 7, rk = () => { const o = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) o.push(j / NR, i / NA); return o; };
  const m = warnMesh('disc', col, rk, () => lattice(NA, NR), `float r = v.x, an = v.y * 6.2832; float e = smoothstep(0.93, 0.955, r) * smoothstep(1.0, 0.985, r); float f = (1.0 - smoothstep(uK - 0.015, uK, r)); float fr = smoothstep(uK - 0.16, uK, r) * f; float tick = step(0.86, r) * step(r, 0.93) * step(0.6, fract(v.y * 24.0 + uT * 0.35)); a = e * 0.95 + f * 0.2 + fr * 0.4 + 0.09 + tick * 0.35; c = mix(uC, vec3(1.0, 0.85, 0.6), (e + fr) * 0.35 * uK);`, solid), P = m.geometry.attributes.position;
  m.place = (x, z) => { m.position.set(x, 0, z); let k = 0; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) { const a = i / NA * 6.28319, q = j / NR * r, X = Math.sin(a) * q, Z = Math.cos(a) * q; P.setXYZ(k++, X, gy(x + X, z + Z) + 0.13, Z); } P.needsUpdate = true; }; m.place(x, z); return m;
}
// dải thẳng: mũi tên chạy dọc theo hướng đòn
export function warnLine(col, gy, x, z, yaw, len, w, solid) {
  const NL = Math.max(4, Math.ceil(len / 0.9)), rk = () => { const o = []; for (let i = 0; i <= NL; i++) for (let j = 0; j <= 2; j++) o.push(i / NL, j / 2); return o; }; // chiều dài đưa qua uL để mọi dải dùng chung một shader
  const m = warnMesh('line' + NL, col, rk, () => lattice(NL, 2), `float s = abs(v.y - 0.5) * 2.0; float ed = smoothstep(0.86, 0.93, s); float h = v.x; float ch = smoothstep(0.55, 0.62, fract(v.x * uL * 0.42 + s * 0.45 - uT * 1.7)); float f = 1.0 - smoothstep(uK - 0.03, uK, h); a = (ed * 0.75 + 0.12 + ch * 0.22 * (1.0 - ed) + f * 0.2) * smoothstep(0.0, 0.05, h) * smoothstep(1.0, 0.94, h);`, solid), P = m.geometry.attributes.position; m.material.uniforms.uL.value = len;
  m.place = (x, z, yaw) => { const sn = Math.sin(yaw), cs = Math.cos(yaw); let k = 0; m.position.set(x, 0, z); for (let i = 0; i <= NL; i++) for (let j = 0; j <= 2; j++) { const a = i / NL * len, b = (j / 2 - 0.5) * w, X = sn * a + cs * b, Z = cs * a - sn * b; P.setXYZ(k++, X, gy(x + X, z + Z) + 0.13, Z); } P.needsUpdate = true; }; m.place(x, z, yaw); return m;
}
// sóng đất: gờ sáng nhô lên, lan ra và men theo địa hình
export function warnWave(col, gy, x, z) {
  const NA = 48, rk = () => { const o = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= 3; j++) o.push(j / 3, i / NA); return o; };
  const m = warnMesh('wave', col, rk, () => lattice(NA, 3), `float n = 0.75 + 0.25 * sin(v.y * 100.0 + uT * 9.0); a = v.x * v.x * n; c = mix(uC, vec3(1.0, 0.95, 0.85), smoothstep(0.7, 1.0, v.x) * 0.6);`), P = m.geometry.attributes.position, R = [-1.5, -0.7, -0.15, 0], H = [0.05, 0.12, 0.4, 0.75]; m.position.set(x, 0, z);
  m.grow = r => { let k = 0; for (let i = 0; i <= NA; i++) { const a = i / NA * 6.28319, s = Math.sin(a), c = Math.cos(a), y = gy(x + s * r, z + c * r); for (let j = 0; j <= 3; j++) { const q = Math.max(0.05, r + R[j]); P.setXYZ(k++, s * q, y + H[j], c * q); } } P.needsUpdate = true; }; m.grow(0.5); return m;
}
// hình quạt trước mặt: báo đòn tát, đòn quật
export function warnFan(col, r, arc) {
  const NA = 20, NR = 5, rk = () => { const o = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) o.push(j / NR, i / NA); return o; };
  const m = warnMesh('fan', col, rk, () => lattice(NA, NR), `float r = v.x, s = abs(v.y - 0.5) * 2.0; float e = max(smoothstep(0.92, 0.95, r), smoothstep(0.93, 0.97, s) * 0.7); float f = 1.0 - smoothstep(uK - 0.03, uK, r); a = (e * 0.8 + 0.1 + f * 0.26) * smoothstep(0.05, 0.25, r);`), P = m.geometry.attributes.position;
  m.place = (gy, x, z, yaw) => { m.position.set(x, 0, z); let k = 0; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NR; j++) { const a = yaw + (i / NA - 0.5) * arc, q = j / NR * r, X = Math.sin(a) * q, Z = Math.cos(a) * q; P.setXYZ(k++, X, gy(x + X, z + Z) + 0.13, Z); } P.needsUpdate = true; }; return m;
}
