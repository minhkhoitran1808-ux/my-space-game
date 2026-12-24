// Vân Kiếm Lục — lõi trò chơi: camera góc nhìn thứ ba, điều khiển, chiến đấu, AI, hiệu ứng
import { skinJoin } from './npc.js';
import * as THREE from 'three';
import { yeuStep, dirtStep } from './yeuchieu.js';
import { yeuWarm, yeuKeep } from './yeuthu.js';
import { bongBoom } from './yeuchieu2.js';
import { MapQuests } from './quest1.js';
import { Chests } from './ruong.js';
import { Gorge, webModel, pillarModel } from './mangto.js';
import { rockModel } from './hoason.js';
import { ZONES, MOBS, SKILL_BY, BEAST_BY, CRAR, GRADES, PILLS, LEVEL_CAP, WPN_EL, BOOK_DROPS, AFFINITY, SHIELD, BOSS_SIG, ELEM, DUNGEONS, dungeonFloor, BLESS, DAN } from './data.js';
import { THAP, floorOf, newRun, thapEnter, thapTick, thapMob, thapAuto, thapClean, thapReward, rollDoors } from './thap.js';
import { buildThap } from './thapcanh.js';
import {
  S, emit, on, rnd, ri, pick, calcStats, gainExp, rollDrop, addItem, track, itemName, beastMult, saveLocal, addPages, rollPiece, addPiece, storyState, dunLeft, rollSet, power,
} from './state.js';
import * as SK from './skills.js';
import { wield, lookKey, okLook } from './weapon.js';
import { buildHero, buildCreature } from './models.js';
import { World, heightAt, BOUND, inVillage, hasMap, loadMap } from './world.js';
import { Post, U as LOOK } from './look.js';
import { Blobs } from './bongdat.js';
import { sfx, vib } from './audio.js';
import { startMed, stopMed, tickMed, breathe, breathR } from './med.js';
import { TVIEW } from './trib.js';
import { VIEWS, VFOV } from './void.js';
import { eye, sight, autoSees, dodged, watch, hint, fastOf } from './nedon.js';
import { crescentGeo, crescentMat, sigilMesh, shieldMat, flyingSword, boltMesh, setOpacity, FXK, pooled, glowMat, warnDisc, warnLine, warnWave } from './fxlib.js';

const V3 = THREE.Vector3;
const _v = new V3(), _v2 = new V3();
export const DUEL_HP = 6;
const ARENA_R = 16;
const BOSS_KILLS = 40;
const lerp = (a, b, k) => a + (b - a) * k;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const dirOf = y => _v.set(Math.sin(y), 0, Math.cos(y));
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// dòng báo nhận đồ: nói rõ món nào bị phân giải, được gì, món nào vào Kho tạm
const salvTxt = (it, v) => ({ txt: `Túi đầy, phân giải ${itemName(it)}: +${v.iron} Tinh thiết, +${v.silver} Bạc`, c: GRADES[it.g].c });
const got = (it, r) => r.full ? [salvTxt(it, r.v)] : [{ it, salv: r.salvaged, stash: r.stash }, ...(r.out ? [salvTxt(r.out, r.v)] : [])];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ---------- hệ hạt ----------
class Particles {
  constructor(scene, n = 2000) {
    this.n = n; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grav = new Float32Array(n); this.s0 = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('pcol', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('psize', new THREE.BufferAttribute(this.size, 1));
    this.g = g;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { scale: { value: 400 } },
      vertexShader: 'attribute vec3 pcol; attribute float psize; uniform float scale; varying vec3 vc; void main(){ vc=pcol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=psize*scale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vc; void main(){ vec2 c=gl_PointCoord-0.5; float d=length(c); if(d>0.5) discard; float a=smoothstep(0.5,0.0,d); gl_FragColor=vec4(vc*a*2.3,a); }',
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
    scene.add(this.pts);
    this.c = new THREE.Color(); this.c2 = new THREE.Color(); this.k = 1; this.live = false; this.pts.visible = false;
  }
  emit(x, y, z, o = {}) {
    let n = o.n ?? 10; if (this.k < 1) { n *= this.k; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); if (!n) return; } this.live = true;
    const spd = o.spd ?? 4, life = o.life ?? 0.7, size = o.size ?? 0.25;
    this.c.set(o.col ?? 0xffffff); if (o.col2) this.c2.set(o.col2);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, j = i * 3;
      this.pos[j] = x + (Math.random() - 0.5) * (o.spread ?? 0.3); this.pos[j + 1] = y + (Math.random() - 0.5) * (o.spread ?? 0.3); this.pos[j + 2] = z + (Math.random() - 0.5) * (o.spread ?? 0.3);
      const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.3) * Math.PI * (o.flat ? 0.15 : 0.6), s = spd * (0.4 + Math.random() * 0.6);
      this.vel[j] = Math.cos(a) * Math.cos(e) * s + (o.vx || 0); this.vel[j + 1] = Math.sin(e) * s + (o.up ?? 2); this.vel[j + 2] = Math.sin(a) * Math.cos(e) * s + (o.vz || 0);
      const cc = o.col2 && Math.random() < 0.5 ? this.c2 : this.c;
      this.col[j] = cc.r; this.col[j + 1] = cc.g; this.col[j + 2] = cc.b;
      this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.6);
      this.s0[i] = size * (0.6 + Math.random() * 0.8); this.grav[i] = o.grav ?? 6;
    }
  }
  update(dt) {
    this.pts.visible = this.live; if (!this.live) return; // không còn hạt nào thì khỏi tính, khỏi gửi lên GPU, khỏi vẽ
    let alive = false;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.size[i] = 0; continue; }
      alive = true;
      this.life[i] -= dt;
      const j = i * 3;
      this.vel[j + 1] -= this.grav[i] * dt;
      this.vel[j] *= 0.98; this.vel[j + 2] *= 0.98;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      this.size[i] = this.life[i] > 0 ? this.s0[i] * Math.min(1, this.life[i] / this.max[i] * 1.6) : 0;
    }
    this.live = alive; this.g.attributes.position.needsUpdate = true; this.g.attributes.pcol.needsUpdate = true; this.g.attributes.psize.needsUpdate = true;
  }
}

// ---------- vệt kiếm ----------
class Trail {
  constructor(scene, n = 14) {
    this.n = n; this.pts = [];
    const g = new THREE.BufferGeometry();
    this.p = new Float32Array(n * 2 * 3); this.a = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.a, 1));
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.g = g;
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
      uniforms: { col: { value: new THREE.Color(0x9fdcff) } },
      vertexShader: 'attribute float alpha; varying float va; void main(){ va=alpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 col; varying float va; void main(){ vec3 c = mix(col * 2.6, vec3(2.6), smoothstep(0.55, 0.85, va)); gl_FragColor=vec4(c*va, va); }',
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
    scene.add(this.mesh);
  }
  update(active, base, tip) {
    if (active) { this.pts.unshift([base.clone(), tip.clone()]); if (this.pts.length > this.n) this.pts.pop(); }
    else if (this.pts.length) { this.pts.pop(); if (this.pts.length) this.pts.pop(); }
    const m = this.pts.length; this.mesh.visible = m > 1; if (m < 2) return;
    for (let i = 0; i < m; i++) {
      const [b, t] = this.pts[i], f = 1 - i / m;
      this.p.set([b.x, b.y, b.z, t.x, t.y, t.z], i * 6);
      this.a[i * 2] = 0.05 * f; this.a[i * 2 + 1] = 0.85 * f;
    }
    this.g.setDrawRange(0, Math.max(0, (m - 1) * 6));
    this.g.attributes.position.needsUpdate = true; this.g.attributes.alpha.needsUpdate = true;
  }
}

// ---------- hình khối hiệu ứng dùng chung ----------
const FXG = {};
const fxg = (k, f) => FXG[k] || (FXG[k] = f());
const addMat = (c, o = 0.9) => glowMat(c, 1.7, o);

