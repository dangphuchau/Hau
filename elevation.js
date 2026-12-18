/* Mặt đứng liên kết với mặt bằng (như SketchUp): cùng một mô hình, chiếu theo 4 hướng.
 * Chọn, dời, vẽ ống, đặt béc/thiết bị/cây ngay trên mặt đứng; mặt bằng và 3D cập nhật theo.
 * Đường cắt (mặt phẳng nhìn) hiện trên mặt bằng, kéo được; con trỏ hai khung dẫn đường cho nhau. */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, BAR = M.BAR, PL = window.TuoiPlants, B = window.TuoiBuild, SH = window.TuoiShape;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const svg = $('#elev'), stat = $('#elStat');
const P = () => window.TuoiPlan;
const view = { s: 40, tx: 60, ty: 400 };
const opt = { dir: 'front', d: null, cut: false, head: true };
let drag = null, draft = null, cursor = [0, 0], snapR = null, lastDown = null, hoverP = null, mv = null, pp = null, inited = false, elLast = null, raf = 0;

/* ---------- Hướng nhìn ---------- */
const DIRS = {
  front: { axis: 'y', look: -1, sign: 1, name: 'Mặt trước', u: (x, y) => x, inv: (u, d) => [u, d], du: [1, 0] },
  back: { axis: 'y', look: 1, sign: -1, name: 'Mặt sau', u: (x, y) => -x, inv: (u, d) => [-u, d], du: [-1, 0] },
  left: { axis: 'x', look: 1, sign: -1, name: 'Mặt trái', u: (x, y) => y, inv: (u, d) => [d, u], du: [0, 1] },
  right: { axis: 'x', look: -1, sign: 1, name: 'Mặt phải', u: (x, y) => -y, inv: (u, d) => [d, -u], du: [0, -1] }
};
const D = () => DIRS[opt.dir];
const U = (x, y) => D().u(x, y);
const DEP = (x, y) => D().axis === 'y' ? y : x;
const toW = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - view.tx) / view.s, (view.ty - (e.clientY - r.top)) / view.s]; };
const levels = () => P().doc.levels.slice().sort((a, b) => a.z - b.z);
const R3 = v => +(+v).toFixed(3);
// tọa độ thật (x hoặc y) ứng với u trên mặt đứng
const realU = u => opt.dir === 'front' || opt.dir === 'left' ? u : -u;
function depRange() {
  const d = P().doc, A = [];
  for (const o of [...d.walls, ...d.areas, ...d.pipes]) for (const p of o.pts) A.push(DEP(p[0], p[1]));
  for (const i of d.items) A.push(DEP(i.x, i.y));
  for (const c of d.plants) A.push(DEP(c.x, c.y));
  return A.length ? [Math.min(...A), Math.max(...A)] : [0, 6];
}
function depth() { if (opt.d != null) return opt.d; const [a, b] = depRange(); return D().look < 0 ? b + 0.8 : a - 0.8; }
const far = dep => !opt.cut || (dep - depth()) * D().look >= -0.02;
// độ sâu đặt đối tượng mới: theo đối tượng đang chọn, rồi theo mặt cắt, rồi giữa công trình
function defDep() {
  const pl = P(), o = pl.sel && pl.find(pl.sel);
  if (o) { if (o.x != null) return DEP(o.x, o.y); if (o.pts && o.pts.length) { const v = o.pts[pl.sel.vi != null ? pl.sel.vi : 0] || o.pts[0]; return DEP(v[0], v[1]); } }
  if (opt.cut) return depth();
  const [a, b] = depRange(); return (a + b) / 2;
}

function extent() {
  const d = P().doc, U0 = [], Z0 = [0];
  for (const p of d.pipes) for (const v of p.pts) if (far(DEP(v[0], v[1]))) { U0.push(U(v[0], v[1])); Z0.push(+v[2] || 0); }
  for (const w of d.walls) for (const v of w.pts) if (far(DEP(v[0], v[1]))) { U0.push(U(v[0], v[1])); Z0.push((+w.z || 0) + (+w.h || 2.8)); }
  for (const i of d.items) if (far(DEP(i.x, i.y))) { U0.push(U(i.x, i.y)); Z0.push(+i.z || 0); }
  for (const c of d.plants) if (far(DEP(c.x, c.y))) { U0.push(U(c.x, c.y)); Z0.push((+c.z || 0) + PL.top(c)); }
  if (window.TuoiScene) for (const c of d.deco || []) if (far(DEP(c.x, c.y))) { for (const q of window.TuoiScene.corners(c)) U0.push(U(q[0], q[1])); Z0.push((+c.z || 0) + window.TuoiScene.dims(c).h); }
  for (const l of d.levels) Z0.push(l.z);
  if (!U0.length) U0.push(0, 6);
  return [Math.min(...U0), Math.min(...Z0), Math.max(...U0), Math.max(...Z0)];
}
function fit() {
  const [u0, z0, u1, z1] = extent(), W = svg.clientWidth || 800, H = svg.clientHeight || 560, pad = 1;
  view.s = Math.max(6, Math.min(300, Math.min((W - 150) / (u1 - u0 + 2 * pad), (H - 30) / (z1 - z0 + 2 * pad))));
  view.tx = 90 + (W - 150) / 2 - (u0 + u1) / 2 * view.s; view.ty = H / 2 + (z0 + z1) / 2 * view.s;
  render();
}

/* ---------- Bắt điểm trên mặt đứng ---------- */
const COL = { end: '#1f9d3a', edge: '#d4541b', z: '#1e5bd6', h: '#d62d20', align: '#7d4fd8', grid: '#0a62b5', lvl: '#8a5a00' };
function esnap(w, from, o) {
  o = o || {};
  const pl = P(), d = pl.doc, tol = 10 / view.s, ex = o.ex || null, skip = (t, id) => ex && ex.has(t + ':' + id);
  let best = null; const guides = [];
  const cand = (u, z, kind, pri, ref, col) => { const dd = Math.hypot(u - w[0], z - w[1]); if (dd < tol && (!best || pri < best.pri || (pri === best.pri && dd < best.d))) best = { p: [u, z], kind, pri, d: dd, ref, col }; };
  const pOK = pl.opt.snap;
  if (pOK) {
    for (const q of d.pipes) { if (skip('pipe', q.id)) continue; q.pts.forEach((v, i) => { if (ex && ex.has('pv:' + q.id + ':' + i)) return; if (far(DEP(v[0], v[1]))) cand(U(v[0], v[1]), +v[2] || 0, 'đỉnh ống', 0, { x: v[0], y: v[1], z: +v[2] || 0, pipe: q.id }, COL.end); }); }
    for (const i of d.items) if (!skip('item', i.id) && far(DEP(i.x, i.y))) cand(U(i.x, i.y), +i.z || 0, i.kind === 'emitter' ? 'béc' : 'thiết bị', 0, { x: i.x, y: i.y, z: +i.z || 0 }, COL.end);
    for (const c of d.plants) if (!skip('plant', c.id) && far(DEP(c.x, c.y))) cand(U(c.x, c.y), +c.z || 0, 'gốc cây', 0.5, { x: c.x, y: c.y, z: +c.z || 0 }, COL.end);
    for (const wl of d.walls) if (!skip('wall', wl.id)) for (const v of wl.pts) if (far(DEP(v[0], v[1]))) { const z0 = +wl.z || 0; cand(U(v[0], v[1]), z0, 'chân tường', 1, null, COL.end); cand(U(v[0], v[1]), z0 + (+wl.h || 2.8), 'đỉnh tường', 1, null, COL.end); }
    if (!best || best.pri > 0.5) {
      for (const q of d.pipes) { if (skip('pipe', q.id)) continue; for (let i = 0; i + 1 < q.pts.length; i++) {
        const a = q.pts[i], b = q.pts[i + 1]; if (!far(DEP(a[0], a[1])) && !far(DEP(b[0], b[1]))) continue;
        const A = [U(a[0], a[1]), +a[2] || 0], Bq = [U(b[0], b[1]), +b[2] || 0];
        if (Math.hypot(Bq[0] - A[0], Bq[1] - A[1]) < 1e-6) continue;
        const r = N.projSeg(w, A, Bq);
        if (r.d < tol * 0.8) { const t = r.t; cand(r.q[0], r.q[1], 'trên ống (chèn điểm)', 2, { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: (+a[2] || 0) + ((+b[2] || 0) - (+a[2] || 0)) * t, pipe: q.id, on: true }, COL.edge); }
      } }
      for (const l of levels()) for (const off of [0, 0.3, 0.4, 1.0]) if (Math.abs(w[1] - (l.z + off)) < tol * (off ? 0.6 : 1)) cand(w[0], l.z + off, off ? `${l.name} +${fm(off, 2)} m` : 'sàn ' + l.name, off ? 2.3 : 2.2, null, COL.lvl);
      for (const a of d.areas) if (!skip('area', a.id) && a.z != null) { const us = a.pts.map(p => U(p[0], p[1])); if (w[0] >= Math.min(...us) && w[0] <= Math.max(...us) && Math.abs(w[1] - a.z) < tol) cand(w[0], +a.z, 'mặt ' + (a.name || 'vùng'), 2.4, null, COL.lvl); }
      if (Math.abs(w[1]) < tol) cand(w[0], 0, 'mặt đất ±0,00', 2.5, null, COL.lvl);
    }
  }
  let p = best ? best.p.slice() : w.slice(), kind = best ? best.kind : '', col = best ? best.col : COL.grid, axis = null;
  if (from && (!best || best.pri >= 2)) {
    const du = p[0] - from[0], dz = p[1] - from[1], L = Math.hypot(du, dz);
    if (L > tol) {
      const ang = Math.abs(Math.atan2(dz, du)) * 180 / Math.PI;
      if (ang < 4 || ang > 176) axis = 'h'; else if (Math.abs(ang - 90) < 4) axis = 'v';
      if (axis === 'h' && !(best && best.pri < 2.2)) { p = [p[0], from[1]]; kind = D().axis === 'y' ? 'theo trục X' : 'theo trục Y'; col = D().axis === 'y' ? COL.h : COL.end; }
      else if (axis === 'v') { p = [from[0], p[1]]; kind = (best ? best.kind + ' · ' : '') + 'theo trục Z (thẳng đứng)'; col = COL.z; }
      else axis = null;
      if (axis) guides.push({ a: from, b: p, col });
    }
  }
  if (pOK && !best && !o.noAlign) {
    const keys = [];
    for (const q of d.pipes) for (const v of q.pts) if (far(DEP(v[0], v[1]))) keys.push([U(v[0], v[1]), +v[2] || 0]);
    for (const i of d.items) if (i.kind !== 'emitter' && !skip('item', i.id) && far(DEP(i.x, i.y))) keys.push([U(i.x, i.y), +i.z || 0]);
    let bu = null, bz = null;
    for (const k of keys) {
      if (Math.hypot(k[0] - p[0], k[1] - p[1]) < tol) continue;
      const a = Math.abs(k[0] - p[0]), b = Math.abs(k[1] - p[1]);
      if (axis !== 'v' && a < tol * 0.7 && (!bu || a < bu.d)) bu = { k, d: a };
      if (axis !== 'h' && b < tol * 0.7 && (!bz || b < bz.d)) bz = { k, d: b };
    }
    if (bu) { p[0] = bu.k[0]; guides.push({ a: bu.k, b: p.slice(), col: COL.z, dash: 1 }); }
    if (bz) { p[1] = bz.k[1]; guides.push({ a: bz.k, b: p.slice(), col: COL.h, dash: 1 }); }
    if (bu || bz) kind = (kind ? kind + ' · ' : '') + 'thẳng hàng điểm';
  }
  if (!best && !axis && !guides.length && pOK) { const gr = pl.opt.grid || 0.1; p = [Math.round(w[0] / gr) * gr, Math.round(w[1] / 0.05) * 0.05]; kind = 'lưới'; }
  const exact = best && best.ref && best.pri <= 2 && Math.hypot(best.p[0] - p[0], best.p[1] - p[1]) < 1e-9;
  return { p: [R3(p[0]), R3(p[1])], kind, col, guides, ref: exact ? best.ref : null, pri: best ? best.pri : 9 };
}
// điểm 3D từ điểm bắt trên mặt đứng
function to3(sp, dep) { if (sp.ref) return [R3(sp.ref.x), R3(sp.ref.y), R3(sp.ref.z != null ? sp.ref.z : sp.p[1])]; const xy = D().inv(sp.p[0], dep); return [R3(xy[0]), R3(xy[1]), R3(sp.p[1])]; }
// dời (du, dz) trên mặt đứng → (dx, dy, dz) trong mô hình
const d3 = (du, dz) => [R3(D().du[0] * du), R3(D().du[1] * du), R3(dz)];
// cao độ sàn ngay dưới điểm (đặt cây)
function floorBelow(z) { let b = 0; for (const l of levels()) if (l.z <= z + 0.15 && l.z > b) b = l.z; for (const a of P().doc.areas) if (a.z != null && +a.z <= z + 0.15 && +a.z > b) b = +a.z; return b; }

