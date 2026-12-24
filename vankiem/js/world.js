// Vân Kiếm Lục — thế giới: địa hình, bầu trời, cây cỏ, đình, Luận Kiếm Đài
import * as THREE from 'three';
import { ZONES } from './data.js';
import { gradMap } from './models.js';
import { patch, U } from './look.js';
import { decorate, PONDS, pondLevel, fallers, butterflies, groundMist, ZCFG } from './decor.js';
import { buildMap1, field as field1, M1 } from './map1.js';
import { Lite } from './nhe.js';
import { mergeByMat } from './npc.js';
import { buildVillage, villageDist, inVillage, LANG } from './village.js';
export { inVillage };

// ---------- mã của map 2 đến 6 chỉ tải khi cần (số thứ tự zi tính từ 0) ----------
const MAPS = {}, wait = {}, SRC = { 2: () => import('./map2.js'), 3: () => import('./map3.js'), 4: () => import('./map4.js'), 5: () => import('./map5.js'), 6: () => import('./map6.js'), 7: () => import('./map7.js'), 8: () => import('./map8.js') };
export const hasMap = zi => !SRC[zi + 1] || !!MAPS[zi + 1];
export const loadMap = zi => hasMap(zi) ? Promise.resolve() : wait[zi] ||= SRC[zi + 1]().then(m => { MAPS[zi + 1] = m; }).finally(() => { wait[zi] = null; });
if (!window.__mapSau) await Promise.all(Object.keys(SRC).map(k => loadMap(k - 1))); // các trang thử gọi thẳng startZone nên tải sẵn đủ map

export const BOUND = 60; // bán kính vùng chơi

// ---------- nhiễu có hạt giống ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= 0.5; } return s; }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let zoneSeed = 0, pools = [], field = null; // field: map dựng riêng tự lo độ cao
export function heightAt(x, z) {
  if (field) return field(x, z);
  const r = Math.hypot(x, z);
  const n = fbm(x * 0.035 + zoneSeed, z * 0.035 - zoneSeed);
  let h = (n - 0.5) * 3.2;
  h *= smooth(6, 18, r) * smooth(0, 10, villageDist(x, z)); // khu trung tâm & làng bằng phẳng
  h += smooth(54, 88, r) * (18 + n * 22); // vách núi bao quanh
  for (const pond of pools) {             // lòng hồ: san phẳng bờ rồi khoét lõm
    const d = Math.hypot(x - pond.x, z - pond.z);
    if (d > pond.r + 7) continue;
    h += (0.2 - h) * smooth(pond.r + 7, pond.r + 2, d);
    h -= smooth(pond.r + 1.5, pond.r - 2, d) * 1.6;
  }
  return h;
}

