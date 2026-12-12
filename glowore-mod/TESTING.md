# TESTING — số liệu đo trong game

Môi trường: `./gradlew runClient` (Minecraft 26.3, Fabric Loader 0.20.1, Fabric API 0.167.0+26.3), thế giới Creative có bật lệnh.
Quái được triệu hồi với `{NoAI:1b}` và trời tối để số đo không bị nhiễu (cháy nắng, bay đi).
Đọc số bằng `/attribute <sel> minecraft:max_health get` và `/data get entity <sel> Health`.

## Phần 6D — lớp tối, ẩn HUD, âm thanh nền, tắt khi mở màn hình khác (mod 0.2.2)

Server chuyên dụng + client trên Xvfb, người chơi n=4, `spawnPerSecond` tạm 6, tự ngắm `GLOWORE_DEBUG_AUTOAIM=1` (click thật qua tia ngắm). Ảnh chụp từ x11grab.

| Tình huống | Kỳ vọng | Quan sát |
|---|---|---|
| Bấm G bật tu luyện | tối dần viền màn hình, ẩn hotbar/giáp/đói/XP, GIỮ thanh máu, tâm ngắm, chat, HUD tiến độ | đúng (ảnh a_on: không còn hotbar/đói; còn tim + thanh KN) |
| Bấm G tắt | HUD vanilla trở lại | đúng (ảnh a_off: hotbar + đói hiện lại) |
| Mở inventory (E) khi đang tu luyện | hào quang/hạt/lớp tối/âm thanh tắt | đúng (ảnh a_inv: không hào quang, không lỗi) |
| Đóng inventory | tu luyện tiếp tục | đúng (ảnh a_back: hào quang + hạt trở lại, HUD vanilla ẩn lại) |
| Vòng lặp: bật → bấm hạt → thanh KN tăng → lên tim | | Tim 10 → 12 → 12.5; server log "Bấm hạt … +N KN" |
| `/kill @s` khi tu luyện | dừng, không lỗi | log: "kết thúc (died)", màn hình chết bình thường, hồi sinh bật lại được |
| Đổi chiều (`/execute in the_nether`) khi tu luyện | dừng | log: "kết thúc (dimension)" |
| Lỗi/Exception do mod trong log client + server | 0 | 0 (chỉ có lỗi môi trường: authlib offline, OpenGL/OpenAL của Xvfb) |

Unit test: 48/48 (thêm `fadeReachesTargetInConfiguredTime`, `fadeEaseAndVignette`).
Kiểm tra lang: mọi khóa dịch dùng trong code đều có ở `vi_vn` và `en_us`; hai file có cùng tập khóa.

KHÔNG kiểm chứng được: độ to/êm thực tế của âm thanh nền (không có thiết bị âm thanh); blur thật (chưa làm — xem TODO.md).
Đo thời gian tăng 0.5 giây chỉ bằng unit test `fadeStep`, chưa đo bằng khung hình.

## Port hệ thống hạt / thu hấp bùng nổ / âm thanh từ refs/qi-vfx (2026-11-29, mod 0.2.1)

### Đối chiếu logic với bản TypeScript (unit test `QiVfxParityTest`)
Số liệu chuẩn được sinh bằng cách CHẠY chính `qiSystem.ts` bằng Node 22 (không tính tay), sai số cho phép 1e-9:

| Hàm gốc (TS) | Bản Java | Kết quả |
|---|---|---|
| `createSeededRng(12345)` 6 giá trị đầu | `QiVfxMath.SeededRng` | khớp |
| `createBurstFragments` burstId = 1 và 7 (6 mảnh mỗi lần: hướng, tốc độ, kích thước, mảnh sao) | `createBurstFragments` | khớp |
| `stepParticles` nhánh thu hấp: 10 bước dt = 0.05 (tiến trình + vị trí) + bước thứ 11 chạm tay | `absorbPosition`, `ABSORB_RATE` | khớp |
| `computeOrbitPosition` (độ cao lơ lửng) | `bobY` | khớp |
| `QI_TIERS` (cờ đuôi / khúc xạ / lõi sao / nhiệt, màu, bán kính) | `QiTierVisual` | khớp |

