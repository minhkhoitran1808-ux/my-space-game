// Vân Kiếm Lục — Trấn Yêu Tháp: mục tiêu từng loại tầng (OBJ) và dị biến (MUT)
// Khung tạm: mới có Trảm yêu, Đấu tinh anh, Yêu vương. floorOf tự đổi loại chưa có thành 'diet'.
// OBJ[k] = { start(g,T), update(g,T,dt) -> true|false|undefined, end(g,T), hud(g,T) -> { t, v, m }, auto(g,T,u,dt) -> Vector3|null|undefined }
//   Mục tiêu có own: true thì tự gọi yêu thú (g.towerSpawn), không dùng các đợt của game.js. Dữ liệu tạm để trong T.data.
// MUT[k] = { n, d, c, start, update, mob(g,u), end }. mob gọi khi một yêu thú vừa ra đời.
export const OBJ = {
  diet: {},
  tinhanh: { own: true, start(g, T) { T.data.w = 0; }, update(g, T) {
    if (g.units.some(u => u.kind === 'mob' && !u.dead)) return; if (T.data.w++ >= 1) return true; for (let i = 0; i < 2; i++) g.towerSpawn({ elite: true, a: i * Math.PI });
  }, hud: (g, T) => ({ t: 'Hạ tinh anh', v: 0, m: 1 }) },
  boss: {},
};
export const MUT = {
  cuong: { n: 'Cuồng Nộ', d: 'Yêu thú đánh mạnh hơn 20%', c: '#ff8a7a', mob(g, u) { u.atk *= 1.2; } },
  day: { n: 'Hậu Giáp', d: 'Yêu thú có thêm 25% sinh lực', c: '#9fc8e8', mob(g, u) { g.toughen(u, 1.25, 1); } },
};
