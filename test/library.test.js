// Thư viện mở rộng (brands.js) và thư viện người dùng (userlib.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../tuoicay.js');
const N = require('../network.js');

function loadUserlib(stored) {
  const store = new Map(stored ? [['tuoi-thu-vien-nguoi-dung-v1', stored]] : []);
  const events = [];
  const window = { TuoiCatalog: C };
  const ctx = {
    window, console, JSON, Object, Array, String, Number, Math, Date, isFinite,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { dispatchEvent: e => events.push(e.type) },
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } }
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../userlib.js'), 'utf8'), ctx);
  return { U: window.TuoiUser, store, events };
}

test('thư viện mở rộng: dữ liệu hợp lệ, có hãng nhiều nước', () => {
  for (const [k, p] of Object.entries(C.PIPES)) {
    assert.ok(C.FAM[p.fam], `ống ${k} thiếu họ phụ kiện ${p.fam}`);
    assert.ok(p.od > p.id && p.id > 0, `ống ${k} sai đường kính`);
    assert.ok(C.fittingsFor(k).length > 0, `ống ${k} không có phụ kiện`);
  }
  for (const [k, e] of Object.entries(C.EMITTERS)) {
    assert.ok(e.qn > 0 && e.pn > 0, `béc ${k} lưu lượng`);
    assert.ok(e.pmin <= e.pmax, `béc ${k} dải áp`);
    assert.ok(C.PATTERNS[e.pat], `béc ${k} kiểu tưới ${e.pat}`);
    assert.ok(Array.isArray(e.plants), `béc ${k} cây phù hợp`);
  }
  for (const [k, p] of Object.entries(C.PUMPS)) { assert.ok(C.PUMP_TYPES[p.type], `bơm ${k} loại`); assert.ok(p.hmax > 0 && p.qmax > 0, `bơm ${k}`); }
  for (const [k, t] of Object.entries(C.TIMERS)) assert.ok(t.zones >= 1 && t.brand, `hẹn giờ ${k}`);
  const origins = new Set([C.PIPES, C.EMITTERS, C.PUMPS, C.TIMERS, C.EQUIP].flatMap(o => Object.values(o).map(x => x.origin)));
  for (const o of ['Việt Nam', 'Trung Quốc', 'Mỹ', 'Úc', 'Israel']) assert.ok(origins.has(o), 'thiếu xuất xứ ' + o);
  assert.ok(Object.keys(C.EMITTERS).length >= 50 && Object.keys(C.PUMPS).length >= 50);
});

test('ống và béc của hãng dùng được trong bộ giải mặt bằng', () => {
  const pipe = Object.keys(C.PIPES).find(k => C.PIPES[k].brand === 'Bình Minh' && C.PIPES[k].fam === 'pe25') || 'pe25';
  const em = Object.keys(C.EMITTERS).find(k => /Netafim/.test(C.EMITTERS[k].brand || '') && C.EMITTERS[k].pc && !C.EMITTERS[k].inline);
  assert.ok(em, 'có béc bù áp Netafim');
  const items = [{ id: 's', kind: 'source', src: 'tap', bar: 2.5, x: 0, y: 0, z: 0 }];
  for (let i = 0; i < 8; i++) items.push({ id: 'e' + i, kind: 'emitter', em, x: 1 + i, y: 0.3, z: 0.1 });
  const plan = { walls: [], areas: [], dims: [], notes: [], fits: {}, items, pipes: [{ id: 'l', type: pipe, pts: [[0, 0, 0], [9, 0, 0]] }] };
  const G = N.build(plan), R = N.solve(G);
  assert.ok(R.ok);
  assert.equal(R.emitters.filter(e => e.st === 'ok').length, 8);
  const bom = N.bom(G, N.fittings(G));
  assert.ok(bom.list.some(r => r.name === C.PIPES[pipe].name));
});

test('thiết bị tuoicay.com: có nguồn, đường dẫn, ghi chú và dùng được trong bộ giải', () => {
  const groups = [C.EMITTERS, C.TIMERS, C.PUMPS, C.PIPES, C.EQUIP].map(o => Object.values(o).filter(x => x.src === 'tuoicay.com'));
  const all = groups.flat();
  assert.ok(groups[0].length >= 30 && groups[1].length >= 30 && groups[2].length >= 15 && all.length >= 200, 'đủ thiết bị');
  for (const x of all) { assert.match(x.url, /^https:\/\/tuoicay\.com\/san-pham\//); assert.ok(x.name); }
  assert.ok(groups[0].every(e => e.note), 'béc nào cũng có ghi chú thông số');
  const ceta = Object.keys(C.EMITTERS).find(k => C.EMITTERS[k].src && /Ceta 4L/.test(C.EMITTERS[k].name));
  const ldpe = Object.keys(C.PIPES).find(k => C.PIPES[k].src && /16mm \(Black\)/.test(C.PIPES[k].name));
  assert.ok(ceta && ldpe);
  const items = [{ id: 's', kind: 'source', src: 'roof', water: 1, x: 0, y: 0, z: 3 }];
  for (let i = 0; i < 10; i++) items.push({ id: 'e' + i, kind: 'emitter', em: ceta, x: 1 + i * 0.5, y: 0.3, z: 0.2 });
  const G = N.build({ walls: [], areas: [], dims: [], notes: [], fits: {}, items, pipes: [{ id: 'l', type: ldpe, pts: [[0, 0, 3], [0, 0, 0.1], [6, 0, 0.1]] }] });
  const R = N.solve(G);
  assert.ok(R.ok);
  for (const e of R.emitters) assert.ok(Math.abs(e.q - 4) < 0.01, 'béc bù áp Ceta 4L ra 4 L/h');
});

test('thư viện người dùng: sửa, khôi phục, thêm, xóa, nhập/xuất', () => {
  const { U, store, events } = loadUserlib();
  const qn0 = C.EMITTERS.pc4.qn;
  assert.deepEqual(U.validate('em', Object.assign({}, C.EMITTERS.pc4, { qn: 0 })).length > 0, true);
  U.update('em', 'pc4', Object.assign({}, C.EMITTERS.pc4, { qn: 7.5, price: 4321 }));
  assert.equal(C.EMITTERS.pc4.qn, 7.5);
  assert.ok(U.isEdited('em', 'pc4'));
  assert.ok(events.includes('lib:change'));
  const k = U.add('pump', Object.assign({}, U.NEW.pump, { name: 'Bơm thử 1 HP', hmax: 35, qmax: 70 }));
  assert.ok(C.PUMPS[k] && U.isUser('pump', k));
  const json = U.exportJSON();
  U.reset('em', 'pc4');
  assert.equal(C.EMITTERS.pc4.qn, qn0);
  U.remove('pump', k);
  assert.equal(C.PUMPS[k], undefined);
  const n = U.importJSON(json, 'merge');
  assert.ok(n >= 2);
  assert.equal(C.EMITTERS.pc4.qn, 7.5);
  assert.ok(C.PUMPS[k]);
  // nạp lại trang: dữ liệu lưu được áp lại
  const saved = store.get('tuoi-thu-vien-nguoi-dung-v1');
  U.reset('em', 'pc4'); U.remove('pump', k);
  const again = loadUserlib(saved);
  assert.equal(C.EMITTERS.pc4.qn, 7.5);
  assert.ok(again.U.isUser('pump', k));
  again.U.reset('em', 'pc4'); again.U.remove('pump', k);
  assert.throws(() => again.U.importJSON('không phải json', 'merge'));
});