Tổng số unit test: 46 (gồm 11 test mới cho `vfx`).

### Âm thanh (phân tích phổ các file ogg đã sinh — `tools/gen_qi_assets.py`)
| Kiểm tra | Kết quả |
|---|---|
| Đỉnh phổ 0–0.25 s của `burst_*` trùng nốt trong `qiAudioSpec.ts` (sai < 3%) | white 587.5 / 1174.9 Hz, green 659.5 / 987.8, blue 783.9 / 1174.9 / 1567.9, purple 440.1 / 659.5 / 880.2 / 1318.2, orange 293.4 / 440.1 / 587.5 / 880.2 / 1174.9 — **đủ cả 5** |
| Sub-bass quét xuống 1.6× → 1× trong 0.18 s | green 177.6 → 137.3 (đích 110), blue 121.8, purple 103.0, orange 82.8 Hz |
| Echo hang động (trễ 0.21 s, hồi tiếp 0.28) | năng lượng `burst_white` tại 0 / 0.21 / 0.42 / 0.63 s = 0.036 / 0.037 / 0.014 / 0.005 |
| Quét bandpass đi lên của `pull_*` | tâm phổ 589 → 731 Hz (white), 511 → 720 Hz (orange) trong 0.25 s đầu |
| Định dạng | 12 file Vorbis mono 44.1 kHz, tất cả được tham chiếu đúng từ `sounds.json`, `ffprobe` đọc được |

**Khác bản gốc (có chủ ý):** (1) âm "kéo" nhân ×3 vì bản gốc chỉ bằng ~1/10 âm "nổ", gần như không nghe trong Minecraft;
(2) mọi âm nhân cùng một hệ số chuẩn hóa đỉnh 0.9 (giữ nguyên độ to tương đối của bản gốc);
(3) **không port** âm nền (gió hang + drone D-A-E) — Minecraft không lặp liên tục âm kiểu WebAudio, và kế hoạch 6D dùng âm vanilla.

### Trong game (dedicated server + client, ảnh chụp / video màn hình)
| Hạng mục | Kết quả |
|---|---|
| Quả cầu sáng theo 5 phẩm chất | thấy lõi + rìa + quầng mềm; tím có sao 4 cánh; cam to, có sao, tàn lửa |
| Thu hấp → nổ (bấm bằng `GLOWORE_DEBUG_AUTOAIM=2`, camera đứng yên, góc thứ ba) | hạt bay xoắn về tay; vòng sốc màu theo phẩm chất nở ra, tia sao, mảnh vỡ lấp lánh; server cộng KN đúng màu |
| Hào quang | 3 dải xoắn (lam→tím, lục→vàng, xanh nhạt) quanh người |
| Log client | không có exception; không cảnh báo thiếu sprite / âm thanh |
| FPS (CPU render, 5 mẫu F3 mỗi trạng thái; n = 4, ≈ 30 hạt + hào quang 132 quad + vụ nổ) | bật 11, 9, 10, 9, 11 (TB 10.0) — tắt 10, 11, 10, 10, 9 (TB 10.0) |

Lỗi tìm ra khi test và đã sửa:
- **Viền cứng quanh quả cầu**: shader particle có `if (color.a < 0.1) discard` → gradient alpha bị cắt. Đổi sang ảnh mã hóa độ mờ trong RGB (alpha = 1) + làm mờ bằng nhân màu (xem API_NOTES.md). Có sẵn biến thể ảnh `_a` mã hóa bằng alpha cho trường hợp lùi về lớp trong suốt.
- **Góc nhìn thứ nhất bị che kín** (tay thu hấp cách mắt 0.55 block, vụ nổ bung ngay trước mặt): mọi quad mờ dần theo khoảng cách tới CAMERA thật (biến mất dưới 0.45 block, hiện đủ từ 1.6), tay dời ra 0.9 block, hệ số kích thước hạt giảm 3.0 → 2.2.
- **Hào quang quá mờ**: độ đục 0.4–0.55 của shader gốc áp lên ống 3D mảnh; nhân thêm ×2.2 và tăng mật độ 22 → 44 hạt mỗi dải.

