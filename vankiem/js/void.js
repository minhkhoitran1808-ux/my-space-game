// Vân Kiếm Lục — Hư Không Tu Luyện: khi tọa thiền, thế giới tối dần thành vũ trụ, linh khí xoáy vào người,
// kinh mạch và đan điền sáng theo nhịp thở. Dựng theo mẫu "Hư Không Tu Luyện 3D" của người chơi.
import * as THREE from 'three';
import { U } from './look.js';

// màu chính (linh khí, kinh mạch) · màu phụ (ánh sao, tơ khí) · màu nhấn (đan điền) · nền hư không
export const QI = [
  { n: 'Thiên Tinh Ngọc Lam', p: '#38d9c0', s: '#dbeafe', a: '#e8c574', v: '#010308' },
  { n: 'Thái Âm Bạc', p: '#b9d4f2', s: '#f1f5f9', a: '#7ea8e8', v: '#010206' },
  { n: 'Kim Đan Hoàng', p: '#f0b84f', s: '#fdecc8', a: '#e37e3c', v: '#040201' },
  { n: 'Tử Vi Tinh', p: '#9e8cf5', s: '#e2e8f8', a: '#5eead4', v: '#020107' },
  { n: 'Thanh Mộc', p: '#4cd695', s: '#dcfce7', a: '#e6d07a', v: '#010403' },
];
// góc máy: yaw lệch so với mặt nhân vật, pitch, khoảng cách, độ cao điểm nhìn
export const VIEWS = [
  { n: 'Chính diện', yaw: 0.08, pitch: 0.1, dist: 4.7, ty: 0.5 },
  { n: 'Đan điền', yaw: 0.26, pitch: 0.1, dist: 3.3, ty: 0.46 },
  { n: 'Góc thấp', yaw: -0.48, pitch: -0.1, dist: 4.5, ty: 0.62 },
  { n: 'Trên cao', yaw: 0.14, pitch: 0.95, dist: 5.6, ty: 0.3 },
];
export const VFOV = 42;
// kinh mạch theo dáng ngồi của nhân vật; mỗi cửa ải (10 tầng) thông một mạch
export const MERIDIANS = ['Nhâm mạch', 'Đốc mạch', 'Thủ tam kinh', 'Đới mạch', 'Túc tam kinh', 'Bách hội'];
const MIR = pts => [pts, pts.map(([x, y, z]) => [-x, y, z])];
const PATHS = [
  [[[0, 0.42, 0.215], [0, 0.56, 0.225], [0, 0.72, 0.215], [0, 0.86, 0.13], [0, 0.94, 0.09]]],
  [[[0, 0.36, -0.2], [0, 0.56, -0.215], [0, 0.76, -0.19], [0, 0.92, -0.14], [0, 1.1, -0.2], [0, 1.27, -0.06]]],
  MIR([[0.03, 0.72, 0.21], [0.12, 0.8, 0.15], [0.225, 0.8, 0.07], [0.29, 0.66, 0.1], [0.275, 0.55, 0.2], [0.17, 0.5, 0.31], [0.05, 0.5, 0.36]]),
  MIR([[0.02, 0.45, 0.22], [0.13, 0.52, 0.19], [0.19, 0.66, 0.13], [0.17, 0.78, 0.13]]),
  MIR([[0.03, 0.42, 0.24], [0.2, 0.33, 0.33], [0.4, 0.2, 0.36], [0.36, 0.13, 0.46], [0.08, 0.12, 0.5]]),
  [[[0, 1.02, 0.17], [0, 1.13, 0.17], [0, 1.24, 0.1], [0, 1.29, -0.02]]],
];
const NODES = [[0, 0.45, 0.225, 0], [0, 0.72, 0.22, 0], [0, 0.9, 0.12, 0], [0, 1.29, -0.02, 5], [0, 1.1, 0.175, 5], [0.225, 0.8, 0.08, 2], [-0.225, 0.8, 0.08, 2], [0.4, 0.2, 0.36, 4], [-0.4, 0.2, 0.36, 4]];

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const OUT = '\n#include <colorspace_fragment>\n';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const glowTex = () => canvasTex(128, (x, s) => {
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [o, a] of [[0, 0.92], [0.12, 0.55], [0.34, 0.16], [0.68, 0.03], [1, 0]]) g.addColorStop(o, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, s, s);
});
const mandalaTex = () => canvasTex(1024, (x, s) => {
  x.translate(s / 2, s / 2); x.strokeStyle = '#fff';
  const ring = (r, w, a) => { x.globalAlpha = a; x.lineWidth = w * 2; x.beginPath(); x.arc(0, 0, s * r, 0, 7); x.stroke(); };
  ring(0.47, 1.6, 0.6); ring(0.44, 0.9, 0.35); ring(0.34, 1.6, 0.6); ring(0.21, 1.3, 0.5);
  x.globalAlpha = 0.45; x.lineWidth = 2.6;
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.beginPath(); x.moveTo(0, -s * 0.21); x.quadraticCurveTo(s * 0.055, -s * 0.3, 0, -s * 0.36); x.quadraticCurveTo(-s * 0.055, -s * 0.3, 0, -s * 0.21); x.stroke(); x.restore(); }
  x.globalAlpha = 0.5;
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, m = i % 3 === 0, r = s * (m ? 0.415 : 0.435); x.lineWidth = m ? 3.6 : 1.8; x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a) * s * 0.468, Math.sin(a) * s * 0.468); x.stroke(); }
});

