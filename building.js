/*
 * Dựng nhanh công trình nhiều tầng: nguồn nước ở tầng trệt (hoặc bồn mái), ống đứng trong hộp kỹ thuật,
 * mỗi ban công một nhánh có van điện từ (khu), van giảm áp, béc theo từng chậu cây.
 * Trả về bản vẽ dùng chung cho Mặt bằng, Mặt đứng, Sơ đồ, Mô phỏng 3D.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./catalog.js'), require('./plants.js'));
  else root.TuoiBuild = factory(root.TuoiCatalog, root.TuoiPlants);
}(typeof self !== 'undefined' ? self : this, function (C, PL) {
  'use strict';
  const BAR = 10.197;
  let seq = 0;
  const nid = p => p + Date.now().toString(36) + 'b' + (seq++).toString(36);
  const r3 = v => Math.round(v * 1000) / 1000;
  const SRC = { ground: 'Bể/bồn tầng trệt + bơm tưới', tap: 'Nước máy + bơm tăng áp', roof: 'Bồn mái tự chảy, ống đứng riêng', floortap: 'Vòi nước mỗi tầng (thủy cục → bể ngầm → bơm → bồn mái → vòi)', main: 'Thủy cục trực tiếp, không bơm' };
  const DEF = { floors: 5, fh: 3.4, balc: [2, 3, 4], bw: 4, bd: 1.4, pots: 6, plant: 'potM', emit: 'drip', em: 'pc4', src: 'ground', riser: 'pvc27', branch: 'pe16', prv: true, zones: true, pump: 'auto', roofH: 1.5, name: 'Nhà phố nhiều tầng' };

  function pickPump(H, Qlpm) {
    const L = Object.entries(C.PUMPS).filter(([, p]) => !p.sub && ['per', 'ms', 'cen'].includes(p.type) && p.hmax >= H * 1.15 && p.qmax >= Qlpm * 1.5).sort((a, b) => a[1].w - b[1].w);
    return L.length ? L[0][0] : 'ms1500';
  }
  function parseFloors(v, n) {
    const a = Array.isArray(v) ? v : String(v || '').split(/[^0-9]+/).filter(Boolean).map(Number);
    return [...new Set(a.map(Number).filter(k => k >= 0 && k < n))].sort((x, y) => x - y);
  }

  function make(o) {
    o = Object.assign({}, DEF, o || {});
    const n = Math.max(2, Math.min(30, Math.round(+o.floors || 5))), fh = Math.max(2.4, +o.fh || 3.4);
    const bw = Math.max(1.2, +o.bw || 4), bd = Math.max(0.6, +o.bd || 1.4), pots = Math.max(1, Math.min(40, Math.round(+o.pots || 6)));
    const balc = parseFloors(o.balc, n + 1);
    const em = C.EMITTERS[o.em] ? o.em : 'pc4', mist = o.emit === 'mist' || o.emit === 'both', drip = o.emit !== 'mist';
    const sp = PL.PLANTS[o.plant] || PL.PLANTS.potM;
    const levels = [], walls = [], areas = [], pipes = [], items = [], plants = [], notes = [], dims = [];
    for (let i = 0; i <= n; i++) levels.push({ id: nid('lv'), name: i === 0 ? 'Tầng trệt' : i === n ? 'Sân thượng' : `Lầu ${i}`, z: r3(i * fh) });
    const top = balc.length ? balc[balc.length - 1] * fh : fh;
    const RX = -0.3, RY = 0.2;                        // ống đứng trong hộp kỹ thuật cạnh ban công
    // mặt tiền mỗi tầng + hộp kỹ thuật
    for (let i = 0; i < n; i++) walls.push({ id: nid('w'), pts: [[-1.6, 0], [bw + 0.4, 0]], t: 0.2, h: fh, z: r3(i * fh) });
    walls.push({ id: nid('w'), pts: [[-1.6, 0], [bw + 0.4, 0]], t: 0.2, h: 1.1, z: r3(n * fh) });
    // nguồn
    let zr;
    if (o.src === 'roof') {
      zr = r3(n * fh + Math.max(0.3, +o.roofH || 1.5));
      items.push({ id: nid('s'), kind: 'source', src: 'roof', x: RX, y: RY, z: zr, water: 1.2, cap: 1000, label: 'Bồn mái 1000 L' });
      items.push({ id: nid('b'), kind: 'ball', model: 'ball', x: RX, y: RY, z: r3(n * fh + 0.3) });
    } else if (o.src === 'floortap') {
      // nước nhà: thủy cục → đồng hồ → bể ngầm → bơm cấp → bồn mái → ống xuống → vòi mỗi tầng
      zr = r3(n * fh + 0.8);
      const PX = -1.6, TX = -1.0, TY = 0.35, zTop = r3(zr + 1.7), cap = 1000;
      const zLow = balc.length ? r3(balc[0] * fh + 0.6) : r3(fh + 0.6);
      items.push({ id: nid('s'), kind: 'source', src: 'main', x: -3.2, y: 1.2, z: 0.3, bar: 1.2, lpm: 25, label: 'Thủy cục sau đồng hồ' });
      items.push({ id: nid('m'), kind: 'meter', model: 'meter', x: -2.8, y: 1.2, z: 0.3 });
      items.push({ id: nid('s'), kind: 'source', src: 'ground', x: -2.2, y: 1.2, z: -1.8, water: 1.2, cap: 2000, label: 'Bể ngầm 2 m³' });
      pipes.push({ id: nid('l'), type: 'ppr25', pts: [[-3.2, 1.2, 0.3], [-2.2, 1.2, 0.3]], label: 'Ống thủy cục vào bể ngầm (có phao)' });
      const Hfill = zTop + 4, fp = pickPump(Hfill, 20);
      items.push({ id: nid('p'), kind: 'pump', pump: fp, x: PX, y: 1.2, z: 0, label: 'Bơm cấp nước lên bồn mái' });
      pipes.push({ id: nid('l'), type: 'ppr25', pts: [[PX, 1.2, 0], [PX, TY, 0], [PX, TY, zTop], [TX - 0.3, TY, zTop]], label: 'Ống đẩy lên bồn mái PPR 25' });
      items.push({ id: nid('s'), kind: 'source', src: 'roof', x: TX, y: TY, z: zr, water: 1.2, cap, label: 'Bồn mái 1000 L' });
      pipes.push({ id: nid('l'), type: 'ppr25', pts: [[TX, TY, zr], ...balc.slice().reverse().map(k => [TX, TY, r3(k * fh + 0.6)])].filter((p, i, a) => i === 0 || p[2] !== a[i - 1][2]), label: 'Ống cấp xuống các tầng PPR 25' });
      if (zLow >= zr) notes.push({ id: nid('n'), x: -1.5, y: -1, text: 'Bồn mái thấp hơn vòi tầng: nước không tự chảy được' });
    } else {
      zr = 0.1;
      if (o.src === 'main') items.push({ id: nid('s'), kind: 'source', src: 'main', x: RX, y: 0.7, z: zr, bar: 1.2, lpm: 25, label: 'Thủy cục sau đồng hồ' });
      else if (o.src === 'tap') items.push({ id: nid('s'), kind: 'source', src: 'tap', x: -1.2, y: 0.6, z: 0.6, bar: 1.5, lpm: 20, label: 'Nước máy' });
      else items.push({ id: nid('s'), kind: 'source', src: 'ground', x: -1.2, y: 0.7, z: 0, water: 1.2, cap: 1000, label: 'Bồn nước tầng trệt' });
    }
    // lưu lượng, cột áp cần để chọn bơm
    const qDrip = drip ? pots * (C.EMITTERS[em].qn || 4) : 0, nMist = mist ? Math.max(2, Math.floor((bw - 0.4) / 0.8) + 1) : 0;
    const qFloor = qDrip + nMist * C.EMITTERS.mist6.qn, Qlpm = qFloor * Math.max(1, o.zones ? 1 : balc.length) / 60;
    const pNeed = mist ? 4 : drip ? Math.max(1.2, (C.EMITTERS[em].pmin || 1) + 0.5) : 1.5;
    const H = top + 0.5 + pNeed * BAR + 6;
    let pumpKey = null;
    const gravity = o.src === 'roof' || o.src === 'floortap' || o.src === 'main';
    if (!gravity) {
      pumpKey = o.pump && o.pump !== 'auto' && C.PUMPS[o.pump] ? o.pump : pickPump(o.src === 'tap' ? Math.max(5, H - 1.5 * BAR) : H, Qlpm);
      items.push({ id: nid('p'), kind: 'pump', pump: pumpKey, x: RX, y: 0.7, z: zr });
      items.push({ id: nid('f'), kind: 'filter', model: 'filter34', x: RX, y: 0.5, z: zr });
      items.push({ id: nid('g'), kind: 'gauge', model: 'gauge', x: RX, y: 0.35, z: zr });
      // bơm tăng áp tự động: bình tích áp + rơ-le áp để bơm không chạy liên tục khi chỉ một khu mở
      items.push({ id: nid('k'), kind: 'tankP', model: 'tankP', x: RX, y: 0.62, z: zr });
      items.push({ id: nid('k'), kind: 'psw', model: 'psw', x: RX, y: 0.56, z: zr });
    }
    // ống đứng: có đỉnh tại mỗi điểm rẽ nhánh
    const tees = balc.map(k => r3(k * fh + (o.src === 'floortap' ? 0.6 : 0.4)));
    const riser = o.src === 'floortap' ? null : o.src === 'roof'
      ? [[RX, RY, zr], ...tees.slice().reverse().map(z => [RX, RY, z])]
      : [[RX, 0.7, zr], [RX, RY, zr], ...tees.map(z => [RX, RY, z])];
    if (riser) pipes.push({ id: nid('l'), type: o.riser, pts: riser, label: `Ống đứng ${(C.PIPES[o.riser] || C.PIPES.pvc27).name.replace('Ống ', '')}` });
    const need = Math.max(2, balc.length), tk = (C.TIMERS.orbitBhyve && C.TIMERS.orbitBhyve.zones >= need) ? 'orbitBhyve' : Object.keys(C.TIMERS).find(k => !C.TIMERS[k].cycle && (C.TIMERS[k].zones || 0) >= need) || 'orbitBhyve';
    if (o.src !== 'floortap') items.push({ id: nid('t'), kind: 'timer', timer: tk, x: -1.0, y: 0.15, z: 1.4, label: 'Tủ điều khiển tầng trệt' });
    // từng ban công
    balc.forEach((k, idx) => {
      const z = r3(k * fh), zb = tees[idx], name = levels[k].name;
      walls.push({ id: nid('w'), pts: [[0, 0], [0, bd], [bw, bd], [bw, 0]], t: 0.1, h: 1.1, z });
      areas.push({ id: nid('a'), name: `Ban công ${name}`, plant: 'Chậu vừa Ø25–35 cm', need: 2, z, fill: false, pts: [[0.12, r3(bd - 0.62)], [r3(bw - 0.12), r3(bd - 0.62)], [r3(bw - 0.12), r3(bd - 0.1)], [0.12, r3(bd - 0.1)]] });
      const VX = 0.12;
      if (o.src === 'floortap') {
        // vòi nước của tầng + timer gắn vòi
        pipes.push({ id: nid('l'), type: 'ppr20', pts: [[-1.0, 0.35, zb], [-0.15, 0.35, zb]], label: `Ống cấp nước ${name}` });
        items.push({ id: nid('s'), kind: 'source', src: 'floortap', feed: 'roof', x: -0.15, y: 0.35, z: zb, label: `Vòi nước ${name}` });
        items.push({ id: nid('t'), kind: 'timer', timer: 'tap', x: -0.15, y: 0.5, z: r3(zb + 0.1), label: `Timer vòi ${name}` });
        pipes.push({ id: nid('l'), type: o.branch === 'pe20' ? 'pe20' : 'pe16', pts: [[-0.15, 0.35, zb], [VX, 0.35, zb], [VX, RY, zb]], label: `Nhánh ${name}` });
        items.push({ id: nid('v'), kind: 'valve', model: 'sv12', zone: idx + 1, x: VX, y: 0.35, z: zb, label: 'Van của timer vòi' });
      } else pipes.push({ id: nid('l'), type: o.branch === 'pe20' ? 'pe20' : 'pe16', pts: [[RX, RY, zb], [VX, RY, zb]], label: `Nhánh ${name}` });
      if (o.src === 'floortap') {} else if (o.zones) items.push({ id: nid('v'), kind: 'valve', model: o.src === 'main' || o.src === 'roof' ? 'sv220' : 'sv24', zone: idx + 1, x: VX, y: RY, z: zb });
      else items.push({ id: nid('b'), kind: 'ball', model: 'ball', x: VX, y: RY, z: zb });
      if (drip) {
        const yl = r3(bd - 0.2), zl = r3(z + 0.05);
        pipes.push({ id: nid('l'), type: 'pe16', pts: [[VX, RY, zb], [VX, RY, zl], [VX, yl, zl], [r3(bw - 0.12), yl, zl]], label: `Ống 16 chân lan can ${name}` });
        if (o.prv && !gravity) items.push({ id: nid('q'), kind: 'prv', model: 'prv', set: 1.8, x: VX, y: RY, z: zl });
        const step = pots > 1 ? (bw - 0.8) / (pots - 1) : 0;
        for (let i = 0; i < pots; i++) {
          const x = r3(pots > 1 ? 0.4 + i * step : bw / 2), y = r3(bd - 0.38);
          plants.push({ id: nid('c'), sp: o.plant in PL.PLANTS ? o.plant : 'potM', x, y, z, d: sp.d, h: sp.h, need: sp.need, root: sp.root });
          items.push({ id: nid('e'), kind: 'emitter', em, x, y, z: r3(z + Math.min(0.45, sp.h * 0.4) + 0.05), need: sp.need });
        }
      }
      if (mist) {
        const zm = r3(z + 2.3), ym = r3(bd - 0.45);
        pipes.push({ id: nid('l'), type: 'pu6', pts: [[VX, RY, zb], [VX, RY, zm], [VX, ym, zm], [r3(bw - 0.15), ym, zm]], label: `Ống 6 mm phun sương ${name}` });
        for (let i = 0; i < nMist; i++) { const x = r3(0.3 + i * (bw - 0.5) / Math.max(1, nMist - 1)); items.push({ id: nid('e'), kind: 'emitter', em: 'mist6', x, y: ym, z: zm }); }
        for (let i = 0; i < Math.max(1, Math.floor(bw / 1.2)); i++) plants.push({ id: nid('c'), sp: 'hangPot', x: r3(0.6 + i * 1.2), y: ym, z, d: 0.35, h: 0.4, need: 0.4, root: 0.12, hang: 2.0 });
      }
    });
    notes.push({ id: nid('n'), x: -1.5, y: -0.5, text: `Ống đứng tại hộp kỹ thuật, ${balc.length} ban công · ${pumpKey ? (C.PUMPS[pumpKey] || {}).name : { roof: 'tự chảy từ bồn mái', floortap: 'lấy nước từ vòi mỗi tầng (bồn mái)', main: 'thủy cục trực tiếp' }[o.src] || ''}` });
    dims.push({ id: nid('d'), a: [0, bd], b: [bw, bd], off: 0.5 });
    return {
      name: o.name || DEF.name, maxLink: 1.5, levels, walls, areas, pipes, items, plants, notes, dims, fits: {},
      build: { floors: n, fh, balc, bw, bd, pots, plant: o.plant, emit: o.emit, em, src: o.src, riser: o.riser, prv: !!o.prv, zones: !!o.zones, pump: pumpKey, Hneed: r3(H) }
    };
  }
  return { make, DEF, SRC, pickPump, parseFloors };
}));
