/*
 * Bố trí tự động trong một vùng tưới: béc phun (góc, mép, lưới tam giác), dây nhỏ giọt theo hàng,
 * cây theo lưới / dọc mép / theo hàng, và nối ống nhánh tự động (cây khung ngắn nhất).
 * Đầu vào là vùng { pts, holes, shape } như trên mặt bằng; đầu ra là toạ độ, chưa thêm vào bản vẽ.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./shapes.js'));
  else root.TuoiLayout = factory(root.TuoiShape);
}(typeof self !== 'undefined' ? self : this, function (SH) {
  'use strict';
  const r3 = v => Math.round(v * 1000) / 1000;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const len = v => Math.hypot(v[0], v[1]);
  const signed = pts => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const open = pts => (pts.length > 2 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-6 ? pts.slice(0, -1) : pts.slice());
  const inside = (p, a) => SH.inArea(p, a);
  function distToBoundary(p, a) {
    let d = Infinity;
    for (const ring of [a.pts, ...(a.holes || []).map(h => h.pts)]) {
      const P = open(ring);
      for (let i = 0; i < P.length; i++) {
        const A = P[i], B = P[(i + 1) % P.length], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy;
        let t = L2 ? ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
        d = Math.min(d, Math.hypot(p[0] - A[0] - t * dx, p[1] - A[1] - t * dy));
      }
    }
    return d;
  }
  // hướng chính: cạnh dài nhất (vùng tròn/elip: trục x)
  function mainDir(a) {
    if (a.shape && (a.shape.t === 'circle' || a.shape.t === 'ellipse')) return a.shape.rot ? a.shape.rot * Math.PI / 180 : 0;
    const P = open(a.pts); let best = 0, ang = 0;
    for (let i = 0; i < P.length; i++) { const v = sub(P[(i + 1) % P.length], P[i]), L = len(v); if (L > best) { best = L; ang = Math.atan2(v[1], v[0]); } }
    return ang;
  }

  /* ---------- Béc phun: góc 90°, mép 180°, trong lòng 360° ---------- */
  function spray(a, r, o) {
    o = o || {};
    const s = Math.max(0.3, r * (o.k || 1)), inset = o.inset == null ? 0.05 : o.inset, out = [];
    let P = open(a.pts); if (P.length < 3) return out;
    const ccw = signed(P) > 0, n = P.length;
    const inward = v => { const L = len(v) || 1; return ccw ? [-v[1] / L, v[0] / L] : [v[1] / L, -v[0] / L]; };
    const deg = x => x * 180 / Math.PI;
    const corner = [];
    for (let i = 0; i < n; i++) {
      const A = P[(i - 1 + n) % n], B = P[i], C = P[(i + 1) % n];
      const u = sub(A, B), v = sub(C, B), cr = u[0] * v[1] - u[1] * v[0], dt = u[0] * v[0] + u[1] * v[1];
      let ang = Math.atan2(Math.abs(cr), dt);               // góc giữa hai cạnh
      const convex = ccw ? cr < 0 : cr > 0;
      if (!convex) ang = 2 * Math.PI - ang;                  // góc trong
      corner.push(deg(ang) < 160 ? ang : null);
    }
    const add = (x, y, arc, rot, kind) => { if (inside([x, y], a) || kind === 'corner') out.push({ x: r3(x), y: r3(y), arc: Math.round(arc), rot: Math.round(((rot % 360) + 360) % 360), kind }); };
    // góc
    for (let i = 0; i < n; i++) {
      if (corner[i] == null) continue;
      const A = P[(i - 1 + n) % n], B = P[i], C = P[(i + 1) % n];
      const u = sub(A, B), v = sub(C, B), lu = len(u) || 1, lv = len(v) || 1;
      let bis = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv]; const lb = len(bis) || 1; bis = [bis[0] / lb, bis[1] / lb];
      if (!inside([B[0] + bis[0] * 0.05, B[1] + bis[1] * 0.05], a)) bis = [-bis[0], -bis[1]];
      add(B[0] + bis[0] * inset * 1.4, B[1] + bis[1] * inset * 1.4, deg(corner[i]), deg(Math.atan2(bis[1], bis[0])), 'corner');
    }
    // mép: chia đều từng đoạn giữa hai góc
    const per = [];
    for (let i = 0; i < n; i++) per.push(len(sub(P[(i + 1) % n], P[i])));
    const tot = per.reduce((x, y) => x + y, 0);
    const corners = corner.map((c, i) => c != null ? i : -1).filter(i => i >= 0);
    const runs = [];
    if (!corners.length) runs.push({ i0: 0, closed: true });
    else for (let k = 0; k < corners.length; k++) runs.push({ i0: corners[k], i1: corners[(k + 1) % corners.length] });
    for (const run of runs) {
      const segs = []; let i = run.i0, L = 0;
      do { segs.push(i); L += per[i]; i = (i + 1) % n; } while (run.closed ? i !== run.i0 : i !== run.i1);
      const m = run.closed ? Math.max(3, Math.round(L / s)) : Math.max(0, Math.ceil(L / s) - 1), step = L / (run.closed ? m : m + 1);
      for (let k = run.closed ? 0 : 1; k <= (run.closed ? m - 1 : m); k++) {
        let d = k * step;
        for (const j of segs) {
          if (d <= per[j] + 1e-9) {
            const A = P[j], B = P[(j + 1) % n], t = per[j] ? d / per[j] : 0, nv = inward(sub(B, A));
            add(A[0] + (B[0] - A[0]) * t + nv[0] * inset, A[1] + (B[1] - A[1]) * t + nv[1] * inset, 180, deg(Math.atan2(nv[1], nv[0])), 'edge');
            break;
          }
          d -= per[j];
        }
      }
    }
    // trong lòng: lưới tam giác, cách mép ≥ 0,6 khoảng cách béc
    const th = mainDir(a), c = Math.cos(th), sn = Math.sin(th), Pr = P.map(p => [p[0] * c + p[1] * sn, -p[0] * sn + p[1] * c]);
    const u0 = Math.min(...Pr.map(p => p[0])), u1 = Math.max(...Pr.map(p => p[0])), v0 = Math.min(...Pr.map(p => p[1])), v1 = Math.max(...Pr.map(p => p[1]));
    const dv = o.square ? s : s * Math.sqrt(3) / 2;
    for (let v = v0 + s * 0.8, row = 0; v <= v1 - s * 0.6 + 1e-9; v += dv, row++) {
      for (let u = u0 + s * (o.square || row % 2 === 0 ? 0.8 : 1.3); u <= u1 - s * 0.6 + 1e-9; u += s) {
        const p = [u * c - v * sn, u * sn + v * c];
        if (!inside(p, a) || distToBoundary(p, a) < s * 0.6) continue;
        if (out.some(q => Math.hypot(q.x - p[0], q.y - p[1]) < s * 0.7)) continue;
        out.push({ x: r3(p[0]), y: r3(p[1]), arc: 360, rot: 0, kind: 'field' });
      }
    }
    return out;
  }

  /* ---------- Dây nhỏ giọt song song cạnh dài ---------- */
  function rows(a, sp, o) {
    o = o || {};
    sp = Math.max(0.1, sp || 0.4);
    const th = o.dir != null ? o.dir : mainDir(a), c = Math.cos(th), s = Math.sin(th), end = o.end == null ? 0.1 : o.end;
    const rot = p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c], back = (u, v) => [r3(u * c - v * s), r3(u * s + v * c)];
    const rings = [a.pts, ...(a.holes || []).map(h => h.pts)].map(r => open(r).map(rot));
    const all = rings.flat(), v0 = Math.min(...all.map(p => p[1])), v1 = Math.max(...all.map(p => p[1]));
    const out = [];
    for (let v = v0 + sp / 2; v < v1 - 1e-6; v += sp) {
      const xs = [];
      for (const R of rings) for (let i = 0; i < R.length; i++) {
        const A = R[i], B = R[(i + 1) % R.length];
        if ((A[1] > v) !== (B[1] > v)) xs.push(A[0] + (v - A[1]) / (B[1] - A[1]) * (B[0] - A[0]));
      }
      xs.sort((x, y) => x - y);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const ua = xs[k] + end, ub = xs[k + 1] - end;
        if (ub - ua > 0.15) out.push({ a: back(ua, v), b: back(ub, v), u: [ua, ub], v });
      }
    }
    // ống cấp đầu hàng: nối các đầu hàng theo thứ tự
    const head = out.length ? out.map(r => r.a) : [];
    return { rows: out, head, dir: th };
  }
  function along(a, b, step, start) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [];
    for (let d = start == null ? step / 2 : start; d <= L + 1e-9; d += step) out.push([r3(a[0] + (b[0] - a[0]) * d / L), r3(a[1] + (b[1] - a[1]) * d / L)]);
    return out;
  }

  /* ---------- Cây ---------- */
  function plants(a, d, mode, o) {
    o = o || {};
    const sp = Math.max(0.1, o.sp || d), out = [];
    const ok = p => inside(p, a) && distToBoundary(p, a) >= Math.min(d / 2, sp / 2) * 0.9 && !out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < sp * 0.85);
    if (mode === 'edge') {
      const P = open(a.pts), ccw = signed(P) > 0, off = d / 2 + 0.05;
      // đường lùi vào trong một khoảng off
      const per = P.map((p, i) => len(sub(P[(i + 1) % P.length], p))), L = per.reduce((x, y) => x + y, 0);
      const m = Math.max(1, Math.floor(L / sp));
      for (let k = 0; k < m; k++) {
        let t = (k + 0.5) * L / m;
        for (let j = 0; j < P.length; j++) {
          if (t <= per[j]) { const A = P[j], B = P[(j + 1) % P.length], v = sub(B, A), Lv = len(v) || 1, nv = ccw ? [-v[1] / Lv, v[0] / Lv] : [v[1] / Lv, -v[0] / Lv]; const p = [r3(A[0] + v[0] * t / Lv + nv[0] * off), r3(A[1] + v[1] * t / Lv + nv[1] * off)]; if (inside(p, a) && !out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < sp * 0.7)) out.push(p); break; }
          t -= per[j];
        }
      }
      return out;
    }
    const th = mainDir(a), c = Math.cos(th), s = Math.sin(th), P = open(a.pts).map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]);
    const u0 = Math.min(...P.map(p => p[0])), u1 = Math.max(...P.map(p => p[0])), v0 = Math.min(...P.map(p => p[1])), v1 = Math.max(...P.map(p => p[1]));
    const rsp = mode === 'rows' ? Math.max(sp, o.rowSp || sp * 1.5) : mode === 'tri' ? sp * Math.sqrt(3) / 2 : sp;
    // căn giữa lưới trong khung bao
    const nu = Math.max(1, Math.floor((u1 - u0) / sp + 1e-9)), nv = Math.max(1, Math.floor((v1 - v0) / rsp + 1e-9));
    const su = u0 + ((u1 - u0) - (nu - 1) * sp) / 2, sv = v0 + ((v1 - v0) - (nv - 1) * rsp) / 2;
    for (let j = 0; j < nv + 1; j++) for (let i = -1; i < nu + 1; i++) {
      const u = su + i * sp + (mode === 'tri' && j % 2 ? sp / 2 : 0), v = sv + j * rsp;
      const p = [r3(u * c - v * s), r3(u * s + v * c)];
      if (ok(p)) out.push(p);
    }
    return out;
  }

  /* ---------- Nối ống: cây khung ngắn nhất (Prim) qua các điểm, gốc tại điểm neo ---------- */
  function mst(points, anchor) {
    const P = points.map(p => [p[0], p[1]]);
    if (anchor) P.unshift([anchor[0], anchor[1]]);
    const n = P.length; if (n < 2) return [];
    const inT = new Uint8Array(n), dist = new Float64Array(n).fill(Infinity), par = new Int32Array(n).fill(-1);
    dist[0] = 0;
    for (let k = 0; k < n; k++) {
      let u = -1; for (let i = 0; i < n; i++) if (!inT[i] && (u < 0 || dist[i] < dist[u])) u = i;
      inT[u] = 1;
      for (let i = 0; i < n; i++) if (!inT[i]) { const d = Math.hypot(P[i][0] - P[u][0], P[i][1] - P[u][1]); if (d < dist[i]) { dist[i] = d; par[i] = u; } }
    }
    const adj = P.map(() => []);
    for (let i = 1; i < n; i++) { adj[i].push(par[i]); adj[par[i]].push(i); }
    // tách thành các đường gấp khúc giữa các nút rẽ nhánh
    const used = new Set(), lines = [], key = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    const stop = i => adj[i].length !== 2 || (anchor && i === 0);
    for (let s = 0; s < n; s++) {
      if (!stop(s)) continue;
      for (const nb of adj[s]) {
        if (used.has(key(s, nb))) continue;
        const line = [s]; let prev = s, cur = nb; used.add(key(s, nb));
        while (true) { line.push(cur); if (stop(cur)) break; const nx = adj[cur].find(x => x !== prev); used.add(key(cur, nx)); prev = cur; cur = nx; }
        lines.push(line.map(i => [r3(P[i][0]), r3(P[i][1])]));
      }
    }
    return lines;
  }

  return { spray, rows, along, plants, mst, mainDir, distToBoundary };
}));