**Chưa kiểm chứng được:**
- **Nghe âm thanh trong game** (máy test không có thiết bị âm thanh): chỉ kiểm tra file + phổ + log; đã gửi file nghe thử riêng.
- Chuyển động theo thời gian (lơ lửng, xung nhịp, lấp lánh, mờ dần 0.5 giây cuối) — có trong code, nhưng ảnh chụp tĩnh không thể hiện; video 15 fps chỉ cho thấy tổng thể.
- Hạt cam ở mốc 4 khi nhiều hạt cùng lúc trên màn hình thật (GPU thật): chưa thử, pipeline cộng sáng chỉ chạy qua bộ render phần mềm của máy test.

## Phần 6C — bấm hạt bằng tâm ngắm + chuột trái (2026-11-29, mod 0.2.0)

Dedicated server + client. Tia từ mắt dài 6 block, quả cầu va chạm bán kính 0.4, tối đa 10 lần bấm/giây phía client.

### Màu → kinh nghiệm (server bật `debugLogClicks`, client chạy với `GLOWORE_DEBUG_AUTOAIM=1`)
Chế độ tự ngắm chỉ đặt góc nhìn rồi gọi đúng `QiClickHandler.clickFromCrosshair` như chuột thật; cứ 4 lần thì 1 lần nhắm lên trời.
n = 4, 45 giây.

| Màu | KN mỗi lần (log server) | Số lần |
|---|---|---|
| trắng | 1 | 11 |
| xanh lá | 2 | 13 |
| xanh dương | 3 | 14 |
| tím | 5 | 3 |
| cam | 8 | 3 |

- 44/44 lần nhắm vào hạt: trúng; 28/28 lần nhắm lên trời: trượt (không gửi gói nào).
- Server: 44 hạt sinh, bấm 44, bỏ qua 0, **+118 KN** = tổng theo màu (11 + 26 + 42 + 15 + 24); tu vi 0 → 1 HP, dư 10 KN (118 = 108 + 10).

### Chuột / phím thật (xdotool, tắt tự ngắm), n = 1, survival
| Thao tác | Kết quả |
|---|---|
| Đang tu luyện, nhìn xuống, **giữ chuột trái 4 giây** vào khối kính dưới chân | kính **còn nguyên** (không đào) |
| Đang tu luyện, **giữ W 2 giây** | vị trí không đổi (4.5, 114.0, 5.5) — khóa di chuyển |
| Đang tu luyện, nhìn lên trời, bấm chuột trái 6 lần | bấm hợp lệ: 0, **+0 KN** |
| Nhấn G dừng, giữ W 1.5 giây | đi được (z 5.5 → 12.9) |
| Đã dừng, giữ chuột trái vào kính | kính **vỡ** (console: ô (4,113,5) = air, ô bên cạnh vẫn là kính) → đào lại bình thường |
| Log client | không có exception |

Unit test: `QiMathTest.raySphereHitsAndMisses` (trúng / lệch 0.39 vẫn trúng / lệch 0.41 trượt / phía sau / quá 6 block).
Chưa thử trong game: đánh thực thể khi tu luyện (cùng đường `startAttack` đã chặn), đếm trực tiếp giới hạn 10 lần/giây.

## Phần 6B — vẽ hạt khí (2026-11-29, mod 0.1.9)

Cách vẽ: mỗi hạt khí = 1 `QiOrbParticle` (lõi, ảnh `flash`) + 1 quầng mờ (ảnh `flash`, to hơn, trong suốt hơn), hạt cam thêm
1 ngôi sao `glow` lấp lánh; đưa thẳng vào `ParticleEngine`. Lý do chọn ghi trong comment của `QiOrbParticle`.
Dedicated server + client, ban đêm, góc nhìn thứ ba, bệ kính trên không.

