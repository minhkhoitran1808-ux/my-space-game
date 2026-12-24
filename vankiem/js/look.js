// Vân Kiếm Lục — "phong cách hình ảnh": vá shader (viền sáng, gió, nền đất) và hậu kỳ (bloom, viền nét, chỉnh màu, thủy mặc)
import * as THREE from 'three';

// uniform dùng chung cho mọi vật liệu đã vá
export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uRim: { value: new THREE.Color(0xfff1d6) },
  uRimK: { value: 0.55 },
  uFocus: { value: new THREE.Vector3() },
  uDet: { value: 1 }, // vân bề mặt và ánh bóng: 1 ở Cao, 0,5 ở Vừa (vân tắt ở gần hơn), 0 ở Thấp và Siêu nhẹ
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
// Sương có chiều sâu cho mọi vật: dày ở dưới thấp, mỏng dần trên cao, ửng vàng về phía mặt trời
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogV = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogV;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  { vec3 vkFd = transpose(mat3(viewMatrix)) * vFogV; float vkFy = cameraPosition.y + vkFd.y;
    fogFactor = clamp(fogFactor * mix(1.12, 0.62, smoothstep(2.0, 46.0, vkFy)), 0.0, 1.0);
    float vkFs = max(dot(normalize(vkFd), vec3(-0.62, 0.62, 0.48)), 0.0);
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * mix(vec3(0.74, 0.92, 1.1), vec3(1.0), smoothstep(0.1, 0.75, fogFactor)) * (vec3(1.0) + vec3(0.1, 0.06, -0.02) * vkFs * vkFs), fogFactor ); }
#endif`;
// bóng mây trôi trên mặt đất, cỏ và tán cây
export const CLOUDS = `float vkCloud(vec2 p, float t){ vec2 q = p * 0.017 + vec2(t * 0.012, t * 0.005); float n = vkNoise(q) * 0.65 + vkNoise(q * 2.3 + 5.0) * 0.35; return mix(1.0, 0.74, smoothstep(0.5, 0.68, n)); }`;
// mặt đất nhìn gần: hạt đất nổi khối theo hướng nắng, mờ dần quanh 30 m (chỉ bậc Vừa và Cao). t: ảnh nhiễu của map, p: xz, y: độ cao
export const NEAR = `uniform float uDet;
float vkNear(sampler2D t, vec2 p, float y){ if (uDet <= 0.0) return 1.0; float k = smoothstep(32.0, 5.0, distance(cameraPosition, vec3(p.x, y, p.y)) * (2.4 - 1.4 * uDet)); if (k <= 0.0) return 1.0;
  vec2 o = vec2(-0.62, 0.48) * 0.075; float a = texture2D(t, p * 0.21).g - texture2D(t, (p + o) * 0.21).g, b = texture2D(t, p * 0.57 + 0.4).b - texture2D(t, (p + o * 0.5) * 0.57 + 0.4).b, g = texture2D(t, p * 1.31 + 0.7).a - 0.5;
  return 1.0 + k * (clamp(a * 1.5 + b * 0.9, -0.24, 0.24) + g * 0.2); }`;
export { NOISE };

