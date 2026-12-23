// Vân Kiếm Lục — "phong cách hình ảnh": vá shader (viền sáng, gió, nền đất) và hậu kỳ (bloom, viền nét, chỉnh màu, thủy mặc)
import * as THREE from 'three';

// uniform dùng chung cho mọi vật liệu đã vá
export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uRim: { value: new THREE.Color(0xfff1d6) },
  uRimK: { value: 0.55 },
  uFocus: { value: new THREE.Vector3() },
};

const NOISE = `
float vkHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vkNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(vkHash(i), vkHash(i+vec2(1.,0.)), f.x), mix(vkHash(i+vec2(0.,1.)), vkHash(i+vec2(1.,1.)), f.x), f.y); }
`;

/**
 * Vá MeshToonMaterial.
 * o.rim   — viền sáng ven rìa (nhân vật, quái)
 * o.wind  — {amp, off}: lay theo gió, độ lệch tăng theo chiều cao cục bộ (position.y + off)
 * o.ground — vân đất: mảng sáng tối theo vị trí thế giới
 */
export function patch(m, o = {}) {
  const key = (o.moss ? 'M' + o.moss : '') + (o.rim ? 'r' : '') + (o.wind ? 'w' + o.wind.amp + '_' + (o.wind.off || 0) + (o.wind.world ? 'W' : '') : '') + (o.ground ? 'g' : '') + (o.up ? 'u' : '') + (o.moss ? 'm' : '') + (o.occl ? 'o' : '') + (o.crack ? 'c' + o.crack : '');
  if (!key) return m;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    if (o.moss) s.uniforms.uMoss = { value: new THREE.Color(o.moss) };
    if (o.crack) s.uniforms.uCrack = { value: new THREE.Color(o.crack) };
    let vs = s.vertexShader, fs = s.fragmentShader;
    vs = vs.replace('#include <common>', `#include <common>\nuniform float uTime; uniform float uWind;\nvarying vec3 vkWP;`);
    let bv = `#include <begin_vertex>\n{ vec4 wp0 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp0 = instanceMatrix * wp0;\n#endif\nwp0 = modelMatrix * wp0; vkWP = wp0.xyz;`;
    if (o.wind) {
      const a = o.wind.amp.toFixed(3), off = (o.wind.off || 0).toFixed(3);
      bv += `\nfloat hk = max(${o.wind.world ? 'wp0.y' : 'position.y'} + ${off}, 0.0) * ${a} * uWind;
      float w1 = sin(uTime * 1.7 + wp0.x * 0.31 + wp0.z * 0.23) * 0.7 + sin(uTime * 3.3 + wp0.x * 0.9 + wp0.z * 0.4) * 0.3;
      float w2 = cos(uTime * 1.3 + wp0.z * 0.37 + wp0.x * 0.11);
      transformed.x += (w1 + 0.35) * hk; transformed.z += w2 * hk * 0.6;`;
    }
    bv += '\n}';
    vs = vs.replace('#include <begin_vertex>', bv);
    fs = fs.replace('#include <common>', `#include <common>\nuniform vec3 uRim; uniform float uRimK; uniform float uTime;\nvarying vec3 vkWP;\n${NOISE}`);
    if (o.ground) {
      fs = fs.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vkWP.xz;
        float n = vkNoise(q * 0.11) * 0.55 + vkNoise(q * 0.47) * 0.3 + vkNoise(q * 2.1) * 0.15;
        diffuseColor.rgb *= mix(0.84, 1.13, n);
        float warm = smoothstep(0.58, 0.8, vkNoise(q * 0.045 + 7.3));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.07, 0.86), warm * 0.8);
        float speck = step(0.93, vkNoise(q * 3.7));
        diffuseColor.rgb *= 1.0 - speck * 0.08; }`);
    }
    if (o.moss) { // rêu phủ mặt trên của đá
      vs = vs.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 vkN = objectNormal;\n#ifdef USE_INSTANCING\nvkN = mat3(instanceMatrix) * vkN;\n#endif\nvkUp = normalize(mat3(modelMatrix) * vkN).y;');
      vs = vs.replace('varying vec3 vkWP;', 'varying vec3 vkWP; varying float vkUp;');
      fs = fs.replace('varying vec3 vkWP;', 'varying vec3 vkWP; varying float vkUp; uniform vec3 uMoss;');
      fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n{ float mk = smoothstep(0.45, 0.75, vkUp + (vkNoise(vkWP.xz * 1.7) - 0.5) * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, uMoss, mk * 0.85); }');
    }
    if (o.crack) { // vân nứt phát sáng (đá núi lửa)
      fs = fs.replace('varying vec3 vkWP;', 'varying vec3 vkWP; uniform vec3 uCrack;');
      fs = fs.replace('#include <opaque_fragment>', `{ float cn = vkNoise(vkWP.xz * 1.1 + vec2(vkWP.y * 0.8, -vkWP.y * 0.5)) * 0.7 + vkNoise(vkWP.xz * 3.1 - vkWP.y) * 0.3;
        float g = 1.0 - smoothstep(0.012, 0.045, abs(cn - 0.5));
        float low = 1.0 - smoothstep(0.2, 3.5, vkWP.y);
        float pulse = 0.75 + 0.25 * sin(uTime * 2.0 + vkWP.x * 0.3);
        outgoingLight = mix(outgoingLight, uCrack * 2.6 * pulse, g * (0.35 + 0.65 * low)); }
      #include <opaque_fragment>`);
    }
    if (o.occl) { // vật chắn giữa camera và nhân vật: tan dần theo lưới chấm
      fs = fs.replace('varying vec3 vkWP;', 'varying vec3 vkWP; uniform vec3 uFocus;');
      fs = fs.replace('void main() {', `void main() {
        { vec3 cf = uFocus - cameraPosition; float L = length(cf); vec3 dir = cf / L;
          vec3 cp = vkWP - cameraPosition; float along = dot(cp, dir);
          float off = length(cp - dir * along);
          float k = 0.0;
          float rr = mix(3.2, 1.4, clamp(along / L, 0.0, 1.0));
          if (along > 0.0 && along < L - 0.8) k = 1.0 - smoothstep(rr - 0.6, rr + 0.2, off + vkNoise(vkWP.xz * 3.0 + vkWP.y) * 0.5);
          k = max(k, 1.0 - smoothstep(3.5, 4.8, length(cp)));
          if (k > 0.5) discard; }`);
    }
    if (o.up) { // cỏ/lá mỏng: pháp tuyến luôn hướng trời để hai mặt sáng như nhau
      fs = fs.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);');
    }
    if (o.rim) {
      fs = fs.replace('#include <opaque_fragment>', `{ vec3 vd = normalize(vViewPosition); float fr = 1.0 - clamp(dot(normal, vd), 0.0, 1.0);
        outgoingLight += uRim * smoothstep(0.6, 0.92, fr) * uRimK * (0.3 + 0.7 * diffuseColor.rgb); }
      #include <opaque_fragment>`);
    }
    s.vertexShader = vs; s.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => 'vk' + key;
  return m;
}