/* ---------- Vẽ ---------- */
const ST = { ok: '#2fbf5b', low: '#f0a400', dry: '#e0352b', high: '#c04fd8', off: '#9aa7b2' };
const hex = n => '#' + (n || 0).toString(16).padStart(6, '0');
function plantSil(c, X, Y, s) {
  const sp = PL.spec(c), d = PL.val(c, 'd'), h = PL.val(c, 'h');
  const leaf = hex(sp.leaf || 0x3f8f3f), r = d / 2 * s, H = h * s;
  let g = '';
  if (sp.form === 'hanging') { const hz = (c.hang == null ? sp.hang || 2 : +c.hang) * s; g += `<path d="M${X} ${Y - hz - 0.4 * s}V${Y - hz - 0.9 * s}" stroke="#666" stroke-width="1"/><path d="M${X - r * 0.5} ${Y - hz - 0.2 * s}h${r}l-${r * 0.15} ${0.2 * s}h-${r * 0.7}Z" fill="#b35a2e"/><ellipse cx="${X}" cy="${Y - hz}" rx="${r * 0.7}" ry="${0.25 * s}" fill="${leaf}" opacity=".85"/>`; return g; }
  const potH = sp.pot ? Math.min(0.45, h * 0.4) * s : 0;
  if (sp.pot) g += `<path d="M${X - r * 0.45} ${Y - potH}h${r * 0.9}l-${r * 0.1} ${potH}h-${r * 0.7}Z" fill="#b35a2e"/>`;
  const base = Y - potH, top = Y - H;
  if (sp.form === 'tree' || sp.form === 'bonsai' || sp.form === 'frangipani') g += `<path d="M${X} ${base}V${top + r * 0.8}" stroke="#6b4a2b" stroke-width="${Math.max(2, d * s * 0.06)}"/><ellipse cx="${X}" cy="${top + Math.min(r, (base - top) * 0.45)}" rx="${r}" ry="${Math.min(r, (base - top) * 0.45)}" fill="${leaf}" opacity=".85"/>`;
  else if (sp.form === 'palm' || sp.form === 'bamboo') { g += `<path d="M${X} ${base}V${top + 4}" stroke="#7a6a4a" stroke-width="2"/>`; for (let k = -2; k <= 2; k++) g += `<path d="M${X} ${top + 4}q${k * r * 0.35} ${-r * 0.2} ${k * r * 0.5} ${r * 0.5}" fill="none" stroke="${leaf}" stroke-width="3"/>`; }
  else if (sp.form === 'grass') g += `<path d="M${X - r} ${Y}h${2 * r}" stroke="${leaf}" stroke-width="4"/>`;
  else g += `<ellipse cx="${X}" cy="${(base + top) / 2}" rx="${r * 0.9}" ry="${Math.max(3, (base - top) / 2)}" fill="${leaf}" opacity=".85"/>`;
  if (sp.flower) g += `<circle cx="${X + r * 0.3}" cy="${top + (base - top) * 0.3}" r="3" fill="${hex(sp.flower)}"/>`;
  return g;
}
function tankSil(it, X, Y, s) {
  const cap = +it.cap || 1000, tk = C.TANKS.find(t => t.L >= cap) || C.TANKS[C.TANKS.length - 1], w = tk.d * s, h = tk.h * s, wl = Math.min(tk.h, +it.water || 1) * s;
  return `<rect x="${X - w / 2}" y="${Y - h}" width="${w}" height="${h}" rx="3" class="tank"/><rect x="${X - w / 2 + 2}" y="${Y - wl}" width="${w - 4}" height="${wl}" class="tankw"/>`;
}
function byLevel(R) {
  const L = levels(), rows = L.map((l, i) => ({ l, lo: l.z - 0.3, hi: i + 1 < L.length ? L[i + 1].z - 0.3 : Infinity, em: [] }));
  if (!rows.length) rows.push({ l: { name: 'Toàn bộ', z: 0 }, lo: -Infinity, hi: Infinity, em: [] });
  if (R && R.ok) for (const e of R.emitters) { const z = +e.it.z || 0, r = rows.find(x => z >= x.lo && z < x.hi) || rows[0]; r.em.push(e); }
  return rows;
}
// cửa đi / cửa sổ trên mặt đứng (đơn vị px màn hình)
function eOpening(op, x, y, w, h, s, tex) {
  const f = Math.max(1.2, 0.05 * s), r = v => +v.toFixed(1), fr = '#f3f0ea', ln = '#3a4650';
  let g = `<g class="eop">`;
  if (op.t === 'gap') return g + `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="#1c262e" fill-opacity="0.55" stroke="${ln}" stroke-width="1"/></g>`;
  g += `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${fr}" stroke="${ln}" stroke-width="1.1"/>`;
  if (op.t === 'door' || op.t === 'door2') {
    const n = op.t === 'door2' ? 2 : 1, lw = (w - 2 * f) / n;
    for (let i = 0; i < n; i++) {
      const lx = x + f + i * lw;
      g += `<rect x="${r(lx)}" y="${r(y + f)}" width="${r(lw)}" height="${r(h - f)}" fill="${tex ? 'url(#em-wood)' : '#a8743f'}" stroke="${ln}" stroke-width="0.9"/>`;
      if (lw > 14) g += `<rect x="${r(lx + lw * 0.16)}" y="${r(y + f + h * 0.08)}" width="${r(lw * 0.68)}" height="${r(h * 0.36)}" fill="none" stroke="#5d3c1c" stroke-width="0.8"/><rect x="${r(lx + lw * 0.16)}" y="${r(y + f + h * 0.52)}" width="${r(lw * 0.68)}" height="${r(h * 0.36)}" fill="none" stroke="#5d3c1c" stroke-width="0.8"/>`;
      const hx = n === 2 ? (i === 0 ? lx + lw - 0.08 * s : lx + 0.08 * s) : (op.o.flip ? lx + 0.08 * s : lx + lw - 0.08 * s);
      g += `<rect x="${r(hx - Math.max(1, 0.015 * s))}" y="${r(y + h * 0.52)}" width="${r(Math.max(2, 0.03 * s))}" height="${r(Math.max(3, 0.12 * s))}" rx="1" fill="#c9b27c" stroke="#6b5a33" stroke-width="0.5"/>`;
    }
  } else { // cửa sổ, cửa lùa kính: khung + kính + đố
    const n = op.t === 'slide' ? 2 : op.t === 'win2' || w > 1.1 * s ? 2 : 1, gw = (w - 2 * f) / n;
    for (let i = 0; i < n; i++) {
      const gx = x + f + i * gw;
      g += `<rect x="${r(gx + 0.6)}" y="${r(y + f)}" width="${r(gw - 1.2)}" height="${r(h - 2 * f)}" fill="url(#eglass)" stroke="${ln}" stroke-width="0.8"/>`;
      g += `<path d="M${r(gx + gw * 0.18)} ${r(y + f + (h - 2 * f) * 0.45)}L${r(gx + gw * 0.5)} ${r(y + f + (h - 2 * f) * 0.12)}M${r(gx + gw * 0.3)} ${r(y + f + (h - 2 * f) * 0.6)}L${r(gx + gw * 0.62)} ${r(y + f + (h - 2 * f) * 0.27)}" stroke="#fff" stroke-opacity="0.75" stroke-width="${r(Math.max(1, 0.02 * s))}"/>`;
    }
    if (op.t !== 'slide' && h > 1.2 * s) g += `<path d="M${r(x + f)} ${r(y + f + (h - 2 * f) * 0.28)}H${r(x + w - f)}" stroke="${ln}" stroke-width="${r(Math.max(1, f * 0.6))}"/>`;
    if (op.sill > 0.05) g += `<rect x="${r(x - 0.05 * s)}" y="${r(y + h)}" width="${r(w + 0.1 * s)}" height="${r(Math.max(2, 0.05 * s))}" fill="#d9d4ca" stroke="${ln}" stroke-width="0.8"/>`;
  }
  return g + `</g>`;
}
function render(ex) {
  if (!ex && (!svg.clientWidth || !visible())) return '';
  const V = ex || view, s = V.s, W = ex ? ex.W : svg.clientWidth || 800, H = ex ? ex.H : svg.clientHeight || 500;
  const X = u => V.tx + u * s, Y = z => V.ty - z * s;
  const pl = P(), d = pl.doc, R = pl.R, look = D().look;
  const isSel = (t, id) => !ex && pl.isSel(t, id);
  const [eu0, ez0, eu1] = extent();
  const ua = ex ? X(eu0 - 1.6) : 0, ub = ex ? X(eu1 + 1.6) : W;
  let g = '';
  const MT = window.TuoiMat, texOn = MT && s >= 10;
  if (MT) g += `<defs>${MT.defs('em', 'elev', 1).replace(/<pattern /g, `<pattern patternTransform="translate(${V.tx.toFixed(2)} ${V.ty.toFixed(2)}) scale(${s.toFixed(4)})" `)}<linearGradient id="eglass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f5fc"/><stop offset="0.55" stop-color="#9fcde4"/><stop offset="1" stop-color="#6aa8c9"/></linearGradient></defs>`;
  if (!ex && pl.layers.grid) {
    let st = 1; while (st * s < 14) st *= 2; while (st * s > 160) st /= 2;
    let p1 = '';
    for (let u = Math.floor(-V.tx / s / st) * st; X(u) <= W; u += st) p1 += `M${X(u).toFixed(1)} 0V${H}`;
    for (let z = Math.floor((V.ty - H) / s / st) * st; Y(z) >= 0; z += st) p1 += `M0 ${Y(z).toFixed(1)}H${W}`;
    g += `<path d="${p1}" stroke="var(--line)" stroke-width="1" opacity=".55"/>`;
  }
  const g0 = Y(0), gB = ex ? Y(Math.min(ez0, 0) - 1.2) : H;
  g += `<rect x="${ua}" y="${g0}" width="${ub - ua}" height="${Math.max(0, gB - g0)}" class="earth"/><path d="M${ua} ${g0}H${ub}" class="gline"/>`;
  // tầng
  for (const l of levels()) {
    const y = Y(l.z), sl = isSel('lvl', l.id);
    g += `<g data-t="lvl" data-id="${l.id}" class="lvl${sl ? ' sel' : ''}"><rect x="${X(eu0 - 0.6)}" y="${y}" width="${(eu1 - eu0 + 1.2) * s}" height="${Math.max(2, 0.12 * s)}" class="slab"/><path d="M${ua} ${y}H${ub}" class="lvline"/>${ex ? '' : `<path d="M${ua} ${y}H${ub}" stroke="transparent" stroke-width="10" style="cursor:ns-resize"/>`}`;
    g += `<path d="M${X(eu0 - 1.25)} ${y}l-5 -8h10Z" class="lvmark"/><text x="${X(eu0 - 1.4)}" y="${y - 10}" text-anchor="end" class="lvt">${esc(l.name)}</text><text x="${X(eu0 - 1.4)}" y="${y + 14}" text-anchor="end" class="lvz">${l.z >= 0 ? '+' : ''}${fm(l.z, 2)}</text></g>`;
  }
  // đối tượng, xa vẽ trước
  const objs = [];
  for (const w of d.walls) for (let i = 0; i + 1 < w.pts.length; i++) { const a = w.pts[i], b = w.pts[i + 1], dep = (DEP(a[0], a[1]) + DEP(b[0], b[1])) / 2; if (far(dep)) objs.push({ k: 'wall', o: w, a, b, i, dep }); }
  for (const a of d.areas) { const c = SH.labelPt(a), dep = DEP(c[0], c[1]); if (far(dep)) objs.push({ k: 'area', o: a, dep }); }
  for (const c of d.plants) { const dep = DEP(c.x, c.y); if (far(dep)) objs.push({ k: 'plant', o: c, dep }); }
  if (window.TuoiScene) for (const c of d.deco || []) { const dep = DEP(c.x, c.y); if (far(dep)) objs.push({ k: 'deco', o: c, dep: dep + 0.003 * look }); }
  for (const p of d.pipes) { const dep = p.pts.reduce((m, v) => m + DEP(v[0], v[1]), 0) / p.pts.length; if (p.pts.some(v => far(DEP(v[0], v[1])))) objs.push({ k: 'pipe', o: p, dep: dep - 0.001 * look }); }
  for (const it of d.items) { const dep = DEP(it.x, it.y); if (far(dep)) objs.push({ k: 'item', o: it, dep: dep - 0.002 * look }); }
  const kk = o => o.dep * look;
  objs.sort((a, b) => kk(b) - kk(a));
  const ks = objs.map(kk), kmin = Math.min(0, ...ks), kmax = Math.max(1, ...ks);
  const fade = o => (0.45 + 0.55 * (kmax - kk(o)) / Math.max(1e-6, kmax - kmin)).toFixed(2);
  const emR = R && R.ok ? new Map(R.emitters.map(e => [e.id, e])) : new Map();
  const PIPE = C.PIPES;
  for (const ob of objs) {
    const o = ob.o;
    if (ob.k === 'wall') {
      if (!pl.layers.walls) continue;
      const u1 = U(ob.a[0], ob.a[1]), u2 = U(ob.b[0], ob.b[1]), t = +o.t || 0.2, z0 = +o.z || 0, h = +o.h || 2.8;
      let a = Math.min(u1, u2), b = Math.max(u1, u2); if (b - a < t) { const m = (a + b) / 2; a = m - t / 2; b = m + t / 2; }
      const mk = MT && MT.MATS[o.mat] ? o.mat : 'plaster', fl = o.col ? o.col : texOn ? `url(#em-${mk})` : (MT ? MT.get(mk).base : '#ccc');
      g += `<g data-t="wall" data-id="${o.id}" style="opacity:${fade(ob)}"><rect x="${X(a)}" y="${Y(z0 + h)}" width="${Math.max(1, (b - a) * s)}" height="${h * s}" class="ewall${h < 1.6 && !o.mat ? ' rail' : ''}${o.mat || h >= 1.6 ? ' m' : ''}${isSel('wall', o.id) ? ' sel' : ''}" fill="${h < 1.6 && !o.mat ? 'none' : fl}"${h < 1.6 && o.mat ? ' fill-opacity="0.92"' : ''}/>${h < 1.6 && o.mat ? `<rect x="${X(a) - 1}" y="${Y(z0 + h) - 2}" width="${Math.max(1, (b - a) * s) + 2}" height="3" fill="#7d7a73"/>` : ''}`;
      if (MT && h >= 1.6) { // bóng chân tường + mép trên (đọc khối rõ hơn)
        g += `<rect x="${X(a)}" y="${Y(z0) - Math.min(6, 0.12 * s)}" width="${Math.max(1, (b - a) * s)}" height="${Math.min(6, 0.12 * s)}" fill="#000" fill-opacity="0.12"/>`;
        for (const op of MT.opsOf(o)) { if (op.i !== ob.i) continue; const p1 = U(op.A.x, op.A.y), p2 = U(op.B.x, op.B.y), oa = Math.min(p1, p2), obb = Math.max(p1, p2); if ((obb - oa) * s < 3) continue; g += eOpening(op, X(oa), Y(z0 + op.sill + op.h), (obb - oa) * s, op.h * s, s, texOn); }
      }
      g += `</g>`;
    } else if (ob.k === 'area') {
      if (!pl.layers.areas) continue;
      const us = o.pts.map(p => U(p[0], p[1])), a = Math.min(...us), b = Math.max(...us), z = o.z != null ? +o.z : 0, th = Math.max(3, 0.06 * s);
      g += `<rect data-t="area" data-id="${o.id}" x="${X(a)}" y="${Y(z) - th}" width="${(b - a) * s}" height="${th}" class="earea${isSel('area', o.id) ? ' sel' : ''}" style="opacity:${fade(ob)}"><title>${esc(o.name || 'Vùng')}</title></rect>`;
    } else if (ob.k === 'deco') {
      if (pl.layers.deco === 0) continue;
      const SC = window.TuoiScene, us = SC.corners(o).map(c => U(c[0], c[1])), dh = SC.dims(o).h, z0 = +o.z || 0, sl = isSel('deco', o.id);
      g += `<g data-t="deco" data-id="${o.id}" class="edeco"${o.lock && !ex ? ' pointer-events="none"' : ''} style="opacity:${fade(ob)}">${SC.elev(o, X(U(o.x, o.y)), Y(z0), s, D().du)}${ex ? '' : `<rect x="${X(Math.min(...us))}" y="${Y(z0 + dh)}" width="${(Math.max(...us) - Math.min(...us)) * s}" height="${Math.max(2, dh * s)}" fill="transparent"${sl ? ' stroke="#d4541b" stroke-width="1.6" stroke-dasharray="6 4"' : ''}/>`}</g>`;
    } else if (ob.k === 'plant') {
      if (!pl.layers.plants) continue;
      g += `<g data-t="plant" data-id="${o.id}" class="eplant${isSel('plant', o.id) ? ' sel' : ''}">${plantSil(o, X(U(o.x, o.y)), Y(+o.z || 0), s)}</g>`;
    } else if (ob.k === 'pipe') {
      if (!pl.layers.pipes) continue;
      const pts = o.pts.map(v => [X(U(v[0], v[1])), Y(+v[2] || 0)]), col = pl.pipeCol(o.type), w = pl.pipeW(o.type) + 0.4, ps = pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      g += `<g data-t="pipe" data-id="${o.id}" class="epipe${isSel('pipe', o.id) ? ' sel' : ''}">${ex ? '' : `<polyline points="${ps}" fill="none" stroke="transparent" stroke-width="12"/>`}<polyline points="${ps}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${o.mount === 'buried' || o.mount === 'shaft' || (pl.inShaft && pl.inShaft(o)) ? ` stroke-dasharray="${(w * 3).toFixed(1)} ${(w * 1.8).toFixed(1)}"` : ''}/>`;
      if (/^(wall|wallbase|ceiling)$/.test(o.mount || '') && s > 18) { // kẹp ôm / quang treo trên đoạn ngang
        const st = o.mount === 'wall' ? 0.8 : o.mount === 'wallbase' ? 0.6 : 1.2, r = w / 2 + 2.5;
        for (let i = 0; i + 1 < pts.length; i++) { const Lu = Math.abs(pts[i + 1][0] - pts[i][0]) / s; if (Lu < 0.3 || Math.abs(pts[i + 1][1] - pts[i][1]) > 2) continue; const n = Math.max(1, Math.floor(Lu / st)); for (let j = 0; j < n; j++) { const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (j + 0.5) / n, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (j + 0.5) / n; g += o.mount === 'ceiling' ? `<path d="M${x.toFixed(1)} ${(y - r).toFixed(1)}V${(y - r - 0.3 * s).toFixed(1)}M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 0 0 ${2 * r} 0" class="eclamp"/>` : `<rect x="${(x - 2.2).toFixed(1)}" y="${(y - r).toFixed(1)}" width="4.4" height="${(2 * r).toFixed(1)}" rx="1.5" class="eclamp"/>`; } }
      }
      // đoạn chạy thẳng theo phương nhìn: ký hiệu ống đâm vào mặt giấy
      for (let i = 0; i + 1 < pts.length; i++) if (Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) < 1 && Math.hypot(o.pts[i + 1][0] - o.pts[i][0], o.pts[i + 1][1] - o.pts[i][1]) > 0.01) g += `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="4" fill="#fff" stroke="${col}" stroke-width="1.5"/><circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="1.4" fill="${col}"/>`;
      g += `</g>`;
      // ghi chiều dài ống đứng
      if (pl.layers.labels) for (let i = 0; i + 1 < o.pts.length; i++) {
        let j = i; while (j + 1 < o.pts.length && Math.hypot(o.pts[j + 1][0] - o.pts[j][0], o.pts[j + 1][1] - o.pts[j][1]) < 0.01) j++;
        if (j > i) {
          const dz = (+o.pts[j][2] || 0) - (+o.pts[i][2] || 0);
          if (Math.abs(dz) > 2.5) { const xm = pts[i][0], ym = (pts[i][1] + pts[j][1]) / 2, nm = (PIPE[o.type] || {}).name || ''; g += `<text transform="translate(${(xm - 7).toFixed(1)} ${ym.toFixed(1)}) rotate(-90)" text-anchor="middle" class="et">${esc(nm.replace(/^Ống\s*/, ''))} · cao ${fm(Math.abs(dz), 1)} m</text>`; }
          i = j - 1;
        }
      }
    } else if (ob.k === 'item') {
      if (!pl.layers.items) continue;
      const it = o, Xi = X(U(it.x, it.y)), Yi = Y(+it.z || 0), sl = isSel('item', it.id);
      if (it.kind === 'emitter') {
        const r = emR.get(it.id), sp = C.EMITTERS[it.em] || {}, colr = r ? ST[r.st] : '#9aa7b2';
        let fan = '';
        if (r && r.st !== 'off' && /spray|rotor|impact|mist/.test(sp.pat || '') && r.r > 0) { const rr = Math.min(r.r, 6) * s, up = Math.min(0.5, r.r * 0.15) * s, dn = Math.min(0.5, (+it.z || 0) * 0.5) * s; fan = `<path d="M${Xi} ${Yi}q${rr * 0.5} ${-up} ${rr} ${dn}M${Xi} ${Yi}q${-rr * 0.5} ${-up} ${-rr} ${dn}" fill="none" stroke="rgba(56,152,236,.55)" stroke-width="1.2" stroke-dasharray="3 3"/>`; }
        g += `<g data-t="item" data-id="${it.id}" class="eit${sl ? ' sel' : ''}">${fan}${ex ? '' : `<circle cx="${Xi}" cy="${Yi}" r="9" fill="transparent"/>`}<circle cx="${Xi}" cy="${Yi}" r="${sp.inline ? 3 : 5}" fill="${colr}" stroke="${sl ? 'var(--acc)' : '#fff'}" stroke-width="${sl ? 3 : 1.2}"/></g>`;
      } else {
        const tank = it.kind === 'source' && (it.src === 'roof' || it.src === 'ground');
        g += `<g data-t="item" data-id="${it.id}" class="eit${sl ? ' sel' : ''}">${tank ? tankSil(it, Xi, Yi, s) : ''}${ex ? '' : `<circle cx="${Xi}" cy="${Yi}" r="14" fill="transparent"/>`}${tank ? '' : `<g transform="translate(${Xi.toFixed(1)} ${Yi.toFixed(1)})">${pl.icon(it.kind, it)}</g>`}${sl ? `<circle cx="${Xi}" cy="${Yi}" r="15" fill="none" stroke="var(--acc)" stroke-width="2"/>` : ''}`;
        if (pl.layers.labels && ['source', 'pump', 'timer', 'valve'].includes(it.kind)) g += `<text x="${Xi + 16}" y="${Yi - 6}" class="et${it.kind === 'source' || it.kind === 'pump' ? ' b' : ''}">${esc(it.label || (it.kind === 'valve' ? 'Van khu ' + (it.zone || 1) : it.kind === 'pump' ? (C.PUMPS[it.pump] || {}).name || 'Bơm' : it.kind === 'source' ? (C.SOURCES[it.src] || {}).name || 'Nguồn' : (C.TIMERS[it.timer] || {}).brand || 'Hẹn giờ'))}</text>`;
        if (tank) { const wl = N.waterLevel(it); g += `<path d="M${Xi - 30} ${Y(wl)}h60" stroke="#1e7fe0" stroke-width="1.2" stroke-dasharray="4 2"/><text x="${Xi + 32}" y="${Y(wl) + 4}" class="et">mực nước ${wl >= 0 ? '+' : ''}${fm(wl, 2)}</text>`; }
        g += `</g>`;
      }
    }
  }
  // cột áp còn lại: mỗi tầng một vạch ở béc áp thấp nhất
  if (opt.head && R && R.ok) {
    const seen = new Set();
    for (const r of byLevel(R)) {
      const on = r.em.filter(e => e.st !== 'off' && far(DEP(e.it.x, e.it.y))); if (!on.length) continue;
      const e = on.reduce((m, x) => x.Pe < m.Pe ? x : m, on[0]), u = U(e.it.x, e.it.y), z = +e.it.z || 0, k = Math.round(X(u) / 30) + ':' + Math.round(Y(z) / 30);
      if (seen.has(k)) continue; seen.add(k);
      const Hh = Math.max(0, e.Pe) * s, x = X(u) + 10;
      g += `<path d="M${x} ${Y(z)}V${Y(z) - Hh}" class="head"/><path d="M${x - 5} ${Y(z) - Hh}h10" class="headcap"/><text x="${x + 8}" y="${Y(z) - Math.min(Hh, 60) / 2}" class="et">${esc(r.l.name)}: cột áp ${fm(e.Pe, 1)} m (${fm(e.Pe / BAR, 2)} bar)</text>`;
    }
    const on = R.emitters.filter(e => e.st !== 'off');
    const root = R.comps && R.comps[R.main] && R.comps[R.main].rootItem;
    if (on.length && root) {
      const top = on.reduce((m, e) => (+e.it.z || 0) > (+m.it.z || 0) ? e : m, on[0]);
      const zr = +root.z || 0, zt = +top.it.z || 0, xa = X(eu1 + 0.9);
      g += `<path d="M${xa} ${Y(zr)}V${Y(zt)}M${xa - 5} ${Y(zr)}h10M${xa - 5} ${Y(zt)}h10" class="dimz"/><text transform="translate(${xa + 14} ${(Y(zr) + Y(zt)) / 2}) rotate(-90)" text-anchor="middle" class="et b">Chênh cao ${fm(Math.abs(zt - zr), 2)} m = ${fm(Math.abs(zt - zr) / BAR, 2)} bar ${zt > zr ? '(béc cao hơn nguồn: mất áp)' : '(nguồn cao hơn béc: được áp)'}</text>`;
      if (R.src && R.src.pump && R.Hroot) { const yP = Y(zr + R.Hroot); g += `<path d="M${xa + 34} ${Y(zr)}V${yP}" class="headp"/><text transform="translate(${xa + 48} ${Y(zr) - 8}) rotate(-90)" class="et">Cột áp sau bơm ${fm(R.Hroot, 1)} m (${fm(R.Hroot / BAR, 2)} bar)</text>`; }
    }
  }
  if (ex) return g;
  // tay nắm đỉnh ống đang chọn
  const sel = pl.sel;
  if (sel && sel.t === 'pipe' && !pl.multi.length) { const o = pl.find(sel); if (o) o.pts.forEach((v, i) => { const x = X(U(v[0], v[1])), y = Y(+v[2] || 0); g += `<rect data-t="vx" data-id="${o.id}" data-vi="${i}" x="${x - 4.5}" y="${y - 4.5}" width="9" height="9" class="hdl${sel.vi === i ? ' on' : ''}"/>`; }); }
  // con trỏ từ mặt bằng
  if (hoverP && hoverP.x != null) { const x = X(U(hoverP.x, hoverP.y)); g += `<path d="M${x} 0V${H}" class="hovl"/><text x="${x + 5}" y="14" class="et" style="fill:#7d4fd8">${D().axis === 'y' ? 'x' : 'y'} = ${fm(D().axis === 'y' ? hoverP.x : hoverP.y, 2)}</text>`; }
  if (drag && drag.band) { const a = drag.band.a, b = drag.band.b; g += `<rect x="${Math.min(X(a[0]), X(b[0]))}" y="${Math.min(Y(a[1]), Y(b[1]))}" width="${Math.abs(X(b[0]) - X(a[0]))}" height="${Math.abs(Y(b[1]) - Y(a[1]))}" class="band${b[0] < a[0] ? ' cross' : ''}"/>`; }
  if (pp && pp.seg) g += `<path d="M${X(pp.seg[0][0])} ${Y(pp.seg[0][1])}L${X(pp.seg[1][0])} ${Y(pp.seg[1][1])}" class="ppedge"/>`;
  if (mv) g += `<path d="M${X(mv.base[0])} ${Y(mv.base[1])}L${X(mv.cur[0])} ${Y(mv.cur[1])}" class="mvline"/>`;
  if (draft && draft.pts.length) { const pts = draft.pts.map(p => [X(U(p[0], p[1])), Y(p[2])]); if (snapR) pts.push([X(snapR.p[0]), Y(snapR.p[1])]); g += `<polyline points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" class="draft"/>`; }
  if (snapR && (pl.tool !== 'select' || (drag && (drag.move || drag.vx)))) {
    const x = X(snapR.p[0]), y = Y(snapR.p[1]), col = snapR.col;
    for (const gd of snapR.guides) g += `<path d="M${X(gd.a[0])} ${Y(gd.a[1])}L${X(gd.b[0])} ${Y(gd.b[1])}" stroke="${gd.col}" stroke-width="1.4" ${gd.dash ? 'stroke-dasharray="2 4"' : ''} fill="none"/>`;
    const k0 = snapR.kind || '';
    const sh = k0 === 'lưới' || !k0 ? `<path d="M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}" stroke="${col}" stroke-width="1.5"/>` : /^trên/.test(k0) ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="none" stroke="${col}" stroke-width="2"/>` : /trục|thẳng hàng/.test(k0) && !snapR.ref ? `<circle cx="${x}" cy="${y}" r="3.5" fill="${col}"/>` : `<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${col}" stroke-width="2.2"/>`;
    let lab = (k0 ? k0 + ' · ' : '') + `z ${fm(snapR.p[1], 2)} m`;
    if (draft && draft.pts.length) { const l = draft.pts[draft.pts.length - 1]; lab += ` · dài ${fm(Math.hypot(snapR.p[0] - U(l[0], l[1]), snapR.p[1] - l[2]), 2)} m`; }
    if (mv) lab += ` · dời ${fm(Math.hypot(mv.cur[0] - mv.base[0], mv.cur[1] - mv.base[1]), 2)} m`;
    if (drag && drag.move && drag.base) lab += ` · dời ${fm(Math.hypot(snapR.p[0] - drag.base[0], snapR.p[1] - drag.base[1]), 2)} m`;
    g += sh + `<text x="${x + 9}" y="${y - 8}" class="et" style="fill:${col}">${esc(lab)}</text>`;
  }
  if (pp && pp.on) g += `<text x="${X(cursor[0]) + 10}" y="${Y(cursor[1]) + 18}" class="et">kéo ${fm(pp.dz || 0, 2)} m</text>`;
  if (!ex && pl.layers.flow && pl.flowSegs) g += pl.flowSVG(pl.flowSegs().filter(f => far(DEP(f.a[0], f.a[1])) || far(DEP(f.b[0], f.b[1]))), p => [X(U(p[0], p[1])), Y(p[2])]);
  svg.innerHTML = g;
  const tag = $('#elTag'); if (tag) tag.textContent = `${D().name}${opt.cut ? ` · cắt tại ${D().axis} = ${fm(depth(), 2)} m` : ''}`;
  return g;
}
function queue() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; render(); }); }
function status() {
  if (!stat) return;
  const t = P().tool, nm = { select: 'Chọn / kéo đổi cao độ, kéo sàn tầng', pan: 'Kéo màn hình', move: 'Dời theo phương ngang/đứng', push: 'Kéo đẩy: đỉnh/chân tường, mặt vùng, sàn tầng', pipe: 'Vẽ ống (nhấp đúp/Enter kết thúc)', emitter: 'Đặt béc đúng cao độ', device: 'Đặt thiết bị', plant: 'Đặt cây lên sàn' }[t] || 'Công cụ này dùng trên mặt bằng';
  stat.textContent = `${D().axis === 'y' ? 'x' : 'y'} ${fm(realU(cursor[0]), 2)} · z ${fm(cursor[1], 2)} m · ${nm}${['pipe', 'emitter', 'device', 'plant'].includes(t) ? ` · độ sâu ${D().axis} = ${fm(draft ? draft.dep : defDep(), 2)} m` : ''}${snapR && snapR.kind ? ' · bắt: ' + snapR.kind : ''}`;
}

