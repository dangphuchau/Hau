// Nguồn nước trong nhà: thủy cục → bể ngầm, bơm lên bồn mái, bồn mái → vòi các tầng
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../network.js');

function house() {
  const items = [
    { id: 'm', kind: 'source', src: 'main', x: 0, y: 0, z: 0, bar: 1.2 },
    { id: 'g', kind: 'source', src: 'ground', x: 2, y: 0, z: -1.5, water: 1.2, cap: 2000 },
    { id: 'p', kind: 'pump', pump: 'cen750', x: 3, y: 0, z: 0 },
    { id: 'r', kind: 'source', src: 'roof', x: 4, y: 0, z: 13, water: 1.2, cap: 1000 },
    { id: 'f', kind: 'source', src: 'floortap', feed: 'roof', x: 10, y: 0, z: 6.8 }
  ];
  for (let i = 0; i < 5; i++) items.push({ id: 'e' + i, kind: 'emitter', em: 'pc4', x: 11 + i * 0.5, y: 0.3, z: 6.9 });
  return { items, pipes: [
    { id: 'a', type: 'ppr25', pts: [[0, 0, 0], [2, 0, 0], [2, 0, 0.8]] },
    { id: 'b', type: 'ppr25', pts: [[3, 0, 0], [3, 0, 15], [4, 0, 15]] },
    { id: 'c', type: 'ppr25', pts: [[4, 0, 13], [4, 0, 6.8], [7, 0, 6.8]] },
    { id: 'd', type: 'pe16', pts: [[10, 0, 6.8], [14, 0, 6.8]] }
  ] };
}

test('mỗi mạng liên thông một gốc: thủy cục, bơm cấp, bồn mái, vòi tầng', () => {
  const G = N.build(house());
  assert.equal(G.comps.length, 4);
  const byRoot = Object.fromEntries(G.comps.map(c => [c.rootItem.id, c]));
  assert.equal(byRoot.p.src.id, 'g');            // bơm hút từ bể ngầm gần nhất
  assert.equal(byRoot.m.inlets.length, 1);       // thủy cục đổ vào bể ngầm
  assert.equal(byRoot.p.inlets.length, 1);       // bơm đẩy lên miệng bồn mái
  assert.equal(G.comps[G.main].rootItem.id, 'f'); // hệ tưới chính lấy từ vòi tầng
});

test('bơm lên bồn mái có lưu lượng; vòi tầng lấy áp từ mực nước bồn mái', () => {
  const G = N.build(house()), r = N.solve(G, null);
  assert.ok(r.conv);
  const pc = r.comps.find(c => c.rootItem.id === 'p');
  assert.ok(pc.inlets[0].q > 600, 'bơm phải đẩy được nước lên bồn');
  // cột áp tĩnh 14,2 − 6,8 = 7,4 m, gần như không có ma sát khi 5 béc 4 L/h
  const fc = r.comps.find(c => c.rootItem.id === 'f');
  assert.ok(Math.abs(fc.Hroot - 7.4) < 0.1, String(fc.Hroot));
  assert.ok(r.emitters.every(e => e.st === 'ok'));
  const path = N.pathTo(G, r, G.emitters[4].node);
  assert.ok(path.rows.length >= 2 && path.rows.every(x => x.q > 0));
});

test('thủy cục yếu không lên được tầng cao', () => {
  const plan = { items: [{ id: 'm', kind: 'source', src: 'main', x: 0, y: 0, z: 0, bar: 0.6 }, { id: 'e', kind: 'emitter', em: 'pc4', x: 3, y: 0.2, z: 9 }],
    pipes: [{ id: 'a', type: 'pe16', pts: [[0, 0, 0], [0, 0, 9], [3, 0, 9]] }] };
  const r = N.solve(N.build(plan), null);
  assert.equal(r.emitters[0].st, 'dry');
});
