/* Thư viện của người dùng: sửa thông số, thêm thiết bị mới, lưu trong trình duyệt và áp vào thư viện chung */
(function () {
  'use strict';
  const C = window.TuoiCatalog;
  const KEY = 'tuoi-thu-vien-nguoi-dung-v1';
  const CAT = { pipe: C.PIPES, em: C.EMITTERS, pump: C.PUMPS, timer: C.TIMERS, eq: C.EQUIP, fam: C.FAM };
  const NAME = { pipe: 'Ống', em: 'Béc', pump: 'Máy bơm', timer: 'Bộ hẹn giờ', eq: 'Van, lọc, cảm biến', fam: 'Họ phụ kiện' };
  // bản gốc của thư viện có sẵn để khôi phục
  const BASE = {};
  for (const [c, o] of Object.entries(CAT)) BASE[c] = JSON.parse(JSON.stringify(o));

  const opt = o => Object.entries(o).map(([k, v]) => [k, v]);
  const origins = () => C.ORIGINS || ['Phổ thông'];
  const EQ_KINDS = { filter: 'Lọc', valve: 'Van điện từ', ball: 'Van khóa tay', check: 'Van một chiều', prv: 'Van giảm áp', air: 'Van xả khí', gauge: 'Đồng hồ áp', psw: 'Rơ-le áp', tankP: 'Bình tích áp', float: 'Phao', sensor: 'Cảm biến', venturi: 'Châm phân', meter: 'Đồng hồ nước', box: 'Hộp van', wire: 'Dây điện', stake: 'Cọc cắm', seq: 'Van chia khu thủy lực', panel: 'Tủ điện', kit: 'Bộ tưới trọn gói', part: 'Phụ kiện lắp đặt', tool: 'Dụng cụ thi công', hose: 'Vòi xịt, súng tưới tay' };
  // Trường nhập cho từng nhóm: [khóa, nhãn, kiểu, tùy chọn/đơn vị]
  const common = [['name', 'Tên thiết bị', 'text'], ['brand', 'Hãng', 'text'], ['origin', 'Xuất xứ', 'list', origins], ['price', 'Đơn giá', 'num', 'đ']];
  // ghi chú nhận biết thiết bị: nguồn (trang bán), đường dẫn sản phẩm, thông số ghi trên trang
  const info = [['src', 'Nguồn / nơi bán', 'text'], ['url', 'Đường dẫn sản phẩm', 'text'], ['note', 'Ghi chú nhận biết (thông số trên trang bán, mã hàng…)', 'note']];
  const SCHEMA = {
    pipe: [...common,
      ['od', 'Đường kính ngoài', 'num', 'mm'], ['id', 'Đường kính trong', 'num', 'mm'],
      ['group', 'Nhóm', 'sel', () => [['micro', 'Dây nối béc'], ['lateral', 'Ống nhánh'], ['main', 'Ống chính']]],
      ['fam', 'Họ phụ kiện', 'sel', () => Object.entries(C.FAM).map(([k, f]) => [k, `${f.size} – ${f.label}`])],
      ['join', 'Kiểu nối', 'text'], ['eps', 'Độ nhám', 'num', 'mm'], ['col', 'Màu trên bản vẽ', 'color'], ...info],
    em: [...common,
      ['cat', 'Nhóm', 'sel', () => [...new Set(Object.values(C.EMITTERS).map(e => e.cat))].map(c => [c, c])],
      ['pat', 'Kiểu tưới', 'sel', () => opt(C.PATTERNS)],
      ['qn', 'Lưu lượng định mức', 'num', 'L/h'], ['pn', 'tại áp', 'num', 'bar'], ['x', 'Số mũ x (0 = bù áp)', 'num', ''],
      ['pc', 'Bù áp', 'chk'], ['pmin', 'Áp tối thiểu', 'num', 'bar'], ['pmax', 'Áp tối đa', 'num', 'bar'],
      ['r', 'Bán kính tưới', 'num', 'm'], ['arc', 'Góc phun', 'num', '°'], ['h', 'Cao hơn ống', 'num', 'm'],
      ['conn', 'Kiểu nối', 'sel', () => [['barb4', 'Gai 4 ly qua dây 4/7'], ['push6', 'Cắm nhanh 6 mm'], ['inline', 'Liền trong ống (dây nhỏ giọt)'], ['thread', 'Ren 1/2" trên tê ren']]],
      ['plants', 'Cây phù hợp (cách nhau bằng dấu phẩy)', 'list-text'], ...info],
    pump: [...common,
      ['type', 'Loại bơm', 'sel', () => opt(C.PUMP_TYPES)],
      ['hmax', 'Cột áp tối đa', 'num', 'm'], ['qmax', 'Lưu lượng tối đa', 'num', 'L/ph'], ['w', 'Công suất', 'num', 'W'],
      ['volt', 'Điện áp', 'text'], ['n', 'Số mũ đường cong n', 'num', ''], ['suct', 'Tự hút sâu', 'num', 'm'], ['sub', 'Bơm đặt chìm', 'chk'], ...info],
    timer: [['brand', 'Hãng', 'text'], ['name', 'Tên', 'text'], ['origin', 'Xuất xứ', 'list', origins], ['price', 'Đơn giá', 'num', 'đ'],
      ['zones', 'Số khu', 'num', ''], ['prog', 'Số chương trình', 'num', ''], ['starts', 'Giờ bắt đầu / chương trình', 'num', ''],
      ['step', 'Bước thời gian', 'num', 'phút'], ['min', 'Thời gian tối thiểu', 'num', 'phút'],
      ['power', 'Nguồn', 'text'], ['valve', 'Ngõ ra van', 'sel', () => [['relay', 'Rơ-le 220V'], ['24VAC', '24VAC'], ['9V latching', 'Van chốt 9V'], ['built-in', 'Van gắn vòi có sẵn']]],
      ['cycle', 'Timer chu kỳ giây', 'chk'], ['wifi', 'Wi-Fi / app', 'chk'], ['seasonal', '% theo mùa', 'chk'], ['rain', 'Cảm biến mưa', 'chk'], ['pump', 'Rơ-le khởi động bơm', 'chk'], ['tap', 'Gắn vòi nước', 'chk'],
      ['feat', 'Tính năng (cách nhau bằng dấu phẩy)', 'list-text'], ...info],
    eq: [...common,
      ['kind', 'Loại', 'sel', () => opt(EQ_KINDS)],
      ['dp', 'Tổn thất áp', 'num', 'm'], ['q0', 'tại lưu lượng', 'num', 'L/h'], ['minP', 'Áp tối thiểu để mở', 'num', 'bar'],
      ['set', 'Áp đặt (van giảm áp)', 'num', 'bar'], ['power', 'Điện cuộn hút', 'text'], ...info],
    fam: [['label', 'Tên họ phụ kiện', 'text'], ['size', 'Cỡ ghi trên tên', 'text'], ['brand', 'Hãng', 'text'], ['base', 'Giá co 90° (các loại khác tính theo hệ số)', 'num', 'đ']]
  };
  const NEW = {
    pipe: { name: 'Ống mới', brand: '', origin: 'Việt Nam', od: 20, id: 16.6, group: 'lateral', fam: 'pe20', join: 'nối khóa ren', price: 6000, col: '#222222', eps: 0.0015 },
    em: { name: 'Béc mới', brand: '', origin: 'Việt Nam', cat: 'Nhỏ giọt', pat: 'drip', qn: 4, pn: 1, x: 0.5, pmin: 0.5, pmax: 3, r: 0.3, h: 0.2, conn: 'barb4', price: 3000, plants: [] },
    pump: { name: 'Bơm mới', brand: '', origin: 'Việt Nam', type: 'per', hmax: 30, qmax: 35, w: 200, volt: '220V', n: 1.3, suct: 8, sub: false, price: 1500000 },
    timer: { brand: 'Hãng mới', name: 'Bộ hẹn giờ mới', origin: 'Việt Nam', zones: 1, prog: 1, starts: 4, step: 1, min: 1, power: '220V', valve: 'relay', feat: [], price: 300000 },
    eq: { name: 'Thiết bị mới', brand: '', origin: 'Việt Nam', kind: 'valve', dp: 3, q0: 2000, minP: 0.5, power: '24VAC', price: 300000 }
  };

  let store = { edits: {}, added: {} };
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.edits && s.added) store = s; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };

  function clean(cat, o) {
    const out = {};
    for (const [k, , t] of SCHEMA[cat]) {
      if (!(k in o)) continue;
      let v = o[k];
      if (t === 'num') { v = v === '' || v == null ? undefined : +v; if (v !== undefined && !isFinite(v)) v = undefined; }
      else if (t === 'chk') v = !!v;
      else if (t === 'list-text') v = Array.isArray(v) ? v : String(v || '').split(',').map(s => s.trim()).filter(Boolean);
      else v = v == null ? '' : String(v);
      if (v !== undefined) out[k] = v;
    }
    if (cat === 'em') { out.inline = out.conn === 'inline'; if (out.pc) out.x = 0; }
    if (cat === 'pump') out.sub = !!out.sub || out.type === 'sub' || out.type === 'well';
    return out;
  }
  function validate(cat, o) {
    const e = [];
    if (!String(o.name || o.label || '').trim()) e.push('Cần nhập tên.');
    if (cat === 'pipe') { if (!(o.od > 0) || !(o.id > 0)) e.push('Đường kính phải > 0.'); else if (o.id >= o.od) e.push('Đường kính trong phải nhỏ hơn đường kính ngoài.'); }
    if (cat === 'em') { if (!(o.qn > 0)) e.push('Lưu lượng phải > 0.'); if (!(o.pn > 0)) e.push('Áp định mức phải > 0.'); if (o.pmin > o.pmax) e.push('Áp tối thiểu lớn hơn áp tối đa.'); }
    if (cat === 'pump') { if (!(o.hmax > 0) || !(o.qmax > 0)) e.push('Cột áp và lưu lượng tối đa phải > 0.'); if (!(o.n > 0)) e.push('Số mũ n phải > 0.'); }
    if (cat === 'timer') { if (!(o.zones >= 1)) e.push('Số khu ≥ 1.'); if (!(o.step >= 1)) e.push('Bước thời gian ≥ 1.'); }
    if (cat === 'eq' && o.dp > 0 && !(o.q0 > 0)) e.push('Cần lưu lượng tham chiếu cho tổn thất áp.');
    return e;
  }
  function applyOne(cat, key) {
    const obj = CAT[cat];
    const add = store.added[cat] && store.added[cat][key];
    const base = add ? add : BASE[cat][key];
    if (!base) return;
    const merged = Object.assign({}, JSON.parse(JSON.stringify(base)), (store.edits[cat] || {})[key] || {}, { key });
    if (add) merged.user = true;
    if (merged.conn) merged.inline = merged.conn === 'inline';
    // giữ nguyên đối tượng để mọi mô-đun đang tham chiếu thấy thay đổi
    if (obj[key]) { for (const k of Object.keys(obj[key])) delete obj[key][k]; Object.assign(obj[key], merged); }
    else obj[key] = merged;
  }
  function applyAll() {
    for (const cat of Object.keys(CAT)) {
      for (const k of Object.keys(store.added[cat] || {})) applyOne(cat, k);
      for (const k of Object.keys(store.edits[cat] || {})) if (BASE[cat][k]) applyOne(cat, k);
    }
  }
  const changed = () => { save(); document.dispatchEvent(new CustomEvent('lib:change')); };
  const API = {
    CAT, NAME, SCHEMA, NEW, EQ_KINDS, BASE,
    isUser: (cat, k) => !!(store.added[cat] && store.added[cat][k]),
    isEdited: (cat, k) => !!(store.edits[cat] && store.edits[cat][k]),
    validate: (cat, o) => validate(cat, clean(cat, o)),
    // sửa thiết bị có sẵn hoặc thiết bị của mình
    update(cat, key, o) {
      const c = clean(cat, o);
      if (this.isUser(cat, key)) store.added[cat][key] = Object.assign(store.added[cat][key], c);
      else {
        const base = BASE[cat][key], diff = {};
        for (const [k, v] of Object.entries(c)) if (JSON.stringify(base[k]) !== JSON.stringify(v)) diff[k] = v;
        (store.edits[cat] = store.edits[cat] || {})[key] = diff;
        if (!Object.keys(diff).length) delete store.edits[cat][key];
      }
      applyOne(cat, key); changed(); return key;
    },
    add(cat, o) {
      const c = Object.assign({}, cat === 'pipe' ? { eps: 0.0015 } : {}, clean(cat, o));
      let key = 'u' + Date.now().toString(36);
      while (CAT[cat][key]) key += 'x';
      (store.added[cat] = store.added[cat] || {})[key] = c;
      applyOne(cat, key); changed(); return key;
    },
    reset(cat, key) { if (store.edits[cat]) delete store.edits[cat][key]; applyOne(cat, key); changed(); },
    remove(cat, key) {
      if (!this.isUser(cat, key)) return false;
      delete store.added[cat][key]; if (store.edits[cat]) delete store.edits[cat][key];
      delete CAT[cat][key]; changed(); return true;
    },
    count() { let a = 0, e = 0; for (const c of Object.keys(CAT)) { a += Object.keys(store.added[c] || {}).length; e += Object.keys(store.edits[c] || {}).length; } return { added: a, edited: e }; },
    exportJSON() { return JSON.stringify({ app: 'tuoi-thu-vien', v: 1, edits: store.edits, added: store.added }, null, 1); },
    importJSON(txt, mode) {
      const d = JSON.parse(txt);
      if (!d || typeof d !== 'object' || !d.edits || !d.added) throw new Error('format');
      if (mode === 'replace') { for (const c of Object.keys(CAT)) for (const k of Object.keys(store.added[c] || {})) delete CAT[c][k]; store = { edits: {}, added: {} }; }
      let n = 0;
      for (const c of Object.keys(CAT)) {
        for (const [k, o] of Object.entries(d.added[c] || {})) { if (BASE[c][k]) continue; (store.added[c] = store.added[c] || {})[k] = clean(c, o); n++; }
        for (const [k, o] of Object.entries(d.edits[c] || {})) { if (!BASE[c][k] && !(store.added[c] || {})[k]) continue; (store.edits[c] = store.edits[c] || {})[k] = clean(c, Object.assign({}, BASE[c][k] || {}, o)); n++; }
      }
      // giữ lại chỉ phần khác bản gốc
      for (const c of Object.keys(store.edits)) for (const [k, o] of Object.entries(store.edits[c])) { const b = BASE[c][k]; if (!b) continue; for (const f of Object.keys(o)) if (JSON.stringify(b[f]) === JSON.stringify(o[f])) delete o[f]; }
      for (const c of Object.keys(CAT)) for (const k of Object.keys(BASE[c])) applyOne(c, k);
      applyAll(); changed(); return n;
    }
  };
  applyAll();
  window.TuoiUser = API;
})();