| Bước | Kết quả |
|---|---|
| n = 1, nhấn G | thấy quả cầu sáng **trắng** và **xanh lá** quanh người (lõi sáng + quầng màu) |
| n = 4, `spawnPerSecond` tạm = 12 (chỉ trong config server test, để có ≈36 hạt sống cùng lúc) | thấy đủ **trắng, xanh lá, xanh dương, tím, cam**; hạt cam to hơn, có sao lấp lánh |
| FPS (máy test render bằng CPU, 5 mẫu F3) | đang tu luyện ≈30 hạt: 10, 10, 8, 8, 9 (TB 9.0) — đã dừng: 9, 9, 10, 10, 11 (TB 9.8) → chênh ≈8%, trong mức dao động |
| Nhấn G dừng | mọi quả cầu biến mất ngay |
| Log client | không có exception |

Đã sửa khi test:
- **Client bị ngắt kết nối ("Lỗi giao thức mạng")** khi hạt đầu tiên tới: `getAtlasOrThrow(TextureAtlas.LOCATION_PARTICLES)`
  ném `Invalid atlas id` trong bộ xử lý gói tin. Đúng là `AtlasIds.PARTICLES`. Thêm try/catch: lỗi hiển thị chỉ ghi log một lần,
  không bao giờ làm rớt kết nối.
- Ảnh `glow` có hình dấu cộng/ngôi sao, không giống quả cầu → đổi lõi + quầng sang `flash` (chấm tròn mờ dần ra rìa).

Chưa kiểm chứng bằng mắt / tai:
- Dao động sin và mờ dần 0.5 giây cuối — có trong code (`QiOrbParticle.tick`), ảnh chụp tĩnh không thể hiện được.
- Âm thanh hạt cam (`AMETHYST_BLOCK_RESONATE`) — máy test không có thiết bị âm thanh.
- Giới hạn 30 hạt — logic trong `CultivationClientState.onSpawn` (bỏ hạt cũ nhất), chưa đếm trực tiếp trong game.

## Phần 6A — phím G, trạng thái client, HUD tiến độ (2026-11-29, mod 0.1.8)

Dedicated server + client (game tiếng Việt), n = 1, `/linhkhi auto-click on`. Tiêu chí: auto-click, nhấn G bật/tắt,
thanh tiến độ tăng đúng, chết / đổi chiều không crash.

| Bước | Kết quả |
|---|---|
| Vào game, n = 1, chưa tu luyện | dòng nhỏ "Nhấn G để tu luyện" phía trên thanh máu (có nền tối mờ) |
| Nhấn **G** | server: "Bắt đầu tu luyện..."; HUD: "Tim 10 / trần 20   Cơ duyên +0%", thanh "x / 108 KN → +½ tim"; lời nhắc ẩn |
| 20 giây auto-click | HUD "22 / 108 KN", thanh ≈ 1/5 — khớp server "+22 KN" |
| Nhấn **G** lần nữa | dừng; HUD hiện lý do "Đã dừng tu luyện." 3 giây, rồi lại "Nhấn G để tu luyện" |
| Đang tu luyện → `/kill @s` → Hồi sinh | không crash; HUD về lời nhắc |
| Đang tu luyện → dịch chuyển sang Nether | server "Đổi chiều không gian — dừng tu luyện."; client reset; ở Nether nhấn G bật lại được, HUD "Tim 10 / trần 20", "23 / 108 KN" |
| Đang tu luyện ở Nether → về Overworld | dừng đúng lý do, không crash |
| Log client | không có exception |

Lỗi tìm ra khi test và đã sửa:
- **Trùng phím G**: `options.txt` của bản cũ đã lưu G cho "đánh dấu đồ giữ khi chết" (mã `key.glowore.mark_kept`) → nhấn G vừa
  bật tu luyện vừa bỏ chọn đồ. Đổi mã phím thành `key.glowore.mark_kept_item` (mặc định **H**) để phím đã lưu cũ không còn áp dụng.
- **Mất lời nhắc sau khi đổi chiều**: `ClientLevelEvents.AFTER_CLIENT_LEVEL_CHANGE` chạy SAU khi gói `menu_data` mới đã tới, reset xóa
  mất dữ liệu. Giờ đổi chiều chỉ reset phiên tu luyện (đang tu luyện?, hạt), giữ ảnh chụp mốc/tim và xin server gửi lại.
