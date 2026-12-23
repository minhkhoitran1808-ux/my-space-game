// Vân Kiếm Lục — tọa thiền: ngồi vận khí, điều tức theo nhịp thở, tăng tầng Sinh Lực
import * as THREE from 'three';
import { MED } from './data.js';
import { S, emit, track, gainMed, gainMedExp, medState, saveLocal } from './state.js';
import { inVillage } from './village.js';
import { sfx, vib } from './audio.js';
import { sigilMesh, flyingSword } from './fxlib.js';
import { Void, MERIDIANS } from './void.js';
import { guardTap, tickTrib } from './trib.js';

const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const CHAKRA = 0x8ff0d8, GOLD = 0xffe08a;

// lý do chưa thể ngồi (null nếu ngồi được)
export function medBlock(g) {
  const p = g.player;
  if (!p || p.dead) return 'Chưa thể tọa thiền lúc này';
  if (g.mode !== 'zone') return 'Chỉ tọa thiền được ở vùng đất, không phải trong trận';
  if (g.units.some(u => u.kind === 'mob' && !u.dead && d2(u.pos, p.pos) < (u.aggro ? 16 : inVillage(p.pos.x, p.pos.z) ? 0 : 8))) return 'Yêu thú ở quá gần, tìm chỗ yên tĩnh đã';
  return null;
}
export const onAltar = g => { const a = g.world.altar; return !!a && d2(a, g.player.pos) < a.r; };

