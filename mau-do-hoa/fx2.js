// MẪU THỬ: chiêu thức vẽ lại bằng shader
import * as THREE from 'three';
const V3 = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
const NOISE = `float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return n2(p)*0.55 + n2(p*2.1+3.1)*0.3 + n2(p*4.3+7.7)*0.15; }`;
const VS = 'varying vec2 vUv; varying vec3 vN, vV, vP; void main(){ vUv = uv; vP = position; vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
function sm(frag, u = {}, o = {}) {
  const U = { uT: { value: 0 }, uK: { value: 1 }, uG: { value: 0 } }; for (const k in u) U[k] = { value: typeof u[k] === 'number' ? u[k] : new THREE.Color(u[k].c) };
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: VS, fragmentShader: `uniform float uT, uK, uG; ${Object.keys(u).map(k => `uniform ${typeof u[k] === 'number' ? 'float' : 'vec3'} ${k};`).join('')} varying vec2 vUv; varying vec3 vN, vV, vP; ${NOISE} void main(){ ${frag} }`, ...o });
}
const C = c => ({ c });
function add(g, mesh, dur, upd) { g.scene.add(mesh); g.fx.push({ kind: 'x', mesh, t: 0, upd: f => { upd(f.t / dur, f.t); return f.t >= dur; }, own: !!mesh.geometry }); }
const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), fade = (k, a) => k < a ? 1 : Math.max(0, 1 - (k - a) / (1 - a));
// dải kiếm khí: nét bút lông, lõi trắng, mép xơ
function arcGeo(R, w, span) {
  const N = 64, M = 6, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N, v = j / M, a = (u - 0.5) * span, ww = w * Math.pow(Math.sin(u * Math.PI), 0.7), r = R - ww * (1 - v); pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); uv.push(u, v); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = i * (M + 1) + j; idx.push(p, p + 1, p + M + 1, p + 1, p + M + 2, p + M + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const SLASH = `float x = vUv.x, y = vUv.y; float head = smoothstep(uG, uG - 0.04, x) ; float tail = smoothstep(uG - 1.1, uG - 0.1, x);
 float f = fb(vec2(x * 3.0 - uT * 2.0, y * 16.0)); float edge = smoothstep(0.9, 1.0, y); float body = smoothstep(0.15, 1.0, y + (f - 0.5) * 0.9);
 float streak = pow(fb(vec2(x * 2.0 - uT, y * 34.0)), 2.0) * 2.4; float a = (edge * 1.3 + body * (0.35 + streak * 0.8)) * head * tail * uK;
 vec3 c = mix(uC * 1.7, vec3(1.7, 2.0, 2.1), clamp(edge + pow(body, 5.0) * 0.6, 0.0, 1.0)); gl_FragColor = vec4(c * a, a);`;
export const FX2 = {
  kiem(g, o, yaw) {
    const col = 0x3fe0ff;
    for (const [d, r, w, tx, tz, sc, y] of [[0, 2.6, 1.5, 0.25, 0.42, 1, 1.15], [0.06, 2.9, 1.2, -0.2, -0.5, 1.05, 1.25], [0.12, 3.5, 0.9, 0.05, 0.05, 1.1, 0.9]]) {
      const G = new THREE.Group(), m = new THREE.Mesh(arcGeo(r, w, 3.6), sm(SLASH, { uC: C(col) })), P = new THREE.Group(); P.add(m); P.rotation.set(tx, 0, tz); G.add(P); G.position.set(o.x, o.y + y, o.z); G.rotation.y = yaw;
      add(g, G, 0.75, (k, t) => { const q = Math.max(0, t - d) / 0.2; m.material.uniforms.uG.value = ease(q) * 1.15; m.material.uniforms.uT.value = t; m.material.uniforms.uK.value = q <= 0 ? 0 : fade(k, 0.45); G.scale.setScalar(sc * (0.92 + 0.25 * k)); });
    }
    // cánh hoa & tia mảnh bị cuốn theo
    const n = 46, im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 5), new THREE.MeshBasicMaterial({ color: 0xffc4d8, side: THREE.DoubleSide }), n), D = Array.from({ length: n }, () => [rnd(-1.7, 1.7), rnd(1.6, 3.8), rnd(0.2, 2.2), rnd(0, 6), rnd(0.6, 1.5)]), q = new THREE.Object3D();
    im.position.copy(o); im.rotation.y = yaw; im.frustumCulled = false;
    add(g, im, 1, (k, t) => { D.forEach(([a, r, y, s, z], i) => { const b = a - 0.5 + ease(k) * 1.1; q.position.set(Math.sin(b) * r * (0.7 + 0.45 * ease(k)), y + Math.sin(t * 5 + s) * 0.15, Math.cos(b) * r * (0.7 + 0.45 * ease(k))); q.rotation.set(s + t * 6, s * 2 + t * 4, t * 3); q.scale.setScalar(z * fade(k, 0.6)); q.updateMatrix(); im.setMatrixAt(i, q.matrix); }); im.instanceMatrix.needsUpdate = true; });
  },
  bang(g, o) {
    // mặt đất đóng băng: vân nứt sáng lan ra
    const gr = new THREE.Mesh(new THREE.CircleGeometry(1, 64), sm(`vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x); float lim = uG * (0.86 + 0.14 * n2(vec2(a * 3.0, 2.0)));
      float in1 = smoothstep(lim, lim - 0.12, r); vec2 q = p * 7.0; float md = 9.0, m2 = 9.0; for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++) { vec2 c = floor(q) + vec2(i,j); vec2 z = c + vec2(h2(c), h2(c+5.0)); float d = length(q - z); if (d < md) { m2 = md; md = d; } else if (d < m2) m2 = d; }
      float cr = smoothstep(0.09, 0.0, m2 - md); float rim = smoothstep(0.1, 0.0, abs(r - lim + 0.05)); float al = in1 * (0.42 + 0.3 * fb(p * 5.0)) + cr * in1 * 0.55 + rim * 0.32;
      vec3 c = mix(vec3(0.25, 0.62, 0.86), vec3(0.95, 1.25, 1.4), clamp(cr + rim * 0.6, 0.0, 1.0)); gl_FragColor = vec4(c, clamp(al, 0.0, 0.95) * uK);`, {}, { blending: THREE.NormalBlending }));
    gr.rotation.x = -Math.PI / 2; gr.position.set(o.x, o.y + 0.06, o.z); gr.scale.setScalar(5.6); add(g, gr, 2.2, (k, t) => { gr.material.uniforms.uG.value = ease(t / 0.45); gr.material.uniforms.uK.value = fade(k, 0.7); });
    // tinh thể băng lục giác cắt mặt, trong ở lõi và sáng ở cạnh
    const cg = new THREE.CylinderGeometry(0.2, 0.3, 1.5, 6, 1).toNonIndexed(), tp = new THREE.ConeGeometry(0.2, 0.55, 6, 1).toNonIndexed(); cg.translate(0, 0.75, 0); tp.translate(0, 1.775, 0); for (const x of [cg, tp]) x.computeVertexNormals();
    const mt = sm(`float f = pow(1.0 - abs(dot(vN, vV)), 1.6); float h = clamp(vP.y / 2.0, 0.0, 1.0); float l = clamp(dot(vN, normalize(vec3(-0.4, 0.8, 0.5))) * 0.5 + 0.5, 0.0, 1.0);
      vec3 c = mix(vec3(0.05, 0.3, 0.62), vec3(0.45, 0.88, 1.05), l); c = mix(c, vec3(1.05, 1.4, 1.6), smoothstep(0.55, 1.0, h) * 0.5 + f * 0.5); c += step(0.62, fb(vec2(vP.x * 5.0 + vP.y * 3.0, vP.z * 5.0 - vP.y * 2.0))) * 0.16; gl_FragColor = vec4(c, (0.72 + 0.28 * max(f, h)) * uK);`, {}, { blending: THREE.NormalBlending, depthWrite: true });
    const G = new THREE.Group(), L = []; G.position.copy(o);
    const cr = (a, r, s, lean, d) => { const c = new THREE.Group(); c.add(new THREE.Mesh(cg, mt), new THREE.Mesh(tp, mt)); c.position.set(Math.sin(a) * r, -0.1, Math.cos(a) * r); c.rotation.set(Math.cos(a) * lean, rnd(0, 6), -Math.sin(a) * lean, 'XZY'); c.userData = { s, d }; G.add(c); L.push(c); };
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + rnd(-0.1, 0.1), r = 3.0 + (i % 3) * 0.55, s = rnd(0.95, 1.5); cr(a, r, s, 0.42, 0.12 + (i % 3) * 0.05); cr(a + 0.12, r + 0.32, s * 0.5, 0.75, 0.2); cr(a - 0.13, r - 0.25, s * 0.42, 0.2, 0.16); }
    add(g, G, 2.2, (k, t) => { for (const c of L) { const q = Math.max(0.001, Math.min(1, (t - c.userData.d) / 0.13)), b = q < 1 ? q * 1.12 : 1 + 0.12 * Math.max(0, 1 - (t - c.userData.d - 0.13) * 8), s = c.userData.s; c.scale.set(s * Math.min(1, q * 2), s * b, s * Math.min(1, q * 2)); } mt.uniforms.uK.value = fade(k, 0.75); });
    // sương lạnh & hoa tuyết
    for (let i = 0; i < 14; i++) { const s = puff(0xcdf2ff, 0.34), a = rnd(0, 6.28), r = rnd(1, 4.6); s.position.set(o.x + Math.sin(a) * r, o.y + rnd(0.2, 0.7), o.z + Math.cos(a) * r); const s0 = rnd(1.8, 3.2); add(g, s, 1.8, (k, t) => { s.scale.setScalar(s0 * (0.4 + ease(k))); s.material.opacity = 0.34 * Math.sin(Math.min(1, k * 1.05) * Math.PI); }); }
    g.parts.emit(o.x, o.y + 0.5, o.z, { n: 60, col: 0xeaffff, col2: 0x8fdcff, spd: 7, up: 3, life: 1.2, size: 0.22, grav: 1.5 });
  },
  hoa(g, o, yaw, step = 0.05) {
    // hỏa long: thân uốn lượn bằng ống, vảy lửa chạy dọc, đầu rồng có sừng, bờm và râu
    const H = headDragon(), pts = [], G = new THREE.Group(); G.position.copy(o); G.rotation.y = yaw;
    const path = u => { const a = u * 9.2, r = 1.9 - u * 0.5; return new V3(Math.sin(a) * r, 0.35 + u * 2.5 + Math.sin(u * 14) * 0.15, u * 6.5 + Math.cos(a) * r * 0.75 - 1.4); };
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => path(i / 39)));
    const N = 170, R = 12, tg = new THREE.TubeGeometry(curve, N, 1, R, false), p = tg.attributes.position; // thon về đuôi
    for (let i = 0; i <= N; i++) { const u = i / N, c = curve.getPointAt(u), r = 0.46 * Math.pow(u, 0.55) * (1 - 0.35 * Math.pow(u, 8)) + 0.012; for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); } }
    tg.computeVertexNormals();
    const bodyM = sm(`if (vUv.x > uG || vUv.x < uG - 0.95) discard; vec2 s = vec2(vUv.x * 95.0, vUv.y * 9.0); s.x += step(1.0, mod(s.y, 2.0)) * 0.5; vec2 q = fract(s) - vec2(0.1, 0.5); float sc = smoothstep(0.62, 0.42, length(q * vec2(0.8, 1.0)));
      float fl = fb(vec2(vUv.x * 26.0 - uT * 7.0, vUv.y * 4.0)); float f = pow(1.0 - abs(dot(vN, vV)), 1.5); float belly = smoothstep(0.35, 0.5, vUv.y) * smoothstep(0.65, 0.5, vUv.y);
      vec3 c = mix(vec3(0.62, 0.05, 0.02), vec3(1.15, 0.27, 0.04), sc * (0.45 + fl * 0.6)); c = mix(c, vec3(1.7, 0.95, 0.2), clamp(f * 0.5 + belly * 0.45 + pow(fl, 4.0), 0.0, 0.8)); gl_FragColor = vec4(c, uK);`, {}, { blending: THREE.NormalBlending, depthWrite: true });
    G.add(new THREE.Mesh(tg, bodyM));
    // bờm lửa dọc sống lưng
    const fp = [], fu = [], fi = []; for (let i = 0; i <= N; i++) { const u = i / N, c = curve.getPointAt(u), T = curve.getTangentAt(u), r = 0.34 * Math.pow(u, 0.55), up = new V3(0, 1, 0).addScaledVector(T, -T.y).normalize(); fp.push(c.x + up.x * r * 0.7, c.y + up.y * r * 0.7, c.z + up.z * r * 0.7, c.x + up.x * (r + 0.75 * Math.sqrt(u) + 0.1), c.y + up.y * (r + 0.75 * Math.sqrt(u) + 0.1), c.z + up.z * (r + 0.75 * Math.sqrt(u) + 0.1)); fu.push(u, 0, u, 1); if (i < N) { const k = i * 2; fi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(fp.length), 3)); fg.setIndex(fi);
    const fm = sm(`if (vUv.x > uG || vUv.x < uG - 0.95) discard; float n = fb(vec2(vUv.x * 34.0 + vUv.y * 2.0 - uT * 4.0, vUv.y * 1.6 - uT * 3.0)); float a = smoothstep(vUv.y * 0.95, vUv.y * 0.95 + 0.18, n + 0.12 - vUv.y * 0.1); vec3 c = mix(vec3(2.4, 1.5, 0.35), vec3(1.7, 0.28, 0.04), smoothstep(0.0, 0.75, vUv.y)); gl_FragColor = vec4(c * a * uK, a * uK);`);
    G.add(new THREE.Mesh(fg, fm)); G.add(H);
    add(g, G, 1.5, (k, t) => {
      const u = Math.max(0.03, ease(t / 0.8)); for (const m of [bodyM, fm]) { m.uniforms.uG.value = u; m.uniforms.uT.value = t; m.uniforms.uK.value = fade(k, 0.75); }
      const c = curve.getPointAt(Math.min(0.999, u)), T = curve.getTangentAt(Math.min(0.999, u)); T.y *= 0.4; H.position.copy(c); H.lookAt(G.localToWorld(c.clone().add(T))); H.scale.setScalar(1.45 * fade(k, 0.75) + 0.001);
      const w = G.localToWorld(c.clone()); g.parts.emit(w.x, w.y, w.z, { n: 4, col: 0xff6a1a, col2: 0xffe08a, spd: 2, life: 0.7, size: 0.35, grav: -1.5 });
      const b = G.localToWorld(curve.getPointAt(Math.random() * u)); g.parts.emit(b.x, b.y, b.z, { n: 3, col: 0xff5a1a, col2: 0xffc04a, spd: 1, life: 0.6, size: 0.26, grav: -2 });
    });
    burn(g, o, 0xff5a1a, 4.2, 1.6, yaw);
  },
  loi(g, o) {
    // thiên lôi: tia chớp dải dày phân nhánh, mây xoáy, đất nứt sáng
    const cl = new THREE.Mesh(new THREE.CircleGeometry(1, 64), sm(`vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x); float s = a * 1.0 + 3.2 / (r + 0.35) + uT * 1.2; float n = fb(vec2(cos(s), sin(s)) * (1.4 + r * 2.0) + 4.0); float d = smoothstep(1.0, 0.45, r + (0.5 - n) * 0.7);
      vec3 c = mix(vec3(0.12, 0.09, 0.26), vec3(0.62, 0.5, 1.1), smoothstep(0.42, 0.78, n)); c += vec3(0.9, 0.7, 1.6) * smoothstep(0.34, 0.0, r) * 1.4; gl_FragColor = vec4(c, d * 0.94 * uK);`, {}, { blending: THREE.NormalBlending }));
    cl.rotation.x = -Math.PI / 2; cl.position.set(o.x, o.y + 6.4, o.z); add(g, cl, 1.3, (k, t) => { cl.material.uniforms.uT.value = t; cl.material.uniforms.uK.value = Math.min(1, k * 9) * fade(k, 0.7); cl.scale.setScalar(4.8 + k); });
    for (const [dx, dz, w, d] of [[0, 0, 0.17, 0.05], [-2.3, 0.9, 0.11, 0.09], [2.1, 1.3, 0.12, 0.12], [0.5, -2.4, 0.1, 0.1]]) bolt(g, new V3(o.x + dx * 0.3, o.y + 6.4, o.z + dz * 0.3), new V3(o.x + dx, o.y + 0.05, o.z + dz), w, 0.75, d, 3);
    burn(g, o, 0x9a7aff, 4.4, 1.3, 0);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), sm('float f = pow(abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(1.5, 1.2, 2.4) * f * uK, f * uK);')); fl.position.set(o.x, o.y + 0.5, o.z); add(g, fl, 0.5, k => { fl.scale.setScalar(0.6 + ease(k) * 1.5); fl.material.uniforms.uK.value = 0.22 * (1 - k); });
    g.parts.emit(o.x, o.y + 0.4, o.z, { n: 34, col: 0xa888ff, col2: 0xffffff, spd: 10, up: 4, life: 0.8, size: 0.24, grav: 9 });
  },
};
let PT; function puff(col, op) { if (!PT) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); PT = new THREE.CanvasTexture(c); } return new THREE.Sprite(new THREE.SpriteMaterial({ map: PT, color: col, transparent: true, opacity: op, depthWrite: false })); }
// vết nứt phát sáng trên đất
function burn(g, o, col, r, dur, yaw) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64), sm(`vec2 p = (vUv - 0.5) * 2.0; float r = length(p), a = atan(p.y, p.x); float w = fb(p * 3.0) * 1.6; float ray = abs(fract(a / 6.2832 * 11.0 + w * 0.35 * r) - 0.5) * 2.0; float cr = smoothstep(0.16 * (1.05 - r), 0.0, 1.0 - ray) * step(r, uG * (0.72 + 0.28 * h2(vec2(floor(a * 1.75), 1.0))));
    float ring = smoothstep(0.05, 0.0, abs(r - uG * 0.93 - (fb(p * 6.0) - 0.5) * 0.1)); float dark = smoothstep(uG, uG * 0.2, r) * 0.5; float gl = smoothstep(0.5, 0.0, r) * 0.7; vec3 c = uC * (cr * 2.6 + ring * 1.5 + gl) + vec3(1.0) * cr * smoothstep(0.7, 0.1, r); float al = clamp(dark + cr + ring + gl, 0.0, 1.0); gl_FragColor = vec4(c, al * uK);`, { uC: C(col) }, { blending: THREE.NormalBlending }));
  m.rotation.set(-Math.PI / 2, 0, yaw); m.position.set(o.x, o.y + 0.07, o.z); m.scale.setScalar(r); add(g, m, dur, (k, t) => { m.material.uniforms.uG.value = ease(t / 0.35); m.material.uniforms.uK.value = fade(k, 0.6); });
}
function bolt(g, a, b, w, dur, delay, depth) {
  const n = depth === 3 ? 13 : 7, L = a.distanceTo(b), P = []; for (let i = 0; i <= n; i++) { const k = i / n, j = i && i < n ? L * 0.055 : 0; P.push(a.clone().lerp(b, k).add(new V3(rnd(-j, j), rnd(-j, j) * 0.4, rnd(-j, j)))); }
  const cam = g.camera.position, pos = [], uv = [], idx = [], nor = []; P.forEach((p, i) => { const T = P[Math.min(n, i + 1)].clone().sub(P[Math.max(0, i - 1)]), S = T.cross(cam.clone().sub(p)).normalize().multiplyScalar(w * 2.6 * (depth === 3 ? 1 : 1 - i / n * 0.85)); pos.push(p.x - S.x, p.y - S.y, p.z - S.z, p.x + S.x, p.y + S.y, p.z + S.z); uv.push(i / n, 0, i / n, 1); nor.push(0, 1, 0, 0, 1, 0); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setIndex(idx);
  const m = new THREE.Mesh(G, sm('float d = abs(vUv.y - 0.5) * 2.0; float core = smoothstep(0.26, 0.12, d); float gl = pow(1.0 - d, 2.6); float on = step(vUv.x, uG); gl_FragColor = vec4((vec3(1.5, 1.35, 1.9) * core + vec3(0.42, 0.2, 1.1) * gl * 0.7) * on * uK, (core + gl) * on * uK);'));
  add(g, m, dur, (k, t) => { m.material.uniforms.uG.value = (t - delay) / 0.06; m.material.uniforms.uK.value = t < delay ? 0 : fade(k, 0.35) * (0.8 + 0.2 * Math.sin(t * 90)); });
  if (depth > 1) for (let i = 2; i < n - 1; i += depth === 3 ? 2 : 3) { const e = P[i].clone().add(new V3(rnd(-1, 1), rnd(-1.1, -0.3), rnd(-1, 1)).multiplyScalar(L * 0.17)); if (e.y > b.y) bolt(g, P[i], e, w * 0.45, dur, delay + 0.03, depth - 1); }
}
function headDragon() {
  const G = new THREE.Group(), T = (c, e, k = 0.8) => new THREE.MeshToonMaterial({ color: c, emissive: e, emissiveIntensity: k }), red = T(0xd8281a, 0xa01808), gold = T(0xffc84a, 0xc87a10), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 0.7) }), wh = T(0xfff4dc, 0x8a6a40), dk = T(0x5a0c08, 0x400804), S = new THREE.SphereGeometry(1, 18, 12);
  const add = (g, m, p, s, r) => { const x = new THREE.Mesh(g, m); x.position.set(...p); x.scale.set(...s); if (r) x.rotation.set(...r); G.add(x); return x; }, K = new THREE.ConeGeometry(1, 1, 7);
  const tube = (p, r, m) => { const c = new THREE.CatmullRomCurve3(p.map(q => new V3(...q))), t = new THREE.TubeGeometry(c, 18, 1, 6), a = t.attributes.position; for (let i = 0; i <= 18; i++) { const o = c.getPointAt(i / 18), w = r * (1 - i / 18 * 0.94); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; a.setXYZ(k, o.x + (a.getX(k) - o.x) * w, o.y + (a.getY(k) - o.y) * w, o.z + (a.getZ(k) - o.z) * w); } } t.computeVertexNormals(); G.add(new THREE.Mesh(t, m)); };
  add(S, red, [0, 0.06, 0.1], [0.34, 0.3, 0.42]); add(S, red, [0, 0.07, 0.55], [0.22, 0.15, 0.4]); add(S, gold, [0, 0.12, 0.9], [0.17, 0.11, 0.12]); // sọ, mõm, mũi
  add(S, red, [0, -0.2, 0.42], [0.18, 0.07, 0.4], [0.38, 0, 0]); add(S, dk, [0, -0.07, 0.5], [0.16, 0.08, 0.32]); add(S, hot, [0, -0.09, 0.4], [0.12, 0.06, 0.24]);
  for (const s of [-1, 1]) {
    add(S, gold, [0.2 * s, 0.24, 0.3], [0.1, 0.05, 0.18], [0.2, 0, -0.35 * s]); add(S, hot, [0.23 * s, 0.15, 0.36], [0.055, 0.045, 0.08], [0, 0.3 * s, 0.25 * s]); add(S, dk, [0.09 * s, 0.17, 0.98], [0.03, 0.025, 0.03]);
    for (const [z, h] of [[0.86, 0.17], [0.72, 0.1], [0.6, 0.09]]) add(K, wh, [0.13 * s, -0.04 - h / 2 + 0.03, z], [0.028, h, 0.028], [Math.PI, 0, 0]); add(K, wh, [0.11 * s, -0.16, 0.72], [0.024, 0.13, 0.024]);
    tube([[0.15 * s, 0.28, 0.08], [0.24 * s, 0.52, -0.12], [0.34 * s, 0.68, -0.42], [0.32 * s, 0.86, -0.72]], 0.062, gold); tube([[0.25 * s, 0.53, -0.14], [0.4 * s, 0.68, -0.14], [0.5 * s, 0.84, -0.24]], 0.04, gold);
    tube([[0.15 * s, 0.1, 0.9], [0.42 * s, 0.16, 0.92], [0.62 * s, 0.0, 0.5], [0.85 * s, 0.14, 0.05], [0.8 * s, 0.3, -0.5]], 0.028, gold);
    for (let i = 0; i < 5; i++) add(K, i % 2 ? gold : red, [0.3 * s, 0.22 - i * 0.12, -0.18], [0.075, 0.55 - i * 0.03, 0.03], [-1.35, 0, -s * (0.35 + i * 0.09)]);
  }
  for (let i = -2; i <= 2; i++) add(K, i % 2 ? gold : hot, [i * 0.09, 0.3 - Math.abs(i) * 0.03, -0.2], [0.06, 0.55, 0.06], [-1.1, 0, -i * 0.16]); add(K, gold, [0, -0.32, 0.5], [0.05, 0.3, 0.05], [2.7, 0, 0]);
  return G;
}