- Chữ HUD khó đọc trên nền tuyết → thêm nền tối mờ.

## Hiệu ứng hạt khí phía client + QiMath tối ưu (2026-11-29, mod 0.1.7)

Code do người dùng viết (`QiMath` tính sẵn bảng trọng số, `ClientQiEffects`), đã chỉnh cho 26.3 và giữ hành vi cũ.
Dedicated server + client, n = 4, góc nhìn thứ ba, bệ kính trên không.

| Thao tác | Kết quả |
|---|---|
| Bắt đầu tu luyện | vòng hạt xanh nhạt bốc lên quanh chân + tiếng beacon |
| Đang tu luyện | hạt cam / tím lơ lửng quanh người (vẽ lại mỗi 4 tick suốt 3 giây sống), tia END_ROD trắng; hào quang xanh quay quanh người |
| `/damage @s 1` | khói POOF quanh người, hạt biến mất; server gửi lý do `damaged` → tiếng kính vỡ |
| Log client | không có lỗi |
| Unit test | 35/35 (thêm: bảng tự dựng lại khi config đổi; n=0 không ra hạt) |

Chưa thử được: hiệu ứng **bấm trúng hạt** (`onParticleClick`) — chưa có thao tác chuột nào gọi `ClientQiState.click(id)`
(phần bấm hạt làm ở phần sau). `/linhkhi auto-click` bấm phía server nên client không hiện hiệu ứng này.

## Menu hologram (2026-11-29, mod 0.1.6)

Dedicated server + client, game tiếng Việt, cửa sổ 854×480 (GUI 427×240).

| Thao tác | Kết quả |
|---|---|
| Bấm **K** | logo ⚡ LINH KHÍ, vòng sáng + "MỐC LINH KHÍ: 2/4" (gạch chân xanh lá), khung Nhiệm vụ lên mốc / Chỉ số, nền lưới |
| Rê chuột vào hàng nhiệm vụ | hàng có khung sáng |
| Bấm hàng "Hoàn thành raid pháo đài Nether" | 3/4, hàng chuyển xanh lá ✔ |
| **+1000 KN** (tu vi 20 HP, 30 KN, n=3) | Tim 24.5 / 80, 40 / 110 KN |
| **BẮT ĐẦU TU LUYỆN** | nút → "DỪNG TU LUYỆN", hiện "◆ Đang tu luyện" |
| Bấm **[1]** | 1/4, Tim 20 / 20, thanh KN đỏ "chạm trần"; nút đang chọn mờ đi |

Đã sửa sau lần chụp đầu: vòng sáng đè chữ "MỐC"; chat phía sau lộ qua nền.

## Phần 5 — Hạt khí, logic server (2026-11-29, mod 0.1.6)

Dedicated server (`runServer`, peaceful) + 1 client kết nối `localhost`. Số liệu đọc từ log server (`Tu luyện ...`).

### Điều kiện bắt đầu / thoát
| Tình huống | Kết quả |
|---|---|
| n=0, bắt đầu | "Cần đạt ít nhất 1 mốc linh khí để tu luyện." — không bắt đầu |
| n=1, extraHp=20 (chạm trần 20 tim), bắt đầu | "Đã đạt giới hạn của mốc hiện tại" — không bắt đầu |
| n=1, extraHp=0, bắt đầu | bắt đầu; 1 hạt/giây (11.5 giây → 11 hạt) |
| `/damage @s 1` | "Bị sát thương — dừng tu luyện." |
| dịch chuyển sang Nether | "Đổi chiều không gian — dừng tu luyện." |
| `/kill @s` | "Đã chết — dừng tu luyện." |
| `/linhkhi tuluyen dung` (rồi gọi lại lần nữa) | "Đã dừng tu luyện." / "Bạn chưa tu luyện." |
| tắt client khi đang tu luyện | log server: "kết thúc (disconnect)"; kinh nghiệm dở (5) giữ nguyên |

