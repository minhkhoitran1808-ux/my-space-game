# Độ hiếm, sao và tiến hóa của linh thú

Nhánh chung: `claude/pet-tien-hoa` (tách từ 0.45.0). Mỗi phần làm trên nhánh con tách từ nhánh này, chỉ sửa tệp của mình, đẩy nhánh con rồi nhắn luồng "Phát triển hệ thống bậc và sao pet" để ghép. Không tạo pull request, không đẩy vào `claude/elegant-goodall-aby533`. Chỉ học cơ chế từ game khác, không chép hình, tên hay nhân vật.

## Luật (`js/bacpet.js`, `CRAR` trong `js/data.js`)

- E, D, C, B, A, S, SR, SSR, UR là **độ hiếm của loài**, cố định, không nâng.
- Thứ nâng được là **cấp sao** `t` từ 0 tới 20: 5 sao thường, 5 sao cam, 5 sao đỏ, 5 sao vàng. Chặng màu `c = changOf(t)` 0..3, số sao đang sáng `saoOf(t)`.
- Thăng sao tốn Thú Hồn (từ sao đỏ thứ hai thêm Hóa Hình Thạch), luôn thành công.
- Bước sang màu mới là **tiến hóa**: tốn Thạch và Bạc, cần cấp nhân vật, có tỉ lệ, có lần chắc chắn, hụt không mất sao. Tiến hóa xong linh thú **đổi hẳn ngoại hình**.
- Bản lưu 0.45 (bậc `k`, sao `s`) và cũ hơn đổi sang `t` làm tròn lên, sức không giảm.

## Chia phần vẽ hình

| Phần | Nhánh | Tệp được sửa | Loài (`id`) |
| --- | --- | --- | --- |
| A. Thú nhỏ và thú săn | `claude/pet-hinh-thu` | `js/hinh-thu.js` | ngoctho tieuho hoangkhuyen linhmieu tuyetdiem bachlang xichlang hanbangho cuuvi tuanhho lietdiem bachho |
| B. Thú lớn, thú thần, dáng đứng | `claude/pet-hinh-manh` | `js/hinh-manh.js` | thachquy huyenquy huyenvu mochu kimsi nguyetlu kylan bachtrach mocinh loivien |
| C. Chim và côn trùng | `claude/pet-hinh-chim` | `js/hinh-chim.js` | thanhtuoc hoanha huynhtrung hongtri phongdiep thanhloan tudieu kimtri hoaphuong bangphuong phongdieu chutuoc loibang |
| D. Rồng, rắn, nhện, cóc, tinh linh | `claude/pet-hinh-la` | `js/hinh-la.js` | thuylinh ngocthiem luctrichu kimthiem uhonphach thanhxa nhamtri hoatinh banggiao cotlong thanhlong |
| Khung, luật, hiệu ứng, giao diện, cân bằng, ghép | `claude/pet-tien-hoa` | mọi tệp còn lại | |

Loài chưa vẽ thì `hinhpet.js` tự dùng hình gốc gắn thêm sừng giáp, nên ghép từng phần vẫn chạy.

## Yêu cầu của hình

Mỗi loài ba hình mới. Người dùng nói rõ: ngoại hình phải khác 100%, không phải to lên hay gắn thêm đồ.

- **Khác hẳn** nghĩa là tô đen cả bốn hình vẫn phân biệt được từng hình: khác khung xương hoặc tư thế (bốn chân, đứng hai chân, có cánh, thân dài, ngồi lơ lửng), khác tỉ lệ đầu và thân, khác nét chính (cánh, đuôi, sừng, vũ khí, áo). Đổi màu hay thêm giáp vào khung cũ không tính.
- **Cam**: hình trưởng thành, dáng khác hình gốc. **Đỏ**: chiến hình, hung và nặng, có giáp hay vũ khí tự nhiên. **Vàng**: thần hình, uy nghi nhất, có thể lơ lửng, nhiều cánh, vầng sáng liền thân.
- Vẫn nhận ra cùng một loài: giữ một hai nét nhận diện (tai, đuôi, sắc lông, hệ) xuyên suốt. Hai loài khác nhau không được ra hình giống nhau ở cùng chặng; dùng chung khung xương thì đầu, đuôi, cánh, đồ mang phải khác.
- Tên hình bằng tiếng Việt, hợp truyện tu tiên, tối đa 16 ký tự, không trùng tên loài hay hình khác.
- Màu chính giữ sắc của loài; không cần nhuộm cam, đỏ, vàng theo màu sao, vì hiệu ứng vòng và hạt đã mang màu sao.
- Không hở hang, không máu me.