// ---------- vân bề mặt vẽ bằng công thức, không tốn ảnh ----------
// q: toạ độ (m) trên mặt vật, n: pháp tuyến cùng hệ. Trả hệ số nhân màu; vân nhỏ hơn một điểm ảnh thì tự mờ đi.
const BE = `
vec2 vkFace(vec3 q, vec3 n){ vec3 a = abs(n); return a.y > max(a.x, a.z) ? q.xz : a.x > a.z ? q.zy : q.xy; }
float vkFar(vec2 u){ vec2 w = fwidth(u); return 1.0 - smoothstep(0.25, 0.8, max(w.x, w.y)); }
`;
export const SURF = {
  // thớ gỗ dọc theo cạnh đứng, có khe ván
  go: `vec3 vkBe(vec3 q, vec3 n){ vec2 u = vkFace(q, n) * vec2(3.2, 1.0); float k = vkFar(u * 3.0), id = floor(u.x), g = vkNoise(vec2(u.x * 7.0 + id * 9.0, u.y * 1.3)) * 0.6 + vkNoise(vec2(u.x * 19.0, u.y * 2.6 + id)) * 0.4;
    float f = fract(u.x), seam = smoothstep(0.07, 0.0, min(f, 1.0 - f)); return vec3(1.0) * mix(1.0, (0.78 + 0.4 * g) * (0.92 + 0.16 * vkHash(vec2(id, 3.0))) * (1.0 - 0.45 * seam), k); }`,
  // khối đá xếp so le, mạch vữa tối, cạnh trên hứng sáng
  da: `vec3 vkBe(vec3 q, vec3 n){ vec2 u = vkFace(q, n) * vec2(1.25, 2.2); u.x += floor(u.y) * 0.5; float k = vkFar(u * 2.0); vec2 f = fract(u), i = floor(u); float e = min(min(f.x, 1.0 - f.x) * 0.8, min(f.y, 1.0 - f.y) * 0.5);
    float g = vkNoise(q.xz * 3.1 + q.y * 2.3); float c = (0.86 + 0.22 * vkHash(i)) * (0.86 + 0.26 * g) * mix(0.55, 1.0, smoothstep(0.015, 0.07, e)) + 0.1 * smoothstep(0.16, 0.05, abs(f.y - 0.84)); return mix(vec3(1.0), vec3(c, c * (0.98 + 0.03 * g), c * 0.98), k); }`,
  // sân lát phiến đá không đều (nhìn từ trên), kẽ có rêu
  lat: `vec3 vkBe(vec3 q, vec3 n){ vec2 u = q.xz * 0.95, i = floor(u), f = fract(u), bi = i; float d1 = 9.0, d2 = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), o = vec2(vkHash(i + g), vkHash(i + g + 31.7)) * 0.62 + 0.19; float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; bi = i + g; } else d2 = min(d2, d); }
    float k = vkFar(u * 2.5), h = vkHash(bi + 5.0), e = smoothstep(0.03, 0.11, d2 - d1), g = vkNoise(q.xz * 5.0); vec3 c = mix(vec3(0.9, 0.93, 1.0), vec3(1.1, 1.04, 0.94), h) * (0.88 + 0.2 * g) * (0.94 + 0.12 * vkHash(bi)); return mix(vec3(1.0), mix(vec3(0.5, 0.56, 0.4), c, e), k); }`,
  // ngói ống chạy xuôi mái, tự xoay theo hướng dốc
  ngoi: `vec3 vkBe(vec3 q, vec3 n){ float L = length(n.xz); if (L < 0.08 || L > 0.985) return vec3(1.0); vec2 dn = n.xz / L; vec2 u = vec2(dot(q.xz, vec2(-dn.y, dn.x)) * 3.6, dot(q.xz, dn) / max(n.y, 0.35) * 2.4); float k = vkFar(u * 1.6); float f = fract(u.x), t = fract(u.y), rnd = vkHash(floor(u));
    float tube = sin(f * 3.14159), c = (0.62 + 0.55 * tube) * mix(0.62, 1.06, smoothstep(0.0, 0.22, t)) * (0.9 + 0.2 * rnd); return mix(vec3(0.95), vec3(c), k); }`,
  // vách trát vữa: loang nhẹ, ẩm chân tường
  vua: `vec3 vkBe(vec3 q, vec3 n){ float a = vkNoise(q.xz * 0.9 + q.y * 0.7) * 0.6 + vkNoise(q.xz * 3.7 + q.yy * 2.9) * 0.4; vec3 c = vec3(0.9 + 0.16 * a); return c * mix(vec3(1.0), vec3(0.93, 0.9, 0.84), smoothstep(0.62, 0.8, vkNoise(q.xz * 0.6 + vec2(q.y * 2.0, 4.0)))); }`,
  // vải: sợi dệt mảnh và nếp mềm (toạ độ trên thân vật nên không trôi khi chạy)
  vai: `vec3 vkBe(vec3 q, vec3 n){ vec2 u = vkFace(q, n); float k = vkFar(u * 60.0), w = sin(u.x * 190.0) * sin(u.y * 190.0), f = vkNoise(u * vec2(9.0, 2.2)); return vec3((0.93 + 0.14 * f) * (1.0 + 0.05 * w * k)); }`,
};