// trib: trạng thái thiên kiếp (trib.js) — dùng chung chỗ ngồi, góc máy và hư không
export function startMed(g, trib = null) {
  if (g.med) return true;
  const why = trib ? null : medBlock(g); if (why) { emit('toast', why); return false; }
  const p = g.player;
  g.toggleAuto(false); g.input.atk = false; p.queued = 0; p.atkT = -1;
  p.yaw = g.cam.yaw + Math.PI + 0.35; // quay mặt về phía camera
  if (onAltar(g)) { p.pos.x = g.world.altar.x; p.pos.z = g.world.altar.z; }
  const grp = new THREE.Group(), sg = sigilMesh(CHAKRA, 1.7), sw = flyingSword(g.weaponGlow());
  sg.position.y = onAltar(g) ? 0.18 : 0.09; sw.scale.setScalar(0.75); grp.add(sg, sw); grp.position.copy(p.pos); grp.position.y = g.ground(p.pos.x, p.pos.z); g.scene.add(grp);
  p.model.sword.visible = false;
  if (!g.void) { g.void = new Void(); g.void.setQuality(g.qNow); }
  g.void.setQi(S.set.qi | 0); g.void.open.fill(0.3);
  g.med = { trib, view: 0, glide: true, dist: Math.min(g.cam.dist, 6.5), ty: 1.2, pitch0: g.cam.pitch, t: 0, phase: 0, combo: 0, best: 0, sec: 0, tapped: false, grp, sg, sw, orb: 0, altar: onAltar(g) };
  sfx('guard'); emit('med', g.med);
  return true;
}
export function stopMed(g, why) {
  const m = g.med; if (!m) return;
  g.med = null; g.void.storm?.stop(); g.scene.remove(m.grp); g.cam.pitch = m.pitch0;
  m.grp.traverse(o => o.material?.dispose?.());
  if (g.player) g.player.model.sword.visible = true;
  emit('med', null); if (why) emit('toast', why);
  saveLocal();
}
// một nhịp thở: vòng khí co lại từ 1 về 0 rồi nở ra; chạm lúc vòng khít nhất
export const breathR = m => Math.abs(Math.cos(Math.PI * m.phase));
export function breathe(g) {
  if (g.med?.trib) return guardTap(g);
  const m = g.med; if (!m || m.tapped) return null;
  m.tapped = true;
  const off = Math.abs(m.phase - 0.5) * MED.breath, r = off <= MED.perfect ? 'perfect' : off <= MED.good ? 'good' : 'miss';
  const p = g.player;
  if (r === 'miss') { m.combo = 0; m.open = 0; emit('breath', { r }); return r; }
  m.combo = Math.min(MED.maxCombo, m.combo + (r === 'perfect' ? 1 : 0)); m.best = Math.max(m.best, m.combo);
  const bonus = MED.rate * (r === 'perfect' ? 1.6 : 0.8) * (m.altar ? MED.altar : 1);
  if (r === 'perfect') { g.void.pulse(1); sfx('learn'); vib('hit'); g.ring(p.pos, GOLD, 2.4, 0.6); g.parts.emit(p.pos.x, p.pos.y + 0.9, p.pos.z, { n: 16, col: GOLD, col2: 0xffffff, spd: 2, up: 2, life: 0.9, size: 0.22, grav: -1 }); } else sfx('click');
  push(g, bonus);
  // cửa ải: ba nhịp hoàn mỹ liên tiếp thì thông mạch
  const st = medState();
  if (st.gate && r === 'perfect') { m.open = (m.open || 0) + 1; if (m.open >= MED.gate) { m.open = 0; push(g, 0, true); } } else m.open = 0;
  emit('breath', { r }); return r;
}
function push(g, n, gate = false) {
  const t0 = S.med.t, up = gainMed(n, gate);
  if (!up) return;
  const p = g.player, big = Math.floor(S.med.t / 10) > Math.floor(t0 / 10);
  g.refreshPlayer(); p.hp = p.mhp;
  g.pillar(p.pos, big ? GOLD : CHAKRA, big ? 2 : 1.2, big ? 1.3 : 0.8); g.ring(p.pos, big ? GOLD : CHAKRA, big ? 7 : 4, 0.8);
  g.text(p.root.position, `Sinh Lực tầng ${S.med.t}`, 'react', p.h + 0.6, big ? '#ffe08a' : '#8ff0d8');
  g.void?.pulse(big ? 3 : 2);
  sfx('level'); vib('level'); emit('medup', { t: S.med.t, big, mer: big ? MERIDIANS[S.med.t / 10 - 1 | 0] : '' });
  saveLocal();
}
export function tickMed(g, dt) {
  const m = g.med; if (!m) return;
  const p = g.player;
  if (!p || p.dead || g.mode !== 'zone') return stopMed(g);
  if (m.trib) { p.queued = 0; m.t += dt; m.phase = (m.phase + dt / 4) % 1; m.sg.material.opacity = 0.3; m.sw.position.set(0, -50, 0); return tickTrib(g, dt); }
  if (g.moveInput() || p.atkT >= 0 || p.castT > 0 || p.dodgeT > 0 || g.auto) return stopMed(g);
  m.t += dt; m.phase += dt / MED.breath;
  if (m.phase >= 1) { m.phase -= 1; if (!m.tapped) { if (m.combo > 0) m.combo--; m.open = 0; } m.tapped = false; }
  p.hp = Math.min(p.mhp, p.hp + p.mhp * MED.heal * dt); p.mp = Math.min(p.mmp, p.mp + 12 * dt);
  push(g, medRate(g) * dt); gainMedExp(dt);
  if ((m.sec += dt) >= 1) { m.sec -= 1; track('med'); }
  // hình ảnh: trận đồ quay, kiếm lơ lửng sau lưng, linh khí tụ về đan điền
  const k = Math.min(1, m.t * 2), br = 1 - breathR(m);
  m.sg.material.opacity = k * (0.35 + 0.3 * br); m.sg.rotation.z += dt * (0.25 + m.combo * 0.08); m.sg.scale.setScalar((3 + 0.5 * (1 - br)) * k);
  m.sw.position.set(-Math.sin(p.yaw) * 0.62, 0.72 + Math.sin(g.t * 1.6) * 0.09, -Math.cos(p.yaw) * 0.62); m.sw.rotation.y = p.yaw;
  if (g.void.mix < 0.5 && (m.orb -= dt) <= 0) {
    m.orb = 0.1 / (1 + m.combo * 0.25);
    const a = Math.random() * 6.283, r = 1.6 + Math.random() * 1.6, y = 0.3 + Math.random() * 2, x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r, col = m.combo >= 3 ? GOLD : CHAKRA;
    // hạt bay từ ngoài vào: tự đặt vận tốc qua fx nhỏ
    const o = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const y0 = p.pos.y; o.position.set(x, y0 + y, z); g.scene.add(o);
    const cx = p.pos.x, cz = p.pos.z;
    g.fx.push({ kind: 'x', mesh: o, t: 0, upd: f => { const q = Math.min(1, f.t / 1.1), b = a + q * 2.2, rr = r * (1 - q * q); o.position.set(cx + Math.cos(b) * rr, y0 + y + (0.85 - y) * q * q, cz + Math.sin(b) * rr); o.material.opacity = Math.sin(q * Math.PI); return q >= 1; } });
  }
}
const orbGeo = new THREE.SphereGeometry(0.045, 6, 5);
export const medRate = g => MED.rate * (1 + (g.med?.combo || 0) * 0.2) * (g.med?.altar ? MED.altar : 1);