/* ---------- Chuột ---------- */
const ptrs = new Map();
let pinch = null, moved = false;
function keyPt(s0, w) {
  const o = P().find(s0); if (!o) return w;
  if (o.x != null && o.y != null) return [U(o.x, o.y), +o.z || 0];
  if (s0.t === 'pipe') { let bi = 0, bd = Infinity; o.pts.forEach((v, i) => { const dd = Math.hypot(U(v[0], v[1]) - w[0], (+v[2] || 0) - w[1]); if (dd < bd) { bd = dd; bi = i; } }); const v = o.pts[bi]; return [U(v[0], v[1]), +v[2] || 0]; }
  if (s0.t === 'wall' || s0.t === 'area') return [w[0], +o.z || 0];
  return w;
}
// kéo một tầng: sàn và mọi thứ trên tầng đó cùng lên xuống
function levelMover(id) {
  const d = P().doc, L = levels(), i = L.findIndex(l => l.id === id); if (i < 0) return null;
  const lo = L[i].z - 0.3, hi = i + 1 < L.length ? L[i + 1].z - 0.3 : Infinity, on = z => (+z || 0) >= lo && (+z || 0) < hi;
  const lv = d.levels.find(l => l.id === id), z0 = lv.z, list = [];
  for (const k of ['walls', 'areas', 'plants', 'items']) for (const o of d[k]) if (on(o.z)) list.push([o, +o.z || 0]);
  const vs = []; for (const p of d.pipes) for (const v of p.pts) if (on(v[2])) vs.push([v, +v[2] || 0]);
  return { apply(dz) { lv.z = R3(z0 + dz); for (const [o, z] of list) o.z = R3(z + dz); for (const [v, z] of vs) v[2] = R3(z + dz); }, n: list.length + vs.length, name: lv.name };
}
function pushHit(w) {
  const d = P().doc, tol = 9 / view.s; let best = null;
  const try1 = (z, a, b, tg) => { const dz = Math.abs(w[1] - z); if (dz < tol && w[0] >= Math.min(a, b) - tol && w[0] <= Math.max(a, b) + tol && (!best || dz < best.dz)) best = Object.assign({ dz, seg: [[a, z], [b, z]] }, tg); };
  for (const wl of d.walls) { if (!wl.pts.some(v => far(DEP(v[0], v[1])))) continue; const us = wl.pts.map(p => U(p[0], p[1])), a = Math.min(...us), b = Math.max(...us), z0 = +wl.z || 0, h = +wl.h || 2.8; try1(z0 + h, a, b, { kind: 'wtop', t: 'wall', id: wl.id }); try1(z0, a, b, { kind: 'wbot', t: 'wall', id: wl.id }); }
  for (const ar of d.areas) { const us = ar.pts.map(p => U(p[0], p[1])); try1(ar.z != null ? +ar.z : 0, Math.min(...us), Math.max(...us), { kind: 'area', t: 'area', id: ar.id }); }
  const [eu0, , eu1] = extent();
  for (const l of levels()) try1(l.z, eu0 - 2, eu1 + 2, { kind: 'lvl', id: l.id });
  return best;
}
function pushApply(Q, dz) {
  if (Q.kind === 'lvl') { Q.lm.apply(dz); P().syncMem(); return; }
  const o = P().find({ t: Q.t, id: Q.id }); if (!o) return;
  if (Q.kind === 'wtop') o.h = Math.max(0.1, R3(Q.g.h + dz));
  if (Q.kind === 'wbot') { const h = Q.g.h - dz; if (h > 0.1) { o.z = R3(Q.g.z + dz); o.h = R3(h); } }
  if (Q.kind === 'area') { o.z = R3(Q.g.z + dz); if (o.lv) o.dz = R3(Q.g.dz + dz); }
}
function pushStart(Q, w) {
  const pl = P(); pl.snapshot(); Q.before = pl.undoTop; Q.on = true; Q.start = w[1]; Q.dz = 0;
  if (Q.kind === 'lvl') Q.lm = levelMover(Q.id);
  else { const o = pl.find({ t: Q.t, id: Q.id }); Q.g = { h: +o.h || 2.8, z: +o.z || 0, dz: +o.dz || 0 }; }
  pp = Q;
}
function finish() {
  if (!draft) return;
  const pts = draft.pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-4);
  draft = null;
  if (pts.length >= 2) { const pl = P(); pl.snapshot(); pl.addPipe(pts, pl.opt.pipe); pl.changed(); pl.toast('Đã vẽ ống trên mặt đứng · mặt bằng và 3D cập nhật theo'); }
  else render();
}
function addPt(sp) {
  if (!draft) draft = { pts: [], dep: sp.ref ? DEP(sp.ref.x, sp.ref.y) : defDep() };
  const p = to3(sp, draft.dep), l = draft.pts[draft.pts.length - 1];
  if (!l || Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) > 1e-4) draft.pts.push(p);
  render(); status();
}
function endMove(L) {
  if (!mv) return;
  const pl = P(); let du = mv.cur[0] - mv.base[0], dz = mv.cur[1] - mv.base[1], n = Math.hypot(du, dz);
  if (L != null) { if (n < 1e-9) { du = L; dz = 0; } else { du *= L / n; dz *= L / n; } mv.m.apply(d3(du, dz)); n = Math.abs(L); }
  if (n > 1e-9) { const v = d3(du, dz), nn = Math.hypot(...v); pl.setLastOp({ kind: mv.copy ? 'copy' : 'move', before: mv.before, list: mv.copy ? mv.orig : mv.list, dir: v.map(c => c / nn), L: nn }); elLast = null; }
  mv = null; pl.changed();
}
const lastPt = () => { const l = draft && draft.pts[draft.pts.length - 1]; return l ? [U(l[0], l[1]), l[2]] : null; };
svg.addEventListener('pointerdown', e => {
  if (window.TuoiDesign) window.TuoiDesign.active = 'elev';
  svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: view.s, tx: view.tx, ty: view.ty, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; drag = null; return; }
  const pl = P(), w = toW(e), tool = pl.tool; cursor = w;
  if (e.button === 1 || tool === 'pan' || (e.button === 2 && !draft && !mv)) { drag = { pan: true, x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }; return; }
  if (e.button === 2) { if (mv) { pl.restore(mv.before); pl.undoPop(); mv = null; render(); } else finish(); return; }
  const t = e.target.closest('[data-t]');
  if (tool === 'select') {
    if (t && t.dataset.t === 'vx') { const o = pl.find({ t: 'pipe', id: t.dataset.id }), vi = +t.dataset.vi; pl.sel.vi = vi; pl.snapshot(); const v = o.pts[vi]; drag = { vx: true, m: pl.mover([{ t: 'pipe', id: o.id }], { vertex: { pid: o.id, vi } }), base: [U(v[0], v[1]), +v[2] || 0], v0: [v[0], v[1], +v[2] || 0], before: pl.undoTop, pid: o.id, vi }; return; }
    if (t && t.dataset.t === 'lvl') { const Q = { kind: 'lvl', id: t.dataset.id }; pushStart(Q, w); drag = { push: true }; pl.toast(`Kéo ${Q.lm.name} lên/xuống: sàn, ống, béc, cây trên tầng đi theo · gõ số + Enter để nhập chính xác`); return; }
    if (t && t.dataset.id) {
      const s0 = { t: t.dataset.t, id: t.dataset.id };
      if (e.shiftKey || e.ctrlKey || e.metaKey) { const L = pl.selList(), i = L.findIndex(x => x.t === s0.t && x.id === s0.id); if (i >= 0) { L.splice(i, 1); pl.setSel(L); } else pl.setSel([s0], true); return; }
      if (!pl.isSel(s0.t, s0.id)) pl.setSel([s0]);
      const list = pl.selList(); pl.snapshot();
      drag = { move: true, base: keyPt(s0, w), m: pl.mover(list), list, before: pl.undoTop };
      return;
    }
    drag = { band: { a: w, b: w }, add: e.shiftKey || e.ctrlKey || e.metaKey }; return;
  }
  if (tool === 'move') {
    if (!mv) {
      if (t && t.dataset.id && t.dataset.t !== 'lvl' && t.dataset.t !== 'vx' && !pl.isSel(t.dataset.t, t.dataset.id)) pl.setSel([{ t: t.dataset.t, id: t.dataset.id }]);
      let list = pl.selList(); if (!list.length) { pl.toast('Chọn đối tượng cần dời trước'); return; }
      const base = esnap(w).p; pl.snapshot(); const before = pl.undoTop, copy = pl.opt.copy || e.ctrlKey || e.altKey, orig = list.slice();
      if (copy) { list = pl.copyObjs(list, [0, 0, 0]); pl.setSel(list); }
      mv = { base, cur: base, list, orig, m: pl.mover(list, { noFollow: copy }), before, copy }; render(); return;
    }
    endMove(); return;
  }
  if (tool === 'push') { const Q = pushHit(w); if (!Q) { pl.toast('Đưa chuột tới đỉnh/chân tường, mặt vùng hoặc sàn tầng'); return; } pushStart(Q, w); drag = { push: true }; return; }
  const sp = esnap(w, lastPt()); snapR = sp;
  if (tool === 'pipe') {
    const now = performance.now(), dbl = draft && lastDown && now - lastDown.t < 420 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < 7;
    lastDown = { t: now, x: e.clientX, y: e.clientY };
    if (dbl) { lastDown = null; finish(); return; }
    addPt(sp); return;
  }
  if (tool === 'emitter' || tool === 'device' || tool === 'plant') {
    const p = to3(sp, defDep()), on = !!(sp.ref && sp.ref.on);
    if (tool === 'plant') p[2] = R3(floorBelow(p[2]));
    pl.placeAt(tool, p, on ? { kind: 'trên ống', z: p[2] } : null, { abs: true, split: on });
    return;
  }
  if (tool === 'deco') { const p = to3(sp, defDep()); pl.placeDeco(pl.opt.deco || 'treeShade', p[0], p[1], R3(floorBelow(p[2]))); return; }
  pl.toast('Công cụ này dùng trên khung mặt bằng; ở mặt đứng dùng Chọn, Dời, Kéo đẩy, Ống, Béc, Thiết bị, Cây');
});
svg.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = svg.getBoundingClientRect();
    const ns = Math.max(5, Math.min(400, pinch.s * dd / pinch.d)), cx = pinch.c[0] - r.left, cy = pinch.c[1] - r.top;
    view.s = ns; view.tx = cx - (cx - pinch.tx) * ns / pinch.s + (c[0] - pinch.c[0]); view.ty = cy - (cy - pinch.ty) * ns / pinch.s + (c[1] - pinch.c[1]); render(); return;
  }
  const pl = P(), w = toW(e); cursor = w;
  if (drag && drag.pan) { view.tx = drag.tx + e.clientX - drag.x; view.ty = drag.ty + e.clientY - drag.y; render(); return; }
  if (drag && drag.band) { drag.band.b = w; render(); return; }
  if (drag && drag.push && pp) { const dz = Math.round((w[1] - pp.start) / 0.05) * 0.05; pp.dz = dz; pushApply(pp, dz); moved = true; pl.render(); render(); return; }
  if (drag && drag.vx) {
    const sp = esnap(w, null, { ex: drag.m.ex }); snapR = sp;
    // bắt vào điểm thật (đỉnh ống, thiết bị) thì nối đúng vào đó cả 3 trục
    const dv = sp.ref ? [R3(sp.ref.x - drag.v0[0]), R3(sp.ref.y - drag.v0[1]), R3(sp.ref.z - drag.v0[2])] : d3(sp.p[0] - drag.base[0], sp.p[1] - drag.base[1]);
    drag.dv = dv; drag.m.apply(dv); moved = true; pl.render(); render(); status(); return;
  }
  if (drag && drag.move) {
    const sp = esnap(w, drag.base, { ex: drag.m.ex }); snapR = sp;
    drag.d = [sp.p[0] - drag.base[0], sp.p[1] - drag.base[1]];
    if (Math.hypot(...drag.d) > 1e-6) moved = true;
    drag.m.apply(d3(drag.d[0], drag.d[1])); pl.render(); render(); status(); return;
  }
  if (mv) { const sp = esnap(w, mv.base, { ex: mv.m.ex }); snapR = sp; mv.cur = sp.p; mv.m.apply(d3(sp.p[0] - mv.base[0], sp.p[1] - mv.base[1])); pl.render(); render(); status(); return; }
  if (pl.tool === 'push') { pp = pushHit(w); snapR = null; }
  else snapR = pl.tool === 'select' || pl.tool === 'pan' ? null : esnap(w, lastPt());
  render(); status();
  // dẫn đường sang mặt bằng
  const ref = snapR && snapR.ref;
  pl.hover = { src: 'elev', axis: D().axis, u: realU(snapR ? snapR.p[0] : w[0]), z: snapR ? snapR.p[1] : w[1], p: ref ? [ref.x, ref.y] : null };
});
svg.addEventListener('pointerleave', () => { const pl = P(); if (pl && !drag) pl.hover = null; });
svg.addEventListener('pointerup', e => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
  const pl = P();
  if (drag && drag.band) {
    const a = drag.band.a, b = drag.band.b, cross = b[0] < a[0];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) * view.s < 4) { if (!drag.add) pl.setSel([]); drag = null; return; }
    const u0 = Math.min(a[0], b[0]), u1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
    const inB = (u, z) => u >= u0 && u <= u1 && z >= z0 && z <= z1, d = pl.doc, L = [];
    for (const it of d.items) if (far(DEP(it.x, it.y)) && inB(U(it.x, it.y), +it.z || 0)) L.push({ t: 'item', id: it.id });
    for (const c of d.plants) if (far(DEP(c.x, c.y)) && inB(U(c.x, c.y), +c.z || 0)) L.push({ t: 'plant', id: c.id });
    for (const c of d.deco || []) if (!c.lock && far(DEP(c.x, c.y)) && inB(U(c.x, c.y), +c.z || 0)) L.push({ t: 'deco', id: c.id });
    for (const p of d.pipes) { const q = p.pts.map(v => inB(U(v[0], v[1]), +v[2] || 0)); if (cross ? q.some(Boolean) : q.every(Boolean)) L.push({ t: 'pipe', id: p.id }); }
    pl.setSel(L, drag.add); if (L.length > 1) pl.toast(`Đã chọn ${L.length} đối tượng trên mặt đứng`);
    drag = null; return;
  }
  if (drag && drag.push && pp) {
    if (moved && Math.abs(pp.dz || 0) > 1e-9) {
      const Q = pp, sign = Math.sign(pp.dz);
      elLast = { redo(L) { pl.restore(Q.before); const Q2 = { kind: Q.kind, t: Q.t, id: Q.id }; pushStart(Q2, [0, 0]); pl.undoPop(); pushApply(Q2, L * sign); pp = null; pl.changed(); } };
      pl.setLastOp(null); pl.changed();
    } else pl.undoPop();
    pp = null; drag = null; moved = false; return;
  }
  if (drag && (drag.move || drag.vx)) {
    if (moved) {
      const v = drag.move ? d3(...(drag.d || [0, 0])) : drag.dv || [0, 0, 0], n = Math.hypot(...v);
      if (n > 1e-9) { pl.setLastOp({ kind: 'move', before: drag.before, list: drag.list || [{ t: 'pipe', id: drag.pid }], vertex: drag.vx ? { pid: drag.pid, vi: drag.vi } : null, dir: v.map(c => c / n), L: n }); elLast = null; }
      if (drag.move) for (const s0 of pl.selList()) { const o = pl.find(s0); if (s0.t === 'item' && o && o.kind !== 'emitter') pl.splitPipeAt([o.x, o.y, +o.z || 0]); }
      pl.changed();
    } else pl.undoPop();
  }
  drag = null; snapR = null;
});
svg.addEventListener('dblclick', e => { if (draft) { e.preventDefault(); finish(); } });
svg.addEventListener('contextmenu', e => e.preventDefault());
svg.addEventListener('wheel', e => {
  e.preventDefault();
  const r = svg.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, f = Math.exp(-e.deltaY * 0.0015), ns = Math.max(5, Math.min(400, view.s * f));
  view.tx = cx - (cx - view.tx) * ns / view.s; view.ty = cy - (cy - view.ty) * ns / view.s; view.s = ns; render();
}, { passive: false });