const tmat = (c, o = {}, fx) => patch(new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap(), ...o }), fx);
const HOT = new THREE.Color(0x8a3418);
// chùm lá trúc: 7 lá dài thon xoè xuống quanh một điểm
function leafFan() {
  const pos = [], nor = [], idx = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.SphereGeometry(1, 6, 3); g.scale(0.07, 0.012, 0.55); g.translate(0, 0, 0.5);
    g.rotateX(0.55 + (i % 3) * 0.22); g.rotateY(i / 7 * Math.PI * 2 + (i % 2) * 0.3); g.translate(0, (i % 3) * 0.18 - 0.1, 0);
    const gi = g.toNonIndexed(), b = pos.length / 3, pa = gi.attributes.position.array, na = gi.attributes.normal.array;
    for (let k = 0; k < pa.length; k++) { pos.push(pa[k]); nor.push(na[k]); }
    for (let k = 0; k < pa.length / 3; k++) idx.push(b + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
const WIND_TREE = { amp: 0.018, off: 0, world: true }, OCC = { occl: true }, WIND_GRASS = { amp: 0.32 };

const ARENAS = {
  tower: { sky: 0x2a2450, fog: 0x4a3f72, ground: 0x6a6478, sun: 0xc8b0ff, sunK: 1.7, st: 0x8a86a0, st2: 0x4a4660, col: 0x5a3a8a, cap: 0xc8a8ff, ring: 0x9a6aff, em: 0xb48aff },
  thuy: { sky: 0x123a5c, fog: 0x3f86a4, ground: 0x5a8496, sun: 0xc0ecff, sunK: 1.9, st: 0x8fb4c4, st2: 0x36586c, col: 0x2a6a8a, cap: 0xc8f4ff, ring: 0x6fdcff, em: 0xc8f4ff, prop: 0x9fe8ff, flag: 0x2a6a9a },
  minh: { sky: 0x4a1420, fog: 0xa84a2c, ground: 0x7a5040, sun: 0xffc890, sunK: 2.0, st: 0xa88272, st2: 0x4a2a26, col: 0x8a2418, cap: 0xffc04a, ring: 0xff7a2a, em: 0xffa04a, prop: 0xffa050, flag: 0xc0392b },
  kim: { sky: 0xb88a4a, fog: 0xf0d8a0, ground: 0xb89a62, sun: 0xfff0c8, sunK: 2.3, st: 0xe0c890, st2: 0x9a7a44, col: 0xb8862a, cap: 0xfff0b0, ring: 0xd99a20, em: 0xffe8a0, prop: 0xf0d080, flag: 0x9a3a1a },
};
const NONE = [];
export class World {
  constructor(scene) {
    this.scene = scene;
    this.group = null;
    this.arena = null;
    this.colliders = []; this.own = []; this.map = null; this.mini = null; this.uSh = { value: 22 };
    this.anim = []; this.fades = []; this.houses = []; this.npcs = []; this.camBlocks = []; this.altar = null; this.lite = new Lite(this);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x556655, 1.25);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    scene.add(this.sun); scene.add(this.sun.target);
    this.sunDir = new THREE.Vector3(-0.62, 0.62, 0.48).normalize();
    // bầu trời gradient
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(-0.62, 0.62, 0.48).normalize() }, sunC: { value: new THREE.Color(0xfff2d0) }, sunK: { value: 1 }, uT: { value: 0 }, cloudK: { value: 1 }, uDet: U.uDet },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunD; uniform vec3 sunC; uniform float sunK, uT, cloudK, uDet; varying vec3 vp;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1.,0.)), f.x), mix(h2(i+vec2(0.,1.)), h2(i+vec2(1.,1.)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
        void main(){ vec3 d = normalize(vp); float h = clamp(d.y * 1.6 + 0.12, 0.0, 1.0);
          vec3 c = mix(bot, top, pow(h, 0.8));
          float s = max(dot(d, sunD), 0.0);
          c += sunC * (pow(s, 900.0) * 3.0 + pow(s, 40.0) * 0.35 + pow(s, 6.0) * 0.12) * sunK;
          // mây trôi: phẳng trên vòm trời, sáng viền phía mặt trời
          if (d.y > 0.0 && cloudK > 0.0) {
            vec2 uv = d.xz / (d.y + 0.18) * 1.2 + vec2(uT * 0.012, uT * 0.004);
            float n = fbm(uv), n2v = fbm(uv * 2.3 + 3.0);
            float cl = smoothstep(0.48, 0.78, n + n2v * 0.25) * smoothstep(0.0, 0.3, d.y) * cloudK;
            vec3 cc = mix(mix(bot, vec3(1.0), 0.55), vec3(1.0), smoothstep(0.6, 0.9, n)) * (0.85 + 0.3 * pow(s, 4.0));
            if (uDet > 0.0) { // khối mây: so độ dày với chỗ gần nắng hơn, bụng mây ngả màu trời, mép hứng nắng
              vec2 ld = normalize(sunD.xz) * 0.16; float sh = clamp((n - fbm(uv + ld)) * 3.2 + (n2v - 0.5) * 0.35, -0.5, 0.5);
              cc = mix(mix(top, bot, 0.62) * 0.9 + 0.08, vec3(1.02, 1.0, 0.97), smoothstep(-0.3, 0.26, sh)); cc += sunC * smoothstep(0.12, 0.5, sh) * 0.12;
              cl = smoothstep(0.5, 0.68, n + n2v * 0.25) * smoothstep(0.02, 0.26, d.y) * cloudK; }
            cc += sunC * pow(s, 12.0) * 0.6 * (1.0 - smoothstep(0.55, 0.85, n));
            c = mix(c, cc, cl * 0.85);
          }
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(450, 24, 16), this.skyMat);
    this.sky.renderOrder = -1;
    scene.add(this.sky);
    scene.fog = new THREE.Fog(0xffffff, 45, 230);
  }

  setShadowQuality(q) {
    this.q = q; const lo = q === 'low' || q === 'ultra'; this.sun.castShadow = !lo; this.lite.set(q === 'ultra');
    const R = q === 'high' ? 27 : 22, sc = this.sun.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.updateProjectionMatrix(); } this.uSh.value = lo ? 0 : R; this.lit();
    const s = q === 'high' ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== s) { this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  }

  // mức thấp không có hậu kỳ chỉnh màu: bớt sáng nền để màu vẫn đậm
  lit() { if (this.map?.sun) { const [a, b] = this.map.sun, l = this.q === 'low' || this.q === 'ultra' ? 0.86 : 1; this.sun.intensity = a * l; this.hemi.intensity = b * l; } else if (this.map) { const l = this.q === 'low' || this.q === 'ultra'; this.sun.intensity = l ? 2.7 : 3.15; this.hemi.intensity = l ? 0.95 : 1.3; } }
  follow(p) {
    this.sun.position.set(p.x + this.sunDir.x * 40, p.y + this.sunDir.y * 40, p.z + this.sunDir.z * 40);
    this.sun.target.position.copy(p);
    this.sky.position.set(p.x, 0, p.z);
  }

  clear() {
    this.lite.release();
    for (const g of [this.group, this.arena]) if (g) {
      this.scene.remove(g);
      g.traverse(o => { if (o.isMesh || o.isInstancedMesh || o.isPoints || o.isLine || o.isSprite) { o.geometry.dispose(); o.skeleton?.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k of ['map', 'alphaMap', 'emissiveMap']) if (m[k] && !m[k].userData?.keep) m[k].dispose(); m.dispose(); }); } });
    }
    if (this.day) { this.skyMat.uniforms.sunK.value = 1; this.day = null; } this.nk = 0; this.night = 0;
    for (const t of this.own) t.dispose(); this.own = []; field = null; this.map = null; this.mini = null; this.grid = null;
    this.group = this.arena = null; this.colliders = []; this.anim = []; this.fades = []; this.houses = []; this.npcs = []; this.camBlocks = []; this.altar = null; this.pathB = null;
  }

  palette(pal) {
    this.skyMat.uniforms.top.value.set(pal.sky);
    this.skyMat.uniforms.bot.value.set(pal.fog);
    this.scene.fog.color.set(pal.fog);
    this.hemi.color.set(0xffffff).lerp(new THREE.Color(pal.sky), 0.35);
    this.hemi.groundColor.set(pal.ground).multiplyScalar(0.6);
  }

  // ô lưới 4 m để tra vật cản quanh một điểm thay vì duyệt cả nghìn vật
  near(x, z) {
    if (!this.grid) { const g = this.grid = new Map(); for (const c of this.colliders) { const R = c.r + 1.6; for (let i = Math.floor((c.x - R) / 4); i <= Math.floor((c.x + R) / 4); i++) for (let j = Math.floor((c.z - R) / 4); j <= Math.floor((c.z + R) / 4); j++) { const k = i * 4096 + j; (g.get(k) || g.set(k, []).get(k)).push(c); } } }
    return this.grid.get(Math.floor(x / 4) * 4096 + Math.floor(z / 4)) || NONE;
  }
  clampPos(p) { if (this.map) return this.map.clamp(p); const r = Math.hypot(p.x, p.z); if (r > BOUND) { p.x *= BOUND / r; p.z *= BOUND / r; } }
  // chỗ yêu thú được phép xuất hiện
  spawnOk(x, z) { return this.map ? this.map.ok(x, z) : Math.hypot(x, z) <= BOUND - 4 && !inVillage(x, z, 8); }
  buildSecond(pal, rand) {
    const G = this.group; field = MAPS[2].field; this.map = MAPS[2].M2; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 26; this.scene.fog.far = 230; this.lit();
    MAPS[2].buildMap2(this, G, pal, { decor: () => { fallers(this, G, ZCFG.maple); groundMist(this, G, 0xffe0cc, 0.12); this.embers(G, 0xffd0a0, 3, 1.5, 110); } });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff);
    // ở sâu trong khe thì không vẽ trấn và cư dân
    let L = null; this.anim.push({ o: G, f: (o, t, dt, c) => { const v = Math.hypot(c.x, c.z - 4) < 115; if (L && L.v === v) return; L ||= {}; L.v = v; for (const k of G.children) if ((k.isGroup || k.type === 'Object3D') && Math.abs(k.position.x) < 26 && k.position.z > -14 && k.position.z < 32 && k.position.y < 14) k.visible = v; } });
    return G;
  }
  buildThird(pal, rand) {
    const G = this.group; field = MAPS[3].field; this.map = MAPS[3].M3; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 30; this.scene.fog.far = 250; this.sun.color.set(0xfff3e4); this.lit();
    MAPS[3].buildMap3(this, G, pal, { decor: () => { this.embers(G, 0xffffff, 1, 0.8, 420); this.embers(G, 0xbfe8ff, 3, 1.4, 90); groundMist(this, G, 0xe4f2ff, 0.16); } });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff); return G;
  }
  buildFourth(pal, rand) {
    const G = this.group; field = MAPS[4].field; this.map = MAPS[4].M4; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 46; this.scene.fog.far = 330; this.sun.color.set(0xffe2cc); this.skyMat.uniforms.sunC.value.set(0xffb070); this.skyMat.uniforms.sunK.value = 0.9; this.skyMat.uniforms.cloudK.value = 0.8; this.lit();
    MAPS[4].buildMap4(this, G, pal, { decor: () => { this.embers(G, 0xff9a3a, 0, 1.1, 200); this.embers(G, 0xb8a8a4, 1, 0.8, 160); groundMist(this, G, 0xffb48a, 0.12); } });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff); return G;
  }
  buildFifth(pal, rand) {
    const G = this.group; field = MAPS[5].field; this.map = MAPS[5].M5; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 30; this.scene.fog.far = 250; this.sun.color.set(0xc4d4ff); this.hemi.color.set(0x9fb2ff); this.skyMat.uniforms.sunC.value.set(0xdfe8ff); this.skyMat.uniforms.sunK.value = 1.1; this.skyMat.uniforms.cloudK.value = 0.55; this.lit();
    MAPS[5].buildMap5(this, G, pal, { decor: () => { this.embers(G, 0x7affd8, 3, 2, 150); this.embers(G, 0xe8ecff, 1, 0.9, 110); groundMist(this, G, 0x8fd0e0, 0.16); } });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff); return G;
  }
  buildSixth(pal, rand) {
    const G = this.group; field = MAPS[6].field; this.map = MAPS[6].M6; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 60; this.scene.fog.far = 360; this.sun.color.set(0xfff0d6); this.skyMat.uniforms.sunC.value.set(0xffe2b0); this.skyMat.uniforms.sunK.value = 1.1; this.skyMat.uniforms.cloudK.value = 1; this.lit();
    MAPS[6].buildMap6(this, G, pal, { decor: () => { fallers(this, G, ZCFG.cloud || ZCFG.maple); this.embers(G, 0xfff0c0, 3, 1.4, 90); } });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff); return G;
  }
  buildSeventh(pal, rand) {
    const G = this.group; field = MAPS[7].field; this.map = MAPS[7].M7; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 55; this.scene.fog.far = 340; this.sun.color.set(0xfff2da); this.skyMat.uniforms.sunC.value.set(0xffe8c0); this.skyMat.uniforms.sunK.value = 1.1; this.skyMat.uniforms.cloudK.value = 1; this.lit();
    MAPS[7].buildMap7(this, G, pal, { decor: () => this.embers(G, 0xfff6d8, 3, 1.2, 80) });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff); return G;
  }
  buildEighth(pal, rand) {
    const G = this.group; field = MAPS[8].field; this.map = MAPS[8].M8; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 70; this.scene.fog.far = 380; this.sun.color.set(0xffe8c4); this.skyMat.uniforms.sunC.value.set(0xffdc90); this.skyMat.uniforms.sunK.value = 1.1; this.skyMat.uniforms.cloudK.value = 0.18; this.lit();
    MAPS[8].buildMap8(this, G, pal, { decor: () => { this.embers(G, 0xffd890, 3, 1.3, 60); } });
    this.pavilion(G, pal); MAPS[8].packPavilion(G.children[G.children.length - 1]); this.portal = this.circle(G, 0, 6, 0xffe08a); return G;
  }
  buildFirst(pal, rand) {
    const G = this.group; field = field1; this.map = M1; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 24; this.scene.fog.far = 215; this.lit();
    buildMap1(this, G, pal, { decor: () => { fallers(this, G, ZCFG.bamboo); butterflies(this, G, rand, false); groundMist(this, G, 0xffffff, 0.12); this.embers(G, 0xeaffb0, 3, 1.5, 110); } });
    this.pavilion(G, pal); this.portal = this.circle(G, 0, 6, 0x9fe8ff); return G;
  }
  build(zi) {
    this.clear(); this.scene.userData.ray = [1, 0.35, 0, 0.4, 0, 0.18, 0.25, 0.2][zi]; this.scene.userData.split = zi ? 0.25 : 1; // đất trống nhiều trời thì nắng nhẹ tay
    this.mode = 'zone';
    const Z = ZONES[zi], pal = Z.pal;
    zoneSeed = zi * 17.3 + 3.1;
    pools = PONDS[Z.flora] ? [PONDS[Z.flora]] : [];
    this.lava = [];
    if (Z.flora === 'dead') { // hồ dung nham rải rác, cách xa nhau và xa trung tâm
      const lr = mulberry(77 + zi);
      for (let t = 0; t < 80 && this.lava.length < 7; t++) {
        const a = lr() * Math.PI * 2, d = 17 + lr() * 34, x = Math.cos(a) * d, z = Math.sin(a) * d, r = 2.6 + lr() * 2.6;
        if (this.lava.some(L => Math.hypot(L.x - x, L.z - z) < L.r + r + 9) || villageDist(x, z) < r + 4) continue;
        this.lava.push({ x, z, r });
      }
      pools = this.lava;
    }
    const rand = mulberry(1000 + zi * 7919);
    this.palette(pal);
    const night = zi === 3 || zi === 4;
    this.sun.intensity = night ? 1.4 : 2.9;
    this.hemi.intensity = zi === 3 ? 1.5 : zi === 4 ? 1.35 : 1.0;
    this.skyMat.uniforms.sunK.value = zi === 4 ? 0.9 : zi === 3 ? 0.7 : 1; this.skyMat.uniforms.cloudK.value = zi === 4 ? 0.45 : zi === 3 ? 0.6 : 1;
    if (zi === 3) this.sun.color.set(0xffb48a); else if (zi === 4) this.sun.color.set(0xa8c4ff); else this.sun.color.set(0xffefd6);
    this.skyMat.uniforms.sunC.value.copy(this.sun.color);
    this.scene.fog.near = night ? 18 : 24; this.scene.fog.far = night ? 150 : 200;

    const G = new THREE.Group(); this.group = G; this.scene.add(G);
    if (zi === 0) { this.farHills(G, pal, rand, 6, -84, 1.25); this.clouds(G, zi, night, rand); return this.buildFirst(pal, rand); }
    if (zi === 1) { this.clouds(G, zi, night, rand); return this.buildSecond(pal, rand); }
    if (zi === 2) { this.farHills(G, pal, rand, 0, -98, 1.2); this.clouds(G, zi, night, rand); return this.buildThird(pal, rand); }
    if (zi === 3) { this.farHills(G, pal, rand, 0, -110, 1.25); return this.buildFourth(pal, rand); }
    if (zi === 4) { this.farHills(G, pal, rand, 0, -110, 1.2); return this.buildFifth(pal, rand); }
    if (zi === 5) return this.buildSixth(pal, rand);
    if (zi === 6) return this.buildSeventh(pal, rand);
    if (zi === 7) return this.buildEighth(pal, rand);
    this.makePaths(Z, rand);
    const PATHC = { bamboo: 0xc2a878, maple: 0x9a7650, pine: 0xaebcc6, dead: 0x251a16, grave: 0x4a4438, cloud: 0xe4d8bc };
    const cp = new THREE.Color(PATHC[Z.flora] || 0xc2a878);

    // --- địa hình ---
    const size = 220, seg = 140;
    const tg = new THREE.PlaneGeometry(size, size, seg, seg); tg.rotateX(-Math.PI / 2);
    const pos = tg.attributes.position, cols = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color(pal.ground), c2 = new THREE.Color(pal.ground2), cr = new THREE.Color(pal.rock), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z);
      pos.setY(i, h);
      const n = fbm(x * 0.08 + 9, z * 0.08 - 4);
      tmp.copy(c1).lerp(c2, smooth(0.35, 0.65, n));
      const r = Math.hypot(x, z);
      tmp.lerp(cr, smooth(56, 75, r) * 0.85);
      // đường mòn: mép loang theo nhiễu
      const pd = this.pathDist(x, z) + (fbm(x * 0.3, z * 0.3) - 0.5) * 1.4;
      tmp.lerp(cp, smooth(2.1, 0.9, pd) * 0.9);
      for (const L of this.lava) { const dl = Math.hypot(x - L.x, z - L.z); if (dl < L.r + 6) tmp.lerp(HOT, smooth(L.r + 6, L.r + 0.5, dl) * 0.75); }
      // mảng cỏ sẫm / sáng lớn cho mặt đất bớt phẳng màu
      const big = fbm(x * 0.025 - 3, z * 0.025 + 5);
      tmp.multiplyScalar(0.86 + big * 0.3);
      cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
    }
    tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    tg.computeVertexNormals();
    const terrain = new THREE.Mesh(tg, tmat(0xffffff, { vertexColors: true }, { ground: true }));
    terrain.receiveShadow = true;
    G.add(terrain);

    this.farHills(G, pal, rand); this.clouds(G, zi, night, rand);
    // --- cây cỏ ---
    buildVillage(this, G, Z.flora, heightAt, tmat); // làng dựng trước để cây cỏ tránh nền nhà
    this.flora(G, zi, pal, rand);
    // --- đá ---
    const rockG = new THREE.DodecahedronGeometry(1, 0);
    const mossC = { bamboo: 0x5f9a48, maple: 0xb0703a, pine: 0xf4f8fb, cloud: 0x8cc070, grave: 0x4a5a40 }[Z.flora];
    const rocks = new THREE.InstancedMesh(rockG, tmat(pal.rock, {}, mossC ? { moss: mossC, occl: true } : Z.flora === 'dead' ? { crack: 0xff6a1a, occl: true } : OCC), 60);
    this.scatter(rocks, 60, rand, 12, 58, (i, x, z, m4) => {
      const s = 0.6 + rand() * 1.8;
      m4.compose(new THREE.Vector3(x, heightAt(x, z) + s * 0.3, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(), rand() * 6, rand())), new THREE.Vector3(s, s * 0.8, s));
      if (s > 1.2) this.colliders.push({ x, z, r: s * 0.9 });
    });
    rocks.castShadow = true; rocks.receiveShadow = true;
    G.add(rocks);

    this.pavilion(G, pal);
    this.portal = this.circle(G, 0, 6, 0x9fe8ff);
    return G;
  }

  // dãy núi xa (lớp lớp trong sương)
  farHills(G, pal, rand, cx = 0, cz = 0, kz = 1, kx = 1) {
    const mg = new THREE.ConeGeometry(1, 1, 7, 1);
    for (let layer = 0; layer < 3; layer++) {
      const n = 26, col = new THREE.Color(pal.rock).lerp(new THREE.Color(pal.fog), 0.25 + layer * 0.22);
      const im = new THREE.InstancedMesh(mg, tmat(col), n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + rand() * 0.2 + layer * 0.4, d = (kz > 1 ? 178 : 120) + layer * 45 + rand() * 20;
        const hh = 45 + rand() * 60 + layer * 25, w = 18 + rand() * 22;
        p.set(cx + Math.cos(a) * d * kx, hh / 2 - 8, cz + Math.sin(a) * d * kz); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 3);
        s.set(w, hh, w * (0.7 + rand() * 0.5));
        im.setMatrixAt(i, m4.compose(p, q, s));
      }
      G.add(im);
    }
  }
  clouds(G, zi, night, rand) {
    // mây trôi
    const cm = tmat(0xffffff, { transparent: true, opacity: zi === 3 ? 0.35 : 0.92, emissive: new THREE.Color(night ? 0x1a2030 : 0x5c6c84) });
    if (zi === 3) { cm.color.set(0x6a4a44); cm.emissive.set(0x2a1410); }
    for (let i = 0; i < 18; i++) {
      const cg = new THREE.Group();
      const k = 4 + Math.floor(rand() * 4);
      for (let j = 0; j < k; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), cm); const big = 1 - Math.abs(j - (k - 1) / 2) / k; m.position.set((j - (k - 1) / 2) * 3.2, big * 1.6 + rand() * 0.6, (rand() - 0.5) * 2.5); m.scale.set(2.5 + big * 1.9 + rand() * 1.2, 1.7 + big * 2.9 + rand(), 2.6 + rand()); cg.add(m); }
      // đáy mây phẳng
      mergeByMat(cg); cg.scale.y = 0.85; // cả đám mây chung một chất liệu: gộp thành một lệnh vẽ
      const a = rand() * Math.PI * 2, d = 90 + rand() * 80;
      cg.position.set(Math.cos(a) * d, 25 + rand() * 30, Math.sin(a) * d);
      G.add(cg);
      this.anim.push({ o: cg, f: (o, t) => { o.position.x += Math.sin(t * 0.05 + i) * 0.01; } });
    }

  }
  // đường mòn từ trung tâm toả ra: tới hồ và hai hướng ngẫu nhiên
  makePaths(Z, rand) {
    const pts = [], P = PONDS[Z.flora];
    const add = (ax, az, bx, bz, ph) => {
      const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.8), px = -(bz - az) / L, pz = (bx - ax) / L;
      for (let i = 0; i <= n; i++) {
        const t = i / n, w = Math.sin(t * Math.PI * 2.3 + ph) * 3.2 * Math.sin(t * Math.PI);
        pts.push([ax + (bx - ax) * t + px * w, az + (bz - az) * t + pz * w]);
      }
    };
    if (P) { const a = Math.atan2(P.z - 3, P.x), d = Math.hypot(P.x, P.z - 3) - P.r - 1.2; add(0, 3, Math.cos(a) * d, 3 + Math.sin(a) * d, rand() * 6); }
    for (let k = 0; k < 2; k++) { const a = rand() * Math.PI * 2; add(0, 3, Math.cos(a) * 52, Math.sin(a) * 52, rand() * 6); }
    // lưới băm để tra khoảng cách nhanh
    const B = new Map(); this.pathB = B;
    for (const p of pts) { const k = Math.floor(p[0] / 4) + ',' + Math.floor(p[1] / 4); (B.get(k) || B.set(k, []).get(k)).push(p); }
  }
  // điểm có nằm trong nền nhà/công trình của làng không
  inHouse(x, z, pad = 0) {
    for (const h of this.houses) {
      const c = Math.cos(h.yaw), s = Math.sin(h.yaw), dx = x - h.x, dz = z - h.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < h.w / 2 + pad && Math.abs(lz) < h.d / 2 + pad) return true;
    }
    return Math.hypot(x, z + 4) < 4.6 + pad || (Math.abs(x) < 1.8 + pad && z > -13 && z < 21);
  }
  inPool(x, z, pad = 0) { return pools.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 1.5 + pad); }
  pathDist(x, z) {
    const B = this.pathB; if (!B) return 99;
    const cx = Math.floor(x / 4), cz = Math.floor(z / 4); let best = 99;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const L = B.get((cx + i) + ',' + (cz + j)); if (!L) continue;
      for (const p of L) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) best = d; }
    }
    return best;
  }

  scatter(im, n, rand, rmin, rmax, f) {
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      let x, z, tries = 0;
      do { const a = rand() * Math.PI * 2, d = rmin + Math.sqrt(rand()) * (rmax - rmin); x = Math.cos(a) * d; z = Math.sin(a) * d; tries++; }
      while (tries < 14 && (inVillage(x, z, 2) || this.inPool(x, z, 1)));
      f(i, x, z, m4);
      im.setMatrixAt(i, m4);
    }
    im.instanceMatrix.needsUpdate = true;
  }

  flora(G, zi, pal, rand) {
    const kind = ZONES[zi].flora;
    const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = new THREE.Quaternion(), E = new THREE.Euler();
    const tree = (n, trunkGeo, trunkCol, crowns) => {
      const trunks = new THREE.InstancedMesh(trunkGeo, tmat(trunkCol, {}, OCC), n);
      trunks.castShadow = true;
      const cms = crowns.map(c => { const m = new THREE.InstancedMesh(c.g, tmat(c.col, c.o || {}, { wind: WIND_TREE, occl: true }), n); m.castShadow = true; return m; });
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < n; i++) {
        let x, z, tries = 0;
        do { const a = rand() * Math.PI * 2, d = 10 + Math.sqrt(rand()) * 50; x = Math.cos(a) * d; z = Math.sin(a) * d; tries++; }
        while (tries < 14 && (inVillage(x, z, 3) || this.inPool(x, z, 1.5)));
        const y = heightAt(x, z), s = 0.8 + rand() * 0.6;
        trunks.setMatrixAt(i, m4.compose(V(x, y, z), Q.setFromEuler(E.set((rand() - 0.5) * 0.1, rand() * 6, (rand() - 0.5) * 0.1)), V(s, s, s)));
        crowns.forEach((c, k) => cms[k].setMatrixAt(i, m4.compose(V(x + (c.dx || 0) * s, y + c.y * s, z), Q.setFromEuler(E.set(0, rand() * 6, 0)), V(c.s * s * (0.85 + rand() * 0.3), c.sy * s, c.s * s * (0.85 + rand() * 0.3)))));
        this.colliders.push({ x, z, r: 0.6 * s });
      }
      G.add(trunks); cms.forEach(m => G.add(m));
    };
    if (kind === 'bamboo') {
      const n = 160, bg = new THREE.CylinderGeometry(0.09, 0.11, 7, 6); bg.translate(0, 3.5, 0);
      const st = new THREE.InstancedMesh(bg, tmat(pal.trunk, {}, { wind: WIND_TREE, occl: true }), n), lf = new THREE.InstancedMesh(leafFan(), tmat(pal.leaf, { side: THREE.DoubleSide }, { wind: WIND_TREE, occl: true }), n * 2);
      st.castShadow = lf.castShadow = true;
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < n / 5; i++) {
        let a = rand() * Math.PI * 2, d = 12 + Math.sqrt(rand()) * 46, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
        if (Math.abs(cx) < 8 && cz > -3 && cz < 15) cx += 14;
        for (let t = 0; t < 12 && this.inPool(cx, cz, 2.5); t++) { a = rand() * Math.PI * 2; d = 12 + Math.sqrt(rand()) * 46; cx = Math.cos(a) * d; cz = Math.sin(a) * d; }
        for (let j = 0; j < 5; j++) {
          const k = i * 5 + j, x = cx + (rand() - 0.5) * 2.2, z = cz + (rand() - 0.5) * 2.2, y = heightAt(x, z), s = 0.75 + rand() * 0.6;
          st.setMatrixAt(k, m4.compose(V(x, y, z), Q.setFromEuler(E.set((rand() - 0.5) * 0.15, 0, (rand() - 0.5) * 0.15)), V(1, s, 1)));
          lf.setMatrixAt(k * 2, m4.compose(V(x, y + 6.8 * s, z), Q.setFromEuler(E.set(0.2, rand() * 6, 0.1)), V(0.9, s, 0.9)));
          lf.setMatrixAt(k * 2 + 1, m4.compose(V(x + 0.3, y + 5.2 * s, z), Q.setFromEuler(E.set(-0.5, rand() * 6, 0.4)), V(0.7, 0.7 * s, 0.7)));
        }
        this.colliders.push({ x: cx, z: cz, r: 1.3 });
      }
      G.add(st); G.add(lf);
    } else if (kind === 'maple') {
      const tg = new THREE.CylinderGeometry(0.25, 0.4, 4, 7); tg.translate(0, 2, 0);
      tree(70, tg, pal.trunk, [{ g: new THREE.IcosahedronGeometry(1, 1), col: pal.leaf, y: 4.6, s: 2.6, sy: 2.1 }, { g: new THREE.IcosahedronGeometry(1, 0), col: 0xe8783a, y: 5.6, s: 1.6, sy: 1.4, dx: 0.8 }]);
    } else if (kind === 'pine') {
      const tg = new THREE.CylinderGeometry(0.2, 0.3, 3, 6); tg.translate(0, 1.5, 0);
      tree(90, tg, pal.trunk, [
        { g: new THREE.ConeGeometry(1, 1, 8), col: pal.leaf, y: 3.2, s: 2.2, sy: 2.8 },
        { g: new THREE.ConeGeometry(1, 1, 8), col: 0x5f8a7f, y: 4.8, s: 1.6, sy: 2.4 },
        { g: new THREE.ConeGeometry(1, 1, 8), col: 0xf4f8fb, y: 6.1, s: 0.9, sy: 1.6 }]);
    } else if (kind === 'dead' || kind === 'grave') {
      const tg = new THREE.CylinderGeometry(0.12, 0.35, 4.5, 5); tg.translate(0, 2.25, 0);
      const bg = new THREE.CylinderGeometry(0.05, 0.12, 2, 4); bg.translate(0, 1, 0); bg.rotateZ(0.9);
      tree(kind === 'dead' ? 50 : 40, tg, pal.trunk, [{ g: bg, col: pal.trunk, y: 2.6, s: 1, sy: 1 }, { g: bg.clone().rotateY(2.4), col: pal.trunk, y: 3.4, s: 0.8, sy: 0.8 }]);
      if (kind === 'dead') {
        this.embers(G, 0xff7a2a, 0, 1.1, 320);
        this.embers(G, 0x6a5a58, 1, 0.8, 160);
      } else {
        // bia mộ & đèn lồng ma
        const sm = tmat(0x8a8e92), gm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1.4, 0.25), sm, 70);
        gm.castShadow = true;
        this.scatter(gm, 70, rand, 10, 55, (i, x, z, m4) => { m4.compose(V(x, heightAt(x, z) + 0.6, z), Q.setFromEuler(E.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.2)), V(1, 0.8 + rand() * 0.5, 1)); });
        G.add(gm);
        const lan = new THREE.MeshBasicMaterial({ color: 0x7affd0 });
        for (let i = 0; i < 16; i++) {
          const a = rand() * Math.PI * 2, d = 12 + rand() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d;
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), lan);
          const y0 = heightAt(x, z) + 2 + rand() * 2;
          l.position.set(x, y0, z); G.add(l);
          this.anim.push({ o: l, f: (o, t) => { o.position.y = y0 + Math.sin(t * 1.3 + i) * 0.4; } });
        }
        this.embers(G, 0x7affd0, 3, 2.2, 140);
        this.embers(G, 0x9a8aff, 0, 0.7, 120);
      }
    } else if (kind === 'cloud') {
      const tg = new THREE.CylinderGeometry(0.22, 0.38, 3.2, 7); tg.translate(0, 1.6, 0);
      tree(60, tg, pal.trunk, [{ g: new THREE.IcosahedronGeometry(1, 1), col: pal.leaf, y: 3.8, s: 2.3, sy: 1.7 }, { g: new THREE.IcosahedronGeometry(1, 1), col: 0xffd0e4, y: 4.6, s: 1.5, sy: 1.2, dx: -0.7 }]);
      // đảo đá trôi
      const rm = tmat(pal.rock), gm = tmat(pal.ground2);
      for (let i = 0; i < 12; i++) {
        const a = rand() * Math.PI * 2, d = 40 + rand() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d, y0 = 10 + rand() * 18, s = 2 + rand() * 4;
        const isl = new THREE.Group();
        const b = new THREE.Mesh(new THREE.ConeGeometry(s, s * 1.8, 7), rm); b.rotation.x = Math.PI; b.position.y = -s * 0.9; isl.add(b);
        const t = new THREE.Mesh(new THREE.CylinderGeometry(s, s, 0.5, 7), gm); isl.add(t);
        isl.position.set(x, y0, z); G.add(isl);
        this.anim.push({ o: isl, f: (o, tt) => { o.position.y = y0 + Math.sin(tt * 0.5 + i) * 0.8; } });
      }
    }
    // thảm cỏ, hoa, bụi cây, hồ, bướm, lá rơi
    const clearOf = (x, z, pad = 0) => Math.hypot(x, z - 10) > 5.2 + pad && Math.hypot(x, z - 6) > 2.3 + pad && this.pathDist(x, z) > 1.15 + pad * 0.6 && !this.inHouse(x, z, pad + 0.6);
    decorate(this, G, kind, pal, rand, heightAt, clearOf);
    if (kind === 'pine') { this.embers(G, 0xffffff, 1, 1, 420); this.embers(G, 0xbfe8ff, 3, 1.4, 90); }
    if (kind === 'bamboo') this.embers(G, 0xeaffb0, 3, 1.6, 120);
    if (kind === 'maple') this.embers(G, 0xffc070, 3, 1.4, 90);
    if (kind === 'cloud') this.embers(G, 0xffffff, 3, 1.5, 90);
  }

  // hạt bay (tro, tuyết, lá rơi, đom đóm)
  // hạt bay chạy hoàn toàn trên GPU: mode 0 bay lên (tro, đom đóm), 1 tuyết rơi, 2 lá/cánh hoa rơi xoay, 3 bụi lơ lửng lấp lánh
  embers(G, col, mode = 0, size = 1, n = 260) {
    if (mode === true) mode = 1; else if (mode === false) mode = 0;
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), r = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (Math.random() - 0.5) * 80; p[i * 3 + 1] = Math.random() * 14; p[i * 3 + 2] = (Math.random() - 0.5) * 80;
      r[i * 4] = Math.random(); r[i * 4 + 1] = Math.random(); r[i * 4 + 2] = 0.6 + Math.random() * 0.8; r[i * 4 + 3] = Math.random() * 6.28;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('rnd', new THREE.BufferAttribute(r, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const glow = mode === 0 || mode === 3;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(col) }, uCen: { value: new THREE.Vector3() }, uS: { value: size }, uM: { value: mode } },
      vertexShader: `attribute vec4 rnd; uniform float uT, uS, uM; uniform vec3 uCen; varying float vA; varying float vRot; varying float vK;
        void main(){
          float sp = rnd.z, ph = rnd.w; vec3 b = position;
          float vy = uM < 0.5 ? 0.6 : uM < 1.5 ? -1.3 : uM < 2.5 ? -0.9 : 0.12;
          float y = mod(b.y + vy * sp * uT, 14.0);
          float sw = uM > 1.5 && uM < 2.5 ? 1.4 : 0.5;
          vec3 w = vec3(b.x + sin(uT * 0.7 * sp + ph) * sw + (uM > 1.5 && uM < 2.5 ? uT * 0.6 : 0.0), y + uCen.y, b.z + cos(uT * 0.5 * sp + ph * 1.3) * sw);
          w.xz = mod(w.xz - uCen.xz + 40.0, 80.0) - 40.0 + uCen.xz;
          vec4 mv = modelViewMatrix * vec4(w, 1.0);
          gl_Position = projectionMatrix * mv;
          float base = uM < 0.5 ? 0.16 : uM < 1.5 ? 0.22 : uM < 2.5 ? 0.42 : 0.12;
          gl_PointSize = base * uS * (0.7 + rnd.x * 0.8) * 420.0 / -mv.z;
          float edge = smoothstep(0.0, 1.5, y) * smoothstep(14.0, 11.0, y);
          float tw = uM < 0.5 ? 0.6 + 0.4 * sin(uT * 3.0 * sp + ph) : uM > 2.5 ? pow(0.5 + 0.5 * sin(uT * 2.2 * sp + ph), 3.0) : 1.0;
          vA = edge * tw * smoothstep(60.0, 25.0, -mv.z);
          vRot = uT * (1.0 + rnd.y * 2.0) + ph; vK = rnd.y;
        }`,
      fragmentShader: `uniform vec3 uC; uniform float uM; varying float vA; varying float vRot; varying float vK;
        void main(){
          vec2 q = gl_PointCoord - 0.5; float a;
          if (uM > 1.5 && uM < 2.5) {
            // lá: elip xoay + gân giữa, lật mặt theo thời gian
            float c = cos(vRot), s = sin(vRot); q = mat2(c, -s, s, c) * q; q.x /= 0.35 + 0.3 * abs(sin(vRot * 0.7));
            float d = length(q * vec2(1.0, 1.6)); a = smoothstep(0.5, 0.42, d);
            vec3 col = uC * (0.75 + 0.35 * vK) * (1.0 - 0.25 * smoothstep(0.04, 0.0, abs(q.x)));
            gl_FragColor = vec4(col, a * vA * 0.95); return;
          }
          float d = length(q);
          if (uM > 0.5 && uM < 1.5) a = smoothstep(0.5, 0.15, d);
          else a = exp(-d * d * 22.0) + smoothstep(0.08, 0.0, abs(q.x)) * smoothstep(0.08, 0.0, abs(q.y)) * 0.0;
          gl_FragColor = vec4(uC * (uM > 0.5 && uM < 1.5 ? 1.0 : 1.8) * a * vA, a * vA);
        }`,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; G.add(pts);
    this.anim.push({ o: pts, f: (o, t, dt, c) => { m.uniforms.uT.value = t; m.uniforms.uCen.value.set(c.x, Math.max(0, c.y - 0.5), c.z); } });
  }

  pavilion(G, pal) {
    const mau = LANG[this.map?.qs]?.dinh || [0xb8352c, 0x2f4a48, 0xc9c2b2, 0xe6c068], red = tmat(mau[0]), roof = tmat(mau[1], { transparent: true }), stone = tmat(mau[2]), gold = tmat(mau[3], { transparent: true }); // màu đình theo làng
    const p = new THREE.Group(); p.position.set(0, heightAt(0, 10), 10);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 0.6, 8), stone); base.position.y = 0.3; base.receiveShadow = true; p.add(base);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + Math.PI / 8;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.4, 8), red); c.position.set(Math.cos(a) * 3.4, 2.3, Math.sin(a) * 3.4); c.castShadow = true; p.add(c);
      this.colliders.push({ x: Math.cos(a) * 3.4, z: 10 + Math.sin(a) * 3.4, r: 0.4 });
    }
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.8, 8, 1, true), roof); r1.position.y = 4.6; r1.rotation.y = Math.PI / 8; r1.material.side = THREE.DoubleSide; r1.castShadow = true; p.add(r1);
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 8), roof); r2.position.y = 5.9; r2.rotation.y = Math.PI / 8; r2.castShadow = true; p.add(r2);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), gold); tip.position.y = 6.9; p.add(tip);
    // mái cong: đầu đao
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const e = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.9, 5), gold);
      e.position.set(Math.cos(a) * 5.4, 4.0, Math.sin(a) * 5.4); e.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); p.add(e);
    }
    // đèn lồng
    const lm = new THREE.MeshBasicMaterial({ color: 0xffb35a });
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lm); l.position.set(s * 2.4, 3.4, 3.2); l.scale.y = 1.3; p.add(l); }
    G.add(p);
    // mái đình mờ đi khi che người chơi hoặc camera chui vào mái
    this.fades.push({ x: 0, z: 10, y: p.position.y + 4.6, r: 5.8, mats: [roof, gold], o: 1 });
  }

  circle(G, x, z, col) {
    const g = new THREE.Group(); g.position.set(x, heightAt(x, z) + 0.06, z);
    const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.8, 48), m); r1.rotation.x = -Math.PI / 2; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.1, 6), m); r2.rotation.x = -Math.PI / 2; g.add(r2);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 4, 32, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = 2; g.add(beam);
    G.add(g);
    this.anim.push({ o: g, f: (o, t) => { r2.rotation.z = t * 0.8; beam.material.opacity = 0.08 + Math.sin(t * 2) * 0.04; } });
    return g;
  }

  // ---------- Luận Kiếm Đài (PvP) ----------
  buildArena(style = 'duel') {
    this.clear(); this.scene.userData.ray = 0; this.scene.userData.split = 0.25;
    this.mode = 'arena';
    zoneSeed = 999; pools = []; this.lava = [];
    const T = ARENAS[style], tw = !!T;
    // tháp trấn yêu & Bí Cảnh: mỗi nơi một bảng màu; đài luận kiếm giữ trời xanh
    this.palette(tw ? T : { sky: 0x6f8fd8, fog: 0xe9d9e8, ground: 0x8a8070 });
    this.sun.intensity = tw ? T.sunK : 2.4; this.sun.color.set(tw ? T.sun : 0xffe8d0); this.hemi.intensity = tw ? 1.05 : 1.3;
    this.skyMat.uniforms.sunC.value.copy(this.sun.color); this.skyMat.uniforms.cloudK.value = tw ? 0.5 : 1;
    this.scene.fog.near = 60; this.scene.fog.far = 260;
    const G = new THREE.Group(); this.arena = G; this.scene.add(G);
    const stone = tmat(tw ? T.st : 0xd8d0bf), stone2 = tmat(tw ? T.st2 : 0xa89c86), red = tmat(tw ? T.col : 0xb8352c), gold = tmat(tw ? T.cap : 0xe6c068);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 1.2, 48), stone); plat.position.y = -0.6; plat.receiveShadow = true; G.add(plat);
    const under = new THREE.Mesh(new THREE.ConeGeometry(18, 22, 12), stone2); under.position.y = -12.2; under.rotation.x = Math.PI; G.add(under);
    const ring = new THREE.Mesh(new THREE.RingGeometry(7.5, 8, 64), new THREE.MeshBasicMaterial({ color: tw ? T.ring : 0x3f9c8c, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; G.add(ring);
    const yy = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.8, 64), new THREE.MeshBasicMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide })); yy.rotation.x = -Math.PI / 2; yy.position.y = 0.02; G.add(yy);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 5, 8), red); c.position.set(Math.cos(a) * 17, 2.5, Math.sin(a) * 17); c.castShadow = true; G.add(c);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), gold); cap.position.set(Math.cos(a) * 17, 5.2, Math.sin(a) * 17); G.add(cap);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3), new THREE.MeshToonMaterial({ color: i % 2 ? (T?.flag ?? 0x2f8a7e) : 0xf1f4f2, gradientMap: gradMap(), side: THREE.DoubleSide }));
      fl.position.set(Math.cos(a) * 17, 3.2, Math.sin(a) * 17); fl.rotation.y = -a; G.add(fl);
      this.anim.push({ o: fl, f: (o, t) => { o.rotation.y = -a + Math.sin(t * 2 + i) * 0.25; } });
    }
    const cm = tmat(0xffffff, { transparent: true, opacity: 0.9 });
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, d = 25 + Math.random() * 90;
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cm); m.scale.set(6 + Math.random() * 8, 2 + Math.random() * 2, 5);
      m.position.set(Math.cos(a) * d, -8 - Math.random() * 14, Math.sin(a) * d); G.add(m);
    }
    const mg = new THREE.ConeGeometry(1, 1, 6);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, d = 160 + Math.random() * 40;
      const m = new THREE.Mesh(mg, tmat(new THREE.Color(0x8a90b0).lerp(new THREE.Color(0xe9d9e8), 0.4)));
      m.scale.set(20 + Math.random() * 20, 60 + Math.random() * 80, 20); m.position.set(Math.cos(a) * d, 10, Math.sin(a) * d); G.add(m);
    }
    if (T?.prop) { // tinh thể / lửa đài / cột cát lơ lửng quanh đài
      const pm = new THREE.MeshToonMaterial({ color: T.prop, emissive: T.ring, emissiveIntensity: 0.45, gradientMap: gradMap() });
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2 + 0.2, d = 21 + (i % 3) * 3.5, h = 1.6 + (i * 7 % 5) * 0.7;
        const m = new THREE.Mesh(style === 'kim' ? new THREE.BoxGeometry(1.3, h * 2.4, 1.3) : new THREE.OctahedronGeometry(1, 0), i % 2 ? pm : stone2);
        if (style !== 'kim') m.scale.set(0.8, h, 0.8);
        const y0 = (i % 4) * 1.2 - 0.5; m.position.set(Math.cos(a) * d, y0, Math.sin(a) * d); m.rotation.set((i % 3 - 1) * 0.25, i, (i % 2 - 0.5) * 0.4); G.add(m);
        this.anim.push({ o: m, f: (o, t) => { o.position.y = y0 + Math.sin(t * 0.8 + i) * 0.5; } });
      }
    }
    if (tw) { this.embers(G, T.em, 3, 1.8, 140); this.embers(G, T.ring, 0, 0.9, 160); }
    return G;
  }
  arenaHeight() { return 0; }

  // trời tối dần rồi sáng lại (canh trà ban đêm)
  dusk(dt) {
    const w = this.map && this.night ? 1 : 0, k = this.nk || 0; if (k === w) return; const n = this.nk = Math.abs(w - k) < 0.004 ? w : k + (w - k) * Math.min(1, dt * 1.4), u = this.skyMat.uniforms, F = this.scene.fog.color;
    if (!this.day) this.day = { top: u.top.value.clone(), bot: u.bot.value.clone(), fog: F.clone(), sun: this.sun.color.clone() }; const D = this.day, c = new THREE.Color();
    if (this.night) this.red = this.night === 2; const R = this.red;
    this.lit(); this.sun.intensity *= 1 - n * (R ? 0.42 : 0.62); this.hemi.intensity *= 1 - n * 0.42; this.sun.color.copy(D.sun).lerp(c.set(R ? 0xff8a7a : 0x9db8ff), n); F.copy(D.fog).lerp(c.set(R ? 0x4a1424 : 0x24405c), n); u.top.value.copy(D.top).lerp(c.set(R ? 0x1c0612 : 0x0c1c38), n); u.bot.value.copy(D.bot).lerp(c.set(R ? 0x6a1c2a : 0x2c4a68), n); u.sunK.value = 1 - n * 0.85; this.scene.userData.ray = 1 - n; if (!n) this.day = null;
  }
  update(t, dt, center, cam) {
    this.dusk(dt);
    this.lite.tick(dt, this.view); this.camPos = cam; this.skyMat.uniforms.uT.value = t;
    for (const a of this.anim) a.f(a.o, t, dt, center);
    if (!cam) return;
    for (const f of this.fades) {
      const pd = Math.hypot(center.x - f.x, center.z - f.z), cd = Math.hypot(cam.x - f.x, cam.z - f.z);
      const hide = pd < f.r - 0.4 || (cd < f.r + 0.8 && cam.y > f.y - 2.2);
      const o = f.o + ((hide ? 0.18 : 1) - f.o) * Math.min(1, dt * 8);
      if (Math.abs(o - f.o) < 1e-3) continue;
      f.o = o;
      for (const m of f.mats) { m.opacity = o; m.depthWrite = m.forceSinglePass = o > 0.95; }
    }
  }
}
