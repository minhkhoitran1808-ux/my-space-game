// Vân Kiếm Lục — bóng tròn dưới chân cho bậc Thấp và Siêu nhẹ (không có bóng đổ thật): một lệnh vẽ cho mọi nhân vật
import * as THREE from 'three';
const MAX = 48, D = new THREE.Object3D();
export class Blobs {
  constructor(scene) {
    const g = new THREE.CircleGeometry(1, 14); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 v; void main(){ gl_FragColor = vec4(0.03, 0.04, 0.09, 0.5 * (1.0 - smoothstep(0.3, 1.0, length(v)))); }' });
    this.m = new THREE.InstancedMesh(g, m, MAX); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.visible = false; scene.add(this.m); this.on = false;
  }
  tick(g) {
    this.m.visible = this.on; if (!this.on) return; const c = g.camera.position; let n = 0;
    // bóng hơi lệch về phía khuất nắng, nhảy càng cao càng nhỏ
    const put = (p, y, r) => { if (n >= MAX || (p.x - c.x) ** 2 + (p.z - c.z) ** 2 > 2500) return; const h = Math.max(0, p.y - y), k = r / (1 + h * 0.35); D.position.set(p.x + 0.16 * k, y + 0.06, p.z - 0.12 * k); D.scale.set(k * 1.12, 1, k); D.updateMatrix(); this.m.setMatrixAt(n++, D.matrix); };
    for (const u of g.units) if (!u.dead && u.root?.visible) put(u.pos, g.ground(u.pos.x, u.pos.z), Math.max(0.85, (u.r || 0.5) * 1.8));
    for (const u of g.pets) if (u.root?.visible) put(u.root.position, g.ground(u.root.position.x, u.root.position.z), Math.min(1.1, Math.max(0.4, u.r * 1.1)));
    if (g.mode === 'zone') for (const u of g.world.npcs) if (!u.D.hide) put(u.pos, g.ground(u.pos.x, u.pos.z), 0.8);
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true;
  }
}
