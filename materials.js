/* Vật liệu tường: mẫu hoa văn SVG (mặt bằng, mặt đứng) và vân bề mặt cho 3D.
   Hoa văn vẽ theo mét thật: viên gạch 220×105×65, block 390×190, gạch ốp 300×600… */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiMat = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const MATS = {
  plaster:  { name: 'Vữa trát xi măng', base: '#d8d4cc', edge: '#7d7a73', c3: 0xd9d5cd, rough: 0.95 },
  paint:    { name: 'Tường sơn nước', base: '#efe8dc', edge: '#8a8478', c3: 0xf1ebe0, rough: 0.9 },
  brick:    { name: 'Gạch đỏ (để trần)', base: '#b4553a', edge: '#6e2e1e', c3: 0xffffff, rough: 0.92 },
  block:    { name: 'Gạch block xi măng', base: '#b8b8b2', edge: '#6c6c66', c3: 0xffffff, rough: 0.95 },
  concrete: { name: 'Bê tông', base: '#a8acae', edge: '#5e6265', c3: 0xffffff, rough: 0.9 },
  stone:    { name: 'Đá ốp tự nhiên', base: '#a39a8d', edge: '#5f584f', c3: 0xffffff, rough: 0.85 },
  tile:     { name: 'Gạch ốp men', base: '#e9e5dd', edge: '#8b877f', c3: 0xffffff, rough: 0.35 },
  wood:     { name: 'Gỗ ốp', base: '#a8743f', edge: '#5d3c1c', c3: 0xffffff, rough: 0.7 },
  glass:    { name: 'Vách kính', base: '#cfe8f3', edge: '#4f8fae', c3: 0x9fd0e6, rough: 0.1, glass: true }
};
const KEYS = Object.keys(MATS);
const get = k => MATS[k] || MATS.plaster;
const r3 = v => +v.toFixed(4);

// ngẫu nhiên có hạt giống (vân giống nhau mỗi lần vẽ)
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* Hoa văn theo mét. view: 'plan' (mặt cắt nhìn từ trên) hoặc 'elev' (mặt tường).
   Trả về [w, h, nội dung SVG] của một ô lặp. */