## Giao kèo mã

```js
import { TO, thanSan } from './linhthu.js';
export const HINH = {
  tieuho: [cam, do, vang],
};
// mỗi hình:
// { n: 'Tên', look: { body, acc, glow }, co: 1, goc: 0.6, dung(L, K) { ...; return K.end({ height, radius, flyer, anim(st, t, dt, sp) {} }); } }
```

- `look` là màu, đưa lại cho `dung` làm `L`. `co` nhân thêm vào chiều cao (0,85 tới 1,2; bình thường bỏ trống). `goc` là góc xoay khi chụp ảnh đại diện.
- `K` là bộ dựng `Kit` trong `linhthu.js`: `K.bone(cha, [x, y, z])` tạo xương, `K.add(xương, () => khối, màu, { k: chất liệu, gl: tự sáng, p, r, s, w })` thêm khối. Xem `biped`, `quad`, `flyer` làm mẫu. `TO` có sẵn `loft`, `feather`, `headG`, `eye`, `tuft`, `flame`, `sung`, `ngoc`, `tinh`, `giap`, `vong`, `canh`, `mien`, `sac`. Mặt con vật quay về +Z, chân ở y = 0.
- `thanSan(dáng, look, K, nac)` dựng bằng thân có sẵn. Chỉ dùng khi dáng đó khác hẳn các chặng kia của loài.
- Vẫn **một lưới có xương, một lệnh vẽ** mỗi con. Khối hình được nhớ lại theo loài và chặng, nên `dung` phải ra cùng một hình mỗi lần gọi (không `Math.random`), và xương phải tạo như nhau cả khi `K.geo` đã có.
- `height`: chiều cao thân thật, tính cả đầu, không tính sừng hay cánh giương; game phóng theo số này cho đúng cỡ. `radius` không quá 0,7 lần `height`, trừ thân dài và loài bay. `flyer: true` thì game cho bay.
- `anim` phải có: đứng thở, đi và chạy theo `sp` (m/giây), `st.mode === 'atk'` theo `st.p` 0..1 (đòn chạm ở khoảng 0,4), `st.mode === 'cast'`. Dáng đứng hai chân đi bằng hai chân, dáng lơ lửng thì trôi.
- Tối đa 9.000 tam giác và 40 xương mỗi hình. Không tạo vật liệu, texture hay đèn riêng. Không đặt `transparent`.
- Dùng chung một khung cho nhiều loài trong tệp của mình là nên làm, để tệp gọn (dưới 110 KB).

## Kiểm tra

- `thu-pet-hinh.html?id=<loài>`: bốn hình cạnh nhau đúng cỡ trong game, có đứng, chạy, đánh, ra chiêu. Chụp bằng Chromium có sẵn, xem từng ảnh bằng mắt rồi sửa; máy ảo vẽ chậm, chụp bằng `canvas.toDataURL`.
- Mỗi loài: một ảnh bốn hình và một ảnh bốn hình tô đen. Mỗi hình: ảnh lúc chạy và lúc đánh không lòi khối, không bay đầu, không lún chân.
- Bật Siêu nhẹ vẫn đẹp. Dựng mỗi hình lần đầu dưới 40 ms trên máy ảo.
- Gửi kèm khi báo xong: ảnh tổng cả nhóm ở `/mnt/project-files/pet-tien-hoa/<nhóm>.jpg`, mã commit, số tam giác lớn nhất.
