/*
 * Thư viện thiết bị tưới: ống, phụ kiện, béc, bơm, bộ hẹn giờ, van, lọc, cảm biến, bồn.
 * Thông số và giá là giá trị THAM KHẢO phổ biến trên thị trường Việt Nam; sửa theo nhãn sản phẩm thật.
 * Dùng chung cho trình duyệt (window.TuoiCatalog) và Node (require('./catalog.js')).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiCatalog = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Ống ----------
   * od/id: đường kính ngoài/trong (mm); fam: họ phụ kiện; group: micro (dây béc) / lateral (ống nhánh) / main (ống chính)
   * join: cách nối; price: đ/m; col: màu hiển thị */
  const PIPES = {
    pe3x5: { name: 'Ống 3/5 mm (dây 3 ly)',          od: 5,  id: 3,    fam: 'barb3', group: 'micro',   join: 'nối gai',          price: 1200,  col: '#1b1b1b' },
    t4:    { name: 'Ống 4/7 mm (dây 4 ly)',          od: 7,  id: 4,    fam: 'barb4', group: 'micro',   join: 'nối gai',          price: 1500,  col: '#1b1b1b' },
    pu6:   { name: 'Ống 6 mm (4/6, cắm nhanh)',      od: 6,  id: 4,    fam: 'push6', group: 'micro',   join: 'nút cắm nhanh',    price: 3500,  col: '#e8e8e8' },
    pu8:   { name: 'Ống 8 mm (6/8, cắm nhanh)',      od: 8,  id: 6,    fam: 'push8', group: 'micro',   join: 'nút cắm nhanh',    price: 5000,  col: '#e8e8e8' },
    pe16:  { name: 'Ống PE 16 mm',                   od: 16, id: 13.6, fam: 'pe16',  group: 'lateral', join: 'nối gai/khóa ren', price: 4000,  col: '#222' },
    pe20:  { name: 'Ống PE 20 mm',                   od: 20, id: 16.6, fam: 'pe20',  group: 'lateral', join: 'nối khóa ren',     price: 6000,  col: '#222' },
    pe25:  { name: 'Ống PE 25 mm',                   od: 25, id: 21.0, fam: 'pe25',  group: 'main',    join: 'nối khóa ren',     price: 9000,  col: '#222' },
    pe32:  { name: 'Ống PE 32 mm',                   od: 32, id: 27.2, fam: 'pe32',  group: 'main',    join: 'nối khóa ren',     price: 14000, col: '#222' },
    pvc21: { name: 'Ống PVC Ø21',                    od: 21, id: 18.0, fam: 'pvc21', group: 'main',    join: 'dán keo',          price: 8000,  col: '#bfc7cc' },
    pvc27: { name: 'Ống PVC Ø27',                    od: 27, id: 23.0, fam: 'pvc27', group: 'main',    join: 'dán keo',          price: 11000, col: '#bfc7cc' },
    pvc34: { name: 'Ống PVC Ø34',                    od: 34, id: 29.5, fam: 'pvc34', group: 'main',    join: 'dán keo',          price: 15000, col: '#bfc7cc' },
    pvc42: { name: 'Ống PVC Ø42',                    od: 42, id: 38.0, fam: 'pvc42', group: 'main',    join: 'dán keo',          price: 21000, col: '#bfc7cc' },
    pvc49: { name: 'Ống PVC Ø49',                    od: 49, id: 44.2, fam: 'pvc49', group: 'main',    join: 'dán keo',          price: 28000, col: '#bfc7cc' },
    ppr20: { name: 'Ống PPR 20 (PN20)',              od: 20, id: 14.4, fam: 'ppr20', group: 'main',    join: 'hàn nhiệt',        price: 16000, col: '#2e8b57' },
    ppr25: { name: 'Ống PPR 25 (PN20)',              od: 25, id: 18.0, fam: 'ppr25', group: 'main',    join: 'hàn nhiệt',        price: 24000, col: '#2e8b57' }
  };
  for (const k in PIPES) { PIPES[k].key = k; PIPES[k].eps = 0.0015; }

  /* ---------- Phụ kiện theo họ ống ---------- */
  const FIT_KINDS = {
    elbow: 'Co 90°', tee: 'Tê', cross: 'Thập', cap: 'Bịt cuối', coupling: 'Nối thẳng', reducer: 'Nối giảm',
    rtee: 'Tê giảm', male: 'Nối ren ngoài', female: 'Nối ren trong', valve: 'Van khóa', start: 'Khởi thủy', saddle: 'Tê ren cắm béc'
  };
  const FAM = {
    barb3: { size: '3 ly',   label: 'nhựa nối gai 3 ly', base: 600,  kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'valve', 'start'] },
    barb4: { size: '4 ly',   label: 'nhựa nối gai 4 ly', base: 800,  kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'valve', 'start'] },
    push6: { size: '6 mm',   label: 'nút cắm nhanh 6 mm', base: 6000, kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'valve', 'start', 'male'] },
    push8: { size: '8 mm',   label: 'nút cắm nhanh 8 mm', base: 8000, kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'valve', 'start', 'male'] },
    pe16:  { size: '16 mm',  label: 'PE 16 nối gai/khóa ren', base: 2500, kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'reducer', 'male', 'female', 'valve', 'start', 'saddle'] },
    pe20:  { size: '20 mm',  label: 'PE 20 khóa ren', base: 6000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'start', 'saddle'] },
    pe25:  { size: '25 mm',  label: 'PE 25 khóa ren', base: 9000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'saddle'] },
    pe32:  { size: '32 mm',  label: 'PE 32 khóa ren', base: 14000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'saddle'] },
    pvc21: { size: 'Ø21',    label: 'PVC dán keo', base: 2500, kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'reducer', 'male', 'female', 'valve', 'saddle'] },
    pvc27: { size: 'Ø27',    label: 'PVC dán keo', base: 3500, kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'saddle'] },
    pvc34: { size: 'Ø34',    label: 'PVC dán keo', base: 5500, kinds: ['elbow', 'tee', 'cross', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'saddle'] },
    pvc42: { size: 'Ø42',    label: 'PVC dán keo', base: 8000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'saddle'] },
    pvc49: { size: 'Ø49',    label: 'PVC dán keo', base: 11000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve', 'saddle'] },
    ppr20: { size: 'PPR 20', label: 'PPR hàn nhiệt', base: 4000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'male', 'female', 'valve'] },
    ppr25: { size: 'PPR 25', label: 'PPR hàn nhiệt', base: 6000, kinds: ['elbow', 'tee', 'cap', 'coupling', 'reducer', 'rtee', 'male', 'female', 'valve'] }
  };
  const KIND_MUL = { elbow: 1, tee: 1.3, cross: 1.7, cap: 0.6, coupling: 0.8, reducer: 1.1, rtee: 1.5, male: 1, female: 1, valve: 4, start: 1.2, saddle: 1.6 };
  const isMicro = f => /^(barb|push)/.test(f);

  // Tên phụ kiện cụ thể. a, b: khóa ống (b cho nối giảm/tê giảm/khởi thủy: ống chủ)
  function fitting(kind, a, b) {
    const pa = PIPES[a] || PIPES.pe16, fa = FAM[pa.fam], pb = b ? PIPES[b] : null, fb = pb ? FAM[pb.fam] : null;
    let name;
    if (kind === 'start' && isMicro(pa.fam)) {
      name = pa.fam.startsWith('push')
        ? `Khởi thủy cắm nhanh ${fb ? fb.size : '16 mm'} → ống ${fa.size}`
        : `Khởi thủy ${fa.size} (đục lỗ ống ${fb ? fb.size : '16 mm'})`;
    } else if (kind === 'start') name = `Khởi thủy ${fa.size} (nối ống PVC/ống mềm)`;
    else if ((kind === 'reducer' || kind === 'rtee') && pb) {
      const big = pa.od >= pb.od ? pa : pb, small = big === pa ? pb : pa, fbig = FAM[big.fam], fsm = FAM[small.fam];
      const cross = big.fam.slice(0, 2) !== small.fam.slice(0, 2);
      name = `${FIT_KINDS[kind]} ${fbig.size} → ${fsm.size}${cross ? ' (chuyển ren)' : ''}`;
    } else if (kind === 'saddle') name = `Tê ren trong ${fa.size} × 1/2" (gắn béc)`;
    else if (kind === 'male') name = `Nối ren ngoài ${fa.size} × ${pa.od <= 21 ? '1/2"' : pa.od <= 27 ? '3/4"' : '1"'}`;
    else if (kind === 'female') name = `Nối ren trong ${fa.size} × ${pa.od <= 21 ? '1/2"' : pa.od <= 27 ? '3/4"' : '1"'}`;
    else name = `${FIT_KINDS[kind] || kind} ${fa.size}`;
    const base = Math.max(fa.base, fb && !isMicro(pb.fam) ? fb.base * 0.5 : 0);
    return { kind, name, family: fa.label, price: Math.round(base * (KIND_MUL[kind] || 1) / 100) * 100 };
  }
  function fittingsFor(pipeKey) {
    const p = PIPES[pipeKey]; if (!p) return [];
    return FAM[p.fam].kinds.map(k => fitting(k, pipeKey, k === 'start' && isMicro(p.fam) ? 'pe16' : k === 'reducer' || k === 'rtee' ? smaller(pipeKey) : null));
  }
  function smaller(k) {
    const order = ['pe16', 'pe20', 'pe25', 'pe32'], pv = ['pvc21', 'pvc27', 'pvc34', 'pvc42', 'pvc49'], pp = ['ppr20', 'ppr25'];
    for (const o of [order, pv, pp]) { const i = o.indexOf(k); if (i > 0) return o[i - 1]; if (i === 0) return o === order ? 'pe16' : o === pv ? 'pe20' : 'pe20'; }
    return 'pe16';
  }

  /* ---------- Béc tưới ----------
   * qn: L/h tại pn (bar); x: số mũ (0 = bù áp); pmin/pmax (bar); r: bán kính tưới (m); pat: kiểu tưới
   * conn: kiểu nối (barb4: dây 4 ly, push6: ống 6 mm, inline: béc trong ống, thread: ren 1/2"); arc: góc phun mặc định
   * plants: loại cây phù hợp; h: độ cao lắp gợi ý (m); price: đ/cái */
  const PATTERNS = {
    drip: 'Nhỏ giọt tại gốc', dripline: 'Dây nhỏ giọt theo hàng', bubbler: 'Tia sủi tại gốc', mist: 'Phun sương',
    spray: 'Phun mưa cố định', rotor: 'Phun xoay tia', impact: 'Cánh đập xoay'
  };
  const EMITTERS = {
    pc2:       { name: 'Nhỏ giọt bù áp 2 L/h',              cat: 'Nhỏ giọt',     pat: 'drip',     qn: 2,    pn: 1,   x: 0,    pc: true, pmin: 0.7, pmax: 4,   r: 0.2,  conn: 'barb4', h: 0.2, price: 2500,  plants: ['Chậu cảnh nhỏ', 'Sen đá, xương rồng (ít nước)', 'Bonsai', 'Rau gia vị chậu'] },
    pc4:       { name: 'Nhỏ giọt bù áp 4 L/h',              cat: 'Nhỏ giọt',     pat: 'drip',     qn: 4,    pn: 1,   x: 0,    pc: true, pmin: 0.7, pmax: 4,   r: 0.25, conn: 'barb4', h: 0.2, price: 2500,  plants: ['Chậu cảnh vừa', 'Rau thùng xốp', 'Hoa giấy, hoa hồng chậu', 'Cây nội thất'] },
    pc8:       { name: 'Nhỏ giọt bù áp 8 L/h',              cat: 'Nhỏ giọt',     pat: 'drip',     qn: 8,    pn: 1,   x: 0,    pc: true, pmin: 0.7, pmax: 4,   r: 0.3,  conn: 'barb4', h: 0.2, price: 2500,  plants: ['Chậu lớn', 'Cây ăn trái trồng chậu', 'Cây công trình mới trồng'] },
    arrow:     { name: 'Cắm cọc mũi tên 2 L/h',              cat: 'Nhỏ giọt',     pat: 'drip',     qn: 2,    pn: 1,   x: 0.5,  pmin: 0.5, pmax: 2.5, r: 0.15, conn: 'barb4', h: 0.1, price: 1500,  plants: ['Chậu nhỏ, giá thể', 'Dâu tây', 'Lan đất', 'Cây giống bầu'] },
    adj8:      { name: 'Nhỏ giọt 8 tia điều chỉnh',          cat: 'Nhỏ giọt',     pat: 'bubbler',  qn: 20,   pn: 1,   x: 0.5,  pmin: 0.3, pmax: 3,   r: 0.35, conn: 'barb4', h: 0.2, price: 2000,  plants: ['Chậu lớn', 'Gốc cây ăn trái nhỏ', 'Hoa hồng, hoa giấy', 'Cây bụi'] },
    bubbler:   { name: 'Béc sủi gốc 1/2" (bubbler)',          cat: 'Nhỏ giọt',     pat: 'bubbler',  qn: 60,   pn: 1.5, x: 0.5,  pmin: 1,   pmax: 3.5, r: 0.5,  conn: 'thread', h: 0.15, price: 25000, plants: ['Gốc cây ăn trái', 'Cây bóng mát mới trồng', 'Bồn cây đô thị'] },
    line16:    { name: 'Dây nhỏ giọt 16 mm, 1,6 L/h/lỗ',      cat: 'Dây nhỏ giọt', pat: 'dripline', qn: 1.6,  pn: 1,   x: 0.46, pmin: 0.5, pmax: 2.5, r: 0.25, conn: 'inline', h: 0,  price: 0, inline: true, plants: ['Luống rau ăn lá', 'Cà chua, ớt, dưa leo', 'Hàng rào cây', 'Dâu tây luống'] },
    line16pc:  { name: 'Dây nhỏ giọt bù áp 16 mm, 2 L/h/lỗ', cat: 'Dây nhỏ giọt', pat: 'dripline', qn: 2,    pn: 1.5, x: 0,    pc: true, pmin: 0.6, pmax: 3.5, r: 0.3, conn: 'inline', h: 0, price: 0, inline: true, plants: ['Luống dài, đất dốc', 'Dưa lưới, cà chua nhà màng', 'Cây ăn trái theo hàng'] },
    tape:      { name: 'Băng tưới nhỏ giọt 16 mm (tape)',     cat: 'Dây nhỏ giọt', pat: 'dripline', qn: 1.0,  pn: 0.8, x: 0.5,  pmin: 0.3, pmax: 1.0, r: 0.2,  conn: 'inline', h: 0,  price: 0, inline: true, plants: ['Rau màu ngắn ngày', 'Dưa hấu, bí', 'Ruộng/vườn lớn áp thấp'] },
    mist1:     { name: 'Phun sương đơn (nối 4 ly)',          cat: 'Phun sương',   pat: 'mist',     qn: 8,    pn: 3,   x: 0.5,  pmin: 2,   pmax: 6,   r: 0.8,  conn: 'barb4', h: 1.8, price: 6000,  plants: ['Lan treo', 'Dương xỉ, rêu', 'Tiểu cảnh, sân vườn mini', 'Làm mát ban công'] },
    mist6:     { name: 'Phun sương cắm nhanh 6 mm 0,3 ly',    cat: 'Phun sương',   pat: 'mist',     qn: 6,    pn: 5,   x: 0.5,  pmin: 3,   pmax: 8,   r: 0.7,  conn: 'push6', h: 2.2, price: 12000, plants: ['Nhà lan', 'Trại nấm', 'Làm mát quán, sân'] },
    mist4:     { name: 'Phun sương 4 hướng, 4×7,5 L/h',      cat: 'Phun sương',   pat: 'mist',     qn: 30,   pn: 4,   x: 0.5,  pmin: 3,   pmax: 5,   r: 1.5,  conn: 'barb4', h: 2.0, price: 15000, plants: ['Vườn ươm', 'Nhà màng', 'Lan, cây giống'] },
    spray:     { name: 'Phun mưa mini cắm cọc 360°',         cat: 'Phun mưa',     pat: 'spray',    qn: 40,   pn: 1.5, x: 0.5,  pmin: 1,   pmax: 2.5, r: 1,    conn: 'barb4', h: 0.3, arc: 360, price: 3000, plants: ['Bồn hoa', 'Rau mầm, cây con', 'Thảm cỏ nhỏ'] },
    spray180:  { name: 'Phun mưa mini 180° (sát tường)',     cat: 'Phun mưa',     pat: 'spray',    qn: 22,   pn: 1.5, x: 0.5,  pmin: 1,   pmax: 2.5, r: 1,    conn: 'barb4', h: 0.3, arc: 180, price: 3000, plants: ['Bồn hoa sát tường', 'Ban công dài', 'Viền lối đi'] },
    butterfly: { name: 'Béc bướm xoay 360°',                 cat: 'Phun mưa',     pat: 'rotor',    qn: 100,  pn: 2,   x: 0.5,  pmin: 1.2, pmax: 3,   r: 3,    conn: 'barb4', h: 0.5, arc: 360, price: 6000, plants: ['Luống rau ăn lá', 'Vườn ươm', 'Cỏ sân nhỏ'] },
    hang:      { name: 'Béc xoay treo ngược (nhà màng)',     cat: 'Phun mưa',     pat: 'rotor',    qn: 70,   pn: 2,   x: 0.5,  pmin: 1.5, pmax: 3.5, r: 3.5,  conn: 'barb4', h: 2.2, arc: 360, price: 20000, plants: ['Rau thủy canh, rau mầm', 'Vườn ươm', 'Nhà lưới'] },
    popup:     { name: 'Béc tưới cỏ pop-up 1/2" (phun cố định)', cat: 'Phun mưa',  pat: 'spray',    qn: 500,  pn: 2,   x: 0.5,  pmin: 1.5, pmax: 3.5, r: 3.7,  conn: 'thread', h: 0,  arc: 360, price: 80000, plants: ['Bãi cỏ', 'Thảm cỏ lá gừng, nhung', 'Hoa nền'] },
    popupR:    { name: 'Béc pop-up xoay tia 3/4" (rotor)',   cat: 'Phun mưa',     pat: 'rotor',    qn: 900,  pn: 3,   x: 0.5,  pmin: 2,   pmax: 4.5, r: 10,   conn: 'thread', h: 0,  arc: 360, price: 250000, plants: ['Sân cỏ lớn', 'Sân golf mini', 'Công viên'] },
    impact:    { name: 'Béc cánh đập 1/2"',                  cat: 'Phun mưa',     pat: 'impact',   qn: 1000, pn: 2.5, x: 0.5,  pmin: 2,   pmax: 4,   r: 10,   conn: 'thread', h: 0.8, arc: 360, price: 60000, plants: ['Sân cỏ, sân bóng', 'Vườn cây ăn trái', 'Rẫy cà phê, tiêu'] }
  };
  for (const k in EMITTERS) EMITTERS[k].key = k;

  /* ---------- Bơm ----------
   * hmax (m), qmax (L/phút), w (W), n: dạng đường cong H = Hmax·(1−(Q/Qmax)^n), suct: khả năng tự hút (m), volt */
  const PUMP_TYPES = { sub: 'Bơm chìm', dia: 'Bơm màng mini', per: 'Bơm đẩy cao / tăng áp', cen: 'Bơm ly tâm', ms: 'Bơm đa tầng cánh', well: 'Bơm hỏa tiễn giếng khoan', solar: 'Bơm năng lượng mặt trời' };
  const P = (type, name, hmax, qmax, w, volt, extra) => Object.assign({ type, name, hmax, qmax, w, volt, n: { sub: 2, dia: 1, per: 1.3, cen: 2, ms: 1.8, well: 1.8, solar: 1.5 }[type], sub: type === 'sub' || type === 'well', suct: { sub: 0, dia: 2, per: 8, cen: 7, ms: 6, well: 0, solar: 3 }[type] }, extra || {});
  const PUMPS = {
    sub3:    P('sub', 'Bơm chìm mini USB 3W', 1, 3.3, 3, '5V', { price: 60000 }),
    sub12:   P('sub', 'Bơm chìm mini 12V 5W', 3, 4, 5, '12V', { price: 90000 }),
    sub25:   P('sub', 'Bơm chìm 220V 25W', 2, 20, 25, '220V', { price: 180000 }),
    sub40:   P('sub', 'Bơm chìm 220V 40W (hòn non bộ)', 3, 40, 40, '220V', { price: 250000 }),
    sub60:   P('sub', 'Bơm chìm 220V 60W', 3.5, 50, 60, '220V', { price: 320000 }),
    sub100:  P('sub', 'Bơm chìm 220V 100W', 4.5, 80, 100, '220V', { price: 450000 }),
    sub250:  P('sub', 'Bơm chìm nước sạch 250W', 9, 120, 250, '220V', { price: 900000 }),
    dia36:   P('dia', 'Bơm màng 12V 36W', 45, 2.5, 36, '12V', { price: 250000 }),
    dia60:   P('dia', 'Bơm màng 12V 60W (áp lực mini)', 60, 4, 60, '12V', { price: 320000 }),
    dia80:   P('dia', 'Bơm màng 12V 80W', 65, 5, 80, '12V', { price: 420000 }),
    dia100:  P('dia', 'Bơm màng 24V 100W', 70, 6, 100, '24V', { price: 520000 }),
    dia150:  P('dia', 'Bơm màng 24V 150W', 80, 8, 150, '24V', { price: 750000 }),
    per125:  P('per', 'Bơm đẩy cao 125W', 20, 30, 125, '220V', { price: 950000 }),
    per150:  P('per', 'Bơm đẩy cao 150W', 24, 32, 150, '220V', { price: 1100000 }),
    per200:  P('per', 'Bơm đẩy cao 200W', 30, 35, 200, '220V', { price: 1350000 }),
    per250:  P('per', 'Bơm đẩy cao 250W', 35, 38, 250, '220V', { price: 1600000 }),
    per300:  P('per', 'Bơm đẩy cao 300W', 38, 40, 300, '220V', { price: 1850000 }),
    per370:  P('per', 'Bơm đẩy cao 370W (0,5 HP)', 40, 42, 370, '220V', { price: 2100000 }),
    per550:  P('per', 'Bơm đẩy cao 550W (0,75 HP)', 45, 48, 550, '220V', { price: 2600000 }),
    per750:  P('per', 'Bơm đẩy cao 750W (1 HP)', 50, 55, 750, '220V', { price: 3200000 }),
    cen370:  P('cen', 'Bơm ly tâm 370W (0,5 HP)', 20, 100, 370, '220V', { price: 1500000 }),
    cen750:  P('cen', 'Bơm ly tâm 750W (1 HP)', 32, 110, 750, '220V', { price: 2400000 }),
    cen1100: P('cen', 'Bơm ly tâm 1,1 kW (1,5 HP)', 38, 150, 1100, '220V', { price: 3300000 }),
    cen1500: P('cen', 'Bơm ly tâm 1,5 kW (2 HP)', 40, 200, 1500, '220V', { price: 4200000 }),
    cen2200: P('cen', 'Bơm ly tâm 2,2 kW (3 HP)', 45, 300, 2200, '380V', { price: 6500000 }),
    ms750:   P('ms', 'Bơm đa tầng 750W', 55, 60, 750, '220V', { price: 4200000 }),
    ms1100:  P('ms', 'Bơm đa tầng 1,1 kW', 70, 80, 1100, '220V', { price: 5600000 }),
    ms1500:  P('ms', 'Bơm đa tầng 1,5 kW', 85, 100, 1500, '220V', { price: 7200000 }),
    well370: P('well', 'Bơm hỏa tiễn 0,5 HP', 45, 40, 370, '220V', { price: 3200000 }),
    well750: P('well', 'Bơm hỏa tiễn 1 HP', 70, 60, 750, '220V', { price: 4800000 }),
    well1100:P('well', 'Bơm hỏa tiễn 1,5 HP', 90, 80, 1100, '220V', { price: 6200000 }),
    sol180:  P('solar', 'Bơm năng lượng mặt trời 24V 180W', 30, 30, 180, '24V DC', { price: 2800000 })
  };
  for (const k in PUMPS) PUMPS[k].key = k;

  /* ---------- Bộ hẹn giờ ----------
   * zones: số khu tối đa; prog: số chương trình; starts: số giờ bắt đầu/chương trình; step/min (phút) hoặc cycle (giây)
   * power: nguồn cấp van; valve: loại van tương thích; feat: tính năng */
  const T = (brand, name, o) => Object.assign({ brand, name, zones: 1, prog: 1, starts: 4, step: 1, min: 1, power: '220V', valve: 'relay', feat: [] }, o);
  const TIMERS = {
    digi:      T('Phổ thông', 'Timer điện tử 24h/tuần (bước 1 phút)', { prog: 1, starts: 8, valve: 'relay', feat: ['Đóng ngắt bơm 220V', '8–17 lần bật/tắt'] }),
    mech:      T('Phổ thông', 'Timer cơ 24h (bước 15 phút)', { starts: 48, step: 15, min: 15, valve: 'relay', feat: ['Không cần pin', 'Gạt chốt 15 phút'] }),
    cyc:       T('Phổ thông', 'Timer chu kỳ giây (phun sương)', { cycle: true, valve: 'relay', feat: ['Chạy giây / nghỉ phút', 'Khung giờ hoạt động'] }),
    ctrl:      T('Phổ thông', 'Bộ điều khiển nhiều khu 24VAC (8 khu)', { zones: 8, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', feat: ['Rơ-le khởi động bơm', 'Cảm biến mưa'] }),
    wifi:      T('Tuya / Smart Life', 'Công tắc Wi-Fi hẹn giờ (Tuya, Sonoff)', { prog: 1, starts: 8, valve: 'relay', feat: ['Điều khiển qua điện thoại', 'Đếm ngược giây'] }),
    tuyaValve: T('Tuya / Smart Life', 'Van tưới Wi-Fi gắn vòi 2 cửa', { zones: 2, prog: 4, starts: 4, power: 'pin AA', valve: 'built-in', tap: true, feat: ['Gắn trực tiếp vòi nước', 'Hoãn theo dự báo mưa'] }),
    tap:       T('Phổ thông', 'Timer van vòi dùng pin', { prog: 1, starts: 4, power: 'pin AA', valve: 'built-in', tap: true, feat: ['Gắn vòi nước máy', 'Không cần điện'] }),
    orbitBhyve:T('Orbit', 'Orbit B-hyve XR 8 khu (Wi-Fi)', { zones: 8, prog: 4, starts: 4, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Tự điều chỉnh theo thời tiết', 'Chu kỳ ngấm (cycle & soak)', 'App B-hyve'] }),
    orbitBhyve16:T('Orbit', 'Orbit B-hyve XR 16 khu (Wi-Fi)', { zones: 16, prog: 4, starts: 4, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Tự điều chỉnh theo thời tiết', 'App B-hyve'] }),
    orbitEasy: T('Orbit', 'Orbit Easy-Dial 6 khu', { zones: 6, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Núm xoay chọn chế độ', 'Điều chỉnh theo mùa %'] }),
    orbitHose: T('Orbit', 'Orbit timer vòi 1 cửa (pin)', { prog: 1, starts: 4, power: 'pin AA', valve: 'built-in', tap: true, feat: ['Gắn vòi', 'Chạy tay nhanh'] }),
    hunterX:   T('Hunter', 'Hunter X-Core 8 khu', { zones: 8, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Điều chỉnh theo mùa %', 'Hoãn do mưa'] }),
    hunterHC:  T('Hunter', 'Hunter Hydrawise Pro-HC 12 khu (Wi-Fi)', { zones: 12, prog: 6, starts: 6, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Theo thời tiết', 'Đo lưu lượng'] }),
    hunterNode:T('Hunter', 'Hunter NODE dùng pin 9V (1–4 khu)', { zones: 4, prog: 3, starts: 4, power: 'pin 9V', valve: '9V latching', feat: ['Không cần điện lưới', 'Van solenoid chốt 9V'] }),
    rbTM2:     T('Rain Bird', 'Rain Bird ESP-TM2 8 khu', { zones: 8, prog: 3, starts: 4, power: '24VAC', valve: '24VAC', seasonal: true, rain: true, pump: true, feat: ['Điều chỉnh theo mùa %', 'Cảm biến mưa'] }),
    rbRZX:     T('Rain Bird', 'Rain Bird ESP-RZXe 6 khu (Wi-Fi)', { zones: 6, prog: 6, starts: 6, power: '24VAC', valve: '24VAC', wifi: true, seasonal: true, rain: true, pump: true, feat: ['Lịch riêng từng khu', 'App Rain Bird'] }),
    gardena:   T('Gardena', 'Gardena Flex timer vòi', { prog: 1, starts: 6, power: 'pin AA', valve: 'built-in', tap: true, feat: ['Gắn vòi', 'Cảm biến ẩm đất (tùy chọn)'] }),
    galcon:    T('Galcon', 'Galcon 9001 dùng pin (1 khu)', { prog: 1, starts: 4, power: 'pin 9V', valve: '9V latching', feat: ['Lắp ngoài trời', 'Van chốt'] })
  };
  for (const k in TIMERS) TIMERS[k].key = k;

  /* ---------- Thiết bị khác ----------
   * kind: loại trên mặt bằng; dp: tổn thất (m) tại q0 (L/h), tỉ lệ q²; c: tổn thất cố định (m); minP: áp tối thiểu để mở (bar) */
  const EQUIP = {
    filterMini:{ kind: 'filter', name: 'Lọc lưới mini gắn ống 16 mm', dp: 3, q0: 600, price: 25000 },
    filter34:  { kind: 'filter', name: 'Lọc lưới 3/4" 120 mesh', dp: 3, q0: 3000, price: 90000 },
    filter1:   { kind: 'filter', name: 'Lọc đĩa 1" 120 mesh', dp: 3, q0: 5000, price: 220000 },
    tport:     { kind: 'valve', name: 'Cổng ra của timer vòi nhiều cổng (van gắn sẵn trong timer)', dp: 2.5, q0: 1500, minP: 0.5, power: 'built-in', price: 0 },
    sv24:      { kind: 'valve', name: 'Van điện từ 24VAC 3/4" (Orbit, Hunter PGV, Rain Bird)', dp: 3.4, q0: 2000, minP: 0.7, power: '24VAC', price: 450000 },
    sv24one:   { kind: 'valve', name: 'Van điện từ 24VAC 1"', dp: 3, q0: 4500, minP: 0.7, power: '24VAC', price: 650000 },
    sv220:     { kind: 'valve', name: 'Van điện từ 220V tác động trực tiếp 1/2"', dp: 4, q0: 1000, minP: 0, power: '220V', price: 180000 },
    sv12:      { kind: 'valve', name: 'Van điện từ 12V DC 1/2"', dp: 4, q0: 1000, minP: 0.2, power: '12V', price: 150000 },
    sv9:       { kind: 'valve', name: 'Van chốt 9V latching 3/4"', dp: 3.4, q0: 2000, minP: 0.7, power: '9V latching', price: 400000 },
    ball:      { kind: 'ball', name: 'Van khóa tay (van bi)', dp: 0.2, q0: 2000, price: 30000 },
    check:     { kind: 'check', name: 'Van một chiều', dp: 1, q0: 2000, c: 0.3, price: 45000 },
    prv:       { kind: 'prv', name: 'Van giảm áp', dp: 1, q0: 2000, set: 1.5, price: 350000 },
    air:       { kind: 'air', name: 'Van xả khí', price: 60000 },
    gauge:     { kind: 'gauge', name: 'Đồng hồ áp 0–6 bar', price: 70000 },
    psw:       { kind: 'psw', name: 'Rơ-le áp (tự ngắt bơm)', price: 150000 },
    tankP:     { kind: 'tankP', name: 'Bình tích áp 2 L', price: 250000 },
    float:     { kind: 'float', name: 'Phao điện chống cạn', price: 120000 },
    rain:      { kind: 'sensor', name: 'Cảm biến mưa', price: 350000 },
    soil:      { kind: 'sensor', name: 'Cảm biến độ ẩm đất', price: 400000 },
    venturi:   { kind: 'venturi', name: 'Bộ châm phân venturi 3/4"', dp: 5, q0: 1500, price: 180000 },
    meter:     { kind: 'meter', name: 'Đồng hồ nước', dp: 1, q0: 2500, price: 0 },
    box:       { kind: 'box', name: 'Hộp van tưới', price: 150000 },
    wire:      { kind: 'wire', name: 'Dây điện van 2×0,75 (đ/m)', price: 6000 },
    stake:     { kind: 'stake', name: 'Cọc cắm giữ béc/dây', price: 800 }
  };
  for (const k in EQUIP) EQUIP[k].key = k;

  /* ---------- Nguồn nước ---------- */
  const SOURCES = {
    tap:    { name: 'Nước máy (đường ống thành phố)', hint: 'Áp đo khi đóng vòi và lưu lượng khi mở hết vòi' },
    roof:   { name: 'Bồn nước trên mái (tự chảy)', hint: 'Cột nước = cao độ mặt nước trong bồn trừ cao độ béc' },
    ground: { name: 'Bể/bồn đặt dưới đất', hint: 'Cần bơm; mặt nước cao hơn bơm thì bơm không phải hút' },
    well:   { name: 'Giếng khoan/giếng đào', hint: 'Nhập độ sâu mặt nước tĩnh' },
    main:   { name: 'Nước thủy cục vào nhà (sau đồng hồ)', hint: 'Áp đường ống cấp nước thành phố tại đồng hồ, thường 0,5–1,5 bar; lên cao mỗi 10 m mất khoảng 1 bar' },
    stub:   { name: 'Ống chờ có sẵn (ren trong Ø21 / Ø27 / Ø34)', hint: 'Nhà để sẵn đầu ống chờ cho hệ tưới: chọn cỡ, áp đo tại đầu ống khi đóng; áp thấp (cấp từ bồn mái) thì thêm bơm tăng áp ngay sau ống chờ' },
    floortap: { name: 'Vòi nước ở tầng (cấp từ bồn mái hoặc thủy cục)', hint: 'Áp tại vòi tính từ nguồn cấp của nhà: mực nước bồn mái hoặc áp thủy cục, trừ chênh cao và ma sát ống cấp trong nhà' }
  };
  const TANKS = [{ L: 300, d: 0.7, h: 0.9 }, { L: 500, d: 0.76, h: 1.2 }, { L: 1000, d: 0.96, h: 1.5 }, { L: 1500, d: 1.12, h: 1.65 }, { L: 2000, d: 1.2, h: 1.85 }];

  /* ---------- Nhu cầu nước theo cây ---------- */
  const NEEDS = [
    { name: 'Chậu nhỏ Ø15–20 cm', v: 0.3, u: 'L' }, { name: 'Chậu vừa Ø25–35 cm', v: 1, u: 'L' }, { name: 'Chậu lớn Ø40–60 cm', v: 3, u: 'L' },
    { name: 'Cây bụi, cây ăn trái nhỏ', v: 8, u: 'L' }, { name: 'Cây ăn trái trưởng thành', v: 30, u: 'L' },
    { name: 'Rau ăn lá', v: 5, u: 'mm' }, { name: 'Bãi cỏ', v: 5, u: 'mm' }, { name: 'Bồn hoa', v: 4, u: 'mm' }, { name: 'Lan, dương xỉ (phun sương)', v: 1, u: 'mm' }
  ];

  // Gợi ý béc theo tên cây (tra ngược)
  function emittersForPlant(q) {
    q = String(q || '').toLowerCase();
    return Object.values(EMITTERS).filter(e => e.plants.some(p => p.toLowerCase().includes(q)) || e.name.toLowerCase().includes(q));
  }

  return { PIPES, FAM, FIT_KINDS, fitting, fittingsFor, isMicro, PATTERNS, EMITTERS, PUMP_TYPES, PUMPS, TIMERS, EQUIP, SOURCES, TANKS, NEEDS, emittersForPlant };
}));
