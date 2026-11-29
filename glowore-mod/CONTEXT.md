# MOD LINH KHÍ — CONTEXT (đọc trước khi làm bất kỳ phần nào)

Nền tảng: Fabric, Minecraft 26.3, JDK 25, mod id `glowore` (giữ mod glow ore sẵn có), package com.example.glowore.
Ngôn ngữ giao diện/thông báo: tiếng Việt. Toàn bộ số liệu nằm trong config, KHÔNG hardcode.

> Ghi chú phiên bản: bản gốc ghi Minecraft 1.21.4 / JDK 21, đã đổi sang 26.3 / JDK 25 theo yêu cầu.
> Từ 26.x Minecraft không còn obfuscate → không dùng Yarn, code dùng tên Mojang (vd. `Identifier`, `ServerPlayer`).

## Mốc linh khí (lưu theo thế giới, không cần thứ tự)
 1. Giết Ender Dragon   2. Giết 3 Wither trong 10 giây   3. Hoàn thành raid pháo đài Nether   4. Giết Warden
 n = số mốc đã đạt (0..4). n = 0: Minecraft thường.

## Tim (đơn vị nội bộ: HP, 1 tim = 2 HP, 1 bước tu luyện = +1 HP = 0.5 tim)
 Trần tim theo n:      n0=10 tim | n1=20 | n2=50 | n3=80 | n4=200
 Kinh nghiệm cho mỗi +1 HP, tính theo đoạn tim hiện tại của người chơi:
   [10,20) tim = 108 | [20,50) = 110 | [50,80) = 168 | [80,200) = 70
 Người chơi lưu: extraHp (HP tu luyện thêm, 0..380), exp (kinh nghiệm dở).

## Hạt khí (chỉ từ n >= 1)
 1 hạt/giây (nhân thêm cơ duyên), sống 3 giây, bấm đúng mới nhận, bấm trượt không trừ.
 Kinh nghiệm theo màu: trắng 1 | xanh lá 2 | xanh dương 3 | tím 5 | cam 8
 Tỉ lệ màu (trắng/lá/dương/tím/cam): n1=80/20/0/0/0 | n2=50/35/15/0/0 | n3=30/30/25/15/0 | n4=20/30/25/15/10

## Quái
 Quái phụ (mọi quái thù địch trừ 4 boss mốc, gồm Elder Guardian, Raid captain): x1.5 máu và sát thương từ n >= 1.
 Boss mốc: Ender Dragon, Wither, Warden, Đại Ngục Hộ Vệ. Hệ số theo n lúc boss xuất hiện: n0=1.0 | n1=1.4 | n2=2.0 | n>=3=2.5 (tối đa 2.5).

## Vạn Kiếp Luân Hồi (tên tạm)
 Chết vô hạn lần, hồi sinh bình thường (giường hoạt động như cũ).
 Khi mới vào thế giới chọn mức mất tu vi 50% / 75% / 100% (extraHp và exp), khóa sau khi chọn.
 Giữ 1 món đồ khi chết (người chơi chọn trước, giữ enchant).

## Cơ duyên (tăng số hạt/giây)
 Quặng vàng, kim cương, cụm thạch anh tím TỰ NHIÊN trong 6 block: +25%/cái, tối đa 4 cái.
 Mỗi quặng chịu 300 giây tu luyện cộng dồn rồi biến mất. Hang thạch anh tím: +50% cố định. Tổng tối đa +100%.
 Cụm thạch anh tím mọc lại phải chờ 30 phút mới dùng được.

## Raid pháo đài / Đại Ngục Hộ Vệ / Phù phép Đoạn Mệnh: xem phần tương ứng.

=== BỔ SUNG CONTEXT (thêm vào cuối CONTEXT.md) ===
## Phần 6 (client)
- Client code chỉ ở source set client; server không tham chiếu lớp client.
- Bấm hạt: ngắm bằng tâm màn hình + chuột trái (tia cắt quả cầu hạt). Con trỏ tự do để sau.
- Làm mờ: bản đơn giản (lớp tối phủ màn hình). Blur shader chỉ thử khi mọi thứ khác xong.
- Tên và cấu trúc gói mạng lấy từ code Phần 5.
