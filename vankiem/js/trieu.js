// Vân Kiếm Lục — mực triều dùng chung của map 7: map đọc TIDE.k để vẽ nước, nhiệm vụ có thể tạm cầm triều
export const TIDE = { k: 1, t: 0, hand: null }; // k: 0 rút cạn, 1 đầy
export const CYC = [70, 12, 80, 12]; // giây: triều đầy, rút, cạn, lên
const sum = CYC.reduce((a, b) => a + b), ease = k => k * k * (3 - 2 * k);
export function tideAt(t) { let x = ((t % sum) + sum) % sum; if (x < CYC[0]) return 1; if ((x -= CYC[0]) < CYC[1]) return 1 - ease(x / CYC[1]); if ((x -= CYC[1]) < CYC[2]) return 0; return ease((x - CYC[2]) / CYC[3]); }
// map gọi mỗi khung đúng một lần
export function tickTide(dt) { TIDE.t += dt; const w = TIDE.hand ? TIDE.hand.tide : tideAt(TIDE.t), m = dt * (TIDE.hand ? 0.9 : 0.35); TIDE.k += Math.max(-m, Math.min(m, w - TIDE.k)); return TIDE.k; }
// who: vật có thuộc tính tide (0..1). Thả ra thì triều trôi về nhịp chung
export const holdTide = who => { TIDE.hand = who; };
export const freeTide = who => { if (TIDE.hand === who) TIDE.hand = null; };
