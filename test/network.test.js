// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../model.js');
const N = require('../network.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} ≉ ${b} (±${tol})`);

// Sân thượng: bơm ở tầng trệt, ống đứng PE20 lên 9 m, nhánh PE16 20 béc 4 L/h, dây 4 ly 0,5 m
function roofPlan() {
  const items = [
    { id: 's', kind: 'source', src: 'ground', x: -1, y: 0, z: -2.2, water: 1 },
    { id: 'p', kind: 'pump', pump: 'per200', x: 0, y: 0, z: 0 }
  ];
  for (let i = 0; i < 20; i++) items.push({ id: 'e' + i, kind: 'emitter', em: 'pc4', x: 9.5 + i * 0.5, y: 0.5, z: 9, tubeLen: 0.5 });
  return {
    pipes: [
      { id: 'm', type: 'pe20', pts: [[0, 0, 0], [0, 0, 9], [9, 0, 9]] },
      { id: 'l', type: 'pe16', pts: [[9, 0, 9], [19, 0, 9]] }
    ],
    items
  };
}
function roofQuick() {
  return {
    src: { kind: 'pump', pump: 'per200', lift: 1.2 },
    main: { pipe: 'pe20', len: 18, dz: 9, minor: 10 }, eq: {},
    branches: [{ name: 'A', zone: 1, emit: 'pc4', n: 20, sp: 0.5, first: 0.5, pipe: 'pe16', feedPipe: 'pe16', feedLen: 0, micro: 0.5, microDz: 0 }],
    zones: [{ id: 1, name: 'Khu 1', timer: 'digi', starts: '06:00' }]
  };
}

test('mạng vẽ trên mặt bằng cho kết quả khớp mô hình tính nhanh', () => {
  const G = N.build(roofPlan());
  assert.equal(G.emitters.length, 20);
  const r = N.solve(G, null);
  assert.ok(r.conv);
  const q = M.compute(roofQuick()).zones[0].run;
  near(r.Q, q.Q, q.Q * 0.01, 'lưu lượng');
  near(r.Hpump, q.Hsrc, 0.1, 'cột áp bơm');
  const pmin = Math.min(...r.emitters.map(e => e.Pe));
  near(pmin, q.branches[0].pemin, 0.1, 'áp béc yếu nhất');
});

test('bảo toàn lưu lượng ở mọi nút', () => {
  const G = N.build(roofPlan()), r = N.solve(G, null);
  const sumE = r.emitters.reduce((s, e) => s + e.q, 0);
  near(sumE, r.Q, 1e-6);
});

test('tự nhận phụ kiện: co đỉnh ống đứng, ren ra bơm, nối giảm 20→16, bịt cuối, khởi thủy 4 ly', () => {
  const G = N.build(roofPlan()), f = N.fittings(G);
  const cnt = re => f.filter(x => re.test(x.name)).reduce((s, x) => s + x.count, 0);
  assert.equal(cnt(/^Co 90° 20 mm/), 1);          // ống đứng bắt đầu ngay tại bơm: 1 co ở đỉnh
  assert.equal(cnt(/^Nối ren ngoài 20 mm/), 1);    // ren ra của bơm
  assert.equal(cnt(/^Nối giảm 20 mm → 16 mm/), 1);
  assert.equal(cnt(/^Bịt cuối 16 mm/), 1);
  assert.equal(cnt(/^Khởi thủy 4 ly/), 20);
  const b = N.bom(G, f);
  assert.ok(b.list.some(r => r.name === 'Ống PE 16 mm' && r.qty === 11));
});

test('van điện từ đóng thì khu đó không có nước', () => {
  const plan = roofPlan();
  plan.items.push({ id: 'v', kind: 'valve', zone: 2, x: 9, y: 0 });
  const G = N.build(plan);
  assert.deepEqual(G.zones, ['2']);
  const off = N.solve(G, new Set(['1'])), on = N.solve(G, new Set(['2']));
  assert.equal(off.Q, 0);
  assert.ok(on.Q > 70);
  assert.ok(on.emitters.every(e => e.zone === '2'));
});

test('bồn trên mái tự chảy: cột nước cộng độ cao', () => {
  const plan = {
    pipes: [{ id: 'a', type: 'pe16', pts: [[0, 0, 6], [0, 0, 0], [5, 0, 0]] }],
    items: [{ id: 's', kind: 'source', src: 'roof', water: 1.2, x: 0, y: 0, z: 6 }, { id: 'e', kind: 'emitter', em: 'spray', x: 5, y: 0, z: 0.3 }]
  };
  const r = N.solve(N.build(plan), null);
  assert.ok(r.conv);
  assert.ok(r.emitters[0].Pe > 6 && r.emitters[0].Pe < 7.2, String(r.emitters[0].Pe));
});

test('nút gần biên làm tròn vẫn gộp; béc dưới sàn không gắn vào ống treo trên cao', () => {
  const plan = {
    pipes: [
      { id: 'a', type: 'pe16', pts: [[0, 0, 0], [0.45, 0, 0], [0.45, 3, 0]] },
      { id: 'b', type: 'pe16', pts: [[0.45000001, 0.0000001, 0], [0.45, 0, 2.3], [0.45, 3, 2.3]] }
    ],
    items: [
      { id: 's', kind: 'source', src: 'tap', bar: 2, lpm: 15, x: 0, y: 0, z: 0 },
      { id: 'e1', kind: 'emitter', em: 'pc4', x: 0.6, y: 1.5, z: 0.25 },
      { id: 'e2', kind: 'emitter', em: 'mist6', x: 0.5, y: 1.5, z: 2.3 }
    ],
    areas: [], walls: [], fits: {}
  };
  const G = N.build(plan);
  assert.equal(G.warn.length, 0, JSON.stringify(G.warn));
  const hostZ = id => G.nodes[G.emitters.find(e => e.it.id === id).host].z;
  assert.equal(hostZ('e1'), 0);
  assert.equal(hostZ('e2'), 2.3);
  const R = N.solve(G, null);
  assert.ok(R.emitters.every(e => e.st !== 'off'));
});
