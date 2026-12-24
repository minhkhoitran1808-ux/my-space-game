// Vân Kiếm Lục — dáng nhân vật của từng chiêu
// THE[mã] = { T, vet, f(P, t, q) }: vet = [từ, tới] là lúc lưỡi kiếm kéo vệt sáng (có thể bỏ); T là tổng số giây của dáng (kể cả phần thu tay), t là giây từ lúc ra chiêu, q = t / T.
// f sửa các khớp trong P (tên khớp xem J ở models.js). Dáng hoà dần về đứng hoặc chạy ở cuối, chân vẫn chạy được khi chiêu cho di chuyển.
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = k => k * k * (3 - 2 * k);
// giá trị theo mốc: kf(t, [0, a, 0.1, b, 0.3, c]) đi trơn qua từng mốc
export const kf = (t, L) => { if (t <= L[0]) return L[1]; for (let i = 2; i < L.length; i += 2) if (t < L[i]) return lerp(L[i - 1], L[i + 1], ease((t - L[i - 2]) / (L[i] - L[i - 2]))); return L[L.length - 1]; };
const H = Math.PI / 2;

// khớp thêm cho chiêu: turn xoay cả thân (rad, hết dáng tự về hướng nhìn), tiltX / tiltZ nghiêng cả thân, rise nhấc khỏi đất (m)
export const THE = {
  // mẫu: đẩy chưởng
  tuloi: { T: 0.55, f(P, t) {
    const k = kf(t, [0, 0, 0.06, 1, 0.32, 1, 0.55, 0]), back = kf(t, [0, -1, 0.06, 1]);
    P.chestY = -0.55 * back * k; P.chestX = 0.28 * k; P.lsx = -1.55 * k; P.lsz = 0.1; P.lex = lerp(-0.2, -0.04, k); P.rsx = lerp(P.rsx, 0.75, k); P.rex = -0.5; P.swx = H + 0.9;
    P.llx = -0.85 * k; P.lk = 0.8 * k; P.rlx = 0.55 * k; P.rk = 0.15; P.rf = 0.3 * k; P.headY = 0.4 * back * k;
  } },
  // mẫu: xoay người chém vòng. turn là góc xoay cả thân (rad)
  toanphong: { T: 1.25, vet: [0.05, 1.15], f(P, t) {
    const k = kf(t, [0, 0, 0.1, 1, 1.1, 1, 1.25, 0]);
    P.turn = t * 15.7; P.rsx = lerp(P.rsx, -1.5, k); P.rsz = lerp(P.rsz, -1.25, k); P.rex = -0.05; P.swx = lerp(H, 0.15, k); P.lsx = -0.9 * k; P.lsz = 1.2 * k; P.lex = -0.2; P.chestX = 0.12 * k; P.lk = 0.4 * k; P.rk = 0.4 * k; P.llx = -0.35 * k; P.rlx = 0.2 * k;
  } },
};
