# Bậc và sao linh thú: luật và cách chia việc

Nhánh chung: `claude/pet-bac` (tách từ 0.44.0). Mỗi phần làm trên nhánh con tách từ nhánh này, chỉ sửa tệp của mình, đẩy nhánh con lên rồi nhắn luồng "Phát triển hệ thống bậc và sao pet" để ghép. Không tạo pull request. Không đẩy vào `claude/elegant-goodall-aby533`. Chỉ học cơ chế từ game khác, không chép hình, tên hay nhân vật.

## Luật (js/bacpet.js, đã xong)

- 9 bậc: E, D, C, B, A, S, SR, SSR, UR. Con nào cũng bắt đầu ở E 1 sao, mỗi bậc 5 sao. Đủ 5 sao thì đột phá lên bậc sau, về 1 sao.
- Tên phẩm cũ R, SR, SSR, UR của loài nay là **tư chất**: Phàm, Linh, Thánh, Thần (`CRAR`, chỉ số `b.r`). Đừng dùng lại tên cũ, sẽ lẫn với bậc.
- Thăng sao tốn Thú Hồn (`S.hon`), luôn thành công. Đột phá tốn Hóa Hình Thạch (`S.da`) và Bạc, có tỉ lệ, có lần chắc chắn thành, hụt không tụt bậc. Lên bậc còn cần đủ cấp nhân vật.
- Mọi nguyên liệu đều cày được. Vân Nhi tặng ba linh thú ở cấp 1, 15, 30.
- Bản lưu cũ 1..6 sao thành E, C, B, A, S, SR (1 sao), sức không giảm.

## Chia phần

| Phần | Nhánh | Tệp được sửa | Đầu ra |
| --- | --- | --- | --- |
| A. Luật, nguồn nguyên liệu, cân bằng, tiếng, ghép | `claude/pet-bac` | `bacpet.js`, `state.js`, `game.js`, `ui.js`, `thap.js`, `thapui.js`, `net.js`, `audio.js`, `data.js`, `main.js` | Boss 50 đến 60 giây, gacha không quá 60%, tháp không lệch |
| B. Hiệu ứng theo bậc | `claude/pet-hieu-ung` | `js/petfx.js`, `thu-pet.html` | 9 mức hào quang, vệt chạy, đạn, cú đánh, lễ thăng sao và đột phá |
| C. Hình thể theo bậc | `claude/pet-hinh` | `js/linhthu.js`, `thu-pet-hinh.html` | Linh thú có thêm chi tiết khi lên bậc |
| D. Giao diện | `claude/pet-ui` | `js/petui.js`, `thu-pet-ui.html` | Bảng linh thú, đường bậc, màn đột phá |

Cần sửa tệp ngoài phần mình thì đừng sửa, nhắn luồng A.

## Giao kèo mã

`pt` = `{ b: loài, k: bậc 0..8, s: sao 1..5, to: tỉ lệ độ lớn, h: cao (m), r: bán kính, root, model, owner, pos, slot }`. `pt.root` đã được phóng theo `pt.to`, nên vật gắn vào `pt.root` cũng to theo.

- **B**: giữ tên và tham số các hàm xuất của `petfx.js`: `gan`, `tick`, `go`, `dan`, `trung`, `mung`, `warm`. `game.js` đã gọi sẵn. Khi thăng sao hay đột phá, `game.js` dựng lại linh thú rồi mới gọi `mung`. Bậc sau phải nhận ra khác bậc trước khi đứng xa 6 m: E trơn, D và C vòng chân, B và A thêm hạt, S trở lên thêm hào quang, vệt chạy, SR và SSR thêm vật bay quanh, UR có dáng riêng. Màu gốc lấy từ `BAC[k].c` pha với `b.look.glow` hoặc hệ của loài. Hình dùng lại: `fxlib.js` (`glowMat`, `pooled`, `GLOW`, `rich()`), `g.parts`, `g.ring`, `g.pillar`. Hiệu ứng nằm giữa máy quay và nhân vật thì phải mờ đi. Không dùng màu đỏ giống vùng báo đòn. Đọc `DO-HOA.md` trước.
- **C**: `L.bac` (0..8, có thể thiếu: coi là 0) đi vào `buildLinh(arch, L, M)`. Nay hàm này bỏ qua `bac`. Gom 9 bậc thành 5 nấc hình: E D, C B, A S, SR SSR, UR, để bộ nhớ hình không phình; khóa `CACHE` phải theo nấc, không theo bậc. Vẫn một lưới có xương, một lệnh vẽ mỗi con. Thêm vào đúng xương sẵn có: vân sáng, sừng, bờm, giáp, tinh thể, đuôi, lông cánh; mỗi dáng (quad, flyer, blob, serpent, spider, biped) có cách lớn lên riêng. Nấc đầu giữ y hình hiện nay. Boss tháp dùng chung bộ dựng và không có `bac`, hình của chúng không được đổi. Mã chất liệu ở `uv.x`, bảng ở đầu `hero.js`. Chiều cao trả về (`height`) giữ theo thân, không tính sừng, để cỡ không nhảy giữa hai nấc.
- **D**: giữ các tên xuất của `petui.js`: `initPetUi`, `pBeast`, `openPet`, `petDot`, `beastStat`, `bacTag`. CSS tự chèn, mọi lớp bắt đầu bằng `pt-`. Giá, tỉ lệ, lý do thiếu lấy từ `petNext(id)`, không tự tính. Phải hiện rõ: tỉ lệ lần này, lần thử thứ mấy, lần nào chắc chắn, mất gì khi hụt. Cần có: đường 9 bậc cho thấy bậc sau được gì (độ lớn, chỉ số), nút thăng nhiều sao liền, lọc và xếp bộ sưu tập, màn đột phá ngắn (dưới 2,5 giây, chạm để bỏ qua) có kết quả thành và hụt, chỗ xem nguồn nguyên liệu dẫn thẳng tới Bản đồ hay Tháp. Ảnh linh thú: `X.beastImg(b, k)`. Tôn trọng `prefers-reduced-motion`.

## Kiểm tra

- **B**: bậc Thấp và Siêu nhẹ: ba con UR thêm không quá 3 lệnh vẽ mỗi con so với E, thời gian khung không tăng quá 3%. Vừa và Cao: không quá 8 lệnh vẽ mỗi con. Gắn rồi gỡ 50 lần, số geometry và texture không tăng. Ảnh 9 bậc cạnh nhau ở Cao và Siêu nhẹ, ảnh trong game 390x844 với ba con UR: nhân vật và quái trước mặt không bị che.
- **C**: ảnh 5 nấc cho ít nhất một loài mỗi dáng, và cả 46 loài ở nấc UR. Tam giác ở nấc UR không quá 1,5 lần nấc đầu. Lệnh vẽ mỗi con không đổi. Dáng đi, đánh không lòi khối.
- **D**: ảnh 360x740, 844x390, 1280x720, không chồng chữ, nút cao ít nhất 44px, bấm hết các nút không lỗi trang; thử đủ các trạng thái: chưa có con nào, thiếu từng loại nguyên liệu, thiếu cấp, UR 5 sao, có quà.
- **A**: Auto cấp 1 đến 80 có và không gacha so với 0.44, tháp với bản lưu mẫu, bản lưu cũ chuyển đổi, luận kiếm giữa bản cũ và mới.
