/* Thư viện mở rộng theo hãng và xuất xứ (thông số, giá: giá trị tham khảo thị trường Việt Nam, hãy đối chiếu nhãn sản phẩm) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./catalog.js'));
  else factory(root.TuoiCatalog);
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';
  const ORIGINS = ['Việt Nam', 'Trung Quốc', 'Đài Loan', 'Nhật Bản', 'Hàn Quốc', 'Thái Lan', 'Malaysia', 'Ấn Độ', 'Thổ Nhĩ Kỳ', 'Israel', 'Mỹ', 'Úc', 'Ý', 'Đức', 'Pháp', 'Tây Ban Nha', 'Đan Mạch', 'Phổ thông'];
  const add = (obj, list) => { for (const [k, v] of Object.entries(list)) { obj[k] = Object.assign(v, { key: k }); } };

  /* ---------- Gắn hãng, xuất xứ cho thiết bị có sẵn ---------- */
  const TB = { 'Phổ thông': 'Phổ thông', 'Tuya / Smart Life': 'Trung Quốc', Orbit: 'Mỹ', Hunter: 'Mỹ', 'Rain Bird': 'Mỹ', Gardena: 'Đức', Galcon: 'Israel' };
  for (const o of [C.PIPES, C.EMITTERS, C.PUMPS, C.EQUIP]) for (const v of Object.values(o)) { if (!v.brand) v.brand = 'Phổ thông'; if (!v.origin) v.origin = 'Phổ thông'; }
  for (const v of Object.values(C.TIMERS)) { if (!v.origin) v.origin = TB[v.brand] || 'Phổ thông'; }

  /* ---------- Ống ---------- */
  const pipe = (brand, origin, name, od, id, fam, group, join, price, col) => ({ brand, origin, name, od, id, fam, group, join, price, col, eps: 0.0015 });
  add(C.PIPES, {
    bmPvc21:  pipe('Bình Minh', 'Việt Nam', 'Ống PVC Bình Minh Ø21 (dày 1,6)', 21, 17.8, 'pvc21', 'main', 'dán keo', 9500, '#c9d1d6'),
    bmPvc27:  pipe('Bình Minh', 'Việt Nam', 'Ống PVC Bình Minh Ø27 (dày 1,8)', 27, 23.4, 'pvc27', 'main', 'dán keo', 13000, '#c9d1d6'),
    bmPvc34:  pipe('Bình Minh', 'Việt Nam', 'Ống PVC Bình Minh Ø34 (dày 2,0)', 34, 30, 'pvc34', 'main', 'dán keo', 18500, '#c9d1d6'),
    bmPvc42:  pipe('Bình Minh', 'Việt Nam', 'Ống PVC Bình Minh Ø42 (dày 2,1)', 42, 37.8, 'pvc42', 'main', 'dán keo', 25000, '#c9d1d6'),
    bmHdpe25: pipe('Bình Minh', 'Việt Nam', 'Ống HDPE Bình Minh 25 PN10', 25, 20.4, 'pe25', 'main', 'nối khóa ren', 12000, '#1c2329'),
    tpPvc27:  pipe('Tiền Phong', 'Việt Nam', 'Ống PVC Tiền Phong Ø27', 27, 23.2, 'pvc27', 'main', 'dán keo', 12500, '#d0d6da'),
    tpHdpe20: pipe('Tiền Phong', 'Việt Nam', 'Ống HDPE Tiền Phong 20 PN12,5', 20, 16, 'pe20', 'lateral', 'nối khóa ren', 8000, '#1c2329'),
    tpHdpe32: pipe('Tiền Phong', 'Việt Nam', 'Ống HDPE Tiền Phong 32 PN10', 32, 26.2, 'pe32', 'main', 'nối khóa ren', 19000, '#1c2329'),
    dnHdpe25: pipe('Đệ Nhất', 'Việt Nam', 'Ống HDPE Đệ Nhất 25', 25, 20.4, 'pe25', 'main', 'nối khóa ren', 10500, '#1c2329'),
    dkPpr20:  pipe('Dekko', 'Việt Nam', 'Ống PPR Dekko 20 PN20', 20, 13.2, 'ppr20', 'main', 'hàn nhiệt', 19000, '#e9ecef'),
    dkPpr25:  pipe('Dekko', 'Việt Nam', 'Ống PPR Dekko 25 PN20', 25, 16.6, 'ppr25', 'main', 'hàn nhiệt', 28000, '#e9ecef'),
    vbPpr20:  pipe('Vesbo', 'Thổ Nhĩ Kỳ', 'Ống PPR Vesbo 20 PN20', 20, 13.2, 'ppr20', 'main', 'hàn nhiệt', 26000, '#f2f2f2'),
    nfPe16:   pipe('Netafim', 'Israel', 'Ống PE 16 mm Netafim (LDPE)', 16, 13.8, 'pe16', 'lateral', 'nối gai/khóa ren', 6500, '#151515'),
    rbXf16:   pipe('Rain Bird', 'Mỹ', 'Ống Rain Bird XF 16 mm trơn', 16, 13.6, 'pe16', 'lateral', 'nối gai/khóa ren', 9000, '#3b2b20'),
    antPe13:  pipe('Antelco', 'Úc', 'Ống LDPE 13 mm Antelco', 13, 11, 'pe16', 'lateral', 'nối gai', 5500, '#151515'),
    tqPe16:   pipe('Hàng Trung Quốc', 'Trung Quốc', 'Ống PE 16 mm mềm (giá rẻ)', 16, 13, 'pe16', 'lateral', 'nối gai/khóa ren', 2800, '#222'),
    tqPu6:    pipe('Hàng Trung Quốc', 'Trung Quốc', 'Ống PU 6 mm phun sương', 6, 4, 'push6', 'micro', 'nút cắm nhanh', 2500, '#dfe6ea'),
    tqT4:     pipe('Hàng Trung Quốc', 'Trung Quốc', 'Dây PVC 4/7 mm mềm', 7, 4, 'barb4', 'micro', 'nối gai', 1000, '#111'),
    nfT4:     pipe('Netafim', 'Israel', 'Dây nối béc 4/7 mm Netafim', 7, 4, 'barb4', 'micro', 'nối gai', 3500, '#111')
  });

  /* ---------- Béc ---------- */
  const em = (brand, origin, name, cat, pat, o) => Object.assign({ brand, origin, name, cat, pat, x: 0.5, pmin: 1, pmax: 3, r: 0.3, conn: 'barb4', h: 0.2, price: 0, plants: [] }, o);
  add(C.EMITTERS, {
    nfPcj4:    em('Netafim', 'Israel', 'Netafim PCJ bù áp 4 L/h', 'Nhỏ giọt', 'drip', { qn: 4, pn: 1, x: 0, pc: true, pmin: 0.5, pmax: 4, r: 0.25, price: 7000, plants: ['Chậu cảnh vừa', 'Cây ăn trái trồng chậu', 'Hoa hồng chậu'] }),
    nfPcj8:    em('Netafim', 'Israel', 'Netafim PCJ bù áp 8 L/h', 'Nhỏ giọt', 'drip', { qn: 8, pn: 1, x: 0, pc: true, pmin: 0.5, pmax: 4, r: 0.3, price: 7000, plants: ['Chậu lớn', 'Cây công trình mới trồng'] }),
    nfWood:    em('Netafim', 'Israel', 'Netafim Woodpecker bù áp 2 L/h', 'Nhỏ giọt', 'drip', { qn: 2, pn: 1, x: 0, pc: true, pmin: 0.7, pmax: 3.5, r: 0.2, price: 6000, plants: ['Chậu nhỏ', 'Bonsai', 'Rau gia vị chậu'] }),
    nfUniram:  em('Netafim', 'Israel', 'Netafim UniRam 16 mm bù áp 1,6 L/h/lỗ', 'Dây nhỏ giọt', 'dripline', { qn: 1.6, pn: 1.5, x: 0, pc: true, pmin: 0.5, pmax: 4, r: 0.3, conn: 'inline', h: 0, inline: true, plants: ['Cây ăn trái theo hàng', 'Hàng rào cây', 'Đất dốc'] }),
    nfStream:  em('Netafim', 'Israel', 'Netafim Streamline 16 mm 1 L/h/lỗ (dây mỏng)', 'Dây nhỏ giọt', 'dripline', { qn: 1, pn: 1, x: 0.5, pmin: 0.4, pmax: 1.2, r: 0.2, conn: 'inline', h: 0, inline: true, plants: ['Rau màu ngắn ngày', 'Dưa hấu, bí'] }),
    nfSpinnet: em('Netafim', 'Israel', 'Netafim SpinNet béc xoay treo 70 L/h', 'Phun mưa', 'rotor', { qn: 70, pn: 2, pmin: 1.5, pmax: 3.5, r: 4, h: 2.2, arc: 360, price: 35000, plants: ['Vườn ươm', 'Nhà lưới rau'] }),
    nfCoolnet: em('Netafim', 'Israel', 'Netafim CoolNet phun sương 4 × 5,5 L/h', 'Phun sương', 'mist', { qn: 22, pn: 4, pmin: 3, pmax: 5, r: 1.2, h: 2, price: 60000, plants: ['Nhà lan', 'Nhà màng', 'Cây giống'] }),
    rivD5000:  em('Rivulis', 'Israel', 'Rivulis D5000 dây nhỏ giọt 16 mm 1,6 L/h', 'Dây nhỏ giọt', 'dripline', { qn: 1.6, pn: 1, x: 0.48, pmin: 0.5, pmax: 2.5, r: 0.25, conn: 'inline', h: 0, inline: true, plants: ['Luống rau', 'Cà chua, ớt'] }),
    rivHadar:  em('Rivulis', 'Israel', 'Rivulis HydroPC bù áp 4 L/h', 'Nhỏ giọt', 'drip', { qn: 4, pn: 1, x: 0, pc: true, pmin: 0.6, pmax: 4, r: 0.25, price: 6000, plants: ['Chậu vừa', 'Cây ăn trái'] }),
    ndj5022:   em('NaanDanJain', 'Israel', 'NaanDanJain 5022 cánh đập 1/2"', 'Phun mưa', 'impact', { qn: 1100, pn: 2.5, pmin: 2, pmax: 4, r: 12, conn: 'thread', h: 0.8, arc: 360, price: 140000, plants: ['Vườn cây ăn trái', 'Rẫy cà phê, tiêu', 'Sân bóng'] }),
    ndjMini:   em('NaanDanJain', 'Israel', 'NaanDanJain Super Net mini xoay 60 L/h', 'Phun mưa', 'rotor', { qn: 60, pn: 2, pmin: 1.5, pmax: 3, r: 3, h: 0.4, arc: 360, price: 25000, plants: ['Gốc cây ăn trái', 'Vườn ươm'] }),
    jainTurbo: em('Jain', 'Ấn Độ', 'Jain Turbo Aqua dây nhỏ giọt 16 mm 2 L/h', 'Dây nhỏ giọt', 'dripline', { qn: 2, pn: 1, x: 0.46, pmin: 0.5, pmax: 2.5, r: 0.3, conn: 'inline', h: 0, inline: true, plants: ['Mía, bắp', 'Rau màu'] }),
    rb1804:    em('Rain Bird', 'Mỹ', 'Rain Bird 1804 pop-up + béc VAN 12', 'Phun mưa', 'spray', { qn: 440, pn: 2.1, pmin: 1.4, pmax: 4.8, r: 3.7, conn: 'thread', h: 0, arc: 360, price: 120000, plants: ['Bãi cỏ', 'Hoa nền'] }),
    rb1804_15: em('Rain Bird', 'Mỹ', 'Rain Bird 1804 + béc VAN 15 (bán kính 4,6 m)', 'Phun mưa', 'spray', { qn: 700, pn: 2.1, pmin: 1.4, pmax: 4.8, r: 4.6, conn: 'thread', h: 0, arc: 360, price: 125000, plants: ['Bãi cỏ', 'Sân vườn biệt thự'] }),
    rbRvan:    em('Rain Bird', 'Mỹ', 'Rain Bird R-VAN 14 béc xoay đa tia', 'Phun mưa', 'rotor', { qn: 160, pn: 3, pmin: 2.1, pmax: 3.8, r: 4.3, conn: 'thread', h: 0, arc: 360, price: 160000, plants: ['Bãi cỏ dốc', 'Đất sét thấm chậm'] }),
    rb5004:    em('Rain Bird', 'Mỹ', 'Rain Bird 5004 rotor 3/4"', 'Phun mưa', 'rotor', { qn: 900, pn: 3, pmin: 1.7, pmax: 4.5, r: 11, conn: 'thread', h: 0, arc: 360, price: 380000, plants: ['Sân cỏ lớn', 'Công viên'] }),
    rbXb10:    em('Rain Bird', 'Mỹ', 'Rain Bird XB-10PC bù áp 3,8 L/h', 'Nhỏ giọt', 'drip', { qn: 3.8, pn: 1.5, x: 0, pc: true, pmin: 1, pmax: 3.5, r: 0.25, price: 12000, plants: ['Cây bụi', 'Chậu vừa'] }),
    rbXfcv:    em('Rain Bird', 'Mỹ', 'Rain Bird XFCV dây nhỏ giọt bù áp 2,3 L/h', 'Dây nhỏ giọt', 'dripline', { qn: 2.3, pn: 1.5, x: 0, pc: true, pmin: 0.6, pmax: 4, r: 0.3, conn: 'inline', h: 0, inline: true, plants: ['Bồn hoa', 'Hàng rào', 'Mái dốc'] }),
    rb1401:    em('Rain Bird', 'Mỹ', 'Rain Bird 1401 bubbler 1/2"', 'Nhỏ giọt', 'bubbler', { qn: 57, pn: 2, pmin: 1, pmax: 6, r: 0.4, conn: 'thread', h: 0.1, price: 45000, plants: ['Gốc cây bóng mát', 'Bồn cây đô thị'] }),
    huPros:    em('Hunter', 'Mỹ', 'Hunter PROS-04 + béc Pro-Spray 12A', 'Phun mưa', 'spray', { qn: 450, pn: 2.1, pmin: 1.4, pmax: 4.8, r: 3.7, conn: 'thread', h: 0, arc: 360, price: 115000, plants: ['Bãi cỏ', 'Hoa nền'] }),
    huMp:      em('Hunter', 'Mỹ', 'Hunter MP Rotator 1000 (đa tia, tưới chậm)', 'Phun mưa', 'rotor', { qn: 90, pn: 2.8, pmin: 2.1, pmax: 3.8, r: 3.5, conn: 'thread', h: 0, arc: 360, price: 220000, plants: ['Bãi cỏ dốc', 'Đất thấm chậm', 'Bồn hoa'] }),
    huPgp:     em('Hunter', 'Mỹ', 'Hunter PGP Ultra rotor 3/4"', 'Phun mưa', 'rotor', { qn: 1000, pn: 3, pmin: 1.7, pmax: 4.8, r: 12, conn: 'thread', h: 0, arc: 360, price: 350000, plants: ['Sân cỏ lớn', 'Sân bóng mini'] }),
    huHdl:     em('Hunter', 'Mỹ', 'Hunter HDL dây nhỏ giọt bù áp 2 L/h', 'Dây nhỏ giọt', 'dripline', { qn: 2, pn: 1.5, x: 0, pc: true, pmin: 0.6, pmax: 4, r: 0.3, conn: 'inline', h: 0, inline: true, plants: ['Bồn hoa', 'Hàng rào'] }),
    huPcn:     em('Hunter', 'Mỹ', 'Hunter PCN bubbler bù áp 0,5 GPM', 'Nhỏ giọt', 'bubbler', { qn: 114, pn: 2, x: 0, pc: true, pmin: 1, pmax: 6, r: 0.4, conn: 'thread', h: 0.1, price: 40000, plants: ['Gốc cây', 'Bồn cây'] }),
    toro570:   em('Toro', 'Mỹ', 'Toro 570Z pop-up + béc 12', 'Phun mưa', 'spray', { qn: 420, pn: 2.1, pmin: 1, pmax: 4.8, r: 3.7, conn: 'thread', h: 0, arc: 360, price: 100000, plants: ['Bãi cỏ'] }),
    toroT5:    em('Toro', 'Mỹ', 'Toro T5 rotor 3/4"', 'Phun mưa', 'rotor', { qn: 850, pn: 3, pmin: 1.7, pmax: 4.8, r: 11, conn: 'thread', h: 0, arc: 360, price: 330000, plants: ['Sân cỏ lớn'] }),
    toroDl:    em('Toro', 'Mỹ', 'Toro DL2000 dây nhỏ giọt bù áp 2 L/h', 'Dây nhỏ giọt', 'dripline', { qn: 2, pn: 1.5, x: 0, pc: true, pmin: 0.6, pmax: 3.5, r: 0.3, conn: 'inline', h: 0, inline: true, plants: ['Bồn hoa', 'Hàng rào'] }),
    orbVoyager:em('Orbit', 'Mỹ', 'Orbit Voyager rotor 3/4"', 'Phun mưa', 'rotor', { qn: 750, pn: 2.8, pmin: 2, pmax: 4.1, r: 10, conn: 'thread', h: 0, arc: 360, price: 220000, plants: ['Sân cỏ lớn'] }),
    orbDrip:   em('Orbit', 'Mỹ', 'Orbit nhỏ giọt bù áp 7,6 L/h (2 GPH)', 'Nhỏ giọt', 'drip', { qn: 7.6, pn: 1.5, x: 0, pc: true, pmin: 0.7, pmax: 3.5, r: 0.3, price: 8000, plants: ['Chậu lớn', 'Cây bụi'] }),
    antShrub:  em('Antelco', 'Úc', 'Antelco Shrubbler 360° điều chỉnh 0–70 L/h', 'Nhỏ giọt', 'bubbler', { qn: 40, pn: 1.5, pmin: 0.5, pmax: 3, r: 0.6, h: 0.2, price: 9000, plants: ['Gốc cây ăn trái nhỏ', 'Chậu lớn', 'Bồn hoa'] }),
    antVari:   em('Antelco', 'Úc', 'Antelco Vari-Flow nhỏ giọt điều chỉnh 0–70 L/h', 'Nhỏ giọt', 'drip', { qn: 8, pn: 1, pmin: 0.3, pmax: 3, r: 0.3, price: 7000, plants: ['Chậu cảnh', 'Rau chậu'] }),
    popeMicro: em('Pope', 'Úc', 'Pope micro spray 360° cắm cọc', 'Phun mưa', 'spray', { qn: 60, pn: 1.5, pmin: 1, pmax: 2.5, r: 1.5, h: 0.3, arc: 360, price: 9000, plants: ['Bồn hoa', 'Thảm cỏ nhỏ'] }),
    holPop:    em('Holman', 'Úc', 'Holman pop-up 3" béc phun cố định', 'Phun mưa', 'spray', { qn: 360, pn: 2, pmin: 1.4, pmax: 4, r: 3.5, conn: 'thread', h: 0, arc: 360, price: 90000, plants: ['Bãi cỏ sân nhỏ'] }),
    irrIpc:    em('Irritec', 'Ý', 'Irritec iPC bù áp 2 L/h', 'Nhỏ giọt', 'drip', { qn: 2, pn: 1, x: 0, pc: true, pmin: 0.5, pmax: 4, r: 0.2, price: 5000, plants: ['Chậu nhỏ', 'Dâu tây'] }),
    irrP1:     em('Irritec', 'Ý', 'Irritec P1 dây nhỏ giọt 16 mm 1,6 L/h', 'Dây nhỏ giọt', 'dripline', { qn: 1.6, pn: 1, x: 0.47, pmin: 0.5, pmax: 2.5, r: 0.25, conn: 'inline', h: 0, inline: true, plants: ['Luống rau', 'Cà chua, dưa'] }),
    digFog:    em('DIG', 'Mỹ', 'DIG béc sương 4 tia (fogger)', 'Phun sương', 'mist', { qn: 30, pn: 3.5, pmin: 2.5, pmax: 5, r: 1.3, h: 2, price: 25000, plants: ['Nhà lan', 'Vườn ươm'] }),
    tqPc4:     em('Hàng Trung Quốc', 'Trung Quốc', 'Nhỏ giọt bù áp 4 L/h (giá rẻ)', 'Nhỏ giọt', 'drip', { qn: 4, pn: 1, x: 0.1, pc: true, pmin: 0.8, pmax: 3, r: 0.25, price: 1200, plants: ['Chậu cảnh', 'Rau thùng xốp'] }),
    tq4cane:   em('Hàng Trung Quốc', 'Trung Quốc', 'Béc phun mưa 4 cánh xoay cắm cọc', 'Phun mưa', 'rotor', { qn: 80, pn: 2, pmin: 1.2, pmax: 3, r: 2.5, h: 0.4, arc: 360, price: 4000, plants: ['Luống rau', 'Bồn hoa', 'Vườn ươm'] }),
    tqMistBr:  em('Hàng Trung Quốc', 'Trung Quốc', 'Béc phun sương đồng 0,2 ly ren 10/24', 'Phun sương', 'mist', { qn: 3, pn: 6, pmin: 4, pmax: 10, r: 0.6, conn: 'push6', h: 2.2, price: 15000, plants: ['Làm mát quán', 'Nhà lan'] }),
    tqTape:    em('Hàng Trung Quốc', 'Trung Quốc', 'Băng tưới nhỏ giọt 16 mm lỗ 20 cm', 'Dây nhỏ giọt', 'dripline', { qn: 1.2, pn: 0.8, x: 0.5, pmin: 0.3, pmax: 1, r: 0.2, conn: 'inline', h: 0, inline: true, plants: ['Rau màu', 'Dưa hấu'] }),
    vnImpact:  em('Hàng Việt Nam', 'Việt Nam', 'Béc cánh đập đồng 1/2" (sản xuất trong nước)', 'Phun mưa', 'impact', { qn: 900, pn: 2.5, pmin: 2, pmax: 4, r: 9, conn: 'thread', h: 0.8, arc: 360, price: 45000, plants: ['Rẫy cà phê, tiêu', 'Vườn cây ăn trái'] }),
    vnSpray:   em('Hàng Việt Nam', 'Việt Nam', 'Béc phun mưa nhựa ren 21 (sản xuất trong nước)', 'Phun mưa', 'spray', { qn: 300, pn: 2, pmin: 1.2, pmax: 3, r: 3, conn: 'thread', h: 0.3, arc: 360, price: 8000, plants: ['Vườn rau', 'Sân vườn'] })
  });

  /* ---------- Bơm ---------- */
  const N = { sub: 2, dia: 1, per: 1.3, cen: 2, ms: 1.8, well: 1.8, solar: 1.5 }, S = { sub: 0, dia: 2, per: 8, cen: 7, ms: 6, well: 0, solar: 3 };
  const pump = (brand, origin, type, name, hmax, qmax, w, volt, price, o) => Object.assign({ brand, origin, type, name, hmax, qmax, w, volt, price, n: N[type], sub: type === 'sub' || type === 'well', suct: S[type] }, o || {});
  add(C.PUMPS, {
    pnGp129:  pump('Panasonic', 'Nhật Bản', 'per', 'Panasonic GP-129JXK 125W', 18, 30, 125, '220V', 1650000),
    pnGp200:  pump('Panasonic', 'Nhật Bản', 'per', 'Panasonic GP-200JXK 200W', 30, 35, 200, '220V', 2300000),
    pnGa130:  pump('Panasonic', 'Nhật Bản', 'per', 'Panasonic A-130JACK tăng áp tự động 125W', 18, 30, 125, '220V', 2600000),
    pnGp350:  pump('Panasonic', 'Nhật Bản', 'per', 'Panasonic GP-350JA 350W', 33, 42, 350, '220V', 3300000),
    hnPh255:  pump('Hanil', 'Hàn Quốc', 'per', 'Hanil PH-255W 250W', 32, 34, 250, '220V', 2100000),
    hnPa140:  pump('Hanil', 'Hàn Quốc', 'per', 'Hanil PA-140 tăng áp 140W', 20, 30, 140, '220V', 1900000),
    smPs128:  pump('Shimizu', 'Nhật Bản', 'per', 'Shimizu PS-128 BIT 125W', 22, 30, 125, '220V', 1500000),
    wiPb201:  pump('Wilo', 'Đức', 'per', 'Wilo PB-201EA tăng áp 200W', 18, 33, 200, '220V', 3100000),
    wiPw175:  pump('Wilo', 'Đức', 'per', 'Wilo PW-175E 125W', 24, 28, 125, '220V', 1900000),
    ptCm100:  pump('Pentax', 'Ý', 'cen', 'Pentax CM100 ly tâm 750W', 33, 110, 750, '220V', 4100000),
    ptPm45:   pump('Pentax', 'Ý', 'per', 'Pentax PM45 đầu đẩy cao 370W', 40, 40, 370, '220V', 2500000),
    pdPkm60:  pump('Pedrollo', 'Ý', 'per', 'Pedrollo PKm 60 370W', 40, 40, 370, '220V', 2900000),
    pdTop2:   pump('Pedrollo', 'Ý', 'sub', 'Pedrollo TOP 2 bơm chìm 370W', 9, 160, 370, '220V', 3600000),
    ebCdx:    pump('Ebara', 'Ý', 'cen', 'Ebara CDX 70/05 ly tâm 370W', 21, 100, 370, '220V', 4300000),
    gfCm3:    pump('Grundfos', 'Đan Mạch', 'ms', 'Grundfos CM3-5 đa tầng 550W', 48, 75, 550, '220V', 8900000),
    gfScala:  pump('Grundfos', 'Đan Mạch', 'ms', 'Grundfos SCALA2 3-45 tăng áp biến tần', 45, 75, 550, '220V', 13500000),
    dvTorrium:pump('Davey', 'Úc', 'ms', 'Davey HM90-08 đa tầng 900W', 62, 110, 900, '220V', 11000000),
    mbWp155:  pump('Mitsubishi', 'Thái Lan', 'per', 'Mitsubishi WP-155R tăng áp 150W', 20, 32, 150, '220V', 3400000),
    appPw125: pump('APP', 'Đài Loan', 'per', 'APP PW-125EAH 125W', 22, 30, 125, '220V', 1300000),
    leoXkm60: pump('LEO', 'Trung Quốc', 'per', 'LEO XKm60-1 370W', 40, 40, 370, '220V', 1350000),
    leoCen:   pump('LEO', 'Trung Quốc', 'cen', 'LEO XCm158 ly tâm 750W', 32, 100, 750, '220V', 2100000),
    sfDia43:  pump('Seaflo', 'Trung Quốc', 'dia', 'Seaflo 42-series 12V 4,3 bar', 43, 17, 100, '12V', 1100000),
    tqDia24:  pump('Hàng Trung Quốc', 'Trung Quốc', 'dia', 'Bơm màng 24V 100W phun sương (giá rẻ)', 80, 4, 100, '24V', 480000),
    vnLucky:  pump('Hàng Việt Nam', 'Việt Nam', 'per', 'Bơm đẩy cao 250W lắp ráp trong nước', 32, 36, 250, '220V', 1100000),
    vnCen:    pump('Hàng Việt Nam', 'Việt Nam', 'cen', 'Bơm ly tâm 1 HP lắp ráp trong nước', 30, 100, 750, '220V', 1900000),
    flWell:   pump('Franklin', 'Mỹ', 'well', 'Franklin bơm hỏa tiễn 1 HP', 75, 60, 750, '220V', 9500000),
    ptWell:   pump('Pentax', 'Ý', 'well', 'Pentax 4S 1 HP bơm hỏa tiễn', 70, 70, 750, '220V', 8200000),
    lzSolar:  pump('Lorentz', 'Đức', 'solar', 'Lorentz PS2-150 bơm năng lượng mặt trời', 40, 25, 150, '48V DC', 22000000),
    tqSolar:  pump('Hàng Trung Quốc', 'Trung Quốc', 'solar', 'Bơm mặt trời DC 48V 500W', 45, 50, 500, '48V DC', 4200000)
  });

  /* ---------- Bộ hẹn giờ ---------- */
  const tm = (brand, origin, name, o) => Object.assign({ brand, origin, name, zones: 1, prog: 1, starts: 4, step: 1, min: 1, power: '220V', valve: 'relay', feat: [] }, o);
  add(C.TIMERS, {
    huProC:    tm('Hunter', 'Mỹ', 'Hunter Pro-C 6–23 khu (mô-đun)', { zones: 23, prog: 4, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Lắp thêm mô-đun khu', 'Cycle & soak', 'Kết nối Solar Sync'], price: 4500000 }),
    huX2:      tm('Hunter', 'Mỹ', 'Hunter X2 6 khu (thêm Wi-Fi WAND)', { zones: 6, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Wi-Fi qua mô-đun WAND', 'App Hydrawise'], price: 3200000 }),
    huEco:     tm('Hunter', 'Mỹ', 'Hunter Eco-Logic 4 khu', { zones: 4, prog: 2, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Đơn giản, giá mềm'], price: 2200000 }),
    rbMe3:     tm('Rain Bird', 'Mỹ', 'Rain Bird ESP-Me3 4–22 khu (Wi-Fi LNK2)', { zones: 22, prog: 4, starts: 6, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Mô-đun mở rộng khu', 'Cảm biến lưu lượng'], price: 5200000 }),
    rbBat:     tm('Rain Bird', 'Mỹ', 'Rain Bird ESP-BAT-BT pin, Bluetooth (1–4 khu)', { zones: 4, prog: 3, starts: 8, power: 'pin 9V', valve: '9V latching', feat: ['Không cần điện lưới', 'Lập trình qua Bluetooth'], price: 3900000 }),
    toroTmc:   tm('Toro', 'Mỹ', 'Toro TMC-212 6 khu', { zones: 6, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Điều chỉnh theo mùa'], price: 2900000 }),
    rachio:    tm('Rachio', 'Mỹ', 'Rachio 3 8 khu (Wi-Fi)', { zones: 8, prog: 6, starts: 6, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Bỏ qua lần tưới khi có mưa', 'App, trợ lý giọng nói'], price: 6500000 }),
    orbB6:     tm('Orbit', 'Mỹ', 'Orbit B-hyve 6 khu trong nhà (Wi-Fi)', { zones: 6, prog: 4, starts: 4, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Theo thời tiết', 'App B-hyve'], price: 2800000 }),
    orbBtap:   tm('Orbit', 'Mỹ', 'Orbit B-hyve timer vòi Bluetooth', { power: 'pin AA', valve: 'built-in', tap: true, wifi: true, prog: 4, starts: 4, feat: ['Gắn vòi', 'Bluetooth / Wi-Fi hub'], price: 1600000 }),
    holman6:   tm('Holman', 'Úc', 'Holman bộ điều khiển 6 khu ngoài trời', { zones: 6, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Vỏ chống nước'], price: 3300000 }),
    galcon7001:tm('Galcon', 'Israel', 'Galcon 7001D gắn van, pin 9V', { prog: 1, starts: 4, power: 'pin 9V', valve: '9V latching', feat: ['Lắp ngay trên van', 'Chống nước IP68'], price: 2100000 }),
    sinotimer: tm('Sinotimer', 'Trung Quốc', 'Sinotimer TM-616 hẹn giờ tuần 16 lần', { starts: 16, feat: ['Đóng ngắt 220V 16 A', 'Pin dự phòng'], price: 180000 }),
    tuya8:     tm('Tuya / Smart Life', 'Trung Quốc', 'Bộ điều khiển Wi-Fi Tuya 8 khu 24VAC', { zones: 8, prog: 4, starts: 4, power: '24VAC', valve: '24VAC', wifi: true, rain: true, pump: true, feat: ['App Smart Life', 'Hoãn theo dự báo'], price: 1600000 }),
    camsco:    tm('Camsco', 'Đài Loan', 'Camsco TB388 timer cơ 24h', { starts: 48, step: 15, min: 15, feat: ['Gạt chốt 15 phút', 'Không cần pin'], price: 230000 }),
    pnTb178:   tm('Panasonic', 'Nhật Bản', 'Panasonic TB178 timer cơ 24h', { starts: 48, step: 15, min: 15, feat: ['Bền, chạy cơ'], price: 450000 }),
    vnTimer:   tm('Hàng Việt Nam', 'Việt Nam', 'Tủ điện hẹn giờ bơm tưới (lắp ráp trong nước)', { starts: 8, feat: ['Khởi động từ, CB bảo vệ', 'Chống chạy khô bằng phao'], price: 1200000 })
  });

  /* ---------- Van, lọc, cảm biến, phụ trợ ---------- */
  const eq = (brand, origin, kind, name, o) => Object.assign({ brand, origin, kind, name }, o);
  add(C.EQUIP, {
    amiad34:   eq('Amiad', 'Israel', 'filter', 'Amiad lọc lưới 3/4" 120 mesh', { dp: 2.5, q0: 3500, price: 650000 }),
    nfDisc1:   eq('Netafim', 'Israel', 'filter', 'Netafim lọc đĩa 1" 120 mesh', { dp: 2.5, q0: 5000, price: 900000 }),
    azudDisc:  eq('Azud', 'Tây Ban Nha', 'filter', 'Azud Modular 100 lọc đĩa 1"', { dp: 2.5, q0: 5000, price: 850000 }),
    rbFilter:  eq('Rain Bird', 'Mỹ', 'filter', 'Rain Bird lọc + giảm áp XCZ 3/4" (bộ khu nhỏ giọt)', { dp: 3, q0: 1500, price: 1100000 }),
    tqY:       eq('Hàng Trung Quốc', 'Trung Quốc', 'filter', 'Lọc Y đồng 3/4"', { dp: 2, q0: 3000, price: 120000 }),
    huPgv:     eq('Hunter', 'Mỹ', 'valve', 'Hunter PGV-101G 1" 24VAC', { dp: 2.5, q0: 4500, minP: 1, power: '24VAC', price: 750000 }),
    rbDv:      eq('Rain Bird', 'Mỹ', 'valve', 'Rain Bird DV-100 1" 24VAC', { dp: 2.5, q0: 4500, minP: 1, power: '24VAC', price: 700000 }),
    rbLfv:     eq('Rain Bird', 'Mỹ', 'valve', 'Rain Bird LFV-075 3/4" lưu lượng thấp', { dp: 2.5, q0: 1500, minP: 1, power: '24VAC', price: 650000 }),
    toro252:   eq('Toro', 'Mỹ', 'valve', 'Toro 252 1" 24VAC', { dp: 2.5, q0: 4500, minP: 1, power: '24VAC', price: 800000 }),
    orbInline: eq('Orbit', 'Mỹ', 'valve', 'Orbit van điện 3/4" lắp trực tiếp ống', { dp: 3.5, q0: 2000, minP: 0.7, power: '24VAC', price: 420000 }),
    huLatch:   eq('Hunter', 'Mỹ', 'valve', 'Hunter PGV + cuộn chốt 9V (dùng với NODE)', { dp: 2.5, q0: 4500, minP: 1, power: '9V latching', price: 1100000 }),
    unid220:   eq('UNID', 'Đài Loan', 'valve', 'UNID UW-15 van điện từ 220V 1/2"', { dp: 3, q0: 1500, minP: 0.1, power: '220V', price: 450000 }),
    tq2w160:   eq('Hàng Trung Quốc', 'Trung Quốc', 'valve', 'Van điện từ 2W-160 220V thường đóng 1/2"', { dp: 4, q0: 1000, minP: 0, power: '220V', price: 120000 }),
    tq12v:     eq('Hàng Trung Quốc', 'Trung Quốc', 'valve', 'Van điện từ nhựa 12V DC 1/2"', { dp: 4, q0: 900, minP: 0.2, power: '12V', price: 70000 }),
    miha:      eq('MIHA', 'Việt Nam', 'ball', 'MIHA van bi đồng 3/4"', { dp: 0.2, q0: 2500, price: 140000 }),
    bmBall:    eq('Bình Minh', 'Việt Nam', 'ball', 'Bình Minh van bi PVC Ø27', { dp: 0.3, q0: 2500, price: 45000 }),
    mihaCheck: eq('MIHA', 'Việt Nam', 'check', 'MIHA van một chiều lá lật đồng 3/4"', { dp: 0.8, q0: 2500, c: 0.2, price: 160000 }),
    snPmr15:   eq('Senninger', 'Mỹ', 'prv', 'Senninger PMR 15 psi (1 bar)', { dp: 1, q0: 2000, set: 1.03, price: 250000 }),
    snPmr25:   eq('Senninger', 'Mỹ', 'prv', 'Senninger PMR 25 psi (1,7 bar)', { dp: 1, q0: 2000, set: 1.72, price: 250000 }),
    rbPsi:     eq('Rain Bird', 'Mỹ', 'prv', 'Rain Bird PSI-L20 giảm áp 1,4 bar', { dp: 1, q0: 1500, set: 1.4, price: 280000 }),
    huPrv:     eq('Hunter', 'Mỹ', 'prv', 'Hunter HPRV 2,8 bar (40 psi)', { dp: 1, q0: 3000, set: 2.76, price: 350000 }),
    bermadAir: eq('Bermad', 'Israel', 'air', 'Bermad van xả khí 1"', { price: 450000 }),
    wika:      eq('WIKA', 'Đức', 'gauge', 'WIKA đồng hồ áp 0–10 bar mặt 63', { price: 260000 }),
    italPm5:   eq('Italtecnica', 'Ý', 'psw', 'Italtecnica PM5 rơ-le áp 1–5 bar', { price: 350000 }),
    tqPress:   eq('Hàng Trung Quốc', 'Trung Quốc', 'psw', 'Presscontrol tự ngắt bơm khi khóa vòi', { price: 280000 }),
    varem24:   eq('Varem', 'Ý', 'tankP', 'Varem bình tích áp 24 L', { price: 950000 }),
    tqTank8:   eq('Hàng Trung Quốc', 'Trung Quốc', 'tankP', 'Bình tích áp 8 L', { price: 330000 }),
    vnFloat:   eq('Hàng Việt Nam', 'Việt Nam', 'float', 'Phao điện chống cạn cáp 3 m (sản xuất trong nước)', { price: 90000 }),
    huRainClik:eq('Hunter', 'Mỹ', 'sensor', 'Hunter Rain-Clik cảm biến mưa', { price: 900000 }),
    huSolarSync:eq('Hunter', 'Mỹ', 'sensor', 'Hunter Solar Sync cảm biến thời tiết', { price: 2600000 }),
    rbRsd:     eq('Rain Bird', 'Mỹ', 'sensor', 'Rain Bird RSD-BEx cảm biến mưa', { price: 750000 }),
    tuyaSoil:  eq('Tuya / Smart Life', 'Trung Quốc', 'sensor', 'Cảm biến ẩm đất Zigbee', { price: 350000 }),
    mazzei:    eq('Mazzei', 'Mỹ', 'venturi', 'Mazzei 484 venturi 3/4"', { dp: 5, q0: 1500, price: 1200000 }),
    dosatron:  eq('Dosatron', 'Pháp', 'venturi', 'Dosatron D25 bơm định lượng phân (thủy lực)', { dp: 3, q0: 2500, price: 9500000 }),
    asahi:     eq('Asahi', 'Thái Lan', 'meter', 'Asahi đồng hồ nước 15 mm', { dp: 1, q0: 2500, price: 450000 }),
    rbBox:     eq('Rain Bird', 'Mỹ', 'box', 'Rain Bird hộp van tròn 6"', { price: 380000 }),
    cadivi:    eq('CADIVI', 'Việt Nam', 'wire', 'CADIVI dây điện 2×0,75 mm² (đ/m)', { price: 8000 }),
    tqStake:   eq('Hàng Trung Quốc', 'Trung Quốc', 'stake', 'Cọc cắm nhựa giữ dây 4 mm', { price: 500 })
  });

  /* ---------- Bổ sung: JSC, Ceta, CoolNet, SpinNet, Shrubbler, Buddy, Galcon, ống LDPE ---------- */
  // JSC, Ceta: chưa có catalogue công khai; thông số là giá trị điển hình của loại béc tương ứng, sửa lại theo nhãn sản phẩm.
  add(C.EMITTERS, {
    jscSpray360:  em('JSC', 'Chưa xác định', 'JSC béc phun mưa 360° ren 21', 'Phun mưa', 'spray', { qn: 300, pn: 2, pmin: 1, pmax: 3.5, r: 3, conn: 'thread', h: 0.5, arc: 360, price: 15000, plants: ['Bãi cỏ nhỏ', 'Bồn hoa', 'Rau màu'] }),
    jscSpray180:  em('JSC', 'Chưa xác định', 'JSC béc phun mưa 180° ren 21', 'Phun mưa', 'spray', { qn: 160, pn: 2, pmin: 1, pmax: 3.5, r: 3, conn: 'thread', h: 0.5, arc: 180, price: 15000, plants: ['Bồn hoa sát tường', 'Thảm cỏ dải hẹp'] }),
    jscRotor:     em('JSC', 'Chưa xác định', 'JSC béc xoay tia 360° ren 21', 'Phun mưa', 'rotor', { qn: 450, pn: 2.5, pmin: 1.5, pmax: 4, r: 6, conn: 'thread', h: 0.6, arc: 360, price: 25000, plants: ['Bãi cỏ', 'Vườn rau', 'Cây cảnh'] }),
    jscMini:      em('JSC', 'Chưa xác định', 'JSC béc phun mini cắm cọc 4 ly', 'Phun mưa', 'spray', { qn: 40, pn: 1.5, pmin: 1, pmax: 3, r: 1, h: 0.3, arc: 360, price: 3000, plants: ['Luống rau', 'Chậu lớn', 'Bồn hoa'] }),
    cetaSpray:    em('Ceta', 'Chưa xác định', 'Ceta béc phun mưa 360° nối ống 4 ly', 'Phun mưa', 'spray', { qn: 60, pn: 1.5, pmin: 1, pmax: 3, r: 1.5, h: 0.3, arc: 360, price: 4000, plants: ['Luống rau', 'Bồn hoa', 'Chậu lớn'] }),
    cetaRotor:    em('Ceta', 'Chưa xác định', 'Ceta béc xoay tia cánh bướm ren 21', 'Phun mưa', 'rotor', { qn: 400, pn: 2.5, pmin: 1.5, pmax: 4, r: 5, conn: 'thread', h: 0.6, arc: 360, price: 18000, plants: ['Bãi cỏ', 'Vườn cây ăn trái'] }),
    cetaMist:     em('Ceta', 'Chưa xác định', 'Ceta béc phun sương 4 hướng', 'Phun sương', 'mist', { qn: 28, pn: 3.5, pmin: 2.5, pmax: 5, r: 1, h: 2, price: 12000, plants: ['Nhà lan', 'Cây giống', 'Làm mát'] }),
    cetaDrip:     em('Ceta', 'Chưa xác định', 'Ceta đầu nhỏ giọt 8 tia điều chỉnh', 'Nhỏ giọt', 'drip', { qn: 20, pn: 1, pmin: 0.5, pmax: 2.5, r: 0.35, price: 2000, plants: ['Chậu lớn', 'Gốc cây'] }),
    nfCoolnet75:  em('Netafim', 'Israel', 'Netafim CoolNet Pro phun sương 4 × 7,5 L/h', 'Phun sương', 'mist', { qn: 30, pn: 4, pmin: 3, pmax: 5, r: 1.3, h: 2, price: 65000, plants: ['Nhà lan', 'Nhà màng', 'Làm mát chuồng trại'] }),
    nfCoolnet14:  em('Netafim', 'Israel', 'Netafim CoolNet Pro phun sương 4 × 14 L/h', 'Phun sương', 'mist', { qn: 56, pn: 4, pmin: 3, pmax: 5, r: 1.5, h: 2.2, price: 65000, plants: ['Làm mát nhà màng', 'Vườn ươm'] }),
    nfCoolnet2:   em('Netafim', 'Israel', 'Netafim CoolNet Pro phun sương 2 × 7,5 L/h', 'Phun sương', 'mist', { qn: 15, pn: 4, pmin: 3, pmax: 5, r: 1, h: 2, price: 55000, plants: ['Lối hẹp nhà lan', 'Kệ cây giống'] }),
    nfSpin35:     em('Netafim', 'Israel', 'Netafim SpinNet béc xoay treo 35 L/h', 'Phun mưa', 'rotor', { qn: 35, pn: 2, pmin: 1.5, pmax: 3.5, r: 3, h: 2.2, arc: 360, price: 35000, plants: ['Vườn ươm', 'Cây giống khay'] }),
    nfSpin90:     em('Netafim', 'Israel', 'Netafim SpinNet béc xoay treo 90 L/h', 'Phun mưa', 'rotor', { qn: 90, pn: 2, pmin: 1.5, pmax: 3.5, r: 4.5, h: 2.5, arc: 360, price: 35000, plants: ['Nhà lưới rau', 'Vườn ươm'] }),
    nfSpin120:    em('Netafim', 'Israel', 'Netafim SpinNet béc xoay treo 120 L/h', 'Phun mưa', 'rotor', { qn: 120, pn: 2, pmin: 1.5, pmax: 3.5, r: 5, h: 2.5, arc: 360, price: 35000, plants: ['Nhà lưới rau', 'Cây giống lớn'] }),
    antShrub180:  em('Antelco', 'Úc', 'Antelco Shrubbler 180° điều chỉnh 0–40 L/h', 'Nhỏ giọt', 'bubbler', { qn: 25, pn: 1.5, pmin: 0.5, pmax: 3, r: 0.6, h: 0.2, arc: 180, price: 9000, plants: ['Bồn hoa sát tường', 'Chậu lớn'] }),
    antShrub90:   em('Antelco', 'Úc', 'Antelco Shrubbler 90° điều chỉnh 0–20 L/h', 'Nhỏ giọt', 'bubbler', { qn: 12, pn: 1.5, pmin: 0.5, pmax: 3, r: 0.5, h: 0.2, arc: 90, price: 9000, plants: ['Góc bồn hoa', 'Chậu góc tường'] }),
    spotShrubPc:  em('Spot Systems', 'Mỹ', 'Shrubbler bù áp 360° 28 L/h (8 tia)', 'Nhỏ giọt', 'bubbler', { qn: 28, pn: 1.4, x: 0.35, pmin: 1, pmax: 3.5, r: 0.6, h: 0.2, price: 25000, plants: ['Gốc cây bụi', 'Cây ăn trái nhỏ', 'Chậu lớn'] }),
    cnShrub:      em('Hàng Trung Quốc', 'Trung Quốc', 'Shrubbler 8 tia điều chỉnh cắm cọc (giá rẻ)', 'Nhỏ giọt', 'bubbler', { qn: 30, pn: 1.5, pmin: 0.5, pmax: 3, r: 0.5, h: 0.2, price: 2500, plants: ['Chậu lớn', 'Bồn hoa', 'Gốc cây'] })
  });
  add(C.TIMERS, {
    orbBuddy:     tm('Orbit', 'Mỹ', 'Orbit Buddy timer vòi 1 cửa (pin 9V)', { power: 'pin 9V', valve: 'built-in', tap: true, prog: 1, starts: 4, feat: ['Gắn vòi', 'Núm xoay, màn hình số'], price: 900000 }),
    orbBuddy2:    tm('Orbit', 'Mỹ', 'Orbit Buddy II timer vòi 2 cửa (pin)', { zones: 2, power: 'pin AA', valve: 'built-in', tap: true, prog: 2, starts: 4, rain: true, feat: ['2 đầu ra độc lập', 'Gắn vòi', 'Hoãn mưa'], price: 1400000 }),
    gal9001bt:    tm('Galcon', 'Israel', 'Galcon 9001BT timer vòi Bluetooth', { power: 'pin 9V', valve: 'built-in', tap: true, prog: 1, starts: 4, feat: ['Gắn vòi', 'App Galcon Bluetooth'], price: 1900000 }),
    gal7101:      tm('Galcon', 'Israel', 'Galcon 7101D gắn van 1 khu, pin 9V', { power: 'pin 9V', valve: '9V latching', prog: 1, starts: 4, feat: ['Lắp ngay trên van', 'Chống nước'], price: 2000000 }),
    galDC4:       tm('Galcon', 'Israel', 'Galcon DC-4S 4 khu, pin 9V', { zones: 4, prog: 4, starts: 4, power: 'pin 9V', valve: '9V latching', rain: true, feat: ['Không cần điện lưới', 'Ngoài trời'], price: 4200000 }),
    galDC6:       tm('Galcon', 'Israel', 'Galcon DC-6S 6 khu, pin 9V', { zones: 6, prog: 4, starts: 4, power: 'pin 9V', valve: '9V latching', rain: true, feat: ['Không cần điện lưới', 'Ngoài trời'], price: 5200000 }),
    galAC6:       tm('Galcon', 'Israel', 'Galcon 8056S AC-6S 6 khu 24VAC', { zones: 6, prog: 4, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Rơ-le bơm/van tổng', 'Điều chỉnh theo mùa %'], price: 3600000 }),
    galGsi:       tm('Galcon', 'Israel', 'Galcon GSI bộ điều khiển Wi-Fi 12 khu', { zones: 12, prog: 6, starts: 6, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Điều khiển qua đám mây', 'Cảm biến lưu lượng'], price: 9000000 })
  });
  add(C.PIPES, {
    vnLdpe16:     pipe('Hàng Việt Nam', 'Việt Nam', 'Ống LDPE 16 mm Việt Nam (dày 1,2)', 16, 13.6, 'pe16', 'lateral', 'nối gai/khóa ren', 3500, '#151515'),
    vnLdpe16t:    pipe('Hàng Việt Nam', 'Việt Nam', 'Ống LDPE 16 mm Việt Nam (dày 0,9, loại mỏng)', 16, 14.2, 'pe16', 'lateral', 'nối gai/khóa ren', 2500, '#151515'),
    vnLdpe20:     pipe('Hàng Việt Nam', 'Việt Nam', 'Ống LDPE 20 mm Việt Nam (dày 1,5)', 20, 17, 'pe20', 'lateral', 'nối gai/khóa ren', 5000, '#151515'),
    vnLdpe25:     pipe('Hàng Việt Nam', 'Việt Nam', 'Ống LDPE 25 mm Việt Nam (dày 1,8)', 25, 21.4, 'pe25', 'main', 'nối khóa ren', 7500, '#151515'),
    nfLdpe20:     pipe('Netafim', 'Israel', 'Ống LDPE 20 mm Netafim', 20, 17.4, 'pe20', 'lateral', 'nối gai/khóa ren', 9000, '#151515'),
    nfLdpe25:     pipe('Netafim', 'Israel', 'Ống LDPE 25 mm Netafim', 25, 21.8, 'pe25', 'main', 'nối khóa ren', 13000, '#151515'),
    plaLdpe16:    pipe('Plastro', 'Israel', 'Ống LDPE 16 mm Plastro', 16, 13.8, 'pe16', 'lateral', 'nối gai/khóa ren', 6000, '#151515'),
    plaLdpe20:    pipe('Plastro', 'Israel', 'Ống LDPE 20 mm Plastro', 20, 17.4, 'pe20', 'lateral', 'nối gai/khóa ren', 8500, '#151515'),
    metLdpe16:    pipe('Metzer', 'Israel', 'Ống LDPE 16 mm Metzer', 16, 13.8, 'pe16', 'lateral', 'nối gai/khóa ren', 6000, '#151515'),
    metLdpe20:    pipe('Metzer', 'Israel', 'Ống LDPE 20 mm Metzer', 20, 17.4, 'pe20', 'lateral', 'nối gai/khóa ren', 8500, '#151515')
  });
  if (!ORIGINS.includes('Chưa xác định')) ORIGINS.splice(ORIGINS.length - 1, 0, 'Chưa xác định');

  C.ORIGINS = ORIGINS;
  return C;
});
