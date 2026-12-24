// Vân Kiếm Lục — CẦU NỐI TẠM cho map 8, chỉ các trang thu-*map8 dùng. Game chính không nạp tệp này.
// Map 8 chưa được ghép vào data.js, state.js, world.js... Danh sách NOI dưới đây chính là các chỗ cần nối: [câu gốc, câu thay].
// Trang thử tải tệp gốc, thay đúng những chỗ này ngay trong trình duyệt rồi chạy. Lúc ghép thật: sửa tay theo danh sách, bỏ các mục tạm, xoá tệp này.
// Mục có chữ TAM là chỗ giữ cho map 7 (map số 7 đứng ở vị trí 6). Khi map 7 đã vào thì bỏ mục đó, chỉ giữ phần của map 8.
(() => {
  const TAM = 'TAM', NOI = {
    'data.js': [
      ['export const LEVEL_CAP = 60;', 'export const LEVEL_CAP = 80;'], // luồng map 7 nâng lên 70; map 8 nâng tiếp lên 80
      ["  loilong: { n: 'Cửu Thiên Lôi Long'", `  sahat: { n: 'Sa Hạt', arch: 'yeu', at: 'melee', spd: 3.4, hp: 1.0, atk: 1.2, yeu: 1, look: { yeu: 'cap', body: 0xc8843c, acc: 0x7a3ac8, size: 1.15, eye: 0xd890ff, glow: 0xc07aff } },
  satich: { n: 'Sa Tích', arch: 'yeu', at: 'melee', spd: 3.0, hp: 1.6, atk: 1.25, yeu: 1, look: { yeu: 'vay', body: 0xd8a860, acc: 0xe0603a, size: 1.22, eye: 0xffd23a, horns: 1 } },
  dungbinh: { n: 'Đất Nung Binh', arch: 'yeu', at: 'melee', spd: 2.5, hp: 1.5, atk: 1.3, yeu: 1, look: { yeu: 'nung', body: 0xb8704a, acc: 0x3a8a8a, size: 1, rocky: 1, eye: 0xffc040, glow: 0xffc040 } },
  satrung: { n: 'Thôn Thiên Sa Trùng', arch: 'yeu', at: 'ranged', spd: 3.0, hp: 1.1, atk: 1.15, boss: 1, yeu: 1, look: { yeu: 'trung', body: 0xb87a4a, acc: 0xffb43a, size: 1.3, eye: 0xffd070, glow: 0xffc050 } },
  loilong: { n: 'Cửu Thiên Lôi Long'`],
      ["    d: 'Những hòn đảo trôi trên mây, nơi lôi long canh giữ cửa trời.' },\n", `$&  { n: 'Map 7', res: null, weak: null, lv: [60, 70], mobs: ['phongdieu', 'loithu', 'khoiloi'], boss: 'loilong', flora: 'cloud', pal: { sky: 0x3f86e8, fog: 0xb9d6f8, ground: 0x8fc47a, ground2: 0xb5d88f, rock: 0xd8d2c0, leaf: 0xf2a6c8, trunk: 0x6a4a3a }, d: '' },
`, TAM],
      ['];\n\n// ---------- Kỹ năng: ngũ hành', `  { n: 'Vạn Lý Hoàng Sa', res: 'hoa', weak: 'bang', lv: [70, 80], mobs: ['sahat', 'satich', 'dungbinh'], boss: 'satrung', flora: 'cloud',
    pal: { sky: 0x2f8fd8, fog: 0xf4d8a4, ground: 0xe0b068, ground2: 0xf0cc88, rock: 0xc8855a, leaf: 0x7aae4a, trunk: 0x8a5a3c },
    d: 'Biển cát chôn vùi thành Lâu Sa. Bão cát kéo tới từng đợt, dưới cồn có thứ đang bơi.' },
$&`],
      ["loilong: 'Cửu Thiên Lôi Tuyến',", "$& satrung: 'Thiên Sa Trùng Nha',"],
      ["['phongdon', 'suongtoa', 'loidon', 'hoalong', 'vankiem']];", "['phongdon', 'suongtoa', 'loidon', 'hoalong', 'vankiem'], ['suongtoa', 'loidon', 'vankiem'], ['hoalong', 'lietdiem', 'phongdon', 'toanphong', 'vankiem']];"], // phần tử giữa giữ chỗ cho map 7
    ],
    'state.js': [
      ["import { Q6 } from './quest6.js';", "$&\nimport { Q8 } from './quest8.js';"],
      ['q6: { i: 0, cur: null, n: 0, g: 0 },', '$& q8: { i: 0, cur: null, n: 0, g: 0 },'],
      ['  if (!o.q6 || !(o.q6.i >= 0)) o.q6 = d.q6;', '  if (!o.q8 || !(o.q8.i >= 0)) o.q8 = d.q8; if (o.q8.cur && !(o.q8.cur.b?.s || Q8[o.q8.cur.k])) o.q8.cur = null;\n$&'],
    ],
    'quest2.js': [
      ["import { Q6, NPC6 } from './quest6.js';", "$&\nimport { Q8, NPC8 } from './quest8.js';"],
      ["khoiloi: ['lõi ngọc', 0x7ad8ff] } },\n", `$&  { k: 'q8', z: 7, Q: Q8, N: NPC8, name: 'Vạn Lý Hoàng Sa', cap: 80, brd: 'cổng trấn', at: { nguyetnha: [-34, -48], longcot: [32, -50], catmon: [0, -66], lausa: [6, -114], phongthuc: [47, -112], thachquat: [-52, -114], nhatkinh: [12, -168], hoangsa: [0, -208] },
    it: { sahat: ['càng bọ', 0xc07aff], satich: ['vảy cát', 0xf0c070], dungbinh: ['mảnh giáp gốm', 0x5ab0a8] } },
`],
      ["khoiloi: ['lõi ngọc', 0x7ad8ff] } },\n", "$&  { k: 'q7', z: 6, Q: [], N: [], name: 'Map 7', cap: 70, brd: 'cổng trấn', at: {}, it: {} },\n", TAM],
    ],
    'quest1.js': [
      ["import { prop6, Glide, Rods } from './thienkhong.js';", "$&\nimport { prop8, Dash, Mirrors } from './samac.js';"],
      ['|| prop6(kind, add, tm);', '|| prop6(kind, add, tm) || prop8(kind, add, tm);'],
      ["s?.t === 'rod' ? Rods : null", "s?.t === 'rod' ? Rods : s?.t === 'bao' ? Dash : s?.t === 'guong' ? Mirrors : null"],
      ["['soul', 'seal', 'glide', 'rod'].includes(s.t)", "['soul', 'seal', 'glide', 'rod', 'bao', 'guong'].includes(s.t)"],
    ],
    'world.js': [
      ["6: () => import('./map6.js')", "$&, 8: () => import('./map8.js')"],
      ['[1, 2, 3, 4, 5].map(loadMap)', '[1, 2, 3, 4, 5, 7].map(loadMap)'],
      ['[1, 0.35, 0, 0.4, 0, 0.18][zi]', '[1, 0.35, 0, 0.4, 0, 0.18, 0, 0.2][zi]'],
      ['    if (zi === 5) return this.buildSixth(pal, rand);\n', '$&    if (zi === 7) return this.buildEighth(pal, rand);\n'],
      ['  buildFirst(pal, rand) {', `  buildEighth(pal, rand) {
    const G = this.group; field = MAPS[8].field; this.map = MAPS[8].M8; this.pathB = null; this.lava = []; pools = [];
    this.scene.fog.near = 70; this.scene.fog.far = 380; this.sun.color.set(0xffe8c4); this.skyMat.uniforms.sunC.value.set(0xffdc90); this.skyMat.uniforms.sunK.value = 1.1; this.skyMat.uniforms.cloudK.value = 0.18; this.lit();
    MAPS[8].buildMap8(this, G, pal, { decor: () => { this.embers(G, 0xffd890, 3, 1.3, 60); } });
    this.pavilion(G, pal); MAPS[8].packPavilion(G.children[G.children.length - 1]); this.portal = this.circle(G, 0, 6, 0xffe08a); return G;
  }
$&`],
    ],
    'village.js': [["'Vân Cảng Trấn']", "'Vân Cảng Trấn', 'Map 7', 'Đà Linh Trấn']"]],
    'yeuthu.js': [["import { YEU6 } from './yeuthu6.js';", "$&\nimport { YEU8 } from './yeuthu8.js';"], ['...YEU6,', '...YEU6, ...YEU8,']],
    'yeuchieu.js': [["import { map6Sk } from './yeuchieu6.js';", "$&\nimport { map8Sk } from './yeuchieu8.js';"], ['map6Sk(KIT));', 'map6Sk(KIT), map8Sk(KIT));'], ['const ZONE = {', 'const ZONE = { sahat: { chui: [1.9], nem: [1.6] }, satich: { nhay: [2.5] }, dungbinh: { nen: [2.6, 2.1] }, satrung: { troi: [3.4], phun: [2] },']],
    'nedon.js': [['export const MOVE = {', "export const MOVE = { sahat: { kep: 'Song Kìm', duoi: 'Độc Vĩ', chui: 'Độn Sa', nem: 'Phun Nọc' }, satich: { can: 'Cắn Xé', quet: 'Quét Đuôi', lao: 'Húc Thẳng', nhay: 'Toả Sa Nhảy' }, dungbinh: { chem: 'Liên Trảm', dam: 'Đột Kích', nen: 'Liệt Địa', tran: 'Quân Trận' }, satrung: { can: 'Đớp', phun: 'Phún Sa', troi: 'Địa Để Thôn', quat: 'Hoành Thân', xoay: 'Lưu Sa Toàn', vu: 'Thiên Sa Trùng Nha', bien: 'Hoàng Sa Giáp' },"]],
  };
  const swap = (f, t) => { for (const [a, b] of NOI[f] || []) { if (t.split(a).length !== 2) throw new Error(`noi8: không khớp một chỗ duy nhất trong ${f}: ${a.slice(0, 60)}`); t = t.split(a).join(b.split('$&').join(a)); } return t; };
  if (typeof module !== 'undefined') { module.exports = { NOI, swap }; return; } // cho công cụ kiểm tra
  // tải và thay trong trình duyệt; phải chạy xong trước khi trang nạp mô-đun đầu tiên
  window.noi8 = async () => {
    const base = new URL('js/', location.href), im = { three: new URL('lib/three.module.min.js', location.href).href };
    await Promise.all(Object.keys(NOI).map(async f => { const u = new URL(f, base).href, r = await fetch(u); if (!r.ok) throw new Error(f); const t = swap(f, await r.text()).replace(/(from\s*|import\(\s*)'\.\/([\w-]+\.js)'/g, (m, a, n) => `${a}'${new URL(n, base).href}'`); im[u] = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })); }));
    const s = document.createElement('script'); s.type = 'importmap'; s.textContent = JSON.stringify({ imports: im }); document.head.append(s);
    return f => import(new URL(f, base).href);
  };
})();