/* ---------- Bàn phím, ô kích thước ---------- */
function key(e) {
  if (e.key === 'Enter' && draft) { finish(); return true; }
  if (e.key === 'Escape') { if (draft) { draft = null; render(); return true; } if (mv) { const pl = P(); pl.restore(mv.before); pl.undoPop(); mv = null; render(); return true; } }
  if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) { fit(); return true; }
  return false;
}
// ô kích thước: chiều dài theo hướng con trỏ, "du;dz", khoảng dời, hoặc kéo đẩy chính xác
function vcb(t0) {
  const pl = P(), t = String(t0 || '').trim().toLowerCase();
  if (/^(?:[x*]\s*\d+|\d+\s*[x*]|\/\s*\d+)$/.test(t)) return pl.applyVCB(t);
  const nums = t.replace(/,/g, '.').split(/;/).map(parseFloat).filter(Number.isFinite);
  if (!nums.length) return false;
  if (mv) { endMove(Math.abs(nums[0])); return true; }
  if (draft && draft.pts.length) {
    const l = draft.pts[draft.pts.length - 1], lu = U(l[0], l[1]), cur = snapR ? snapR.p : cursor;
    let du, dz;
    if (nums.length >= 2) { du = nums[0]; dz = nums[1]; }
    else { du = cur[0] - lu; dz = cur[1] - l[2]; const n = Math.hypot(du, dz); if (n < 1e-9) { du = 0; dz = 1; } else { du /= n; dz /= n; } du *= nums[0]; dz *= nums[0]; }
    const xy = D().inv(lu + du, DEP(l[0], l[1]));
    draft.pts.push([R3(xy[0]), R3(xy[1]), R3(l[2] + dz)]); render(); return true;
  }
  if (elLast && !pl.lastOp) { elLast.redo(Math.abs(nums[0])); pl.toast(`Kéo đẩy chính xác ${fm(Math.abs(nums[0]), 2)} m`); return true; }
  return pl.applyVCB(t);
}

