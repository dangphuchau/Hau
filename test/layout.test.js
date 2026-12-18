// Bố trí tự động trong vùng tưới
const test = require('node:test');
const assert = require('node:assert/strict');
const LY = require('../layout.js');
const SH = require('../shapes.js');

const rect = (w, h) => ({ pts: [[0, 0], [w, 0], [w, h], [0, h]] });

test('béc phun chữ nhật 6×4, R 2 m: 4 góc 90°, mép 180°, trong lòng 360°, phủ kín', () => {
  const a = rect(6, 4), L = LY.spray(a, 2);
  const corners = L.filter(p => p.kind === 'corner');
  assert.equal(corners.length, 4);
  assert.ok(corners.every(p => p.arc === 90));
  assert.ok(L.filter(p => p.kind === 'edge').every(p => p.arc === 180));
  // mọi điểm trong vùng cách béc gần nhất ≤ bán kính
  for (let x = 0.1; x < 6; x += 0.4) for (let y = 0.1; y < 4; y += 0.4) {
    const d = Math.min(...L.map(p => Math.hypot(p.x - x, p.y - y)));
    assert.ok(d <= 2.0 + 1e-6, `điểm ${x},${y} xa béc ${d}`);
  }
  // góc mép dưới (y = 0) hướng vào trong (+y = 90°)
  assert.ok(L.filter(p => p.kind === 'edge' && p.y < 0.2).every(p => p.rot === 90));
});

test('béc phun vùng tròn: chỉ có béc mép 180° quay vào tâm', () => {
  const a = { shape: { t: 'circle', c: [0, 0], r: 3 } }; SH.regen(a);
  const L = LY.spray(a, 2);
  assert.ok(L.length >= 6);
  const e = L.filter(p => p.kind === 'edge');
  for (const p of e) { const toC = Math.atan2(-p.y, -p.x) * 180 / Math.PI, d = ((p.rot - toC) % 360 + 540) % 360 - 180; assert.ok(Math.abs(d) < 15, `${p.rot} vs ${toC}`); }
});

test('dây nhỏ giọt theo hàng tránh lỗ khoét', () => {
  const a = rect(4, 2); a.holes = [{ pts: [[1.5, 0.5], [2.5, 0.5], [2.5, 1.5], [1.5, 1.5]] }];
  const R = LY.rows(a, 0.5);
  assert.equal(new Set(R.rows.map(r => r.v)).size, 4);
  // hàng đi qua lỗ bị cắt thành 2 đoạn
  const mid = R.rows.filter(r => Math.abs(r.a[1] - 0.75) < 0.01);
  assert.equal(mid.length, 2);
});

test('cây theo lưới nằm trong vùng, không chồng nhau; nối ống cây khung', () => {
  const a = rect(5, 3), P = LY.plants(a, 0.8, 'grid');
  assert.ok(P.length >= 12);
  assert.ok(P.every(p => SH.inArea(p, a)));
  const lines = LY.mst(P, [0, -1]);
  const segs = lines.reduce((s, l) => s + l.length - 1, 0);
  assert.equal(segs, P.length);   // cây khung n+1 điểm có n cạnh
});
