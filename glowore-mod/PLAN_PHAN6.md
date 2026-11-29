=== KẾ HOẠCH PHẦN 6 (lưu vào PLAN_PHAN6.md) ===

## 6A: phím, trạng thái, thanh tiến độ
1. Đăng ký phím G (KeyMapping, tên trong lang). Bấm G: gửi gói C2S bật/tắt tu luyện (gói Phần 5).
2. Lớp CultivationClientState: đang tu luyện?, danh sách hạt, tim hiện tại/trần, exp/cost, cơ duyên %. Cập nhật từ gói S2C của Phần 5.
3. Nhắc "Nhấn G để tu luyện" khi n >= 1 và chưa tu luyện (nhỏ, phía trên hotbar, ẩn khi đang tu luyện).
4. Khi đang tu luyện: vẽ thanh tiến độ exp tới 0.5 tim kế (exp/cost), dòng "Tim X / trần Y", "Cơ duyên +Z%".
5. Server báo dừng (bị đánh, chạm trần, chết, đổi chiều): xóa trạng thái, hiện lý do.
6. Reset CultivationClientState khi ngắt kết nối và đổi chiều.
KHÔNG làm: vẽ hạt, làm mờ, bấm hạt.
Tiêu chí xong: dùng /linhkhi auto-click, nhấn G bật/tắt, thanh tiến độ tăng đúng, chết/đổi chiều không crash.

## 6B: vẽ hạt khí
1. Vẽ mỗi hạt dạng quả cầu sáng nhỏ trong thế giới, vị trí từ server. Màu: trắng, xanh lá, xanh dương, tím, cam.
   Dùng particle vanilla hoặc render riêng, chọn cách dễ và ổn định nhất, ghi lý do vào comment.
2. Lơ lửng dao động nhẹ (sin), mờ dần 0.5 giây cuối (tuổi thọ 60 tick từ lúc nhận).
3. Hạt cam: sáng hơn, lấp lánh, âm thanh riêng khi xuất hiện.
4. Chỉ vẽ khi đang tu luyện, dọn dẹp khi dừng.
5. Tối đa 30 hạt cùng lúc, không tạo đối tượng mới mỗi khung hình.
KHÔNG làm: bấm hạt, làm mờ.
Tiêu chí xong: mốc 1 thấy hạt trắng và lá, mốc 4 thấy đủ 5 màu, FPS không tụt rõ.

## 6C: bấm hạt bằng ngắm tâm màn hình
1. Đang tu luyện: chuột trái KHÔNG đánh/đào như thường (tìm cách chặn đúng ở 26.3).
2. Mỗi lần chuột trái: tia từ mắt theo hướng nhìn, dài 6 block, cắt quả cầu bán kính 0.4 của từng hạt, lấy hạt gần nhất trúng.
3. Trúng: gửi C2S "bấm hạt id", phát âm thanh + hiệu ứng nổ nhỏ, xóa hạt ở client ngay (server sửa nếu sai).
4. Trượt: không làm gì, không phạt.
5. Tối đa 10 lần bấm/giây phía client.
6. Khóa di chuyển khi tu luyện (vẫn nhìn quanh được). Ghi cách làm vào API_NOTES.md.
Tiêu chí xong: exp tăng đúng màu (trắng 1, lá 2, dương 3, tím 5, cam 8), bấm trượt không tăng, không đào/đánh khi tu luyện, thoát thì trở lại bình thường.

## 6D: làm mờ và hoàn thiện
1. BẢN ĐƠN GIẢN: phủ lớp tối/mờ nhẹ toàn màn hình, tăng dần 0.5 giây khi bật, giảm dần khi tắt.
   Lớp phủ DƯỚI hạt (hạt vẫn sáng rõ). Ẩn HUD thừa, giữ thanh máu và thanh tiến độ.
2. Chỉ khi bản đơn giản ổn mới thử blur thật (post-process shader). Quá phức tạp ở 26.3 thì bỏ qua, ghi TODO.md.
3. Âm thanh nền nhẹ khi tu luyện (âm thanh vanilla, không thêm file).
4. Tắt hiệu ứng khi mở màn hình khác (inventory, menu), bật lại khi đóng nếu vẫn đang tu luyện.
5. Lang tiếng Việt và tiếng Anh cho mọi chữ đã dùng.
Tiêu chí xong: vòng lặp bật tu luyện -> bấm hạt -> thanh tiến độ tăng -> lên tim, không lỗi khi mở inventory, chết, đổi chiều.
