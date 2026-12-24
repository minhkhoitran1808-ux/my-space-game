// Chỉ dùng cho trang thu-quai-map7.html khi yêu thú map 7 chưa nối vào yeuthu.js và yeuchieu.js.
// Bảng import của trang trỏ yeuthu6.js và yeuchieu6.js về đây, nên hai tệp gốc không phải sửa. Nối xong thì xoá tệp này.
import { YEU6 as Y6 } from './yeuthu6.js';
import { map6Sk as sk6 } from './yeuchieu6.js';
import { YEU7 } from './yeuthu7.js';
import { map7Sk } from './yeuchieu7.js';
export const YEU6 = { ...Y6, ...YEU7 };
export const map6Sk = H => ({ ...sk6(H), ...map7Sk(H) });