function tile(k, view) {
  const m = get(k), R = rng(k.length * 97 + (view === 'plan' ? 1 : 7));
  let w, h, s = '';
  const dots = (n, rmin, rmax, cols) => { for (let i = 0; i < n; i++) s += `<circle cx="${r3(R() * w)}" cy="${r3(R() * h)}" r="${r3(rmin + R() * (rmax - rmin))}" fill="${cols[i % cols.length]}"/>`; };
  switch (k) {
    case 'brick': {
      if (view === 'plan') { // mặt cắt: viên gạch nằm ngang + mạch vữa
        w = 0.24; h = 0.24; const j = 0.012;
        s = `<rect width="${w}" height="${h}" fill="#d8d2c6"/>`;
        s += `<rect x="${j / 2}" y="${j / 2}" width="${0.22}" height="${0.105}" fill="#b4553a"/><rect x="${j / 2 + 0.12}" y="${0.12 + j / 2}" width="${0.22}" height="${0.105}" fill="#a94b31"/><rect x="${j / 2 - 0.12}" y="${0.12 + j / 2}" width="${0.22}" height="${0.105}" fill="#a94b31"/>`;
        s += `<path d="M0 0.24L0.24 0M-0.06 0.06L0.06 -0.06M0.18 0.3L0.3 0.18" stroke="#7a3322" stroke-width="0.006" opacity="0.55"/>`;
      } else { // mặt đứng: hàng gạch 65 + mạch 10, so le nửa viên
        w = 0.46; h = 0.15; const bw = 0.22, bh = 0.065, j = 0.01, cs = ['#b4553a', '#a84c33', '#bd5f40', '#9e4630', '#b85a3d', '#ab5236'];
        s = `<rect width="${w}" height="${h}" fill="#cfc6b6"/>`;
        let c = 0;
        for (const [y, off] of [[j / 2, 0], [j / 2 + bh + j, bw / 2 + j / 2]]) for (let x = -bw + off; x < w; x += bw + j) {
          s += `<rect x="${r3(x)}" y="${r3(y)}" width="${bw}" height="${bh}" fill="${cs[c++ % cs.length]}"/>`;
          s += `<rect x="${r3(x)}" y="${r3(y)}" width="${bw}" height="${0.012}" fill="#d07a5c" opacity="0.35"/>`;
        }
      }
      break;
    }
    case 'block': {
      w = 0.8; h = 0.4; const j = 0.01, bw = 0.39, bh = 0.19;
      s = `<rect width="${w}" height="${h}" fill="#9a9a94"/>`;
      for (const [y, off] of [[j / 2, 0], [j / 2 + bh + j, bw / 2 + j / 2]]) for (let x = -bw + off; x < w; x += bw + j) s += `<rect x="${r3(x)}" y="${r3(y)}" width="${bw}" height="${bh}" fill="#bdbdb7"/>`;
      if (view === 'plan') s += `<rect x="0.05" y="0.04" width="0.12" height="0.11" fill="#8d8d87"/><rect x="0.25" y="0.04" width="0.12" height="0.11" fill="#8d8d87"/><rect x="0.45" y="0.24" width="0.12" height="0.11" fill="#8d8d87"/><rect x="0.65" y="0.24" width="0.12" height="0.11" fill="#8d8d87"/>`;
      dots(30, 0.002, 0.006, ['#8f8f89', '#cacac4']);
      break;
    }
    case 'concrete': {
      w = 0.5; h = 0.5; s = `<rect width="${w}" height="${h}" fill="#a8acae"/>`;
      dots(70, 0.003, 0.009, ['#8e9294', '#bcc0c2', '#7c8083']);
      for (let i = 0; i < 9; i++) { const x = R() * w, y = R() * h, a = R() * 6.28, r = 0.012 + R() * 0.012; s += `<path d="M${r3(x + r * Math.cos(a))} ${r3(y + r * Math.sin(a))}L${r3(x + r * Math.cos(a + 2.1))} ${r3(y + r * Math.sin(a + 2.1))}L${r3(x + r * Math.cos(a + 4.2))} ${r3(y + r * Math.sin(a + 4.2))}Z" fill="none" stroke="#6f7376" stroke-width="0.003"/>`; }
      if (view === 'elev') s += `<path d="M0 0H${w}" stroke="#8d9193" stroke-width="0.004"/><circle cx="0.06" cy="0.06" r="0.008" fill="#7d8184"/><circle cx="0.44" cy="0.06" r="0.008" fill="#7d8184"/>`;
      break;
    }
    case 'stone': {
      w = 0.9; h = 0.6; s = `<rect width="${w}" height="${h}" fill="#7f776c"/>`;
      const cs = ['#a39a8d', '#968d80', '#b0a89b', '#8e8579', '#a8a194'];
      const rows = view === 'plan' ? [[0, 0.3], [0.3, 0.3]] : [[0, 0.22], [0.22, 0.18], [0.4, 0.2]];
      let c = 0;
      for (const [y, hh] of rows) { let x = -R() * 0.2; while (x < w) { const ww = 0.18 + R() * 0.26, j = 0.012; s += `<path d="M${r3(x + j)} ${r3(y + j + R() * 0.02)}L${r3(x + ww - j)} ${r3(y + j)}L${r3(x + ww - j - R() * 0.02)} ${r3(y + hh - j)}L${r3(x + j + R() * 0.02)} ${r3(y + hh - j)}Z" fill="${cs[c++ % cs.length]}"/>`; x += ww; } }
      dots(20, 0.002, 0.005, ['#6e665c', '#c2baae']);
      break;
    }
    case 'tile': {
      w = 0.6; h = view === 'plan' ? 0.3 : 0.6; const j = 0.004;
      s = `<rect width="${w}" height="${h}" fill="#b9b4aa"/>`;
      for (let y = 0; y < h - 1e-6; y += 0.3) for (let x = 0; x < w - 1e-6; x += 0.3) s += `<rect x="${r3(x + j / 2)}" y="${r3(y + j / 2)}" width="${0.3 - j}" height="${0.3 - j}" fill="${(x + y) % 0.6 < 0.01 ? '#ece8e0' : '#e4dfd6'}"/><path d="M${r3(x + 0.04)} ${r3(y + 0.26)}L${r3(x + 0.12)} ${r3(y + 0.18)}" stroke="#fff" stroke-width="0.006" opacity="0.7"/>`;
      break;
    }
    case 'wood': {
      w = 0.6; h = 0.15; s = `<rect width="${w}" height="${h}" fill="#a8743f"/>`;
      s += `<rect y="0.074" width="${w}" height="0.076" fill="#9d6a37"/><path d="M0 0.074H${w}M0.31 0V0.074M0.07 0.074V0.15" stroke="#5d3c1c" stroke-width="0.004"/>`;
      for (let i = 0; i < 8; i++) { const y = 0.006 + R() * 0.14; s += `<path d="M0 ${r3(y)}C${r3(w * 0.3)} ${r3(y + (R() - 0.5) * 0.02)} ${r3(w * 0.6)} ${r3(y + (R() - 0.5) * 0.02)} ${w} ${r3(y)}" fill="none" stroke="#7b5129" stroke-width="0.0025" opacity="0.6"/>`; }
      break;
    }
    case 'glass': {
      w = 0.4; h = 0.4; s = `<rect width="${w}" height="${h}" fill="#cfe8f3"/><path d="M0.05 0.35L0.35 0.05M0.15 0.38L0.38 0.15" stroke="#ffffff" stroke-width="0.012" opacity="0.8"/>`;
      break;
    }
    case 'paint': {
      w = 0.4; h = 0.4; s = `<rect width="${w}" height="${h}" fill="#efe8dc"/>`;
      dots(40, 0.0015, 0.004, ['#e2dacb', '#f8f3ea']);
      if (view === 'plan') s += `<path d="M0 0.4L0.4 0" stroke="#bdb5a6" stroke-width="0.004"/>`;
      break;
    }
    default: { // vữa trát: hạt cát + vệt bay
      w = 0.4; h = 0.4; s = `<rect width="${w}" height="${h}" fill="#d8d4cc"/>`;
      dots(90, 0.0015, 0.0045, ['#c4bfb5', '#e7e3dc', '#b6b1a7']);
      for (let i = 0; i < 4; i++) { const x = R() * w, y = R() * h; s += `<path d="M${r3(x)} ${r3(y)}q0.05 -0.02 0.1 0.005" fill="none" stroke="#c9c4ba" stroke-width="0.006" opacity="0.8"/>`; }
      if (view === 'plan') s += `<path d="M0 0.4L0.4 0M-0.2 0.2L0.2 -0.2M0.2 0.6L0.6 0.2" stroke="#a59f94" stroke-width="0.003"/>`;
    }
  }
  return [w, h, s];
}

