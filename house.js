/* Dựng nhanh công trình kiến trúc: nhà phố, biệt thự, chung cư.
   Sinh tường (vật liệu, ô cửa), sàn tầng, ban công + lan can, hộp kỹ thuật mỗi tầng, mái,
   sân vườn (cỏ, cây, lối đi, cổng rào) và vùng tưới gợi ý — dùng chung mặt bằng, mặt đứng, 3D. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiHouse = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
let seq = 0;
const nid = p => p + Date.now().toString(36) + 'h' + (seq++).toString(36);
const r3 = v => Math.round(v * 1000) / 1000;
const TYPES = { pho: 'Nhà phố (ống)', villa: 'Biệt thự sân vườn', cc: 'Chung cư / căn hộ' };
const DEF = {
  pho: { W: 5, D: 16, n: 4, fh: 3.4, f1: 3.8, outer: 'paint', inner: 'plaster', balc: 1.2, yard: 2.4, street: true, planters: true, roof: 'flat' },
  villa: { W: 12, D: 10, n: 2, fh: 3.4, f1: 3.6, outer: 'paint', inner: 'plaster', balc: 1.4, yard: 6, street: true, planters: true, roof: 'hip', base: 'stone' },
  cc: { W: 24, D: 14, n: 8, fh: 3.2, f1: 4.2, outer: 'paint', inner: 'plaster', balc: 1.4, yard: 6, street: true, planters: true, roof: 'flat', units: 3 }
};
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(p => p.map(r3));
const poly = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => p.map(r3));
// vị trí (chiều dài dọc tường) của các cạnh hình chữ nhật rect(): sau, phải, trước (đi ngược), trái
const side = (W, D) => ({ rear: x => x, right: y => W + y, front: x => W + D + (W - x), left: y => 2 * W + D + (D - y) });
const OP = (t, at, w, h, sill) => { const o = { t, at: r3(at) }; if (w) o.w = w; if (h) o.h = h; if (sill != null) o.sill = sill; return o; };

function make(type, o) {
  type = TYPES[type] ? type : 'pho';
  o = Object.assign({}, DEF[type], o || {});
  const W = Math.max(3, +o.W), D = Math.max(4, +o.D), n = Math.max(1, Math.min(40, Math.round(+o.n))), fh = Math.max(2.6, +o.fh), f1 = Math.max(2.6, +o.f1 || fh);
  const ox = +o.ox || 0, oy = +o.oy || 0;
  const out = { levels: [], walls: [], deco: [], areas: [], notes: [], plants: [], dims: [] };
  const Z = i => r3(i === 0 ? 0 : f1 + (i - 1) * fh), H = i => (i === 0 ? f1 : fh);
  const T = (x, y) => [r3(x + ox), r3(y + oy)];
  const wall = (pts, z, h, mat, t, ops) => { const w = { id: nid('w'), pts: pts.map(p => T(p[0], p[1])), t: t || 0.2, h: r3(h), z: r3(z), mat }; if (ops && ops.length) w.ops = ops; out.walls.push(w); return w; };
  const deco = (k, x, y, z, extra) => { const d = Object.assign({ id: nid('q'), k, x: r3(x + ox), y: r3(y + oy), z: r3(z || 0), rot: 0 }, extra || {}); out.deco.push(d); return d; };
  const area = (name, pts, z, plant, need, lv) => { const a = { id: nid('a'), name, pts: pts.map(p => T(p[0], p[1])), need: need || 5, plant }; if (z) a.z = r3(z); if (lv) { a.lv = lv; a.dz = 0; } out.areas.push(a); return a; };
  const names = i => i === 0 ? 'Tầng trệt' : i === n ? (o.roof === 'flat' ? 'Sân thượng' : 'Mái') : `Lầu ${i}`;
  for (let i = 0; i <= n; i++) out.levels.push({ id: nid('lv'), name: names(i), z: Z(i) });
  const S = side(W, D), bd = Math.max(0, +o.balc || 0), mk = (i) => (i === 0 && o.base ? o.base : o.outer);

  if (type === 'pho') {
    for (let i = 0; i < n; i++) {
      const z = Z(i), h = H(i), ops = [];
      if (i === 0) { ops.push(OP('slide', S.front(W / 2), r3(Math.min(W - 1.2, 3.6)), 2.6, 0)); ops.push(OP('door', S.rear(W - 1.0), 0.9, 2.2, 0)); ops.push(OP('window', S.rear(1.4), 1.2, 1.4, 1.0)); }
      else { ops.push(OP('slide', S.front(W * 0.4), 2.2, 2.4, 0)); ops.push(OP('window', S.front(W - 0.9), 0.9, 1.4, 0.9)); ops.push(OP('window', S.rear(W / 2), 1.4, 1.4, 0.9)); }
      wall(rect(0, 0, W, D), z, h, mk(i), 0.2, ops);
      // cầu thang + vệ sinh: tường ngăn giữa nhà, cửa đi
      const ys = r3(D * 0.42), ye = r3(D * 0.62);
      wall([[0, ys], [W, ys]], z, h, o.inner, 0.1, [OP('door', W * 0.78, 0.8, 2.1, 0)]);
      wall([[0, ye], [W, ye]], z, h, o.inner, 0.1, [OP('gap', W * 0.78, 1.0, 2.4, 0)]);
      wall([[W * 0.55, ys], [W * 0.55, ye]], z, h, o.inner, 0.1);
      deco('shaft', W - 0.42, ys + 0.38, z, { w: 0.6, d: 0.5, h });
      if (i > 0 && bd > 0) { // ban công + lan can + bồn cây
        wall([[0, D], [0, D + bd], [W, D + bd], [W, D]], z, 1.1, 'paint', 0.1);
        if (o.planters) area(`Bồn cây ban công ${names(i).toLowerCase()}`, poly(0.15, D + bd - 0.45, W - 0.3, 0.35), z + 0.45, 'Bồn hoa', 4, out.levels[i].id);
      }
    }
    // sân thượng: tường lan can, bồn cây, mái che cầu thang
    const zt = Z(n);
    wall(rect(0, 0, W, D), zt, 1.1, o.outer, 0.15);
    wall(rect(0, D * 0.42, W * 0.55, D * 0.2), zt, 2.7, o.outer, 0.15, [OP('door', W * 0.55 + D * 0.2 + W * 0.3, 0.8, 2.1, 0)]);
    if (o.planters) { area('Vườn sân thượng', poly(0.2, D * 0.68, W - 0.4, D * 0.28), zt + 0.3, 'Rau ăn lá', 5, out.levels[n].id); deco('potBig', 0.6, 0.6, zt); deco('potBig', W - 0.6, 0.6, zt); }
    if (+o.yard > 0) { // sân trước + cổng
      const yd = +o.yard, front = D + (bd > 0 ? 0 : 0);
      wall([[0, front], [0, front + yd], [W, front + yd], [W, front]], 0, 1.5, o.base || 'block', 0.15, [OP('gap', 1 + 1 + yd + W / 2, Math.min(W - 1, 3), 1.5, 0)]);
      deco('paving', W / 2, front + yd / 2, 0, { w: W - 0.3, d: yd - 0.3 });
      if (o.planters) area('Bồn hoa sân trước', poly(0.2, front + 0.2, 1.0, yd - 0.4), 0.02, 'Bồn hoa', 4);
      deco('moto', W * 0.62, front + yd * 0.5, 0, { rot: 90 });
    }
    if (o.street) { const ys = D + Math.max(+o.yard || 0, bd) + 0.2; deco('sidewalk', W / 2, ys + 1.5, 0, { w: Math.max(12, W + 8), d: 3 }); deco('road', W / 2, ys + 6.5, 0, { w: Math.max(12, W + 8), d: 7 }); deco('treeSmall', W / 2, ys + 1.6, 0.15); }
  }

  if (type === 'villa') {
    for (let i = 0; i < n; i++) {
      const z = Z(i), h = H(i), ops = [];
      if (i === 0) { ops.push(OP('door2', S.front(W / 2), 1.6, 2.6, 0)); ops.push(OP('window', S.front(W * 0.2), 1.6, 1.6, 0.8)); ops.push(OP('window', S.front(W * 0.8), 1.6, 1.6, 0.8)); ops.push(OP('slide', S.rear(W * 0.3), 2.4, 2.4, 0)); ops.push(OP('door', S.rear(W * 0.8), 0.9, 2.2, 0)); }
      else { ops.push(OP('slide', S.front(W / 2), 2.4, 2.4, 0)); ops.push(OP('window', S.front(W * 0.18), 1.4, 1.5, 0.9)); ops.push(OP('window', S.front(W * 0.82), 1.4, 1.5, 0.9)); ops.push(OP('window', S.rear(W * 0.3), 1.6, 1.5, 0.9)); ops.push(OP('window', S.rear(W * 0.75), 1.6, 1.5, 0.9)); }
      ops.push(OP('window', S.left(D * 0.3), 1.2, 1.4, 0.9)); ops.push(OP('window', S.left(D * 0.72), 1.2, 1.4, 0.9)); ops.push(OP('window', S.right(D * 0.3), 1.2, 1.4, 0.9)); ops.push(OP('window', S.right(D * 0.72), 1.2, 1.4, 0.9));
      wall(rect(0, 0, W, D), z, h, mk(i), 0.22, ops);
      wall([[W * 0.42, 0], [W * 0.42, D]], z, h, o.inner, 0.1, [OP('door', D * 0.62, 0.9, 2.2, 0), OP('door', D * 0.2, 0.8, 2.1, 0)]);
      wall([[0, D * 0.45], [W * 0.42, D * 0.45]], z, h, o.inner, 0.1, [OP('door', W * 0.25, 0.9, 2.2, 0)]);
      wall([[W * 0.42, D * 0.4], [W, D * 0.4]], z, h, o.inner, 0.1, [OP(i === 0 ? 'gap' : 'door', W * 0.3, i === 0 ? 2.2 : 0.9, 2.4, 0)]);
      deco('shaft', W * 0.42 + 0.4, D * 0.4 + 0.35, z, { w: 0.6, d: 0.5, h });
      if (i > 0 && bd > 0) {
        const bw = Math.min(W - 2, 4.8), x0 = (W - bw) / 2;
        wall([[x0, D], [x0, D + bd], [x0 + bw, D + bd], [x0 + bw, D]], z, 1.1, 'paint', 0.1);
        if (o.planters) area(`Bồn cây ban công ${names(i).toLowerCase()}`, poly(x0 + 0.15, D + bd - 0.45, bw - 0.3, 0.35), z + 0.45, 'Bồn hoa', 4, out.levels[i].id);
      }
    }
    const zt = Z(n);
    if (o.roof === 'flat') wall(rect(0, 0, W, D), zt, 1.1, o.outer, 0.15); else deco(o.roof === 'gable' ? 'roofGable' : 'roofHip', W / 2, D / 2, zt, { w: r3(W + 0.6), d: r3(D + 0.6), h: r3(Math.min(W, D) * (o.roof === 'gable' ? 0.32 : 0.26)) });
    if (+o.yard > 0) { // khuôn viên: tường rào, cổng, sân cỏ, lối xe, cây
      const yd = +o.yard, m = 3, LX = -m, LY = -m, LW = W + 2 * m, LD = D + m + yd;
      const fs = side(LW, LD);
      wall(rect(LX, LY, LW, LD), 0, 1.5, o.base || 'stone', 0.2, [OP('gap', fs.front(LX + LW * 0.72 - LX), 3.6, 1.5, 0), OP('gap', fs.front(W / 2 - LX), 1.2, 1.5, 0)]);
      deco('paving', LW * 0.72 + LX, D + yd / 2, 0, { w: 3.4, d: yd });
      deco('car', LW * 0.72 + LX, D + yd * 0.55, 0, { rot: 90 });
      deco('stones', W / 2, D + yd / 2, 0, { w: yd, d: 0.8, rot: 90 });
      if (o.planters) {
        area('Sân cỏ trước', poly(LX + 0.4, D + 0.6, W / 2 - 0.9 - LX - 0.4, yd - 1.2), 0.02, 'Bãi cỏ', 5);
        area('Bồn hoa trước nhà', poly(W / 2 + 0.7, D + 0.6, LW * 0.72 + LX - 1.9 - (W / 2 + 0.7), 1.2), 0.02, 'Bồn hoa', 4);
        area('Dải cỏ bên hông', poly(LX + 0.4, LY + 0.4, m - 0.8, D + m - 0.8), 0.02, 'Bãi cỏ', 5);
        area('Vườn sau', poly(0, LY + 0.4, W, m - 0.8), 0.02, 'Rau ăn lá', 5);
      }
      deco('treeShade', LX + 1.6, D + yd - 1.6, 0); deco('palmAreca', W / 2 - 1.2, D + 0.8, 0); deco('palmAreca', W / 2 + 1.2, D + 0.8, 0); deco('treeFruit', W + m - 1.5, LY + 1.5, 0); deco('lamp', W / 2 - 0.9, D + yd - 0.6, 0); deco('lamp', W / 2 + 0.9, D + yd - 0.6, 0);
      if (o.street) { deco('sidewalk', W / 2, LY + LD + 1.5, 0, { w: LW + 10, d: 3 }); deco('road', W / 2, LY + LD + 6.5, 0, { w: LW + 10, d: 7 }); }
    }
  }

  if (type === 'cc') {
    const u = Math.max(1, Math.round(+o.units || 3)), cw = 1.8, yc = D / 2 - cw / 2, uw = W / u;
    for (let i = 0; i < n; i++) {
      const z = Z(i), h = H(i), ops = [];
      if (i === 0) { ops.push(OP('door2', S.front(W / 2), 2.4, 2.8, 0)); for (let k = 0; k < 6; k++) if (Math.abs((k + 0.5) / 6 - 0.5) > 0.1) ops.push(OP('window', S.front(W * (k + 0.5) / 6), 2.2, 2.2, 0.6)); }
      else for (let k = 0; k < u; k++) { const cx = uw * (k + 0.5); ops.push(OP('slide', S.front(cx - uw * 0.15), 2.2, 2.4, 0)); ops.push(OP('window', S.front(cx + uw * 0.3), 1.2, 1.4, 0.9)); ops.push(OP('window', S.rear(cx - uw * 0.2), 1.4, 1.4, 0.9)); ops.push(OP('window', S.rear(cx + uw * 0.25), 1.0, 1.2, 1.1)); }
      ops.push(OP('window', S.left(D / 2), 1.2, 1.4, 0.9)); ops.push(OP('window', S.right(D / 2), 1.2, 1.4, 0.9));
      wall(rect(0, 0, W, D), z, h, mk(i), 0.22, ops);
      if (i > 0) {
        const dops = [], dops2 = []; for (let k = 0; k < u; k++) { dops.push(OP('door', uw * (k + 0.5), 0.9, 2.2, 0)); dops2.push(OP('door', uw * (k + 0.5), 0.9, 2.2, 0)); }
        wall([[0, yc], [W, yc]], z, h, o.inner, 0.15, dops2); wall([[0, yc + cw], [W, yc + cw]], z, h, o.inner, 0.15, dops);
        for (let k = 1; k < u; k++) { wall([[uw * k, 0], [uw * k, yc]], z, h, o.inner, 0.15); wall([[uw * k, yc + cw], [uw * k, D]], z, h, o.inner, 0.15); }
        if (bd > 0) for (let k = 0; k < u; k++) {
          const x0 = uw * k + 0.4, bw = uw * 0.62;
          wall([[x0, D], [x0, D + bd], [x0 + bw, D + bd], [x0 + bw, D]], z, 1.1, 'paint', 0.1);
          if (o.planters && k === 0) area(`Bồn cây ban công ${names(i).toLowerCase()} – căn ${k + 1}`, poly(x0 + 0.15, D + bd - 0.45, bw - 0.3, 0.35), z + 0.45, 'Bồn hoa', 4, out.levels[i].id);
        }
      }
      // lõi thang + hộp kỹ thuật ở đầu hồi
      wall(rect(W - 3.2, yc - 2.6, 3.0, 2.6), z, h, 'concrete', 0.2, [OP('door', 3.0 + 2.6 + 1.5, 1.2, 2.2, 0)]);
      deco('shaft', W - 3.7, yc - 0.45, z, { w: 0.8, d: 0.6, h });
    }
    const zt = Z(n);
    wall(rect(0, 0, W, D), zt, 1.2, o.outer, 0.15);
    if (o.planters) area('Vườn sân thượng', poly(0.4, 0.4, W * 0.5, D - 0.8), zt + 0.3, 'Bãi cỏ', 5, out.levels[n].id);
    if (+o.yard > 0) {
      const yd = +o.yard;
      deco('paving', W / 2, D + yd / 2, 0, { w: W + 6, d: yd });
      if (o.planters) { area('Thảm cỏ sân trước (trái)', poly(-2.5, D + 0.8, W / 2 - 2.5, yd - 1.6), 0.02, 'Bãi cỏ', 5); area('Thảm cỏ sân trước (phải)', poly(W / 2 + 2.5, D + 0.8, W / 2, yd - 1.6), 0.02, 'Bãi cỏ', 5); }
      for (let k = 0; k < 5; k++) deco(k % 2 ? 'treeSmall' : 'treePurple', -2 + (W + 4) * k / 4, D + yd - 0.8, 0);
      deco('bench', W / 2 - 3, D + yd / 2, 0); deco('bench', W / 2 + 3, D + yd / 2, 0);
      if (o.street) { deco('sidewalk', W / 2, D + yd + 1.5, 0, { w: W + 16, d: 3 }); deco('road', W / 2, D + yd + 6.5, 0, { w: W + 16, d: 7 }); deco('streetlight', 2, D + yd + 0.5, 0); deco('streetlight', W - 2, D + yd + 0.5, 0); }
    }
  }
  out.name = `${TYPES[type]} ${W}×${D} m, ${n} tầng`;
  out.box = [ox, oy, W, D];
  return out;
}
return { TYPES, DEF, make };
});
