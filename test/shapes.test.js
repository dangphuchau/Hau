/* Hình vùng tưới, nước tới từng cây, dựng nhanh nhà nhiều tầng */
const test = require('node:test');
const assert = require('node:assert/strict');
const SH = require('../shapes.js');
const N = require('../network.js');
const B = require('../building.js');
const PL = require('../plants.js');
const BAR = 10.197;

test('hình tròn, quạt, vành khuyên, elip có diện tích đúng', () => {
  const area = s => { const a = { shape: s }; SH.regen(a); return SH.areaOf(a); };
  assert.ok(Math.abs(area({ t: 'circle', c: [0, 0], r: 2 }) - Math.PI * 4) / (Math.PI * 4) < 0.01);
  assert.ok(Math.abs(area({ t: 'circle', c: [0, 0], r: 2, a0: 0, a1: 90 }) - Math.PI) / Math.PI < 0.01);
  assert.ok(Math.abs(area({ t: 'circle', c: [0, 0], r: 2, ri: 1 }) - Math.PI * 3) / (Math.PI * 3) < 0.01);
  assert.ok(Math.abs(area({ t: 'ellipse', c: [1, 1], rx: 2, ry: 1, rot: 30 }) - Math.PI * 2) / (Math.PI * 2) < 0.01);
  // dải rộng 0,5 m dài 4 m
  assert.ok(Math.abs(area({ t: 'strip', path: [[0, 0], [4, 0]], w: 0.5 }) - 2) < 1e-6);
});

test('đường cong đi qua điểm điều khiển, tay nắm sửa được hình', () => {
  const a = { shape: { t: 'spline', ctrl: [[0, 0], [2, 0], [2, 2], [0, 2]] } };
  SH.regen(a);
  for (const c of a.shape.ctrl) assert.ok(a.pts.some(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-3));
  const b = { shape: { t: 'circle', c: [0, 0], r: 1 } }; SH.regen(b);
  SH.setHandle(b, 1, [3, 0]); assert.equal(b.shape.r, 3);
  SH.setHandle(b, 0, [5, 5]); assert.deepEqual(b.shape.c, [5, 5]);
  assert.ok(SH.inArea([5, 7], b) && !SH.inArea([0, 0], b));
});

test('lỗ khoét trừ diện tích và loại béc khỏi vùng; vùng trên lầu không nhận béc tầng dưới', () => {
  const a = { pts: [[0, 0], [4, 0], [4, 4], [0, 4]], holes: [{ pts: [[1, 1], [3, 1], [3, 3], [1, 3]] }] };
  assert.equal(SH.areaOf(a), 12);
  assert.ok(!SH.inArea([2, 2], a) && SH.inArea([0.5, 0.5], a));
  const up = Object.assign({}, a, { z: 6.8 });
  assert.ok(!SH.inArea([0.5, 0.5], up, 0.3) && SH.inArea([0.5, 0.5], up, 7.1));
});

test('nhà 5 tầng bơm ở trệt: mọi béc ban công đủ áp, mỗi ban công một khu', () => {
  const d = B.make({});
  assert.equal(d.levels.length, 6);
  const G = N.build(d), R = N.solve(G, null);
  assert.ok(R.ok && R.conv);
  assert.deepEqual(G.zones, ['1', '2', '3']);
  assert.equal(R.emitters.length, 18);
  assert.ok(R.emitters.every(e => e.st === 'ok'), R.emitters.map(e => e.st).join());
  // chạy riêng khu 3 (lầu 4): các khu khác tắt
  const R3 = N.solve(G, new Set(['3']));
  assert.equal(R3.emitters.filter(e => e.st !== 'off').length, 6);
  assert.ok(R3.emitters.filter(e => e.st !== 'off').every(e => e.it.z > 13));
});

test('bồn mái tự chảy: lầu cao nhất thiếu áp hơn lầu thấp', () => {
  const d = B.make({ src: 'roof' }), R = N.solve(N.build(d), null);
  const pAt = z => Math.min(...R.emitters.filter(e => Math.abs(e.it.z - z) < 1).map(e => e.Pe));
  assert.ok(pAt(6.8 + 0.25) > pAt(13.6 + 0.25));
});

test('nước tới từng cây: nhỏ giọt trong chậu nhận đủ lưu lượng, cây không có béc nhận 0', () => {
  const d = B.make({ pots: 3 }), G = N.build(d), R = N.solve(G, null);
  const far = { id: 'x', sp: 'potM', x: 30, y: 30, z: 0, root: 0.13, need: 1 };
  const W = N.plantWater(G, R, d.plants.concat([far]));
  const pot = W.find(w => w.id === d.plants[0].id);
  assert.ok(Math.abs(pot.Lh - 4) < 0.05, pot.Lh);
  assert.ok(Math.abs(pot.minutes - PL.PLANTS.potM.need / 4 * 60) < 1);
  assert.equal(W.find(w => w.id === 'x').Lh, 0);
});
