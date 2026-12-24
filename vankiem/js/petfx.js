// Vân Kiếm Lục — hiệu ứng linh thú theo bậc: vòng chân, hào quang, vệt chạy, đạn, chớp đột phá
// Giao kèo ở PET.md. Mọi thứ gắn vào pt.root phải gỡ sạch trong go().
import * as THREE from 'three';
import { BAC } from './bacpet.js';

const col = pt => new THREE.Color(BAC[pt.k].c);
/** gọi khi linh thú vừa vào cảnh. pt: { b loài, k bậc 0..8, s sao, root, model, r bán kính, h chiều cao } */
export function gan(g, pt) {
  if (!pt.model.aura || !pt.k) return; pt.model.aura.material.color.copy(col(pt)); pt.model.aura.material.opacity = 0.3 + pt.k * 0.05;
}
/** gọi mỗi khung hình, sau khi vị trí và dáng đã cập nhật */
export function tick(g, pt, dt) { if (pt.model.aura && pt.k > 2) pt.model.aura.rotation.z += dt * 0.6; }
/** gọi trước khi gỡ linh thú khỏi cảnh */
export function go(g, pt) { }
/** vừa ném một viên đạn; mesh dùng chung hình và vật liệu, muốn đổi thì gắn thêm con */
export function dan(g, pt, mesh) { mesh.scale.setScalar(1 + pt.k * 0.07); }
/** cú cắn cận chiến (nho) hoặc bộc phá diện rộng (to) vừa trúng ở vị trí p */
export function trung(g, pt, p, to) { }
/** thăng sao (t 'sao') hoặc đột phá (t 'bac', ok) ngay trong cảnh; pt là linh thú đang xuất chiến */
export function mung(g, pt, e) {
  if (!e.ok) return; const c = new THREE.Color(BAC[e.k].c).getHex();
  g.ring(pt.pos, c, e.t === 'bac' ? 4 : 2, 0.6); if (e.t === 'bac') g.pillar(pt.pos, c, 1.2, 0.8);
}
/** vật liệu cần dịch sẵn shader lúc tải, để lần đầu hiện không giật */
export const warm = () => [];
