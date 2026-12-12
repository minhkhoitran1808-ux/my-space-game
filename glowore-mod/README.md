# Linh Khí (mod id `glowore`)

Mod Fabric cho **Minecraft 26.3**. Thiết kế đầy đủ: xem [CONTEXT.md](CONTEXT.md).

## Phiên bản

| Thành phần | Phiên bản |
|---|---|
| Minecraft | 26.3 (không obfuscate → không có Yarn/mappings, code dùng tên Mojang) |
| Java | 25 (bắt buộc với 26.3) |
| Fabric Loader | 0.20.1 |
| Fabric API | 0.167.0+26.3 |
| Fabric Loom | 1.19.6 (plugin `net.fabricmc.fabric-loom`) |
| Gradle (wrapper) | 9.8.2 |

## Lệnh

```bash
./gradlew build       # build + chạy unit test của config
./gradlew runClient   # mở game có mod
```

Lần chạy đầu sẽ tự tạo `run/config/glowore.json` với mọi hằng số gameplay.

## Menu Linh Khí (phím **K**)

Bấm **K** trong game để mở menu (đổi phím trong *Options → Controls → Linh Khí*).
- Ai cũng xem được: số mốc n/4, từng mốc ✔/✘, tu vi (HP tu luyện, kinh nghiệm dở, mức mất tu vi khi chết).
- Tim hiện tại / trần tim theo n, thanh kinh nghiệm tới +½ tim (đỏ khi chạm trần).
- Người có quyền (op, hoặc thế giới đơn bật *Allow Commands*): nút **Đạt/Bỏ** từng mốc, **Đặt nhanh số mốc 0–4**, **Xóa tu vi**, **+100 / +1000 KN** (test).
  Server kiểm tra quyền cho từng thao tác; menu tự cập nhật khi mốc thay đổi.

## Tu luyện bằng hạt khí (server là nguồn sự thật)

- Bắt đầu / dừng: phím **G**, nút trong menu (K), lệnh `/linhkhi tuluyen batdau|dung`, hoặc gói `qi_start` / `qi_stop`. Cần n ≥ 1 và chưa chạm trần tim của n
  (chạm trần → "Đã đạt giới hạn của mốc hiện tại").
- Mỗi 20 tick server sinh `spawnPerSecond × (1 + cơ duyên)` hạt (bộ tích lũy phần lẻ: 1.5 → xen kẽ 1 và 2),
  vị trí ngẫu nhiên trong khối cầu bán kính `spawnRadius` (2.5) quanh người, màu theo bảng tỉ lệ của n, sống 60 tick.
  Gói `qi_spawn` chỉ gửi cho đúng người đó. Cơ duyên: `FortuneService.getBonus` (tạm = 0, Phần 7).
- Client gửi `qi_click(id)`; server kiểm tra hạt thuộc phiên của người đó, chưa hết hạn, chưa bị bấm, tối đa
  `maxClicksPerSecond` (20) gói/giây. Hợp lệ → +KN theo màu; không hợp lệ → bỏ qua, không phạt.
- Thoát: bị sát thương, dừng, chết, đổi chiều, rời game, chạm trần. Kinh nghiệm dở giữ nguyên, hạt còn sống bị xóa.
- Log server: tốc độ KN/giây trung bình mỗi `rateLogIntervalSeconds` (60) và lúc dừng.
- HUD (6A): "Nhấn G để tu luyện" khi n ≥ 1; khi tu luyện hiện tim / trần, cơ duyên %, thanh KN tới +½ tim; lý do dừng 3 giây.
- Vẽ hạt (6B): quả cầu sáng theo màu (lõi + quầng, hạt cam lấp lánh), lơ lửng, mờ dần 0.5 giây cuối, tối đa 30 hạt.
- Bấm hạt (6C): nhìn vào hạt bằng tâm màn hình + chuột trái (tia 6 block, quả cầu 0.4). Khi tu luyện: không đánh/đào,
  không di chuyển được (vẫn nhìn quanh). Debug: biến môi trường `GLOWORE_DEBUG_AUTOAIM=1` cho client tự ngắm;
  config `qiParticles.debugLogClicks` để server ghi từng lần bấm.
- Lớp tối (6D): viền màn hình tối dần trong 0.5 giây khi bật, giảm dần khi tắt; ẩn hotbar/giáp/đói/XP/hiệu ứng/bảng điểm/boss bar, giữ thanh máu + HUD tiến độ;
  âm thanh nền nhẹ (vanilla); mở màn hình khác (inventory, menu) thì tắt hết hiệu ứng, đóng lại thì tiếp tục. Config `qiParticles.dim*`, `hideExtraHud`, `ambientSoundVolume`.
  Blur thật chưa làm — xem TODO.md. Tên API client: API_NOTES.md.

## Hạt khí, thu hấp bùng nổ, âm thanh (port từ app AI Studio)

Nguồn tham chiếu: `refs/qi-vfx/` (bản sao chỉ-đọc của repo `minhkhoitran1808-ux/mod`, commit `4cc0828`; xem refs/qi-vfx/README.md).
- **Hạt**: mỗi hạt = quả cầu sáng nhiều lớp (lõi, rìa, quầng; hạt tím/cam có lõi sao 4 cánh; hạt cam có tàn lửa bay lên và nhiễu nhiệt),
  vẽ bằng particle cộng sáng tự dựng (`client/qi/QiRenderLayers`, cần `glowore.classtweaker`).