/* defs SVG: id = pre + '-' + k. sc: hệ số mét → đơn vị người dùng (1 khi vẽ trong nhóm đã co theo mét) */
function defs(pre, view, sc, keys) {
  const tr = sc && sc !== 1 ? ` patternTransform="scale(${sc})"` : '';
  return (keys || KEYS).map(k => { const [w, h, s] = tile(k, view); return `<pattern id="${pre}-${k}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"${tr}>${s}</pattern>`; }).join('');
}

/* Vân 3D: vẽ lên canvas 512 px cho 1 ô lặp; trả về { canvas, w, h } (kích thước ô theo mét) */
const cvCache = {};
function canvas(k) {
  if (cvCache[k]) return cvCache[k];
  if (typeof document === 'undefined') return null;
  const [w, h, s] = tile(k, 'elev'), px = 512, ph = Math.round(px * h / w);
  const cv = document.createElement('canvas'); cv.width = px; cv.height = ph;
  const g = cv.getContext('2d'), sc = px / w;
  // vẽ trực tiếp từ chuỗi SVG (rect, circle, path đơn giản) — đồng bộ, không cần tải ảnh
  const re = /<(rect|circle|path)([^>]*)\/>/g; let mm;
  const at = (a, n) => { const r = new RegExp('\\s' + n + '="([^"]*)"').exec(a); return r ? r[1] : null; };
  g.scale(sc, sc);
  while ((mm = re.exec(s))) {
    const a = mm[2], fill = at(a, 'fill'), stroke = at(a, 'stroke'), op = at(a, 'opacity');
    g.globalAlpha = op ? +op : 1;
    if (mm[1] === 'rect') { g.fillStyle = fill || '#000'; g.fillRect(+(at(a, 'x') || 0), +(at(a, 'y') || 0), +at(a, 'width'), +at(a, 'height')); }
    else if (mm[1] === 'circle') { g.fillStyle = fill || '#000'; g.beginPath(); g.arc(+at(a, 'cx'), +at(a, 'cy'), +at(a, 'r'), 0, 6.2832); g.fill(); }
    else if (typeof Path2D !== 'undefined') { const p = new Path2D(at(a, 'd')); if (fill && fill !== 'none') { g.fillStyle = fill; g.fill(p); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = +(at(a, 'stroke-width') || 0.003); g.stroke(p); } }
  }
  return (cvCache[k] = { canvas: cv, w, h });
}