### Đo tốc độ: `/linhkhi auto-click on`, n=1, từ 10 tim (extraHp 0, exp 0)
Kỳ vọng: 0.8 × 1 + 0.2 × 2 = **1.2 KN/giây**; 20 bước × 108 KN = 2160 KN → **1800 giây (30 phút)**, cho phép lệch 10% (1620–1980 giây).

| Lượt | Cách chạy | Thời gian tới 20 tim (giây game) | Thời gian thực | Hạt sinh / bấm / bỏ qua | KN | KN/giây |
|---|---|---|---|---|---|---|
| 1 | `/tick sprint` | 1828.5 (30.5 phút) | 100.0 s | 1828 / 1828 / 0 | 2160 | 1.1813 |
| 2 | `/tick sprint` | 1794.5 (29.9 phút) | 101.2 s | 1794 / 1794 / 0 | 2160 | 1.2037 |
| 3 | `/tick sprint` | 1787.5 (29.8 phút) | 96.8 s | 1787 / 1787 / 0 | 2160 | 1.2084 |
| 4 | **thời gian thực** (20 TPS) | 1804.5 (30.1 phút) | **1804.5 s (30.1 phút)** | 1804 / 1804 / 0 | 2160 | 1.1970 |
| **TB** | | **1803.75 (30.1 phút, lệch +0.2%)** | | | | **1.198** |

`/tick sprint` chỉ chạy nhanh đồng hồ game; logic tính theo tick nên số đo theo giây game giữ nguyên ý nghĩa.

Unit test `QiMathTest`: bộ tích lũy 1.5 → 1,2,1,2…; tỉ lệ màu n=1 ≈ 80/20 (100 000 lần); giới hạn 20 gói/giây;
mô phỏng 100% trúng ở n=1 → 20 tim sau 1800 ± 180 giây.

## Phần 4 — Vạn Kiếp Luân Hồi (2026-11-29, mod 0.1.5)

Thế giới đơn, game tiếng Việt, n = 2 (trần 50 tim), Survival, Hòa bình + ban ngày (để quái không làm nhiễu).

| Bước | Kỳ vọng | Đo được |
|---|---|---|
| Vào thế giới khi chưa chọn | hiện màn hình chọn 50/75/100%, Esc không đóng, không đi được | đúng |
| Bấm "Mất 50% tu vi" | chat: "Vạn Kiếp Luân Hồi: mỗi lần chết mất 50% tu vi (đã khóa)." | đúng; menu hiện "50% (đã khóa)" |
| `/linhkhi tuvi dat 40 30`, cầm kiếm (Sắc bén V, Không thể phá vỡ III, tên "Kiem Thu") ở ô 1, bấm **G** | "Đã chọn giữ: Kiem Thu"; menu "Giữ khi chết: Kiem Thu (ô 1)"; máu tối đa 60 | đúng / 60.0 |
| `/kill @s` → Hồi sinh | extraHp 40 → **20**, KN 30 → 15, máu tối đa 40 | +20 HP, 15 KN, 40.0 |
| | kiếm về lại ô 1, giữ nguyên enchant + tên | `{enchantments: {sharpness: 5, unbreaking: 3}, custom_name: "Kiem Thu"}`, Slot 0 |
| | đất ×32, phôi sắt ×10 rơi ra đất | có 2 thực thể vật phẩm đúng số lượng |
| | thông báo | "Đã giữ lại: Kiem Thu", "Mất 10 tim và 15 kinh nghiệm tu vi" |
| Chết lần 2, không bấm G lại | vẫn giữ theo vị trí ô; 20 → 10 | kiếm giữ lại; "Mất 5 tim và 8 kinh nghiệm tu vi" |
| Tay trống (ô 5) bấm **G**, chết lần 3 | bỏ chọn; kiếm rơi; 10 → 5 | túi trống; "Mất 2.5 tim và 4 kinh nghiệm tu vi" |
| Tắt game khi đang ở màn hình chết, vào lại, Hồi sinh | món đồ chờ trả không mất | "Đã giữ lại: Bóng tuyết" (lưu trong dữ liệu người chơi) |
| Dedicated server (`runServer`) khởi động | không crash | "Linh khí loaded", "Done (4.082s)!" |

