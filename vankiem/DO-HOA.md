# Nâng cấp đồ họa cả game: giao kèo chung

Nhánh gốc: `claude/nang-do-hoa` (từ 0.42.0). Mỗi phần tách nhánh con từ đây, chỉ sửa tệp của mình, đẩy nhánh con rồi báo luồng "Nâng cấp đồ họa game" ghép. Không tạo PR, không đổi số phiên bản, không cập nhật trang game.

## Luật
- Bậc **Thấp và Siêu nhẹ** không được nặng hơn: không thêm lệnh vẽ, không thêm quá 5% tam giác ở `ultra`. Phần đẹp thêm dồn vào **Vừa và Cao**.
- Bậc Vừa: lệnh vẽ tăng tối đa 5%. Bậc Cao: tối đa 10%.
- Không đổi va chạm, vùng báo đòn, tầm đánh, tốc độ, chỉ số hay bản lưu. Hiệu ứng không được che vùng báo đòn đỏ.
- Hình tự làm, không chép hình hay nhân vật game khác. Không thêm tệp ảnh, thư viện hay mạng.
- Giữ phong cách toon tiên hiệp: khối rõ, vân nhẹ. Không làm thật kiểu ảnh chụp.

## Khung có sẵn (js/look.js)
- `U.uDet`: 1 ở Cao, 0,5 ở Vừa (khoảng cách hiện vân ngắn lại), 0 ở Thấp và Siêu nhẹ. Đoạn shader mới phải nằm sau `if (uDet > 0.0)`.
- `patch(mat, { be, beL, gloss })`:
  - `be`: vân `'go'` gỗ, `'da'` khối đá, `'lat'` sân lát, `'ngoi'` ngói theo hướng dốc, `'vua'` vách vữa, `'vai'` vải. Thêm loại mới: báo luồng ghép, hoặc thêm vào `SURF` từ tệp của mình (`SURF.vay = ...`) trước khi gọi `patch`.
  - `beL: true`: vân theo toạ độ trên thân vật, dùng cho nhân vật, yêu thú, đồ cầm tay (nếu không thì vân trôi khi chạy). Chỉ đúng khi hình gốc có cỡ thật; khối cầu đơn vị bị kéo giãn thì vân giãn theo.
  - `gloss: 0..1`: mảng bóng kiểu hoạt hình theo hướng nắng.
- `NEAR` / `vkNear`: hạt đất nổi khi nhìn gần, đã gắn vào đất 8 map.
- `js/bongdat.js`: bóng tròn dưới chân ở Thấp và Siêu nhẹ, tự chạy cho mọi nhân vật, yêu thú, linh thú.
- Đã sửa: lá và cỏ bị nhạt ở Thấp (khung vẽ đục), màu sáng có vai mềm nên đỡ cháy trắng, làm nét ở Vừa và Cao.

## Chia phần
| Phần | Nhánh con | Tệp | Việc |
|---|---|---|---|
| A. Khung, ánh sáng, hậu kỳ, ghép | `claude/nang-do-hoa` | look.js, world.js, game.js, main.js, void.js, bongdat.js, thapcanh.js | giữ khung, trời, bóng, ghép, đo |
| B. Làng | `claude/dh-lang` | village.js | dáng và chất liệu làng khác nhau theo 8 vùng, mép sân lát không cứng, vải sạp, dời đèn che đáy khung hình (đèn ở z = 0 cạnh chỗ hồi sinh), sân ở bậc Thấp đỡ phẳng (màu đỉnh) |
| C1. Thiên nhiên vùng 1–4 | `claude/dh-canh-1` | map1.js … map4.js, foliage.js, decor.js, fits.js | cây, đá, cỏ, nước, vách đá, điểm nhìn xa |
| C2. Thiên nhiên vùng 5–8 | `claude/dh-canh-2` | map5.js … map8.js, thuytrieu.js | như trên; bỏ cỏ mọc xuyên sân làng ở vùng 5, 6, 7 |
| D. Nhân vật, linh thú, cư dân | `claude/dh-nhan-vat` | hero.js, npc.js, models.js, trangphuc.js | vải, giáp, tóc, da, mặt; linh thú trắng (hồ ly, thỏ) mất khối vì quá sáng |
| E. Yêu thú và boss | `claude/dh-yeu-thu` | nan.js, yeuthu.js … yeuthu8.js | da, vảy, lông, giáp, mắt; boss nổi bật |
| F. Chiêu, vũ khí, hiệu ứng | `claude/dh-hieu-ung` | fxlib.js, skills.js, chieumoi.js, weapon.js | vệt kiếm, va chạm, hào quang; dùng `pooled`/`glowMat`, `forceSinglePass` |

Cần sửa tệp của phần khác: nhắn luồng ghép, đừng sửa.

## Kiểm tra trước khi báo xong
1. Ảnh trước và sau ở `high`, `med`, `ultra`, cỡ 844x390 và 390x844: `gfx.cjs`, `sheet.py` trong `/mnt/project-files/do-hoa/`. Ảnh gốc ở `truoc/`.
2. Số lệnh vẽ và tam giác trước và sau (gfx.cjs in ra). Thời gian trên máy ảo dao động lớn, chỉ so khi chạy một mình.
3. Không có lỗi shader hay lỗi trang; đổi bậc hình qua lại Cao, Siêu nhẹ, Cao vẫn đúng.
4. Đổi vùng đất vài lần không rò hình khối hay vật liệu.
