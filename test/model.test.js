// Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../model.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} ≉ ${b} (±${tol})`);

const base = () => ({
  src: { kind: 'pump', pump: 'per200', lift: 1, tankL: 0 },
  main: { pipe: 'pe20', len: 18, dz: 9, minor: 10 },
  eq: { filter: true, valve: false, check: false, prv: 0 },
  branches: [
    { name: 'Luống rau', zone: 1, emit: 'line16', n: 40, sp: 0.3, pipe: 'pe16', feedPipe: 'pe16', feedLen: 2, dz: 0, micro: 0, need: 5, needUnit: 'mm', area: 12 },
    { name: 'Chậu lớn', zone: 1, emit: 'pc8', n: 10, sp: 0.8, pipe: 'pe16', feedPipe: 'pe16', feedLen: 4, micro: 1, microDz: 0.4, need: 3, needUnit: 'L' }
  ],
  zones: [{ id: 1, name: 'Khu 1', timer: 'digi', starts: '06:00, 17:00' }],
  cost: { elec: 3000, water: 12000 }
});

test('ma sát Darcy–Weisbach gần với Hazen–Williams (C=140) cho ống PE', () => {
  const p = M.PIPES.pe16, q = 300, L = 10;
  const Q = q / 3.6e6, D = p.id / 1000;
  const hw = 10.67 * L * Q ** 1.852 / (140 ** 1.852 * D ** 4.87);
  const dw = M.headLoss(q, L, p, 0);
  assert.ok(Math.abs(dw - hw) / hw < 0.15, `DW ${dw} vs HW ${hw}`);
});

test('chảy tầng dùng f = 64/Re', () => {
  near(M.friction(1000, 0), 0.064, 1e-12);
  assert.equal(M.headLoss(0, 10, M.PIPES.t4, 0), 0);
});

test('béc bù áp giữ lưu lượng khi đủ áp, béc thường theo q = k·P^x', () => {
  const pc = M.emitterOf({ emit: 'pc4' });
  near(M.qEmit(pc, 2 * M.BAR), 4, 1e-9);
  near(M.qEmit(pc, 3.5 * M.BAR), 4, 1e-9);
  assert.ok(M.qEmit(pc, 0.3 * M.BAR) < 4);
  const sp = M.emitterOf({ emit: 'spray' });
  near(M.qEmit(sp, 4 * 1.5 * M.BAR), 80, 1e-9);   // gấp 4 lần áp → gấp 2 lần lưu lượng (x = 0,5)
});

test('cân bằng khối lượng và năng lượng tại điểm làm việc', () => {
  const r = M.compute(base()).zones[0].run;
  for (const b of r.branches) near(b.nodes.reduce((s, d) => s + d.q, 0), b.Q, 1e-6, 'tổng béc = Q nhánh');
  near(r.Pout - r.mDz - r.hfMain - r.hEq, r.P0, 0.01, 'năng lượng ống chính');
  near(r.Hsrc, M.pumpHead(M.PUMPS.per200, r.Q), 1e-9, 'điểm làm việc nằm trên đường bơm');
});

test('cột áp yêu cầu: bơm đúng bằng yêu cầu thì béc yếu nhất đạt áp thiết kế', () => {
  const cfg = base();
  const req = M.compute(cfg).zones[0].run.req;
  // bơm tùy chỉnh rất "cứng" (gần như cột áp không đổi) bằng đúng H yêu cầu
  cfg.src = { kind: 'pump', pump: 'custom', custom: { hmax: req.H, qmax: 1e6, w: 100, n: 2 }, lift: 1 };
  const r = M.compute(cfg).zones[0].run;
  const minRatio = Math.min(...r.branches.map(b => b.pemin / b.e.targetM));
  near(minRatio, 1, 0.01);
});

test('nguồn không đủ cột áp thì không có nước', () => {
  const cfg = base();
  cfg.src = { kind: 'pump', pump: 'sub40', lift: -0.5 };
  const out = M.compute(cfg);
  assert.equal(out.zones[0].run.Q, 0);
  assert.ok(out.warn.some(w => w.lvl === 'bad'));
});

test('cấp nước giữa nhánh giảm chênh lệch lưu lượng', () => {
  const mk = center => ({ ...base(), src: { kind: 'pump', pump: 'per125', lift: 1 }, main: { pipe: 'pe20', len: 20, dz: 3 },
    branches: [{ name: 'A', zone: 1, emit: 'line16', n: 300, sp: 0.3, pipe: 'pe16', feedPipe: 'pe16', feedLen: 1, center }] });
  const end = M.compute(mk(false)).zones[0].run.branches[0];
  const mid = M.compute(mk(true)).zones[0].run.branches[0];
  assert.equal(mid.nodes.length, 300);
  assert.ok(mid.qvar < end.qvar / 2, `${mid.qvar} vs ${end.qvar}`);
});

test('van giảm áp giới hạn áp tại điểm chia nhánh', () => {
  const cfg = base();
  cfg.src = { kind: 'pump', pump: 'dia100', lift: 0 };
  cfg.main.dz = 0;
  cfg.eq.prv = 1.5;
  const r = M.compute(cfg).zones[0].run;
  assert.ok(r.prvActive);
  near(r.P0, 1.5 * M.BAR, 1e-6);
});

test('đọc giờ hẹn và đếm chu kỳ phun sương', () => {
  assert.deepEqual(M.parseTimes('6h, 17:30; 5g15 25:00 7'), [315, 360, 420, 1050]);
  const cfg = { src: { kind: 'pump', pump: 'dia60', lift: 0.3 }, main: { pipe: 't4', len: 3, dz: 1.5 }, eq: {},
    branches: [{ name: 'Lan', zone: 1, emit: 'mist1', n: 6, sp: 0.4, pipe: 't4', feedPipe: 't4', feedLen: 0, needUnit: 'none' }],
    zones: [{ id: 1, name: 'Phun sương', timer: 'cyc', on: 15, off: 20, from: '08:00', to: '17:00' }] };
  const z = M.compute(cfg).zones[0];
  assert.equal(z.plan.cycles, 27);
  near(z.plan.minutesDay, 27 * 15 / 60, 1e-9);
});

test('thời gian đề xuất đủ nhu cầu nước và làm tròn theo bước timer', () => {
  const cfg = base();
  const z = M.compute(cfg).zones[0];
  assert.ok(z.plan.sug >= z.plan.sugRaw && z.plan.sug - z.plan.sugRaw < 1);
  for (const a of z.plan.applied) assert.ok(a.ratio >= 0.99, `${a.name} chỉ đạt ${a.ratio}`);
  cfg.zones[0].timer = 'mech';
  const zm = M.compute(cfg).zones[0];
  assert.equal(zm.plan.dur % 15, 0);
});

test('số béc tối đa trên nhánh tăng khi áp đầu nhánh cao hơn', () => {
  const br = { emit: 'line16', n: 100, sp: 0.3, pipe: 'pe16' };
  const a = M.maxEmitters(br, 1.0 * M.BAR, 10);
  const b = M.maxEmitters(br, 2.0 * M.BAR, 10);
  assert.ok(a > 0 && b >= a, `${a} ${b}`);
});

test('cảnh báo khi các nhánh cùng khu nhận nước quá lệch', () => {
  const cfg = base();
  cfg.branches[1].need = 0.5;   // chậu lớn chỉ cần 0,5 L nhưng chạy cùng số phút với luống rau
  const out = M.compute(cfg);
  assert.ok(out.warn.some(w => /rất lệch/.test(w.text)));
});