### Trên dedicated server (người dùng đã đồng ý EULA cho server test; `runServer` + client kết nối `localhost`)
Server: `online-mode=false`, `difficulty=peaceful`, tắt whitelist, `op` người chơi từ console.

| Bước | Kết quả |
|---|---|
| Client vào server lần đầu | hiện màn hình chọn Vạn Kiếp Luân Hồi |
| Console `kill @a` khi chưa chọn | không có thông báo chết — người chơi không bị giết |
| Chọn 50%, n=2, `tuvi dat 40 30`, kiếm ở ô 1 + **G**, `/kill @s`, Hồi sinh | +20 HP / 15 KN, máu tối đa 60 → 40, kiếm về ô 1 giữ Sắc bén V + Không thể phá vỡ III + tên; đất ×32, phôi sắt ×10 rơi; "Mất 10 tim và 15 kinh nghiệm tu vi" |
| `stop` | server tắt bình thường, không lỗi |

### Thứ tự sự kiện trong 26.3 (đã kiểm tra)
1. `LivingEntity.hurtServer` → Fabric `ALLOW_DEATH` (trước vật tổ — không dùng để lấy đồ).
2. `ServerPlayer.die` → `dropAllDeathLoot` → `Player.dropEquipment` (mixin HEAD: lấy món đồ giữ lại) → `Inventory.dropAll`.
3. Cuối `ServerPlayer.die` → Fabric `AFTER_DEATH` (trừ tu vi).
4. `PlayerList.respawn` → `restoreFrom` → `COPY_FROM` → `AFTER_RESPAWN`.
   **Lưu ý:** attachment `copyOnDeath` của Fabric được sao chép SAU cả `COPY_FROM` và `AFTER_RESPAWN` (log: tại `AFTER_RESPAWN`
   người chơi mới vẫn mang giá trị mặc định). Vì vậy mod tự sao chép tu vi và món đồ chờ trả ở `COPY_FROM`.

## Phần 2 — Trần tim + tu luyện (2026-11-29, mod 0.1.4)

Survival, tu vi bắt đầu từ 0. Kinh nghiệm cộng bằng nút **+1000 KN** trong menu (tạm, trước khi có hạt khí).
Đọc số bằng menu, `/attribute @s minecraft:max_health get`, `/data get entity @s Health`.

| Bước | Kỳ vọng | Đo được |
|---|---|---|
| n=3, tu vi 0 | Tim 10 / 80, 0/108 KN | đúng |
| n=1, +1000 KN | 1000 = 9×108 + 28 → +9 HP: Tim 14.5 / 20, 28/108 | 14.5 / 20, 28/108 |
| n=1, +1000 KN ×2 nữa | chạm trần 20 / 20, KN giữ đầy 110/110 (đoạn 20–50 tim), chữ đỏ "chạm trần" | đúng |
| Đặt n=2 | tự đột phá 1 bước: Tim 20.5 / 50, 0/110 | 20.5 / 50, 0/110 |
| Máu tối đa / máu hiện tại | 20 + 21 = 41 / 41 | 41.0 / 41.0 |
| Save & Quit rồi vào lại | vẫn 41 / 41 (không bị kẹp về 20) | 41.0 / 41.0 |
| `/kill @s` → Hồi sinh | 41, đầy máu (tu vi giữ nguyên; trừ tu vi khi chết thuộc phần Luân Hồi) | 41.0 / 41.0 |
| Đặt n=0 | trần 10 tim → 20 / 20 | 20.0 / 20.0 |
| Đặt n=4 | tu vi không mất, trả lại 41 | 41.0 |

Unit test (`CultivationMathTest`): trần theo n (0/20/80/140/380 HP cộng thêm), 108 KN cho bước đầu, đột phá khi trần nâng,
ranh giới đoạn tim, tổng KN từ 10 lên 200 tim = 20×108 + 60×110 + 60×168 + 240×70 = 35 520.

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