// ======================================================================
// Phong cách: hai hướng đồ họa để so sánh
// ======================================================================
export const STYLES = {
  vivid: {
    n: 'Tiên cảnh rực rỡ', ink: 0, bloom: 0.62, thr: 0.86, sat: 1.1, con: 1.06, expo: 1.06,
    tint: [1.03, 1.0, 0.96], vig: 0.32, edge: 1, edgeA: 0.75, rimK: 0.55,
  },
  ink: {
    n: 'Thủy mặc', ink: 1, bloom: 0.15, thr: 0.9, sat: 1, con: 1.1, expo: 1.0,
    tint: [1, 1, 1], vig: 0.5, edge: 1.6, edgeA: 1, rimK: 0.25,
  },
};

const VQ = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.enabled = true;
    this.style = 'vivid';
    this.S = STYLES.vivid;
    const dt = new THREE.DepthTexture(1, 1); dt.type = THREE.UnsignedIntType;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: dt });
    this.ra = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.rb = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);

    this.mBright = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0.8 } },
      vertexShader: VQ, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv;
        void main(){ vec3 c = (texture2D(t, vUv + px * vec2(-1.,-1.)).rgb + texture2D(t, vUv + px * vec2(1.,-1.)).rgb + texture2D(t, vUv + px * vec2(-1.,1.)).rgb + texture2D(t, vUv + px * vec2(1.,1.)).rgb) * 0.25;
          float l = max(c.r, max(c.g, c.b)); float k = smoothstep(thr, thr + 0.35, l);
          gl_FragColor = vec4(c * k, 1.0); }`,
    });
    this.mBlur = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } },
      vertexShader: VQ, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227;
          c += (texture2D(t, vUv + dir * 1.385).rgb + texture2D(t, vUv - dir * 1.385).rgb) * 0.316;
          c += (texture2D(t, vUv + dir * 3.231).rgb + texture2D(t, vUv - dir * 3.231).rgb) * 0.070;
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.mComp = new THREE.ShaderMaterial({
      uniforms: {
        tCol: { value: null }, tBloom: { value: null }, tDepth: { value: null },
        uRes: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uTime: { value: 0 },
        uBloom: { value: 0.7 }, uSat: { value: 1.15 }, uCon: { value: 1.05 }, uExpo: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uVig: { value: 0.3 }, uEdge: { value: 1 }, uEdgeA: { value: 0.7 }, uInk: { value: 0 },
        uShock: { value: new THREE.Vector3(0, 0, 1) }, uPD: { value: 0 },
      },
      vertexShader: VQ, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tCol, tBloom, tDepth; uniform vec2 uRes; uniform float uNear, uFar, uTime, uBloom, uSat, uCon, uExpo, uVig, uEdge, uEdgeA, uInk, uPD; uniform vec3 uTint, uShock;
        varying vec2 vUv;
        ${NOISE}
        float linZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
        float iz(vec2 uv){ return 1.0 / linZ(texture2D(tDepth, uv).x); }
        vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        vec3 tone(vec3 c){ // cong mềm, giữ màu toon tươi nhưng không cháy sáng
          vec3 x = c * uExpo; return x / (1.0 + max(x - 0.85, 0.0) * 0.9); }
        void main(){
          vec2 px = 1.0 / uRes;
          // nét viền theo độ sâu (laplace của 1/z: mặt phẳng = 0, biên vật thể > 0)
          vec2 wob = (vec2(vkNoise(vUv * 90.0 + uTime * 0.0), vkNoise(vUv * 90.0 + 17.0)) - 0.5) * px * 2.5 * uInk;
          vec2 uv = vUv + wob;
          float k = uEdge;
          float c0 = iz(uv);
          float l = iz(uv + vec2(px.x * k, 0.)) + iz(uv - vec2(px.x * k, 0.)) + iz(uv + vec2(0., px.y * k)) + iz(uv - vec2(0., px.y * k)) - 4.0 * c0;
          float e = max(-l, 0.0) / c0 + max(l, 0.0) / c0 * 0.35;
          float z = linZ(texture2D(tDepth, vUv).x);
          float edge = smoothstep(0.16, 0.42, e) * (1.0 - smoothstep(45.0, 130.0, z));
          // sóng xung kích: vòng méo hình lan ra từ điểm nổ
          vec2 suv = vUv;
          if (uShock.z < 1.0) {
            vec2 asp = vec2(uRes.x / uRes.y, 1.0);
            vec2 d = (vUv - uShock.xy) * asp; float r = length(d), w = 0.05 + uShock.z * 0.55;
            float band = smoothstep(0.09, 0.0, abs(r - w)) * (1.0 - uShock.z);
            suv -= d / max(r, 1e-4) * band * 0.03 / asp;
          }
          vec3 hdr;
          if (uPD > 0.0) { // Tuyệt Ảnh: tách màu nhẹ theo tâm màn hình
            vec2 cd = (suv - 0.5) * uPD * 0.012;
            hdr = vec3(texture2D(tCol, suv + cd).r, texture2D(tCol, suv).g, texture2D(tCol, suv - cd).b);
          } else hdr = texture2D(tCol, suv).rgb;
          vec3 c = toSRGB(tone(hdr + texture2D(tBloom, suv).rgb * uBloom));
          float L = dot(c, vec3(0.299, 0.587, 0.114));
          // —— Tiên cảnh rực rỡ ——
          vec3 v = mix(vec3(L), c, uSat);
          v = (v - 0.5) * uCon + 0.5;
          v *= uTint;
          v = mix(v, v * vec3(0.22, 0.2, 0.3), edge * uEdgeA);
          // —— Thủy mặc ——
          vec3 paper = vec3(0.95, 0.92, 0.84);
          float grain = vkNoise(vUv * uRes * 0.5) * 0.5 + vkNoise(vUv * uRes * 0.11) * 0.5;
          float fib = vkNoise(vec2(vUv.x * uRes.x * 0.02, vUv.y * uRes.y * 0.6));
          paper *= 0.95 + grain * 0.06 - fib * 0.025;
          float t = smoothstep(0.08, 0.78, L); t = pow(t, 0.8);
          float t4 = t * 4.0; float steps = (floor(t4) + smoothstep(0.35, 0.65, fract(t4))) / 4.0;
          t = mix(t, steps, 0.55);
          vec3 inkC = vec3(0.09, 0.09, 0.11);
          vec3 wash = mix(inkC, paper, t);
          // giữ sắc đỏ / vàng kim như dấu son
          float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / max(mx, 1e-3);
          float red = smoothstep(0.25, 0.5, sat) * smoothstep(0.2, 0.32, c.r - c.g) * step(c.b, c.r);
          wash = mix(wash, mix(c, vec3(0.75, 0.14, 0.12), 0.35) * (0.85 + 0.15 * grain), red * 0.9);
          float far = smoothstep(60.0, 220.0, z);
          wash = mix(wash, paper, far * 0.55);
          wash = mix(wash, inkC, edge * 0.92);
          vec3 o = mix(v, wash, uInk);
          // vân giấy viền tối (vignette)
          vec2 dv = vUv - 0.5; float vg = smoothstep(0.85, 0.25, length(dv * vec2(uRes.x / uRes.y, 1.0)) * 1.05);
          o *= mix(1.0 - uVig - uPD * 0.35, 1.0, vg);
          o = mix(o, o * vec3(0.78, 0.92, 1.12) + vec3(0.015, 0.03, 0.07), uPD * 0.7);
          gl_FragColor = vec4(o, 1.0);
        }`,
    });
  }

  setStyle(k) {
    this.style = STYLES[k] ? k : 'vivid'; this.S = STYLES[this.style];
    const S = this.S, u = this.mComp.uniforms;
    u.uBloom.value = S.bloom; u.uSat.value = S.sat; u.uCon.value = S.con; u.uExpo.value = S.expo;
    u.uTint.value.set(...S.tint); u.uVig.value = S.vig; u.uEdge.value = S.edge; u.uEdgeA.value = S.edgeA; u.uInk.value = S.ink;
    this.mBright.uniforms.thr.value = S.thr;
    U.uRimK.value = S.rimK; this.vk = -1;
  }

  // càng vào hư không càng bỏ viền nét, thủy mặc và chỉnh màu; hào quang dịu, rộng hơn
  blend(k) {
    if (k === this.vk) return; this.vk = k;
    const S = this.S, u = this.mComp.uniforms, m = (a, b) => a + (b - a) * k;
    u.uEdgeA.value = m(S.edgeA, 0); u.uInk.value = m(S.ink, 0); u.uSat.value = m(S.sat, 1.04); u.uCon.value = m(S.con, 1.04); u.uExpo.value = m(S.expo, 1);
    u.uTint.value.set(m(S.tint[0], 1), m(S.tint[1], 1), m(S.tint[2], 1)); u.uVig.value = m(S.vig, 0.22); u.uBloom.value = m(S.bloom, 0.7); this.mBright.uniforms.thr.value = m(S.thr, 0.72);
  }

  setSize(w, h, pr) {
    const W = Math.max(1, Math.round(w * pr)), H = Math.max(1, Math.round(h * pr));
    this.rt.setSize(W, H);
    const bw = Math.max(1, W >> 2), bh = Math.max(1, H >> 2);
    this.ra.setSize(bw, bh); this.rb.setSize(bw, bh);
    this.mComp.uniforms.uRes.value.set(W, H);
    this.mBright.uniforms.px.value.set(0.5 / W, 0.5 / H);
    this.bw = bw; this.bh = bh;
  }

  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }

  // vd: hư không tu luyện {v, who} — vẽ chồng hoặc thay cho cảnh thường
  render(scene, camera, t, vd) {
    const r = this.r, draw = () => vd ? vd.v.render(r, scene, camera, vd.who) : r.render(scene, camera);
    if (!this.enabled) { r.setRenderTarget(null); draw(); return; }
    r.setRenderTarget(this.rt); draw();
    this.blend(vd ? Math.min(1, vd.v.mix * 2) : 0);
    // bloom: lọc sáng 1/4 → mờ 2 lượt
    this.mBright.uniforms.t.value = this.rt.texture; this.pass(this.mBright, this.ra);
    for (let i = 0; i < 2; i++) {
      const s = 1 + i * 1.5;
      this.mBlur.uniforms.t.value = this.ra.texture; this.mBlur.uniforms.dir.value.set(s / this.bw, 0); this.pass(this.mBlur, this.rb);
      this.mBlur.uniforms.t.value = this.rb.texture; this.mBlur.uniforms.dir.value.set(0, s / this.bh); this.pass(this.mBlur, this.ra);
    }
    const u = this.mComp.uniforms;
    u.tCol.value = this.rt.texture; u.tBloom.value = this.ra.texture; u.tDepth.value = this.rt.depthTexture;
    u.uNear.value = camera.near; u.uFar.value = camera.far; u.uTime.value = t;
    this.pass(this.mComp, null);
  }
}
