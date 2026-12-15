/*
 * Thư viện cây để bố trí trên mặt bằng và mô phỏng 3D.
 * d: đường kính tán (m) · h: chiều cao (m) · need: lượng nước mỗi ngày (L, mùa khô) · root: bán kính vùng rễ cần tưới (m)
 * form: dáng cây dùng để dựng 3D · em: béc gợi ý (khóa trong thư viện béc) · per: số béc gợi ý mỗi cây
 * Giá trị là tham khảo cho khí hậu nóng ẩm Việt Nam; sửa theo cây thật trong bảng thuộc tính.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiPlants = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const L = (key, name, group, form, d, h, need, o) => [key, Object.assign({ key, name, group, form, d, h, need, root: Math.max(0.1, d * 0.4), pot: false, em: ['pc4'], per: 1, leaf: 0x3f8f3f }, o || {})];
  const PLANTS = Object.fromEntries([
    // Chậu ban công, trong nhà
    L('potS', 'Chậu nhỏ (sen đá, xương rồng mini, cây để bàn)', 'Chậu', 'pot', 0.2, 0.25, 0.15, { pot: true, root: 0.08, em: ['pc2', 'arrow'], leaf: 0x6aa86a }),
    L('potM', 'Chậu vừa Ø30 cm (hoa, cây cảnh nhỏ)', 'Chậu', 'pot', 0.35, 0.5, 0.8, { pot: true, root: 0.13, em: ['pc2', 'pc4', 'arrow'] }),
    L('potL', 'Chậu lớn Ø50 cm (cây trang trí, cây ăn trái lùn)', 'Chậu', 'pot', 0.6, 1.2, 2.5, { pot: true, root: 0.22, em: ['pc4', 'adj8'], per: 2 }),
    L('potXL', 'Chậu rất lớn Ø70 cm, thùng xốp (chanh, ổi, mai chậu)', 'Chậu', 'pot', 0.9, 1.6, 5, { pot: true, root: 0.3, em: ['pc8', 'adj8'], per: 2 }),
    L('box', 'Thùng xốp / bồn rau 60×40 cm', 'Chậu', 'veg', 0.6, 0.35, 3, { pot: true, root: 0.25, em: ['pc2', 'line16'], per: 3, leaf: 0x5fb34a }),
    L('hangPot', 'Chậu treo (dương xỉ, lan, thường xuân)', 'Chậu', 'hanging', 0.35, 0.4, 0.4, { pot: true, root: 0.12, em: ['mist6', 'pc2'], leaf: 0x4f9a4f, hang: 2.1 }),
    L('orchid', 'Lan ghép gỗ, lan treo giàn', 'Chậu', 'hanging', 0.3, 0.3, 0.2, { pot: true, root: 0.15, em: ['mist6', 'mist1'], leaf: 0x7cb36a, flower: 0xc94bc0, hang: 2 }),
    L('bonsai', 'Bonsai, cây thế (chậu nông)', 'Chậu', 'bonsai', 0.6, 0.7, 0.6, { pot: true, root: 0.2, em: ['pc2', 'mist6'], leaf: 0x3d7d3a }),
    L('cactus', 'Xương rồng, sen đá chậu', 'Chậu', 'succulent', 0.25, 0.35, 0.05, { pot: true, root: 0.08, em: ['pc2'], leaf: 0x5f9b5a, note: 'Tưới rất ít, 2–3 ngày/lần' }),
    L('indoor', 'Cây nội thất (kim tiền, lưỡi hổ, trầu bà)', 'Chậu', 'pot', 0.45, 0.8, 0.4, { pot: true, root: 0.15, em: ['pc2', 'arrow'], leaf: 0x2f7d3a }),
    // Hoa, rau, cây bụi
    L('rose', 'Hoa hồng', 'Hoa, cây bụi', 'shrub', 0.6, 0.9, 1.5, { em: ['pc4', 'pc2'], flower: 0xd6334d }),
    L('flower', 'Hoa giấy, dạ yến thảo, mười giờ', 'Hoa, cây bụi', 'flower', 0.5, 0.4, 1, { em: ['pc2', 'spray'], flower: 0xe24f9b }),
    L('shrub', 'Cây bụi trang trí (chuỗi ngọc, cẩm tú mai)', 'Hoa, cây bụi', 'shrub', 0.8, 0.8, 3, { em: ['pc4', 'spray'], per: 2 }),
    L('hedge', 'Hàng rào cây (ắc ó, chè tàu) – mỗi mét', 'Hoa, cây bụi', 'hedge', 0.6, 1.2, 4, { em: ['line16', 'pc4'], per: 3, leaf: 0x2f6f2f }),
    L('veg', 'Rau ăn lá (cải, xà lách, rau muống) – mỗi gốc', 'Rau, gia vị', 'veg', 0.25, 0.3, 0.4, { root: 0.1, em: ['line16', 'tape', 'spray'], leaf: 0x7ccc5a }),
    L('herb', 'Rau gia vị (húng, tía tô, sả)', 'Rau, gia vị', 'veg', 0.35, 0.45, 0.6, { root: 0.12, em: ['line16', 'pc2'], leaf: 0x5aa84a }),
    L('tomato', 'Cà chua, ớt, dưa leo (giàn)', 'Rau, gia vị', 'vine', 0.5, 1.6, 2, { root: 0.18, em: ['pc2', 'line16'], leaf: 0x4f9a3f, flower: 0xd8372b }),
    L('climber', 'Dây leo giàn (thiên lý, hoa giấy leo, bầu bí)', 'Rau, gia vị', 'vine', 0.6, 2.4, 4, { em: ['pc4', 'adj8'], per: 2, leaf: 0x3f8f3f }),
    // Cây ăn trái, cây bóng mát
    L('fruitY', 'Cây ăn trái nhỏ 1–3 năm (bưởi, cam, xoài non)', 'Cây ăn trái, bóng mát', 'tree', 1.5, 2, 10, { root: 0.6, em: ['pc8', 'adj8', 'bubbler'], per: 2 }),
    L('fruit', 'Cây ăn trái trưởng thành (xoài, mít, nhãn)', 'Cây ăn trái, bóng mát', 'tree', 4, 5, 40, { root: 1.5, em: ['bubbler', 'butterfly', 'adj8'], per: 4, leaf: 0x2f7a2f }),
    L('shade', 'Cây bóng mát (lộc vừng, bằng lăng, sứ)', 'Cây ăn trái, bóng mát', 'tree', 3, 4.5, 25, { root: 1.2, em: ['bubbler', 'adj8'], per: 3, leaf: 0x357f35, flower: 0xf2c24b }),
    L('frangipani', 'Cây sứ, cây mai (đất)', 'Cây ăn trái, bóng mát', 'tree', 2, 2.5, 8, { root: 0.7, em: ['pc8', 'adj8'], per: 2, leaf: 0x4f9a4f, flower: 0xf5e7b8 }),
    L('palm', 'Cau cảnh, cau vua, dừa cảnh', 'Cây ăn trái, bóng mát', 'palm', 2.5, 4, 20, { root: 0.8, em: ['bubbler', 'adj8'], per: 2, leaf: 0x4f9a3a }),
    L('bamboo', 'Trúc, tre cảnh (khóm)', 'Cây ăn trái, bóng mát', 'bamboo', 1, 3, 8, { root: 0.4, em: ['pc4', 'line16'], per: 3, leaf: 0x6fae4f }),
    L('banana', 'Chuối cảnh, chuối ăn trái', 'Cây ăn trái, bóng mát', 'palm', 2, 3, 15, { root: 0.6, em: ['bubbler', 'pc8'], per: 2, leaf: 0x6dbb4a }),
    // Thảm cỏ, phủ nền
    L('grass', 'Cỏ, cây phủ nền (mỗi m²)', 'Thảm cỏ, phủ nền', 'grass', 1, 0.05, 5, { root: 0.5, em: ['popup', 'spray', 'butterfly'], leaf: 0x6fae4f })
  ]);
  const GROUPS = [...new Set(Object.values(PLANTS).map(p => p.group))];
  // gán phần còn thiếu khi đọc bản vẽ cũ / cây tùy chỉnh
  function spec(p) { return PLANTS[p && p.sp] || PLANTS.potM; }
  function val(p, k) { const v = p ? parseFloat(p[k]) : NaN; return Number.isFinite(v) ? v : spec(p)[k]; }
  // chiều cao đỉnh cây so với chân (chậu treo: tính cả độ treo)
  function top(p) { const s = spec(p), h = val(p, 'h'); if (s.form !== 'hanging') return h; const g = p && p.hang != null ? +p.hang : s.hang || 2; return g + h; }
  return { PLANTS, GROUPS, spec, val, top };
}));
