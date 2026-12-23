// Vân Kiếm Lục — kiếp vân trong hư không: xoáy mây, tia sét, khiên hộ thể và vòng canh nhịp
import * as THREE from 'three';

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const OUT = '\n#include <colorspace_fragment>\n';
const COL = { perfect: 0xffe08a, good: 0x8fe0ff, miss: 0xff7a6a };
const R = 0.88, CY = 0.72; // vòng đích & tâm người ngồi

export class Storm {
  constructor(v) {
    this.v = v; this.k = 0; this.on = false; this.fl = 0; this.dome = 0; this.calm = false; this.bolts = []; this.red = 0;
    const G = this.g = new THREE.Group(); v.g.add(G); v.stars.renderOrder = -2;
    this.uC = { uT: { value: 0 }, uO: { value: 0 }, uF: { value: 0 }, uH: { value: new THREE.Vector2() }, uW: { value: 0 } };
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.uC,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uT, uO, uF, uW; uniform vec2 uH;
        float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float r = length(vP), a = 2.6 / (r * 0.16 + 0.55) + uT * 0.09; mat2 m = mat2(cos(a), -sin(a), sin(a), cos(a)); vec2 q = m * vP * 0.24;
          float d = n(q + uT * 0.05) * 0.5 + n(q * 2.1 - uT * 0.07) * 0.28 + n(q * 4.3) * 0.15 + n(q * 8.6) * 0.07;
          float b = smoothstep(0.3, 0.72, d), eye = exp(-r * r * 0.05), hit = exp(-dot(vP - uH, vP - uH) * 0.035) * uF;
          vec3 c = mix(vec3(0.018, 0.01, 0.045), mix(vec3(0.2, 0.13, 0.42), vec3(0.62, 0.42, 0.16), uW), b * b);
          c += mix(vec3(0.55, 0.42, 1.0), vec3(1.0, 0.8, 0.35), uW) * (eye * 0.35 * b + hit * (0.35 + b)); 
          gl_FragColor = vec4(c, uO * smoothstep(30.0, 12.0, r) * (0.55 + 0.45 * b));${OUT}}` }));
    cl.rotation.x = -Math.PI / 2; cl.position.y = 4.6; cl.renderOrder = -1; cl.frustumCulled = false; G.add(cl);
    this.uD = { uO: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color() } };
    const dm = new THREE.Mesh(new THREE.SphereGeometry(1.02, 40, 26), new THREE.ShaderMaterial({ ...ADD, uniforms: this.uD,
      vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `varying vec3 vN, vV; varying float vY; uniform float uO, uT; uniform vec3 uC; void main(){ float f = pow(1.0 - max(0.0, dot(normalize(vN), normalize(vV))), 2.4), w = exp(-pow((vY - (1.1 - uT * 2.6)) * 6.0, 2.0)); gl_FragColor = vec4(uC, (f * 0.95 + w * 0.7 + 0.05) * uO);${OUT}}` }));
    dm.position.y = CY; dm.renderOrder = 6; this.dm = dm; G.add(dm);
    const ring = (a, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, 1, 96), new THREE.MeshBasicMaterial({ ...ADD, depthTest: false, color: c, side: THREE.DoubleSide, opacity: 0 })); m.renderOrder = 7; m.position.y = CY; v.scene.add(m); return m; };
    this.tg = ring(0.975, 0xcfc4ff); this.inc = ring(0.965, 0xffffff); this.tg.scale.setScalar(R);
    this.bm = new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uO: { value: 0 }, uC: { value: new THREE.Color(0xa78bff) } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform float uO; uniform vec3 uC; void main(){ float d = abs(vU.x), c = smoothstep(0.16, 0.02, d), g = pow(1.0 - d, 3.0) * 0.45; gl_FragColor = vec4(mix(uC, vec3(1.0), c), (c + g) * uO * vU.y);${OUT}}` });
    this.bolt = new THREE.Mesh(new THREE.BufferGeometry(), this.bm); this.bolt.frustumCulled = false; this.bolt.renderOrder = 5; this.bolt.visible = false; v.scene.add(this.bolt);
    this.right = new THREE.Vector3(1, 0, 0); this.bT = 9; this.warm = 0; this.warmTo = 0;
  }
  start(calm) { this.on = true; this.calm = !!calm; this.warm = this.warmTo = 0; this.red = this.fl = this.dome = 0; this.bT = 9; this.v.br.visible = false; }
  stop() { this.on = false; }
  // đường sét gấp khúc quay về phía máy, có vài nhánh con
  build() {
    const pos = [], uv = [], idx = [], X = this.right, o = this.v.g.position, rnd = (a, b) => a + Math.random() * (b - a);
    const strip = (pts, w, a0, a1) => { const b = pos.length / 3, n = pts.length - 1; pts.forEach((p, i) => { const k = i / n, h = w * (1 - k * 0.45); for (const s of [-1, 1]) { pos.push(p[0] + X.x * h * s, p[1], p[2] + X.z * h * s); uv.push(s, a0 + (a1 - a0) * k); } if (i < n) { const q = b + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }); };
    const x0 = this.from[0], z0 = this.from[1], y1 = this.hitY + o.y, N = 13, main = [];
    for (let i = 0; i <= N; i++) { const k = i / N, j = i && i < N ? 0.3 * Math.sin(k * Math.PI) + 0.06 : 0; const s = rnd(-j, j); main.push([o.x + x0 * (1 - k) + X.x * s, o.y + 5 + (y1 - o.y - 5) * k, o.z + z0 * (1 - k) + X.z * s]); }
    strip(main, 0.2, 1, 1);
    for (let b = 0; b < 4; b++) { const p = main[2 + Math.floor(rnd(0, N - 4))], d = rnd(0, 1) < 0.5 ? -1 : 1, l = [p]; for (let i = 1; i <= 5; i++) { const q = l[i - 1], s = d * rnd(0.05, 0.24); l.push([q[0] + X.x * s, q[1] - rnd(0.08, 0.26), q[2] + X.z * s]); } strip(l, 0.09, 0.7, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.bolt.geometry.dispose(); this.bolt.geometry = g;
  }
  // r: 'perfect' | 'good' | 'miss' — trúng khiên thì sét dừng ở đỉnh khiên, trượt thì đánh thẳng vào người
  strike(r, pow = 1) {
    const a = Math.random() * 6.283, s = 1 + Math.random() * 1.6; this.from = [Math.cos(a) * s, Math.sin(a) * s]; this.uC.uH.value.set(this.from[0], -this.from[1]);
    this.hitY = r === 'miss' ? 1.3 : 1.72; this.bT = 0; this.bJ = 0; this.fl = this.calm ? 0.3 : 1; this.pow = pow; this.build();
    this.uD.uC.value.set(COL[r]); this.uD.uT.value = 0; this.dome = r === 'miss' ? 0 : 1; if (r === 'miss') this.red = 1;
    this.bm.uniforms.uC.value.set(r === 'miss' ? 0xff8a9a : 0xa78bff);
  }
  // rem: phần thời gian còn lại 1..0 trước khi vòng khít (null: không có tia nào) · hot: đang trong khoảng hoàn mỹ
  ring(rem, hot) {
    const s = rem === null ? 0 : Math.min(1, (1 - rem) * 3.5);
    this.inc.material.opacity = s * 0.95; this.tg.material.opacity = (rem === null ? 0.1 : 0.35 + s * 0.3) * this.k; if (rem !== null) this.inc.scale.setScalar(R * (1 + rem * 1.75));
    this.inc.material.color.set(hot ? 0xffe08a : 0xffffff); this.tg.material.color.set(hot ? 0xffe08a : 0xcfc4ff);
  }
  update(dt, sky) {
    this.k += ((this.on ? 1 : 0) - this.k) * Math.min(1, dt * (this.on ? 0.9 : 4)); const k = this.k * sky;
    if (!this.on && k < 0.02) { this.g.visible = this.tg.visible = this.inc.visible = this.bolt.visible = false; this.v.br.visible = true; return; }
    this.g.visible = this.tg.visible = this.inc.visible = true; if (!this.on) this.ring(null);
    this.fl *= Math.exp(-dt * 5); this.dome *= Math.exp(-dt * 2.6); this.red *= Math.exp(-dt * 2.2); this.warm += (this.warmTo - this.warm) * Math.min(1, dt * 2.5);
    this.uC.uT.value += dt; this.uC.uO.value = k; this.uC.uF.value = this.fl; this.uC.uW.value = this.warm; this.uD.uO.value = this.dome * k; this.uD.uT.value += dt;
    this.dm.visible = this.dome > 0.02;
    this.bT += dt; this.bolt.visible = this.bT < 0.42;
    if (this.bolt.visible) { if ((this.bJ += dt) > 0.07 && this.bT < 0.25) { this.bJ = 0; this.build(); } this.bm.uniforms.uO.value = (1 - this.bT / 0.42) * (this.calm ? 0.6 : 1) * k; }
    // sét hắt sáng lên áo
    const V = this.v; V.key.intensity += (this.fl * 0.5 + 0.13) * k; V.hemi.intensity += (this.fl * 0.3 + 0.06 + this.warm * 0.15) * k; V.dan.intensity += this.red * 0.25 * k;
    if (this.red > 0.02) V.dan.color.lerp(TMP.set(0xff5a4a), Math.min(1, this.red)); else V.dan.color.copy(V.c.p);
    for (const m of [this.tg, this.inc]) m.position.set(V.g.position.x, V.g.position.y + V.lift + CY, V.g.position.z);
  }
  face(cam) { this.tg.quaternion.copy(cam.quaternion); this.inc.quaternion.copy(cam.quaternion); this.right.set(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize(); }
}
const TMP = new THREE.Color();