/* ---------- Bảng "Tầng" bên phải ---------- */
function sideHTML() {
  const pl = P(), R = pl.R, L = levels();
  let h = `<h3>Tầng công trình</h3>`;
  h += L.length ? `<table class="mini lvtab"><tr><th>Tên</th><th>Cao độ (m)</th><th></th></tr>${L.map(l => `<tr><td><input data-lv="${l.id}" data-k="name" value="${esc(l.name)}"></td><td><input data-lv="${l.id}" data-k="z" type="number" step="0.05" value="${l.z}"></td><td><button type="button" data-ecmd="dellv" data-id="${l.id}" aria-label="Xóa tầng">×</button></td></tr>`).join('')}</table>` : '<p class="hint">Chưa khai báo tầng. Thêm tầng hoặc dùng “Dựng nhanh nhà nhiều tầng”.</p>';
  h += `<div class="g"><label class="f"><span>Số tầng</span><input id="elN" type="number" min="1" max="30" value="${Math.max(1, L.length - 1) || 4}"></label><label class="f u"><span>Cao mỗi tầng</span><input id="elFh" type="number" step="0.1" value="${L.length > 1 ? +(L[1].z - L[0].z).toFixed(2) : 3.4}"><em>m</em></label></div><div class="btns"><button type="button" data-ecmd="even">Chia tầng đều</button><button type="button" data-ecmd="addlv">Thêm một tầng</button></div><p class="hint">Trên mặt đứng: kéo đường sàn tầng để nâng/hạ cả tầng (ống, béc, cây đi theo); Kéo đẩy (U) đổi chiều cao tường; kéo béc, thiết bị để đổi cao độ; gõ số + Enter để nhập chính xác.</p>`;
  h += `<label class="c"><input type="checkbox" data-ef="head"${opt.head ? ' checked' : ''}> Hiện cột áp còn lại theo tầng</label>`;
  if (R && R.ok) {
    const rows = byLevel(R).filter(r => r.em.length);
    if (rows.length) {
      h += `<h3>Áp lực theo tầng</h3><table class="mini"><tr><th>Tầng</th><th>Béc</th><th>Áp thấp–cao (bar)</th><th>Tình trạng</th></tr>`;
      for (const r of rows) {
        const on = r.em.filter(e => e.st !== 'off');
        if (!on.length) { h += `<tr><td>${esc(r.l.name)}</td><td>${r.em.length}</td><td>–</td><td>khu đang tắt</td></tr>`; continue; }
        const lo = Math.min(...on.map(e => e.Pe)) / BAR, hi = Math.max(...on.map(e => e.Pe)) / BAR, bad = on.filter(e => e.st !== 'ok');
        const st = !bad.length ? '<b class="ok">đủ áp</b>' : bad.some(e => e.st === 'high') ? '<b class="wa">quá áp → van giảm áp</b>' : '<b class="ba">thiếu áp → bơm/bồn cao hơn, ống to hơn</b>';
        h += `<tr><td>${esc(r.l.name)}</td><td>${on.length}</td><td>${fm(lo, 2)}–${fm(hi, 2)}</td><td>${st}</td></tr>`;
      }
      h += `</table>`;
    }
  }
  h += `<h3>Dựng nhanh</h3><div class="btns"><button type="button" class="pri" data-ecmd="wiz">Dựng nhanh nhà nhiều tầng…</button></div><p class="hint">Nguồn: bể + bơm tầng trệt, nước máy + bơm, bồn mái, thủy cục trực tiếp, hoặc vòi nước từng tầng (thủy cục → bể ngầm → bơm → bồn mái → vòi).</p>`;
  return h;
}
function sideClick(e) { const b = e.target.closest('[data-ecmd]'); if (!b) return false; cmd(b.dataset.ecmd, b); return true; }
function sideInput(e) {
  const t = e.target, pl = P();
  if (t.dataset.lv) { const id = t.dataset.lv, k = t.dataset.k, v = k === 'z' ? +t.value : t.value; if (k === 'z' && !Number.isFinite(v)) return true; if (k === 'z') { pl.edit(d => { const l = d.levels.find(x => x.id === id); const lm = levelMover(id); if (l && lm) { lm.apply(v - l.z); pl.syncMem(); } }); return true; } pl.edit(d => { const l = d.levels.find(x => x.id === id); if (l) l[k] = v; }, { noCalc: true }); return true; }
  if (t.dataset.ef === 'head') { opt.head = t.checked; render(); return true; }
  return false;
}
function cmd(k, b) {
  const pl = P();
  if (k === 'dellv') pl.edit(d => { d.levels = d.levels.filter(l => l.id !== b.dataset.id); });
  if (k === 'addlv') pl.edit(d => { const L = d.levels.slice().sort((x, y) => x.z - y.z), fh = +($('#elFh') || {}).value || 3.4, z = L.length ? L[L.length - 1].z + fh : 0; d.levels.push({ id: pl.nid('lv'), name: L.length ? `Lầu ${L.length}` : 'Tầng trệt', z: +z.toFixed(3) }); });
  if (k === 'even') { const n = Math.max(1, Math.min(30, +($('#elN') || {}).value || 4)), fh = +($('#elFh') || {}).value || 3.4; pl.edit(d => { d.levels = []; for (let i = 0; i <= n; i++) d.levels.push({ id: pl.nid('lv'), name: i === 0 ? 'Tầng trệt' : i === n ? 'Sân thượng' : `Lầu ${i}`, z: +(i * fh).toFixed(3) }); }); }
  if (k === 'wiz') openWiz();
  if (k === 'wizGo') runWiz();
  if (k === 'wizX') $('#elWiz').close();
}
document.addEventListener('click', e => {
  const b = e.target.closest('#elWiz [data-ecmd], [data-dcmd="wiz"]'); if (!b) return;
  if (b.dataset.dcmd === 'wiz') openWiz(); else cmd(b.dataset.ecmd, b);
});

