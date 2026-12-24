# Chiêu thức mượt và lực: giao kèo chung

Nhánh gốc: `claude/luc-chieu` (từ 0.43.0). Mỗi phần tách nhánh con từ đây, **chỉ sửa tệp của mình**, đẩy nhánh con rồi báo luồng "Làm hiệu ứng skill mượt và lực" ghép. Không tạo PR, không đổi số phiên bản, không cập nhật trang game.

## Cảm giác muốn đạt
Mỗi chiêu đọc được ba nhịp: **lấy đà** ngắn, **bung** thật nhanh, **dư chấn** tan chậm. Đòn nặng phải khác đòn nhẹ. Tham khảo nguyên tắc của game 3A, không chép hình, âm thanh hay nhân vật.

## Luật
- Không đổi sát thương, hồi chiêu, linh lực, tầm, vùng đánh, thời điểm gây sát thương, `castT`, `invul`, `later(...)` có `hit`, số ở data.js. Lấy đà chỉ nằm trong hình, không làm chiêu ra trễ.
- Bậc Thấp và Siêu nhẹ (`rich()` là false): không thêm lệnh vẽ, không thêm hạt. Bậc Vừa và Cao: mỗi chiêu thêm tối đa 4 lệnh vẽ cùng lúc. Vật liệu mới lấy từ `pooled`, thêm mẫu vào `warmFx` để lần đầu không khựng.
- Hiệu ứng không che vùng báo đòn đỏ và không che kín nhân vật hay boss; không cháy trắng cả màn hình.
- Tôn trọng `S.set.calm` (giảm chớp) và `S.set.camShake`.
- Không thêm thư viện, tệp ảnh hay tệp âm thanh. GLSL viết trên một dòng thì không dùng `//`.
- Không gọi `Math.random` theo cách làm đổi kết quả đánh (chọn mục tiêu, chỗ rơi của kiếm).

## Khung có sẵn
- `js/luc.js`: `raChieu(g, u, id)` chạy khi mọi chiêu bắt đầu; `trung(...)` chạy khi trúng đòn; `dung` khựng hình có ngân sách và trả lại thời gian sau đó; `giat(g, hướng, sức)` đẩy máy quay; tuyệt kỹ siết ống kính.
- Mã chiêu: `tuloi`, `link:tamlien`, `guard:kimquang`, `ult:hoa`. `heCua(id)` cho hệ.
- `THE[mã]` (thechieu.js): dáng theo giây; `turn`, `tiltX`, `tiltZ`, `rise` là khớp cả thân; `vet` bật vệt kiếm. Mã chưa có thì dùng dáng giơ tay cũ.
- Muốn rung hoặc khựng: đặt `g.shake = Math.max(g.shake, x)` như cũ (nay rung theo sóng trơn), hoặc nhờ luồng ghép.

## Chia phần
| Phần | Nhánh con | Tệp được sửa | Việc |
|---|---|---|---|
| A. Khung, máy quay, khựng hình, ghép, đo | `claude/luc-chieu` | luc.js, game.js, LUC.md | luồng ghép giữ |
| B. Dáng ra chiêu | `claude/luc-dang` | thechieu.js, models.js (chỉ hàm `pose`) | dáng riêng cho đủ 15 chiêu, 10 chiêu nối, 3 hộ thân, 5 tuyệt kỹ; làm lại 3 đòn đánh thường, lướt né và bị đánh cho có đà, có trọng lượng; tóc, áo trễ nhịp theo |
| C. Hình chiêu gốc | `claude/luc-hinh-goc` | skills.js, fxlib.js | 10 chiêu đầu, 6 chiêu nối đầu, 5 tuyệt kỹ, Kim Quang, phản ứng ngũ hành |
| D. Hình đòn thường và chiêu mới | `claude/luc-hinh-moi` | vetdanh.js, chieumoi.js | đánh thường, kiếm khí, mưa kiếm, `khoiChieu` (lóe khởi chiêu theo hệ), 5 chiêu cao cấp, 4 chiêu nối sau, 2 hộ thân |
| E. Trúng đòn và phản ứng yêu thú | `claude/luc-trung` | trungdon.js | tia lửa theo hệ và theo hướng đòn, vết chém, dấu trên đất, yêu thú giật và bẹp người theo độ nặng, boss nặng hơn; chết thì bung mạnh hơn |
| F. Âm thanh và rung máy | `claude/luc-tieng` | audio.js | `SFX.chieu` (tiếng riêng từng chiêu), `SFX.trung` (theo hệ, độ nặng, bạo kích: lớp va, lớp thân trầm, lớp đuôi), rung máy; nhạc nhường tiếng lúc đòn nặng |

Cần tệp của phần khác: nhắn luồng ghép, đừng sửa.

## Kiểm tra trước khi báo xong
1. Công cụ: `node /mnt/project-files/luc-chieu/phim.cjs <thư mục vankiem> <thư mục ra> <high|med|low|ultra> <id,id|all> [giây,giây] [vùng w h]`. Tự mở máy chủ, đánh thật vào ba yêu thú, ra dải khung và `so-<bậc>.json`. Bản gốc để so: `git worktree add /tmp/goc c0a23a7`.
2. `hits` và `dmg` trong so-*.json phải bằng đúng bản gốc ở mọi chiêu của mình. Riêng `vankiem`, `ult:kiem`, `ult:loi`, `ult:phong`, `loidon` có phần ngẫu nhiên nên lệch vài cú là thường: kiểm bằng `node /mnt/project-files/hieu-ung/do-chieu-bongdat.js <vankiem> le ra.json` ở cả hai bản, lệch dưới 3%. `calls` theo luật trên ở `high` và `ultra` (chênh 1 đến 5 do cảnh và lá bay là nhiễu).
3. Không có lỗi trang hay lỗi shader; xem ảnh thật, cả màn dọc 390x844.
4. Phần F: `_offline(tên, tham số)` trong audio.js: đỉnh dưới 0,95, không vỡ tiếng khi 10 cú trúng dồn trong một giây.
5. Đặt ảnh trước và sau vào `/mnt/project-files/luc-chieu/<phần>/`.
