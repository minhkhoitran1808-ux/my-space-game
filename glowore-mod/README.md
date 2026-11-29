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

## Cấu trúc

```
src/main/java/com/example/glowore/
  GlowOreMod.java   entrypoint chung (ModInitializer)
  config/           LinhKhiConfig — đọc/ghi config/glowore.json
  core/             trạng thái, dữ liệu lưu trữ
  cultivation/      tu luyện, hạt khí, cơ duyên, luân hồi
  monster/          quái phụ, boss mốc
  raid/             raid pháo đài, Đại Ngục Hộ Vệ
  enchant/          phù phép
  network/          gói tin
src/client/java/com/example/glowore/client/
  GlowOreClient.java  entrypoint client (ClientModInitializer) — chỉ client
src/main/resources/assets/glowore/lang/  vi_vn.json, en_us.json
```
