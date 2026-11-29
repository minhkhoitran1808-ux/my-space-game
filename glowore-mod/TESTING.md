# TESTING — số liệu đo trong game

Môi trường: `./gradlew runClient` (Minecraft 26.3, Fabric Loader 0.20.1, Fabric API 0.167.0+26.3), thế giới Creative có bật lệnh.
Quái được triệu hồi với `{NoAI:1b}` và trời tối để số đo không bị nhiễu (cháy nắng, bay đi).
Đọc số bằng `/attribute <sel> minecraft:max_health get` và `/data get entity <sel> Health`.

## Menu Linh Khí (2026-11-29, mod 0.1.3)

Game để tiếng Việt, thế giới Creative bật lệnh, n = 3, tu vi +37 HP / 55 exp.

| Thao tác | Kết quả |
|---|---|
| Bấm **K** | menu mở, hiện 3/4, ✔ 3 mốc đầu, ✘ Giết Warden, "Tu vi: +37 HP (+18.5 tim), 55 kinh nghiệm dở", nút "3" bị mờ |
| Bấm **Đạt** cạnh "Giết Warden" | 4/4, chat: "✦ Linh khí thức tỉnh! Đạt mốc: Giết Warden (4/4)", nút đổi thành **Bỏ** |
| Bấm **1** ở "Đặt nhanh số mốc" | 1/4, thu hồi lần lượt Warden → raid → Wither, nút "1" bị mờ |
| Bấm **Xóa tu vi về 0** | "Tu vi: +0 HP (+0 tim), 0 kinh nghiệm dở" |
| Màn hình nhỏ (cửa sổ 854×480) | không có nút chồng lên nhau |

Chưa thử: người chơi không có quyền op trên server nhiều người (menu chỉ hiện thông tin + dòng "Cần quyền op...").

## Phần 3 — Quái mạnh lên theo mốc (2026-11-29, mod 0.1.2)

| Bước | Lệnh | Kỳ vọng | Đo được |
|---|---|---|---|
| 1 | `/linhkhi milestone set 0`, `/summon zombie` (z0) | max 20 | 20.0 |
| 2 | n=0, `/summon ender_dragon` (d0) | max 200, máu 200 | 200.0 / 200.0 |
| 3 | `/linhkhi milestone set 1` → z0 được quét lại | 30 | 30.0 (log: "tăng sức mạnh cho 2 quái phụ đang tải") |
| 4 | n=1, `/summon zombie` (z1) | max 30, máu 30, sát thương 3×1.5 | 30.0 / 30.0 / 4.5 |
| 5 | n=1, rồng d0 (spawn lúc n=0) | giữ 200 | 200.0 |
| 6 | `/linhkhi milestone set 3`, `/summon ender_dragon` (d3) | 200×2.5 = 500 | 500.0 / 500.0 |
| 7 | n=3, rồng d0 cũ | giữ 200 | 200.0 |
| 8 | n=3, `/summon wither` (w3) | 300×2.5 = 750 | 750.0 / 750.0 |
| 9 | n=3, `/summon warden` (wa3) | 500×2.5 = 1250 | **1024.0** (trần thuộc tính máu của vanilla, xem dưới) |

### Không áp lặp
| Tình huống | Kỳ vọng | Đo được |
|---|---|---|
| Save & Quit rồi vào lại thế giới | z0 30, z1 30 (sát thương 4.5), d0 200, d3 500, w3 750, wa3 1024 | đúng như kỳ vọng, không nhân đôi |
| Dịch chuyển xa 3000 block (chunk dỡ) rồi quay về, zombie `PersistenceRequired` | max 30 (không 45) | 30.0 |

Ghi chú: zombie triệu hồi không có `PersistenceRequired` bị vanilla xoá khi người chơi đi xa hơn 128 block — hành vi gốc, không phải lỗi.

### Giới hạn đã biết
- **Trần 1024 máu**: thuộc tính `max_health` của vanilla tối đa 1024. Warden (500) ở n≥3 lẽ ra 1250 nhưng bị kẹp về 1024.
- **Sát thương tầm xa**: modifier trên `attack_damage` chỉ tăng đòn cận chiến. Mũi tên, cầu lửa Ghast, nổ Creeper, hơi thở Rồng chưa được nhân.
- Wither dựng bằng đầu lâu + cát linh hồn chưa thử trực tiếp (đi qua cùng sự kiện ENTITY_LOAD như `/summon`; code giữ tỉ lệ máu trong lúc Wither nạp).

## Phần 1 — Mốc linh khí (mod 0.1.1)
| Tình huống | Kết quả |
|---|---|
| `/linhkhi moc them ender_dragon` | đạt 1/4, có thông báo |
| 3 Wither chết bằng `/kill` | không tính mốc |
| 3 Wither chết bằng đòn người chơi (`damage ... by @p`) cùng lúc | đạt `wither_trio` (2/4) |
| Save & Quit rồi vào lại | vẫn 2/4, tu vi +37 HP / 55 exp |