/* ---------- Dựng nhanh nhà nhiều tầng ---------- */
function openWiz() {
  const Df = Object.assign({}, B.DEF, (P().doc.build || {}));
  const pumpOpt = `<option value="auto" selected>Tự chọn theo cột áp</option>` + Object.entries(C.PUMPS).filter(([, p]) => !p.sub).map(([k, p]) => `<option value="${k}">${esc(p.name)} · ${p.hmax} m</option>`).join('');
  $('#elWizBody').innerHTML = `<div class="g">
    <label class="f"><span>Tổng số tầng (trệt + lầu)</span><input name="floors" type="number" min="2" max="30" value="${Df.floors}"></label>
    <label class="f u"><span>Cao mỗi tầng</span><input name="fh" type="number" step="0.1" value="${Df.fh}"><em>m</em></label>
    <label class="f w2"><span>Ban công cần tưới ở tầng (0 = trệt; ví dụ 2,3,4)</span><input name="balc" value="${esc((Df.balc || []).join(', '))}"></label>
    <label class="f u"><span>Dài ban công</span><input name="bw" type="number" step="0.1" value="${Df.bw}"><em>m</em></label>
    <label class="f u"><span>Sâu ban công</span><input name="bd" type="number" step="0.1" value="${Df.bd}"><em>m</em></label>
    <label class="f"><span>Số chậu mỗi ban công</span><input name="pots" type="number" min="1" max="40" value="${Df.pots}"></label>
    <label class="f"><span>Loại cây trong chậu</span><select name="plant">${Object.values(PL.PLANTS).filter(p => p.pot).map(p => `<option value="${p.key}"${p.key === Df.plant ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label class="f"><span>Kiểu tưới</span><select name="emit"><option value="drip"${Df.emit === 'drip' ? ' selected' : ''}>Nhỏ giọt từng chậu</option><option value="mist"${Df.emit === 'mist' ? ' selected' : ''}>Phun sương treo</option><option value="both"${Df.emit === 'both' ? ' selected' : ''}>Nhỏ giọt + phun sương</option></select></label>
    <label class="f"><span>Béc nhỏ giọt</span><select name="em">${Object.entries(C.EMITTERS).filter(([, e]) => e.pat === 'drip' || e.pat === 'bubbler').map(([k, e]) => `<option value="${k}"${k === Df.em ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>
    <label class="f w2"><span>Nguồn nước</span><select name="src">${Object.entries(B.SRC).map(([k, t]) => `<option value="${k}"${Df.src === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
    <label class="f"><span>Máy bơm tưới</span><select name="pump">${pumpOpt}</select></label>
    <label class="f"><span>Ống đứng</span><select name="riser">${['pvc21', 'pvc27', 'pvc34', 'pe20', 'pe25', 'ppr20', 'ppr25'].filter(k => C.PIPES[k]).map(k => `<option value="${k}"${k === Df.riser ? ' selected' : ''}>${esc(C.PIPES[k].name)}</option>`).join('')}</select></label>
    <label class="f"><span>Mỗi ban công một khu (van điện từ)</span><select name="zones"><option value="1"${Df.zones ? ' selected' : ''}>Có</option><option value="0"${!Df.zones ? ' selected' : ''}>Không, van tay</option></select></label>
    <label class="f"><span>Van giảm áp nhánh nhỏ giọt</span><select name="prv"><option value="1"${Df.prv ? ' selected' : ''}>Có (1,8 bar)</option><option value="0"${!Df.prv ? ' selected' : ''}>Không</option></select></label>
  </div><p class="hint">Bản vẽ hiện tại sẽ được thay (Hoàn tác để quay lại). “Vòi nước mỗi tầng” vẽ cả hệ cấp nước của nhà: thủy cục → đồng hồ → bể ngầm → bơm cấp → bồn mái → ống xuống → vòi từng tầng gắn timer vòi.</p>`;
  $('#elWiz').showModal();
}
function runWiz() {
  const f = $('#elWizBody'), v = n => f.querySelector(`[name="${n}"]`).value;
  const o = { floors: +v('floors'), fh: +v('fh'), balc: v('balc'), bw: +v('bw'), bd: +v('bd'), pots: +v('pots'), plant: v('plant'), emit: v('emit'), em: v('em'), src: v('src'), pump: v('pump'), riser: v('riser'), zones: v('zones') === '1', prv: v('prv') === '1' };
  const d = B.make(o);
  if (!d.items.some(i => i.kind === 'emitter')) { P().toast('Chưa chọn ban công nào trong số tầng đã nhập'); return; }
  $('#elWiz').close();
  opt.d = null;
  P().setDoc(d, `Đã dựng ${d.levels.length - 1} tầng, ${d.build.balc.length} ban công · ${B.SRC[o.src] || ''}`);
  if (window.TuoiDesign && !window.TuoiDesign.shows('elev')) window.TuoiDesign.layout('plan-elev');
  setTimeout(() => { fit(); P().fit(); }, 80);
}

/* ---------- Khởi động, liên kết ---------- */
const visible = () => !!(window.TuoiDesign && window.TuoiDesign.shows('elev') && document.querySelector('#tab-thiet-ke:not([hidden])'));
function show() { if (!visible()) return; if (!inited && svg.clientWidth) { inited = true; fit(); } else render(); status(); }
new ResizeObserver(() => { if (!svg.clientWidth) return; if (!inited) { inited = true; fit(); } else render(); }).observe(svg);
document.addEventListener('tab:show', () => setTimeout(show, 0));
document.addEventListener('design:layout', () => setTimeout(() => { show(); if (P()) P().render(); }, 0));
document.addEventListener('plan:calc', () => { if (visible()) render(); });
document.addEventListener('plan:flow', () => { if (visible()) render(); });
svg.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('text/tuoi-deco')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
svg.addEventListener('drop', e => { const k = e.dataTransfer.getData('text/tuoi-deco'); if (!k) return; e.preventDefault(); const w = toW(e), sp = esnap(w), p = to3(sp, defDep()); P().placeDeco(k, p[0], p[1], R3(floorBelow(p[2]))); });
document.addEventListener('plan:render', () => { if (visible()) queue(); });
document.addEventListener('plan:hover', e => { hoverP = e.detail; if (visible()) queue(); });
document.addEventListener('plan:tool', () => { draft = null; mv = null; pp = null; if (visible()) { render(); status(); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'elDir') { opt.dir = t.value; opt.d = null; if (inited) fit(); P().render(); }
  if (t.id === 'elCut') { opt.cut = t.checked; if (opt.cut && opt.d == null) { const [a, b] = depRange(); opt.d = (a + b) / 2; } render(); P().render(); P().toast(opt.cut ? 'Mặt cắt: kéo đường tím trên mặt bằng để đổi vị trí cắt; chỉ hiện phần phía sau đường cắt' : 'Hiện toàn bộ công trình'); }
});
// thẻ "Tầng" trong bảng bên phải
(window.TuoiSide = window.TuoiSide || []).push({ k: 'lv', t: 'Tầng', html: sideHTML, click: sideClick, input: sideInput });
window.TuoiElev = {
  svg: ex => render(ex), extent, byLevel: () => byLevel(P().R), levels, fit, key, vcb,
  get view() { return view; }, get dir() { return D().axis === 'y' ? 'x' : 'y'; }, get dirName() { return D().name; },
  plane: () => ({ axis: D().axis, d: depth(), sign: D().sign, name: D().name + (opt.cut ? ' · cắt' : ''), show: visible() }),
  setDepth(v) { opt.d = +(+v).toFixed(3); render(); }
};
}