/* ---------- Hình học tường: chiều dài, vị trí cửa, các đoạn đặc giữa các ô cửa ---------- */
const OPS = { door: 'Cửa đi 1 cánh', door2: 'Cửa đi 2 cánh', slide: 'Cửa lùa', window: 'Cửa sổ', win2: 'Cửa sổ 2 cánh mở', gap: 'Ô trống / lối đi' };
const OP0 = { door: { w: 0.9, h: 2.2, sill: 0 }, door2: { w: 1.4, h: 2.4, sill: 0 }, slide: { w: 2.4, h: 2.4, sill: 0 }, window: { w: 1.2, h: 1.4, sill: 0.9 }, win2: { w: 1.4, h: 1.5, sill: 0.8 }, gap: { w: 1.0, h: 2.4, sill: 0 } };
function cum(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; }
const isClosed = pts => pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1e-4;
// điểm tại chiều dài s dọc tường: { x, y, i (đoạn), ux, uy (hướng đoạn) }
function at(pts, s, C) {
  C = C || cum(pts); const L = C[C.length - 1];
  s = Math.max(0, Math.min(L, s));
  let i = 0; while (i < pts.length - 2 && C[i + 1] < s) i++;
  const a = pts[i], b = pts[i + 1], l = (C[i + 1] - C[i]) || 1, t = (s - C[i]) / l;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, i, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l };
}
// chiếu điểm lên tường → chiều dài s và khoảng cách
function project(pts, p) {
  const C = cum(pts); let best = { d: Infinity, s: 0 };
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)), q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < best.d) best = { d, s: C[i] + t * Math.sqrt(l2), i, q };
  }
  best.L = C[C.length - 1]; return best;
}
// ô cửa đã chuẩn hóa: giữ trong một đoạn tường, không chồng lên nhau
function opsOf(w) {
  const pts = w.pts || [], C = cum(pts), out = [];
  for (const o of w.ops || []) {
    const d = OP0[o.t] || OP0.window, ow = Math.max(0.3, +o.w || d.w), s = +o.at || 0, p = at(pts, s, C), segA = C[p.i], segB = C[p.i + 1];
    let a = s - ow / 2, b = s + ow / 2; if (a < segA) { b += segA - a; a = segA; } if (b > segB) { a -= b - segB; b = segB; } a = Math.max(segA, a);
    out.push({ o, t: o.t || 'window', a, b, w: b - a, c: (a + b) / 2, h: +o.h || d.h, sill: o.sill != null && o.sill !== '' ? +o.sill : d.sill, i: p.i, ux: p.ux, uy: p.uy, P: at(pts, (a + b) / 2, C), A: at(pts, a, C), B: at(pts, b, C) });
  }
  return out.sort((x, y) => x.a - y.a);
}
// các đoạn tường đặc (polyline) sau khi trừ ô cửa; đầu tường hở kéo dài t/2 cho góc vuông
function runs(w) {
  const pts = w.pts || [], t = +w.t || 0.2, C = cum(pts), L = C[C.length - 1], cl = isClosed(pts), ops = opsOf(w);
  if (!ops.length) return { closed: cl, runs: [pts], ops };
  const sub = (s0, s1) => { // vòng kín: s1 có thể > L
    const P = v => { const q = at(pts, v > L ? v - L : v, C); return [q.x, q.y]; }, mid = [];
    const nv = cl ? pts.length - 1 : pts.length;
    for (let lap = 0; lap < (cl ? 2 : 1); lap++) for (let j = 0; j < nv; j++) { const sj = C[j] + lap * L; if (sj > s0 + 1e-6 && sj < s1 - 1e-6) mid.push([sj, pts[j].slice(0, 2)]); }
    return [P(s0), ...mid.sort((x, y) => x[0] - y[0]).map(x => x[1]), P(s1)];
  };
  const out = [];
  if (cl) {
    for (let k = 0; k < ops.length; k++) { const s0 = ops[k].b, s1 = k + 1 < ops.length ? ops[k + 1].a : ops[0].a + L; if (s1 - s0 > 1e-4) out.push(sub(s0, s1)); }
  } else {
    let s = 0;
    for (const o of ops) { if (o.a - s > 1e-4) out.push(sub(s, o.a)); s = o.b; }
    if (L - s > 1e-4) out.push(sub(s, L));
    // kéo dài đầu tường hở
    const ext = (r, end) => { const a = end ? r[r.length - 1] : r[0], b = end ? r[r.length - 2] : r[1]; if (!b) return; const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; const q = [a[0] + (a[0] - b[0]) / l * t / 2, a[1] + (a[1] - b[1]) / l * t / 2]; if (end) r[r.length - 1] = q; else r[0] = q; };
    if (out.length && ops[0].a > 1e-4) ext(out[0], false);
    if (out.length && ops[ops.length - 1].b < L - 1e-4) ext(out[out.length - 1], true);
  }
  return { closed: false, runs: out, ops, ext: !cl };
}
const options = () => KEYS.map(k => [k, MATS[k].name]);
return { MATS, KEYS, get, tile, defs, canvas, options, OPS, OP0, cum, at, project, opsOf, runs, isClosed };
});
