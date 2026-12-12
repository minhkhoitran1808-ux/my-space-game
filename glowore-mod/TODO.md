# TODO — việc còn lại / giới hạn đã biết

## Làm mờ nền (6D, bước 2) — CHƯA làm, ghi lại theo yêu cầu "quá phức tạp thì bỏ qua"
Bản hiện tại (0.2.2) là **lớp tối viền (vignette) cấp HUD**, không phải blur thật.

Phát hiện khi tìm hiểu API 26.3:
- Blur vanilla (`GameRenderer.processBlurEffect()`, bán kính lấy từ tuỳ chọn toàn cục `menuBackgroundBlurriness`) làm mờ **toàn bộ khung hình đã vẽ,
  gồm cả hạt**, và không có hệ số "mờ dần 0.5 giây" → vi phạm yêu cầu "hạt vẫn sáng rõ" và "tăng dần".
- Muốn mờ thật chỉ phần thế giới (dưới hạt) cần một pha vẽ riêng chèn trước lớp hạt (Fabric `LevelRenderEvents`/render phase + SubmitNode + shader
  post-process riêng). Chưa thử; ước tính tốn công và dễ vỡ khi cập nhật Minecraft.
- Chưa chạy thử blur vanilla trong game (quyết định bỏ qua vì lý do trên).

## Lớp tối "dưới hạt" (6D, bước 1)
Game vẽ các lớp hạt qua `IdentityHashMap` nên **không thể bảo đảm** một lớp phủ nằm dưới lớp hạt. Cách làm hiện tại: lớp tối ở cấp HUD, chỉ phủ
viền màn hình (tâm gần như trong suốt) nên các hạt ở giữa vẫn sáng rõ; hạt gần mép màn hình bị tối đi một chút. Muốn đúng nghĩa cần pha vẽ riêng như trên.

## Khác
- Âm thanh nền (`BEACON_AMBIENT`, pitch 0.85, `ambientSoundVolume` = 0.25): code chạy không lỗi, nhưng môi trường test không có thiết bị âm thanh (OpenAL lỗi),
  nên **chưa nghe được** độ to/độ êm thực tế. Cần người chơi nghe thử và chỉnh `ambientSoundVolume`.
- Chưa thử trực tiếp đổi chiều bằng cổng Nether thật (dùng `/execute in`; lần đầu rơi xuống vực nên chết — bản thân ca chết cũng đã được kiểm tra).