// mắt, móng, tai nhỏ không cần đổ bóng: bóng của thân đã che, đỡ được nửa số lệnh vẽ
function slimShadow(root, R) { root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh || !o.castShadow) return; o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < R) o.castShadow = false; }); }
export class Game {
  constructor(canvas, overlay) {
    this.canvas = canvas; this.overlay = overlay;
    // khung vẽ đục (alpha: false): ở bậc Thấp cảnh vẽ thẳng ra màn, cỏ và lá ghi độ trong riêng nên từng bị nhạt màu
    const opt = { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'high-performance' }, context = canvas.getContext('webgl2', opt);
    this.renderer = new THREE.WebGLRenderer({ canvas, ...opt, ...(context && { context }) });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1000);
    this.world = new World(this.scene); this.world.view = this.camera;
    this.post = new Post(this.renderer); this.blobs = new Blobs(this.scene);
    this.post.setStyle(S.set.style || 'vivid');
    this.parts = new Particles(this.scene);
    this.trail = new Trail(this.scene);
    this.q1 = new MapQuests(this); this.ruong = new Chests(this); this.gorge = new Gorge(this);
    this.units = []; this.pets = []; this.projs = []; this.fx = []; this.teles = [];
    this.t = 0; this.mode = 'zone'; this.auto = false; this.paused = false;
    this.cam = { yaw: 0, pitch: 0.44, dist: 9, touched: 0, cur: new V3(), look: new V3() };
    this.input = { keys: {}, atk: false, joy: { x: 0, z: 0 } };
    this.zoneKills = 0; this.boss = null; this.shake = 0; this.hitstop = 0;
    this.dmgPool = []; this.barPool = [];
    this.netSendT = 0;
    this.buildOverlay();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.bindInput();
    on('equip', () => this.refreshPlayer());
    on('team', () => this.player && this.attachPets(this.player, S.team.map(id => [id, S.beasts[id]?.s || 1])));
    on('levelup', () => this.onLevel());
  }

  // 'auto': bắt đầu ở mức Vừa trên máy cảm ứng, Cao trên máy tính; FPS thấp thì tự hạ một bậc. Máy đã từng phải hạ thì lần sau vào thẳng bậc đó (nhớ trên máy này, 7 ngày)
  autoStart() {
    try { const [q, t] = (localStorage.getItem('vankiem_q') || '').split('|'); if (['med', 'low', 'ultra'].includes(q) && Date.now() - t < 6048e5) return q; } catch (e) { }
    return !matchMedia('(pointer: coarse)').matches ? 'high' : (navigator.deviceMemory || 8) <= 2 ? 'low' : 'med';
  }
  setQuality(q) {
    this.autoQ = q === 'auto';
    if (this.autoQ) { q = this.qNow || this.autoStart(); this.fpsAcc = 0; this.fpsN = 0; this.fpsWait = 4; }
    this.qNow = q;
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 2) : q === 'med' ? Math.min(dpr, 1.25) : q === 'ultra' ? 0.75 : 1);
    const lo = q === 'low' || q === 'ultra'; this.renderer.shadowMap.enabled = !lo; LOOK.uDet.value = lo ? 0 : 1; this.blobs.on = lo;
    this.world.setShadowQuality(q); this.void?.setQuality(q);
    this.post.enabled = !lo; this.parts.k = q === 'ultra' ? 0.45 : 1; this.post.setHQ(q === 'high');
    this.resize();
  }
  // gọi mỗi khung hình với thời gian thực (giây)
  perfTick(real) {
    if (!this.autoQ || document.hidden) return;
    if (this.fpsWait > 0) { this.fpsWait -= real; return; }
    this.fpsAcc += real; this.fpsN++;
    if (this.fpsAcc < 3) return;
    const fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0;
    if (fps < (S.set.fps === 30 ? 24 : 40) && this.qNow !== 'ultra') {
      const nq = { high: 'med', med: 'low' }[this.qNow] || 'ultra'; try { localStorage.setItem('vankiem_q', nq + '|' + Date.now()); } catch (e) { }
      this.qNow = nq; this.setQuality('auto'); this.fpsWait = 4;
      emit('toast', `Đồ họa tự hạ xuống mức ${{ med: 'Vừa', low: 'Thấp', ultra: 'Siêu nhẹ' }[nq]} cho mượt hơn (${Math.round(fps)} khung/giây)`);
    }
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.post?.setSize(w, h, this.renderer.getPixelRatio());
    this.parts.mat.uniforms.scale.value = h * 0.5 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.W = w; this.H = h;
  }

  // ======================================================================
  // ĐIỀU KHIỂN
  // ======================================================================
  bindInput() {
    const K = this.input.keys;
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      const k = e.key.toLowerCase();
      K[k] = true;
      if (k === 'j') this.input.atk = true;
      if (k === 'k' || k === ' ' || k === 'shift') { this.dodge(); e.preventDefault(); }
      if (k === '1' || k === 'u') this.useSkill(0);
      if (k === '2' || k === 'i') this.useSkill(1);
      if (k === '3' || k === 'o') this.useSkill(2);
      if (k === '4' || k === 'l') this.useSkill(3);
      if (k === 'q') this.useSkill('guard');
      if (k === 'r') this.useSkill('ult');
      if (k === 'h') this.potion();
      if (k === 't') this.toggleAuto();
      if (k === 'y') this.toggleMed();
      if (k === 'f' && this.npcNear) emit('talk', this.npcNear.D);
      if (k === 'z') this.cam.yaw += 0.35;
      if (k === 'x') this.cam.yaw -= 0.35;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); K[k] = false; if (k === 'j') this.input.atk = false; });
    addEventListener('blur', () => { for (const k in K) K[k] = false; this.input.atk = false; });

    const cv = this.canvas;
    const ptrs = new Map();
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture?.(e.pointerId);
      const touch = e.pointerType === 'touch';
      const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, btn: e.button, joy: false };
      if (touch && !this.med && e.clientX < this.W * 0.45 && this.joyId == null) { p.joy = true; this.joyId = e.pointerId; this.joyShow(e.clientX, e.clientY); }
      ptrs.set(e.pointerId, p); if (this.mir) { p.joy = false; p.mir = true; return; }
      if (this.med?.trib) { if (touch || e.button === 0) breathe(this); p.done = true; return; } // độ kiếp cần canh nhịp: tính ngay lúc chạm xuống
      if (!touch && e.button === 0) { this.clickT = performance.now(); }
    });
    cv.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (p.mir) { p.x = e.clientX; p.y = e.clientY; if (this.mir) this.mir.yaw += dx * 0.011; return; }
      const o = ptrs.size === 2 && [...ptrs.values()].find(q => q !== p);
      if (o && !o.joy && !p.joy) { // chụm hai ngón: phóng to, thu nhỏ
        const d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        p.x = e.clientX; p.y = e.clientY; p.moved += 9; o.moved += 9; this.zoom((d0 - d1) * 0.02); return;
      }
      p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
      if (p.joy) {
        let jx = (p.x - p.sx) / 55, jy = (p.y - p.sy) / 55;
        const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
        this.input.joy.x = jx; this.input.joy.z = -jy;
        this.joyKnob(jx, jy);
      } else if (p.moved > 4 && !this.med?.trib) {
        this.cam.yaw -= dx * 0.0062; this.cam.pitch = this.med ? clamp(this.cam.pitch + dy * 0.0045, -0.2, 1.35) : clamp(this.cam.pitch + dy * 0.0045, 0.05, 1.25);
        if (this.med) this.med.glide = false;
        this.cam.touched = this.t;
        if (!e.pointerType || e.pointerType === 'mouse') this.input.atk = false;
      }
    });
    const up = e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      ptrs.delete(e.pointerId); if (p.done || p.mir) return;
      if (p.joy) { this.joyId = null; this.input.joy.x = this.input.joy.z = 0; this.joyHide(); }
      else if (this.med && e.type === 'pointerup' && e.pointerType === 'touch' && p.moved <= 8) breathe(this); // đang ngồi: chạm chỗ nào cũng là điều tức
      if (e.pointerType === 'mouse' && p.btn === 0) {
        if (p.moved <= 4) this.queueAttack();
        this.input.atk = false;
      }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { this.holdT = setTimeout(() => { const p = ptrs.get(e.pointerId); if (p && p.moved <= 4 && !this.med) this.input.atk = true; }, 180); } });
    cv.addEventListener('wheel', e => { this.zoom(e.deltaY * 0.01); e.preventDefault(); }, { passive: false });
  }
  // ---- soi gương: ngừng thế giới, đứng trước mặt nhân vật để chỉnh dung mạo ----
  mirror(on) {
    if (!on) { this.mir = null; if (this.player) this.player.model.sword.visible = true; this.paused = false; this.cam.init = false; return true; }
    const p = this.player; if (!p || p.dead || this.mode !== 'zone' || this.med) return false;
    this.toggleAuto(false); this.input.atk = false; p.queued = 0; this.paused = true;
    // chọn hướng thoáng nhất quanh người
    const obs = [...(this.world.colliders || []), ...(this.world.camBlocks || [])]; let best = -1, yaw = p.yaw;
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; let s = 9; for (const o of obs) { const x = o.x - p.pos.x, z = o.z - p.pos.z, f = x * Math.sin(a) + z * Math.cos(a), l = Math.abs(x * Math.cos(a) - z * Math.sin(a)) - (o.r || 0.5); if (f > 0 && f < 9 && l < 0.9) s = Math.min(s, f); } const L = this.world.sunDir; if (L) s += (L.x * Math.sin(a) + L.z * Math.cos(a)) * 2.5; s -= Math.abs(angDiff(p.yaw, a)) * 0.2; if (s > best) { best = s; yaw = a; } }
    p.model.sword.visible = false; p.yaw = yaw; this.mir = { yaw: 0, near: 0, k: 0 }; return true;
  }
  setLook(look) {
    const p = this.player; if (!p) return; const old = p.model, m = buildHero(look || {}); skinJoin(m.root, m); old.joined?.geometry.dispose(); old.joined?.skeleton.dispose();
    this.scene.remove(p.root); old.skel?.dispose(); old.M.dispose(); p.model = m; p.root = m.root; p.root.position.copy(p.pos); p.root.rotation.y = p.yaw; this.scene.add(p.root); m.setGlow(this.weaponGlow()); this.arm(); m.sword.visible = !this.mir;
  }
  zoom(d) { const C = this.cam; if (this.mir) { this.mir.near = d < 0 ? 1 : 0; return; } if (this.med?.trib) return; if (this.med) { this.med.dist = clamp(this.med.dist + d * 0.5, 1.9, 9); this.med.glide = false; } else C.dist = clamp(C.dist + d, 3.5, 16); }
  joyShow(x, y) { const j = this.joyEl; j.style.display = 'block'; j.style.left = x + 'px'; j.style.top = y + 'px'; this.joyKnob(0, 0); }
  joyKnob(x, y) { this.joyEl.firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
  joyHide() { this.joyEl.style.display = 'none'; }
  press(k, down) {
    if (k === 'atk') { this.input.atk = down; if (down) this.queueAttack(); }
    else if (down) {
      if (k === 'dodge') this.dodge();
      else if (k[0] === 's' && k.length === 2 && k[1] >= '1' && k[1] <= '4') this.useSkill(+k[1] - 1);
      else if (k === 'sg') this.useSkill('guard'); else if (k === 'su') this.useSkill('ult');
      else if (k === 'pot') this.potion();
    }
  }
  toggleMed() { if (this.med?.trib) return; if (this.med) stopMed(this); else startMed(this); }
  toggleAuto(v) { this.auto = v ?? !this.auto; emit('auto', this.auto); }

  moveInput() {
    const K = this.input.keys;
    let f = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0);
    let r = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
    f += this.input.joy.z; r += this.input.joy.x;
    const l = Math.hypot(f, r);
    if (l < 0.12) return null;
    if (l > 1) { f /= l; r /= l; }
    const y = this.cam.yaw;
    return new V3(Math.sin(y) * f - Math.cos(y) * r, 0, Math.cos(y) * f + Math.sin(y) * r);
  }

  // ======================================================================
  // DOM: số sát thương, thanh máu
  // ======================================================================
  buildOverlay() {
    const o = this.overlay;
    for (let i = 0; i < 60; i++) { const el = document.createElement('div'); el.className = 'dmg'; o.appendChild(el); this.dmgPool.push({ el, life: 0, p: new V3() }); }
    for (let i = 0; i < 28; i++) {
      const el = document.createElement('div'); el.className = 'hpb';
      el.innerHTML = '<b></b><i></i><span></span><em class="mk"></em><s></s>';
      o.appendChild(el); this.barPool.push(el);
    }
    this.joyEl = document.createElement('div'); this.joyEl.className = 'joy'; this.joyEl.innerHTML = '<i></i>'; o.appendChild(this.joyEl);
  }
  text(p, s, cls = '', up = 1, color = '') {
    const d = this.dmgPool.find(x => x.life <= 0) || this.dmgPool[0];
    d.life = 1; d.p.copy(p); d.p.y += up; d.p.x += rnd(-0.3, 0.3);
    d.el.textContent = s; d.el.className = 'dmg ' + cls; d.el.style.display = 'block'; d.el.style.color = color;
    d.slow = cls === 'react' || cls === 'ult' || cls === 'link' || cls === 'sig';
  }
  project(p) {
    _v2.copy(p).project(this.camera);
    if (_v2.z > 1) return null;
    return [(_v2.x * 0.5 + 0.5) * this.W, (-_v2.y * 0.5 + 0.5) * this.H];
  }
  updateOverlay(dt) {
    for (const d of this.dmgPool) {
      if (d.life <= 0) continue;
      d.life -= dt * (d.slow ? 0.75 : 1.1); d.p.y += dt * (d.slow ? 0.8 : 1.4);
      const s = this.project(d.p);
      if (!s || d.life <= 0) { d.el.style.display = 'none'; d.life = 0; continue; }
      d.el.style.transform = `translate(${s[0]}px,${s[1]}px) translate(-50%,-50%) scale(${0.8 + Math.min(1, (1 - d.life) * 6) * 0.3})`;
      d.el.style.opacity = Math.min(1, d.life * 2.5);
    }
    let bi = 0;
    const cp = this.camera.position;
    const list = this.units.filter(u => !u.isPlayer && !u.dead && (u.hp < u.mhp && !u.veil || u.elite || u.boss && !u.veil || u.kind === 'hero' || u.marks) && u.root.position.distanceTo(cp) < 40);
    for (const u of list) {
      if (bi >= this.barPool.length) break;
      _v2.copy(u.root.position); _v2.y += u.h + 0.35;
      const s = this.project(_v2); if (!s) continue;
      const el = this.barPool[bi++];
      el.style.display = 'block';
      el.style.transform = `translate(${s[0]}px,${s[1]}px) translate(-50%,-100%)`;
      el.className = 'hpb' + (u.elite ? ' elite' : '') + (u.boss ? ' boss' : '') + (u.kind === 'hero' ? ' foe' : '') + (u.stunT > 0 ? ' stun' : '');
      el.children[4].style.width = (u.stunT > 0 ? 100 : (u.stag || 0)) + '%';
      el.children[0].style.width = (u.hp / u.mhp * 100) + '%';
      el.children[1].style.width = (u.ghp / u.mhp * 100) + '%';
      const nm = u.kind === 'hero' ? u.name : (u.elite ? 'Tinh anh · ' : '') + u.name + ' · ' + u.lv;
      if (el.children[2].textContent !== nm) el.children[2].textContent = nm;
      const mk = SK.markHtml(u);
      if (el._mk !== mk) { el._mk = mk; el.children[3].innerHTML = mk; }
    }
    for (; bi < this.barPool.length; bi++) this.barPool[bi].style.display = 'none';
  }

  // ======================================================================
  // ĐƠN VỊ
  // ======================================================================
  heroLook(s) { return s.look || {}; }
  // mặt đất chỗ đứng: nền đình làng cao hơn đất 0,6, mép ngoài dốc lên
  ground(x, z) {
    if (this.mode !== 'zone') return 0;
    return heightAt(x, z) + 0.6 * clamp((4.9 - Math.hypot(x, z - 10)) / 0.7, 0, 1);
  }

  addHero(o) {
    const m = buildHero(o.look || {}); skinJoin(m.root, m);
    const u = {
      kind: 'hero', model: m, root: m.root, h: m.height, r: m.radius, pos: new V3(o.x || 0, 0, o.z || 0), yaw: o.yaw || 0,
      kb: new V3(), team: o.team, st: o.st, lv: o.lv, name: o.name || '', isPlayer: !!o.isPlayer, ai: !!o.ai, remote: !!o.remote,
      hp: 0, mhp: 0, ghp: 0, mp: 100, mmp: 100, cds: {}, links: {}, qi: 0, kit: o.kit || null, wel: o.wel || 'kiem', combo: 0, comboT: 0, atkT: -1, atkDur: 0.42, hitDone: false, queued: 0,
      dodgeT: 0, dodgeCd: 0, dodgeDir: new V3(), shieldT: 0, potCd: 0, invul: 0, flash: 0, dead: false, deadT: 0,
      castT: 0, slowT: 0, state: { mode: 'idle', p: 0, t: 0, spd: 0, combo: 1 }, spd: 0, pets: [], hpMul: o.hpMul || 1, wanderT: 0,
      aiT: 0, aiDodgeT: 0,
    };
    u.mhp = u.st.hp * u.hpMul; u.hp = u.ghp = u.mhp;
    u.pos.y = this.ground(u.pos.x, u.pos.z);
    this.scene.add(u.root);
    this.units.push(u);
    if (o.glow) m.setGlow(o.glow); if (o.isPlayer) wield(m, S.eq.wpn ? lookKey(S.eq.wpn) : ''); else if (o.wpn && okLook(o.wpn)) wield(m, String(o.wpn));
    if (o.team !== undefined && o.beasts) this.attachPets(u, o.beasts);
    return u;
  }
  // kiếm trên tay đổi theo kiếm đang trang bị
  arm() { const p = this.player; if (p?.model) wield(p.model, S.eq.wpn ? lookKey(S.eq.wpn) : ''); }
  weaponGlow() {
    const w = S.eq.wpn;
    if (!w) return 0x6a8090;
    if (w.dv) return { thanhphong: 0x6ff0c0, tudien: 0xa87cff, huyetam: 0xff4a4a, hansuong: 0x9fdfff, luuvan: 0xffffff, thaihu: 0x5ad0ff, cuutieu: 0xc98cff, vanco: 0x7aff9a }[w.dv] || 0x9fdcff;
    return [0x8aa0b0, 0x6fe08a, 0x5aaeff, 0xb07cff, 0xffa23c, 0xff4a5a][w.g];
  }
  refreshPlayer() {
    const p = this.player; if (!p || this.mode !== 'zone') return;
    const ratio = p.hp / p.mhp;
    p.st = calcStats(); p.lv = S.lv;
    p.mhp = p.st.hp; p.hp = Math.min(p.mhp, Math.max(1, ratio * p.mhp)); p.ghp = Math.min(p.ghp, p.mhp);
    p.model.setGlow(this.weaponGlow()); this.arm();
    this.trail.mat.uniforms.col.value.set(this.weaponGlow());
  }
  attachPets(owner, list) {
    for (const pt of owner.pets) { this.scene.remove(pt.root); pt.model.M.dispose(); this.pets = this.pets.filter(x => x !== pt); }
    owner.pets = [];
    list.forEach(([id, star], i) => {
      const b = BEAST_BY[id]; if (!b) return;
      const m = buildCreature(b.arch, b.look, b.arch === 'serpent' ? 0.55 : 0.85);
      const pt = { kind: 'pet', b, star, owner, model: m, root: m.root, pos: owner.pos.clone().add(new V3(i - 1, 0, -1.5)), yaw: 0, cd: rnd(0.2, 1), bcd: rnd(2, 5), hcd: 3, state: { mode: 'idle', p: 0 }, spd: 0, slot: i, target: null };
      pt.mult = 1 + 0.25 * ((star || 1) - 1);
      this.scene.add(pt.root);
      owner.pets.push(pt); this.pets.push(pt);
    });
  }
  addMob(key, lv, x, z, o = {}) {
    const D = MOBS[key];
    const elite = !!o.elite, boss = !!D.boss;
    const m = D.arch === 'web' ? webModel() : D.arch === 'cot' ? pillarModel() : D.arch === 'da' ? rockModel() : buildCreature(D.arch, D.look, elite ? 1.35 : 1, true);
    if (elite && !m.aura) {
      const aura = new THREE.Mesh(fxg('ring', () => new THREE.RingGeometry(0.6, 0.95, 32)), addMat(0xffc94a, 0.55));
      aura.rotation.x = -Math.PI / 2; aura.position.y = 0.05; aura.scale.setScalar(m.radius * 2.2); m.root.add(aura); m.aura = aura;
    }
    const hpBase = (40 + 14 * lv + 1.15 * lv * lv) * D.hp;
    const atkBase = (7 + 2.6 * lv + 0.06 * lv * lv) * D.atk;
    const u = {
      kind: 'mob', key, D, model: m, root: m.root, h: m.height, r: Math.max(0.45, m.radius), flyer: m.flyer,
      pos: new V3(x, 0, z), yaw: rnd(0, 6.28), kb: new V3(), team: 1, lv, name: D.n, elite, boss,
      mhp: hpBase * (boss ? 28 : elite ? 5 : 1), atk: atkBase * (boss ? 2.2 : elite ? 1.6 : 1), def: 2 + 1.6 * lv,
      spd: D.spd * (elite ? 1.1 : 1), at: D.at, state: { mode: 'idle', p: 0 }, cd: rnd(0.5, 1.5), aggro: false, home: new V3(x, 0, z),
      wander: new V3(x, 0, z), wanderT: rnd(1, 4), atkT: -1, flash: 0, dead: false, deadT: 0, slowT: 0, chargeT: 0, chargeCd: rnd(2, 4),
      special: 6, invul: boss ? 1.5 : 0,
    };
    u.hp = u.ghp = u.mhp;
    u.pos.y = this.ground(x, z);
    this.scene.add(u.root); slimShadow(u.root, boss ? 0.3 : 0.17);
    this.units.push(u);
    return u;
  }
  removeUnit(u) {
    this.scene.remove(u.root); u.model.skel?.dispose(); u.model.joined?.geometry.dispose(); u.model.joined?.skeleton.dispose(); u.model.M.dispose();
    for (const pt of u.pets || []) { this.scene.remove(pt.root); pt.model.M.dispose(); }
    this.pets = this.pets.filter(p => p.owner !== u);
    this.units = this.units.filter(x => x !== u);
  }
  clearAll() {
    this.wantZone = null;
    stopMed(this); if (this.void) this.void.mix = 0;
    for (const u of this.units.slice()) this.removeUnit(u);
    for (const p of this.projs) this.scene.remove(p.mesh);
    for (const f of this.fx) { this.scene.remove(f.mesh); f.mesh?.userData?.free?.(); }
    for (const t of this.teles) { this.scene.remove(t.mesh); t.mesh.userData.free(); }
    this.projs = []; this.fx = []; this.teles = []; this.units = []; this.pets = [];
    this.boss = null; this.player = null; this.enemyHero = null;
    this.q1.beam.visible = false; this.q1.nav = null;
  }

  // ======================================================================
  // CHẾ ĐỘ: VÙNG ĐẤT / LUẬN KIẾM
  // ======================================================================
  startZone(zi) {
    if (!hasMap(zi)) { this.wantZone = zi; setTimeout(() => { if (this.wantZone === zi) emit('toast', `Đang mở đường tới ${ZONES[zi].n}…`); }, 400);
      loadMap(zi).then(() => { if (this.wantZone === zi) { this.startZone(zi); saveLocal(); } }).catch(e => { console.error(e); this.wantZone = null; emit('toast', 'Chưa tải được vùng đất này. Hãy kiểm tra mạng rồi thử lại.'); }); return;
    } // map chưa tải: đứng yên ở map cũ cho tới khi tải xong
    this.clearAll();
    this.mode = 'zone'; this.duel = null;
    S.zone = zi;
    this.world.build(zi);
    this.zoneKills = 0;
    const st = calcStats();
    this.player = this.addHero({ isPlayer: true, team: 0, st, lv: S.lv, name: S.name, x: 0, z: -6, yaw: Math.PI, look: this.heroLook(S), beasts: S.team.map(id => [id, S.beasts[id].s]) });
    this.player.model.setGlow(this.weaponGlow());
    this.trail.mat.uniforms.col.value.set(this.weaponGlow());
    this.cam.yaw = Math.PI; this.cam.init = false; // nhìn ra cánh đồng, đình nằm sau lưng
    this.spawnT = 0;
    this.ruong.enter(); this.gorge.enter(); this.q1.enter();
    for (let i = 0; i < 10; i++) this.spawnMob(true);
    this.warm(zi); SK.warmFx(this); emit('zone', zi);
  }
  // yêu thú của map này: nặn dần hình kỹ và yêu vương lúc máy rảnh để khi gặp không khựng; bỏ hình của map trước
  warm(zi) {
    const Z = ZONES[zi], ks = [...Z.mobs, Z.boss].map(k => MOBS[k]?.look?.yeu).filter(Boolean), b = MOBS[Z.boss]?.look?.yeu, near = this.qNow !== 'ultra';
    yeuKeep(ks); if (b) yeuWarm(b, 1); if (near) for (const k of ks) yeuWarm(k, 0);
  }
  spawnMob(initial = false) {
    const Z = ZONES[S.zone], p = this.player;
    let x, z, tries = 0;
    do {
      const a = rnd(0, 6.28), d = initial ? rnd(14, 45) : this.world.map ? rnd(24, 44) : rnd(20, 36);
      x = (initial ? 0 : p.pos.x) + Math.cos(a) * d; z = (initial ? 0 : p.pos.z) + Math.sin(a) * d; tries++;
    } while (tries < 24 && !(this.world.spawnOk(x, z) && this.roomAt(x, z)));
    if (!this.world.spawnOk(x, z) || !this.roomAt(x, z)) return;
    const M = this.world.map, lv = clamp(S.lv + ri(-2, 1) + (M ? Math.round(M.depth(z, x) * 2.4 - 1.2) : 0), Z.lv[0], Z.lv[1]); // càng vào sâu càng mạnh
    const elite = Math.random() < 0.06;
    const s = this.q1.on && this.q1.step(), wk = s?.k && !['mangto', 'cotbang', 'dada'].includes(s.k) && Math.random() < 0.4 ? s.k : null; // đang cần loài nào thì loài đó hay gặp hơn
    this.addMob(wk || (M ? Z.mobs[M.mob(x, z)] : pick(Z.mobs)), lv + (elite ? 1 : 0), x, z, { elite });
  }
  // không đứng sát con khác: yêu thú rải lẻ, không tụ thành bãi
  roomAt(x, z) { return !this.units.some(u => u.kind === 'mob' && !u.dead && Math.hypot(u.pos.x - x, u.pos.z - z) < 7); }
  // hai điểm có nhìn thấy nhau không (chỉ tính vách của map mê cung)
  los(a, b) { const M = this.world.map; if (this.mode !== 'zone' || !M?.walls) return true; const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 1.2); for (let i = 1; i < n; i++) if (!M.inside(a.x + dx * i / n, a.z + dz * i / n, -1) || M.lava?.(a.x + dx * i / n, a.z + dz * i / n)) return false; return true; }
  summonBoss() {
    if (this.mode !== 'zone' || this.boss || this.zoneKills < BOSS_KILLS || !this.player || this.player.dead) return false;
    const Z = ZONES[S.zone], p = this.player;
    const f = dirOf(p.yaw).clone();
    let x = p.pos.x + f.x * 11, z = p.pos.z + f.z * 11;
    const r = Math.hypot(x, z), M = this.world.map; if (M) { if (Math.hypot(p.pos.x - M.boss[0], p.pos.z - M.boss[1]) < 34) [x, z] = M.boss; else for (let i = 0; i < 16 && !M.ok(x, z); i++) { const a = i * 0.8 + p.yaw; x = p.pos.x + Math.sin(a) * 11; z = p.pos.z + Math.cos(a) * 11; } }
    else if (r > BOUND - 6) { x *= (BOUND - 6) / r; z *= (BOUND - 6) / r; }
    this.boss = this.addMob(Z.boss, Z.lv[1] + 2, x, z);
    this.boss.aggro = true; this.toughen(this.boss, ...(this.boss.D.zone || [1, 1]));
    // trận pháp yêu khí dưới chân theo hệ của vùng
    { const B = this.boss, sg = sigilMesh(ELEM[Z.res || 'kiem'].c, B.r * 2.6 + 1.5); sg.position.y = 0.06; B.root.add(sg); B.sigil = sg; }
    this.zoneKills = 0;
    this.shake = 0.8;
    this.ring(this.boss.pos, 0xff5a5a, 8, 0.8);
    this.parts.emit(x, this.boss.pos.y + 1, z, { n: 80, col: 0xff4a4a, col2: 0x2a0000, spd: 10, life: 1.2, size: 0.5 });
    emit('banner', { t: MOBS[Z.boss].n, s: 'Yêu vương xuất thế', boss: true });
    return true;
  }
  startDuel(o) {
    // o: { opp:{name,lv,st,look,beasts,rating,glow}, online, net }
    this.clearAll();
    this.mode = 'duel'; this.duel = { ...o, t: 90, over: false, start: 2.5 };
    this.world.buildArena();
    const st = calcStats();
    this.player = this.addHero({ isPlayer: true, team: 0, st, lv: S.lv, name: S.name, x: 0, z: -7, yaw: 0, look: this.heroLook(S), beasts: S.team.map(id => [id, S.beasts[id].s]), hpMul: DUEL_HP, glow: this.weaponGlow() });
    this.trail.mat.uniforms.col.value.set(this.weaponGlow());
    const e = o.opp;
    this.enemyHero = this.addHero({ team: 1, st: e.st, lv: e.lv, name: e.name, x: 0, z: 7, yaw: Math.PI, look: e.look, beasts: e.beasts || [], hpMul: DUEL_HP, ai: !o.online, remote: !!o.online, glow: e.glow, wpn: e.w, kit: e.kit ? { ...e.kit, tier: () => 1 } : null, wel: e.wel });
    if (o.online) { this.enemyHero.netPos = this.enemyHero.pos.clone(); this.enemyHero.netYaw = Math.PI; }
    // bên nào mạnh hơn thì vận công nhanh hơn: mạnh gấp đôi thì chiêu ra chỉ sau chừng 0,14 giây, vùng đỏ loé lên là trúng
    const q = power({ team: 0, ...e.st }) / Math.max(1, power({ team: 0, ...st })) || 1; this.enemyHero.quick = SK.quickOf(q); this.player.quick = SK.quickOf(1 / q);
    this.cam.yaw = 0; this.cam.init = false;
    emit('duelStart', this.duel);
  }
  endDuel(res) {
    if (!this.duel || this.duel.over) return;
    this.duel.over = true; this.duel.res = res;
    emit('duelEnd', { res, duel: this.duel });
  }
  leaveDuel() { this.duel = null; this.startZone(S.zone); }

  // ======================================================================
  // TRẤN YÊU THÁP
  // ======================================================================
  // khắc hệ đang áp dụng: theo tầng tháp hoặc theo vùng đất
  curAff() { return this.mode === 'tower' && this.tower ? this.tower.F : ZONES[S.zone]; }
  startTower(f, run = newRun(f)) { this.enterTrial(floorOf(f, run.door), 'tower', run); }
  startDungeon(i) { this.enterTrial(dungeonFloor(i, S.lv), DUNGEONS[i].arena); }
  enterTrial(F, arena, run = null) {
    thapClean(this); this.clearAll();
    this.mode = 'tower'; this.duel = null; this.paused = false;
    this.tower = { f: F.f, F, t: F.time, wave: 0, over: false, start: 2.2, kills: 0, bless: [], choose: null, run };
    if (!F.thap || !buildThap(this.world, F)) this.world.buildArena(arena);
    const st = calcStats();
    this.player = this.addHero({ isPlayer: true, team: 0, st, lv: S.lv, name: S.name, x: 0, z: -6, yaw: 0, look: this.heroLook(S), beasts: S.team.map(id => [id, S.beasts[id].s]) });
    this.player.model.setGlow(this.weaponGlow());
    this.trail.mat.uniforms.col.value.set(this.weaponGlow());
    this.cam.yaw = 0; this.cam.init = false;
    if (F.thap) thapEnter(this);
    emit('towerStart', this.tower);
  }
  towerWave() {
    const T = this.tower, F = T.F;
    T.wave++;
    const last = T.wave === F.waves, dun = F.dun !== undefined;
    // Bí Cảnh: ải 3 toàn tinh anh, ải cuối cổ yêu đứng một mình
    const n = dun ? [5, 6, 3, 8, 0][T.wave - 1] : F.n + (last && !F.boss ? 2 : 0), el = dun && T.wave === 3 ? 1 : F.elite;
    const p = this.player;
    for (const b of T.bless) { if (b.shield) { p.shieldT = Math.max(p.shieldT, b.shield); this.ring(p.pos, 0xffe08a, 2.5, 0.6); } if (b.qi) p.qi = Math.min(100, (p.qi || 0) + b.qi); }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(9, 12.5);
      const m = this.addMob(pick(F.mobs), F.lv, Math.sin(a) * r, Math.cos(a) * r + 2, { elite: Math.random() < el });
      m.aggro = true; if (dun) this.toughen(m, 1.6 + T.wave * 0.15, 1.45); else thapMob(this, m);
      this.ring(m.pos, 0x9a6aff, 1.8, 0.5);
    }
    if (last && F.boss) {
      this.boss = this.addMob(F.boss, F.lv + 2, 0, 9);
      this.boss.aggro = true; if (dun) this.toughen(this.boss, 3, 1.6); else thapMob(this, this.boss);
      const sg = sigilMesh(ELEM[F.res].c, this.boss.r * 2.6 + 1.5); sg.position.y = 0.06; this.boss.root.add(sg); this.boss.sigil = sg;
      emit('banner', { t: this.boss.name, s: dun ? 'Cổ yêu trấn giữ Bí Cảnh' : 'Trấn tháp yêu vương' });
    } else emit('toast', dun ? `Ải ${T.wave}/${F.waves}${T.wave === 3 ? ' · Tinh anh' : ''}` : `Đợt ${T.wave}/${F.waves}`);
    this.parts.emit(0, 1, 2, { n: 60, col: 0x9a6aff, col2: 0xffffff, spd: 10, life: 0.8, size: 0.4 });
  }
  // mục tiêu trong tháp tự gọi yêu thú: a góc, r khoảng cách tới tâm đài, key loài, elite
  towerSpawn({ key, elite = false, a = rnd(0, 6.28), r = rnd(9, 12.5), lv } = {}) {
    const F = this.tower.F, m = this.addMob(key || pick(F.mobs), lv || F.lv, Math.sin(a) * r, Math.cos(a) * r, { elite }); m.aggro = true; thapMob(this, m); this.ring(m.pos, 0x9a6aff, 1.8, 0.5); return m;
  }
  // nhân máu và công: yêu vương ở vùng đất (MOBS.zone), yêu thú Bí Cảnh (người chơi có phúc duyên cộng dồn)
  toughen(u, hp, atk) { u.mhp *= hp; u.hp = u.ghp = u.mhp; u.atk *= atk; }
  // ---------- phúc duyên giữa các ải ----------
  offerBless() {
    const T = this.tower, p = this.player;
    this.heal(p, p.mhp * 0.15);
    const pool = BLESS.filter(b => !(b.once && T.bless.includes(b))), opts = [];
    while (opts.length < 3) opts.push(pool.splice(ri(0, pool.length - 1), 1)[0]);
    T.choose = { opts, t: 3 };
    emit('bless', opts);
  }
  takeBless(i) {
    const T = this.tower, b = T?.choose?.opts[i], p = this.player; if (!b || T.over || !p || p.dead) return;
    T.choose = null; T.bless.push(b); T.start = 1.2; this.applyBless(p, b);
    this.pillar(p.pos, 0xffe08a, 1.6, 0.9); this.ring(p.pos, 0xffe08a, 4, 0.7); sfx('learn');
    this.text(p.root.position, b.n, 'react', p.h + 0.8, '#ffe08a');
    emit('blessed', b);
  }
  // qua cửa trong tháp: nhận phúc duyên, hồi một phần máu rồi lên tầng kế
  takeDoor(i) {
    const T = this.tower, d = T?.choose?.doors?.[i], p = this.player; if (!d || !p) return;
    const R = T.run; T.choose = null; R.bless.push(d.bless); if (R.bless.length > THAP.bless) R.bless.shift(); R.door = d; R.hp = Math.min(1, p.hp / p.mhp + THAP.heal); emit('blessed', d.bless); this.startTower(T.f + 1, R);
  }
  applyBless(p, b) {
    for (const k in b.mul || {}) p.st[k] *= b.mul[k];
    for (const k in b.add || {}) p.st[k] += b.add[k];
    for (const k in b.fx || {}) p.st.fx[k] = (p.st.fx[k] || 0) + b.fx[k];
    p.st.crit = Math.min(80, p.st.crit); p.st.cdr = Math.min(50, p.st.cdr); p.st.aspd = Math.min(80, p.st.aspd);
    if (b.mul?.hp) { const d = p.st.hp - p.mhp; p.mhp = p.st.hp; p.hp += d; }
  }
  updateTower(dt) {
    const T = this.tower; if (T?.choose?.doors && this.auto && (T.choose.t -= dt) <= 0) return this.takeDoor(0); if (!T || T.over) return;
    if (T.choose) { if (this.auto && (T.choose.t -= dt) <= 0) this.takeBless(0); return; }
    if (T.start > 0) { T.start -= dt; if (T.start <= 0 && !T.obj?.own) this.towerWave(); return; }
    T.t -= dt;
    if (T.F.thap) { const r = thapTick(this, dt); if (r !== undefined) return this.endTower(r); if (T.obj.own) { if (T.t <= 0) this.endTower(false); return; } }
    const alive = this.units.some(u => u.kind === 'mob' && !u.dead);
    if (!alive) { if (T.wave >= T.F.waves) this.endTower(true); else if (T.F.dun !== undefined) this.offerBless(); else this.towerWave(); }
    else if (T.t <= 0) this.endTower(false);
  }
  endTower(win) {
    const T = this.tower; if (!T || T.over) return;
    T.over = true; T.win = win; T.choose = null;
    const loot = [];
    if (T.F.dun !== undefined) { this.endDungeon(win, loot); return; }
    thapClean(this); for (const u of this.units) if (u.kind === 'mob' && !u.dead && win) { u.dead = u.silent = true; u.deadT = 0.6; }
    if (win) {
      const res = thapReward(this); T.run.floors++; T.choose = { doors: rollDoors(T.run, T.f + 1), t: THAP.doorT };
      this.slowmo = 0.8; this.shockAt(this.player.pos, 1);
      this.text(this.player.root.position, `Tầng ${T.f} thông quan!`, 'ult', this.player.h + 1.6, '#e6c3ff');
      emit('towerEnd', { win, thap: 1 }); emit('thapCua', { T, doors: T.choose.doors, res });
    } else { emit('towerEnd', { win, thap: 1 }); emit('thapEnd', { T }); }
  }
  endDungeon(win, loot) {
    const T = this.tower, F = T.F, i = F.dun, D = DUNGEONS[i], add = (txt, c) => loot.push({ txt, c });
    let rewarded = false;
    if (win) {
      const exp = Math.round((8 + 3 * F.lv) * 45), sv = Math.round((3 + 1.5 * F.lv) * 40);
      gainExp(exp); add(`${exp} tu vi`, '#bfe6a0'); S.silver += sv; add(`${sv} Bạc`, '#e8e8e8');
      rewarded = dunLeft() > 0;
      const first = !S.dun.clear[D.id];
      if (rewarded) {
        S.dun.n++;
        for (let k = first || Math.random() < 0.35 ? 2 : 1; k > 0; k--) { const it = rollSet(i, F.lv); loot.push(...got(it, addItem(it))); }
        const ls = first ? 300 : 60; S.stones += ls; add(`${ls} Linh thạch`, '#9fe8ff');
        const ir = 15 + i * 15; S.iron += ir; add(`${ir} Tinh thiết`, '#c9d4dc');
        const id = pick(BOOK_DROPS[F.zi]), n = ri(3, 5); addPages(id, n); add(`Tàn trang ${SKILL_BY[id].n} ×${n}`, '#e6c068');
      }
      S.dun.clear[D.id] = (S.dun.clear[D.id] || 0) + 1;
      track('dun');
      this.slowmo = 0.8; this.shockAt(this.player.pos, 1);
      this.text(this.player.root.position, 'Bí Cảnh thông quan!', 'ult', this.player.h + 1.6, '#ffe08a');
      saveLocal();
    }
    emit('towerEnd', { win, dun: i, wave: T.wave, loot, rewarded, left: dunLeft() });
  }
  leaveTower() { thapClean(this); this.tower = null; this.startZone(S.zone); }

  // ======================================================================
  // HÀNH ĐỘNG NGƯỜI CHƠI
  // ======================================================================
  canAct(u) { return u && !u.dead && u.dodgeT <= 0 && u.castT <= 0 && !(this.duel && this.duel.start > 0); }
  queueAttack() { if (this.player?.fly) return; if (this.med) { breathe(this); return; } const p = this.player; if (p) p.queued = 0.5; }
  startAttack(u) {
    if (!this.canAct(u) || u.atkT >= 0) return;
    u.combo = u.comboT > 0 ? (u.combo % 3) + 1 : 1;
    u.atkDur = (u.combo === 3 ? 0.5 : 0.36) / (1 + (u.st.aspd || 0) / 100);
    u.atkT = 0; u.hitDone = false; u.queued = 0; u.lunge = 0;
    // khóa mục tiêu mềm (nhát đâm khóa xa hơn để lao tới)
    const t = this.softTarget(u, u.combo === 3 ? 8 : 7);
    if (t) u.yaw = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
    if (u.combo === 3) u.lunge = t ? clamp(d2(t.pos, u.pos) - t.r - 1.2, 0, 3.2) : 1.4;
  }
  softTarget(u, range) {
    let best = null, bs = 1e9;
    const f = dirOf(u.yaw).clone();
    for (const o of this.foes(u)) {
      const d = d2(o.pos, u.pos); if (d > range + o.r) continue;
      _v2.set(o.pos.x - u.pos.x, 0, o.pos.z - u.pos.z).normalize();
      const s = d * (1.6 - f.dot(_v2));
      if (s < bs) { bs = s; best = o; }
    }
    return best;
  }
  foes(u) { return this.units.filter(x => x.team !== u.team && !x.dead); }
  dodge(u = this.player) { if (u?.fly) return; if (this.med) { breathe(this); return; }
    if (u?.wind && !(u.dodgeCd > 0)) SK.unwind(this, u);
    if (!u || u.dead || u.dodgeCd > 0 || u.castT > 0 || (this.duel && this.duel.start > 0)) return;
    const mv = u.isPlayer ? this.moveInput() : null;
    u.dodgeDir.copy(mv || u.aiDodgeDir || dirOf(u.yaw)).normalize();
    u.yaw = Math.atan2(u.dodgeDir.x, u.dodgeDir.z);
    u.dodgeT = 0.3; u.dodgeCd = 0.85; u.invul = 0.34; u.atkT = -1; u.dashSpd = 0; u.pdDone = false;
    if (u.isPlayer) { sfx('dodge'); vib('dodge'); }
    SK.onEvent(u, 'dodge');
    this.parts.emit(u.pos.x, u.pos.y + 0.8, u.pos.z, { n: 14, col: 0xdff6ff, spd: 2, life: 0.5, size: 0.3, grav: 0 });
    if (u.isPlayer) this.netFx('dodge');
  }
  potion(u = this.player) {
    if (!u || u.dead || u.potCd > 0 || S.potions <= 0 || !u.isPlayer) return;
    if (this.duel) return emit('toast', 'Không dùng đan dược trong luận kiếm');
    S.potions--; u.potCd = 8; sfx('potion'); if (this.tower) this.tower.used = (this.tower.used || 0) + 1;
    this.heal(u, u.mhp * 0.4);
    this.parts.emit(u.pos.x, u.pos.y + 1, u.pos.z, { n: 30, col: 0x7aff9a, col2: 0xffffff, spd: 2, up: 3, life: 0.9, size: 0.3, grav: -1 });
  }
  heal(u, n) { if (u.dead) return; u.hp = Math.min(u.mhp, u.hp + n); this.text(u.root.position, '+' + Math.round(n), 'heal', u.h); }
  // i: 0..3 (ô chiêu) | 'guard' | 'ult'
  useSkill(i, u = this.player) { if (u?.fly) return; return SK.castSlot(this, u, i); }

  // ======================================================================
  // KỸ NĂNG & HIỆU ỨNG
  // ======================================================================
  // vệt kiếm của đòn đánh thường: 2 nhát quét ngang (trái->phải, phải->trái) và 1 nhát đâm thẳng
  swingFx(u, f) {
    const col = u.isPlayer ? this.weaponGlow() : (u.glowCol || 0xff8a8a);
    const y = u.pos.y + 1.05;
    if (u.isPlayer) sfx('swing', u.combo);
    if (u.combo !== 3) {
      const d = u.combo === 1 ? 1 : -1; // 1: trái -> phải
      const mesh = new THREE.Mesh(crescentGeo(), crescentMat(col));
      mesh.position.set(u.pos.x, y, u.pos.z);
      mesh.rotation.set(0, u.yaw + d * 0.9, d * 0.14); mesh.scale.set(1.15, 1, 0.55); mesh.renderOrder = 6;
      this.scene.add(mesh);
      this.fx.push({ kind: 'swing', mesh, t: 0, upd: (fx, dt) => {
        const k = fx.t / 0.22, m = Math.min(1, k * 1.5);
        mesh.rotation.y = u.yaw + d * (0.9 - 1.8 * m);
        mesh.scale.set(1.15 + k * 0.25, 1, 0.55 + m * 0.75);
        mesh.material.uniforms.uOp.value = Math.max(0, 1 - k * k);
        return k >= 1;
      } });
      const sp = u.pos.clone().addScaledVector(f, 1.8);
      this.parts.emit(sp.x, y, sp.z, { n: 8, col, col2: 0xffffff, spd: 4, life: 0.25, size: 0.2, flat: true });
    } else {
      // mũi đâm: cột sáng mảnh phóng dọc hướng nhìn + vòng xung kích ở mũi
      const geo = fxg('thrust', () => { const g = new THREE.ConeGeometry(0.22, 4.6, 10, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 2.3); return g; });
      const mat = glowMat(col, 2.2, 0.9);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(u.pos.x, y, u.pos.z); mesh.rotation.y = u.yaw; mesh.renderOrder = 6;
      this.scene.add(mesh);
      this.fx.push({ kind: 'thrust', mesh, t: 0, upd: (fx) => {
        const k = fx.t / 0.24;
        mesh.scale.set(1 - k * 0.6, 1 - k * 0.6, 0.5 + Math.min(1, k * 3) * 0.7);
        mat.opacity = 0.9 * (1 - k);
        return k >= 1;
      } });
      const tp = u.pos.clone().addScaledVector(f, 4.2);
      const rg = new THREE.Mesh(fxg('ring', () => new THREE.RingGeometry(0.6, 0.95, 32)), addMat(col, 0.9));
      rg.position.set(tp.x, y, tp.z); rg.rotation.y = u.yaw; this.scene.add(rg);
      this.fx.push({ kind: 'thrustRing', mesh: rg, t: 0, upd: (fx) => { const k = fx.t / 0.3; rg.scale.setScalar(0.4 + k * 1.6); rg.material.opacity = 0.9 * (1 - k); return k >= 1; } });
      this.parts.emit(tp.x, y, tp.z, { n: 14, col, col2: 0xffffff, spd: 6, life: 0.3, size: 0.24 });
    }
  }
  wave(u, mul, scale = 1, cosmetic = false, el = null) {
    const col = u.isPlayer ? this.weaponGlow() : (u.glowCol || 0xff8a8a);
    const mesh = new THREE.Mesh(crescentGeo(), crescentMat(col));
    const f = dirOf(u.yaw).clone();
    mesh.position.copy(u.pos).add(f.clone().multiplyScalar(1)); mesh.position.y += 1.0;
    mesh.rotation.set(0, u.yaw, (Math.random() < 0.5 ? -1 : 1) * rnd(0.45, 0.8)); mesh.scale.setScalar(scale * 1.15);
    this.scene.add(mesh);
    this.parts.emit(mesh.position.x, mesh.position.y, mesh.position.z, { n: 16, col, col2: 0xffffff, spd: 5, life: 0.35, size: 0.28, flat: true });
    this.projs.push({ kind: 'wave', src: u, team: u.team, mesh, vel: f.multiplyScalar(24), life: 0.85, r: 1.6 * scale, mul, hit: new Set(), pierce: true, cosmetic, el });
  }
  swordRain(u, c, mul, cosmetic = false, o = {}) {
    const col = u.isPlayer ? this.weaponGlow() : (u.glowCol || 0xff8a8a);
    const R = o.r || 3.4, N = o.n || 10;
    // trận pháp phù văn dưới chân mục tiêu
    if (o.sigil !== false) {
      const sg = sigilMesh(col, R + 0.4); sg.position.set(c.x, this.ground(c.x, c.z) + 0.07, c.z); this.scene.add(sg);
      this.fx.push({ kind: 'sigil', mesh: sg, t: 0, dur: 1.5, spin: 1.2 });
    }
    for (let i = 0; i < N; i++) {
      const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * R;
      const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, gy = this.ground(x, z);
      const mesh = flyingSword(col);
      mesh.rotation.set(Math.PI + rnd(-0.12, 0.12), rnd(0, 6.28), rnd(-0.12, 0.12)); mesh.position.set(x, gy + 14, z); mesh.visible = false;
      this.scene.add(mesh);
      this.fx.push({ kind: 'sword', mesh, col, t: -i * 0.07 - 0.25, x, z, gy, src: u, mul, cosmetic, el: o.el, aim: !cosmetic && i < N * (o.aim || 0) ? { c, R } : null });
    }
    this.ring(c, col, R + 0.2, 0.9, 0.25);
  }
  // vết chém lóe trên mục tiêu: lưỡi trăng mảnh quay về phía camera, xoay ngẫu nhiên
  slashMark(tgt, crit) {
    const col = crit ? 0xffd76a : this.weaponGlow();
    const mesh = new THREE.Mesh(crescentGeo(true), crescentMat(col));
    mesh.position.set(tgt.pos.x, tgt.pos.y + tgt.h * 0.55, tgt.pos.z);
    mesh.quaternion.copy(this.camera.quaternion); mesh.rotateZ(rnd(0, 6.28));
    const s = (crit ? 0.55 : 0.38) * Math.max(0.8, Math.min(2, tgt.h * 0.6));
    mesh.scale.setScalar(s); mesh.renderOrder = 7; this.scene.add(mesh);
    this.fx.push({ kind: 'slash', mesh, t: 0, dur: crit ? 0.2 : 0.14, s });
  }
  goldShield(u, col = 0xffc84a) {
    const mesh = new THREE.Mesh(fxg('shield', () => new THREE.IcosahedronGeometry(1.25, 4)), shieldMat(col));
    mesh.position.copy(u.pos); this.scene.add(mesh);
    const sg = sigilMesh(col, 2.2); sg.position.set(u.pos.x, this.ground(u.pos.x, u.pos.z) + 0.07, u.pos.z); this.scene.add(sg);
    this.fx.push({ kind: 'sigil', mesh: sg, t: 0, dur: 1.1, spin: -2 });
    this.fx.push({ kind: 'shield', mesh, u, t: 0 });
  }
  ring(p, col, r, dur = 0.5, h = 0.1) {
    const mesh = new THREE.Mesh(fxg('ring', () => new THREE.RingGeometry(0.6, 0.95, 32)), addMat(col, 0.9));
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(p.x, this.ground(p.x, p.z) + h, p.z);
    this.scene.add(mesh);
    this.fx.push({ kind: 'ring', mesh, t: 0, dur, r });
  }
  lightning(p, col = 0xd0b8ff) {
    const pts = []; let x = p.x + rnd(-2, 2), z = p.z + rnd(-2, 2);
    for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(new V3(x + (p.x - x) * k + rnd(-0.6, 0.6) * (1 - k), p.y + 14 * (1 - k), z + (p.z - z) * k + rnd(-0.6, 0.6) * (1 - k))); }
    const mesh = boltMesh(pts, col, 0.13);
    this.scene.add(mesh);
    this.fx.push({ kind: 'bolt', mesh, t: 0, own: true });
    this.parts.emit(p.x, p.y + 0.3, p.z, { n: 18, col, col2: 0xffffff, spd: 6, life: 0.4, size: 0.3 });
  }
  pillar(p, col, dur = 1.6, r = 1.2) {
    const mesh = new THREE.Mesh(fxg('pillar', () => { const g = new THREE.CylinderGeometry(1, 1, 30, 24, 1, true); g.translate(0, 15, 0); return g; }), addMat(col, 0.35));
    mesh.position.copy(p); mesh.scale.set(r, 1, r); this.scene.add(mesh);
    this.fx.push({ kind: 'pillar', mesh, t: 0, dur, r });
  }
  gy = (x, z) => this.ground(x, z);
  telegraph(x, z, r, dur, cb, col = 0xff3a3a) {
    dur /= this.caster?.fast || 1; const mesh = warnDisc(col, this.gy, x, z, r), t = { x, z, r, t: 0, dur, cb, mesh, src: this.caster };
    this.scene.add(mesh); this.teles.push(t);
    return t;
  }
  mobShot(m, target, o = {}) {
    const col = o.col ?? (m.D.look.glow || m.D.look.acc);
    const mesh = new THREE.Mesh(fxg('orb', () => new THREE.SphereGeometry(0.28, 10, 8)), addMat(col, 0.95));
    mesh.position.copy(m.pos); mesh.position.y += m.flyer ? 1.4 : m.h * 0.55;
    const tp = target.pos.clone(); tp.y += 1;
    const vel = tp.sub(mesh.position).normalize().multiplyScalar(o.spd ?? 13);
    if (o.ang) vel.applyAxisAngle(new V3(0, 1, 0), o.ang);
    this.scene.add(mesh);
    this.projs.push({ kind: 'orb', src: m, team: 1, mesh, vel, life: o.life ?? 2.2, r: 0.5, mul: o.mul ?? 1, hit: new Set(), col });
  }
  petShot(pt, target, o = {}) {
    const col = pt.b.look.glow || pt.b.look.acc;
    const mesh = new THREE.Mesh(fxg('porb', () => new THREE.SphereGeometry(0.18, 8, 6)), addMat(col, 0.95));
    mesh.position.copy(pt.root.position); mesh.position.y += pt.model.flyer ? 1.3 : 0.8;
    this.scene.add(mesh);
    this.projs.push({ kind: 'porb', src: pt, team: pt.owner.team, mesh, vel: new V3(), home: target, life: 1.6, r: 0.6, mul: o.mul ?? 1, hit: new Set(), slow: o.slow, col, el: pt.b.el });
  }

  // ======================================================================
  // SÁT THƯƠNG
  // ======================================================================
  statsOf(src) {
    if (src.kind === 'hero') return { atk: src.st.atk, crit: src.st.crit, cdmg: src.st.cdmg, lv: src.lv, ls: src.st.ls };
    if (src.kind === 'pet') { const o = src.owner; return { atk: o.st.atk * CRAR[src.b.r].d * src.mult, crit: o.st.crit, cdmg: o.st.cdmg, lv: o.lv, ls: 0 }; }
    return { atk: src.atk, crit: src.elite || src.boss ? 10 : 5, cdmg: 150, lv: src.lv, ls: 0 };
  }
  damage(src, tgt, mul, o = {}) {
    if (tgt && tgt.isPlayer && !tgt.dead && tgt.invul > 0 && !o.force) { this.perfectDodge(tgt, src); if (tgt.dodgeT > 0 || tgt.dodgeCd > 0.5) dodged(this, src, true); return 0; }
    if (!tgt || tgt.dead || (tgt.invul > 0 && !o.force)) return 0;
    if (tgt.web) return this.gorge.hit(tgt, o);
    const s = this.statsOf(src);
    let raw = s.atk * mul;
    const crit = o.crit || (!o.dot && Math.random() < s.crit / 100);
    if (crit) raw *= s.cdmg / 100;
    raw *= rnd(0.92, 1.08);
    if (tgt.kind === 'mob' && (this.mode === 'zone' || this.mode === 'tower')) raw *= this.affinity(tgt, o);
    // đối thủ trực tuyến: gửi sát thương thô, bên kia tự tính phòng ngự
    if (tgt.remote) {
      this.net?.sendHit({ d: Math.round(raw), c: crit, lv: s.lv, kx: o.kb ? +o.kb.x.toFixed(2) : 0, kz: o.kb ? +o.kb.z.toFixed(2) : 0 });
      const est = this.mitigate(raw, s.lv, tgt);
      this.text(tgt.root.position, Math.round(est), crit ? 'crit' : 'hit', tgt.h);
      tgt.flash = 1;
      if (o.kb) tgt.kb.add(o.kb);
      return est;
    }
    const d = this.applyDamage(tgt, raw, s.lv, crit, o.kb, o.dot); if (tgt.isPlayer && !o.dot) src.hitP = this.t;
    if (src?.isPlayer && d > 0 && !o.dot) vib(crit ? 'crit' : 'hit');
    if (s.ls && src.kind === 'hero' && d > 0 && !o.dot) src.hp = Math.min(src.mhp, src.hp + d * s.ls / 100);
    if (tgt.dead) this.onKill(tgt, src);
    else if (o.el) SK.hitElem(this, src, tgt, o.el, o);
    if (src.isPlayer || (src.kind === 'pet' && src.owner.isPlayer)) { if (crit) this.shake = Math.max(this.shake, 0.12); }
    return d;
  }
  // né hoàn mỹ: bị đánh trúng đúng lúc đang lướt né
  perfectDodge(p, src) {
    if (!(p.dodgeT > 0) || p.pdDone || !src || src.kind === 'hero' && !this.duel) return;
    p.pdDone = true;
    this.slowmo = 0.45; p.qi = Math.min(100, (p.qi || 0) + 10); p.dodgeCd = 0; this.pdFx = 1;
    this.text(p.root.position, 'Tuyệt Ảnh!', 'link', p.h + 0.6, '#dff6ff');
    this.parts.emit(p.pos.x, p.pos.y + 1, p.pos.z, { n: 30, col: 0xdff6ff, col2: this.weaponGlow(), spd: 6, life: 0.5, size: 0.3, grav: 0 });
    this.ring(p.pos, 0xdff6ff, 3, 0.4);
    emit('perfect'); track('perfect');
  }
  mitigate(raw, lv, tgt) {
    const K = 120 + 12 * lv;
    const def = tgt.kind === 'hero' ? tgt.st.def : tgt.def;
    let d = raw * K / (K + def);
    if (tgt.shieldT > 0) d *= 0.5;
    return d;
  }
  applyDamage(tgt, raw, lv, crit, kb, dot = false) {
    if (tgt.web) return 0;
    if (tgt.isPlayer && this.med?.trib) return 0; // trong hư không độ kiếp, đòn ngoài đời không chạm tới
    let d = this.mitigate(raw, lv, tgt);
    if (tgt.boss && tgt.invul > 0) d = 0;
    if (tgt.stunT > 0) d *= 1.35; else if (tgt.openT > 0) d *= 1.2; // đánh đúng lúc nó hở sườn
    tgt.hp -= d; tgt.flash = 1;
    if (kb) tgt.kb.add(kb.clone().multiplyScalar(tgt.boss ? 0.15 : tgt.elite ? 0.5 : 1));
    const cls = tgt.isPlayer ? 'hurt' : dot ? 'burn' : crit ? 'crit' : 'hit';
    this.text(tgt.root.position, Math.round(d) + (crit ? '!' : ''), cls, tgt.h);
    const c = tgt.isPlayer ? 0xff5a5a : 0xffe0a0;
    if (!dot) this.parts.emit(tgt.pos.x, tgt.pos.y + tgt.h * 0.55, tgt.pos.z, { n: crit ? 14 : 7, col: c, col2: 0xffffff, spd: crit ? 7 : 4, life: 0.4, size: 0.22 });
    if (!tgt.isPlayer && d > 0 && !dot) { this.slashMark(tgt, crit); if (this.player && d2(tgt.pos, this.player.pos) < 22) sfx('hit', crit); }
    if (tgt.isPlayer && this.med && d > 0) stopMed(this, 'Bị đánh trúng, tâm thần xao động!');
    if (tgt.isPlayer) { this.shake = Math.max(this.shake, 0.18); emit('hurt'); if (tgt.state.mode !== 'atk' && tgt.castT <= 0) tgt.hurtT = 0.18; }
    if (tgt.hp <= 0) { tgt.hp = 0; tgt.dead = true; tgt.deadT = 0; }
    return d;
  }
  netHit(m) {
    // trúng đòn từ đối thủ trực tuyến
    const p = this.player; if (!p || p.dead || !this.duel || this.duel.over) return;
    if (p.invul > 0) { this.text(p.root.position, 'Né', 'miss', p.h); return; }
    const lv = clamp(+m.lv || 1, 1, 100);
    let raw = clamp(+m.d || 0, 0, 1e8);
    const est = this.mitigate(raw, lv, p);
    if (est > p.mhp * 0.3) raw *= p.mhp * 0.3 / est; // chặn số liệu bất thường
    const kb = (m.kx || m.kz) ? new V3(clamp(+m.kx || 0, -12, 12), 0, clamp(+m.kz || 0, -12, 12)) : null;
    this.applyDamage(p, raw, lv, !!m.c, kb);
    if (p.dead) this.endDuel('lose');
  }
  onKill(u, killer) {
    if (u.kind === 'hero') {
      if (this.mode === 'duel') this.endDuel(u.isPlayer ? 'lose' : 'win');
      else if (u.isPlayer && this.mode === 'tower') this.endTower(false);
      else if (u.isPlayer) { emit('toast', 'Trọng thương! Hồi phục tại truyền tống trận…'); this.reviveT = 4; if (this.boss) { this.despawnBoss(); } }
      return;
    }
    if (u.kind !== 'mob') return;
    if (u.bong) return bongBoom(this, u);
    this.parts.emit(u.pos.x, u.pos.y + u.h * 0.5, u.pos.z, { n: u.boss ? 120 : 26, col: u.D.look.glow || u.D.look.body, col2: 0xfff4c0, spd: u.boss ? 12 : 6, life: 0.9, size: u.boss ? 0.5 : 0.3 });
    if (this.mode === 'tower' && this.player && !this.player.dead) for (const b of this.tower.bless) if (b.kill) this.heal(this.player, this.player.mhp * b.kill);
    if (this.mode !== 'zone' || u.noLoot) return;
    // phần thưởng
    const Z = ZONES[S.zone], zi = S.zone, p = this.player;
    const st = p.st;
    const mul = u.boss ? 30 : u.elite ? 4 : 1;
    let exp = (8 + 3 * u.lv) * mul;
    if (S.lv - u.lv > 5) exp *= 0.3;
    const silver = Math.round((3 + 1.5 * u.lv) * (u.boss ? 25 : u.elite ? 3 : 1) * (1 + (st.gold || 0) / 100));
    gainExp(Math.round(exp));
    S.silver += silver;
    track('kills'); track('kz' + zi);
    if (u.elite) track('elite');
    this.text(u.root.position, `+${Math.round(exp)} tu vi`, 'exp', u.h + 0.6);
    const loot = [];
    const give = (it, kind) => { const r = addItem(it); loot.push(...got(it, r)); this.lootFx(u.pos, GRADES[it.g].c); };
    const pages = n => { const id = pick(BOOK_DROPS[zi] || BOOK_DROPS[0]); addPages(id, n); loot.push({ txt: `Tàn trang ${SKILL_BY[id].n} ×${n}`, c: '#e6c068' }); this.lootFx(u.pos, 0xe6c068); };
    if (u.boss) {
      track('boss');
      const first = !S.bossKilled[zi];
      for (let i = 0; i < 3; i++) give(rollDrop(u.lv, 'boss'));
      const ls = first ? 300 : 40; S.stones += ls; loot.push({ txt: `${ls} Linh thạch`, c: '#9fe8ff' });
      if (first || Math.random() < 0.6) { S.pills[zi]++; loot.push({ txt: PILLS[zi], c: '#ffd76a' }); }
      S.iron += 10 + zi * 5; loot.push({ txt: `${10 + zi * 5} Tinh thiết`, c: '#c9d4dc' });
      pages(ri(3, 5)); pages(ri(2, 3));
      S.bossKilled[zi] = true;
      if (S.unlocked < Math.min(ZONES.length, zi + 2)) { S.unlocked = Math.min(ZONES.length, zi + 2); if (zi + 1 < ZONES.length) emit('banner', { t: ZONES[zi + 1].n, s: 'Vùng đất mới đã mở' }); }
      this.boss = null;
      this.shake = 1;
      // kết liễu yêu vương: chậm thời gian, sóng xung kích, cột sáng
      this.slowmo = 1.1; this.hitstop = Math.max(this.hitstop, 0.18);
      this.shockAt(u.pos, u.h * 0.5);
      const col = ELEM[ZONES[zi].res || 'kiem'].c;
      this.pillar(u.pos, 0xfff0c0, 2.2, u.r * 1.2 + 0.6);
      this.ring(u.pos, col, u.r * 4 + 8, 0.9); this.ring(u.pos, 0xffffff, u.r * 2 + 4, 0.6);
      this.parts.emit(u.pos.x, u.pos.y + u.h * 0.6, u.pos.z, { n: 160, col, col2: 0xfff4c0, spd: 16, up: 6, life: 1.3, size: 0.55 });
      this.text(u.root.position, 'Trảm Yêu Vương!', 'ult', u.h + 1.8, '#ffe08a');
      saveLocal();
    } else {
      if (Math.random() < (u.elite ? 0.65 : 0.09)) give(rollDrop(u.lv, u.elite ? 'elite' : 'normal'));
      if (Math.random() < (u.elite ? 0.3 : 0.025)) { const n = u.elite ? ri(15, 30) : ri(3, 8) + zi * 2; S.stones += n; loot.push({ txt: `${n} Linh thạch`, c: '#9fe8ff' }); }
      if (Math.random() < (u.elite ? 0.5 : 0.06)) { const n = ri(1, 2) * (1 + Math.floor(zi / 2)) * (u.elite ? 3 : 1); S.iron += n; loot.push({ txt: `${n} Tinh thiết`, c: '#c9d4dc' }); }
      if (Math.random() < (u.elite ? 0.15 : 0.015)) { S.potions++; loot.push({ txt: 'Hồi Huyết Đan', c: '#ff8a8a' }); }
      if (u.elite && Math.random() < 0.04) { S.pills[zi]++; loot.push({ txt: PILLS[zi], c: '#ffd76a' }); }
      if (Math.random() < (u.elite ? 0.35 : 0.012)) pages(u.elite ? ri(1, 2) : 1);
      if (!this.boss) this.zoneKills = Math.min(BOSS_KILLS, this.zoneKills + (u.elite ? 3 : 1));
    }
    if (S.lv >= DAN.lv) for (let i = u.boss ? 2 : 1, d = DAN.drop[u.boss ? 'boss' : u.elite ? 'elite' : 'normal']; i--;) if (Math.random() < d[0]) { const q = rollPiece(d[1]), kept = addPiece(q); loot.push({ txt: `Linh Ấn ${ELEM[q.e].n} · ${DAN.q[q.q][0]}${kept ? '' : ' (lò đầy, đã phân giải)'}`, c: DAN.q[q.q][1] }); if (q.q > 1) this.lootFx(u.pos, DAN.q[q.q][1]); }
    if (loot.length) emit('loot', loot);
    this.q1.kill(u);
    emit('kill', u);
  }
  // cư dân gần nhất trong tầm nói chuyện
  scanNpc() {
    const p = this.player; let best = null, bd = 3;
    if (this.mode === 'zone' && p && !p.dead) for (const n of this.world.npcs) { if (n.D.hide) continue; const d = d2(n.pos, p.pos); if (d < bd) { bd = d; best = n; } }
    if (p && !p.dead) best = this.q1.near() || this.ruong.near(p.pos) || best;
    if (best !== this.npcNear) { this.npcNear = best; emit('npc', best?.D || null); }
    if (this.q1.on) this.q1.marks();
    const el = this.world.npcs.find(n => n.D.quest);
    if (el) { const s = storyState(); el.m2.visible = !!s?.ready; el.m1.visible = !!s && !s.ready && s.q.g[0] === 'talk'; }
  }
  // dược sư chữa thương & phát đan cho người hết đan
  npcHeal() {
    const p = this.player; if (!p || p.dead) return 0;
    this.heal(p, p.mhp); p.mp = p.mmp; sfx('potion');
    this.ring(p.pos, 0x7aff9a, 3, 0.7); this.parts.emit(p.pos.x, p.pos.y + 1, p.pos.z, { n: 40, col: 0x7aff9a, col2: 0xffffff, spd: 2, up: 3, life: 1, size: 0.3, grav: -1 });
    const n = Math.max(0, 3 - S.potions); S.potions += n; return n;
  }
  despawnBoss() {
    if (!this.boss) return;
    const b = this.boss; this.boss = null;
    b.dead = true; b.deadT = 0.6; b.fade = true;
    this.zoneKills = BOSS_KILLS;
    emit('toast', 'Yêu vương đã rút lui. Hãy khiêu chiến lại khi sẵn sàng.');
  }
  lootFx(p, col) {
    const mesh = new THREE.Mesh(fxg('loot', () => new THREE.OctahedronGeometry(0.22, 0)), addMat(col, 1));
    mesh.position.set(p.x, p.y + 1, p.z);
    const beam = new THREE.Mesh(fxg('beam', () => { const g = new THREE.CylinderGeometry(0.06, 0.06, 4, 6, 1, true); g.translate(0, 2, 0); return g; }), addMat(col, 0.5));
    mesh.add(beam);
    this.scene.add(mesh);
    this.fx.push({ kind: 'loot', mesh, t: 0, vel: new V3(rnd(-2, 2), 6, rnd(-2, 2)) });
  }
  onLevel() {
    const p = this.player; if (!p || this.mode !== 'zone') return;
    this.refreshPlayer(); p.hp = p.mhp; p.mp = p.mmp;
    this.pillar(p.pos, 0xffd76a, 1.4, 1.1);
    this.parts.emit(p.pos.x, p.pos.y + 1, p.pos.z, { n: 60, col: 0xffd76a, col2: 0xffffff, spd: 5, up: 4, life: 1.2, size: 0.35, grav: -1 });
  }
  // ======================================================================
  // CẬP NHẬT
  // ======================================================================
  update(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    let sdt = dt;
    if (this.hitstop > 0) { this.hitstop -= dt; sdt = dt * 0.08; }
    else if (this.slowmo > 0) { this.slowmo -= dt; sdt = dt * 0.35; }
    if (this.paused) sdt = 0;
    const p = this.player;
    if (sdt > 0) {
      if (this.duel) this.updateDuel(sdt);
      for (const u of this.units.slice()) {
        if (u.kind === 'hero') this.updateHero(u, sdt); else this.updateMob(u, sdt);
      }
      for (const pt of this.pets) this.updatePet(pt, sdt);
      this.separate();
      this.updateProjs(sdt);
      this.updateFx(sdt);
      this.updateTeles(sdt);
      this.parts.update(sdt);
      tickMed(this, sdt);
      if (this.mode === 'zone') this.updateZone(sdt);
      else if (this.mode === 'tower') this.updateTower(sdt);
    }
    if (p) {
      const active = p.atkT >= 0 && p.atkT / p.atkDur > 0.15 && p.atkT / p.atkDur < 0.8;
      this.trail.update(active, p.model.base.getWorldPosition(_v2).clone(), p.model.tip.getWorldPosition(new V3()));
      this.world.follow(p.root.position);
    }
    if (this.mir && p) { p.model.pose({ mode: 'idle', t: this.t, spd: 0 }, dt); p.root.rotation.y = p.yaw + this.mir.yaw; }
    if ((this.npcT = (this.npcT || 0) - dt) <= 0) { this.npcT = 0.2; this.scanNpc(); }
    this.world.update(this.t, dt, p ? p.root.position : _v.set(0, 0, 0), this.camera.position);
    const vd = this.void;
    if (vd && (this.med || vd.mix > 0)) {
      if (this.med && p) vd.place(p.root.position, p.yaw);
      vd.update(dt, { on: !!this.med, breath: this.med ? 1 - breathR(this.med) : 0, combo: this.med?.combo, tier: Math.floor(S.med.t / 10), h: this.H, pr: this.renderer.getPixelRatio(), fov: this.camera.fov });
    }
    this.updateCamera(dt);
    this.updateOverlay(dt);
    if (this.duel?.online && p) { this.netSendT -= dt; if (this.netSendT <= 0) { this.netSendT = 1 / 15; this.net?.sendState(this.netState()); } }
    LOOK.uTime.value = this.t;
    if (p) LOOK.uFocus.value.set(p.root.position.x, p.root.position.y + p.h * 0.55, p.root.position.z);
    // sóng xung kích & Tuyệt Ảnh cho hậu kỳ
    const PU = this.post.mComp?.uniforms;
    if (PU) {
      const sh = this.shock;
      if (sh && sh.t < 1) {
        sh.t += dt / 0.55;
        _v2.set(sh.x, sh.y, sh.z).project(this.camera);
        PU.uShock.value.set(_v2.x * 0.5 + 0.5, _v2.y * 0.5 + 0.5, _v2.z > 1 ? 1 : Math.min(1, sh.t));
      } else PU.uShock.value.z = 1;
      this.pdFx = Math.max(0, (this.pdFx || 0) - dt * 1.6);
      PU.uPD.value = Math.min(1, this.pdFx * 1.5);
    }
    this.blobs.tick(this, dt);
    this.post.render(this.scene, this.camera, this.t, vd && vd.mix > 0 ? { v: vd, who: p?.root } : null);
  }
  netState() {
    const p = this.player;
    return { x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), y: +p.yaw.toFixed(2), m: p.state.mode, c: p.combo, p: +(p.state.p || 0).toFixed(2), s: +p.spd.toFixed(1), hp: Math.round(p.hp), mhp: Math.round(p.mhp), sh: p.shieldT > 0 ? 1 : 0, d: p.dead ? 1 : 0 };
  }
  netRecv(st) {
    const e = this.enemyHero; if (!e || !e.remote) return;
    e.netPos.set(clamp(+st.x || 0, -30, 30), 0, clamp(+st.z || 0, -30, 30)); e.netYaw = +st.y || 0;
    e.netMode = String(st.m || 'idle'); e.combo = clamp(+st.c || 1, 1, 3); e.netP = +st.p || 0; e.spd = clamp(+st.s || 0, 0, 20);
    e.mhp = Math.max(1, +st.mhp || e.mhp); e.hp = clamp(+st.hp, 0, e.mhp); e.shieldT = st.sh ? 0.5 : 0;
    if (st.d && !e.dead) { e.dead = true; e.hp = 0; this.endDuel('win'); }
  }
  netFx(k, d = {}) { if (this.duel?.online) this.net?.sendFx({ k, ...d }); }
  netFxRecv(m) {
    const e = this.enemyHero; if (!e || !e.remote) return;
    if (m.k === 'sk') SK.castFx(this, e, m);
    else if (m.k === 'warn') { const y = +m.y; if (Number.isFinite(y)) SK.duelMark(this, e, String(m.id || ''), new V3(+m.x || 0, 0, +m.z || 0), y, clamp((Number.isFinite(+m.t) ? +m.t : SK.windOf(String(m.id || ''))) - 0.05, 0.08, 0.9), e.windNet = {}); }
    else if (m.k === 'warnoff') { if (e.windNet) e.windNet.off = true; }
    else if (m.k === 's1') this.wave(e, 0, 1, true);
    else if (m.k === 's2') this.swordRain(e, new V3(+m.x || e.pos.x, 0, +m.z || e.pos.z), 0, true);
    else if (m.k === 's3') { this.goldShield(e); this.ring(e.pos, 0xffd76a, 4.5, 0.5); }
    else if (m.k === 'dodge') this.parts.emit(e.pos.x, e.pos.y + 0.8, e.pos.z, { n: 14, col: 0xdff6ff, spd: 2, life: 0.5, size: 0.3, grav: 0 });
  }

  updateDuel(dt) {
    const D = this.duel;
    if (D.start > 0) { const prev = Math.ceil(D.start); D.start -= dt; if (Math.ceil(D.start) !== prev && D.start > 0) emit('countdown', Math.ceil(D.start)); if (D.start <= 0) emit('countdown', 0); return; }
    if (D.over) return;
    D.t -= dt;
    if (D.t <= 0) {
      const a = this.player.hp / this.player.mhp, b = this.enemyHero.hp / this.enemyHero.mhp;
      this.endDuel(a > b ? 'win' : a < b ? 'lose' : 'draw');
    }
  }

  updateZone(dt) {
    const p = this.player;
    this.gorge.update(dt); this.q1.update(dt); if (this.boss?.moon && !this.boss.dead) this.world.night = 2; else if (this.world.night === 2) this.world.night = 0; this.ruong.update(dt);
    if (this.reviveT > 0) {
      this.reviveT -= dt;
      if (this.reviveT <= 0) {
        p.dead = false; p.hp = p.mhp; p.mp = p.mmp; p.pos.set(0, 0, -6); p.pos.y = heightAt(0, -6); p.invul = 2; p.yaw = Math.PI; this.cam.yaw = Math.PI;
        this.pillar(p.pos, 0x9fe8ff, 1.2, 1);
      }
    }
    // lần đầu tới một nơi có tên: hiện biển, thưởng chút linh thạch
    if (this.world.map && this.mode !== 'tower' && !p.dead && (this.seeT = (this.seeT || 0) - dt) <= 0) { this.seeT = 0.5; for (const L of this.world.map.places) if (Math.hypot(p.pos.x - L.x, p.pos.z - L.z) < L.r) { if (this.here !== L.id) { this.here = L.id; const f = !S.seen[L.id]; if (f) { S.seen[L.id] = 1; S.stones += 20; saveLocal(); } if (f) emit('banner', { t: L.n, s: 'Khám phá nơi mới · +20 Linh thạch' }); else emit('toast', `${L.n}: ${L.d}`); } } else if (this.here === L.id && Math.hypot(p.pos.x - L.x, p.pos.z - L.z) > L.r + 8) this.here = null; }
    // duy trì số yêu thú
    const alive = this.units.filter(u => u.kind === 'mob' && !u.dead && !u.boss && !u.web).length;
    this.spawnT -= dt;
    if (alive < 16 && this.spawnT <= 0 && !this.q1.kit?.on && !this.q1.kit?.calm) { this.spawnMob(); this.spawnT = 0.8; }
    for (const u of this.units) if (u.kind === 'mob' && !u.boss && !u.dead && !u.web && d2(u.pos, p.pos) > 58) { u.dead = true; u.deadT = 1; u.silent = true; }
    if (this.auto && this.zoneKills >= BOSS_KILLS && this.q1.bossOk && !this.boss && !p.dead && p.hp > p.mhp * 0.7) this.summonBoss();
    // tự hồi khi ngoài chiến đấu
    if (!p.dead) {
      const near = this.units.some(u => u.kind === 'mob' && !u.dead && u.aggro && d2(u.pos, p.pos) < 14);
      p.ooc = near ? 0 : (p.ooc || 0) + dt;
      if (p.ooc > 3) p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.04 * dt);
      if (S.set.autoPotion && p.hp < p.mhp * 0.35 && S.potions > 0 && p.potCd <= 0) this.potion();
    }
  }

  updateHero(u, dt) {
    const st = u.state;
    st.t += dt;
    SK.tickHero(u, dt); u.slowT -= dt;
    u.dodgeCd -= dt; u.invul -= dt; u.shieldT -= dt; u.potCd -= dt; u.comboT -= dt; u.castT -= dt; u.queued -= dt;
    u.hurtT = (u.hurtT || 0) - dt;
    u.flash = Math.max(0, u.flash - dt * 6);
    u.model.M.flash(u.flash * 0.32);
    u.ghp += (u.hp - u.ghp) * Math.min(1, dt * (u.ghp > u.hp ? 2.5 : 20));
    if (u.dead) {
      u.deadT += dt;
      st.mode = 'dead'; u.model.pose({ mode: 'dead', t: st.t, spd: 0 }, dt);
      u.root.position.copy(u.pos);
      return;
    }
    u.mp = Math.min(u.mmp, u.mp + dt * 6);
    if (u.remote) return this.updateRemote(u, dt);
    let move = null;
    const duelWait = this.duel && (this.duel.start > 0 || this.duel.over);
    const held = !u.isPlayer && SK.tickStatus(this, u, dt); SK.tickWind(this, u, dt, held);
    if (held) u.atkT = -1;
    if (!duelWait && !held && !u.fly) {
      if (u.isPlayer) {
        move = this.moveInput();
        if (move || u.queued > 0 || this.auto) this.q1.nav = null; // tự cầm lái thì thôi dẫn đường
        if (this.auto && !move) move = this.heroAI(u, dt);
        else if (this.q1.nav) move = this.q1.walkMove(u, dt);
        else if (u.isPlayer && u.queued > 0) this.startAttack(u);
      } else if (u.ai) move = this.heroAI(u, dt);
    }
    // tấn công
    if (u.atkT >= 0) {
      u.atkT += dt;
      const p = u.atkT / u.atkDur;
      if (u.combo === 3 && u.lunge > 0 && p > 0.22 && p < 0.5) u.pos.addScaledVector(dirOf(u.yaw), u.lunge / (0.28 * u.atkDur) * dt);
      if (!u.hitDone && p >= (u.combo === 3 ? 0.42 : 0.34)) { u.hitDone = true; this.swingHit(u); }
      if (p >= 1) { u.atkT = -1; u.comboT = u.combo === 3 ? 0 : 0.8; }
    }
    if (u.isPlayer && this.mode === 'zone' && !u.dead && this.world.map?.sky?.(this, u, dt)) return; // đang bay theo cột gió hoặc rơi khỏi mép đảo
    // lướt né
    let spd = 0;
    if (u.dodgeT > 0) {
      u.dodgeT -= dt;
      u.pos.addScaledVector(u.dodgeDir, (u.dashSpd || 22) * dt);
      if (u.dodgeT <= 0) u.dashSpd = 0;
      spd = 10;
      if (Math.random() < 0.6) this.parts.emit(u.pos.x, u.pos.y + 0.9, u.pos.z, { n: 2, col: u.isPlayer ? this.weaponGlow() : 0xffb0b0, spd: 0.5, life: 0.35, size: 0.35, grav: 0, up: 0 });
    } else if (move && u.castT <= 0 && !held) {
      if (this.mode === 'zone' && this.world.map?.wet(u.pos.x, u.pos.z)) { u.slowT = Math.max(u.slowT, 0.05); if (Math.random() < dt * 9) this.parts.emit(u.pos.x, u.pos.y + 0.75, u.pos.z, { n: 4, col: 0xdff6ff, col2: 0xffffff, spd: 1.8, up: 2.4, life: 0.4, size: 0.16 }); }
      const sp = 6.2 * (u.atkT >= 0 ? 0.25 : 1) * (u.slowT > 0 ? 0.6 : 1) * (u.spinT > 0 ? 0.75 : 1) * (u.webbed ? 0.4 : 1) * (u.swiftT > 0 ? u.swiftP.spd : 1);
      const ice = this.mode === 'zone' && this.world.map?.ice?.(u.pos.x, u.pos.z);
      if (ice) { (u.iv ||= new V3()).lerp(_v.copy(move).multiplyScalar(sp * 1.28), Math.min(1, dt * 2.3)); u.pos.addScaledVector(u.iv, dt); if (Math.random() < dt * 14) this.parts.emit(u.pos.x, u.pos.y + 0.08, u.pos.z, { n: 2, col: 0xeaf8ff, spd: 0.9, up: 0.7, life: 0.4, size: 0.12 }); u.icy = 1; } // mặt băng: nhanh hơn, nhưng đổi hướng phải trượt một đoạn
      else { u.pos.addScaledVector(move, sp * dt); if (u.icy) { u.icy = 0; u.iv.set(0, 0, 0); } else u.iv?.copy(move).multiplyScalar(sp); }
      spd = sp;
      if (u.atkT < 0) { const ty = Math.atan2(move.x, move.z); u.yaw += angDiff(u.yaw, ty) * Math.min(1, dt * 14); }
    }
    if (u.iv && !spd && u.iv.lengthSq() > 0.04) { if (this.mode === 'zone' && this.world.map?.ice?.(u.pos.x, u.pos.z) && u.dodgeT <= 0) { u.pos.addScaledVector(u.iv, dt); u.iv.multiplyScalar(Math.exp(-dt * 2.4)); } else u.iv.set(0, 0, 0); }
    if (u.isPlayer && this.mode === 'zone' && this.world.map?.warm?.(u.pos.x, u.pos.z) && u.hp < u.mhp && !u.dead) { u.hp = Math.min(u.mhp, u.hp + u.mhp * 0.04 * dt); if ((u.warmT = (u.warmT || 0) - dt) <= 0) { u.warmT = 1; this.text(u.pos, `+${Math.round(u.mhp * 0.04)}`, 'heal'); } } // ngâm suối nóng
    if (u.isPlayer && this.mode === 'zone' && !u.dead && u.dodgeT <= 0 && this.world.map?.lava?.(u.pos.x, u.pos.z)) { u.slowT = Math.max(u.slowT, 0.05); if (Math.random() < dt * 20) this.parts.emit(u.pos.x, u.pos.y + 0.3, u.pos.z, { n: 3, col: 0xffa02a, col2: 0xff4a10, spd: 2, up: 3, life: 0.6, size: 0.24 }); if ((u.lavaT = (u.lavaT || 0) - dt) <= 0) { u.lavaT = 0.5; const q = Math.round(u.mhp * 0.05); u.hp = Math.max(1, u.hp - q); this.text(u.pos, `-${q}`, 'hurt'); } } // giẫm vào dung nham: bỏng, đi chậm, không chết hẳn
    u.spd += (spd - u.spd) * Math.min(1, dt * 10);
    // bị đẩy lùi
    if (u.kb.lengthSq() > 0.01) { u.pos.addScaledVector(u.kb, dt); u.kb.multiplyScalar(Math.pow(0.02, dt)); }
    this.bound(u);
    // tư thế
    if (u.dodgeT > 0) st.mode = 'dodge';
    else if (u.castT > 0 && u.atkT < 0) { st.mode = 'cast'; st.p = 1 - u.castT / 0.6; }
    else if (u.atkT >= 0) { st.mode = 'atk'; st.p = u.atkT / u.atkDur; st.combo = u.combo; }
    else if (u.hurtT > 0) st.mode = 'hit';
    else st.mode = u.isPlayer && this.med ? 'med' : u.spd > 0.5 ? 'run' : 'idle';
    st.spd = u.spd;
    u.model.pose(st, u.frozenT > 0 ? 0 : dt);
    u.root.position.copy(u.pos); u.root.position.y += u.airY || 0;
    u.root.rotation.y = u.yaw;
  }
  updateRemote(u, dt) {
    // đối thủ trực tuyến: nội suy vị trí từ trạng thái mạng
    const k = Math.min(1, dt * 12);
    u.pos.x += (u.netPos.x - u.pos.x) * k; u.pos.z += (u.netPos.z - u.pos.z) * k;
    if (u.kb.lengthSq() > 0.01) { u.kb.multiplyScalar(Math.pow(0.02, dt)); }
    u.yaw += angDiff(u.yaw, u.netYaw) * k;
    u.pos.y = 0;
    const st = u.state;
    st.mode = u.netMode || 'idle'; st.p = u.netP || 0; st.combo = u.combo || 1; st.spd = u.spd || 0;
    u.model.pose(st, dt);
    u.root.position.copy(u.pos); u.root.rotation.y = u.yaw;
  }
  bound(u) {
    if (this.mode === 'zone') {
      this.world.clampPos(u.pos);
      for (const c of this.world.near(u.pos.x, u.pos.z)) {
        const dx = u.pos.x - c.x, dz = u.pos.z - c.z, dd = dx * dx + dz * dz, rr = c.r + u.r * 0.8;
        if (dd < rr * rr && dd > 1e-6) { const d = Math.sqrt(dd); u.pos.x = c.x + dx / d * rr; u.pos.z = c.z + dz / d * rr; }
      }
      u.pos.y = this.ground(u.pos.x, u.pos.z);
    } else {
      const r = Math.hypot(u.pos.x, u.pos.z);
      if (r > ARENA_R) { u.pos.x *= ARENA_R / r; u.pos.z *= ARENA_R / r; }
      u.pos.y = 0;
    }
  }
  swingHit(u) {
    const thrust = u.combo === 3;
    const range = thrust ? 4.6 : 3.2;
    const cosLim = Math.cos(thrust ? 0.42 : 1.25);
    const f = dirOf(u.yaw).clone();
    const mul = [1.05, 1.15, 1.9][u.combo - 1];
    if (u.isPlayer || u.ai) this.swingFx(u, f);
    const el = u.combo === 3 ? (u.isPlayer ? (WPN_EL[S.eq.wpn?.dv] || 'kiem') : u.wel) : null;
    let n = 0;
    for (const o of this.foes(u)) {
      const d = d2(o.pos, u.pos);
      if (d > range + o.r) continue;
      _v2.set(o.pos.x - u.pos.x, 0, o.pos.z - u.pos.z).normalize();
      if (f.dot(_v2) < cosLim && d > o.r + 0.7) continue;
      if (thrust) { // đâm: vùng hẹp dọc theo mũi kiếm
        const along = f.dot(_v2.clone().multiplyScalar(d)), side = Math.sqrt(Math.max(0, d * d - along * along));
        if (along < -0.3 || side > o.r + 0.9) continue;
      }
      const kb = (thrust ? f.clone() : _v2.clone()).multiplyScalar(thrust ? 9 : 3);
      this.damage(u, o, mul, { kb, el });
      n++;
      if (u.st.fx.thunder && Math.random() < u.st.fx.thunder / 100) { this.lightning(o.pos); this.damage(u, o, 1.2); }
    }
    if (n) {
      u.mp = Math.min(u.mmp, u.mp + 3 * n);
      if (u.isPlayer) { this.hitstop = thrust ? 0.085 : 0.06; this.shake = Math.max(this.shake, thrust ? 0.3 : 0.12); }
    }
    if (thrust) {
      if (n) SK.onEvent(u, 'combo3');
      if (u.isPlayer) this.shake = Math.max(this.shake, 0.22);
      const fp = u.pos.clone().addScaledVector(f, 1.6);
      this.parts.emit(fp.x, fp.y + 0.2, fp.z, { n: 18, col: 0xd8cdb8, spd: 4, life: 0.5, size: 0.3, flat: true });
      if (u.st.fx.wave) this.wave(u, 1.2, 0.9);
    }
  }

  // AI cho nhân vật (tự động & đối thủ máy)
  heroAI(u, dt) {
    u.aiT -= dt; if (u.isPlayer && this.mode === 'tower' && this.tower?.F.thap) { const v = thapAuto(this, u, dt); if (v !== undefined) return v; }
    // né đòn đặc trưng của yêu vương (dải thẳng, sóng chấn, vệt lửa)
    if (u.dodgeCd <= 0) for (const f of this.fx) {
      const dir = f.danger && f.danger(u);
      if (dir) { u.aiDodgeDir = dir; this.dodge(u); u.aiDodgeDir = null; return null; }
    }
    // né vòng cảnh báo
    for (const t of this.teles) {
      if (t.dur - t.t < 0.75 && autoSees(t, t.src, t.t / t.dur) && Math.hypot(u.pos.x - t.x, u.pos.z - t.z) < t.r + 0.4 && u.dodgeCd <= 0) {
        u.aiDodgeDir = new V3(u.pos.x - t.x, 0, u.pos.z - t.z).normalize();
        if (u.aiDodgeDir.lengthSq() < 0.1) u.aiDodgeDir.set(1, 0, 0);
        if (u.isPlayer && this.q1.kit?.on) { if (t.dur - t.t > 0.4) continue; u.aiDodgeDir = this.q1.steer(u, 0) || u.aiDodgeDir; } // chạy trước dung nham thì chỉ lướt tới, không lùi
        this.dodge(u); u.aiDodgeDir = null; return null;
      }
    }
    const foes = this.foes(u);
    let tgt = null, bd = 1e9;
    const Q = u.isPlayer && this.mode === 'zone' && !this.duel ? this.q1.want() : null;
    const M2 = u.isPlayer && this.mode === 'zone' && !this.duel && this.world.map?.walls && this.q1.grid;
    for (const o of foes) {
      let d = d2(o.pos, u.pos) - (o.boss && !o.veil ? 6 : 0); if (o.web && u.isPlayer && Q?.k !== o.key) continue;
      if (Q) { const bite = o.boss || o.bong || o.q || (o.aggro && d < 9); if (Q.mob ? Q.k !== '*' && !bite && o.key !== Q.k : !bite) continue; if (Q.mob && Q.k !== '*' && !bite) d += 4; } // có việc thì chỉ đánh con cần hạ và con đang cắn mình
      if (M2 && d < bd && !this.los(u.pos, o.pos)) d += o === u.lastT ? -1 : Math.abs(o.pos.y - u.pos.y) > 5 ? 60 : 14; // sau vách: ưu tiên con nhìn thấy được; đã chọn thì theo tới cùng
      if (d < bd) { bd = d; tgt = o; }
    }
    u.lastT = tgt;
    if (u.isPlayer && S.set.autoPotion && u.hp < u.mhp * 0.35) this.potion(u);
    if (Q && !Q.none && (!tgt || (Q.mob && !tgt.q && !tgt.aggro && bd > 10))) { const v = this.q1.steer(u, dt); if (v) return v; if (!Q.mob) { this.q1.touch(true); return null; } }
    if (!tgt) {
      // đi tuần quanh vùng
      if (!u.wp || u.wanderT <= 0 || d2(u.wp, u.pos) < 2) { let wx, wz, i = 0; const M = this.world.map; do { const a = rnd(0, 6.28), r = M ? rnd(14, 44) : rnd(8, 40), o = M ? u.pos : _v.set(0, 0, 0); wx = o.x + Math.cos(a) * r; wz = o.z + Math.sin(a) * r; } while (M && ++i < 20 && !(M.ok(wx, wz) && (i > 12 || Math.abs(this.ground(wx, wz) - u.pos.y) < 7))); u.wp = new V3(wx, 0, wz); u.wanderT = M2 ? 24 : 8; }
      u.wanderT -= dt;
      if (M2) { const v = this.q1.steer(u, dt, u.wp); if (!v) u.wp = null; return v; }
      return _v2.set(u.wp.x - u.pos.x, 0, u.wp.z - u.pos.z).normalize().clone();
    }
    if (M2 && !this.los(u.pos, tgt.pos)) { const v = this.q1.steer(u, dt, tgt.pos); if (v) return v; } // khuất vách thì đi theo lối
    // kẹt sau vật cản: đi vòng sang bên một nhịp
    if ((u.stkT = (u.stkT || 0) - dt) <= 0) { const o = u.stkP; if (o && u.spd > 3 && u.side <= 0 && Math.hypot(o.x - u.pos.x, o.z - u.pos.z) < 0.9) { u.side = 0.9; u.sideK = Math.random() < 0.5 ? 1 : -1; } u.stkP = { x: u.pos.x, z: u.pos.z }; u.stkT = 0.6; }
    if ((u.side = (u.side || 0) - dt) > 0) { const dx = tgt.pos.x - u.pos.x, dz = tgt.pos.z - u.pos.z, l = Math.hypot(dx, dz) || 1, k = u.sideK; return _v2.set((dx * 0.35 - dz * k) / l, 0, (dz * 0.35 + dx * k) / l).normalize().clone(); }
    const d = d2(tgt.pos, u.pos);
    const near = foes.filter(o => d2(o.pos, u.pos) < 4.5).length;
    // kỹ năng
    if (u.aiT <= 0 && this.canAct(u)) {
      u.aiT = 0.3;
      const act = SK.aiPick(this, u, tgt, d, near);
      if (act !== null) { u.yaw = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z); if (this.useSkill(act, u)) return null; }
      // né đòn đối thủ
      if (tgt.kind === 'hero' && tgt.atkT >= 0 && d < 3.5 && u.dodgeCd <= 0 && Math.random() < 0.25) {
        u.aiDodgeDir = new V3(u.pos.x - tgt.pos.x, 0, u.pos.z - tgt.pos.z).normalize().applyAxisAngle(new V3(0, 1, 0), rnd(-1, 1));
        this.dodge(u); u.aiDodgeDir = null; return null;
      }
    }
    if (d > 2.5 + tgt.r) return _v2.set(tgt.pos.x - u.pos.x, 0, tgt.pos.z - u.pos.z).normalize().clone();
    u.yaw = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z);
    this.startAttack(u);
    return null;
  }

  updateMob(u, dt) {
    this.caster = u; if (u.atkT < 0) u.fast = fastOf(u); // mạnh hơn người chơi thì ra đòn nhanh hơn, tính lại trước mỗi đòn
    const st = u.state;
    u.flash = Math.max(0, u.flash - dt * 6);
    u.model.M.flash(u.flash * (u.model.rig ? 0.5 : 0.8)); st.hurt = u.flash; if (u.flash > 0.95) st.hs = Math.random() < 0.5 ? 1 : -1;
    if (u.model.rig) { const d = this.player ? d2(u.pos, this.player.pos) : 0, q = this.qNow; st.lod = !u.boss && d > ({ ultra: 13, low: 17, med: 28 }[q] ?? 1e9) ? 2 : d > (u.boss && q !== 'ultra' ? 34 : { ultra: 0, low: 4.5, med: 9 }[q] ?? 15) ? 1 : 0; }
    u.ghp += (u.hp - u.ghp) * Math.min(1, dt * (u.ghp > u.hp ? 2.5 : 20));
    u.invul -= dt;
    if (u.dead) {
      u.deadT += dt;
      const k = Math.min(1, u.deadT / 1.1);
      if (u.model.rig) { // ngã gục rồi tan thành linh khí
        st.dead = u.deadT; st.mode = 'idle'; u.hop = (u.hop || 0) * 0.85; u.model.anim(st, this.t + u.lv, dt, 0); u.root.position.y = u.pos.y + u.hop; u.model.M.fade(1 - Math.max(0, (u.deadT - 0.55) / 0.85));
        if (u.deadT > 0.55 && Math.random() < 0.6) this.parts.emit(u.pos.x + rnd(-u.r, u.r), u.pos.y + 0.4, u.pos.z + rnd(-u.r, u.r), { n: 1, col: u.model.glow, col2: 0xffffff, spd: 0.6, up: 2.5, life: 0.8, size: 0.3, grav: -2 });
        if (u.deadT > 1.4) this.removeUnit(u); return;
      }
      u.root.position.y = u.pos.y - k * 0.8;
      u.root.scale.setScalar(1 - k * 0.6);
      u.model.M.fade(1 - k);
      if (u.deadT > 1.1) this.removeUnit(u);
      return;
    }
    if (u.web) { u.kb.set(0, 0, 0); return; }
    if (u.bong && (u.bong.dead || !this.units.includes(u.bong))) { u.dead = u.silent = true; u.deadT = 0.7; return; }
    u.slowT -= dt; u.cd -= dt * (u.marks?.loi ? 0.5 : 1); if (u.shieldT > 0) u.shieldT -= dt; u.chargeCd -= dt; u.special -= dt;
    if (u.esh) this.tickShield(u, dt);
    else if (u.boss && !u.eshDone && !u.veil && (this.mode === 'zone' || this.mode === 'tower') && u.hp < u.mhp * SHIELD.at) this.raiseShield(u);
    if (SK.tickStatus(this, u, dt)) {
      // bị đóng băng / hất tung: đứng yên, không ra đòn
      u.atkT = -1; st.mode = u.model.rig && !(u.frozenT > 0) ? 'stun' : 'idle'; u.act = null; u.hop = 0; u.openT = 0;
      if (u.kb.lengthSq() > 0.01) { u.pos.addScaledVector(u.kb, dt); u.kb.multiplyScalar(Math.pow(0.02, dt)); }
      this.bound(u);
      u.model.anim(st, this.t + u.lv, u.frozenT > 0 ? 0 : dt, 0);
      u.root.position.copy(u.pos); u.root.position.y += u.airY;
      u.root.rotation.y = u.yaw + (u.airT > 0 ? (1 - u.airT / u.air0) * 6.28 : 0);
      return;
    }
    const p = this.player;
    // tọa thiền trong làng thì được yên: yêu thú không để ý
    const tgt = p && !p.dead && !(this.med && this.mode === 'zone' && (this.med.trib || inVillage(p.pos.x, p.pos.z))) ? p : null; // đang độ kiếp thì yêu thú không dám lại gần
    const dist = tgt ? d2(u.pos, tgt.pos) : 999;
    if (!u.aggro && tgt && (dist < (u.D.still ? 7 : u.elite ? 14 : 11) && this.los(u.pos, tgt.pos) || u.hp < u.mhp)) { u.aggro = true; if (!S.ne.tip && !eye(u)) { S.ne.tip = 1; emit('toast', `${u.name} mạnh hơn thân pháp của bạn: ra đòn nhanh và không hiện dấu đỏ. Nhìn tư thế lấy đà mà né, né trúng thì lên bậc Né Đòn.`); } }
    if (u.aggro && (!tgt || (!u.boss && d2(u.pos, u.home) > 34))) { u.aggro = false; u.hp = Math.min(u.mhp, u.hp + u.mhp * 0.3); }
    const spd = u.spd * (u.slowT > 0 ? 0.6 : 1) * (u.boss && u.hp < u.mhp * 0.3 ? 1.25 : 1);
    let mv = 0;
    if (u.model.rig && u.D.yeu && ((u.aggro && tgt) || (u.act && u.atkT >= 0))) mv = yeuStep(this, u, tgt || p, tgt ? dist : 9, spd, dt);
    else if (u.atkT >= 0) {
      // đang ra đòn
      dt *= u.fast || 1; u.atkT += dt;
      const dur = u.atkDur;
      st.mode = u.atkKind === 'cast' ? 'cast' : 'atk'; st.p = u.atkT / dur;
      if (u.atkKind === 'charge' && u.atkT > 0.55 && u.atkT < 1.05) {
        u.pos.addScaledVector(u.chargeDir, spd * 3.6 * dt); mv = spd * 3;
        if (u.fireTrail > 0) { u.trailT = (u.trailT || 0) - dt; if (u.trailT <= 0) { u.trailT = 0.09; this.firePatch(u, u.pos.x, u.pos.z); } }
        if (!u.hitDone && tgt && d2(u.pos, tgt.pos) < u.r + tgt.r + 0.5) { u.hitDone = true; this.damage(u, tgt, 1.4, { kb: u.chargeDir.clone().multiplyScalar(7) }); }
      }
      if (!u.hitDone && st.p >= 0.55 && u.atkKind === 'melee') {
        u.hitDone = true;
        if (tgt && dist < u.r + tgt.r + 1.5) this.damage(u, tgt, 1, { kb: dirOf(u.yaw).clone().multiplyScalar(2) });
      }
      if (!u.hitDone && st.p >= 0.6 && u.atkKind === 'cast') {
        u.hitDone = true;
        if (tgt) { if (u.boss) { for (let i = -2; i <= 2; i++) this.mobShot(u, tgt, { ang: i * 0.22, mul: 0.8 }); } else this.mobShot(u, tgt); }
      }
      if (u.atkT >= dur) { u.atkT = -1; u.fireTrail = 0; u.cd = u.atkKind === 'cast' ? rnd(1.8, 2.6) : rnd(1.1, 1.6); }
    } else if (u.aggro && tgt) {
      const face = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z);
      u.yaw += angDiff(u.yaw, face) * Math.min(1, dt * 8);
      // chiêu đặc biệt của yêu vương / tinh anh
      if ((u.boss || u.elite) && u.special <= 0 && dist < 16) {
        u.special = u.boss ? rnd(6, 8) : rnd(9, 13);
        u.sigN = (u.sigN || 0) + 1;
        if (u.boss && BOSS_SIG[u.key] && u.sigN % 2 === 1) this.bossSig(u, tgt);
        else if (u.boss && Math.random() < 0.45) {
          // mưa cảnh báo quanh người chơi
          for (let i = 0; i < 5; i++) {
            const a = rnd(0, 6.28), r = i === 0 ? 0 : rnd(2, 6);
            this.telegraph(tgt.pos.x + Math.cos(a) * r, tgt.pos.z + Math.sin(a) * r, 2.2, 1.3 + i * 0.12, t => this.blast(u, t.x, t.z, t.r, 1.3));
          }
        } else {
          const r = u.boss ? 6 : 3.6;
          this.telegraph(u.pos.x, u.pos.z, r, u.boss ? 1.4 : 1.2, t => this.blast(u, t.x, t.z, t.r, u.boss ? 1.8 : 1.4));
          u.atkT = 0; u.atkDur = u.boss ? 1.4 : 1.2; u.atkKind = 'slam'; u.hitDone = true;
        }
      }
      if (eye(u) >= 4 && u.atkT < 0 && u.cd > 0 && u.cd < 0.6 && dist < (u.at === 'ranged' ? 13 : u.r + tgt.r + 2)) { hint(this, u, '', u.at === 'ranged' ? 9 : 3, () => u.cd < 0.7 && (u.atkT < 0 ? u.cd > -0.3 : u.atkT / u.atkDur < 0.5)); }
      if (u.atkT < 0) {
        const reach = u.r + tgt.r + 0.9;
        const ranged = u.at === 'ranged';
        if (u.at === 'charge' && u.chargeCd <= 0 && dist > 4 && dist < 11) {
          u.atkT = 0; u.atkDur = 1.25; u.atkKind = 'charge'; u.hitDone = false; u.chargeCd = rnd(4, 6);
          u.chargeDir = new V3(tgt.pos.x - u.pos.x, 0, tgt.pos.z - u.pos.z).normalize(); u.yaw = face;
          if (u.elite || u.boss || eye(u) >= 2) this.telegraphLine(u, 11);
        } else if (ranged && dist < 13 && u.cd <= 0) {
          u.atkT = 0; u.atkDur = 0.8; u.atkKind = 'cast'; u.hitDone = false;
        } else if (!ranged && dist <= reach && u.cd <= 0) {
          u.atkT = 0; u.atkDur = 0.75; u.atkKind = 'melee'; u.hitDone = false;
        } else {
          const want = ranged ? 8 : reach - 0.3;
          if (dist > want) { _v2.set(tgt.pos.x - u.pos.x, 0, tgt.pos.z - u.pos.z).normalize(); u.pos.addScaledVector(_v2, spd * dt); mv = spd; }
          else if (ranged && dist < 5) { _v2.set(u.pos.x - tgt.pos.x, 0, u.pos.z - tgt.pos.z).normalize(); u.pos.addScaledVector(_v2, spd * 0.6 * dt); mv = spd * 0.6; }
        }
      }
      st.mode = 'idle';
    } else {
      // lang thang
      u.wanderT -= dt;
      if (u.wanderT <= 0) { u.wanderT = rnd(3, 7); const a = rnd(0, 6.28); u.wander.set(u.home.x + Math.cos(a) * 5, 0, u.home.z + Math.sin(a) * 5); }
      const d = d2(u.wander, u.pos);
      if (d > 0.6 && !u.D.still) { _v2.set(u.wander.x - u.pos.x, 0, u.wander.z - u.pos.z).normalize(); u.pos.addScaledVector(_v2, spd * 0.35 * dt); mv = spd * 0.35; u.yaw += angDiff(u.yaw, Math.atan2(_v2.x, _v2.z)) * Math.min(1, dt * 5); }
      st.mode = 'idle';
    }
    if (u.kb.lengthSq() > 0.01) { u.pos.addScaledVector(u.kb, dt); u.kb.multiplyScalar(Math.pow(0.02, dt)); }
    this.bound(u); this.animMob(u, st, dt, mv);
    if (u.model.aura) { u.model.aura.rotation.z += dt; u.model.aura.visible = this.qNow !== 'ultra' || u.elite || u.boss || !this.player || d2(u.pos, this.player.pos) < 11; }
    if (!u.aggro) { st.alert = 0; st.glow = u.elite ? 0.35 : 0; }
    if (u.sigil) { u.sigil.rotation.z -= dt * 0.5; u.sigil.material.opacity = 0.55 + 0.2 * Math.sin(this.t * 2); }
    u.root.position.copy(u.pos); if (u.hop) u.root.position.y += u.hop;
    u.root.rotation.y = u.yaw;
  }
  // yêu thú đứng chơi ở xa hoặc sau lưng máy quay: vài khung mới tính dáng một lần, dồn thời gian lại nên nhịp đi không đổi. Đã để ý người chơi thì luôn tính đủ
  animMob(u, st, dt, mv) {
    let n = 1;
    if (u.model.rig && !u.aggro && !u.boss && u.atkT < 0 && this.player) {
      const d = d2(u.pos, this.player.pos), a = { ultra: 10, low: 15, med: 22 }[this.qNow] || 32, c = this.camera, e = c.matrixWorld.elements;
      n = d > a * 2 ? 4 : d > a ? 2 : 1;
      if (d > 14 && (u.pos.x - c.position.x) * -e[8] + (u.pos.z - c.position.z) * -e[10] < -3) n = 5;
    }
    u.adt = (u.adt || 0) + dt; u.afr = (u.afr || 0) + 1; if (u.afr < n) return;
    u.model.anim(st, this.t + u.lv, u.adt, mv); u.adt = 0; u.afr = 0;
  }
  shockAt(p, h = 1) { this.shock = { x: p.x, y: p.y + h, z: p.z, t: 0 }; }
  // ---------- khắc hệ & giáp nguyên tố ----------
  affinity(tgt, o) {
    const Z = this.curAff(); let k = 1;
    if (o.el && !o.dot) {
      if (o.el === Z.weak) {
        k = AFFINITY.weak;
        const last = (this._rxT ||= {});
        if (this.t - (last.khac || -9) > 0.5) { last.khac = this.t; this.text(tgt.root.position, 'Khắc', 'khac', tgt.h + 0.4, ELEM[o.el].css); }
      } else if (o.el === Z.res) k = AFFINITY.res;
    }
    if (tgt.esh) {
      k *= SHIELD.cut;
      if (o.el && !o.dot && (Z.weak ? o.el === Z.weak : o.el !== tgt.esh.el)) this.shieldHit(tgt, SHIELD.weak);
    }
    return k;
  }
  raiseShield(u) {
    const Z = this.curAff(), el = Z.res || 'kiem';
    u.eshDone = true;
    u.esh = { el, pts: SHIELD.pts, t: SHIELD.maxT };
    const s = Math.max(u.r * 1.6, u.h * 0.75);
    const m = new THREE.Mesh(fxg('eshG', () => new THREE.IcosahedronGeometry(1, 3)), shieldMat(ELEM[el].c));
    m.scale.setScalar(s); m.position.y = u.h * 0.5; u.root.add(m); u.esh.mesh = m;
    u.atkT = -1; u.special = Math.max(u.special, 4);
    this.text(u.root.position, `Hộ Thể ${ELEM[el].n} Giáp!`, 'react', u.h + 1.6, ELEM[el].css);
    this.ring(u.pos, ELEM[el].c, u.r * 3 + 4, 0.7);
    this.parts.emit(u.pos.x, u.pos.y + u.h * 0.5, u.pos.z, { n: 50, col: ELEM[el].c, col2: 0xffffff, spd: 7, life: 0.8, size: 0.4 });
    this.shake = Math.max(this.shake, 0.4);
    emit('shield', u);
  }
  tickShield(u, dt) {
    const e = u.esh; e.t -= dt;
    const m = e.mesh; m.rotation.y += dt * 0.8; m.material.uniforms.uT.value = this.t;
    m.material.uniforms.uOp.value = 0.55 + 0.45 * (e.pts / SHIELD.pts) + (e.flash || 0); e.flash = Math.max(0, (e.flash || 0) - dt * 4);
    if (e.t <= 0) this.breakShield(u, false);
  }
  shieldHit(u, n) {
    const e = u.esh; if (!e) return;
    e.pts -= n; e.flash = 0.8;
    if (e.pts <= 0) this.breakShield(u, true);
  }
  breakShield(u, byHit) {
    const e = u.esh; if (!e) return;
    u.root.remove(e.mesh); e.mesh.material.dispose(); u.esh = null;
    const c = ELEM[e.el].c;
    this.parts.emit(u.pos.x, u.pos.y + u.h * 0.5, u.pos.z, { n: byHit ? 90 : 30, col: c, col2: 0xffffff, spd: byHit ? 13 : 5, life: 0.9, size: 0.45 });
    this.ring(u.pos, c, u.r * 3 + 5, 0.6);
    if (byHit) {
      u.stunT = SHIELD.stun; u.atkT = -1; u.stag = 0;
      this.text(u.root.position, 'Phá Giáp!', 'react', u.h + 1.6, '#ffffff');
      this.shake = Math.max(this.shake, 0.7); this.hitstop = Math.max(this.hitstop, 0.14);
      this.shock = { x: u.pos.x, y: u.pos.y + u.h * 0.5, z: u.pos.z, t: 0 };
      if (this.player) this.player.qi = Math.min(100, (this.player.qi || 0) + 25);
    }
    emit('shieldBreak', { u, byHit });
  }
  // ---------- chiêu đặc trưng của yêu vương ----------
  // các tia bung cùng lúc (hình quạt) chồng lên nhau ở gốc: mỗi người chỉ chịu tia mạnh nhất, không cộng dồn
  lineAttack(u, ox, oz, yaw, len, w, delay, mul, col, after) {
    delay /= u.fast || 1; const at = this.t + delay, V = u.volley?.at === at ? u.volley : u.volley = { at, hit: new Map() }, mesh = warnLine(col, this.gy, ox, oz, yaw, len, w), LU = mesh.material.uniforms;
    this.scene.add(mesh);
    const dir = new V3(Math.sin(yaw), 0, Math.cos(yaw));
    const danger = function (o) {
      if (this.fired || this.t < delay - 0.55 || o.team === u.team || !autoSees(this, u, this.t / delay)) return null;
      const dx = o.pos.x - ox, dz = o.pos.z - oz, along = dx * dir.x + dz * dir.z, side = dx * dir.z - dz * dir.x;
      if (along < -0.5 || along > len + 0.5 || Math.abs(side) > w / 2 + o.r * 0.6 + 0.3) return null;
      return new V3(dir.z, 0, -dir.x).multiplyScalar(side >= 0 ? 1 : -1);
    };
    const inside = o => { const dx = o.pos.x - ox, dz = o.pos.z - oz, a = dx * dir.x + dz * dir.z; return a > -0.5 && a < len + 0.5 && Math.abs(dx * dir.z - dz * dir.x) < w / 2 + o.r * 0.6; };
    this.fx.push({ kind: 'x', mesh, t: 0, danger, upd: (f) => {
      if (f.t < delay) { LU.uK.value = f.t / delay; LU.uT.value = f.t; LU.uOp.value = Math.min(1, f.t * 7) * sight(u, f.t / delay); watch(this, u, inside, f.t / delay, f); return false; }
      if (!f.fired) {
        f.fired = true;
        for (const o of this.foes(u)) {
          const dx = o.pos.x - ox, dz = o.pos.z - oz, along = dx * dir.x + dz * dir.z, side = Math.abs(dx * dir.z - dz * dir.x);
          if (along > -0.5 && along < len + 0.5 && side < w / 2 + o.r * 0.6) { const had = V.hit.get(o) || 0; if (mul <= had) continue; V.hit.set(o, mul); this.damage(u, o, mul - had); if (after && !had && !o.dead && !(o.invul > 0)) after(o); }
        }
        for (let i = 0; i < len; i += 1.5) this.parts.emit(ox + dir.x * i, this.ground(ox + dir.x * i, oz + dir.z * i) + 0.3, oz + dir.z * i, { n: 4, col, col2: 0xffffff, spd: 4, up: 3, life: 0.5, size: 0.4 });
        LU.uOp.value = 2.4;
        if (this.player && d2(this.player.pos, { x: ox, z: oz }) < len + 6) this.shake = Math.max(this.shake, 0.3);
      }
      LU.uOp.value *= 0.85;
      return f.t > delay + 0.35;
    } });
  }
  summonAdds(u, key, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = u.yaw + (i - (n - 1) / 2) * 1.1, r = u.r + 2.5;
      const m = this.addMob(key, u.lv - 2, u.pos.x + Math.sin(a) * r, u.pos.z + Math.cos(a) * r, { elite: !!o.elite });
      m.noLoot = true; m.aggro = true; m.name = o.name || m.name;
      if (o.hp) { m.mhp = m.hp = m.ghp = u.mhp * o.hp; }
      m.atk *= 0.35;
      this.parts.emit(m.pos.x, m.pos.y + 1, m.pos.z, { n: 24, col: o.col || 0xb38aff, col2: 0xffffff, spd: 5, life: 0.6, size: 0.4 });
      this.ring(m.pos, o.col || 0xb38aff, 2, 0.4);
    }
  }
  bossSig(u, tgt) {
    const key = u.key;
    if (eye(u)) this.text(u.root.position, BOSS_SIG[key], 'sig', u.h + 1.3);
    const face = Math.atan2(tgt.pos.x - u.pos.x, tgt.pos.z - u.pos.z);
    if (key === 'gau') {
      // ba vòng sóng chấn động lan ra: lướt né xuyên qua
      u.atkT = 0; u.atkDur = 1.0; u.atkKind = 'slam'; u.hitDone = true;
      for (let k = 0; k < 3; k++) this.shockRing(u, 0.8 + k * 0.55, 10, 13, 0.6, 0xffb070);
    } else if (key === 'banggiaoboss') {
      u.atkT = 0; u.atkDur = 1.1; u.atkKind = 'cast'; u.hitDone = true;
      for (const da of [-0.42, 0, 0.42]) this.lineAttack(u, u.pos.x, u.pos.z, face + da, 16, 2, 1.1, 1.0, 0x9fe6ff, o => { o.slowT = Math.max(o.slowT || 0, 2.5); });
    } else if (key === 'hoakylan') {
      // lao thẳng, để lại vệt lửa
      u.atkT = 0; u.atkDur = 1.25; u.atkKind = 'charge'; u.hitDone = false; u.chargeCd = rnd(4, 6);
      u.chargeDir = new V3(tgt.pos.x - u.pos.x, 0, tgt.pos.z - u.pos.z).normalize(); u.yaw = face;
      this.telegraphLine(u, 13);
      u.fireTrail = 1.3;
    } else if (key === 'nguyetquy') {
      // thu mình xoay tròn: sáu lưỡi băng tỏa ra rồi một vòng chấn động
      u.atkT = 0; u.atkDur = 1.6; u.atkKind = 'slam'; u.hitDone = true;
      for (let k = 0; k < 6; k++) this.lineAttack(u, u.pos.x, u.pos.z, face + k * Math.PI / 3, 14, 1.6, 1.1, 0.95, 0x9fe6ff, o => { o.slowT = Math.max(o.slowT || 0, 2); });
      this.shockRing(u, 1.5, 11, 12, 0.6, 0x9fe6ff);
    } else if (key === 'minhphuong') {
      // lông vũ cháy rơi đuổi theo người chơi, chỗ rơi còn lửa
      u.atkT = 0; u.atkDur = 1.2; u.atkKind = 'cast'; u.hitDone = true;
      for (let k = 0; k < 7; k++) {
        const a = rnd(0, 6.28), r = k ? rnd(2.4, 6.5) : 0;
        this.telegraph(tgt.pos.x + Math.cos(a) * r, tgt.pos.z + Math.sin(a) * r, 1.8, 1.1 + k * 0.14, t => { this.blast(u, t.x, t.z, t.r, 0.95); this.firePatch(u, t.x, t.z); }, 0xff8a3a);
      }
    } else if (key === 'cokimsu') {
      // gầm hai nhịp nhanh rồi vồ thẳng
      u.atkT = 0; u.atkDur = 1.5; u.atkKind = 'slam'; u.hitDone = true;
      for (let k = 0; k < 2; k++) this.shockRing(u, 0.8 + k * 0.45, 12, 15, 0.65, 0xffd76a);
      for (const da of [-0.25, 0.25]) this.lineAttack(u, u.pos.x, u.pos.z, face + da, 15, 1.8, 1.7, 1.0, 0xffc83a, null);
    } else if (key === 'quyvuong') {
      this.summonAdds(u, 'oanhon', 3, { hp: 0.012, name: 'Âm Binh', col: 0x9a6aff });
    } else if (key === 'loilong') {
      u.atkT = 0; u.atkDur = 1.2; u.atkKind = 'cast'; u.hitDone = true;
      const a0 = rnd(0, 3.14);
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * Math.PI / 4, L = 18;
        const ox = tgt.pos.x - Math.sin(a) * L / 2, oz = tgt.pos.z - Math.cos(a) * L / 2;
        this.lineAttack(u, ox, oz, a, L, 1.6, 1.15 + i * 0.22, 0.85, 0xd8c8ff, null);
        const fx2 = { kind: 'x', mesh: new THREE.Object3D(), t: 0, upd: (f) => { if (f.t < 1.15 + i * 0.22) return false; for (let k = 0; k < 3; k++) this.lightning({ x: ox + Math.sin(a) * L * (k + 0.5) / 3, y: 0, z: oz + Math.cos(a) * L * (k + 0.5) / 3 }, 0xe0d0ff); return true; } };
        this.fx.push(fx2);
      }
    }
  }
  shockRing(u, delay, rMax, spd, mul, col) {
    delay /= u.fast || 1; const c = u.pos.clone(), mesh = warnWave(col, this.gy, c.x, c.z); mesh.visible = false; mesh.userData.wave = 1; // sóng đất là đòn thật nên lúc nào cũng thấy
    this.scene.add(mesh);
    const hitS = new Set();
    const danger = function (o) {
      const tt = this.t - delay; if (tt < -0.3 || hitS.has(o) || o.team === u.team) return null;
      const r = 1 + Math.max(0, tt) * spd, dd = d2(o.pos, c);
      if (dd < r || dd - r > 2.2) return null;
      return new V3(c.x - o.pos.x, 0, c.z - o.pos.z).normalize(); // lướt xuyên vào trong vòng sóng
    };
    this.fx.push({ kind: 'x', mesh, t: 0, danger, upd: (f) => {
      const tt = f.t - delay; if (tt < 0) return false;
      mesh.visible = true;
      const r = 1 + tt * spd; mesh.grow(r); mesh.material.uniforms.uT.value = tt; mesh.material.uniforms.uOp.value = 1.5 * (1 - r / rMax);
      for (const o of this.foes(u)) if (!hitS.has(o) && Math.abs(d2(o.pos, c) - r) < 0.7 + o.r * 0.5) { hitS.add(o); this.damage(u, o, mul, { kb: new V3(o.pos.x - c.x, 0, o.pos.z - c.z).normalize().multiplyScalar(6) }); }
      if (tt < 0.05) this.parts.emit(c.x, c.y + 0.3, c.z, { n: 20, col, col2: 0xffffff, spd: 9, life: 0.5, size: 0.4, flat: true });
      return r >= rMax;
    } });
  }
  firePatch(u, x, z) {
    const mesh = new THREE.Mesh(fxg('tdisc', () => new THREE.CircleGeometry(1, 48)), addMat(0xff6a2a, 0.5));
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, this.ground(x, z) + 0.1, z); mesh.scale.setScalar(1.3);
    this.scene.add(mesh);
    let tick = 0.3;
    const danger = function (o) { if (o.team === u.team || d2(o.pos, { x, z }) > 1.3 + o.r * 0.5) return null; const v = new V3(o.pos.x - x, 0, o.pos.z - z); if (v.lengthSq() < 0.01) v.set(1, 0, 0); return v.normalize(); };
    this.fx.push({ kind: 'x', mesh, t: 0, danger, upd: (f, dt) => {
      mesh.material.opacity = 0.45 * Math.min(1, (3.2 - f.t) * 2) + 0.1 * Math.sin(f.t * 12);
      if (Math.random() < 0.5) this.parts.emit(x + rnd(-1, 1), mesh.position.y + 0.2, z + rnd(-1, 1), { n: 1, col: 0xff7a2a, col2: 0xffe08a, spd: 0.5, up: 2.5, life: 0.5, size: 0.4, grav: -2 });
      tick -= dt;
      if (tick <= 0) { tick = 0.5; for (const o of this.foes(u)) if (d2(o.pos, { x, z }) < 1.3 + o.r * 0.5 && !(o.invul > 0)) this.damage(u, o, 0.22, { dot: true }); }
      return f.t > 3.2;
    } });
  }
  telegraphLine(u, len, w = 1.4, dur = 0.6) {
    dur /= u.fast || 1;
    const x = u.pos.x, z = u.pos.z, sn = Math.sin(u.yaw), cs = Math.cos(u.yaw), inside = o => { const dx = o.pos.x - x, dz = o.pos.z - z, a = dx * sn + dz * cs; return a > 0 && a < len && Math.abs(dx * cs - dz * sn) < w / 2 + o.r; };
    const mesh = warnLine(0xff3a3a, this.gy, u.pos.x, u.pos.z, u.yaw, len, w), U = mesh.material.uniforms; this.scene.add(mesh);
    // Tự động: đứng trong dải mà nhìn thấy thì lướt ngang ra
    const danger = function (o) { const k = this.t / dur; if (o.team === u.team || k < 0.3 || k > 0.9 || !inside(o) || !autoSees(this, u, Math.min(1, k * 1.5))) return null; const s = (o.pos.x - x) * cs - (o.pos.z - z) * sn >= 0 ? 1 : -1; return new V3(cs * s, 0, -sn * s); };
    this.fx.push({ kind: 'x', mesh, t: 0, danger, upd: f => { const k = f.t / dur; U.uK.value = k * 1.6; U.uT.value = f.t; U.uOp.value = Math.min(1, f.t * 10) * (1 - Math.max(0, k - 0.6) / 0.4) * sight(u, Math.min(1, k * 1.5)) || 0; watch(this, u, inside, k, f); return k >= 1 || u.dead; } });
  }
  blast(src, x, z, r, mul) {
    this.ring({ x, z }, 0xff6a3a, r, 0.45);
    this.parts.emit(x, this.ground(x, z) + 0.3, z, { n: 30, col: 0xff8a3a, col2: 0xfff0a0, spd: 8, life: 0.6, size: 0.4, flat: true });
    for (const o of this.foes(src)) if (Math.hypot(o.pos.x - x, o.pos.z - z) < r + o.r * 0.5) this.damage(src, o, mul, { kb: new V3(o.pos.x - x, 0, o.pos.z - z).normalize().multiplyScalar(6) });
    if (this.player && Math.hypot(this.player.pos.x - x, this.player.pos.z - z) < r + 8) this.shake = Math.max(this.shake, 0.35);
  }

  updatePet(pt, dt) {
    const o = pt.owner;
    pt.cd -= dt; pt.bcd -= dt; pt.hcd -= dt;
    if (o.dead) { pt.model.anim({ mode: 'idle', p: 0 }, this.t, dt, 0); pt.root.position.copy(pt.pos); return; }
    const foes = this.foes(o).filter(f => d2(f.pos, o.pos) < 12);
    let tgt = null, bd = 1e9;
    for (const f of foes) { const d = d2(f.pos, pt.pos); if (d < bd) { bd = d; tgt = f; } }
    const role = pt.b.ro;
    let goal;
    if (tgt && !(this.duel && (this.duel.start > 0 || this.duel.over))) {
      const want = role === 'melee' ? tgt.r + 0.8 : 5;
      const dd = d2(tgt.pos, pt.pos);
      goal = dd > want ? tgt.pos : null;
      pt.yaw += angDiff(pt.yaw, Math.atan2(tgt.pos.x - pt.pos.x, tgt.pos.z - pt.pos.z)) * Math.min(1, dt * 8);
      if (pt.cd <= 0 && dd < want + 1.2) {
        pt.cd = role === 'melee' ? 1.0 : 1.3;
        pt.state.mode = 'atk'; pt.atkT = 0;
        if (role === 'melee') { if (!o.remote) this.damage(pt, tgt, 1, { kb: new V3(tgt.pos.x - pt.pos.x, 0, tgt.pos.z - pt.pos.z).normalize().multiplyScalar(1.5), el: pt.b.el }); }
        else if (!o.remote) this.petShot(pt, tgt, { slow: role === 'slow' });
      }
      if (role === 'burst' && pt.bcd <= 0 && !o.remote) {
        pt.bcd = 6;
        const c = tgt.pos.clone(), col = pt.b.look.glow || pt.b.look.acc;
        this.ring(c, col, 3.5, 0.5);
        this.parts.emit(c.x, c.y + 0.5, c.z, { n: 30, col, col2: 0xffffff, spd: 7, life: 0.6, size: 0.35 });
        for (const f of this.foes(o)) if (d2(f.pos, c) < 3.5 + f.r) this.damage(pt, f, 2.5, { el: pt.b.el });
      }
    } else {
      // theo chủ
      const a = o.yaw + Math.PI + (pt.slot - 1) * 0.8;
      goal = _v.set(o.pos.x + Math.sin(a) * 1.8, 0, o.pos.z + Math.cos(a) * 1.8).clone();
      if (d2(goal, pt.pos) < 0.6) goal = null;
      pt.yaw += angDiff(pt.yaw, o.yaw) * Math.min(1, dt * 4);
    }
    if (role === 'heal' && pt.hcd <= 0 && !o.remote && o.hp < o.mhp) {
      pt.hcd = 4;
      const amt = o.mhp * (0.025 + 0.012 * pt.b.r) * Math.sqrt(pt.mult);
      this.heal(o, amt);
      this.parts.emit(o.pos.x, o.pos.y + 1, o.pos.z, { n: 12, col: 0x9affb0, spd: 1.5, up: 2, life: 0.8, size: 0.25, grav: -1 });
    }
    let mv = 0;
    if (goal) {
      const dd = d2(goal, pt.pos);
      _v2.set(goal.x - pt.pos.x, 0, goal.z - pt.pos.z).normalize();
      const sp = Math.min(9, 4 + dd * 1.2);
      pt.pos.addScaledVector(_v2, sp * dt); mv = sp;
      if (!tgt) pt.yaw += angDiff(pt.yaw, Math.atan2(_v2.x, _v2.z)) * Math.min(1, dt * 8);
    }
    if (d2(pt.pos, o.pos) > 22) pt.pos.copy(o.pos);
    pt.pos.y = this.ground(pt.pos.x, pt.pos.z);
    if (pt.atkT !== undefined && pt.atkT >= 0) { pt.atkT += dt; pt.state.p = pt.atkT / 0.5; if (pt.atkT > 0.5) { pt.atkT = -1; pt.state.mode = 'idle'; } }
    pt.model.anim(pt.state, this.t + pt.slot, dt, mv);
    pt.root.position.copy(pt.pos); pt.root.rotation.y = pt.yaw;
  }

  separate() {
    const us = this.units;
    for (let i = 0; i < us.length; i++) {
      const a = us[i]; if (a.dead || a.remote) continue;
      for (let j = i + 1; j < us.length; j++) {
        const b = us[j]; if (b.dead || b.remote) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, rr = (a.r + b.r) * 0.85, dd = dx * dx + dz * dz;
        if (dd < rr * rr && dd > 1e-6) {
          const d = Math.sqrt(dd), push = (rr - d) * 0.5;
          const wa = a.boss ? 0.1 : a.isPlayer ? 0.35 : 0.5, wb = b.boss ? 0.1 : b.isPlayer ? 0.35 : 0.5;
          a.pos.x -= dx / d * push * wa * 2; a.pos.z -= dz / d * push * wa * 2;
          b.pos.x += dx / d * push * wb * 2; b.pos.z += dz / d * push * wb * 2;
        }
      }
    }
  }

  updateProjs(dt) {
    for (const p of this.projs.slice()) {
      p.life -= dt;
      if (p.kind === 'porb' && p.home && !p.home.dead) {
        _v2.copy(p.home.pos); _v2.y += p.home.h * 0.5;
        const want = _v2.sub(p.mesh.position).normalize().multiplyScalar(16);
        p.vel.lerp(want, Math.min(1, dt * 8));
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.kind === 'wave') { const o = Math.min(1, p.life * 2.2); if (p.mesh.material.uniforms) p.mesh.material.uniforms.uOp.value = o; else p.mesh.material.opacity = o; p.mesh.scale.multiplyScalar(1 + dt * 0.7); }
      if (Math.random() < 0.5) this.parts.emit(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, { n: 1, col: p.col || 0xbfe8ff, spd: 0.4, life: 0.3, size: p.kind === 'wave' ? 0.5 : 0.25, grav: 0, up: 0 });
      let done = p.life <= 0;
      if (!done && !p.cosmetic) {
        for (const u of this.units) {
          if (u.team === p.team || u.dead || p.hit.has(u)) continue;
          const dy = Math.abs(p.mesh.position.y - (u.pos.y + u.h * 0.5));
          if (d2(p.mesh.position, u.pos) < p.r + u.r && dy < u.h * 0.7 + 0.8) {
            p.hit.add(u);
            if (p.kind === 'wave') this.damage(p.src, u, p.mul, { kb: p.vel.clone().normalize().multiplyScalar(3), el: p.el });
            else if (u.invul > 0 && u.kind === 'hero') { this.text(u.root.position, 'Né', 'miss', u.h); if (u.isPlayer) this.perfectDodge(u, p.src); done = true; }
            else { this.damage(p.src, u, p.mul, { el: p.el }); if (p.slow) u.slowT = 2; }
            if (!p.pierce) { done = true; this.parts.emit(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, { n: 8, col: p.col, spd: 3, life: 0.3 }); break; }
          }
        }
      }
      if (done) { this.scene.remove(p.mesh); p.mesh.material.dispose(); this.projs.splice(this.projs.indexOf(p), 1); }
    }
  }
  updateFx(dt) {
    dirtStep(this, dt);
    for (const f of this.fx.slice()) {
      f.t += dt;
      let done = false;
      if (f.upd) done = f.upd(f, dt);
      else if (f.kind === 'ring') {
        const k = f.t / f.dur; f.mesh.scale.setScalar(0.3 + k * f.r); f.mesh.material.opacity = 0.9 * (1 - k); done = k >= 1;
      } else if (f.kind === 'pillar') {
        const k = f.t / f.dur; f.mesh.material.opacity = 0.22 * Math.sin(k * Math.PI); f.mesh.scale.set(f.r * (1 - k * 0.5), 1, f.r * (1 - k * 0.5)); done = k >= 1;
      } else if (f.kind === 'fade') {
        f.mesh.material.opacity = 0.35 * (1 - f.t / f.dur); done = f.t >= f.dur;
      } else if (f.kind === 'bolt') {
        f.mesh.material.opacity = 1 - f.t / 0.25; done = f.t >= 0.25;
      } else if (f.kind === 'shield') {
        const u = f.u; f.mesh.position.copy(u.pos); f.mesh.position.y += 1;
        f.mesh.rotation.y += dt; f.mesh.material.uniforms.uT.value = f.t; f.mesh.material.uniforms.uOp.value = Math.min(1, f.t * 4) * (0.85 + Math.sin(f.t * 8) * 0.15);
        done = u.shieldT <= 0 || u.dead || !this.units.includes(u);
      } else if (f.kind === 'sword') {
        if (f.t >= 0) {
          if (f.aim) { const L = this.foes(f.src).filter(o => d2(o.pos, f.aim.c) < f.aim.R + 3), o = L.length && pick(L); f.aim = null; if (o) { f.x = o.pos.x + rnd(-0.5, 0.5); f.z = o.pos.z + rnd(-0.5, 0.5); f.gy = this.ground(f.x, f.z); f.mesh.position.set(f.x, f.gy + 14, f.z); } }
          f.mesh.visible = true;
          const k = Math.min(1, f.t / 0.22);
          f.mesh.position.y = f.gy + 14 * (1 - k * k) + 0.2;
          if (k >= 1 && !f.landed) {
            f.landed = true;
            this.parts.emit(f.x, f.gy + 0.2, f.z, { n: 14, col: f.col, col2: 0xffffff, spd: 5, life: 0.45, size: 0.3, flat: true });
            this.ring({ x: f.x, z: f.z }, f.col, 1.6, 0.35);
            if (!f.cosmetic) for (const o of this.foes(f.src)) if (Math.hypot(o.pos.x - f.x, o.pos.z - f.z) < 1.9 + o.r) this.damage(f.src, o, f.mul, { el: f.el });
            if (f.src.isPlayer) this.shake = Math.max(this.shake, 0.08);
          }
          if (f.landed) setOpacity(f.mesh, Math.max(0, 1 - (f.t - 0.22) * 2.6));
          done = f.t > 0.6;
        }
      } else if (f.kind === 'sigil') {
        const k = f.t / f.dur;
        f.mesh.material.opacity = Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.6) / 0.4));
        f.mesh.rotation.z += dt * f.spin; f.mesh.scale.setScalar(f.mesh.scale.x * (1 + dt * 0.08));
        done = k >= 1;
      } else if (f.kind === 'slash') {
        const k = f.t / f.dur;
        f.mesh.material.uniforms.uOp.value = 1 - k; f.mesh.scale.setScalar(f.s * (0.7 + k * 0.6));
        done = k >= 1;
      } else if (f.kind === 'loot') {
        if (f.t < 0.7) { f.vel.y -= 14 * dt; f.mesh.position.addScaledVector(f.vel, dt); const gy = this.ground(f.mesh.position.x, f.mesh.position.z) + 0.4; if (f.mesh.position.y < gy) { f.mesh.position.y = gy; f.vel.set(0, 0, 0); } }
        else if (this.player) { const tp = this.player.pos.clone(); tp.y += 1; f.mesh.position.lerp(tp, Math.min(1, dt * 7)); if (f.mesh.position.distanceTo(tp) < 0.5) done = true; }
        f.mesh.rotation.y += dt * 4;
        if (f.t > 3) done = true;
      }
      if (done) { this.scene.remove(f.mesh); f.mesh.traverse(m => { if (!m.material?.__keep) m.material?.dispose(); }); f.mesh.userData?.free?.(); if (f.own) f.mesh.geometry.dispose(); this.fx.splice(this.fx.indexOf(f), 1); }
    }
  }
  updateTeles(dt) {
    for (const t of this.teles.slice()) {
      t.t += dt;
      const k = Math.min(1, t.t / t.dur);
      const U = t.mesh.material.uniforms; U.uK.value = k; U.uT.value = t.t; U.uOp.value = Math.min(1, t.t * 8) * sight(t.src, k); watch(this, t.src, o => d2(o.pos, t) < t.r + o.r * 0.5, k, t);
      if (k >= 1) { this.caster = t.src; this.scene.remove(t.mesh); t.mesh.userData.free(); this.teles.splice(this.teles.indexOf(t), 1); t.cb(t); }
    }
  }
  updateCamera(dt) {
    const p = this.player; if (!p) return;
    const C = this.cam;
    if (this.mir) {
      const M = this.mir, wide = this.W > this.H, k = M.k += (M.near - M.k) * Math.min(1, dt * 5), y = p.root.position.y;
      if (this.camera.fov !== 30) { this.camera.fov = 30; this.camera.updateProjectionMatrix(); }
      const d = lerp(wide ? 4.4 : 7.6, wide ? 1.7 : 3, k), ty = lerp(0.98, 1.6, k), hh = d * Math.tan(15 * Math.PI / 180), sx = wide ? hh * this.W / this.H * 0.42 : 0, sy = wide ? 0 : hh * 0.46, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      this.camera.position.set(p.pos.x + s * d + c * sx, y + ty + 0.12 - sy, p.pos.z + c * d - s * sx); _v2.set(p.pos.x + c * sx, y + ty - sy, p.pos.z - s * sx); this.camera.lookAt(_v2); return;
    }
    // camera tự quay về sau lưng khi đang di chuyển (nếu người chơi không xoay)
    if (this.t - C.touched > 2.5 && p.spd > 1 && p.atkT < 0) C.yaw += angDiff(C.yaw, p.yaw) * Math.min(1, dt * 0.9);
    const m = this.med, target = _v2.set(p.root.position.x, p.root.position.y + (m ? m.ty : 1.55), p.root.position.z);
    const fov = 55 + (VFOV - 55) * (m ? Math.min(1, this.void.mix * 1.4) : this.void?.mix || 0);
    if (Math.abs(fov - this.camera.fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    if (m) { // tọa thiền: lướt tới góc máy đã chọn, rồi đung đưa rất nhẹ
      const V = m.trib ? TVIEW : VIEWS[m.view], k = 1 - Math.exp(-dt * 3.2);
      if (m.glide) { C.yaw += angDiff(C.yaw, p.yaw + Math.PI + V.yaw + Math.sin(m.t * 0.16) * 0.16) * k; C.pitch += (V.pitch - C.pitch) * k; m.dist += (V.dist - m.dist) * k; m.ty += (V.ty - m.ty) * k; }
    }
    C.look.lerp(target, Math.min(1, dt * 10));
    const cp = Math.cos(C.pitch);
    let dist = m ? m.dist : C.dist;
    if (!m) for (const b of this.world.camBlocks) { // vật cản thấp (sạp hàng): kéo camera lại gần thay vì chui vào trong
      const vx = -Math.sin(C.yaw) * cp, vz = -Math.cos(C.yaw) * cp, ox = C.look.x - b.x, oz = C.look.z - b.z;
      const A = vx * vx + vz * vz, B = ox * vx + oz * vz, q = B * B - A * (ox * ox + oz * oz - b.r * b.r); if (q <= 0) continue;
      const t = (-B - Math.sqrt(q)) / A; if (t > 0 && t < dist && C.look.y + Math.sin(C.pitch) * t < b.h) dist = Math.max(1.8, t - 0.2);
    }
    if (!m && this.mode === 'zone' && this.world.map?.walls) for (let t = 1.4; t < dist; t += 0.45) if (this.ground(C.look.x - Math.sin(C.yaw) * cp * t, C.look.z - Math.cos(C.yaw) * cp * t) + 0.45 > C.look.y + Math.sin(C.pitch) * t) { dist = Math.max(1.6, t - 0.45); break; } // lưng chạm vách: kéo máy lại gần
    const want = new V3(C.look.x - Math.sin(C.yaw) * cp * dist, C.look.y + Math.sin(C.pitch) * dist, C.look.z - Math.cos(C.yaw) * cp * dist);
    const gy = this.ground(want.x, want.z) + 0.6;
    if (want.y < gy && !(m && this.void.mix > 0.4)) want.y = gy;
    if (!C.init) { C.init = true; C.look.copy(target); C.cur.copy(want); }
    C.cur.lerp(want, Math.min(1, dt * 12));
    this.camera.position.copy(C.cur);
    if (this.shake > 0) {
      const s = this.shake * (S.set.camShake ? 0.35 : 0.05);
      this.camera.position.x += rnd(-s, s); this.camera.position.y += rnd(-s, s);
      this.shake = Math.max(0, this.shake - dt * 2.2);
    }
    this.camera.lookAt(C.look);
  }
}
