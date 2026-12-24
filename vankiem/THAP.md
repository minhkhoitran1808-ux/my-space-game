# Trấn Yêu Tháp: cách chia việc

Nhánh chung: `claude/leo-thap`. Mỗi phần làm trên nhánh con tách từ nhánh này, chỉ sửa tệp của mình, rồi đẩy nhánh con lên và nhắn luồng "Làm tính năng leo tháp" để ghép. Không tạo pull request. Không đẩy vào nhánh `claude/elegant-goodall-aby533`.

Chỉ học cơ chế từ game khác, không chép hình, tên hay nhân vật.

| Phần | Nhánh | Tệp được sửa | Đầu ra |
| --- | --- | --- | --- |
| A. Luật, cân bằng, thưởng, chỗ nối, ghép | `claude/leo-thap` | `js/thap.js`, `game.js`, `state.js`, `ui.js`, `guide.js`, `audio.js` | Tầng ngang cấp vừa sức, thưởng không phá tỉ trọng gacha |
| B. Mục tiêu và dị biến | `claude/leo-thap-chieu` | `js/thapchieu.js`, `thu-thap-chieu.html` | `giu`, `ho`, `san`, làm lại `tinhanh`, 8 đến 10 dị biến, hành vi Auto |
| C. Cảnh tháp | `claude/leo-thap-canh` | `js/thapcanh.js`, `thu-thap-canh.html` | cảnh riêng theo khu, khu chưa có cảnh riêng tự dựng điện đá, biến thể tầng boss, cảnh Vô Tận |
| D. Giao diện | `claude/leo-thap-ui` | `js/thapui.js`, `thu-thap-ui.html` | Bản đồ tháp, chọn cửa, HUD mục tiêu, kết quả, đổi Tháp Ấn, cống phẩm ngày, mốc sao |

Cần sửa tệp ngoài phần mình thì đừng sửa, nhắn luồng A.

## Giao kèo mã

Sàn tháp tròn bán kính 18, y = 0, tâm (0, 0). `T = g.tower`, `T.F` là kết quả `floorOf` (xem đầu `thap.js`), `T.run` là chuyến leo, `T.t` giờ còn lại, `T.dur` giờ đã qua, `T.data` là chỗ để dữ liệu tạm của mục tiêu và dị biến.

- **B**: `OBJ[k] = { own, start(g,T), update(g,T,dt), end(g,T), hud(g,T), auto(g,T,u,dt) }`. `update` trả `true` là thắng, `false` là thua. `own: true` thì tự gọi yêu thú bằng `g.towerSpawn({ key, elite, a, r })`. `hud` trả `{ t, v, m }`. `auto` trả `Vector3` hướng đi, `null` đứng yên, `undefined` đánh như thường. `MUT[k] = { n, d, c, start, update, mob, end }`. Không import `state.js`, `game.js`, `thap.js`. Dùng lại đòn sẵn trong game: `telegraph`, `telegraphLine`, `blast`, `firePatch`, `shockRing`, `lineAttack`. Mọi thứ thêm vào cảnh phải gỡ sạch trong `end`. Sức mạnh yêu thú do A chỉnh; B chỉ chỉnh sát thương bẫy theo phần trăm máu tối đa, một cú né hụt mất 8 đến 15%.
- **C**: `buildThap(world, F)` trả `true` khi đã dựng, theo đúng cách `buildArena` trong `world.js` thêm và dọn vật thể. Khác nhau theo `F.zi`, `F.boss`, `F.over`. Vật trang trí đặt ngoài bán kính 18. Theo quy tắc nhẹ máy ở bộ nhớ `/hieu-nang.md`: gộp lưới, `userData.lite0 = true`, `forceSinglePass`. Số lệnh vẽ không cao hơn đài cũ quá 1,5 lần. Đổi tầng trong cùng khu không được rò bộ nhớ.
- **D**: giữ các tên `initThapUi`, `thapCard`, `thapHud`. CSS tự chèn từ `thapui.js`, mọi lớp bắt đầu bằng `tp-`. Dữ liệu lấy từ các hàm xuất của `thap.js`, không tự tính thưởng. Nút `data-tw="tầng"` tự vào tháp. Khi Auto bật, cửa tự chọn sau `THAP.doorT` giây, cần hiện đếm ngược. Cửa hiểm phải nói rõ dị biến và phần được thêm trước khi chọn.

## Kiểm tra

- **B**: mỗi mục tiêu Auto thắng ít nhất 9 trên 10 lượt khi ngang cấp; đứng yên thì thua hoặc mất trên 40% máu ở `san`; chạy 20 tầng liền, số vật trong cảnh quay về mức đầu.
- **C**: ảnh mọi khu ở 360x740, 844x390, 1280x720; số lệnh vẽ từng khu so với đài cũ; dựng và bỏ 30 lần, số geometry và texture không tăng.
- **D**: ảnh mọi bảng ở ba cỡ màn hình trên, không chồng chữ, nút cao ít nhất 44px; bấm hết các nút, không lỗi trang.
- **A**: Auto leo từ bản lưu cấp 10 đến 80, có và không có gacha; tầng ngang cấp 45 đến 90 giây; gacha không quá 60%.
