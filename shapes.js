/*
 * Hình vùng tưới: đa giác, chữ nhật, tròn, hình quạt, elip, đường cong trơn, vẽ tay, dải theo tuyến, lỗ khoét.
 * Vùng luôn giữ pts (đa giác đã chia nhỏ) để thủy lực, 3D, xuất bản vẽ dùng chung;
 * shape giữ tham số gốc để sửa lại (tâm, bán kính, điểm điều khiển…).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiShape = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const r3 = v => Math.round(v * 1000) / 1000;
  const P = (x, y) => [r3(x), r3(y)];
  const RAD = Math.PI / 180;
  const num = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };

  function polyArea(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  function inPoly(p, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  /* ---------- Sinh đa giác ---------- */
  function segN(r, deg) { return Math.max(8, Math.min(120, Math.round(Math.max(24, r * 28) * deg / 360))); }
  function circle(c, r, a0, a1) {
    r = Math.max(0.01, num(r, 1)); a0 = num(a0, 0); a1 = num(a1, 360);
    const span = a1 - a0;
    if (span >= 359.99 || span <= 0) {
      const n = segN(r, 360), out = [];
      for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI; out.push(P(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t))); }
      return out;
    }
    const n = segN(r, span), out = [P(c[0], c[1])];
    for (let i = 0; i <= n; i++) { const t = (a0 + span * i / n) * RAD; out.push(P(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t))); }
    return out;
  }
  // vành khuyên (hình quạt có bán kính trong): bồn hoa cong quanh gốc cây, quanh hồ
  function ring(c, r, ri, a0, a1) {
    ri = Math.max(0, Math.min(num(ri, 0), num(r, 1) - 0.02));
    if (!ri) return circle(c, r, a0, a1);
    a0 = num(a0, 0); a1 = num(a1, 360);
    let span = a1 - a0; if (span <= 0 || span > 360) span = 360;
    if (span >= 359.99) span = 359.5;   // khép gần kín, một khe rất nhỏ để thành một đa giác đơn
    const n = segN(r, span), out = [];
    for (let i = 0; i <= n; i++) { const t = (a0 + span * i / n) * RAD; out.push(P(c[0] + r * Math.cos(t), c[1] + r * Math.sin(t))); }
    for (let i = n; i >= 0; i--) { const t = (a0 + span * i / n) * RAD; out.push(P(c[0] + ri * Math.cos(t), c[1] + ri * Math.sin(t))); }
    return out;
  }
  function ellipse(c, rx, ry, rot) {
    rx = Math.max(0.01, num(rx, 1)); ry = Math.max(0.01, num(ry, 0.6));
    const n = segN(Math.max(rx, ry), 360), cr = Math.cos(num(rot, 0) * RAD), sr = Math.sin(num(rot, 0) * RAD), out = [];
    for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, x = rx * Math.cos(t), y = ry * Math.sin(t); out.push(P(c[0] + x * cr - y * sr, c[1] + x * sr + y * cr)); }
    return out;
  }
  // đường cong Catmull-Rom hướng tâm đi qua đúng các điểm điều khiển
  function spline(ctrl, closed, per) {
    const n = ctrl.length;
    if (n < 3 && closed) return ctrl.map(p => P(p[0], p[1]));
    if (n < 2) return ctrl.map(p => P(p[0], p[1]));
    const out = [], get = i => closed ? ctrl[(i + n) % n] : ctrl[Math.max(0, Math.min(n - 1, i))];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const m = per || Math.max(4, Math.min(24, Math.round(L * 10)));
      const tj = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
      const t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
      for (let k = 0; k < m; k++) {
        const t = t1 + (t2 - t1) * k / m;
        const A1 = lerp(p0, p1, (t - t0) / (t1 - t0)), A2 = lerp(p1, p2, (t - t1) / (t2 - t1)), A3 = lerp(p2, p3, (t - t2) / (t3 - t2));
        const B1 = lerp(A1, A2, (t - t0) / (t2 - t0)), B2 = lerp(A2, A3, (t - t1) / (t3 - t1));
        const C = lerp(B1, B2, (t - t1) / (t2 - t1));
        out.push(P(C[0], C[1]));
      }
    }
    if (!closed) out.push(P(ctrl[n - 1][0], ctrl[n - 1][1]));
    return out;
  }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // dải rộng w chạy theo tuyến (bồn hoa dọc lối đi cong, hàng rào cây)
  function strip(path, w, smooth) {
    const pts = smooth && path.length > 2 ? spline(path, false) : path.map(p => [p[0], p[1]]);
    const clean = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-4);
    if (clean.length < 2) return [];
    const h = Math.max(0.02, num(w, 0.6)) / 2, L = [], R = [];
    for (let i = 0; i < clean.length; i++) {
      const a = clean[Math.max(0, i - 1)], b = clean[i], c = clean[Math.min(clean.length - 1, i + 1)];
      const n1 = nrm(i === 0 ? b : a, i === 0 ? c : b), n2 = nrm(i === clean.length - 1 ? a : b, i === clean.length - 1 ? b : c);
      let nx = n1[0] + n2[0], ny = n1[1] + n2[1]; const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln;
      const miter = Math.min(2.5, 1 / Math.max(0.2, nx * n1[0] + ny * n1[1]));
      L.push(P(b[0] + nx * h * miter, b[1] + ny * h * miter)); R.push(P(b[0] - nx * h * miter, b[1] - ny * h * miter));
    }
    return L.concat(R.reverse());
  }
  function nrm(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }
  // rút gọn nét vẽ tay (Ramer–Douglas–Peucker)
  function simplify(pts, tol) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const st = [[0, pts.length - 1]];
    while (st.length) {
      const [i, j] = st.pop(); let md = 0, mi = -1;
      for (let k = i + 1; k < j; k++) { const d = segDist(pts[k], pts[i], pts[j]); if (d > md) { md = d; mi = k; } }
      if (md > tol && mi > 0) { keep[mi] = 1; st.push([i, mi], [mi, j]); }
    }
    return pts.filter((p, i) => keep[i]);
  }
  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }

  function gen(s) {
    if (!s) return null;
    if (s.t === 'circle') return s.ri ? ring(s.c, s.r, s.ri, s.a0, s.a1) : circle(s.c, s.r, s.a0, s.a1);
    if (s.t === 'ellipse') return ellipse(s.c, s.rx, s.ry, s.rot);
    if (s.t === 'spline') return spline(s.ctrl, true);
    if (s.t === 'strip') return strip(s.path, s.w, s.smooth);
    return null;
  }
  function regen(a) {
    const s = a.shape, user = (a.holes || []).filter(h => !h.auto);
    // vành khuyên kín: vòng ngoài + lỗ tròn bên trong (không có đường nối)
    if (s && s.t === 'circle' && s.ri > 0 && num(s.a1, 360) - num(s.a0, 0) >= 359.99) {
      a.pts = circle(s.c, s.r); a.holes = user.concat([{ auto: true, pts: circle(s.c, Math.min(num(s.ri, 0), num(s.r, 1) - 0.02)) }]);
      return a;
    }
    if (user.length !== (a.holes || []).length) { if (user.length) a.holes = user; else delete a.holes; }
    const p = gen(s); if (p && p.length >= 3) a.pts = p; return a;
  }
  const KIND = { circle: s => s.ri ? 'Vành khuyên' : (num(s.a1, 360) - num(s.a0, 0) < 359.99 ? 'Hình quạt' : 'Hình tròn'), ellipse: () => 'Elip', spline: () => 'Đường cong trơn', strip: s => s.smooth ? 'Dải cong theo tuyến' : 'Dải theo tuyến' };
  const kindName = a => a.shape && KIND[a.shape.t] ? KIND[a.shape.t](a.shape) : 'Đa giác';

  /* ---------- Dời, tay nắm ---------- */
  function translate(s, dx, dy) {
    if (!s) return s;
    const m = p => P(p[0] + dx, p[1] + dy), o = JSON.parse(JSON.stringify(s));
    if (o.c) o.c = m(o.c);
    if (o.ctrl) o.ctrl = o.ctrl.map(m);
    if (o.path) o.path = o.path.map(m);
    return o;
  }
  function moveArea(a, orig, dx, dy) {
    a.pts = orig.pts.map(p => P(p[0] + dx, p[1] + dy));
    if (orig.shape) a.shape = translate(orig.shape, dx, dy);
    if (orig.holes) a.holes = orig.holes.map(h => Object.assign({}, h, { pts: h.pts.map(p => P(p[0] + dx, p[1] + dy)) }));
  }
  // danh sách đỉnh sửa được (thêm/xóa đỉnh), null nếu hình tham số
  function editPts(a) {
    const s = a.shape;
    if (!s) return a.pts;
    if (s.t === 'spline') return s.ctrl;
    if (s.t === 'strip') return s.path;
    return null;
  }
  function handles(a) {
    const s = a.shape;
    if (!s || s.t === 'spline' || s.t === 'strip') return (editPts(a) || []).map(p => [p[0], p[1]]);
    const c = s.c;
    if (s.t === 'circle') {
      const r = num(s.r, 1), a0 = num(s.a0, 0), a1 = num(s.a1, 360), full = a1 - a0 >= 359.99;
      const at = (rr, deg) => [r3(c[0] + rr * Math.cos(deg * RAD)), r3(c[1] + rr * Math.sin(deg * RAD))];
      const h = [[c[0], c[1]], at(r, full ? 0 : a0)];
      if (!full) h.push(at(r, a1));
      if (s.ri) h.push(at(num(s.ri, 0), full ? 180 : (a0 + a1) / 2));
      return h;
    }
    if (s.t === 'ellipse') {
      const t = num(s.rot, 0) * RAD;
      return [[c[0], c[1]], [r3(c[0] + s.rx * Math.cos(t)), r3(c[1] + s.rx * Math.sin(t))], [r3(c[0] - s.ry * Math.sin(t)), r3(c[1] + s.ry * Math.cos(t))]];
    }
    return [];
  }
  function setHandle(a, i, p) {
    const s = a.shape;
    if (!s) { a.pts[i] = P(p[0], p[1]); return a; }
    if (s.t === 'spline' || s.t === 'strip') { editPts(a)[i] = P(p[0], p[1]); return regen(a); }
    const c = s.c, dx = p[0] - c[0], dy = p[1] - c[1], d = r3(Math.max(0.02, Math.hypot(dx, dy))), ang = r3(Math.atan2(dy, dx) / RAD);
    if (i === 0) { const o = translate(s, dx, dy); Object.assign(s, o); if (a.holes) a.holes = a.holes.map(h => Object.assign({}, h, { pts: h.pts.map(q => P(q[0] + dx, q[1] + dy)) })); return regen(a); }
    if (s.t === 'circle') {
      const full = num(s.a1, 360) - num(s.a0, 0) >= 359.99;
      const ringIdx = s.ri ? (full ? 2 : 3) : -1;
      if (i === ringIdx) { s.ri = r3(Math.min(d, num(s.r, 1) - 0.05)); return regen(a); }
      if (i === 1) { s.r = d; if (!full) { const span = num(s.a1, 360) - num(s.a0, 0); s.a0 = ang; s.a1 = r3(ang + span); } }
      if (i === 2) { s.r = d; let a1 = ang; while (a1 <= s.a0) a1 += 360; while (a1 - s.a0 > 359.9) a1 -= 360; s.a1 = r3(a1); }
      if (s.ri && s.ri >= s.r) s.ri = r3(s.r * 0.5);
      return regen(a);
    }
    if (s.t === 'ellipse') { if (i === 1) { s.rx = d; s.rot = ang; } else s.ry = d; return regen(a); }
    return a;
  }

  /* ---------- Diện tích, kiểm tra điểm ---------- */
  function areaOf(a) { let A = polyArea(a.pts || []); for (const h of a.holes || []) A -= polyArea(h.pts); return Math.max(0, A); }
  // zTol: điểm thuộc vùng nếu cao độ nằm trong [z vùng − 0,3; z vùng + 3,2] (béc treo trên giàn vẫn tính cho vùng dưới)
  function zIn(a, z) { if (a.z == null || z == null || !Number.isFinite(+z)) return true; return +z >= +a.z - 0.3 && +z <= +a.z + 3.2; }
  function inArea(p, a, z) {
    if (!inPoly(p, a.pts || [])) return false;
    for (const h of a.holes || []) if (inPoly(p, h.pts)) return false;
    return zIn(a, z);
  }
  // điểm đặt nhãn: trọng tâm, nếu rơi ra ngoài (vùng lõm, lỗ) thì lấy điểm trong gần nhất
  function labelPt(a) {
    const pts = a.pts || []; if (!pts.length) return [0, 0];
    let A = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], f = p[0] * q[1] - q[0] * p[1]; A += f; cx += (p[0] + q[0]) * f; cy += (p[1] + q[1]) * f; }
    let c = Math.abs(A) > 1e-9 ? [cx / (3 * A), cy / (3 * A)] : [pts[0][0], pts[0][1]];
    if (inArea(c, { pts, holes: a.holes })) return c;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let best = null, bd = Infinity;
    for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
      const q = [x0 + (x1 - x0) * i / 24, y0 + (y1 - y0) * j / 24];
      if (!inArea(q, { pts, holes: a.holes })) continue;
      // ưu tiên điểm xa mép
      let m = Infinity; for (let k = 0; k < pts.length; k++) m = Math.min(m, segDist(q, pts[k], pts[(k + 1) % pts.length]));
      const sc = Math.hypot(q[0] - c[0], q[1] - c[1]) - m * 2;
      if (sc < bd) { bd = sc; best = q; }
    }
    return best || c;
  }

  return { circle, ring, ellipse, spline, strip, simplify, gen, regen, kindName, translate, moveArea, editPts, handles, setHandle, polyArea, inPoly, areaOf, inArea, zIn, labelPt };
}));
