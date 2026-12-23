// Vân Kiếm Lục — dáng người: mặt vẽ tay, tóc dải, áo lụa nhiều lớp. Dựng một lần cho mỗi vẻ ngoài rồi dùng chung khối
import * as THREE from 'three';
const V3 = THREE.Vector3;
let D = 1; // độ chi tiết: 1 cho người chơi, nhỏ hơn cho đối thủ và dân làng
// dải thon uốn theo đường cong: tóc, viền áo, dây lụa
function strand(pts, w, th = 0.45, face = [0, 0, 1], N = 16) {
  N = Math.max(6, Math.round(N * D));
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), pos = [], idx = [], R = D < 1 ? 5 : 7, F = new V3(...face);
  for (let i = 0; i <= N; i++) {
    const k = i / N, p = c.getPoint(k), T = c.getTangent(k), S = new V3().crossVectors(T, F).normalize(), U = new V3().crossVectors(S, T).normalize();
    const q = k * (w.length - 1), j = Math.min(w.length - 2, Math.floor(q)), r = w[j] + (w[j + 1] - w[j]) * (q - j);
    for (let a = 0; a < R; a++) { const t = a / R * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r * th; pos.push(p.x + S.x * x + U.x * y, p.y + S.y * x + U.y * y, p.z + S.z * x + U.z * y); }
  }
  for (let i = 0; i < N; i++) for (let a = 0; a < R; a++) { const b = (a + 1) % R, p = i * R; idx.push(p + a, p + b, p + R + a, p + b, p + R + b, p + R + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// vạt áo xếp ly, có thể mở phía trước; màu chuyển dần xuống gấu
function cloth({ y0 = 0, y1, r0, r1, pl = 14, amp = 0.03, open = 0, c0, c1, trim, flat = 0.8, back = 0, drop = 0 }) {
  const N = D < 1 ? 44 : 72, H = D < 1 ? 7 : 12, pos = [], col = [], idx = [], A = new THREE.Color(c0), B = new THREE.Color(c1), Tm = new THREE.Color(trim ?? c1);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) {
    const k = j / H, u = i / N, a = open + u * (Math.PI * 2 - open * 2), f = Math.pow(k, 0.8);
    const r = r0 + (r1 - r0) * f + Math.cos(a * pl) * amp * k + Math.cos(a * 3 + 1) * amp * 0.6 * k, bk = (1 - Math.cos(a)) / 2;
    const y = y0 + (y1 - y0 - drop * bk) * k;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r * flat - back * bk * k);
    const edge = j >= H - 0 || (open && (i < 2 || i > N - 2)), c = edge ? Tm : A.clone().lerp(B, Math.pow(k, 1.8)); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i; idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lathe = (p, n = D < 1 ? 16 : 28) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n);
function headGeo(ph0 = 0, phL = Math.PI * 2, t0 = 0, tL = Math.PI, k = 1) {
  const g = new THREE.SphereGeometry(1, D < 1 ? 22 : 34, D < 1 ? 16 : 26, ph0, phL, t0, tL), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const d = Math.max(0, -y), n = 1 - 0.42 * Math.pow(d, 1.7); x *= n; z = z * (1 - 0.22 * d * d) + d * d * 0.12; p.setXYZ(i, x * 0.148 * k, y * 0.182 * k, z * 0.158 * k); }
  g.computeVertexNormals(); return g;
}
function faceTex(V, shut) {
  const c = document.createElement('canvas'), z = D < 1 ? 512 : 1024; c.width = c.height = z; const x = c.getContext('2d'); x.scale(z / 1024, z / 1024);
  for (const s of [-1, 1]) {
    x.save(); x.translate(512 + s * 178, 470); x.scale(s, 1); // mắt: đuôi mắt hướng ra ngoài
    if (shut) { // nhắm mắt nhập định: mi cong xuống, hàng mi dài
      x.strokeStyle = '#17121a'; x.lineCap = 'round'; x.lineWidth = 15; x.beginPath(); x.moveTo(-86, 14); x.quadraticCurveTo(10, 62, 108, 8); x.stroke();
      x.lineWidth = 7; for (const [a, b, d, e] of [[60, 34, 78, 56], [84, 24, 106, 42], [104, 10, 130, 22]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
    } else {
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-88, 14); x.quadraticCurveTo(-30, -66, 60, -46); x.quadraticCurveTo(98, -30, 104, -8); x.quadraticCurveTo(66, 56, -14, 54); x.quadraticCurveTo(-70, 46, -88, 14); x.fill(); x.save(); x.clip();
    const g = x.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, V.eye0); g.addColorStop(1, V.eye1); x.fillStyle = g; x.beginPath(); x.ellipse(8, 0, 48, 62, 0, 0, 7); x.fill();
    x.fillStyle = '#0c0a12'; x.beginPath(); x.ellipse(8, -2, 21, 30, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(20,12,24,.35)'; x.fillRect(-110, -70, 230, 34);
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(8 - s * 16, -20, 14, 17, 0, 0, 7); x.fill(); x.beginPath(); x.arc(8 + s * 18, 24, 7, 0, 7); x.fill();
    x.strokeStyle = '#17121a'; x.lineCap = 'round'; x.lineWidth = 17; x.beginPath(); x.moveTo(-90, 12); x.quadraticCurveTo(-30, -70, 60, -50); x.quadraticCurveTo(100, -34, 124, -18); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(-10, 56); x.quadraticCurveTo(60, 54, 100, 2); x.stroke(); x.lineWidth = 4; x.strokeStyle = 'rgba(90,50,50,.55)'; x.beginPath(); x.moveTo(-50, -62); x.quadraticCurveTo(20, -92, 92, -56); x.stroke();
    }
    x.fillStyle = V.brow; x.beginPath(); x.moveTo(-86, -104 + V.stern * 26); x.quadraticCurveTo(10, -156, 128, -118 - V.stern * 14); x.quadraticCurveTo(20, -130, -84, -84 + V.stern * 26); x.fill();
    const b = x.createRadialGradient(20, 110, 5, 20, 110, 90); b.addColorStop(0, 'rgba(235,110,100,.26)'); b.addColorStop(1, 'rgba(235,110,100,0)'); x.fillStyle = b; x.fillRect(-100, 20, 240, 190); x.restore();
  }
  x.strokeStyle = 'rgba(150,80,66,.6)'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(506, 628); x.lineTo(524, 634); x.stroke();
  x.strokeStyle = '#8a3f3c'; x.lineWidth = 8; x.beginPath(); x.moveTo(452, 742); x.quadraticCurveTo(512, 742 + V.smile, 574, 738); x.stroke(); x.fillStyle = 'rgba(200,100,90,.35)'; x.beginPath(); x.ellipse(512, 768, 34, 8, 0, 0, 7); x.fill();
  if (V.mark) { x.fillStyle = V.mark; x.beginPath(); x.moveTo(512, 210); x.quadraticCurveTo(536, 262, 512, 322); x.quadraticCurveTo(488, 262, 512, 210); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Bạch Y Kiếm Tiên: vẻ mặc định của người chơi
const TIEN = { eye0: '#1d4a5a', eye1: '#6fe0d0', brow: '#2a2228', stern: 0, smile: 14, mark: '#e0524a', hair: 0x2a2630, hi: 0x4a4658, robe: 0xe4eef0, robe2: 0x7fd6c8, inner: 0xdff3ee, hem: 0xb9ebe0, trim: 0x2f9a8c, belt: 0x2a7a72, metal: 0xe8c878, skin: 0xffe2cc, wide: 1, long: 1 };
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const hx = n => '#' + n.toString(16).padStart(6, '0');
// vẻ ngoài từ bảng màu áo: robe, robe2, hair + tùy chọn wide (tay áo rộng), long (tóc xõa), stern, eye
function styleOf(L) {
  if (L.robe === undefined) return TIEN;
  const r = L.robe, q = L.robe2 ?? 0x2f8a7e, hr = L.hair ?? 0x1b1820, light = new THREE.Color(r).getHSL({}).l > 0.45, eye = L.eye ?? 0x8a5a3a;
  return { eye0: hx(mix(eye, 0x120a10, 0.7)), eye1: hx(eye), brow: hx(mix(hr, 0x1a1216, 0.35)), stern: L.stern ?? 0, smile: L.stern ? -2 : 14, mark: L.mark ? hx(L.mark) : null, hair: hr, hi: mix(hr, 0x9aa0c0, 0.22),
    robe: r, robe2: mix(r, q, 0.62), inner: light ? mix(r, 0xffffff, 0.45) : mix(r, 0x0c0e16, 0.45), hem: mix(r, q, 0.35), trim: q, belt: mix(q, 0x101418, 0.35), metal: 0xe0b860, skin: L.skin ?? 0xfbdac0, wide: L.wide ?? 1, long: L.long ?? 1, armor: L.armor, cape: L.cape };
}
function build(h, V, M, part) {
  const A = !!V.wide, DS = { side: THREE.DoubleSide };
  const vc = M.get(0xffffff, { vertexColors: true, ...DS }), skin = M.get(V.skin, { emissive: 0x33231c }), hair = M.get(V.hair, DS), hi = M.get(V.hi, DS), robe = M.get(V.robe, DS), robe2 = M.get(V.robe2, DS), inner = M.get(V.inner, DS), trim = M.get(V.trim, DS), belt = M.get(V.belt, DS), metal = M.get(V.metal, { emissive: 0x4a3000 }), dark = M.get(0x1c1a22);
  const S = new THREE.SphereGeometry(1, D < 1 ? 12 : 18, D < 1 ? 8 : 12), O = [0, 0, 0], I = [1, 1, 1];
  // chân & ủng
  h.legs.forEach(g => { part(g, lathe([[0.075, 0.02], [0.085, -0.2], [0.066, -0.5], [0.07, -0.55]]), inner, O, I); part(g, lathe([[0.078, -0.45], [0.072, -0.5], [0.06, -0.72], [0.056, -0.86]]), A ? robe : dark, O, I); part(g, S, A ? robe : dark, [0, -0.86, 0.045], [0.06, 0.05, 0.13]); part(g, S, trim, [0, -0.892, 0.045], [0.062, 0.02, 0.134]); });
  // vạt áo: lớp trong + áo khoác mở trước
  part(h.skirt, cloth({ y1: A ? -0.8 : -0.62, r0: 0.15, r1: A ? 0.33 : 0.27, pl: 18, amp: 0.016, c0: V.inner, c1: A ? V.hem : V.robe2, trim: V.trim }), vc, O, I);
  part(h.skirt, cloth({ y0: 0.03, y1: A ? -0.79 : -0.72, r0: 0.168, r1: A ? 0.42 : 0.37, pl: 11, amp: 0.028, open: A ? 0.5 : 0.62, c0: V.robe, c1: V.robe2, trim: V.trim, back: A ? 0.12 : 0.08, drop: 0.04 }), vc, O, I);
  // thân trên: eo thon, vai xuôi
  const c = h.chest; part(c, lathe([[0.158, -0.02], [0.15, 0.08], [0.168, 0.2], [0.196, 0.34], [0.2, 0.43], [0.18, 0.51], [0.12, 0.565], [0.06, 0.585]]), robe, O, [1, 1, 0.76]);
  part(c, lathe([[0.05, 0], [0.047, 0.16]]), skin, [0, 0.52, 0], I);
  // cổ áo chéo ba lớp
  const PR = [[-0.02, 0.158], [0.08, 0.15], [0.2, 0.168], [0.34, 0.196], [0.43, 0.2], [0.51, 0.18], [0.565, 0.12], [0.585, 0.075], [0.63, 0.066]];
  const surf = (x, y, o) => { let r = 0.06; for (let k = 0; k < PR.length - 1; k++) if (y >= PR[k][0] && y <= PR[k + 1][0]) r = PR[k][1] + (PR[k + 1][1] - PR[k][1]) * (y - PR[k][0]) / (PR[k + 1][0] - PR[k][0]); return [x, y, 0.76 * Math.sqrt(Math.max(0, r * r - x * x)) + o]; };
  const wrap = (s, w, m, o, end, dx = 0) => { const P = [[0.05 * s, 0.625, -0.045]]; for (let k = 0; k <= 9; k++) { const q = k / 9, y = 0.6 + (end - 0.6) * q, x = s * (0.064 + dx - (0.6 - y) * 0.36); P.push(surf(x, y, o)); } part(c, strand(P, [w * 0.7, w, w, w], 0.2, [0, 0.25, 1], 34), m, O, I); };
  wrap(-1, 0.022, inner, 0.001, 0.42); wrap(1, 0.022, inner, 0.003, 0.4); wrap(-1, 0.022, trim, 0.012, 0.36, 0.03); wrap(1, 0.024, trim, 0.018, 0.1, 0.024); wrap(1, 0.006, metal, 0.022, 0.1, 0.055);
  // đai lưng, ngọc bội, dải buông
  part(c, lathe([[0.158, 0.0], [0.166, 0.01], [0.164, 0.1], [0.156, 0.11]]), belt, O, [1, 1, 0.8]); part(c, lathe([[0.168, 0.045], [0.171, 0.055], [0.168, 0.065]]), metal, O, [1, 1, 0.8]); part(c, S, A ? M.get(0x7fe8c8, { emissive: 0x1a5a4a }) : metal, [0, 0.055, 0.135], [0.034, 0.034, 0.014]);
  const sk = h.skirt; for (const [x, l, m] of [[0.03, 0.55, belt], [-0.025, 0.46, trim]]) part(sk, strand([[x, 0.02, 0.136], [x * 1.6, -0.14, 0.2], [x * 2.2, -0.3, 0.245], [x * 2.4, -l, 0.29]], [0.014, 0.026, 0.03, 0.036], 0.14, [0, 0.3, 1]), m, O, I);
  part(sk, S, M.get(0x8ff0d0, { emissive: 0x1a5a4a }), [-0.13, -0.17, 0.165], [0.03, 0.036, 0.012]); part(sk, strand([[-0.13, -0.2, 0.17], [-0.135, -0.28, 0.2], [-0.13, -0.38, 0.22]], [0.006, 0.013, 0.004], 0.8), M.get(0xe0524a), O, I);
  // tay áo rộng
  h.arms.forEach((a, i) => {
    const s = i ? 1 : -1; a.sh.position.set(0.2 * s, 0.485, 0);
    part(a.sh, lathe([[0.01, 0.075], [0.05, 0.066], [0.078, 0.02], [0.078, -0.12], [0.088, -0.31]]), robe, O, I);
    if (A) { const g = lathe([[0.088, 0.02], [0.105, -0.08], [0.14, -0.2], [0.17, -0.27]]), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const d = Math.max(0, -p.getY(k)) / 0.27, z = p.getZ(k); if (z < 0) { p.setZ(k, z * (1 + d * 0.75)); p.setY(k, p.getY(k) - d * d * 0.09 * Math.min(1, -z * 9)); } p.setX(k, p.getX(k) * (1 - d * 0.35)); } g.computeVertexNormals(); part(a.el, g, robe, O, I);
      const e = g.clone(); part(a.el, e, trim, [0, -0.008, 0], [1.012, 1.02, 1.012]); part(a.el, g, robe, [0, 0.012, 0], [1.03, 0.97, 1.03]); }
    else { part(a.el, lathe([[0.086, 0.03], [0.074, -0.06], [0.056, -0.09]]), robe, O, I); part(a.el, lathe([[0.058, -0.06], [0.066, -0.08], [0.052, -0.25], [0.058, -0.265]]), dark, O, I); for (const y of [-0.08, -0.165, -0.25]) part(a.el, new THREE.TorusGeometry(0.058, 0.008, 6, 20), metal, [0, y, 0], I, [Math.PI / 2, 0, 0]);
      if (V.armor) for (let k = 0; k < 3; k++) { const pl = new THREE.SphereGeometry(1, 22, 8, 0, Math.PI * 2, 0, 1.15); part(a.sh, pl, dark, [0.018 * s + 0.012 * k * s, 0.035 - k * 0.055, 0], [0.108 + k * 0.006, 0.09, 0.118], [0, 0, -0.45 * s]); part(a.sh, new THREE.TorusGeometry(1, 0.05, 6, 28), metal, [0.018 * s + 0.012 * k * s + 0.016 * s, 0.07 - k * 0.055, 0], [0.1 + k * 0.006, 0.108, 0.12], [Math.PI / 2, 0.45 * s, 0]); } }
    part(a.hand, S, skin, [0, 0.01, 0], [0.03, 0.045, 0.038]); part(a.hand, strand([[-0.012 * s, 0.0, 0.03], [-0.02 * s, -0.03, 0.035], [-0.018 * s, -0.055, 0.02]], [0.012, 0.012, 0.007], 1), skin, O, I); part(a.hand, S, skin, [0, -0.035, 0.012], [0.026, 0.034, 0.03]); part(a.el, lathe([[0.04, -0.1], [0.03, -0.29]]), skin, O, I);
  });
  if (V.cape) part(c, cloth({ y0: 0.5, y1: -0.62, r0: 0.17, r1: 0.4, pl: 9, amp: 0.03, open: 1.75, c0: 0xa82432, c1: 0x5a0f1a, trim: V.trim, back: 0.22, flat: 0.8 }), vc, [0, 0, -0.03], I); // áo choàng
  // đầu
  const e = h.head; e.position.y = 0.755; e.scale.setScalar(1.12); part(e, headGeo(), skin, O, I);
  part(e, headGeo(Math.PI / 2 - 1.05, 2.1, Math.PI * 0.24, Math.PI * 0.56, 1.012), h.faceM, O, I);
  part(e, S, skin, [0, -0.036, 0.158], [0.011, 0.014, 0.012]); for (const s of [-1, 1]) { part(e, S, skin, [0.143 * s, -0.015, -0.005], [0.016, 0.038, 0.026]); part(e, S, metal, [0.148 * s, -0.062, 0], 0.008); }
  // tóc: lớp ôm đầu, mái, tóc mai, sau gáy
  const cap = new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55); part(e, cap, hair, [0, 0.022, -0.016], [0.158, 0.18, 0.168], [-0.62, 0, 0]); part(e, S, hair, [0, 0.0, -0.05], [0.15, 0.17, 0.125]);
  const L = (p, w, m = hair, th = 0.4, f = [0, 0.2, 1]) => part(e, strand(p, w, th, f), m, O, I);
  const bang = V.long ? [[-1, 0.02, 0.118, 0.0], [-1, 0.05, 0.15, -0.09], [1, 0.02, 0.11, 0.01], [1, 0.05, 0.148, -0.08], [1, 0.0, 0.045, 0.075]] : [[-1, 0.0, 0.05, 0.05], [-1, 0.04, 0.11, 0.0], [-1, 0.07, 0.148, -0.07], [1, 0.02, 0.095, 0.035], [1, 0.06, 0.148, -0.05]];
  for (const [s, x0, x1, y1] of bang) L([[s * x0 * 0.6, 0.198, 0.02], [s * (x0 * 0.9 + x1 * 0.25), 0.175, 0.115], [s * x1 * 0.8, 0.1, 0.158 - x1 * 0.25], [s * x1 * 1.04, y1, 0.158 - x1 * 0.5]], [0.024, 0.038, 0.026, 0.002]);
  for (const s of [-1, 1]) { L([[s * 0.13, 0.1, 0.06], [s * 0.156, -0.04, 0.062], [s * 0.15, -0.2, 0.075], [s * 0.128, V.long ? -0.4 : -0.26, 0.085]], [0.024, 0.026, 0.02, 0.002]); L([[s * 0.06, 0.196, 0.045], [s * 0.112, 0.155, 0.083], [s * 0.144, 0.07, 0.06]], [0.004, 0.009, 0.002], hi, 0.5); }
  const t0 = h.tail[0], T = (p, w, m = hair) => part(t0, strand(p, w, 0.5, [0, 0, 1], 22), m, O, I);
  if (V.long) { // búi nửa đầu + tóc xõa dài
    part(e, S, hair, [0, 0.222, -0.04], [0.058, 0.052, 0.058]); part(e, lathe([[0.05, -0.02], [0.056, 0.0], [0.05, 0.02]]), metal, [0, 0.205, -0.04], I); for (let k = -2; k <= 2; k++) part(e, new THREE.ConeGeometry(0.012, 0.07 - Math.abs(k) * 0.014, 5), metal, [k * 0.02, 0.236 - Math.abs(k) * 0.004, 0.012 - Math.abs(k) * 0.006], I, [0.1, 0, -k * 0.22]); part(e, strand([[-0.12, 0.226, -0.04], [0, 0.222, -0.04], [0.12, 0.226, -0.04]], [0.003, 0.006, 0.009], 1), metal, O, I);
    t0.position.set(0, -0.12, 0.03); for (let k = -3; k <= 3; k++) T([[k * 0.03, 0.06, 0.02 - Math.abs(k) * 0.01], [k * 0.038, -0.18, -0.055], [k * 0.05, -0.45, -0.05], [k * 0.045 + (k % 2) * 0.02, -0.82 + Math.abs(k) * 0.05, -0.13]], [0.04, 0.05, 0.043, 0.004], k % 3 === 1 ? hi : hair);
    for (const s of [-1, 1]) T([[s * 0.02, 0.2, 0.05], [s * 0.07, 0.0, -0.07], [s * 0.09, -0.32, -0.13], [s * 0.13, -0.62, -0.13]], [0.01, 0.014, 0.017, 0.012], robe2);
  } else { // đuôi ngựa cao buộc khăn đỏ
    t0.position.set(0, 0.02, 0.02); part(e, lathe([[0.04, -0.03], [0.046, 0], [0.04, 0.03]]), metal, [0, 0.185, -0.12], I, [-0.8, 0, 0]);
    for (let k = -2; k <= 2; k++) T([[k * 0.01, 0.0, 0.0], [k * 0.026, 0.075, -0.09], [k * 0.04, -0.12, -0.16], [k * 0.036 + 0.02, -0.4, -0.15], [k * 0.05 + 0.03, -0.66 + Math.abs(k) * 0.06, -0.2]], [0.024, 0.042, 0.042, 0.032, 0.003], k === 1 ? hi : hair);
    for (const s of [-1, 1]) T([[0, 0.02, 0], [s * 0.07, 0.03, -0.09], [s * 0.1, -0.2, -0.16], [s * 0.15, -0.44, -0.13]], [0.008, 0.016, 0.018, 0.012], belt);
  }
  // kiếm
  const w = h.sword, bm = h.bladeM;
  part(w, new THREE.CylinderGeometry(0.02, 0.034, 0.88, 4), bm, [0, 0.55, 0], [1, 1, 0.3]); part(w, new THREE.ConeGeometry(0.02, 0.13, 4), bm, [0, 1.055, 0], [1, 1, 0.3]); part(w, new THREE.CylinderGeometry(0.005, 0.007, 0.76, 6), metal, [0, 0.5, 0], [1, 1, 1.9]);
  part(w, new THREE.CylinderGeometry(0.016, 0.018, 0.2, 10), belt, [0, -0.02, 0], I); part(w, S, metal, [0, -0.135, 0], 0.028); for (const s of [-1, 1]) part(w, strand([[0, 0.085, 0], [0.05 * s, 0.09, 0], [0.09 * s, 0.125, 0], [0.1 * s, 0.165, 0]], [0.022, 0.02, 0.014, 0.003], 0.8), metal, O, I); part(w, S, A ? M.get(0x7fe8c8, { emissive: 0x2a8a70 }) : M.get(0xff5a4a, { emissive: 0x8a1a10 }), [0, 0.095, 0.0], [0.018, 0.022, 0.024]);
  part(w, strand([[0, -0.15, 0], [0.02, -0.25, 0], [0.0, -0.38, 0.01]], [0.004, 0.012, 0.003], 0.8), M.get(A ? 0x3fb8a8 : 0xd8343a), O, I);
}
// áo xòe khi xếp bằng: hai gối nhô hai bên, vạt trước trũng, gấu chạm đất
const seatAt = (a, k) => {
  const m = Math.abs(a), knee = Math.exp(-Math.pow((m - 1.0) / 0.42, 2)), back = Math.min(1, Math.max(0, m - 1.9) / 0.7), front = Math.exp(-Math.pow(m / 0.34, 2));
  const R = 0.44 + 0.2 * knee - 0.05 * back - 0.03 * front, fold = (Math.sin(a * 17) * 0.013 + Math.sin(a * 9 + 1.3) * 0.015) * Math.pow(k, 1.6), r = 0.135 + (R - 0.135) * Math.pow(k, 0.86) + fold;
  const y = -0.3 + 0.36 * (1 - Math.pow(k, 1.15 + 2.3 * knee)) - 0.05 * front * Math.sin(k * Math.PI) + (k > 0.9 ? Math.abs(Math.sin(a * 8.5)) * 0.012 : 0);
  return [Math.sin(a) * r, y, Math.cos(a) * r * 0.96 + 0.03 * k];
};
function seatGeo(V) {
  const N = D < 1 ? 48 : 84, H = 16, pos = [], col = [], idx = [], A = new THREE.Color(V.robe), B = new THREE.Color(V.robe2), T = new THREE.Color(V.trim);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) { const k = j / H, c = j === H ? T : A.clone().lerp(B, Math.pow(k, 2.4)); pos.push(...seatAt((i / N) * Math.PI * 2 - Math.PI, k)); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i; idx.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // hai nẹp vạt trước và dải thắt lưng rủ theo mặt áo
  const line = (a0, a1, k1, w, c) => new THREE.Mesh(strand(Array.from({ length: 9 }, (_, i) => { const q = i / 8, p = seatAt(a0 + (a1 - a0) * q, 0.04 + (k1 - 0.04) * q); return [p[0], p[1] + 0.006, p[2] + 0.006]; }), [w * 0.8, w, w, w], 0.18, [0, 0.8, 0.6], 24), new THREE.MeshBasicMaterial({ color: c }));
  const l = [new THREE.Mesh(g, new THREE.MeshBasicMaterial()), line(0.12, 0.42, 1, 0.018, V.trim), line(-0.12, -0.42, 1, 0.018, V.trim), line(0.06, 0.1, 0.86, 0.026, V.belt), line(-0.1, -0.07, 0.7, 0.022, V.trim)], out = join(l);
  for (const o of l) { o.geometry.dispose(); o.material.dispose(); } return out;
}
// gộp các khối con của một khớp theo loại vật liệu; màu nằm trong đỉnh
function join(list) {
  let nv = 0, ni = 0; for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, q = 0;
  for (const o of list) {
    o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix), n = g.attributes.position.count, col = g.attributes.color, m = o.material.color;
    P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, v * 2);
    for (let i = 0; i < n; i++) { C[(v + i) * 3] = m.r * (col ? col.getX(i) : 1); C[(v + i) * 3 + 1] = m.g * (col ? col.getY(i) : 1); C[(v + i) * 3 + 2] = m.b * (col ? col.getZ(i) : 1); }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[q + i] = ix[i] + v; v += n; q += ix.length;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(new THREE.BufferAttribute(nv > 65535 ? I : new Uint16Array(I), 1)); g.computeBoundingSphere(); return g;
}
const bones = h => [h.skirt, h.chest, h.head, h.sword, ...h.legs, h.tail[0], ...h.arms.flatMap(a => [a.sh, a.el, a.hand])];
const TPL = new Map();
function template(h, L, M, part) {
  const key = JSON.stringify(L); let T = TPL.get(key);
  if (T) { TPL.delete(key); TPL.set(key, T); return T; }
  D = L.lite ? 0.6 : 1;
  const V = styleOf(L), src = new Set(); T = { V, d: D, bones: [], face: null, lid: null, seat: null };
  h.faceM = M.get(0xffffff); build(h, V, M, part);
  bones(h).forEach(b => {
    const by = new Map();
    for (const o of b.children.slice()) if (o.isMesh) { const m = o.material, k = m === h.faceM ? 'face' : m === h.bladeM ? 'blade' : m.emissive.getHex(); if (!by.has(k)) by.set(k, []); by.get(k).push(o); b.remove(o); src.add(o.geometry); }
    T.bones.push({ p: b.position.clone(), s: b.scale.x, l: [...by].map(([k, l]) => [k, join(l)]) });
  });
  src.forEach(g => g.dispose()); T.face = faceTex(V);
  TPL.set(key, T);
  if (TPL.size > 18) { const [k, o] = TPL.entries().next().value; TPL.delete(k); o.face.dispose(); o.lid?.dispose(); o.seat?.dispose(); for (const b of o.bones) for (const [, g] of b.l) g.dispose(); }
  return T;
}
/** Mặc áo, đội tóc, vẽ mặt cho khung xương h. L: {} là Bạch Y Kiếm Tiên; có robe/robe2/hair thì theo màu đó; lite: ít đa giác */
export function dressHero(h, L, part) {
  const M = h.M, T = template(h, L, M, part), mats = {};
  const mat = k => mats[k] || (mats[k] = k === 'blade' ? h.bladeM : M.get(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: k }));
  const face = h.faceM = M.get(0xffffff, { map: T.face, transparent: true, depthWrite: false }); face.userData.plate = true;
  bones(h).forEach((b, i) => {
    const t = T.bones[i]; b.position.copy(t.p); b.scale.setScalar(t.s);
    for (const [k, g] of t.l) { const m = part(b, g, k === 'face' ? face : mat(k)); if (k === 'face') { m.renderOrder = 1; m.castShadow = false; m.name = 'face'; h.faceMesh = m; } }
  });
  h.seat = () => { D = T.d; T.seat ||= seatGeo(T.V); return part(h.hips, T.seat, mat(0)); };
  h.shut = v => { if (v && !T.lid) { D = T.d; T.lid = faceTex(T.V, true); } face.map = v ? T.lid : T.face; };
}