- **Thu hấp bùng nổ**: bấm trúng → hạt bay xoắn ốc về "bàn tay" (đuôi 4 hạt, co dần), rồi nổ: vòng sốc nở ra + tia sao + 26 mảnh vỡ
  (6 mảnh sao). Toán thuần ở `vfx/QiVfxMath`, có unit test đối chiếu với bản TS.
- **Hào quang**: 3 dải xoắn ốc quanh người khi tu luyện (shader dải ruy-băng).
- **Âm thanh**: 12 sự kiện `glowore:qi.pull.<màu>`, `qi.burst.<màu>`, `qi.shift.start/stop` — ogg dựng lại từ thông số WebAudio.
- Ảnh và âm thanh được sinh bằng `python3 tools/gen_qi_assets.py` (cần numpy, Pillow, ffmpeg); kết quả đã commit trong `src/client/resources`.
- Debug: `GLOWORE_DEBUG_AUTOAIM=1` (tự ngắm + bấm), `=2` (bấm hạt đầu tiên, camera đứng yên — để quay video).

## Vạn Kiếp Luân Hồi

Tên hệ thống nằm trong lang (`glowore.reincarnation.name`), đổi ở `vi_vn.json` / `en_us.json`.
- Lần đầu vào thế giới: màn hình bắt buộc chọn mất **50 / 75 / 100%** tu vi khi chết (danh sách trong config
  `reincarnation.lossPercentOptions`). Chọn xong bị khóa. Chưa chọn thì không nhận sát thương.
- Phím **H** (đổi được trong Controls; trước bản 0.1.8 là G): cầm món đồ rồi bấm để đánh dấu giữ khi chết; tay trống bấm để bỏ chọn.
  Đánh dấu theo vị trí ô; nếu ô trống lúc chết/hồi sinh thì tự bỏ chọn.
- Khi chết: món đồ đánh dấu được lấy ra trước khi vanilla rơi đồ và trả lại khi hồi sinh (giữ nguyên enchant, tên...);
  đồ còn lại rơi như vanilla. `extraHp` và kinh nghiệm còn `floor(x × (1 − p))`. Hồi sinh như vanilla (giường / điểm spawn).
- `keepInventory = true`: vanilla giữ hết đồ, mod chỉ trừ tu vi.

## Lệnh test trong game

Cần bật *Allow Commands* khi tạo thế giới (hoặc op).

| Lệnh | Quyền | Tác dụng |
|---|---|---|
| `/linhkhi` | mọi người | số mốc n/4, từng mốc ✔/✘, tu vi của bạn |
| `/linhkhi moc them <moc>` | op | cấp mốc (`ender_dragon`, `wither_trio`, `fortress_raid`, `warden`) |
| `/linhkhi moc xoa <moc>` | op | thu hồi mốc |
| `/linhkhi milestone set <0..4>` | op | đặt nhanh số mốc n (đạt n mốc đầu, thu hồi phần còn lại) |
| `/linhkhi tuvi dat <extraHp> <exp>` | op | đặt tu vi của bản thân (test lưu dữ liệu) |
| `/linhkhi tuvi exp <số>` | op | cộng kinh nghiệm (đột phá nếu đủ) |
| `/linhkhi tuluyen batdau\|dung\|thongke` | mọi người | bắt đầu / dừng tu luyện, xem thống kê phiên |
| `/linhkhi auto-click [on\|off]` | op | debug: server tự bấm trúng 100% hạt (đi qua đúng đường kiểm tra) |
| `/linhkhi penalty set <50\|75\|100> [người chơi]` | op | sửa mức mất tu vi (kể cả khi đã khóa) |

Mốc tự động: giết Ender Dragon / Warden, giết 3 Wither trong 10 giây — **phải do người chơi (hoặc thú nuôi của họ) giết**
(`milestones.requirePlayerKill` trong config). Mốc `fortress_raid` hiện chỉ cấp được bằng lệnh (chờ phần Raid).

Dữ liệu: mốc lưu theo thế giới (`saves/<thế giới>/data/glowore/linh_khi.dat`), tu vi lưu theo người chơi (Fabric attachment).

Số liệu test trong game: xem [TESTING.md](TESTING.md).

## Cấu trúc

```
src/main/java/com/example/glowore/
  GlowOreMod.java   entrypoint chung (ModInitializer)
  config/           LinhKhiConfig — đọc/ghi config/glowore.json
  core/             Milestone, LinhKhiWorldData, PlayerCultivation, MilestoneService/Tracker
  command/          /linhkhi
  cultivation/      CultivationMath (trần tim, bảng KN), PlayerHealth (modifier máu), CultivationService
  monster/          MobScaling, MinorScaling (x1.5 từ n>=1), BossScaling (chốt hệ số theo n lúc xuất hiện)
  raid/             raid pháo đài, Đại Ngục Hộ Vệ
  enchant/          phù phép
  network/          MenuPayloads, MenuNetworking, ReincarnationPayloads
  reincarnation/    ReincarnationService (chết/hồi sinh), ReincarnationMath, PendingRespawn
  mixin/            PlayerDropEquipmentMixin (lấy đồ giữ lại trước khi rơi đồ)
src/client/java/com/example/glowore/client/
  GlowOreClient.java  entrypoint client: phím K, nhận dữ liệu menu
  LinhKhiScreen.java  giao diện menu
src/main/resources/assets/glowore/lang/  vi_vn.json, en_us.json
```
