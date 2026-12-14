/*
 * Mô hình thủy lực tính nhanh hệ thống tưới tự động.
 * Dùng chung cho trình duyệt (window.TuoiModel) và Node (require('./model.js')).
 *
 * Đơn vị nội bộ: áp suất = m cột nước, lưu lượng = L/h, chiều dài = m, đường kính = mm.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiModel = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const G = 9.81;        // m/s²
  const NU = 1.0e-6;     // độ nhớt động học của nước ~20 °C (m²/s)
  const BAR = 10.197;    // 1 bar = 10,197 m cột nước
  const K_MICRO = 1.5;   // tổn thất cục bộ ở đầu nối + chỗ cong của dây 4 mm
  const V_MAX = 1.5;     // vận tốc khuyến nghị tối đa trong ống (m/s)

  /* ---------- Danh mục (thông số tham khảo, sửa được) ---------- */

  // id = đường kính trong (mm), eps = độ nhám tuyệt đối (mm)
  const PIPES = {
    t4:    { name: 'Ống 4 mm (4/7)',  id: 4.0,  eps: 0.0015 },
    pe16:  { name: 'Ống PE 16 mm',    id: 13.6, eps: 0.0015 },
    pe20:  { name: 'Ống PE 20 mm',    id: 16.6, eps: 0.0015 },
    pe25:  { name: 'Ống PE 25 mm',    id: 21.0, eps: 0.0015 },
    pvc21: { name: 'Ống PVC Ø21',     id: 18.0, eps: 0.0015 },
    pvc27: { name: 'Ống PVC Ø27',     id: 23.0, eps: 0.0015 },
    pvc34: { name: 'Ống PVC Ø34',     id: 29.5, eps: 0.0015 }
  };

  // qn: L/h tại áp pn (bar); x: số mũ béc (0 = bù áp); pmin/pmax: dải áp làm việc (bar); r: bán kính phun (m)
  const EMITTERS = {
    pc2:       { name: 'Nhỏ giọt bù áp 2 L/h',              cat: 'Nhỏ giọt',    qn: 2,    pn: 1,   x: 0,    pc: true, pmin: 0.7, pmax: 4 },
    pc4:       { name: 'Nhỏ giọt bù áp 4 L/h',              cat: 'Nhỏ giọt',    qn: 4,    pn: 1,   x: 0,    pc: true, pmin: 0.7, pmax: 4 },
    pc8:       { name: 'Nhỏ giọt bù áp 8 L/h',              cat: 'Nhỏ giọt',    qn: 8,    pn: 1,   x: 0,    pc: true, pmin: 0.7, pmax: 4 },
    arrow:     { name: 'Cắm cọc mũi tên 2 L/h',              cat: 'Nhỏ giọt',    qn: 2,    pn: 1,   x: 0.5,  pmin: 0.5, pmax: 2.5 },
    adj8:      { name: 'Nhỏ giọt 8 tia điều chỉnh (mở vừa)', cat: 'Nhỏ giọt',    qn: 20,   pn: 1,   x: 0.5,  pmin: 0.3, pmax: 3 },
    line16:    { name: 'Dây nhỏ giọt 16 mm, 1,6 L/h/lỗ',      cat: 'Dây nhỏ giọt', qn: 1.6, pn: 1,   x: 0.46, pmin: 0.5, pmax: 2.5, inline: true },
    line16pc:  { name: 'Dây nhỏ giọt bù áp 16 mm, 2 L/h/lỗ', cat: 'Dây nhỏ giọt', qn: 2,   pn: 1.5, x: 0,    pc: true, pmin: 0.6, pmax: 3.5, inline: true },
    mist1:     { name: 'Phun sương đơn (nối 4 mm)',          cat: 'Phun sương',  qn: 8,    pn: 3,   x: 0.5,  pmin: 2,   pmax: 6 },
    mist4:     { name: 'Phun sương 4 hướng, 4×7,5 L/h',      cat: 'Phun sương',  qn: 30,   pn: 4,   x: 0.5,  pmin: 3,   pmax: 5 },
    spray:     { name: 'Phun mưa mini cắm cọc 360°',         cat: 'Phun mưa',    qn: 40,   pn: 1.5, x: 0.5,  pmin: 1,   pmax: 2.5, r: 1 },
    butterfly: { name: 'Béc bướm xoay 360°',                 cat: 'Phun mưa',    qn: 100,  pn: 2,   x: 0.5,  pmin: 1.2, pmax: 3,   r: 3 },
    popup:     { name: 'Béc tưới cỏ pop-up 1/2"',            cat: 'Phun mưa',    qn: 500,  pn: 2,   x: 0.5,  pmin: 1.5, pmax: 3.5, r: 3.7 },
    impact:    { name: 'Béc cánh đập 1/2"',                  cat: 'Phun mưa',    qn: 1000, pn: 2.5, x: 0.5,  pmin: 2,   pmax: 4,   r: 10 }
  };

  // hmax: cột áp tối đa (m); qmax: lưu lượng tối đa (L/phút); w: công suất (W); n: dạng đường cong H = Hmax·(1−(Q/Qmax)^n)
  const PUMPS = {
    sub12:   { name: 'Bơm chìm mini 12V 5W',            hmax: 3,  qmax: 4,   w: 5,    n: 2,   sub: true },
    sub40:   { name: 'Bơm chìm 220V 40W (hòn non bộ)',  hmax: 3,  qmax: 40,  w: 40,   n: 2,   sub: true },
    dia60:   { name: 'Bơm màng 12V 60W (áp lực mini)',  hmax: 60, qmax: 4,   w: 60,   n: 1 },
    dia100:  { name: 'Bơm màng 24V 100W',               hmax: 70, qmax: 6,   w: 100,  n: 1 },
    per125:  { name: 'Bơm đẩy cao 125W',                hmax: 20, qmax: 30,  w: 125,  n: 1.3 },
    per200:  { name: 'Bơm đẩy cao 200W',                hmax: 30, qmax: 35,  w: 200,  n: 1.3 },
    per370:  { name: 'Bơm đẩy cao 370W (0,5 HP)',       hmax: 38, qmax: 40,  w: 370,  n: 1.3 },
    cen750:  { name: 'Bơm ly tâm 750W (1 HP)',          hmax: 32, qmax: 110, w: 750,  n: 2 },
    cen1100: { name: 'Bơm ly tâm 1,1 kW (1,5 HP)',      hmax: 38, qmax: 150, w: 1100, n: 2 }
  };

  // step/min: bước chỉnh và thời gian ngắn nhất (phút); cycle: hẹn theo chu kỳ giây
  const TIMERS = {
    digi: { name: 'Timer điện tử (bước 1 phút)',            step: 1,  min: 1 },
    mech: { name: 'Timer cơ 24h (bước 15 phút)',            step: 15, min: 15 },
    ctrl: { name: 'Bộ điều khiển nhiều khu + van điện từ',  step: 1,  min: 1 },
    wifi: { name: 'Công tắc Wi-Fi hẹn giờ',                 step: 1,  min: 1 },
    tap:  { name: 'Timer van vòi dùng pin',                 step: 1,  min: 1 },
    cyc:  { name: 'Timer chu kỳ (giây) cho phun sương',     cycle: true }
  };

  // Nhu cầu nước tham khảo mùa nắng (L/điểm/ngày hoặc mm/ngày)
  const NEEDS = [
    { name: 'Chậu nhỏ Ø15–20 cm', v: 0.3, u: 'L' },
    { name: 'Chậu vừa Ø25–35 cm', v: 1, u: 'L' },
    { name: 'Chậu lớn Ø40–60 cm', v: 3, u: 'L' },
    { name: 'Cây bụi, cây ăn trái nhỏ', v: 8, u: 'L' },
    { name: 'Rau ăn lá', v: 5, u: 'mm' },
    { name: 'Bãi cỏ', v: 5, u: 'mm' },
    { name: 'Bồn hoa', v: 4, u: 'mm' }
  ];

  /* ---------- Thủy lực cơ bản ---------- */

  const num = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
  const area = p => Math.PI * (p.id / 1000) ** 2 / 4;
  const vel = (q, p) => q / 3.6e6 / area(p);                 // L/h → m/s
  const vhead = (q, p) => { const v = vel(q, p); return v * v / (2 * G); };

  function friction(Re, rr) {
    if (!(Re > 0)) return 0;
    if (Re <= 2000) return 64 / Re;                              // chảy tầng
    const sj = r => 0.25 / Math.log10(rr / 3.7 + 5.74 / Math.pow(r, 0.9)) ** 2; // Swamee–Jain
    if (Re >= 4000) return sj(Re);
    const t = (Re - 2000) / 2000;                                // vùng chuyển tiếp
    return (64 / 2000) * (1 - t) + sj(4000) * t;
  }

  // Tổn thất dọc đường Darcy–Weisbach (m), minor = tỉ lệ cộng thêm cho phụ kiện
  function headLoss(q, L, p, minor) {
    if (!(q > 0) || !(L > 0)) return 0;
    const D = p.id / 1000, v = vel(q, p), Re = v * D / NU;
    return friction(Re, p.eps / p.id) * (L / D) * v * v / (2 * G) * (1 + (minor || 0));
  }

  function pipeOf(k) { return PIPES[k] || PIPES.pe16; }

  function emitterOf(br) {
    let e = br.emit === 'custom' ? Object.assign({ name: 'Béc tùy chỉnh', cat: 'Tùy chỉnh' }, br.cust || {}) : EMITTERS[br.emit] || EMITTERS.pc4;
    const x = num(e.x, 0.5);
    const out = Object.assign({}, e, {
      qn: Math.max(0.01, num(e.qn, 4)), x, pc: !!e.pc || x === 0,
      pn: Math.max(0.05, num(e.pn, 1)), pmin: Math.max(0.01, num(e.pmin, 0.5)), pmax: Math.max(0.1, num(e.pmax, 4))
    });
    out.pnM = out.pn * BAR; out.pminM = out.pmin * BAR; out.pmaxM = out.pmax * BAR;
    out.targetM = out.pc ? out.pminM : Math.max(out.pnM, out.pminM);  // áp thiết kế tại béc
    return out;
  }

  // Lưu lượng béc theo áp tại béc P (m)
  function qEmit(e, P) {
    if (!(P > 0)) return 0;
    if (e.pc) return P >= e.pminM ? e.qn : e.qn * Math.sqrt(P / e.pminM);
    return e.qn * Math.pow(P / e.pnM, e.x);
  }

  function pumpOf(src) {
    if (src.pump === 'custom') {
      const c = src.custom || {};
      return { name: 'Bơm tùy chỉnh', hmax: Math.max(0.1, num(c.hmax, 20)), qmax: Math.max(0.1, num(c.qmax, 30)), w: Math.max(0, num(c.w, 125)), n: Math.max(0.5, num(c.n, 1.3)), sub: !!c.sub };
    }
    return PUMPS[src.pump] || PUMPS.per125;
  }

  const pumpHead = (p, q) => p.hmax * (1 - Math.pow(Math.max(q, 0) / (p.qmax * 60), p.n));

  /* ---------- Nút béc (có thể kèm dây 4 mm) ---------- */

  const nodeCache = new Map();

  // Trả về f(P nút trên ống nhánh) → lưu lượng béc; f.pe(P, q) → áp tại béc
  function nodeFunction(br, e) {
    const L = Math.max(0, num(br.micro, 0));
    const dz = L > 0 ? num(br.microDz, 0) : 0;
    if (L <= 0) { const f = P => qEmit(e, P); f.pe = P => P; return f; }
    const key = JSON.stringify([e.qn, e.pn, e.x, e.pc, e.pmin, L, dz]);
    if (nodeCache.has(key)) return nodeCache.get(key);
    const tube = PIPES.t4;
    const pe = (P, q) => P - dz - headLoss(q, L, tube, 0) - K_MICRO * vhead(q, tube);
    const solve = P => {
      let hi = qEmit(e, P - dz), lo = 0;
      if (!(hi > 0)) return 0;
      for (let k = 0; k < 36; k++) { const m = (lo + hi) / 2; if (qEmit(e, pe(P, m)) > m) lo = m; else hi = m; }
      return (lo + hi) / 2;
    };
    const STEP = 0.1, MAX = 160, N = Math.round(MAX / STEP), tab = new Float64Array(N + 1);
    for (let i = 0; i <= N; i++) tab[i] = solve(i * STEP);
    const f = P => {
      if (!(P > 0)) return 0;
      if (P >= MAX) return solve(P);
      const x = P / STEP, i = Math.floor(x), t = x - i;
      return tab[i] + (tab[i + 1] - tab[i]) * t;
    };
    f.pe = pe;
    if (nodeCache.size > 200) nodeCache.clear();
    nodeCache.set(key, f);
    return f;
  }

  /* ---------- Ống nhánh có nhiều béc ---------- */

  // Chia nhánh thành 1 nửa (cấp đầu) hoặc 2 nửa (cấp giữa)
  function halves(br) {
    const n = Math.max(1, Math.round(num(br.n, 1))), s = Math.max(0.01, num(br.sp, 0.3)), dz = num(br.dz, 0);
    if (br.center && n >= 2) {
      const nA = Math.ceil(n / 2);
      return [{ n: nA, a: s / 2, s, rise: dz / 2 }, { n: n - nA, a: s / 2, s, rise: -dz / 2 }];
    }
    const a = br.first === '' || br.first == null ? s : Math.max(0, num(br.first, s));
    return [{ n, a, s, rise: dz }];
  }

  // Tính ngược từ béc cuối (áp Pend) về đầu nhánh
  function march(h, Pend, node, pipe, minor, keep) {
    const { n, a, s, rise } = h, Lh = a + (n - 1) * s;
    const z = i => (i < 0 ? 0 : Lh > 0 ? rise * (a + i * s) / Lh : 0);
    let P = Pend, Q = 0;
    const nodes = keep ? new Array(n) : null;
    for (let i = n - 1; i >= 0; i--) {
      const q = node(P);
      Q += q;
      if (keep) nodes[i] = { P, q, Pe: node.pe(P, q), z: z(i) };
      P += headLoss(Q, i > 0 ? s : a, pipe, minor) + z(i) - z(i - 1);
    }
    return { Pin: P, Q, nodes };
  }

  // Giải f(x) = 0 với f đồng biến trên [lo, hi], f(lo) ≤ 0 ≤ f(hi) – phương pháp Illinois (dây cung cải tiến)
  function illinois(f, lo, hi, flo, fhi, tol) {
    let side = 0;
    for (let k = 0; k < 80; k++) {
      const m = fhi === flo ? (lo + hi) / 2 : (lo * fhi - hi * flo) / (fhi - flo);
      const fm = f(m);
      if (Math.abs(fm) < tol) return m;
      if (fm > 0) { hi = m; fhi = fm; if (side === 1) flo /= 2; side = 1; }
      else { lo = m; flo = fm; if (side === -1) fhi /= 2; side = -1; }
      if (hi - lo < tol * 1e-3) break;
    }
    return (lo + hi) / 2;
  }

  // Tìm x sao cho fn(x).out = target, biết fn đồng biến và fn(hi0).out ≥ target
  function bracketSolve(fn, target, hi0) {
    const f = x => fn(x).out - target;
    const fh = f(hi0);
    if (!(fh > 1e-6)) return hi0;
    const lo = hi0 - fh, fl = f(lo);
    if (fl >= -1e-6) return lo;
    return illinois(f, lo, hi0, fl, fh, 1e-5);
  }

  function solveHalf(h, Pin, node, pipe, minor, keep) {
    const x = bracketSolve(Pend => { const r = march(h, Pend, node, pipe, minor); r.out = r.Pin; return r; }, Pin, Pin - h.rise);
    return march(h, x, node, pipe, minor, keep);
  }

  function makeBranch(br, minor) {
    const e = emitterOf(br), node = nodeFunction(br, e), pipe = pipeOf(br.pipe), feed = pipeOf(br.feedPipe);
    const fL = Math.max(0, num(br.feedLen, 0)), fDz = num(br.feedDz, 0), hs = halves(br);

    function evalAt(x, keep) {
      if (hs.length === 1) {
        const r = march(hs[0], x, node, pipe, minor, keep);
        return { Q: r.Q, Pin: r.Pin, out: r.Pin + headLoss(r.Q, fL, feed, minor) + fDz, parts: [r] };
      }
      const parts = hs.map(h => solveHalf(h, x, node, pipe, minor, keep));
      const Q = parts[0].Q + parts[1].Q;
      return { Q, Pin: x, out: x + headLoss(Q, fL, feed, minor) + fDz, parts };
    }

    function solve(P0, keep) {
      const hi0 = hs.length === 1 ? P0 - fDz - hs[0].rise : P0 - fDz;
      const x = bracketSolve(v => evalAt(v, false), P0, hi0);
      return evalAt(x, keep);
    }

    return { br, e, node, pipe, feed, fL, fDz, hs, solve };
  }

  /* ---------- Thiết bị đầu nguồn ---------- */

  function equipLoss(eq, q) {
    let h = 0;
    if (eq.filter) h += 3 * (q / 3000) ** 2;          // lọc 3/4": ~0,3 bar ở 3 m³/h
    if (eq.valve) h += 3.4 * (q / 2000) ** 2;         // van điện từ 3/4": ~0,33 bar ở 2 m³/h
    if (eq.check) h += 0.3 + 1 * (q / 2000) ** 2;     // van một chiều: áp mở ~0,03 bar
    return h;
  }

  function sourceInfo(cfg) {
    const s = cfg.src || {};
    if (s.kind === 'tap') {
      const P = Math.max(0, num(s.tapBar, 2)) * BAR, Qm = Math.max(0.1, num(s.tapLpm, 15)) * 60;
      return { kind: 'tap', H: q => P * (1 - (q / Qm) ** 2), label: 'Nước máy', lift: 0 };
    }
    if (s.kind === 'gravity') {
      const h = Math.max(0, num(s.gravH, 1));
      return { kind: 'gravity', H: () => h, label: 'Bồn tự chảy', lift: 0 };
    }
    const p = pumpOf(s), lift = num(s.lift, 0);
    return { kind: 'pump', pump: p, lift, H: q => pumpHead(p, q) - lift, label: p.name };
  }

  /* ---------- Giải một lần chạy (một khu) ---------- */

  function buildNet(cfg, brs) {
    const m = cfg.main || {}, eq = cfg.eq || {};
    const minor = Math.max(0, num(m.minor, 10)) / 100;
    const mp = pipeOf(m.pipe), mL = Math.max(0, num(m.len, 0)), mDz = num(m.dz, 0);
    const prv = Math.max(0, num(eq.prv, 0)) * BAR;
    const src = sourceInfo(cfg);
    const branches = brs.map(b => makeBranch(b, minor));
    const P0raw = q => src.H(q) - mDz - headLoss(q, mL, mp, minor) - equipLoss(eq, q);
    const P0of = q => { const p = P0raw(q); return prv > 0 ? Math.min(p, prv) : p; };
    const Qnet = P0 => branches.reduce((t, b) => t + b.solve(P0).Q, 0);
    // cột áp cần ở nguồn (đã gồm độ cao hút) để có áp P0 tại điểm chia nhánh với lưu lượng q
    const Hneed = (P0, q) => P0 + mDz + headLoss(q, mL, mp, minor) + equipLoss(eq, q) + (src.kind === 'pump' ? src.lift : 0);
    return { cfg, m, eq, minor, mp, mL, mDz, prv, src, branches, P0raw, P0of, Qnet, Hneed };
  }

  function summarizeBranch(b, r, P0) {
    const nodes = r.parts.length === 2 ? r.parts[1].nodes.slice().reverse().concat(r.parts[0].nodes) : r.parts[0].nodes;
    const e = b.e;
    let qmin = Infinity, qmax = 0, qs = 0, pemin = Infinity, pemax = -Infinity, nDry = 0, nLow = 0, nHigh = 0, crit = 0;
    nodes.forEach((d, i) => {
      qs += d.q;
      if (d.q < qmin) qmin = d.q;
      if (d.q > qmax) qmax = d.q;
      if (d.Pe < pemin) { pemin = d.Pe; crit = i; }
      if (d.Pe > pemax) pemax = d.Pe;
      d.st = d.q < 0.02 * e.qn ? 'dry' : d.Pe < e.pminM - 1e-6 ? 'low' : d.Pe > e.pmaxM + 1e-6 ? 'high' : 'ok';
      if (d.st === 'dry') nDry++; else if (d.st === 'low') nLow++; else if (d.st === 'high') nHigh++;
    });
    const n = nodes.length, qavg = qs / n;
    const vLat = Math.max(...r.parts.map(p => vel(p.Q, b.pipe)));
    return {
      name: b.br.name || 'Nhánh', zone: b.br.zone, br: b.br, e, n, Q: r.Q, P0, Pin: r.Pin,
      hfFeed: P0 - r.Pin - b.fDz, vFeed: b.fL > 0 ? vel(r.Q, b.feed) : 0, vLat,
      vMicro: num(b.br.micro, 0) > 0 ? vel(qmax, PIPES.t4) : 0,
      nodes, qmin, qmax, qavg, pemin, pemax, nDry, nLow, nHigh, crit,
      eu: qavg > 0 ? qmin / qavg : 0, qvar: qmax > 0 ? (qmax - qmin) / qmax : 0
    };
  }

  function solveRun(cfg, brs) {
    const net = buildNet(cfg, brs);
    const { P0of, Qnet, src } = net;
    const g = q => Qnet(P0of(q)) - q;   // nghịch biến theo q
    const g0 = g(0);
    let Qop = 0;
    if (g0 > 1e-6) { const hi = g0 + 1; Qop = illinois(q => -g(q), 0, hi, -g0, -g(hi), 1e-4); }
    const P0 = P0of(Qop);
    const branches = net.branches.map(b => summarizeBranch(b, b.solve(P0, true), P0));
    const Qsum = branches.reduce((t, b) => t + b.Q, 0);
    const out = {
      Q: Qsum, P0, src: src.kind, srcLabel: src.label,
      Hsrc: src.H(Qsum) + (src.kind === 'pump' ? src.lift : 0),   // cột áp bơm (hoặc áp nguồn) tại điểm làm việc
      Pout: src.H(Qsum),                                           // áp ngay sau bơm/nguồn
      lift: src.kind === 'pump' ? src.lift : 0,
      mDz: net.mDz, hfMain: headLoss(Qsum, net.mL, net.mp, net.minor), hEq: equipLoss(net.eq, Qsum),
      vMain: net.mL > 0 ? vel(Qsum, net.mp) : 0, prvActive: net.prv > 0 && net.P0raw(Qsum) > net.prv + 1e-6,
      prvLoss: net.prv > 0 ? Math.max(0, net.P0raw(Qsum) - net.prv) : 0,
      pump: src.pump || null, branches
    };
    out.req = sizing(net);
    out.curve = systemCurve(net, out);
    return out;
  }

  // Cột áp cần để béc bất lợi nhất của mọi nhánh đạt áp thiết kế
  function sizing(net) {
    if (!net.branches.length) return null;
    let P0req = 0;
    for (const b of net.branches) {
      const minPe = P0 => { const r = b.solve(P0, true); let m = Infinity; for (const p of r.parts) for (const d of p.nodes) m = Math.min(m, d.Pe); return m - b.e.targetM; };
      let lo = -50, hi = 30, flo = minPe(lo), fhi = minPe(hi);
      if (flo >= 0) { P0req = Math.max(P0req, lo); continue; }
      while (fhi < 0 && hi < 2000) { lo = hi; flo = fhi; hi *= 2; fhi = minPe(hi); }
      if (fhi < 0) return { impossible: true };
      hi = illinois(minPe, lo, hi, flo, fhi, 1e-3) + 1e-3;
      P0req = Math.max(P0req, hi);
    }
    const Q = net.Qnet(P0req);
    return { P0: P0req, Q, H: net.Hneed(P0req, Q) };
  }

  // Đường đặc tính hệ thống (cột áp cần theo lưu lượng) và đường nguồn
  function systemCurve(net, run) {
    const pts = [];
    const top = Math.max(run.P0 * 1.8, (run.req && run.req.P0 || 0) * 1.5, 15);
    for (let i = 0; i <= 28; i++) {
      const P0 = top * (i / 28) ** 1.4;
      const Q = net.Qnet(P0);
      pts.push([Q, net.Hneed(P0, Q)]);
    }
    return pts;
  }

  /* ---------- Giới hạn chiều dài nhánh ---------- */

  // Số béc tối đa trên nhánh (giữ áp đầu nhánh Pin) để mọi béc ≥ Pmin và chênh lưu lượng ≤ lim
  function maxEmitters(br, Pin, minorPct, lim) {
    lim = lim == null ? 0.1 : lim;
    const e = emitterOf(br), node = nodeFunction(br, e), pipe = pipeOf(br.pipe);
    const minor = (minorPct == null ? 10 : minorPct) / 100;
    const n0 = Math.max(1, Math.round(num(br.n, 1)));
    const L0 = (n0 - 1) * num(br.sp, 0.3) || 1;
    const ok = n => {
      const b2 = Object.assign({}, br, { n, dz: num(br.dz, 0) * Math.max(0, (n - 1) * num(br.sp, 0.3)) / L0 });
      let qmin = Infinity, qmax = 0;
      for (const h of halves(b2)) {
        const r = solveHalf(h, Pin, node, pipe, minor, true);
        for (const d of r.nodes) {
          if (node.pe(d.P, d.q) < e.pminM - 1e-6) return false;
          qmin = Math.min(qmin, d.q); qmax = Math.max(qmax, d.q);
        }
      }
      return qmax > 0 && (qmax - qmin) / qmax <= lim + 1e-9;
    };
    if (!ok(1)) return 0;
    let lo = 1, hi = 2;
    while (ok(hi)) { lo = hi; hi *= 2; if (hi > 4096) return 4096; }
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ok(m)) lo = m; else hi = m; }
    return lo;
  }

  /* ---------- Lịch tưới ---------- */

  function parseTimes(str) {
    return String(str || '').split(/[,;\s]+/).map(t => t.trim()).filter(Boolean).map(t => {
      const m = t.match(/^(\d{1,2})(?:[:hg.](\d{1,2})?)?$/i);
      if (!m) return null;
      const h = +m[1], mi = m[2] ? +m[2] : 0;
      return h < 24 && mi < 60 ? h * 60 + mi : null;
    }).filter(v => v != null).sort((a, b) => a - b);
  }
  const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const parseHM = (s, d) => { const t = parseTimes(s); return t.length ? t[0] : d; };

  // Nhu cầu nước / ngày của một nhánh (L), null nếu không đặt
  function branchNeed(br, n) {
    const v = num(br.need, 0);
    if (!(v > 0) || br.needUnit === 'none') return null;
    if (br.needUnit === 'mm') {
      const s = num(br.sp, 0.3), A = num(br.area, 0) > 0 ? num(br.area, 0) : n * s * Math.max(s, 1);
      return { day: v * A, area: A };
    }
    return { day: v * n, area: null };
  }

  function planZone(zone, run, cfg) {
    const t = TIMERS[zone.timer] || TIMERS.digi;
    const res = { zone, timer: t, segs: [], warn: [] };
    const brs = run ? run.branches : [];
    if (t.cycle) {
      const on = Math.max(1, num(zone.on, 15)), off = Math.max(0.1, num(zone.off, 15));
      const a = parseHM(zone.from, 480), b = parseHM(zone.to, 1020);
      const win = b > a ? b - a : b + 1440 - a;
      const per = on / 60 + off, cycles = Math.max(0, Math.floor(win / per) + (win % per >= on / 60 ? 1 : 0));
      res.mode = 'cycle'; res.cycles = cycles; res.runs = cycles; res.dur = on / 60; res.window = [a, win];
      res.minutesDay = cycles * on / 60;
      for (let i = 0; i < cycles; i++) res.segs.push([a + i * per, on / 60]);
    } else {
      const starts = parseTimes(zone.starts);
      res.mode = 'times'; res.runs = starts.length;
      // thời gian đề xuất: lượng cần mỗi lần / (Q nhánh × EU)
      let sug = null;
      res.branchNeeds = brs.map(b => {
        const nd = branchNeed(b.br, b.n);
        if (!nd || !starts.length || !(b.Q > 0)) return { nd, sug: null };
        const s = nd.day / starts.length / (b.Q * Math.min(1, Math.max(b.eu, 0.6))) * 60;
        sug = Math.max(sug || 0, s);
        return { nd, sug: s };
      });
      res.sugRaw = sug;
      const step = t.step || 1, minT = t.min || 1;
      res.sug = sug == null ? null : Math.max(minT, Math.ceil(sug / step - 1e-9) * step);
      const manual = num(zone.dur, 0);
      res.dur = manual > 0 ? manual : (res.sug != null ? res.sug : Math.max(minT, 5));
      res.auto = !(manual > 0);
      res.minutesDay = res.dur * starts.length;
      starts.forEach(s => res.segs.push([s, res.dur]));
      if (manual > 0 && t.step > 1 && manual % t.step) res.warn.push({ lvl: 'warn', text: `${zone.name}: timer cơ chỉ chỉnh theo bước ${t.step} phút, ${manual} phút sẽ thành ${Math.ceil(manual / t.step) * t.step} phút.` });
      if (sug != null && t.min > 1 && sug < t.min * 0.7) {
        res.warn.push({ lvl: 'warn', text: `${zone.name}: chỉ cần khoảng ${fmt(sug, 1)} phút mỗi lần nhưng ${t.name.toLowerCase()} ngắn nhất ${t.min} phút → tưới dư khoảng ${fmt(t.min / sug, 1)} lần. Nên dùng timer điện tử bước 1 phút.` });
      }
      if (!starts.length) res.warn.push({ lvl: 'warn', text: `${zone.name}: chưa có giờ tưới (ví dụ “06:00, 17:00”).` });
    }
    // nước, điện
    const Q = run ? run.Q : 0;
    res.Lrun = Q * res.dur / 60;
    res.Lday = Q * res.minutesDay / 60;
    const src = sourceInfo(cfg);
    res.kWh = src.kind === 'pump' ? src.pump.w * res.minutesDay / 60 / 1000 : 0;
    res.applied = brs.map(b => {
      const nd = branchNeed(b.br, b.n), day = b.Q * res.minutesDay / 60;
      return { name: b.name, day, need: nd ? nd.day : null, ratio: nd ? day / nd.day : null, perPoint: day / b.n, mm: nd && nd.area ? day / nd.area : null, pr: nd && nd.area ? b.Q / nd.area : null };
    });
    const rs = res.applied.filter(x => x.ratio != null && x.ratio > 0);
    if (rs.length > 1) {
      const hi = rs.reduce((m, x) => (x.ratio > m.ratio ? x : m)), lo = rs.reduce((m, x) => (x.ratio < m.ratio ? x : m));
      if (hi.ratio / lo.ratio > 1.8) res.warn.push({ lvl: 'warn', text: `${zone.name}: các nhánh chạy cùng số phút nhưng nhận nước rất lệch (${hi.name} ${fmt(hi.ratio * 100, 0)}%, ${lo.name} ${fmt(lo.ratio * 100, 0)}% nhu cầu). Tách sang khu riêng hoặc đổi béc cho cân lưu lượng.` });
    }
    return res;
  }

  /* ---------- Cảnh báo ---------- */

  const fmt = (v, d) => (Number.isFinite(v) ? v : 0).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: 0 });
  const bar = m => fmt(m / BAR, 2) + ' bar';

  function runWarnings(cfg, run, zoneName) {
    const w = [], s = cfg.src || {}, pre = zoneName ? zoneName + ' – ' : '';
    if (!run.branches.length) return w;
    if (!(run.Q > 0.01)) {
      w.push({ lvl: 'bad', text: `${pre}không có nước tới béc: nguồn không đủ áp để đẩy nước lên ${fmt(run.mDz + run.lift)} m và qua đường ống.` });
    }
    for (const b of run.branches) {
      const e = b.e, nm = pre + b.name;
      if (run.Q > 0.01 && b.nDry) w.push({ lvl: 'bad', text: `${nm}: ${b.nDry}/${b.n} béc gần như không ra nước.` });
      if (b.nLow) w.push({ lvl: 'bad', text: `${nm}: ${b.nLow}/${b.n} béc dưới áp tối thiểu ${fmt(e.pmin, 2)} bar (thấp nhất ${bar(b.pemin)}).` });
      if (b.nHigh) w.push({ lvl: 'warn', text: `${nm}: áp tại béc lên tới ${bar(b.pemax)}, vượt ${fmt(e.pmax, 1)} bar – lắp van giảm áp hoặc chọn bơm nhỏ hơn.` });
      if (b.qvar > 0.1 && b.Q > 0.01) {
        const nmax = maxEmitters(b.br, b.Pin, num((cfg.main || {}).minor, 10));
        const hint = nmax > 0 ? `tối đa khoảng ${nmax} béc mỗi nhánh với áp đầu nhánh hiện tại, ` : '';
        w.push({ lvl: b.qvar > 0.2 ? 'bad' : 'warn', text: `${nm}: lưu lượng béc chênh ${fmt(b.qvar * 100, 0)}% (${fmt(b.qmax, 1)} → ${fmt(b.qmin, 1)} L/h). Giữ dưới 10%: ${hint}cấp nước ở giữa nhánh hoặc dùng ống lớn hơn.` });
      }
      if (b.vLat > V_MAX) w.push({ lvl: 'warn', text: `${nm}: vận tốc đầu ống nhánh ${fmt(b.vLat, 2)} m/s > ${fmt(V_MAX)} m/s – nên dùng ống lớn hơn.` });
      if (b.vFeed > V_MAX) w.push({ lvl: 'warn', text: `${nm}: vận tốc ống dẫn ${fmt(b.vFeed, 2)} m/s > ${fmt(V_MAX)} m/s – mất ${fmt(b.hfFeed, 1)} m áp, nên tăng cỡ ống.` });
      if (b.vMicro > V_MAX) w.push({ lvl: 'warn', text: `${nm}: dây 4 mm chảy ${fmt(b.vMicro, 2)} m/s – béc quá lớn so với dây 4 mm, nên nối trực tiếp vào ống nhánh.` });
      if (e.cat === 'Phun sương' && b.pemin < 3 * BAR && b.pemin >= e.pminM) w.push({ lvl: 'info', text: `${nm}: phun sương mịn nhất khi áp ≥ 3 bar; hiện ${bar(b.pemin)}.` });
    }
    if (run.vMain > V_MAX) w.push({ lvl: 'warn', text: `${pre}vận tốc trong ống chính ${fmt(run.vMain, 2)} m/s > ${fmt(V_MAX)} m/s, mất ${fmt(run.hfMain, 1)} m áp do ma sát – nên tăng cỡ ống chính.` });
    if (run.src === 'pump' && run.pump) {
      const p = run.pump, ratio = run.Q / (p.qmax * 60);
      if (p.n >= 1.3 && ratio < 0.1 && run.Q > 0) w.push({ lvl: 'warn', text: `${pre}bơm chỉ chạy ${fmt(ratio * 100, 0)}% lưu lượng định mức – gần như đóng van, bơm dễ nóng. Nên dùng bơm màng nhỏ, thêm béc hoặc lắp rơ-le áp/bình tích áp.` });
      if (ratio > 0.9) w.push({ lvl: 'warn', text: `${pre}bơm chạy sát lưu lượng tối đa, cột áp còn rất thấp – chia khu tưới hoặc chọn bơm lớn hơn.` });
      if (p.sub && run.lift > 0) w.push({ lvl: 'bad', text: `Bơm chìm phải đặt ngập trong nước (độ cao bơm so với mặt nước đang là +${fmt(run.lift)} m).` });
      if (!p.sub && run.lift > 7) w.push({ lvl: 'bad', text: `Bơm đặt cao hơn mặt nước ${fmt(run.lift)} m – vượt khả năng hút thực tế (~7 m). Hạ bơm hoặc dùng bơm chìm.` });
      else if (!p.sub && run.lift > 4 && p.n === 1) w.push({ lvl: 'warn', text: `Bơm màng mini thường chỉ tự hút 1–2 m; mặt nước đang thấp hơn bơm ${fmt(run.lift)} m.` });
    }
    if ((cfg.eq || {}).valve && run.Q > 0 && run.Pout - equipLoss({ filter: (cfg.eq || {}).filter }, run.Q) < 3) {
      w.push({ lvl: 'warn', text: `${pre}áp tại van điện từ chỉ ${bar(run.Pout)} – van loại thường (màng dẫn hướng) cần ≥ 0,2–0,5 bar để mở. Dùng van tác động trực tiếp (0 bar).` });
    }
    if (run.prvActive) w.push({ lvl: 'info', text: `${pre}van giảm áp đang giữ ${fmt(num((cfg.eq || {}).prv, 0), 1)} bar ở điểm chia nhánh (bỏ đi ${fmt(run.prvLoss, 1)} m áp dư).` });
    return w;
  }

  /* ---------- Tính toàn bộ ---------- */

  function compute(cfg) {
    const zones = (cfg.zones || []).length ? cfg.zones : [{ id: 1, name: 'Khu 1', timer: 'digi', starts: '06:00' }];
    const out = { zones: [], warn: [], totals: { Lday: 0, kWh: 0, minutes: 0 } };
    const multi = zones.length > 1;
    for (const z of zones) {
      const brs = (cfg.branches || []).filter(b => String(b.zone) === String(z.id));
      const run = brs.length ? solveRun(cfg, brs) : null;
      const plan = planZone(z, run, cfg);
      out.zones.push({ zone: z, run, plan });
      if (run) out.warn.push(...runWarnings(cfg, run, multi ? z.name : ''));
      out.warn.push(...plan.warn);
      out.totals.Lday += plan.Lday; out.totals.kWh += plan.kWh; out.totals.minutes += plan.minutesDay;
    }
    // nhánh không thuộc khu nào
    const ids = new Set(zones.map(z => String(z.id)));
    const orphan = (cfg.branches || []).filter(b => !ids.has(String(b.zone)));
    if (orphan.length) out.warn.push({ lvl: 'warn', text: `${orphan.map(b => b.name).join(', ')} chưa thuộc khu tưới nào nên không được tính.` });
    // trùng giờ giữa các khu
    for (let i = 0; i < out.zones.length; i++) for (let j = i + 1; j < out.zones.length; j++) {
      const A = out.zones[i], B = out.zones[j];
      if (!A.run || !B.run) continue;
      if (overlaps(A.plan.segs, B.plan.segs)) out.warn.push({ lvl: 'warn', text: `${A.zone.name} và ${B.zone.name} trùng giờ chạy – nguồn phải cấp cho cả hai cùng lúc, áp sẽ thấp hơn kết quả tính. Nên xếp lệch giờ.` });
    }
    // bồn chứa
    const s = cfg.src || {}, tank = num(s.tankL, 0);
    if (s.kind !== 'tap' && tank > 0) {
      const maxRun = Math.max(0, ...out.zones.map(z => z.plan.Lrun));
      if (maxRun > tank * 0.9) out.warn.push({ lvl: 'bad', text: `Mỗi lần tưới cần ${fmt(maxRun, 0)} L nhưng bồn chỉ ${fmt(tank, 0)} L – bơm sẽ chạy khô. Tăng bồn hoặc lắp phao/cảm biến cạn nước.` });
      else if (out.totals.Lday > tank) out.warn.push({ lvl: 'info', text: `Mỗi ngày dùng ${fmt(out.totals.Lday, 0)} L, nhiều hơn bồn ${fmt(tank, 0)} L – cần châm nước hằng ngày hoặc lắp van phao.` });
    }
    // số lần khởi động bơm
    const src = sourceInfo(cfg);
    for (const z of out.zones) if (src.kind === 'pump' && z.plan.mode === 'cycle' && z.plan.cycles > 60 && src.pump.n > 1) {
      out.warn.push({ lvl: 'warn', text: `${z.zone.name}: bơm khởi động ${z.plan.cycles} lần/ngày – bơm 220V dễ hỏng tụ/rơ-le; nên dùng bơm màng 12/24V cho phun sương.` });
    }
    const c = cfg.cost || {};
    out.totals.m3month = out.totals.Lday * 30 / 1000;
    out.totals.kWhMonth = out.totals.kWh * 30;
    out.totals.vndMonth = out.totals.kWhMonth * num(c.elec, 3000) + out.totals.m3month * (s.kind === 'tap' ? num(c.water, 12000) : 0);
    out.pumps = comparePumps(cfg, out.zones);
    return out;
  }

  function overlaps(a, b) {
    const norm = segs => segs.flatMap(([s, d]) => { s = ((s % 1440) + 1440) % 1440; return s + d > 1440 ? [[s, 1440], [0, s + d - 1440]] : [[s, s + d]]; });
    const A = norm(a), B = norm(b);
    return A.some(([s1, e1]) => B.some(([s2, e2]) => s1 < e2 && s2 < e1));
  }

  // So sánh các bơm trong danh mục với yêu cầu (Q, H) của khu khó nhất
  function comparePumps(cfg, zones) {
    const reqs = zones.map(z => z.run && z.run.req).filter(r => r && !r.impossible);
    if (!reqs.length) return null;
    const lift = (cfg.src || {}).kind === 'pump' ? num((cfg.src || {}).lift, 0) : 0;
    const list = Object.entries(PUMPS).map(([k, p]) => {
      let margin = Infinity, worst = null;
      for (const r of reqs) {
        const m = pumpHead(p, r.Q) / r.H;
        if (m < margin) { margin = m; worst = r; }
      }
      const okLift = p.sub ? lift <= 0 : lift <= 7;
      return { key: k, pump: p, margin: okLift ? margin : 0, H: pumpHead(p, worst.Q), req: worst, okLift };
    });
    const good = list.filter(x => x.margin >= 1.1).sort((a, b) => a.pump.w - b.pump.w);
    return { list, best: good.length ? good[0].key : null, req: reqs.reduce((a, b) => (b.H > a.H ? b : a)) };
  }

  return {
    BAR, G, NU, V_MAX, PIPES, EMITTERS, PUMPS, TIMERS, NEEDS,
    friction, headLoss, vel, qEmit, emitterOf, pumpOf, pumpHead, equipLoss,
    halves, march, makeBranch, solveRun, maxEmitters, parseTimes, hhmm, branchNeed, planZone,
    runWarnings, compute, comparePumps, fmt, sourceInfo
  };
}));