export function patch(m, o = {}) {
  const key = (o.moss ? 'M' + o.moss : '') + (o.rim ? 'r' : '') + (o.wind ? 'w' + o.wind.amp + '_' + (o.wind.off || 0) + (o.wind.world ? 'W' : '') : '') + (o.ground ? 'g' : '') + (o.up ? 'u' : '') + (o.moss ? 'm' : '') + (o.occl ? 'o' : '') + (o.crack ? 'c' + o.crack : '') + (o.leaf ? 'L' : '') + (o.be ? 'b' + o.be + (o.beL ? 'l' : '') : '') + (o.gloss ? 'G' + o.gloss : '');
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
    if (o.be || o.gloss) { // be: vân bề mặt trong SURF, beL: theo toạ độ trên thân vật (nhân vật, đồ cầm tay); gloss: mảng bóng kiểu hoạt hình
      vs = vs.replace('varying vec3 vkWP;', 'varying vec3 vkWP; varying vec3 vkBQ, vkBN;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ vec3 bn = objectNormal;\n${o.beL ? '' : '#ifdef USE_INSTANCING\nbn = mat3(instanceMatrix) * bn;\n#endif\nbn = mat3(modelMatrix) * bn;'}\nvkBN = bn; }`).replace('#include <fog_vertex>', `#include <fog_vertex>\nvkBQ = ${o.beL ? 'position' : 'vkWP'};`);
      fs = fs.replace('varying vec3 vkWP;', 'varying vec3 vkWP; varying vec3 vkBQ, vkBN; uniform float uDet;').replace('void main() {', `${BE}\n${o.be ? SURF[o.be] : ''}\nvoid main() {`);
      if (o.be) fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\nif (uDet > 0.0) diffuseColor.rgb *= vkBe(vkBQ, normalize(vkBN));');
      if (o.gloss) fs = fs.replace('#include <opaque_fragment>', `if (uDet > 0.0) { vec3 gn = normalize((vec4(normal, 0.0) * viewMatrix).xyz), gh = normalize(normalize(cameraPosition - vkWP) + vec3(-0.62, 0.62, 0.48)); float gs = pow(max(dot(gn, gh), 0.0), 48.0);
        outgoingLight += (vec3(0.35) + 0.65 * diffuseColor.rgb) * (smoothstep(0.35, 0.5, gs) * 0.6 + gs * 0.4) * ${o.gloss.toFixed(2)}; }
      #include <opaque_fragment>`);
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
    if (o.leaf) { // tán lá: thân giữ màu riêng, lá nhuộm theo từng cây; không lật pháp tuyến mặt sau; nắng xuyên qua lá
      vs = vs.replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nif (uv.x < 0.8 || uv.y < 0.5) vColor *= instanceColor;\n#endif');
      fs = fs.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      vs = vs.replace('void main() {', `varying float vkCl;\n${NOISE}\n${CLOUDS}\nvoid main() {`).replace('#include <fog_vertex>', '#include <fog_vertex>\nvkCl = vkCloud(vkWP.xz, uTime);'); fs = fs.replace('void main() {', 'varying float vkCl;\nvoid main() {');
      fs = fs.replace('#include <opaque_fragment>', `{ float s = max(dot(normalize(vkWP - cameraPosition), vec3(-0.62, 0.62, 0.48)), 0.0);
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.95, 0.55) * s * s * s * 0.55; outgoingLight *= vkCl; }
      #include <opaque_fragment>`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = 0.22;');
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
    n: 'Tiên cảnh rực rỡ', ink: 0, bloom: 0.62, thr: 0.86, sat: 1.1, con: 1.05, expo: 1.12,
    tint: [1.02, 1.0, 0.97], vig: 0.26, edge: 1, edgeA: 0.6, rimK: 0.55,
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
    // tia nắng: quét từ mỗi điểm về phía mặt trời, gom phần trời sáng lọt qua kẽ lá
    this.mRay = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, tD: { value: null }, uS: { value: new THREE.Vector2() }, uA: { value: 1 } }, vertexShader: VQ, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D t, tD; uniform vec2 uS; uniform float uA; varying vec2 vUv;
        void main(){ vec2 d = uS - vUv; float L = length(d * vec2(uA, 1.0)); d *= min(1.0, 0.6 / max(L, 1e-3)) / 22.0; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), s = 0.0, w = 1.0; vec2 p = vUv + d * j;
          for (int i = 0; i < 22; i++) { if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) break; s += step(0.99995, texture2D(tD, p).x) * w * min(dot(texture2D(t, p).rgb, vec3(0.33)), 1.5); w *= 0.94; p += d; }
          gl_FragColor = vec4(vec3(1.0, 0.9, 0.66) * s / 14.0 * smoothstep(1.5, 0.15, L), 1.0); }`,
    });
    this.sunP = new THREE.Vector3(); this.hq = true;
    this.mComp = new THREE.ShaderMaterial({
      uniforms: {
        tRay: { value: null }, uRay: { value: 0 }, uAO: { value: 1 }, uSplit: { value: 1 }, uSharp: { value: 0 }, tCol: { value: null }, tBloom: { value: null }, tDepth: { value: null },
        uRes: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uTime: { value: 0 },
        uBloom: { value: 0.7 }, uSat: { value: 1.15 }, uCon: { value: 1.05 }, uExpo: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uVig: { value: 0.3 }, uEdge: { value: 1 }, uEdgeA: { value: 0.7 }, uInk: { value: 0 },
        uShock: { value: new THREE.Vector3(0, 0, 1) }, uPD: { value: 0 },
      },
      vertexShader: VQ, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tCol, tBloom, tDepth, tRay; uniform float uRay, uAO, uSplit, uSharp; uniform vec2 uRes; uniform float uNear, uFar, uTime, uBloom, uSat, uCon, uExpo, uVig, uEdge, uEdgeA, uInk, uPD; uniform vec3 uTint, uShock;
        varying vec2 vUv;
        ${NOISE}
        float linZ(float d){ float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
        float iz(vec2 uv){ return 1.0 / linZ(texture2D(tDepth, uv).x); }
        vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        vec3 tone(vec3 c){ // cong mềm, giữ màu toon tươi nhưng không cháy sáng
          vec3 x = c * uExpo, d = max(x - 0.58, 0.0); return min(x, 0.58) + d / (1.0 + d * 1.55); }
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
          float edge = smoothstep(0.16, 0.42, e) * (1.0 - smoothstep(26.0, 85.0, z)) * texture2D(tCol, vUv).a; // cỏ và tán lá không kẻ viền mực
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
          if (uAO > 0.0 && z < 60.0) { // bóng khe kẽ: chỗ lõm so với cặp điểm hai bên thì tối đi, mặt phẳng nghiêng không bị ảnh hưởng
            float R = clamp(0.5 * uRes.y / z, 2.0, 60.0), q = 0.0, r0 = iz(vUv), a0 = 0.4;
            for (int i = 0; i < 5; i++) { float a = a0 + float(i) * 0.628; vec2 o = vec2(cos(a), sin(a)) * px * R * (0.45 + 0.14 * float(i)); float m = ((iz(vUv + o) + iz(vUv - o)) * 0.5 / r0 - 1.0) * z; q += smoothstep(0.02, 0.3, m) * smoothstep(1.6, 0.5, m); }
            hdr *= mix(vec3(1.0), vec3(0.5, 0.56, 0.7), q / 5.0 * uAO * (1.0 - smoothstep(35.0, 60.0, z)) * (0.35 + 0.65 * texture2D(tCol, vUv).a));
          }
          if (uSharp > 0.0) { vec3 a = texture2D(tCol, suv + vec2(px.x, 0.)).rgb + texture2D(tCol, suv - vec2(px.x, 0.)).rgb + texture2D(tCol, suv + vec2(0., px.y)).rgb + texture2D(tCol, suv - vec2(0., px.y)).rgb; vec3 dt = hdr - a * 0.25; hdr = max(hdr + clamp(dt, -0.12, 0.12) * uSharp, 0.0); } // nét hơn, bù cho độ phân giải hạ trên điện thoại
          hdr += texture2D(tBloom, suv).rgb * uBloom; if (uRay > 0.0) hdr += texture2D(tRay, vUv).rgb * uRay;
          vec3 c = toSRGB(tone(hdr));
          float L = dot(c, vec3(0.299, 0.587, 0.114));
          // —— Tiên cảnh rực rỡ ——
          vec3 v = mix(vec3(L), c, uSat);
          v = mix(v, v * vec3(0.9, 0.98, 1.16) + vec3(0.0, 0.008, 0.024), (1.0 - smoothstep(0.08, 0.5, L)) * uSplit); v *= mix(vec3(1.0), vec3(1.05, 1.02, 0.93), smoothstep(0.45, 0.95, L) * uSplit); // bóng ngả lam, sáng ngả vàng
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

  setHQ(on) { this.hq = on; this.mComp.uniforms.uSharp.value = on ? 0.35 : 0.6; const n = on ? 4 : 2; if (this.rt.samples !== n) { this.rt.samples = n; this.rt.dispose(); } }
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
    const u = this.mComp.uniforms, ray = this.hq && !vd ? scene.userData.ray || 0 : 0; u.uAO.value = this.hq && !vd ? 1 : 0; u.uRay.value = 0;
    if (ray) { const P = this.sunP.set(-0.62, 0.62, 0.48).transformDirection(camera.matrixWorldInverse), f = -P.z; if (f > 0.05) { P.multiplyScalar(500).applyMatrix4(camera.projectionMatrix); const m = this.mRay.uniforms; m.uS.value.set(P.x * 0.5 + 0.5, P.y * 0.5 + 0.5); m.uA.value = this.bw / this.bh; m.t.value = this.rt.texture; m.tD.value = this.rt.depthTexture; this.pass(this.mRay, this.rb); u.tRay.value = this.rb.texture; u.uRay.value = 0.42 * ray * Math.min(1, (f - 0.05) * 3); } }
    u.tCol.value = this.rt.texture; u.tBloom.value = this.ra.texture; u.tDepth.value = this.rt.depthTexture;
    u.uSplit.value = vd ? 0 : scene.userData.split ?? 1; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uTime.value = t;
    this.pass(this.mComp, null);
  }
}