// gộp nhiều ống cong thành một khối: aU chạy dọc ống, aI là thông số riêng của từng ống
function tubes(list, seg, rad) {
  const pos = [], u = [], info = [], idx = [];
  for (const { pts, r, i } of list) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rad, false), b = pos.length / 3, P = g.attributes.position, T = g.attributes.uv;
    for (let k = 0; k < P.count; k++) { pos.push(P.getX(k), P.getY(k), P.getZ(k)); u.push(T.getX(k)); info.push(...i); }
    for (const k of g.index.array) idx.push(k + b);
    g.dispose();
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1)); G.setAttribute('aI', new THREE.Float32BufferAttribute(info, 3));
  G.setIndex(idx); return G;
}
function petalGeo() { // cánh sen cong: x ngang, y dọc cánh
  const pos = [], uv = [], idx = [], NX = 6, NY = 10;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const v = j / NY, h = i / NX * 2 - 1, w = 0.19 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.14)), 0.8);
    pos.push(h * w, 0.34 * v * v + 0.05 * h * h * (1 - v), 0.55 + 0.42 * v - 0.12 * v * v * v); uv.push(h, v);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

export class Void {
  constructor() {
    this.mix = 0; this.flow = 0; this.surge = 0; this.flash = 0; this.t = 0; this.open = new Float32Array(6).fill(0.3); this.waves = [];
    const S = this.scene = new THREE.Scene(), G = this.g = new THREE.Group(); S.add(G);
    this.bg = new THREE.Color(); this.c = { p: new THREE.Color(), s: new THREE.Color(), a: new THREE.Color() };
    const C = this.c;
    let seed = 9187; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // —— màn tối phủ lên thế giới lúc chuyển cảnh ——
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.dark = new THREE.Scene();
    this.darkM = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthTest: false, depthWrite: false });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.darkM); q.frustumCulled = false; this.dark.add(q);
    // —— sao xa: nhỏ, nhấp nháy, một phần gom thành dải ngân hà nghiêng ——
    const N = this.nStar = 4600, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), si = new Float32Array(N * 2);
    const tones = ['#dbeafe', '#f8fafc', '#fff2cc', '#cbd5e1'].map(c => new THREE.Color(c)), tilt = new THREE.Euler(0.9, 0.3, 0.35), v = V();
    for (let i = 0; i < N; i++) {
      const th = rnd() * 6.2832, band = i % 5 < 2, y = band ? (rnd() + rnd() + rnd() - 1.5) * 0.22 : rnd() * 2 - 1, r = 40 + rnd() * 90, k = Math.sqrt(1 - y * y);
      v.set(Math.cos(th) * k, y, Math.sin(th) * k); if (band) v.applyEuler(tilt); v.multiplyScalar(r).toArray(sp, i * 3);
      const c = tones[Math.floor(rnd() * 4)]; c.toArray(sc, i * 3);
      si[i * 2] = (band ? 0.75 : 0.95) + Math.pow(rnd(), 4.2) * 2.3; si[i * 2 + 1] = rnd() * 6.2832;
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(si, 2));
    this.uStar = { uT: { value: 0 }, uO: { value: 0 }, uR: { value: 1 } };
    this.stars = new THREE.Points(sg, new THREE.ShaderMaterial({ ...ADD, vertexColors: true, uniforms: this.uStar,
      vertexShader: `attribute vec2 aS; varying vec3 vC; varying float vA; uniform float uT, uR;
        void main(){ vC = color; float h = fract(sin(aS.y * 12.9898) * 43758.5453); vA = 0.58 + 0.42 * sin(uT * (0.55 + h * 1.45) + aS.y * 3.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.4, aS.x * uR * 1.5); }`,
      fragmentShader: `varying vec3 vC; varying float vA; uniform float uO; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vC, pow(smoothstep(0.5, 0.04, d), 1.6) * vA * uO);${OUT}}` }));
    this.stars.frustumCulled = false; G.add(this.stars);
    // —— linh khí: quỹ đạo xoắn ốc tính hết trong shader, hút về đan điền 70%, ngực 18%, bách hội 12% ——
    const M = this.nQi = 2600, a = new Float32Array(M * 3), b = new Float32Array(M * 4);
    for (let i = 0; i < M; i++) {
      a.set([3.4 + rnd() * 6.4, rnd() * 6.2832, (rnd() + rnd() - 0.92) * 4.6], i * 3);
      b.set([0.6 + rnd() * 0.8, rnd(), 0.02 + Math.pow(rnd(), 2.6) * 0.055, rnd()], i * 4);
    }
    const qg = new THREE.BufferGeometry(); qg.setAttribute('position', new THREE.BufferAttribute(a, 3)); qg.setAttribute('aV', new THREE.BufferAttribute(b, 4));
    this.uQi = { uF: { value: 0 }, uT: { value: 0 }, uO: { value: 0 }, uPx: { value: 1000 }, uP: { value: C.p }, uS: { value: C.s }, uA: { value: C.a } };
    this.qi = new THREE.Points(qg, new THREE.ShaderMaterial({ ...ADD, uniforms: this.uQi,
      vertexShader: `attribute vec4 aV; varying vec3 vC; varying float vA; uniform float uF, uT, uPx; uniform vec3 uP, uS, uA;
        void main(){
          float u = fract(aV.y + uF * aV.x), r = position.x * (1.0 - pow(u, 1.7)) + 0.07, m = aV.w, h = fract(aV.y * 57.31);
          float ty = h < 0.7 ? 0.48 : h < 0.88 ? 0.74 : 1.27;
          float an = position.y + uT * 0.02 + 2.6 / (r + 0.55), k = pow(r / position.x, 0.85);
          vec3 p = vec3(cos(an) * r, ty + position.z * k + sin(uT * 0.8 + aV.y * 40.0) * 0.06 * min(1.0, r * 0.25), sin(an) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1);
          vC = m < 0.58 ? mix(uP, uS, m * 0.55) : m < 0.84 ? mix(uS, uP, (m - 0.58) * 1.4) : mix(uA, uS, 0.2);
          vA = smoothstep(0.0, 0.14, u) * smoothstep(0.1, 0.5, r) * (0.62 + 0.38 * sin(uT * 1.6 + aV.y * 60.0)) * smoothstep(0.7, 2.2, d);
          gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aV.z * uPx / d, 1.6, uPx * 0.024); }`,
      fragmentShader: `varying vec3 vC; varying float vA; uniform float uO;
        void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float g = exp(-d * d * 5.0) - 0.0067, c = smoothstep(0.35, 0.0, d); gl_FragColor = vec4(vC * (1.0 + c * 0.9), g * vA * uO);${OUT}}` }));
    this.qi.frustumCulled = false; G.add(this.qi);
    // —— tơ linh khí: 14 dải cong từ hư không vào người ——
    const rb = [];
    for (let i = 0; i < 14; i++) {
      const a0 = i / 14 * 6.2832 + (rnd() - 0.5) * 0.35, r0 = 4.4 + rnd() * 3.6, y0 = -0.6 + rnd() * 3.4, ty = [0.48, 0.74, 1.27][i % 3], amp = (rnd() - 0.5) * 1.3, pts = [];
      for (let s = 0; s <= 7; s++) { const t = s / 7, r = r0 + (0.1 - r0) * Math.pow(t, 0.85), an = a0 + t * (i % 2 ? 1.1 : 2.6); pts.push(V(Math.cos(an) * r, y0 + (ty - y0) * t + Math.sin(t * Math.PI) * amp, Math.sin(an) * r)); }
      rb.push({ pts, r: 0.0045 + rnd() * 0.005, i: [rnd(), 0.13 + rnd() * 0.15, i % 4 ? 0 : 1] });
    }
    this.uRib = { uT: { value: 0 }, uO: { value: 0 }, uP: { value: C.p }, uS: { value: C.s }, uA: { value: C.a } };
    this.rib = new THREE.Mesh(tubes(rb, 56, 4), new THREE.ShaderMaterial({ ...ADD, uniforms: this.uRib,
      vertexShader: `attribute float aU; attribute vec3 aI; varying float vU; varying vec3 vI; varying float vN; void main(){ vU = aU; vI = aI; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = smoothstep(1.4, 4.2, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uT, uO; uniform vec3 uP, uS, uA; varying float vU, vN; varying vec3 vI;
        void main(){ float d = fract(uT * vI.y + vI.x) - vU; if (d < 0.0) d += 1.0;
          float a = smoothstep(0.46, 0.0, d) * smoothstep(0.0, 0.05, d) * smoothstep(0.0, 0.14, vU) * smoothstep(1.0, 0.9, vU) * uO * vN;
          gl_FragColor = vec4(mix(mix(uP, uA, vI.z), uS, smoothstep(0.18, 0.0, d)) * 1.2, a);${OUT}}` }));
    this.rib.frustumCulled = false; G.add(this.rib);
    // —— thân người: kinh mạch, huyệt đạo, đan điền (nhấc theo người ngồi) ——
    const B = this.body = new THREE.Group(); G.add(B);
    const ml = []; PATHS.forEach((ps, ch) => ps.forEach(p => ml.push({ pts: p.map(x => V(...x)), r: 0.0066, i: [ch, 0, 0] })));
    this.uMer = { uT: { value: 0 }, uO: { value: 0 }, uP: { value: C.p }, uS: { value: C.s }, uA: { value: C.a }, uOpen: { value: this.open }, uFl: { value: 0 } };
    const FACE = 'vec3 o = normalize(vec3(P.x, (P.y - 0.75) * 0.35, P.z)); vec3 vd = normalize((inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - P); vF = smoothstep(-0.05, 0.45, dot(o, vd));';
    this.mer = new THREE.Mesh(tubes(ml, 36, 5), new THREE.ShaderMaterial({ ...ADD, depthTest: false, uniforms: this.uMer,
      vertexShader: `attribute float aU; attribute vec3 aI; varying float vU, vF, vO; uniform float uOpen[6]; void main(){ vec3 P = position; vU = aU; vO = uOpen[int(aI.x + 0.5)]; ${FACE} gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0); }`,
      fragmentShader: `uniform float uT, uO, uFl; uniform vec3 uP, uA, uS; varying float vU, vF, vO;
        void main(){ float w1 = pow(0.5 + 0.5 * sin(vU * 13.0 - uT * 2.1), 5.0), w2 = pow(0.5 + 0.5 * sin(vU * 7.0 + uT * 1.25), 4.0);
          float e = 0.55 + w1 * 0.7 + w2 * 0.3 + uFl; gl_FragColor = vec4(mix(mix(uP, uS, 0.2), uA, w1 * 0.55) * (1.35 + w1 * 0.9 + uFl), clamp(e * vF * vO * uO, 0.0, 1.0));${OUT}}` }));
    this.mer.renderOrder = 3; B.add(this.mer);
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(NODES.flatMap(n => n.slice(0, 3)), 3)); ng.setAttribute('aC', new THREE.Float32BufferAttribute(NODES.map(n => n[3]), 1));
    this.uNode = { ...this.uMer, uPx: this.uQi.uPx };
    const nodes = new THREE.Points(ng, new THREE.ShaderMaterial({ ...ADD, depthTest: false, uniforms: this.uNode,
      vertexShader: `attribute float aC; varying float vF, vO; uniform float uOpen[6], uPx, uT; void main(){ vec3 P = position; vO = uOpen[int(aC + 0.5)] * (0.85 + 0.15 * sin(uT * 2.1 + P.y * 9.0)); ${FACE} vec4 mv = modelViewMatrix * vec4(P, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 0.075 * uPx / -mv.z; }`,
      fragmentShader: `uniform vec3 uS, uA; uniform float uO; varying float vF, vO; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(uS, uA, 0.35) * 1.4, (exp(-d * d * 14.0) + 0.25 * exp(-d * d * 4.0) - 0.005) * vF * vO * uO);${OUT}}` }));
    nodes.renderOrder = 4; nodes.frustumCulled = false; B.add(nodes);
    const glow = glowTex(), spr = (col, y, z, s) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ ...ADD, map: glow, color: col, depthTest: false })); o.position.set(0, y, z); o.scale.setScalar(s); o.renderOrder = 4; B.add(o); return o; };
    this.core = new THREE.Group(); this.core.position.set(0, 0.47, 0.25); B.add(this.core);
    this.halo = spr(C.p, 0.47, 0.25, 0.6); this.seed = spr(0xffffff, 0.47, 0.25, 0.16); this.crown = spr(C.s, 1.3, -0.02, 0.4); this.crown.material.depthTest = true;
    const rm = this.ringM = new THREE.MeshBasicMaterial({ ...ADD, depthTest: false, color: C.s });
    this.r1 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.0028, 6, 48), rm); this.r2 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.0022, 6, 48), rm); this.r1.renderOrder = this.r2.renderOrder = 5; this.core.add(this.r1, this.r2);
    // —— đài sen ánh sáng: thêm một lớp cánh ở tầng 10, 30, 50 ——
    const pg = petalGeo(), d = new THREE.Object3D(); this.uPet = { uO: { value: 0 }, uP: { value: C.p }, uS: { value: C.s }, uA: { value: C.a }, uT: { value: 0 } };
    const pm = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: this.uPet,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform vec3 uP, uS, uA; uniform float uO, uT; void main(){ float e = smoothstep(0.72, 1.0, abs(vU.x)) + smoothstep(0.86, 1.0, vU.y), v = smoothstep(0.06, 0.0, abs(vU.x)) * 0.35, a = (0.1 + 0.3 * vU.y * vU.y + e * 0.55 + v) * smoothstep(0.0, 0.25, vU.y);
        gl_FragColor = vec4(mix(uP, uS, clamp(e * 0.6 + vU.y * 0.3, 0.0, 1.0)), a * uO * (0.9 + 0.1 * sin(uT * 1.3 + vU.y * 5.0)));${OUT}}` });
    this.petals = [[9, 1, 0.13], [12, 1.28, 0.02], [16, 1.62, -0.1]].map(([n, s, y], k) => {
      const m = new THREE.InstancedMesh(pg, pm, n); for (let i = 0; i < n; i++) { d.rotation.y = (i + k * 0.5) / n * 6.2832; d.scale.set(s, s * (1 - k * 0.25), s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
      m.position.y = y; m.frustumCulled = false; G.add(m); return m;
    });
    // —— trận đồ dưới người & vòng thở: vòng vàng co khít mép trận đúng lúc cần chạm ——
    this.man = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3), new THREE.MeshBasicMaterial({ ...ADD, map: mandalaTex(), color: C.p, side: THREE.DoubleSide })); this.man.rotation.x = -Math.PI / 2; G.add(this.man);
    const rg = this.rg = new THREE.RingGeometry(0.988, 1, 96), mk = (g, c) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...ADD, color: c, side: THREE.DoubleSide, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.01; G.add(m); return m; };
    this.br = mk(rg, C.a); this.rip = [0, 0.5].map(p => { const m = mk(rg, C.p); m.userData.p = p; return m; }); this.wv = [0, 1, 2].map(() => { const m = mk(new THREE.RingGeometry(0.93, 1, 96), C.s); m.visible = false; return m; });
    // —— ánh sáng: viền lạnh sau lưng, đan điền hắt lên áo và mặt ——
    this.hemi = new THREE.HemisphereLight(0x8fb4dc, 0x10141c, 0); this.key = new THREE.DirectionalLight(0xf4e6cf, 0); this.rim = new THREE.DirectionalLight(0xffffff, 0); this.rim2 = new THREE.DirectionalLight(0xffffff, 0);
    this.dan = new THREE.PointLight(0xffffff, 0, 5, 1.6); this.dan.position.set(0, 0.55, 0.75);
    this.key.position.set(3.4, 4.2, 2.2); this.rim.position.set(-2.8, 3, -3.6); this.rim2.position.set(3, 1.6, -3);
    for (const l of [this.key, this.rim, this.rim2]) { G.add(l, l.target); } G.add(this.hemi, this.dan);
    this.setQi(0);
  }
  setQi(i) {
    const q = QI[i] || QI[0]; this.pal = i;
    this.c.p.set(q.p); this.c.s.set(q.s); this.c.a.set(q.a); this.bg.set(q.v);
    this.halo.material.color.copy(this.c.p); this.seed.material.color.copy(this.c.a).lerp(new THREE.Color(1, 1, 1), 0.45); this.crown.material.color.copy(this.c.s); this.ringM.color.copy(this.c.s);
    this.man.material.color.copy(this.c.p); this.br.material.color.copy(this.c.a); for (const m of this.rip) m.material.color.copy(this.c.p); for (const m of this.wv) m.material.color.copy(this.c.s);
    this.rim.color.copy(this.c.s); this.rim2.color.copy(this.c.p); this.dan.color.copy(this.c.p).lerp(this.c.s, 0.25);
  }
  // số lượng theo mức đồ họa
  setQuality(q) {
    this.stars.geometry.setDrawRange(0, q === 'high' ? 4600 : q === 'med' ? 3200 : 1800);
    this.qi.geometry.setDrawRange(0, q === 'high' ? 2600 : q === 'med' ? 1700 : 900);
  }
  place(pos, yaw) { this.g.position.copy(pos); this.g.rotation.y = yaw; }
  // nhịp đúng, lên tầng, thông mạch: sóng sáng lan ra
  pulse(k) { // 1 nhịp hoàn mỹ · 2 lên tầng · 3 thông mạch
    this.flash = Math.max(this.flash, [0, 0.45, 1, 1.6][k]); this.surge = Math.max(this.surge, [0, 0.5, 1.4, 2.4][k]);
    for (let i = 0; i < k; i++) this.waves.push({ t: -i * 0.18, r: 2.5 + k * 2, o: 0.25 + k * 0.15 });
  }
  /** s: {on, breath 0..1, combo, tier, h, pr, fov} */
  update(dt, s) {
    // vào: khoảng 1,6 giây; ra: nhanh hơn để kịp đánh
    this.mix = Math.min(1, Math.max(0, this.mix + (s.on ? dt / 1.6 : -dt / 0.6)));
    const m = this.mix, sky = smooth(0.22, 0.8, m), lit = smooth(0.5, 1, m), b = s.breath, t = this.t += dt;
    this.flash *= Math.exp(-dt * 2.4); this.surge *= Math.exp(-dt * 1.5); const F = this.flash, cb = s.combo || 0;
    this.flow += dt * (0.06 + b * 0.035) * (1 + cb * 0.14 + this.surge * 1.6);
    this.uStar.uT.value = this.uQi.uT.value = this.uMer.uT.value = this.uPet.uT.value = t; this.uRib.uT.value += dt * (1 + cb * 0.12 + this.surge);
    this.uQi.uF.value = this.flow; this.uQi.uPx.value = s.h * s.pr * 0.5 / Math.tan(s.fov * Math.PI / 360); this.uStar.uR.value = s.pr * Math.max(0.8, s.h / 720);
    this.uStar.uO.value = sky; this.uQi.uO.value = sky * (0.95 + b * 0.25 + F * 0.3); this.uRib.uO.value = sky * (0.5 + b * 0.2 + cb * 0.05);
    this.stars.rotation.y = t * 0.006; this.rib.rotation.y = t * 0.035;
    for (let i = 0; i < 6; i++) { const want = s.tier > i ? 1 : 0.3; this.open[i] += (want - this.open[i]) * Math.min(1, dt * 1.2); }
    const glow = lit * (0.62 + b * 0.38);
    this.uMer.uO.value = glow; this.uMer.uFl.value = F * 0.6;
    this.lift = lit * (0.12 + Math.sin(t * 0.6) * 0.03); this.body.position.y = this.lift;
    this.core.rotation.y = t * 0.55; this.r1.rotation.set(t * 0.48, 0, t * 0.25); this.r2.rotation.set(1.25, -t * 0.62, Math.sin(t * 0.4) * 0.35); this.ringM.opacity = lit * (0.45 + F * 0.3);
    this.halo.scale.setScalar(0.5 + b * 0.16 + cb * 0.03 + F * 0.35); this.halo.material.opacity = glow * 0.75; this.seed.scale.setScalar(0.13 + b * 0.05 + F * 0.08); this.seed.material.opacity = lit * 0.95;
    this.crown.scale.setScalar(0.34 + b * 0.08 + F * 0.4); this.crown.material.opacity = glow * (s.tier >= 6 ? 0.7 : 0.28) + F * 0.3 * lit;
    this.petals.forEach((p, i) => { p.visible = s.tier >= 1 + i * 2; p.rotation.y = (i % 2 ? -1 : 1) * t * 0.05; }); this.uPet.uO.value = lit * (0.42 + b * 0.2 + F * 0.4);
    this.man.rotation.z = t * 0.065; this.man.material.opacity = lit * (0.36 + b * 0.16 + F * 0.4);
    const k = 1.55 + (1 - b) * 2.3; this.br.scale.setScalar(k); this.br.material.opacity = lit * (0.25 + b * 0.55);
    for (const r of this.rip) { const c = (t * 0.13 + r.userData.p) % 1; r.scale.setScalar(1.7 + (1 - c) * 5); r.material.opacity = Math.sin(c * Math.PI) * 0.16 * lit; }
    this.waves = this.waves.filter(w => (w.t += dt / 1.3) < 1);
    this.wv.forEach((o, i) => { const w = this.waves[this.waves.length - 1 - i]; o.visible = !!w && w.t > 0; if (o.visible) { const e = 1 - Math.pow(1 - w.t, 3); o.scale.setScalar(0.6 + w.r * e); o.material.opacity = w.o * (1 - w.t) * lit; } });
    this.hemi.intensity = lit * 0.1; this.key.intensity = lit * 0.19; this.rim.intensity = lit * 0.8; this.rim2.intensity = lit * 0.45; this.dan.intensity = lit * (0.045 + b * 0.05 + F * 0.1);
    this.storm?.update(dt, sky);
  }
  // vẽ thay cho cảnh thường: nửa đầu phủ tối dần lên thế giới, nửa sau chỉ còn hư không và người ngồi
  render(r, world, cam, who) {
    this.storm?.face(cam);
    const m = this.mix;
    if (m < 0.5) {
      r.render(world, cam); r.autoClear = false;
      this.darkM.opacity = smooth(0, 0.48, m); r.render(this.dark, this.ortho); r.clearDepth(); this.scene.background = null; r.render(this.scene, cam); r.autoClear = true; return;
    }
    this.scene.background = this.bg;
    const y = who?.position.y, rim = U.uRim.value.getHex(), rk = U.uRimK.value;
    if (who) { this.scene.add(who); who.position.y = y + this.lift; }
    U.uRim.value.copy(this.c.p).lerp(this.c.s, 0.4); U.uRimK.value = 0.75 * smooth(0.5, 1, m);
    r.render(this.scene, cam);
    U.uRim.value.setHex(rim); U.uRimK.value = rk;
    if (who) { who.position.y = y; world.add(who); }
  }
}
