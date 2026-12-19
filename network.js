/*
 * Mạng ống vẽ trên mặt bằng → đồ thị → thủy lực, phụ kiện tự động, bóc vật tư.
 * Mặt bằng (plan): { walls, areas, pipes:[{id,type,pts:[[x,y,z]],z}], items:[{id,kind,x,y,z,...}], fits:{}, dims, notes }
 * Đơn vị: m, áp m cột nước, lưu lượng L/h.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./catalog.js'), require('./model.js'), require('./shapes.js'));
  else root.TuoiNet = factory(root.TuoiCatalog, root.TuoiModel, root.TuoiShape);
}(typeof self !== 'undefined' ? self : this, function (CAT, M, SH) {
  'use strict';
  const { PIPES, EMITTERS, PUMPS, EQUIP } = CAT;
  const { BAR, headLoss, vel, qEmit, emitterOf, pumpHead, K_MICRO } = M;
  const HYD = new Set(['source', 'pump', 'valve', 'filter', 'prv', 'check', 'ball', 'gauge', 'meter', 'venturi', 'psw', 'tankP', 'air']);
  const G = 9.81;

  /* ---------- Hình học ---------- */
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function projSeg(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    let t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    const q = [a[0] + t * dx, a[1] + t * dy, (a[2] || 0) + t * ((b[2] || 0) - (a[2] || 0))];
    return { t, q, d: d2(p, q) };
  }
  function polyArea(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  function inPoly(p, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  const num = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };

  // Béc pop-up/rotor ren chỉnh góc phun: lưu lượng tỉ lệ với góc (cùng cường độ phun)
  function emitterSpec(it) {
    const s = emitterOf(it.em === 'custom' ? { emit: 'custom', cust: it.cust } : { emit: it.em });
    const e = EMITTERS[it.em];
    if (e && e.conn === 'thread' && (e.pat === 'spray' || e.pat === 'rotor') && num(it.arc, 360) < 360) s.qn *= Math.max(10, num(it.arc, 360)) / 360;
    return s;
  }
  function linkTube(it) {
    const e = EMITTERS[it.em] || {};
    if (it.tube && PIPES[it.tube]) return it.tube;
    if (e.conn === 'push6') return 'pu6';
    if (e.conn === 'thread') return 'pe16';
    return 't4';
  }
  // Mực nước tại nguồn (cao độ tuyệt đối, m)
  function waterLevel(src) {
    if (!src) return null;
    const z = num(src.z, 0);
    if (src.src === 'well') return z - Math.max(0, num(src.depth, 5));
    if (src.src === 'tap' || src.src === 'main' || src.src === 'floortap' || src.src === 'stub') return z;
    return z + Math.max(0, num(src.water, 1));
  }

  /* ---------- Dựng đồ thị ---------- */
  function build(plan) {
    const items = plan.items || [], warn = [];
    const base = [];
    for (const p of plan.pipes || []) {
      if (!PIPES[p.type]) continue;
      const pts = p.pts.map(v => [v[0], v[1], v[2] != null ? v[2] : num(p.z, 0)]);
      for (let i = 0; i + 1 < pts.length; i++) base.push({ a: pts[i], b: pts[i + 1], type: p.type, pid: p.id });
    }
    // điểm cắt: đỉnh ống khác, thiết bị, chân béc
    const cut = base.map(() => []);
    const cand = [];
    for (const p of plan.pipes || []) for (const v of p.pts) cand.push(v);
    for (const it of items) if (HYD.has(it.kind)) cand.push([it.x, it.y]);
    const links = [];
    for (const it of items) {
      if (it.kind !== 'emitter') continue;
      let best = null;
      base.forEach((s, i) => {
        const r = projSeg([it.x, it.y], s.a, s.b);
        // khoảng cách 3D: béc chậu dưới sàn không bị gắn nhầm vào ống treo trên giàn
        const zs = s.a[2] + r.t * (s.b[2] - s.a[2]), ez = it.z == null ? zs : num(it.z, zs);
        r.d3 = Math.hypot(r.d, Math.max(0, Math.abs(ez - zs) - 0.6));
        if (!best || r.d3 < best.d3 - 1e-9) best = Object.assign(r, { i });
      });
      const maxL = num(plan.maxLink, 3);
      if (!best || best.d > maxL) { links.push({ it, none: true }); continue; }
      links.push({ it, at: best.q, seg: best.i, d: best.d });
      cut[best.i].push(best.t);
    }
    base.forEach((s, i) => {
      for (const c of cand) { const r = projSeg(c, s.a, s.b); if (r.d < 0.05 && r.t > 1e-4 && r.t < 1 - 1e-4) cut[i].push(r.t); }
    });
    // nút
    const nodes = [], nodeKey = new Map();
    function nodeAt(p) {
      const kx = Math.round(p[0] * 50), ky = Math.round(p[1] * 50), k = kx + ',' + ky, z = p[2] || 0;
      // xét cả ô lân cận để hai điểm sát biên làm tròn vẫn gộp làm một
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const l = nodeKey.get((kx + dx) + ',' + (ky + dy)); if (!l) continue;
        for (const id of l) if (Math.hypot(nodes[id].x - p[0], nodes[id].y - p[1]) < 0.02 && Math.abs(nodes[id].z - z) <= 0.15) return id;
      }
      let list = nodeKey.get(k);
      if (!list) nodeKey.set(k, list = []);
      const id = nodes.length;
      nodes.push({ id, x: p[0], y: p[1], z, items: [], adj: [] });
      list.push(id);
      return id;
    }
    const edges = [];
    function addEdge(a, b, type, L, o) {
      if (a === b) return;
      const e = Object.assign({ id: edges.length, a, b, type, L }, o || {});
      edges.push(e); nodes[a].adj.push(e.id); nodes[b].adj.push(e.id);
      return e;
    }
    base.forEach((s, i) => {
      const ts = [0, ...cut[i].sort((x, y) => x - y), 1].filter((t, k, arr) => k === 0 || t - arr[k - 1] > 1e-5);
      const P = t => [s.a[0] + t * (s.b[0] - s.a[0]), s.a[1] + t * (s.b[1] - s.a[1]), s.a[2] + t * (s.b[2] - s.a[2])];
      for (let k = 0; k + 1 < ts.length; k++) {
        const p = P(ts[k]), q = P(ts[k + 1]);
        addEdge(nodeAt(p), nodeAt(q), s.type, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), { pid: s.pid });
      }
    });
    // gắn thiết bị vào nút (bồn/bể chỉ nhận nút ở đáy, dưới mặt nước)
    function findNode(x, y, z, zmax) {
      let best = -1, bd = Infinity;
      for (const n of nodes) { if (zmax != null && n.z > zmax) continue; const dd = Math.hypot(n.x - x, n.y - y); if (dd < 0.06) { const s = dd * 10 + Math.abs(n.z - (z == null ? n.z : z)); if (s < bd) { bd = s; best = n.id; } } }
      return best;
    }
    const isTank = it => it.kind === 'source' && (it.src === 'roof' || it.src === 'ground');
    const itemNode = new Map();
    for (const it of items) {
      if (!HYD.has(it.kind)) continue;
      const n = findNode(it.x, it.y, it.z, isTank(it) ? waterLevel(it) + 0.2 : null);
      if (n >= 0) { nodes[n].items.push(it); itemNode.set(it.id, n); }
    }
    // miệng bồn: đầu ống cụt đổ vào bồn từ trên mặt nước (ống cấp có phao) → cửa xả tự do
    const inlets = [];
    for (const tk of items.filter(isTank)) {
      const wl = waterLevel(tk), cap = num(tk.cap, 1000), T = (CAT.TANKS || []).find(t => t.L >= cap) || { d: cap <= 120 ? 0.5 : 1.2, h: 1.5 };
      const rr = Math.max(0.6, (T.d || 1) / 2 + 0.3);
      for (const n of nodes) {
        if (n.emitter || n.items.length || n.adj.length !== 1 || n.inlet) continue;
        if (Math.hypot(n.x - tk.x, n.y - tk.y) <= rr && n.z > wl - 0.05 && n.z <= num(tk.z, 0) + (T.h || 1.5) + 1) { n.inlet = tk; inlets.push(n.id); }
      }
    }
    // béc: nút riêng + dây nối
    const emitters = [];
    for (const l of links) {
      if (l.none) { warn.push({ lvl: 'warn', text: `Béc ${l.it.label || ''} chưa nối vào ống nào (xa hơn ${num(plan.maxLink, 3)} m).`, ref: l.it.id }); continue; }
      const host = findNode(l.at[0], l.at[1], l.at[2]);
      if (host < 0) continue;
      const e = EMITTERS[l.it.em] || {}, ez = num(l.it.z, nodes[host].z), dz = ez - nodes[host].z;
      const id = nodes.length;
      nodes.push({ id, x: l.it.x, y: l.it.y, z: ez, items: [], adj: [], emitter: l.it });
      const direct = e.conn === 'inline' || (e.conn === 'thread' && l.d < 0.05);
      const type = direct ? edges[nodes[host].adj[0]].type : linkTube(l.it);
      const L = direct ? Math.abs(dz) : num(l.it.tubeLen, l.d + Math.abs(dz) + 0.1);
      addEdge(host, id, type, L, { link: true, direct, item: l.it.id });
      emitters.push({ node: id, it: l.it, host, d: l.d, tube: type, L, direct });
    }
    // gốc: mỗi mạng liên thông một gốc, ưu tiên bơm > bồn/bể > thủy cục > vòi
    const pri = it => it.kind === 'pump' ? 0 : isTank(it) ? 1 : it.src === 'main' || it.src === 'stub' ? 2 : it.src === 'well' ? 4 : 3;
    const cands = items.filter(i => (i.kind === 'pump' || i.kind === 'source') && itemNode.has(i.id)).sort((a, b) => pri(a) - pri(b));
    const sources = items.filter(i => i.kind === 'source');
    if (!items.some(i => i.kind === 'pump' || i.kind === 'source')) warn.push({ lvl: 'bad', text: 'Chưa đặt nguồn nước (thủy cục, vòi, bồn, giếng) hoặc bơm.' });
    else if (!cands.length) { const pp = items.find(i => i.kind === 'pump'); warn.push({ lvl: 'bad', text: `${pp ? 'Bơm' : 'Nguồn nước'} chưa nối vào đầu ống nào – đặt ${pp ? 'bơm' : 'nguồn'} đúng tại đầu một đường ống.` }); }
    const parent = new Int32Array(nodes.length).fill(-1), pEdge = new Int32Array(nodes.length).fill(-1), comp = new Int32Array(nodes.length).fill(-1), order = [];
    const seen = new Uint8Array(nodes.length), used = new Uint8Array(edges.length), comps = [];
    let loops = 0;
    for (const it of cands) {
      const r0 = itemNode.get(it.id); if (seen[r0]) continue;
      const ci = comps.length, ord = [r0]; seen[r0] = 1; comp[r0] = ci;
      for (let h = 0; h < ord.length; h++) {
        const n = ord[h];
        for (const eid of nodes[n].adj) {
          if (used[eid]) continue; used[eid] = 1;
          const e = edges[eid], m = e.a === n ? e.b : e.a;
          if (seen[m]) { loops++; continue; }
          seen[m] = 1; parent[m] = n; pEdge[m] = eid; comp[m] = ci; ord.push(m);
        }
      }
      order.push(...ord);
      comps.push({ i: ci, root: r0, rootItem: it, pump: it.kind === 'pump' ? it : null, src: it.kind === 'source' ? it : null, order: ord, emit: 0, inlets: ord.filter(n => nodes[n].inlet) });
    }
    for (const c of comps) {
      c.emit = emitters.filter(e => comp[e.node] === c.i).length;
      if (c.pump) {
        const inC = sources.filter(s => itemNode.has(s.id) && comp[itemNode.get(s.id)] === c.i);
        const free = sources.filter(s => !itemNode.has(s.id) || !comps.some(k => k.rootItem === s));
        const pool = inC.length ? inC : free.length ? free : sources;
        c.src = pool.slice().sort((a, b) => Math.hypot(a.x - c.pump.x, a.y - c.pump.y) - Math.hypot(b.x - c.pump.x, b.y - c.pump.y))[0] || null;
      }
    }
    let main = 0; comps.forEach((c, i) => { if (c.emit > comps[main].emit) main = i; });
    const M0 = comps[main] || {};
    if (comps.length) {
      const unreached = emitters.filter(e => !seen[e.node]).length;
      if (unreached) warn.push({ lvl: 'warn', text: `${unreached} béc nằm trên ống không nối về nguồn.` });
      if (loops) warn.push({ lvl: 'info', text: `Mạng có ${loops} vòng khép kín; mô hình tính theo cây nên bỏ qua ${loops} đoạn để mở vòng.` });
    }
    const root = M0.root, rootItem = M0.rootItem, pump = M0.pump || null, src = M0.src || (comps.length ? null : sources[0] || null);
    const children = nodes.map(() => []);
    for (const n of order) if (parent[n] >= 0) children[parent[n]].push(n);
    // khu tưới theo van điện từ phía trên
    const zone = new Array(nodes.length).fill(null);
    for (const n of order) {
      const v = nodes[n].items.find(i => i.kind === 'valve');
      zone[n] = v ? String(v.zone || 1) : parent[n] >= 0 ? zone[parent[n]] : null;
    }
    const zones = [...new Set(items.filter(i => i.kind === 'valve' && itemNode.has(i.id)).map(i => String(i.zone || 1)))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
    return { plan, nodes, edges, emitters, root, rootItem, pump, src, order, parent, pEdge, children, zone, zones, warn, itemNode, comps, comp, main, inlets };
  }

  /* ---------- Thủy lực ---------- */
  // tổn thất qua thiết bị đặt tại nút (vòi/thủy cục nằm giữa đường ống tính như van khóa mở hết)
  function devLoss(node, q, skip) {
    let h = 0;
    for (const it of node.items) {
      if (it === skip || it.kind === 'prv' || it.kind === 'pump') continue;
      const k = it.kind === 'source' ? (it.src === 'main' ? 'meter' : it.src === 'tap' || it.src === 'floortap' || it.src === 'stub' ? 'ball' : null) : it.model;
      if (!k) continue;
      const eq = EQUIP[k] || EQUIP[{ filter: 'filter34', valve: 'sv24', check: 'check', ball: 'ball', meter: 'meter', venturi: 'venturi' }[it.kind]];
      if (!eq || !eq.dp) continue;
      h += eq.dp * (q / eq.q0) ** 2 + (eq.c || 0);
    }
    return h;
  }
  function edgeLoss(e, q) {
    const p = PIPES[e.type];
    let h = headLoss(q, e.L, p, e.link ? 0 : 0.1);
    if (e.link && !e.direct) h += K_MICRO * vel(q, p) ** 2 / (2 * G);
    return h;
  }
  const f2 = v => (Number.isFinite(v) ? v : 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  // Áp đo tại vòi: P(q) = P0·(1 − (q/qmax)²)
  const measured = (bar, lpm) => q => Math.max(0, bar) * BAR * (1 - (q / (Math.max(0.1, lpm) * 60)) ** 2);
  // Vòi ở tầng: nguồn cấp của nhà (bồn mái hoặc thủy cục) trừ chênh cao, ma sát ống cấp trong nhà và tổn thất qua vòi
  function houseTap(src, plan) {
    const feed = src.feed || 'roof', z = num(src.z, 0), pipe = PIPES[src.house] || PIPES.ppr25, steps = [];
    if (feed === 'measured') { const b = num(src.bar, 1.5), l = num(src.lpm, 15); steps.push(['Áp đo tại vòi khi đóng', `${f2(b)} bar = ${f2(b * BAR)} m`]); return { H: measured(b, l), Hs: b * BAR, steps, label: 'Vòi tầng (áp đo)' }; }
    let Hs, Lv;
    if (feed === 'main') {
      const b = num(src.mainBar, 1.2), zm = num(src.meterZ, 0);
      Hs = b * BAR - (z - zm); Lv = Math.abs(z - zm);
      steps.push(['Áp thủy cục tại đồng hồ', `${f2(b)} bar = ${f2(b * BAR)} m`], ['Chênh cao vòi – đồng hồ', `${f2(z)} − ${f2(zm)} = ${f2(z - zm)} m`], ['Cột áp tĩnh tại vòi', `${f2(b * BAR)} − ${f2(z - zm)} = ${f2(Hs)} m`]);
    } else {
      const tk = (plan.items || []).find(i => i.kind === 'source' && i.src === 'roof');
      const wl = src.tankWl != null && src.tankWl !== '' ? num(src.tankWl, z + 6) : tk ? waterLevel(tk) : z + 6;
      Hs = wl - z; Lv = Math.abs(Hs);
      steps.push(['Mực nước bồn mái', `${f2(wl)} m${tk && (src.tankWl == null || src.tankWl === '') ? ' (lấy từ bồn mái trên bản vẽ)' : ''}`], ['Cột áp tĩnh tại vòi', `${f2(wl)} − ${f2(z)} = ${f2(Hs)} m (${f2(Hs / BAR)} bar)`]);
    }
    const L = num(src.houseL, Lv + 6), K = 3;
    steps.push(['Ống cấp trong nhà', `${pipe.name}, dài ${f2(L)} m; vòi K = ${K}`]);
    return { H: q => Hs - headLoss(q, L, pipe, 0.3) - K * vel(q, pipe) ** 2 / (2 * G), Hs, L, pipe, steps, label: 'Vòi tầng · ' + (feed === 'main' ? 'thủy cục' : 'bồn mái') };
  }
  function sourceFn(G0, c) {
    c = c || (G0.comps && G0.comps[G0.main]) || {};
    const pump = c.pump, src = c.src, root = G0.nodes[c.root], plan = G0.plan;
    const tapLike = src && (src.src === 'tap' || src.src === 'main' || src.src === 'floortap' || src.src === 'stub');
    const stubFn = src && src.src === 'stub' ? (() => { const dn = num(src.dn, 21), b = num(src.bar, 1.5), l = num(src.lpm, { 21: 20, 27: 35, 34: 60 }[dn] || 20); return { H: measured(b, l), Hs: b * BAR, steps: [['Ống chờ có sẵn', `Ø${dn} ren ${src.thread === 'male' ? 'ngoài' : 'trong'}`], ['Áp tại ống chờ khi đóng', `${f2(b)} bar; mở hết ${f2(l)} L/ph`]], label: 'Ống chờ Ø' + dn }; })() : null;
    const tapFn = !tapLike ? null : stubFn ? stubFn : src.src === 'floortap' ? houseTap(src, plan) : { H: measured(num(src.bar, src.src === 'main' ? 1.2 : 2), num(src.lpm, src.src === 'main' ? 25 : 15)), Hs: num(src.bar, src.src === 'main' ? 1.2 : 2) * BAR, steps: [['Áp ' + (src.src === 'main' ? 'thủy cục tại đồng hồ' : 'nước máy khi đóng vòi'), `${f2(num(src.bar, src.src === 'main' ? 1.2 : 2))} bar; mở hết ${f2(num(src.lpm, src.src === 'main' ? 25 : 15))} L/ph`]], label: src.src === 'main' ? 'Thủy cục' : 'Nước máy' };
    if (pump) {
      const p = pump.pump === 'custom' ? Object.assign({ hmax: 20, qmax: 30, n: 1.3, w: 100 }, pump.custom) : PUMPS[pump.pump] || PUMPS.per200;
      const wl = src && !tapLike ? waterLevel(src) : root.z - 0.5;
      const lift = tapLike ? 0 : root.z - wl;
      return { pump: p, wl, H: q => pumpHead(p, q) + (tapFn ? tapFn.H(q) - (root.z - num(src.z, root.z)) : -(root.z - wl)), lift, label: p.name, tap: tapFn, steps: tapFn ? tapFn.steps : [] };
    }
    if (!src) return { H: () => 0, steps: [] };
    if (tapFn) return Object.assign({}, tapFn, { H: q => tapFn.H(q) + (num(src.z, root.z) - root.z) });
    if (src.src === 'well') return { H: () => 0, label: 'Giếng (cần bơm)', steps: [] };
    return { H: () => Math.max(0, num(src.water, 1)) + (num(src.z, root.z) - root.z), label: src.src === 'roof' ? 'Bồn mái tự chảy' : 'Bồn/bể tự chảy', wl: waterLevel(src), steps: [['Mực nước trong bồn', `${f2(num(src.z, 0))} + ${f2(num(src.water, 1))} = ${f2(waterLevel(src))} m`]] };
  }
  // Ống đổ tự do vào bồn (qua phao): q = Cd·A·√(2gP)
  const CD_IN = 0.35;
  const qInlet = (pipe, P) => P > 0 ? CD_IN * Math.PI * (pipe.id / 1000) ** 2 / 4 * Math.sqrt(2 * G * P) * 3.6e6 : 0;

  // active: Set khu đang mở (null = tất cả)
  function solve(G0, active) {
    const { nodes, parent, pEdge, children } = G0;
    const out = { ok: false, Q: 0, P: null, q: null, warn: [] };
    const comps = G0.comps || [];
    if (!comps.length) return out;
    const N = nodes.length, alive = new Uint8Array(N);
    const closed = n => { const v = nodes[n].items.find(i => i.kind === 'valve'); return v && active && !active.has(String(v.zone || 1)); };
    const spec = new Map();
    for (const e of G0.emitters) spec.set(e.node, emitterSpec(e.it));
    const prvSet = n => { const p = nodes[n].items.find(i => i.kind === 'prv'); return p ? num(p.set, 1.5) * BAR : null; };
    const inPipe = n => PIPES[G0.edges[pEdge[n]] ? G0.edges[pEdge[n]].type : 'pe16'] || PIPES.pe16;
    const P = new Float64Array(N), Pn = new Float64Array(N), Q = new Float64Array(N);
    out.comps = []; out.iter = 0; out.conv = true;
    for (const c of comps) {
      const order = c.order, src = sourceFn(G0, c), r0 = c.root, rootIt = c.rootItem;
      for (const n of order) alive[n] = parent[n] < 0 ? 1 : alive[parent[n]] && !closed(parent[n]) ? 1 : 0;
      const H0 = src.H(0), zr = nodes[r0].z;
      for (const n of order) P[n] = H0 - (nodes[n].z - zr);
      const dem = n => spec.has(n) ? qEmit(spec.get(n), P[n]) : nodes[n].inlet ? qInlet(inPipe(n), P[n]) : 0;
      let w = 0.7, prev = Infinity, it = 0, diff = 0;
      for (; it < 4000; it++) {
        for (let k = order.length - 1; k >= 0; k--) {
          const n = order[k];
          if (!alive[n]) { Q[n] = 0; continue; }
          let s = dem(n);
          if (!closed(n)) for (const ch of children[n]) s += Q[ch];
          Q[n] = s;
        }
        Pn[r0] = src.H(Q[r0]);
        for (let k = 1; k < order.length; k++) {
          const n = order[k], p = parent[n];
          let o = Pn[p] - devLoss(nodes[p], Q[p], p === r0 ? rootIt : null);
          const s = prvSet(p); if (s != null) o = Math.min(o, s);
          Pn[n] = o - edgeLoss(G0.edges[pEdge[n]], Q[n]) - (nodes[n].z - nodes[p].z);
        }
        diff = 0;
        for (const n of order) { const d = Pn[n] - P[n]; if (Math.abs(d) > diff) diff = Math.abs(d); P[n] += w * d; }
        if (diff < 1e-5) break;
        if (diff > prev * 1.02) w = Math.max(0.03, w * 0.6);
        prev = diff;
      }
      const conv = diff < 1e-3;
      out.iter = Math.max(out.iter, it); out.conv = out.conv && conv;
      const rc = { i: c.i, root: r0, rootItem: rootIt, Q: Q[r0], Hroot: P[r0], src, conv, emit: c.emit,
        inlets: c.inlets.map(n => ({ node: n, tank: nodes[n].inlet, P: P[n], q: alive[n] ? qInlet(inPipe(n), P[n]) : 0 })) };
      if (src.pump) rc.Hpump = pumpHead(src.pump, Q[r0]);
      out.comps.push(rc);
    }
    const main = out.comps[G0.main] || out.comps[0];
    out.P = P; out.Q = main.Q; out.alive = alive; out.flow = Q;
    out.Hroot = main.Hroot; out.src = main.src; out.main = G0.main;
    if (main.Hpump != null) out.Hpump = main.Hpump;
    out.emitters = G0.emitters.map(e => {
      const sp = spec.get(e.node), Pe = P[e.node], q = alive[e.node] ? qEmit(sp, Pe) : 0;
      const st = !alive[e.node] ? 'off' : q < 0.02 * sp.qn ? 'dry' : Pe < sp.pminM - 1e-6 ? 'low' : Pe > sp.pmaxM + 1e-6 ? 'high' : 'ok';
      const rEff = (EMITTERS[e.it.em] || {}).r ? (EMITTERS[e.it.em].r * Math.min(1.15, Math.sqrt(Math.max(0, Pe) / sp.pnM))) : 0;
      return { id: e.it.id, it: e.it, q, Pe, st, spec: sp, zone: G0.zone[e.node], r: rEff, tube: e.tube, L: e.L, direct: e.direct, comp: G0.comp[e.node] };
    });
    out.edges = G0.edges.map(e => {
      const child = parent[e.b] === e.a ? e.b : parent[e.a] === e.b ? e.a : -1;
      const q = child >= 0 ? Q[child] : 0;
      return { id: e.id, pid: e.pid, q, v: vel(q, PIPES[e.type]), link: !!e.link };
    });
    out.ok = true;
    out.warn = warnings(G0, out);
    return out;
  }

  // Đường từ gốc tới một nút: từng đoạn ống với lưu lượng, vận tốc, ma sát (cho bảng tính)
  function pathTo(G0, r, node) {
    const rows = [], { nodes, parent, pEdge, edges } = G0;
    if (!r || !r.ok || node == null || node < 0 || G0.comp[node] < 0) return null;
    const chain = []; for (let n = node; n >= 0; n = parent[n]) chain.push(n);
    chain.reverse();
    const c = r.comps.find(x => x.i === G0.comp[node]);
    for (let k = 1; k < chain.length; k++) {
      const n = chain[k], p = chain[k - 1], e = edges[pEdge[n]], pipe = PIPES[e.type], q = r.flow[n];
      const D = pipe.id / 1000, v = vel(q, pipe), Re = v * D / M.NU, lam = M.friction(Re, pipe.eps / pipe.id);
      const hf = edgeLoss(e, q), dev = devLoss(nodes[p], r.flow[p], p === c.root ? c.rootItem : null), prv = nodes[p].items.find(i => i.kind === 'prv');
      rows.push({ from: p, to: n, e, pipe, L: e.L, q, v, Re, lam, hf, dev, devItems: nodes[p].items.filter(i => i.kind !== 'pump' && i !== c.rootItem && i.kind !== 'prv'), prv: prv ? num(prv.set, 1.5) * BAR : null, dz: nodes[n].z - nodes[p].z, P: r.P[n], Pfrom: r.P[p], link: !!e.link, pid: e.pid });
    }
    return { comp: c, rows };
  }

  function warnings(G0, r) {
    const w = [], f = (v, d) => (Number.isFinite(v) ? v : 0).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 1 : d });
    const on = r.emitters.filter(e => e.st !== 'off');
    if (!r.conv) w.push({ lvl: 'warn', text: 'Lời giải chưa hội tụ hoàn toàn – kiểm tra ống quá nhỏ hoặc béc quá lớn.' });
    for (const c of r.comps || []) for (const t of c.inlets) {
      if (t.q < 1) w.push({ lvl: 'bad', text: `Nước không lên tới ${t.tank.src === 'roof' ? 'bồn mái' : 'bể'} (cao độ ${f(t.tank.z, 1)} m): ${c.src.pump ? 'bơm không đủ cột áp' : 'áp nguồn không đủ'}.` });
      else w.push({ lvl: 'info', text: `Cấp vào ${t.tank.label || (t.tank.src === 'roof' ? 'bồn mái' : 'bể')}: ${f(t.q / 60, 1)} L/ph, đầy ${f(num(t.tank.cap, 1000), 0)} L sau khoảng ${f(num(t.tank.cap, 1000) / (t.q / 60), 0)} phút.` });
    }
    const mainOn = r.comps && r.comps[r.main] && r.comps[r.main].emit;
    if (on.length && mainOn && r.Q < 0.01) w.push({ lvl: 'bad', text: 'Không có nước tới béc: nguồn không đủ áp để vượt độ cao và ma sát.' });
    const cnt = s => on.filter(e => e.st === s).length;
    if (cnt('dry')) w.push({ lvl: 'bad', text: `${cnt('dry')} béc gần như không ra nước.` });
    if (cnt('low')) w.push({ lvl: 'bad', text: `${cnt('low')} béc thiếu áp (dưới áp tối thiểu).` });
    if (cnt('high')) w.push({ lvl: 'warn', text: `${cnt('high')} béc quá áp – thêm van giảm áp trước nhánh.` });
    const fast = new Map();
    for (const e of r.edges) if (e.v > 1.5) { const k = e.link ? 'dây nối béc' : (G0.plan.pipes.find(p => p.id === e.pid) || {}).label || PIPES[G0.edges[e.id].type].name; fast.set(k, Math.max(fast.get(k) || 0, e.v)); }
    for (const [k, v] of fast) w.push({ lvl: 'warn', text: `${k}: vận tốc ${f(v, 2)} m/s > 1,5 m/s – tăng cỡ ống.` });
    // van điện từ thiếu áp
    for (const n of G0.order) for (const it of G0.nodes[n].items) if (it.kind === 'valve' && r.alive[n]) {
      const eq = EQUIP[it.model] || EQUIP.sv24;
      if (eq.minP && r.P[n] < eq.minP * BAR && r.flow[n] > 0) w.push({ lvl: 'warn', text: `Van khu ${it.zone}: áp ${f(r.P[n] / BAR, 2)} bar < ${f(eq.minP, 1)} bar cần để mở ${eq.name}.` });
    }
    for (const c of r.comps || []) if (c.src.pump) {
      const p = c.src.pump, ratio = c.Q / (p.qmax * 60), src = c.src;
      if (src.lift > (p.suct || 7) && !p.sub) w.push({ lvl: 'bad', text: `Bơm cao hơn mặt nước ${f(src.lift)} m, vượt khả năng tự hút ${p.suct} m.` });
      if (p.sub && src.lift > 0) w.push({ lvl: 'bad', text: 'Bơm chìm phải đặt thấp hơn mặt nước.' });
      const ctl = (G0.plan.items || []).some(i => i.kind === 'tankP' || i.kind === 'psw');
      if (p.n >= 1.3 && ratio < 0.1 && c.Q > 0 && c.emit) w.push(ctl ? { lvl: 'info', text: `Bơm chạy ${f(ratio * 100, 0)}% lưu lượng định mức; bình tích áp và rơ-le áp sẽ cho bơm chạy ngắt quãng, kiểm tra số lần đóng ngắt.` } : { lvl: 'warn', text: `Bơm chỉ chạy ${f(ratio * 100, 0)}% lưu lượng định mức – dễ nóng, nên dùng bơm nhỏ hơn hoặc lắp bình tích áp + rơ-le áp.` });
    }
    return w;
  }

  /* ---------- Nhu cầu nước, thời gian tưới ---------- */
  function irrigation(G0, r) {
    const plan = G0.plan, res = [];
    for (const a of plan.areas || []) {
      const A = SH.areaOf(a);
      const em = r.emitters.filter(e => e.st !== 'off' && SH.inArea([e.it.x, e.it.y], a, e.it.z));
      const Lh = em.reduce((s, e) => s + e.q, 0), rate = A > 0 ? Lh / A : 0, need = num(a.need, 0);
      res.push({ id: a.id, name: a.name || 'Vùng', A, n: em.length, Lh, rate, need, minutes: rate > 0 && need > 0 ? need / rate * 60 : null });
    }
    const pts = r.emitters.filter(e => e.st !== 'off' && num(e.it.need, 0) > 0).map(e => ({ id: e.id, need: num(e.it.need, 0), q: e.q, minutes: e.q > 0 ? num(e.it.need, 0) / e.q * 60 : null }));
    const all = res.map(x => x.minutes).concat(pts.map(x => x.minutes)).filter(v => v != null);
    return { areas: res, points: pts, minutes: all.length ? Math.max(...all) : null };
  }

  /* ---------- Nước tới từng cây ----------
   * Nhỏ giọt, sủi gốc: béc nằm trong vùng rễ thì cả lưu lượng vào gốc.
   * Phun mưa, phun sương, xoay: lượng nước rải đều trên vùng phun, cây nhận phần vùng phun trùm lên vùng rễ.
   */
  const DRIPPY = new Set(['drip', 'dripline', 'bubbler']);
  function plantWater(G0, r, plants) {
    const out = [];
    if (!r || !r.ok) return out;
    const on = r.emitters.filter(e => e.st !== 'off' && e.q > 0);
    for (const p of plants || []) {
      const x = num(p.x, 0), y = num(p.y, 0), z = num(p.z, 0), rr = Math.max(0.05, num(p.root, 0.2));
      let Lh = 0; const ids = [];
      for (const e of on) {
        const sp = EMITTERS[e.it.em] || { pat: 'drip', r: 0.2 }, ez = num(e.it.z, 0);
        // béc nhỏ giọt phải ở ngang gốc/chậu; béc phun trên cao không quá trần tầng (≈ 3 m)
        if (ez < z - 0.4 || ez > z + (DRIPPY.has(sp.pat) ? Math.max(1, num(p.h, 0.5) + 0.6) : 3)) continue;
        const d = Math.hypot(e.it.x - x, e.it.y - y);
        if (DRIPPY.has(sp.pat)) {
          const fr = sp.pat === 'bubbler' ? Math.max(0.15, (sp.r || 0.3) * 0.6) : 0.05;
          if (d <= rr + fr) { Lh += e.q; ids.push(e.id); }
          continue;
        }
        const rf = Math.max(0.1, e.r || sp.r || 0.5);
        if (d > rf + rr) continue;
        const arc = Math.max(10, Math.min(360, num(e.it.arc, sp.arc || 360))), rot = num(e.it.rot, 0) * Math.PI / 180;
        // lấy mẫu vùng rễ 9×9
        let hit = 0, tot = 0;
        for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
          const u = (i + 0.5) / 9 * 2 - 1, v = (j + 0.5) / 9 * 2 - 1; if (u * u + v * v > 1) continue;
          tot++;
          const qx = x + u * rr - e.it.x, qy = y + v * rr - e.it.y, dq = Math.hypot(qx, qy);
          if (dq > rf) continue;
          if (arc < 359 && dq > 0.02) { let da = Math.atan2(qy, qx) - rot; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > arc / 360 * Math.PI) continue; }
          hit++;
        }
        if (!hit) continue;
        const foot = Math.PI * rf * rf * arc / 360, over = Math.PI * rr * rr * hit / tot;
        Lh += e.q * Math.min(1, over / foot); ids.push(e.id);
      }
      const need = num(p.need, 0);
      out.push({ id: p.id, Lh, n: ids.length, ids, need, minutes: Lh > 0 && need > 0 ? need / Lh * 60 : null });
    }
    return out;
  }

  /* ---------- Phụ kiện tự động ---------- */
  function fittings(G0) {
    const { nodes, edges, plan } = G0, list = [];
    const fam = t => PIPES[t].fam, micro = t => CAT.isMicro(PIPES[t].fam);
    const over = plan.fits || {};
    const keyOf = n => Math.round(n.x * 50) + ',' + Math.round(n.y * 50);
    for (const n of nodes) {
      if (n.emitter) continue;
      const drawn = n.adj.map(i => edges[i]).filter(e => !e.link);
      const lnk = n.adj.map(i => edges[i]).filter(e => e.link);
      const types = drawn.map(e => e.type), deg = drawn.length;
      if (!deg) continue;
      const big = types.slice().sort((a, b) => PIPES[b].od - PIPES[a].od)[0];
      const hasItem = n.items.length > 0;
      let kind = null, a = big, b = null;
      const dir = e => { const m = nodes[e.a === n.id ? e.b : e.a]; const v = [m.x - n.x, m.y - n.y, m.z - n.z], L = Math.hypot(...v) || 1; return v.map(c => c / L); };
      if (deg === 1) kind = hasItem ? 'male' : 'cap';
      else if (deg === 2) {
        const [e1, e2] = drawn, u = dir(e1), v = dir(e2), cos = -(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]);
        if (e1.type !== e2.type) { kind = micro(e1.type) !== micro(e2.type) ? 'start' : 'reducer'; a = micro(e1.type) ? e1.type : e2.type; b = a === e1.type ? e2.type : e1.type; if (kind === 'reducer') { a = big; b = types.find(t => t !== big); } }
        else if (hasItem) kind = 'male';
        else if (cos < Math.cos(20 * Math.PI / 180)) kind = 'elbow';
      } else if (deg === 3) {
        const other = types.find(t => t !== big);
        if (other && micro(other) && !micro(big)) { kind = 'start'; a = other; b = big; }
        else if (other) { kind = 'rtee'; b = other; } else kind = 'tee';
      } else kind = CAT.FAM[fam(big)].kinds.includes('cross') ? 'cross' : 'tee';
      const k = keyOf(n), o = over[k];
      if (o === 'none') kind = null; else if (o) { kind = o; if (o !== 'reducer' && o !== 'rtee' && o !== 'start') b = null; }
      if (kind) {
        if ((kind === 'reducer' || kind === 'rtee') && !b) b = CAT.PIPES[big] ? types.find(t => t !== big) || null : null;
        const f = CAT.fitting(kind, kind === 'start' && !micro(a) ? (o === 'start' ? 't4' : a) : a, b || (kind === 'start' ? big : null));
        const count = hasItem && deg === 2 && kind === 'male' ? 2 : deg === 1 && hasItem ? 1 : kind === 'tee' && deg > 4 ? deg - 2 : 1;
        list.push(Object.assign({ key: k, node: n.id, x: n.x, y: n.y, z: n.z, count, auto: !o, pa: kind === 'start' ? big : a, pb: kind === 'start' ? a : b, dirs: drawn.map(e => ({ v: dir(e), t: e.type })) }, f));
      }
      for (const e of lnk) {
        const host = big, em = nodes[e.a === n.id ? e.b : e.a].emitter, spec = EMITTERS[em.em] || {};
        let f;
        if (e.direct && spec.conn === 'thread') f = CAT.fitting('saddle', host);
        else if (e.direct) continue;
        else f = CAT.fitting('start', e.type, host);
        list.push(Object.assign({ key: k + ':' + em.id, node: n.id, x: n.x, y: n.y, z: n.z, count: 1, auto: true, link: true, pa: host, pb: e.type, dirs: drawn.map(d => ({ v: dir(d), t: d.type })), ld: dir(e) }, f));
      }
    }
    return list;
  }

  /* ---------- Bóc vật tư ---------- */
  function bom(G0, fits) {
    const plan = G0.plan, rows = new Map();
    const add = (group, name, qty, unit, price) => { const k = group + '|' + name; const r = rows.get(k) || { group, name, qty: 0, unit, price: price || 0 }; r.qty += qty; rows.set(k, r); };
    const len = new Map();
    for (const e of G0.edges) { if (e.direct) continue; len.set(e.type, (len.get(e.type) || 0) + e.L); }
    for (const [t, L] of len) add('Ống', PIPES[t].name, Math.ceil(L * 1.1), 'm', PIPES[t].price);
    for (const f of fits) add('Phụ kiện', f.name, f.count, 'cái', f.price);
    let stakes = 0, thread = 0, pvc = false;
    for (const t of len.keys()) if (/^pvc/.test(PIPES[t].fam || t)) pvc = true;
    for (const f of fits) if (/ren/.test(f.name)) thread += f.count;
    for (const it of plan.items || []) {
      if (it.kind === 'emitter') {
        const e = EMITTERS[it.em];
        if (!e) { add('Béc', 'Béc tùy chỉnh', 1, 'cái', 0); continue; }
        if (e.inline) continue;
        add('Béc', e.name, 1, 'cái', e.price);
        if (e.conn === 'barb4' && e.h <= 0.5) stakes++;
      } else if (it.kind === 'pump') {
        const p = PUMPS[it.pump]; add('Bơm', p ? p.name : 'Bơm tùy chỉnh', 1, 'cái', p ? p.price : 0);
      } else if (it.kind === 'timer') {
        const t = CAT.TIMERS[it.timer] || CAT.TIMERS.digi; add('Điều khiển', t.brand + ' – ' + t.name, 1, 'bộ', t.price || 0);
      } else if (it.kind === 'source') {
        if (it.src === 'roof' || it.src === 'ground') add('Nguồn', `Bồn nước ${num(it.cap, 1000)} L`, 1, 'cái', 0);
        if (it.src === 'stub') add('Nguồn', `Nối ren ngoài Ø${num(it.dn, 21)} vào ống chờ + van khóa đầu nguồn`, 1, 'bộ', { 21: 25000, 27: 35000, 34: 50000 }[num(it.dn, 21)] || 25000);
      } else if (it.kind !== 'note') {
        const eq = EQUIP[it.model] || Object.values(EQUIP).find(x => x.kind === it.kind);
        if (eq) add('Thiết bị', eq.name, 1, 'cái', eq.price);
      }
    }
    // dòng béc trong dây nhỏ giọt: chiều dài dây tính ở mục ống
    if (stakes) add('Phụ kiện', EQUIP.stake.name, stakes, 'cái', EQUIP.stake.price);
    const timer = (plan.items || []).find(i => i.kind === 'timer');
    const valves = (plan.items || []).filter(i => i.kind === 'valve' && i.model !== 'tport' && ((EQUIP[i.model] || {}).power || '24VAC') !== 'built-in');
    if (timer && valves.length) {
      const wire = valves.reduce((s, v) => s + Math.abs(v.x - timer.x) + Math.abs(v.y - timer.y) + Math.abs(num(v.z, 0) - num(timer.z, 1.2)) + 1, 0) * 1.15;
      add('Điện', EQUIP.wire.name, Math.ceil(wire), 'm', EQUIP.wire.price);
      add('Điện', EQUIP.box.name, Math.ceil(valves.length / 3), 'cái', EQUIP.box.price);
      add('Điện', 'Đầu nối dây chống nước', valves.length * 2, 'cái', 3000);
    }
    if (thread) add('Vật tư phụ', 'Băng tan (cuộn)', Math.ceil(thread / 10), 'cuộn', 5000);
    if (pvc) add('Vật tư phụ', 'Keo dán ống PVC (hộp)', 1, 'hộp', 25000);
    const list = [...rows.values()];
    list.forEach(r => { r.total = r.qty * r.price; });
    return { list, total: list.reduce((s, r) => s + r.total, 0) };
  }

  /* ---------- Tóm tắt hệ thống cho sơ đồ nguyên lý ---------- */
  function describe(G0, res) {
    const items = G0.plan.items || [], src = G0.src, pump = G0.pump;
    const desc = { source: src ? { kind: src.src || 'tap', info: src.src === 'tap' || src.src === 'stub' ? `${src.src === 'stub' ? 'ống chờ Ø' + num(src.dn, 21) + ', ' : ''}${num(src.bar, 2)} bar` : src.src === 'well' ? `sâu ${num(src.depth, 5)} m` : `cột nước ${num(src.water, 1)} m, cao độ ${num(src.z, 0)} m` } : null };
    if (pump) { const p = PUMPS[pump.pump]; desc.pump = { name: p ? p.name : 'Bơm', info: p ? `Hmax ${p.hmax} m · Qmax ${p.qmax} L/ph · ${p.w} W` : '' }; }
    // thiết bị trên đường chính: từ gốc tới van đầu tiên
    const inline = [];
    const seenItems = new Set();
    let n = G0.root;
    const path = [];
    while (n != null && n >= 0) {
      path.push(n);
      const ch = G0.children[n] || [];
      if (ch.length !== 1 || G0.nodes[n].items.some(i => i.kind === 'valve')) break;
      n = ch[0];
    }
    for (const k of path) for (const it of G0.nodes[k].items) if (!['source', 'pump', 'valve'].includes(it.kind) && !seenItems.has(it.id)) { seenItems.add(it.id); inline.push({ kind: it.kind, name: (EQUIP[it.model] || {}).name || it.kind, P: res && res.P ? res.P[k] : null }); }
    desc.inline = inline;
    const tm = items.find(i => i.kind === 'timer');
    desc.controller = tm ? { name: (CAT.TIMERS[tm.timer] || CAT.TIMERS.digi).name, brand: (CAT.TIMERS[tm.timer] || CAT.TIMERS.digi).brand } : null;
    desc.sensors = items.filter(i => i.kind === 'sensor' || i.kind === 'float').map(i => (EQUIP[i.model] || EQUIP.rain).name);
    const zoneIds = G0.zones.length ? G0.zones : [null];
    desc.zones = zoneIds.map(z => {
      const v = items.find(i => i.kind === 'valve' && String(i.zone || 1) === z);
      const em = G0.emitters.filter(e => (z == null || G0.zone[e.node] === z));
      const groups = new Map();
      for (const e of em) {
        const host = G0.edges[G0.nodes[e.host].adj.find(i => !G0.edges[i].link)] || {};
        const k = e.it.em + '|' + host.type + '|' + e.tube;
        const g = groups.get(k) || { emitter: EMITTERS[e.it.em] || { name: 'Béc tùy chỉnh', pat: 'spray' }, pipe: host.type, tube: e.direct ? null : e.tube, n: 0, Pmin: Infinity };
        g.n++;
        if (res && res.ok) { const r = res.emitters.find(x => x.id === e.it.id); if (r && r.st !== 'off') g.Pmin = Math.min(g.Pmin, r.Pe); }
        groups.set(k, g);
      }
      const vn = v ? G0.itemNode.get(v.id) : null;
      return { name: z == null ? 'Toàn hệ thống' : `Khu ${z}`, valve: v ? (EQUIP[v.model] || EQUIP.sv24).name : null, P: res && res.P && vn != null ? res.P[vn] : null, branches: [...groups.values()] };
    });
    return desc;
  }

  return { build, solve, pathTo, devLoss, edgeLoss, sourceFn, qInlet, houseTap, irrigation, plantWater, fittings, bom, describe, polyArea, inPoly, projSeg, waterLevel, linkTube, emitterSpec };
}));
