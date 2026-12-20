// Vân Kiếm Lục — vật liệu & hình khối cho hiệu ứng chiêu thức (sáng vượt ngưỡng để ăn bloom)
import * as THREE from 'three';

export const FXK = 2.4; // hệ số "HDR" cho màu hiệu ứng cộng sáng
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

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
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(col) }, uOp: { value: op } },
    vertexShader: 'attribute vec2 ek; varying vec2 v; void main(){ v = ek; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uOp; varying vec2 v;
      void main(){ float e = v.x, k = v.y;
        float tip = smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.7, k);
        vec3 c = mix(uC * ${FXK.toFixed(1)} * (0.55 + 0.45 * e), vec3(3.0), smoothstep(0.75, 1.0, e) * 0.85);
        float a = (0.5 + 0.5 * e) * tip * uOp;
        gl_FragColor = vec4(c * a, a); }`,
  });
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
  const m = new THREE.Mesh(once('sigG', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({
    map: sigilTex(), color: new THREE.Color(col).multiplyScalar(FXK * 0.8), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  m.rotation.x = -Math.PI / 2; m.scale.setScalar(size * 2);
  return m;
}

// bong bóng hộ thể: sáng ở viền theo fresnel, gợn sóng chạy
export function shieldMat(col) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(col) }, uT: { value: 0 }, uOp: { value: 1 } },
    vertexShader: 'varying vec3 n; varying vec3 vd; varying vec3 lp; void main(){ lp = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); vd = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uC; uniform float uT, uOp; varying vec3 n; varying vec3 vd; varying vec3 lp;
      void main(){ float f = pow(1.0 - abs(dot(n, vd)), 2.2);
        float band = smoothstep(0.85, 1.0, sin(lp.y * 9.0 - uT * 5.0)) * 0.35;
        float a = (f * 0.9 + band * (0.3 + f) + 0.04) * uOp;
        gl_FragColor = vec4(uC * ${FXK.toFixed(1)} * a, a); }`,
  });
}

// phi kiếm: lưỡi + chắn + vệt sáng phía trên
export function flyingSword(col) {
  const g = new THREE.Group();
  const hc = new THREE.Color(col).multiplyScalar(FXK);
  const mk = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const blade = new THREE.Mesh(once('fsB', () => { const b = new THREE.BoxGeometry(0.11, 1.5, 0.03); b.translate(0, 0.75, 0); return b; }), mk(new THREE.Color(3, 3, 3).lerp(hc, 0.4), 1));
  const guard = new THREE.Mesh(once('fsG', () => { const b = new THREE.BoxGeometry(0.4, 0.07, 0.08); b.translate(0, -0.02, 0); return b; }), mk(hc, 1));
  const hilt = new THREE.Mesh(once('fsH', () => { const b = new THREE.BoxGeometry(0.06, 0.32, 0.06); b.translate(0, -0.2, 0); return b; }), mk(hc, 0.9));
  // vệt sáng: hai mặt phẳng chéo, mờ dần lên trên (sau khi lật kiếm, "trên" là phía chuôi)
  const tg = once('fsT', () => {
    const p = new THREE.PlaneGeometry(0.34, 3.2, 1, 6); p.translate(0, -1.9, 0);
    const a = p.attributes.position, col = [];
    for (let i = 0; i < a.count; i++) { const k = 1 - Math.min(1, (-a.getY(i) - 0.3) / 3.2); col.push(k, k, k); }
    p.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return p;
  });
  const tm = new THREE.MeshBasicMaterial({ color: hc.clone().multiplyScalar(0.6), vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const t1 = new THREE.Mesh(tg, tm), t2 = new THREE.Mesh(tg, tm); t2.rotation.y = Math.PI / 2;
  g.add(blade, guard, hilt, t1, t2);
  g.userData.col = col;
  return g;
}

export function setOpacity(obj, k) {
  obj.traverse(m => {
    const mt = m.material; if (!mt) return;
    if (mt.uniforms?.uOp) mt.uniforms.uOp.value = k;
    else { if (mt.userData.op0 === undefined) mt.userData.op0 = mt.opacity; mt.opacity = mt.userData.op0 * k; }
  });
}
