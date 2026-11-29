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

## Vạn Kiếp Luân Hồi

Tên hệ thống nằm trong lang (`glowore.reincarnation.name`), đổi ở `vi_vn.json` / `en_us.json`.
- Lần đầu vào thế giới: màn hình bắt buộc chọn mất **50 / 75 / 100%** tu vi khi chết (danh sách trong config
  `reincarnation.lossPercentOptions`). Chọn xong bị khóa. Chưa chọn thì không nhận sát thương.
- Phím **G** (đổi được trong Controls): cầm món đồ rồi bấm để đánh dấu giữ khi chết; tay trống bấm để bỏ chọn.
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
