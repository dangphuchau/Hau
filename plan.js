/* Thẻ "Mặt bằng": trình vẽ kiểu CAD cho hệ thống tưới */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, BAR = M.BAR, SH = window.TuoiShape, PL = window.TuoiPlants;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const KEY = 'tuoi-mat-bang-v1';
let seq = 0;
const nid = p => p + Date.now().toString(36) + (seq++).toString(36);
const svg = $('#cad'), side = $('#cadSide'), stat = $('#cadStat');

/* ---------- Mẫu mặt bằng ---------- */
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
const poly = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
function along(pts, step, start, off, mk) {
  const out = []; let acc = 0, next = start;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    while (next <= acc + L + 1e-9) { const t = next - acc; out.push(mk(a[0] + ux * t - uy * off, a[1] + uy * t + ux * off, a[2] != null ? a[2] + (b[2] - a[2]) * t / L : null)); next += step; }
    acc += L;
  }
  return out;
}
const PLANT = (sp, x, y, z, o) => { const s = PL.PLANTS[sp] || PL.PLANTS.potM; return Object.assign({ id: nid('c'), sp, x: +x.toFixed(3), y: +y.toFixed(3), z, d: s.d, h: s.h, need: s.need, root: s.root }, o || {}); };
const E = (em, x, y, z, o) => Object.assign({ id: nid('e'), kind: 'emitter', em, x: +x.toFixed(3), y: +y.toFixed(3), z }, o || {});
const SAMPLES = {
  garden: { name: 'Sân vườn nhà phố 8 × 10 m, 3 khu', make() {
    const items = [
      { id: nid('s'), kind: 'source', src: 'ground', x: 7.5, y: 0.5, z: -1.6, water: 1.2, cap: 2000, label: 'Bể ngầm' },
      { id: nid('p'), kind: 'pump', pump: 'cen750', x: 7, y: 0.5, z: 0 },
      { id: nid('f'), kind: 'filter', model: 'filter34', x: 6.7, y: 0.5, z: 0 },
      { id: nid('g'), kind: 'gauge', model: 'gauge', x: 6.55, y: 0.5, z: 0 },
      { id: nid('k'), kind: 'tankP', model: 'tankP', x: 6.85, y: 0.5, z: 0 },
      { id: nid('k'), kind: 'psw', model: 'psw', x: 6.4, y: 0.5, z: 0 },
      { id: nid('q'), kind: 'prv', model: 'prv', set: 2, x: 1.2, y: 0.5, z: 0 },
      { id: nid('v'), kind: 'valve', model: 'sv24', zone: 1, x: 6.2, y: 0.75, z: 0 },
      { id: nid('v'), kind: 'valve', model: 'sv24', zone: 3, x: 5, y: 0.7, z: 0 },
      { id: nid('q'), kind: 'prv', model: 'prv', set: 1.5, x: 5, y: 0.9, z: 0 },
      { id: nid('v'), kind: 'valve', model: 'sv24', zone: 2, x: 1.6, y: 0.5, z: 0 },
      { id: nid('t'), kind: 'timer', timer: 'orbitBhyve', x: 5.6, y: 0.2, z: 1.4 },
      { id: nid('r'), kind: 'sensor', model: 'rain', x: 7.8, y: 0.2, z: 2.2 }
    ];
    const lawn = [[2, 4, 90, 45], [7.5, 4, 90, 135], [7.5, 9.5, 90, 225], [2, 9.5, 90, 315], [4.75, 4, 180, 90], [7.5, 6.75, 180, 180], [4.75, 9.5, 180, 270], [2, 6.75, 180, 0], [4.75, 6.75, 360, 0]];
    for (const [x, y, arc, rot] of lawn) items.push(E('popup', x, y, 0, { arc, rot }));
    for (let y = 1; y <= 9.2; y += 1) items.push(E('spray180', 0.75, y, 0.3, { rot: 0, arc: 180 }));
    const plants = [[3.3, 5.3, 'fruitY'], [6.2, 8.2, 'fruitY'], [7.4, 2.6, 'palm']].map(([x, y, sp]) => PLANT(sp, x, y, 0));
    for (let y = 1.5; y <= 9; y += 1.5) plants.push(PLANT('rose', 1.0, y, 0));
    const pipes = [
      { id: nid('l'), type: 'pvc27', pts: [[7, 0.5, 0], [1.6, 0.5, 0]], label: 'Ống chính PVC 27' },
      { id: nid('l'), type: 'pvc27', pts: [[6.2, 0.5, 0], [6.2, 0.95, 0], [7.7, 0.95, 0], [7.7, 9.6, -0.2], [1.85, 9.6, -0.2], [1.85, 3.85, -0.2], [7.3, 3.85, -0.2]], label: 'Ống PVC 27 âm đất quanh bãi cỏ' },
      { id: nid('l'), type: 'pvc21', pts: [[1.85, 6.75, -0.2], [4.75, 6.75, -0.2]] },
      { id: nid('l'), type: 'pe16', pts: [[1.6, 0.5, 0], [0.45, 0.5, 0], [0.45, 9.6, 0]] },
      { id: nid('l'), type: 'pe20', pts: [[5, 0.5, 0], [5, 1.05, 0]] },
      { id: nid('l'), type: 'pe16', pts: [[2.4, 1.05, 0], [6.6, 1.05, 0]] }
    ];
    for (const x of [2.4, 3.2, 4.0, 5.8, 6.6]) {
      pipes.push({ id: nid('l'), type: 'pe16', pts: [[x, 1.05, 0], [x, 3.2, 0]], label: 'Dây nhỏ giọt' });
      for (let y = 1.35; y <= 3.15; y += 0.3) items.push(E('line16', x, y, 0));
    }
    return {
      name: 'Sân vườn nhà phố', maxLink: 3,
      walls: [{ id: nid('w'), pts: [[0, 0], [8, 0]], t: 0.2, h: 3.5 }, { id: nid('w'), pts: [[8, 0], [8, 10], [0, 10], [0, 0]], t: 0.12, h: 1.8 }],
      areas: [
        { id: nid('a'), name: 'Bãi cỏ', plant: 'Bãi cỏ', need: 5, pts: poly(2, 4, 5.5, 5.5) },
        { id: nid('a'), name: 'Bồn hoa sát tường', plant: 'Bồn hoa', need: 4, pts: poly(0.15, 0.7, 1.1, 9.1) },
        { id: nid('a'), name: 'Luống rau', plant: 'Rau ăn lá', need: 5, pts: poly(2.1, 1.3, 4.8, 2) }
      ],
      pipes, items, plants, fits: {}, dims: [{ id: nid('d'), a: [0, 10], b: [8, 10], off: 0.6 }, { id: nid('d'), a: [8, 0], b: [8, 10], off: 0.6 }], notes: [{ id: nid('n'), x: 3.2, y: 0.35, text: 'Tường nhà, timer gắn cao 1,4 m' }]
    };
  } },
  balcony: { name: 'Ban công chung cư 5 × 1,6 m', make() {
    const items = [
      { id: nid('s'), kind: 'source', src: 'ground', x: 0.35, y: 0.45, z: 0, water: 0.3, cap: 20, label: 'Xô 20 L' },
      { id: nid('p'), kind: 'pump', pump: 'dia60', x: 0.6, y: 0.2, z: 0 },
      { id: nid('t'), kind: 'timer', timer: 'digi', x: 0.2, y: 0.15, z: 1.2 },
      { id: nid('q'), kind: 'prv', model: 'prv', set: 1.5, x: 1.1, y: 0.2, z: 0.02 }
    ];
    const plants = [];
    for (let x = 0.9; x <= 4.7; x += 0.55) { items.push(E('pc4', x, 1.3, 0.25, { need: 1 })); plants.push(PLANT('potM', x, 1.3, 0)); }
    for (let x = 1.2; x <= 4.6; x += 0.85) plants.push(PLANT('orchid', x, 1.42, 0));
    for (let x = 1.2; x <= 4.6; x += 0.85) items.push(E('mist6', x, 1.42, 2.3));
    return {
      name: 'Ban công', maxLink: 1.5,
      walls: [{ id: nid('w'), pts: [[0, 0], [5, 0]], t: 0.2, h: 2.8 }, { id: nid('w'), pts: [[5, 0], [5, 1.6]], t: 0.2, h: 2.8 }, { id: nid('w'), pts: [[0, 1.6], [0, 0]], t: 0.2, h: 2.8 }, { id: nid('w'), pts: [[5, 1.6], [0, 1.6]], t: 0.12, h: 1.1 }],
      areas: [{ id: nid('a'), name: 'Hàng chậu', plant: 'Chậu vừa', need: 2, pts: poly(0.7, 1.1, 4.2, 0.4) }],
      pipes: [
        { id: nid('l'), type: 'pe16', pts: [[0.6, 0.2, 0], [0.8, 0.2, 0.02], [4.75, 0.2, 0.02], [4.75, 1.15, 0.02], [0.75, 1.15, 0.02]], label: 'Ống 16 sát tường, chân lan can' },
        { id: nid('l'), type: 'pu6', pts: [[0.8, 0.2, 0.02], [0.8, 0.2, 2.3], [0.8, 1.42, 2.3], [4.7, 1.42, 2.3]], label: 'Ống 6 mm phun sương' }
      ],
      items, plants, fits: {}, dims: [{ id: nid('d'), a: [0, 0], b: [5, 0], off: -0.5 }], notes: [{ id: nid('n'), x: 1.5, y: 0.75, text: 'Lan treo dưới giàn 2,3 m' }]
    };
  } },
  roof: { name: 'Sân thượng tầng 2, bồn mái tự chảy', make() {
    const F = 3.3, items = [
      { id: nid('s'), kind: 'source', src: 'roof', x: 0.6, y: 0.6, z: 10.5, water: 1.2, cap: 1000, label: 'Bồn mái 1000 L' },
      { id: nid('b'), kind: 'ball', model: 'ball', x: 0.6, y: 1.4, z: F },
      { id: nid('f'), kind: 'filter', model: 'filterMini', x: 0.6, y: 1.8, z: F },
      { id: nid('v'), kind: 'valve', model: 'sv220', zone: 1, x: 0.6, y: 2.2, z: F },
      { id: nid('t'), kind: 'timer', timer: 'wifi', x: 0.15, y: 2.2, z: F + 1.3 }
    ];
    for (let x = 1.4; x <= 5.6; x += 0.6) items.push(E('pc2', x, 2.95, F + 0.25, { need: 1 }));
    const pipes = [
      { id: nid('l'), type: 'pe20', pts: [[0.6, 0.6, 10.5], [0.6, 0.6, F], [0.6, 2.6, F], [5.8, 2.6, F]], label: 'Ống đứng PE20 từ bồn mái' },
      { id: nid('l'), type: 'pe16', pts: [[1, 2.6, F], [1, 6.2, F]] }
    ];
    for (let y = 3.8; y <= 6.21; y += 0.6) {
      pipes.push({ id: nid('l'), type: 'pe16', pts: [[1, y, F], [5.6, y, F]], label: 'Dây nhỏ giọt' });
      for (let x = 1.2; x <= 5.5; x += 0.3) items.push(E('line16', x, y, F));
    }
    return {
      name: 'Sân thượng', maxLink: 1.5,
      walls: [{ id: nid('w'), pts: rect(0, 0, 6, 7), t: 0.15, h: 1.1 }],
      areas: [{ id: nid('a'), name: 'Hàng chậu', plant: 'Chậu vừa', need: 3, pts: poly(1.1, 2.8, 4.8, 0.4) }, { id: nid('a'), name: 'Bồn rau', plant: 'Rau ăn lá', need: 5, pts: poly(1.1, 3.5, 4.6, 3) }],
      pipes, items, fits: {}, dims: [{ id: nid('d'), a: [0, 7], b: [6, 7], off: 0.5 }], notes: [{ id: nid('n'), x: 1.6, y: 0.5, text: 'Sàn sân thượng +3,3 m; đáy bồn mái +10,5 m' }]
    };
  } }
};

if (window.TuoiBuild) SAMPLES.tower = { name: 'Nhà phố 5 tầng, bơm tầng trệt tưới ban công lầu 2–4', make: () => window.TuoiBuild.make({}) };

/* ---------- Trạng thái ---------- */
let doc;
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.pipes)) doc = d; } catch (e) {}
if (!doc) doc = SAMPLES.garden.make();
function norm(d) { ['walls', 'areas', 'pipes', 'items', 'dims', 'notes', 'plants', 'levels'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; }); d.fits = d.fits || {}; return d; }
norm(doc);
const view = { s: 50, tx: 40, ty: 40 };
let tool = 'select', sel = null, draft = null, cursor = [0, 0], snapR = null, drag = null, shift = false, space = false;
const opt = { ashape: 'poly', stripW: 0.6, stripSmooth: true, hole: false, plant: 'potM', lvlId: '', pipe: 'pe16', pz: 0.02, base: 0, em: 'pc4', dev: 'valve', devModel: 'sv24', wallT: 0.2, wallH: 2.8, snap: true, ortho: false, hug: true, hugOff: 0.06, grid: 0.1, zone: 'all',
  L: { grid: 1, walls: 1, areas: 1, cover: 1, plants: 1, pipes: 1, links: 1, fits: 1, items: 1, labels: 1, dims: 1 } };
let G = null, R = null, FITS = [], IRR = null, BOM = null, PW = [];
const undoS = [], redoS = [];
function snapshot() { undoS.push(JSON.stringify(doc)); if (undoS.length > 80) undoS.shift(); redoS.length = 0; }
function restore(j) { doc = norm(JSON.parse(j)); sel = null; changed(); }

/* ---------- Tầng: lọc đối tượng theo tầng đang vẽ ---------- */
const levels = () => doc.levels.slice().sort((a, b) => a.z - b.z);
function lvlRange() {
  if (!opt.lvlId) return null;
  const L = levels(), i = L.findIndex(l => l.id === opt.lvlId);
  if (i < 0) { opt.lvlId = ''; return null; }
  return [L[i].z - 0.3, i + 1 < L.length ? L[i + 1].z - 0.3 : Infinity];
}
const lvlZ = () => opt.lvlId ? opt.base : undefined;
function vis(t, o) {
  const r = lvlRange(); if (!r) return true;
  const on = z => { z = +z || 0; return z >= r[0] && z < r[1]; };
  if (t === 'pipe') { const zs = o.pts.map(p => +p[2] || 0); return zs.some(on) || (Math.min(...zs) < r[0] && Math.max(...zs) >= r[1]); }
  if (t === 'item' || t === 'plant' || t === 'wall' || t === 'area') return on(o.z);
  return true;
}
const gh = (t, o) => vis(t, o) ? '' : ' gh';

/* ---------- Toạ độ ---------- */
const toW = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - view.tx) / view.s, (e.clientY - r.top - view.ty) / view.s]; };
const all = () => [...doc.walls, ...doc.areas, ...doc.pipes];
function bounds() {
  const P = [];
  for (const o of all()) for (const p of o.pts) P.push(p);
  for (const i of doc.items) P.push([i.x, i.y]);
  for (const c of doc.plants) { const r = (PL.val(c, 'd') || 0.3) / 2; P.push([c.x - r, c.y - r], [c.x + r, c.y + r]); }
  if (!P.length) return [0, 0, 10, 8];
  return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
}
function fit() {
  const [a, b, c, d] = bounds(), W = svg.clientWidth || 800, H = svg.clientHeight || 520, pad = 1;
  view.s = Math.max(8, Math.min(400, Math.min(W / (c - a + 2 * pad), H / (d - b + 2 * pad))));
  view.tx = W / 2 - (a + c) / 2 * view.s; view.ty = H / 2 - (b + d) / 2 * view.s;
  render();
}

/* ---------- Bắt điểm ---------- */
function hugLines() {
  const L = [];
  for (const w of doc.walls) if (vis('wall', w)) for (let i = 0; i + 1 < w.pts.length; i++) {
    const a = w.pts[i], b = w.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 1e-6) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, o = (+w.t || 0.2) / 2 + opt.hugOff;
    for (const sg of [1, -1]) L.push({ a: [a[0] - uy * o * sg - ux * o, a[1] + ux * o * sg - uy * o], b: [b[0] - uy * o * sg + ux * o, b[1] + ux * o * sg + uy * o], u: [ux, uy] });
  }
  return L;
}
function inter(l1, l2) {
  const [x1, y1] = l1.a, [x2, y2] = l1.b, [x3, y3] = l2.a, [x4, y4] = l2.b, d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}
function snap(w, from) {
  const tol = 11 / view.s;
  let best = null;
  const cand = (p, kind, pri, z) => { const d = Math.hypot(p[0] - w[0], p[1] - w[1]); if (d < tol && (!best || pri < best.pri || (pri === best.pri && d < best.d))) best = { p: [p[0], p[1]], kind, d, pri, z }; };
  if (opt.snap) {
    const vp = doc.pipes.filter(pp => vis('pipe', pp));
    for (const pp of vp) pp.pts.forEach(v => cand(v, 'đầu/đỉnh ống', 0, v[2]));
    for (const i of doc.items) if (vis('item', i)) cand([i.x, i.y], 'thiết bị', 0, i.z);
    for (const o of doc.walls) if (vis('wall', o)) o.pts.forEach(v => cand(v, 'đỉnh', 1));
    for (const o of doc.areas) if (vis('area', o)) (o.shape ? SH.handles(o) : o.pts).forEach(v => cand(v, 'đỉnh', 1));
    if (!best || best.pri > 0) for (const pp of vp) for (let i = 0; i + 1 < pp.pts.length; i++) { const r = N.projSeg(w, pp.pts[i], pp.pts[i + 1]); if (r.d < tol * 0.8) cand(r.q, 'trên ống (tạo tê)', 2, r.q[2]); }
    if (opt.hug && ['pipe', 'emitter', 'device'].includes(tool) && (!best || best.pri > 1)) {
      const near = hugLines().map(l => Object.assign(l, { r: N.projSeg(w, l.a, l.b) })).filter(l => l.r.d < tol * 1.3);
      let corner = null;
      for (let i = 0; i < near.length && !corner; i++) for (let j = i + 1; j < near.length; j++) { if (Math.abs(near[i].u[0] * near[j].u[1] - near[i].u[1] * near[j].u[0]) < 0.2) continue; const x = inter(near[i], near[j]); if (x && Math.hypot(x[0] - w[0], x[1] - w[1]) < tol * 1.6) { corner = x; break; } }
      if (corner) best = { p: corner, kind: 'góc tường (sát mép)', pri: 1, d: 0 };
      else if (near.length) { const l = near.sort((a, b) => a.r.d - b.r.d)[0]; cand(l.r.q, 'sát mép tường', 3); }
    }
  }
  let p = best ? best.p : w.slice(), kind = best ? best.kind : '';
  if (from && (opt.ortho || shift) && !(best && best.pri <= 1)) {
    const dx = p[0] - from[0], dy = p[1] - from[1], L = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4;
    const Lr = opt.snap ? Math.round(L / opt.grid) * opt.grid : L;
    p = [from[0] + Math.cos(a) * Lr, from[1] + Math.sin(a) * Lr]; kind = 'thẳng góc';
  } else if (!best && opt.snap) { p = [Math.round(w[0] / opt.grid) * opt.grid, Math.round(w[1] / opt.grid) * opt.grid]; kind = 'lưới'; }
  return { p: [+p[0].toFixed(3), +p[1].toFixed(3)], kind, z: best ? best.z : undefined };
}

/* ---------- Vẽ ---------- */
const ST = { ok: '#2fbf5b', low: '#f0a400', dry: '#e0352b', high: '#c04fd8', off: '#9aa7b2' };
const ICON = {
  source: it => it.src === 'tap' ? '<rect x="-10" y="-7" width="16" height="14" rx="3" fill="#0a62b5"/><path d="M6 -3h7v9" fill="none" stroke="#0a62b5" stroke-width="3"/>' :
    it.src === 'well' ? '<circle r="11" fill="#e8f1f8" stroke="#0a62b5" stroke-width="2"/><circle r="6" fill="none" stroke="#0a62b5" stroke-width="2"/>' :
    '<circle r="12" fill="#cfe3f5" stroke="#0a62b5" stroke-width="2"/><path d="M-7 3h14" stroke="#0a62b5" stroke-width="2"/><text y="-1" text-anchor="middle" font-size="9" font-weight="700" fill="#0a62b5">BỒN</text>',
  pump: () => '<circle r="11" fill="#fff" stroke="#0a62b5" stroke-width="2.5"/><path d="M-5 -6L7 0L-5 6Z" fill="#0a62b5"/>',
  valve: it => `<path d="M-10 -6L10 6V-6L-10 6Z" fill="#1d7a38"/><rect x="-5" y="-17" width="10" height="9" fill="#fff" stroke="#1d7a38" stroke-width="1.5"/><text y="-10" text-anchor="middle" font-size="7" font-weight="700" fill="#1d7a38">S</text><text x="12" y="-8" font-size="11" font-weight="700" fill="#1d7a38">K${esc(it.zone || 1)}</text>`,
  filter: () => '<path d="M0 -10L10 0L0 10L-10 0Z" fill="#fff" stroke="#0a62b5" stroke-width="2"/><path d="M-6 0H6" stroke="#0a62b5" stroke-dasharray="2 2"/>',
  prv: () => '<path d="M-10 -6L10 6V-6L-10 6Z" fill="#fff" stroke="#b45309" stroke-width="2"/><path d="M0 0V-14M-4 -10L0 -14L4 -10" fill="none" stroke="#b45309" stroke-width="2"/>',
  check: () => '<path d="M-8 -7L6 0L-8 7Z" fill="#fff" stroke="#333" stroke-width="2"/><path d="M8 -8V8" stroke="#333" stroke-width="2.5"/>',
  ball: () => '<path d="M-9 -6L9 6V-6L-9 6Z" fill="#333"/>',
  gauge: () => '<circle r="9" fill="#fff" stroke="#333" stroke-width="2"/><path d="M0 0L5 -5" stroke="#c0261d" stroke-width="2"/>',
  meter: () => '<circle r="9" fill="#fff" stroke="#333" stroke-width="2"/><text y="4" text-anchor="middle" font-size="10" font-weight="700">M</text>',
  venturi: () => '<path d="M-10 -6L-3 -2H3L10 -6V6L3 2H-3L-10 6Z" fill="#fff" stroke="#333" stroke-width="1.5"/>',
  psw: () => '<rect x="-8" y="-8" width="16" height="16" fill="#fff" stroke="#333" stroke-width="2"/><text y="4" text-anchor="middle" font-size="9" font-weight="700">P</text>',
  tankP: () => '<rect x="-7" y="-11" width="14" height="22" rx="7" fill="#e03c31"/>',
  timer: () => '<rect x="-13" y="-9" width="26" height="18" rx="3" fill="#24323c"/><rect x="-9" y="-5" width="18" height="8" fill="#8fe39f"/><circle cx="-6" cy="6" r="1.5" fill="#fff"/><circle cx="0" cy="6" r="1.5" fill="#fff"/><circle cx="6" cy="6" r="1.5" fill="#fff"/>',
  sensor: it => it.model === 'soil' ? '<path d="M0 -10V8M-5 8H5" stroke="#7a4a1d" stroke-width="3"/><circle cy="-10" r="4" fill="#7a4a1d"/>' : '<path d="M-10 4a6 6 0 0 1 3-11a8 8 0 0 1 15 3a5 5 0 0 1 -2 8Z" fill="#cfe3f5" stroke="#0a62b5" stroke-width="1.5"/><path d="M-3 8v4M3 8v4" stroke="#0a62b5" stroke-width="1.5"/>',
  float: () => '<circle r="7" fill="#fff" stroke="#333" stroke-width="2"/><path d="M0 -7V-14" stroke="#333" stroke-width="2"/>',
  air: () => '<path d="M-6 6H6L0 -6Z" fill="#fff" stroke="#333" stroke-width="2"/>'
};
const DEV = [['source', 'Nguồn nước'], ['pump', 'Bơm'], ['filter', 'Lọc'], ['valve', 'Van điện từ (khu)'], ['ball', 'Van khóa tay'], ['check', 'Van một chiều'], ['prv', 'Van giảm áp'], ['gauge', 'Đồng hồ áp'], ['meter', 'Đồng hồ nước'], ['venturi', 'Châm phân'], ['psw', 'Rơ-le áp'], ['tankP', 'Bình tích áp'], ['air', 'Van xả khí'], ['float', 'Phao chống cạn'], ['timer', 'Bộ hẹn giờ'], ['sensor', 'Cảm biến mưa/ẩm']];
const FITG = {
  elbow: '<path d="M-6 -6V6H6" fill="none" stroke="#d4541b" stroke-width="2.5"/>', tee: '<path d="M-7 -5H7M0 -5V7" fill="none" stroke="#d4541b" stroke-width="2.5"/>',
  cross: '<path d="M-7 0H7M0 -7V7" stroke="#d4541b" stroke-width="2.5"/>', cap: '<path d="M0 -7V7" stroke="#d4541b" stroke-width="4"/>',
  reducer: '<path d="M-6 -6L6 -3V3L-6 6Z" fill="#d4541b"/>', rtee: '<path d="M-7 -5H7M0 -5V7" fill="none" stroke="#d4541b" stroke-width="2.5"/><circle cy="7" r="2" fill="#d4541b"/>',
  coupling: '<rect x="-5" y="-4" width="10" height="8" fill="none" stroke="#d4541b" stroke-width="2"/>', male: '<rect x="-4" y="-4" width="8" height="8" fill="#d4541b"/>', female: '<rect x="-4" y="-4" width="8" height="8" fill="none" stroke="#d4541b" stroke-width="2"/>',
  valve: '<path d="M-6 -4L6 4V-4L-6 4Z" fill="#d4541b"/>', start: '<circle r="3" fill="#111" stroke="#d4541b" stroke-width="1.5"/>', saddle: '<path d="M-5 0H5M0 0V-6" stroke="#d4541b" stroke-width="2.5"/>'
};
const pipeW = t => { const p = C.PIPES[t] || C.PIPES.pe16; return p.group === 'micro' ? 1.6 : Math.max(2.2, p.od / 6.5); };
const pipeCol = t => { const p = C.PIPES[t] || C.PIPES.pe16, f = p.fam || t; return /^pvc/.test(f) ? '#8d99a3' : /^ppr/.test(f) ? '#2e8b57' : /^push/.test(f) ? '#4a90c2' : p.group === 'micro' ? '#111' : '#2a3a44'; };

function render(ex) {
  const V = ex || view, s = V.s, W = ex ? ex.W : svg.clientWidth || 800, H = ex ? ex.H : svg.clientHeight || 520, k = 1 / s;
  const sel0 = sel, draft0 = draft, snap0 = snapR; if (ex) { sel = null; draft = null; snapR = null; }
  try {
  const x0 = -V.tx / s, y0 = -V.ty / s, x1 = (W - V.tx) / s, y1 = (H - V.ty) / s;
  const px = v => `transform="translate(${v[0]} ${v[1]}) scale(${k})"`;
  let g = `<g transform="matrix(${s} 0 0 ${s} ${V.tx} ${V.ty})">`;
  if (opt.L.grid && !ex) {
    let st = opt.grid; while (st * s < 9) st *= st < 1 ? 5 : 2;
    let d1 = '', d2 = '';
    for (let x = Math.floor(x0 / st) * st; x <= x1; x += st) { if (Math.abs(x - Math.round(x)) < 1e-6) d2 += `M${x} ${y0}V${y1}`; else d1 += `M${x} ${y0}V${y1}`; }
    for (let y = Math.floor(y0 / st) * st; y <= y1; y += st) { if (Math.abs(y - Math.round(y)) < 1e-6) d2 += `M${x0} ${y}H${x1}`; else d1 += `M${x0} ${y}H${x1}`; }
    g += `<path d="${d1}" class="g1" vector-effect="non-scaling-stroke"/><path d="${d2}" class="g2" vector-effect="non-scaling-stroke"/>`;
  }
  const isSel = (t, id) => sel && sel.t === t && sel.id === id;
  const ring = pts => 'M' + pts.map(p => p[0] + ' ' + p[1]).join('L') + 'Z';
  if (opt.L.areas) for (const a of doc.areas) {
    const A = SH.areaOf(a), c = SH.labelPt(a), g0 = gh('area', a);
    const ir = IRR && IRR.areas.find(x => x.id === a.id);
    g += `<path data-t="area" data-id="${a.id}" d="${ring(a.pts)}${(a.holes || []).map(h => ring(h.pts)).join('')}" fill-rule="evenodd" class="area${isSel('area', a.id) ? ' sel' : ''}${g0}" vector-effect="non-scaling-stroke"/>`;
    if (opt.L.labels && !g0) g += `<g ${px(c)} class="lbl"><text text-anchor="middle" y="-4" font-weight="700">${esc(a.name)}</text><text text-anchor="middle" y="11">${fm(A, 1)} m²${ir && ir.minutes ? ` · ${fm(ir.minutes, 0)} phút` : ''}</text></g>`;
  }
  if (opt.L.plants) for (const c of doc.plants) {
    const sp = PL.spec(c), r = Math.max(0.06, (PL.val(c, 'd') || 0.3) / 2), w = PW.find(x => x.id === c.id), g0 = gh('plant', c);
    const leaf = '#' + (sp.leaf || 0x3f8f3f).toString(16).padStart(6, '0'), fl = sp.flower ? '#' + sp.flower.toString(16).padStart(6, '0') : null;
    const ok = w && w.Lh > 0, ring2 = !w ? '' : ok ? 'pw ok' : 'pw no';
    g += `<g data-t="plant" data-id="${c.id}" class="plant${isSel('plant', c.id) ? ' sel' : ''}${g0}"><circle cx="${c.x}" cy="${c.y}" r="${r}" fill="${leaf}" fill-opacity="${sp.form === 'grass' ? 0.12 : 0.28}" stroke="${leaf}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
    if (sp.form === 'palm' || sp.form === 'tree') for (let k = 0; k < (sp.form === 'palm' ? 7 : 5); k++) { const t = k / (sp.form === 'palm' ? 7 : 5) * 6.283; g += `<path d="M${c.x} ${c.y}L${c.x + r * 0.92 * Math.cos(t)} ${c.y + r * 0.92 * Math.sin(t)}" stroke="${leaf}" stroke-width="1" vector-effect="non-scaling-stroke"/>`; }
    if (ring2 && !g0) g += `<circle cx="${c.x}" cy="${c.y}" r="${Math.max(0.05, +c.root || sp.root)}" class="${ring2}" vector-effect="non-scaling-stroke"/>`;
    g += `<g ${px([c.x, c.y])}>${sp.pot ? `<rect x="-4" y="-4" width="8" height="8" rx="2" fill="#b35a2e" stroke="#fff" stroke-width="1"/>` : `<circle r="3" fill="#6b4a2b" stroke="#fff" stroke-width="1"/>`}${fl ? `<circle cx="4" cy="-4" r="2.4" fill="${fl}"/>` : ''}${opt.L.labels && !g0 && ((s >= 110 && r * s > 22) || isSel('plant', c.id)) ? `<text y="${Math.max(14, r * s + 11)}" text-anchor="middle" class="t">${esc(c.name || sp.name.split(/[(,–]/)[0].trim())}</text>` : ''}</g></g>`;
  }
  if (opt.L.cover && R && R.ok) for (const e of R.emitters) {
    const sp = C.EMITTERS[e.it.em]; if (!sp || e.st === 'off' || e.r <= 0 || !vis('item', e.it)) continue;
    const r = e.r, arc = +e.it.arc || sp.arc || 360, rot = (+e.it.rot || 0) * Math.PI / 180;
    const cl = e.st === 'ok' ? 'cov' : 'cov bad';
    if (arc >= 359) g += `<circle cx="${e.it.x}" cy="${e.it.y}" r="${r}" class="${cl}" vector-effect="non-scaling-stroke"/>`;
    else { const a0 = rot - arc / 2 * Math.PI / 180, a1 = rot + arc / 2 * Math.PI / 180; g += `<path d="M${e.it.x} ${e.it.y}L${e.it.x + r * Math.cos(a0)} ${e.it.y + r * Math.sin(a0)}A${r} ${r} 0 ${arc > 180 ? 1 : 0} 1 ${e.it.x + r * Math.cos(a1)} ${e.it.y + r * Math.sin(a1)}Z" class="${cl}" vector-effect="non-scaling-stroke"/>`; }
  }
  if (opt.L.walls) for (const w of doc.walls) g += `<polyline data-t="wall" data-id="${w.id}" points="${w.pts.map(p => p.join(',')).join(' ')}" class="wall${isSel('wall', w.id) ? ' sel' : ''}${gh('wall', w)}" stroke-width="${+w.t || 0.2}"/>`;
  if (opt.L.links && G) for (const e of G.emitters) {
    if (e.direct || !vis('item', e.it)) continue; const h = G.nodes[e.host];
    g += `<line x1="${h.x}" y1="${h.y}" x2="${e.it.x}" y2="${e.it.y}" class="link" stroke="${pipeCol(e.tube)}" vector-effect="non-scaling-stroke"/>`;
  }
  if (opt.L.pipes) for (const p of doc.pipes) {
    const fast = R && R.ok && R.edges.some(e => e.pid === p.id && e.v > 1.5);
    g += `<polyline data-t="pipe" data-id="${p.id}" points="${p.pts.map(v => v[0] + ',' + v[1]).join(' ')}" fill="none" stroke="${pipeCol(p.type)}" stroke-width="${pipeW(p.type)}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" class="pipe${isSel('pipe', p.id) ? ' sel' : ''}${fast ? ' fast' : ''}${gh('pipe', p)}"/>`;
    for (let i = 0; i + 1 < p.pts.length; i++) {
      const a = p.pts[i], b = p.pts[i + 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3 && Math.abs((a[2] || 0) - (b[2] || 0)) > 1e-3) g += `<g ${px(a)}><circle r="7" fill="#fff" stroke="${pipeCol(p.type)}" stroke-width="2"/><path d="M0 ${b[2] > a[2] ? 4 : -4}V${b[2] > a[2] ? -4 : 4}M-3 ${b[2] > a[2] ? -1 : 1}L0 ${b[2] > a[2] ? -4 : 4}L3 ${b[2] > a[2] ? -1 : 1}" fill="none" stroke="${pipeCol(p.type)}" stroke-width="1.5"/>${opt.L.labels ? `<text x="9" y="4" class="t">${fm(a[2], 2)}→${fm(b[2], 2)} m</text>` : ''}</g>`;
    }
    if (opt.L.labels && s > 25 && vis('pipe', p)) {
      let bi = 0, bl = 0; for (let i = 0; i + 1 < p.pts.length; i++) { const l = Math.hypot(p.pts[i + 1][0] - p.pts[i][0], p.pts[i + 1][1] - p.pts[i][1]); if (l > bl) { bl = l; bi = i; } }
      if (bl * s > 160) {
        const a = p.pts[bi], b = p.pts[bi + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        const ed = R && R.ok ? R.edges.filter(e => e.pid === p.id) : [], q = ed.length ? Math.max(...ed.map(e => e.q)) : 0;
        g += `<g transform="translate(${m[0]} ${m[1]}) rotate(${ang}) scale(${k})"><text y="-6" text-anchor="middle" class="t pl">${esc(C.PIPES[p.type].name.replace('Ống ', ''))}${q > 0 ? ` · ${fm(q / 60, q / 60 < 10 ? 2 : 1)} L/ph` : ''}</text></g>`;
      }
    }
  }
  if (opt.L.fits) for (const f of FITS) {
    if (f.link && s < 40) continue;
    g += `<g ${px([f.x, f.y])} class="fit${f.auto ? '' : ' man'}" data-t="vx-node" data-x="${f.x}" data-y="${f.y}"><title>${esc(f.name)}${f.count > 1 ? ' ×' + f.count : ''}${f.auto ? ' (tự động)' : ' (đã chọn)'}</title><circle r="${f.link ? 5 : 9}" fill="transparent"/>${FITG[f.kind] || FITG.coupling}</g>`;
  }
  if (opt.L.items) for (const it of doc.items) {
    if (it.kind === 'emitter') {
      const r = R && R.ok ? R.emitters.find(e => e.id === it.id) : null, col = r ? ST[r.st] : '#9aa7b2', sp = C.EMITTERS[it.em] || {};
      const mark = sp.pat === 'mist' ? '<circle cx="-3" cy="-3" r="1" fill="#fff"/><circle cx="3" cy="-2" r="1" fill="#fff"/><circle cy="3" r="1" fill="#fff"/>' : sp.pat === 'drip' || sp.pat === 'dripline' || sp.pat === 'bubbler' ? '<path d="M0 -3C2 0 2 2 0 3C-2 2 -2 0 0 -3Z" fill="#fff"/>' : '<path d="M-3 0H3M0 -3V3" stroke="#fff" stroke-width="1.4"/>';
      const rr = sp.inline ? 3 : 5.5;
      g += `<g ${px([it.x, it.y])} data-t="item" data-id="${it.id}" class="it${isSel('item', it.id) ? ' sel' : ''}${gh('item', it)}"><circle r="${rr + 3}" fill="transparent"/><circle r="${rr}" fill="${col}" stroke="#fff" stroke-width="1.2"/>${sp.inline ? '' : mark}${opt.L.labels && r && s > 55 && !sp.inline && vis('item', it) ? `<text x="7" y="-6" class="t">${fm(r.Pe / BAR, 2)}</text>` : ''}</g>`;
    } else {
      const f = ICON[it.kind] || (() => '<circle r="6" fill="#999"/>');
      g += `<g ${px([it.x, it.y])} data-t="item" data-id="${it.id}" class="it${isSel('item', it.id) ? ' sel' : ''}${gh('item', it)}"><circle r="15" fill="transparent"/>${f(it)}${opt.L.labels && vis('item', it) && (s >= 90 || isSel('item', it.id) || ['source', 'pump', 'timer'].includes(it.kind)) ? `<text y="24" text-anchor="middle" class="t">${esc(it.label || itemLabel(it))}</text>` : ''}</g>`;
    }
  }
  if (opt.L.items && G) {
    const tm = doc.items.find(i => i.kind === 'timer');
    if (tm) for (const v of doc.items.filter(i => i.kind === 'valve' || i.kind === 'pump')) g += `<path d="M${tm.x} ${tm.y}H${v.x}V${v.y}" class="wire" vector-effect="non-scaling-stroke"/>`;
  }
  if (opt.L.dims) for (const d of doc.dims) {
    const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * (+d.off || 0.4), ny = dx / L * (+d.off || 0.4);
    const a = [d.a[0] + nx, d.a[1] + ny], b = [d.b[0] + nx, d.b[1] + ny], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let ang = Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    g += `<g data-t="dim" data-id="${d.id}" class="dim${isSel('dim', d.id) ? ' sel' : ''}"><path d="M${d.a[0]} ${d.a[1]}L${a[0]} ${a[1]}M${d.b[0]} ${d.b[1]}L${b[0]} ${b[1]}M${a[0]} ${a[1]}L${b[0]} ${b[1]}" vector-effect="non-scaling-stroke"/><g transform="translate(${m[0]} ${m[1]}) rotate(${ang}) scale(${k})"><text y="-5" text-anchor="middle">${fm(L, 2)} m</text></g></g>`;
  }
  for (const n of doc.notes) g += `<g ${px([n.x, n.y])} data-t="note" data-id="${n.id}" class="note${isSel('note', n.id) ? ' sel' : ''}"><text>${esc(n.text)}</text></g>`;
  // tay nắm đỉnh
  if (sel && ['pipe', 'wall', 'area'].includes(sel.t)) {
    const o = find(sel); if (o) (sel.t === 'area' ? SH.handles(o) : o.pts).forEach((p, i) => { g += `<rect data-t="vx" data-id="${o.id}" data-vi="${i}" x="${p[0] - 4.5 * k}" y="${p[1] - 4.5 * k}" width="${9 * k}" height="${9 * k}" class="hdl${sel.vi === i ? ' on' : ''}"/>`; });
  }
  if (sel && sel.t === 'node') g += `<g ${px([sel.x, sel.y])}><circle r="10" class="nodesel"/></g>`;
  // nét đang vẽ
  if (draft && draft.pts) {
    const pts = draft.pts.concat(snapR ? [snapR.p] : []);
    const b = snapR ? snapR.p : draft.pts[draft.pts.length - 1], dp = d => `<path d="${d}" class="draft" vector-effect="non-scaling-stroke"/>`;
    const pv = draftShape(b);
    if (draft.kind === 'rect') { const [a] = draft.pts; g += `<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(b[0] - a[0])}" height="${Math.abs(b[1] - a[1])}" class="draft" vector-effect="non-scaling-stroke"/>`; }
    else if (pv) { g += dp(ring(pv.pts)); if (draft.kind === 'strip' || draft.kind === 'spline') g += `<polyline points="${pts.map(p => p[0] + ',' + p[1]).join(' ')}" class="draft thin" vector-effect="non-scaling-stroke"/>`; }
    else if (draft.kind === 'free') g += `<polyline points="${draft.pts.map(p => p[0] + ',' + p[1]).join(' ')}" class="draft" vector-effect="non-scaling-stroke"/>`;
    else g += `<polyline points="${pts.map(p => p[0] + ',' + p[1]).join(' ')}" class="draft" vector-effect="non-scaling-stroke"/>`;
  }
  if (snapR && tool !== 'select' && tool !== 'pan') {
    const p = snapR.p, sh = snapR.kind === 'lưới' || !snapR.kind ? '<path d="M-5 0H5M0 -5V5" stroke="#0a62b5" stroke-width="1.5"/>' : /tường/.test(snapR.kind) ? '<path d="M-6 5L0 -6L6 5Z" fill="none" stroke="#d4541b" stroke-width="2"/>' : /trên ống/.test(snapR.kind) ? '<path d="M-5 -5L5 5M5 -5L-5 5" stroke="#d4541b" stroke-width="2"/>' : '<rect x="-5" y="-5" width="10" height="10" fill="none" stroke="#d4541b" stroke-width="2"/>';
    let lab = snapR.kind;
    if (draft && draft.pts && draft.pts.length && draft.kind !== 'rect') { const a = draft.pts[draft.kind === 'circle' || draft.kind === 'ring' || draft.kind === 'sector' ? 0 : draft.pts.length - 1]; lab += ` · ${draft.kind === 'circle' || draft.kind === 'ring' || draft.kind === 'sector' ? 'R ' : ''}${fm(Math.hypot(p[0] - a[0], p[1] - a[1]), 2)} m`; }
    if (draft && draft.kind === 'sector' && draft.pts.length === 2) { const a = draft.pts[0], d0 = Math.atan2(draft.pts[1][1] - a[1], draft.pts[1][0] - a[0]), d1 = Math.atan2(p[1] - a[1], p[0] - a[0]); let sp = (d1 - d0) * 180 / Math.PI; while (sp <= 0) sp += 360; lab = `góc ${fm(sp, 0)}°`; }
    g += `<g ${px(p)}>${sh}<text x="9" y="-8" class="t snapt">${esc(lab)}</text></g>`;
  }
  if (ex) return g + '</g>';
  svg.innerHTML = g + '</g>';
  } finally { if (ex) { sel = sel0; draft = draft0; snapR = snap0; } }
}
// hình đang vẽ (xem trước) theo vị trí con trỏ b
function draftShape(b) {
  if (!draft || !draft.pts || !draft.pts.length) return null;
  const P0 = draft.pts, a = P0[0], k = draft.kind, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = q => Math.atan2(q[1] - a[1], q[0] - a[0]) * 180 / Math.PI;
  let shape = null;
  if (k === 'circle' || k === 'ring') { if (d < 0.02) return null; shape = { t: 'circle', c: [a[0], a[1]], r: +d.toFixed(3) }; if (k === 'ring') shape.ri = +(d * 0.6).toFixed(3); }
  else if (k === 'sector') {
    if (P0.length === 1) { if (d < 0.02) return null; shape = { t: 'circle', c: [a[0], a[1]], r: +d.toFixed(3) }; }
    else { const r = Math.hypot(P0[1][0] - a[0], P0[1][1] - a[1]), a0 = ang(P0[1]); let a1 = ang(b); while (a1 <= a0 + 1) a1 += 360; shape = { t: 'circle', c: [a[0], a[1]], r: +r.toFixed(3), a0: +a0.toFixed(2), a1: +a1.toFixed(2) }; }
  } else if (k === 'ellipse') { const rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2; if (rx < 0.02 || ry < 0.02) return null; shape = { t: 'ellipse', c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rx: +rx.toFixed(3), ry: +ry.toFixed(3), rot: 0 }; }
  else if (k === 'spline') { const c = P0.concat([b]); if (c.length < 3) return null; shape = { t: 'spline', ctrl: c.map(p => [p[0], p[1]]) }; }
  else if (k === 'strip') { const c = P0.concat([b]); if (c.length < 2) return null; shape = { t: 'strip', path: c.map(p => [p[0], p[1]]), w: opt.stripW, smooth: opt.stripSmooth }; }
  else return null;
  const pts = SH.gen(shape);
  return pts && pts.length >= 3 ? { pts, shape } : null;
}
// tạo vùng (hoặc khoét lỗ vào vùng đang chọn)
function addArea(pts, shape) {
  if (!pts || pts.length < 3) return;
  snapshot();
  const host = draft && draft.hole ? doc.areas.find(a => a.id === draft.hole) : null;
  if (host) { (host.holes = host.holes || []).push({ pts }); sel = { t: 'area', id: host.id }; opt.hole = false; bar(); toast('Đã khoét lỗ vào ' + (host.name || 'vùng')); return; }
  const a = { id: nid('a'), name: 'Vùng ' + (doc.areas.length + 1), need: 5, pts };
  if (shape) { a.shape = shape; SH.regen(a); }
  const z = lvlZ(); if (z != null) a.z = z;
  doc.areas.push(a); sel = { t: 'area', id: a.id };
}
function itemLabel(it) {
  if (it.kind === 'pump') return (C.PUMPS[it.pump] || { name: 'Bơm' }).name.replace(/^Bơm /, 'Bơm ');
  if (it.kind === 'source') return { tap: 'Nước máy', roof: 'Bồn mái', ground: 'Bể/bồn', well: 'Giếng' }[it.src] || 'Nguồn';
  if (it.kind === 'timer') return (C.TIMERS[it.timer] || C.TIMERS.digi).brand;
  if (it.kind === 'prv') return `Giảm áp ${fm(+it.set || 1.5)} bar`;
  return (C.EQUIP[it.model] || {}).name ? (C.EQUIP[it.model].name.split(' ').slice(0, 3).join(' ')) : '';
}
function find(s) {
  if (!s) return null;
  const L = listOf(s.t);
  return L ? L.find(o => o.id === s.id) : null;
}

/* ---------- Tính toán ---------- */
let tCalc = 0, tSave = 0;
function changed(noCalc) {
  render(); renderSide();
  clearTimeout(tSave); tSave = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch (e) {} }, 400);
  if (!noCalc) { clearTimeout(tCalc); tCalc = setTimeout(calc, 120); }
}
function calc() {
  try {
    G = N.build(doc); FITS = N.fittings(G);
    const zs = G.zones;
    if (opt.zone !== 'all' && !zs.includes(opt.zone)) opt.zone = 'all';
    R = N.solve(G, opt.zone === 'all' ? null : new Set([opt.zone]));
    IRR = R.ok ? N.irrigation(G, R) : null;
    PW = R.ok ? N.plantWater(G, R, doc.plants.map(c => Object.assign({}, c, { root: PL.val(c, 'root'), need: PL.val(c, 'need'), h: PL.top(c) }))) : [];
    BOM = N.bom(G, FITS);
  } catch (err) { console.error(err); }
  render(); renderSide(); renderZoneSel(); renderLvlSel(); renderBom();
  document.dispatchEvent(new CustomEvent('plan:calc'));
}

/* ---------- Bảng thuộc tính ---------- */
let sideTab = 'prop';
const F = (lbl, f, v, o = {}) => `<label class="f${o.w2 ? ' w2' : ''}${o.u ? ' u' : ''}"><span>${lbl}</span><input data-f="${f}" type="${o.type || 'number'}" step="any" value="${esc(v == null ? '' : v)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${o.u ? `<em>${o.u}</em>` : ''}</label>`;
const S = (lbl, f, v, opts, o = {}) => `<label class="f${o.w2 ? ' w2' : ''}"><span>${lbl}</span><select data-f="${f}">${opts.map(x => x.g ? `<optgroup label="${esc(x.g)}">${x.o.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>` : `<option value="${esc(x[0])}"${String(x[0]) === String(v) ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`;
const pipeOpts = () => [{ g: 'Dây nối béc', o: Object.entries(C.PIPES).filter(([, p]) => p.group === 'micro').map(([k, p]) => [k, p.name]) }, { g: 'Ống nhánh, ống chính', o: Object.entries(C.PIPES).filter(([, p]) => p.group !== 'micro').map(([k, p]) => [k, p.name]) }];
const srcTag = o => o.src ? ` · ${o.src}` : '';
const emOpts = () => { const g = {}; for (const [k, e] of Object.entries(C.EMITTERS)) { const c = e.cat + srcTag(e); (g[c] = g[c] || []).push([k, e.name]); } return Object.entries(g).map(([c, o]) => ({ g: c, o })); };
const pumpOpts = () => Object.entries(C.PUMP_TYPES).flatMap(([t, n]) => [null, 'tuoicay.com'].map(src => ({ g: n + (src ? ' · ' + src : ''), o: Object.entries(C.PUMPS).filter(([, p]) => p.type === t && (p.src || null) === src).map(([k, p]) => [k, `${p.name} · ${p.hmax} m · ${p.qmax} L/ph`]) }))).filter(x => x.o.length);
const timerOpts = () => [...new Set(Object.values(C.TIMERS).map(t => t.brand + srcTag(t)))].map(b => ({ g: b, o: Object.entries(C.TIMERS).filter(([, t]) => t.brand + srcTag(t) === b).map(([k, t]) => [k, t.name]) }));
const eqOpts = kind => Object.entries(C.EQUIP).filter(([, e]) => e.kind === kind).map(([k, e]) => [k, e.name + srcTag(e)]);

function renderSide() {
  const tabs = [['prop', 'Thuộc tính'], ['res', 'Kết quả'], ['fit', 'Phụ kiện']];
  let h = `<div class="stabs">${tabs.map(([k, t]) => `<button type="button" data-side="${k}" aria-pressed="${sideTab === k}">${t}</button>`).join('')}</div>`;
  if (sideTab === 'prop') h += propHTML();
  else if (sideTab === 'res') h += resHTML();
  else h += fitHTML();
  const a = document.activeElement, keep = a && side.contains(a) && a.dataset.f ? a.dataset.f : null;
  if (keep && a.tagName === 'INPUT') { side.querySelectorAll('.sres').forEach(el => { const n = document.createElement('div'); n.innerHTML = resHTML(true); el.replaceWith(n.firstElementChild || n); }); return; }
  side.innerHTML = h;
}
function propHTML() {
  const o = find(sel);
  if (sel && sel.t === 'node') return nodeHTML();
  if (!o) return `<p class="hint">Chọn một đối tượng để sửa. Kéo nền để di chuyển, cuộn chuột để phóng to.</p>
   <h3>Phím tắt</h3><p class="hint">V chọn · H kéo · W tường · R phòng · A vùng tưới · C cây · P ống · E béc · D thiết bị · M đo · T ghi chú · Enter/nhấp đúp kết thúc · Esc hủy · Delete xóa · Ctrl+Z / Ctrl+Y · G bắt điểm · O thẳng góc (giữ Shift) · F vừa khung</p>
   <div class="g">${F('Tên bản vẽ', 'doc.name', doc.name, { type: 'text', w2: 1 })}${F('Dây nối béc tối đa', 'doc.maxLink', doc.maxLink == null ? 3 : doc.maxLink, { u: 'm' })}</div>`;
  let h = '<div class="g">';
  if (sel.t === 'pipe') {
    const L = o.pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - o.pts[i - 1][0], p[1] - o.pts[i - 1][1], (p[2] || 0) - (o.pts[i - 1][2] || 0)) : 0, 0);
    const P = C.PIPES[o.type];
    h += S('Loại ống', 'type', o.type, pipeOpts(), { w2: 1 }) + F('Nhãn', 'label', o.label || '', { type: 'text', w2: 1 }) + F('Cao độ cả ống', 'zall', o.pts[0][2], { u: 'm' }) + `<p class="hint w2">Dài ${fm(L, 2)} m · ngoài ${P.od} / trong ${P.id} mm · ${esc(P.join)}.</p>`;
    h += `<h3 class="w2">Rải béc dọc ống</h3>` + S('Loại béc', 'ar.em', opt.em, emOpts(), { w2: 1 }) + F('Khoảng cách', 'ar.sp', opt.arSp || 0.5, { u: 'm' }) + F('Lệch ngang (0 = trên ống)', 'ar.off', opt.arOff == null ? 0.3 : opt.arOff, { u: 'm' }) + F('Cách đầu ống', 'ar.st', opt.arSt || 0.3, { u: 'm' }) + F('Béc cao hơn ống', 'ar.dz', opt.arDz == null ? '' : opt.arDz, { u: 'm', ph: 'theo béc' });
    h += `<div class="w2 btns"><button type="button" data-cmd="array" class="pri">Rải béc</button><button type="button" data-cmd="reverse">Đảo chiều</button></div>`;
  } else if (sel.t === 'item') h += itemHTML(o);
  else if (sel.t === 'wall') h += F('Dày', 't', o.t, { u: 'm' }) + F('Cao', 'h', o.h, { u: 'm' }) + F('Cao độ chân tường', 'z', o.z == null ? 0 : o.z, { u: 'm' });
  else if (sel.t === 'plant') h += plantHTML(o);
  else if (sel.t === 'area') {
    const ir = IRR && IRR.areas.find(x => x.id === o.id), sh = o.shape || {};
    h += F('Tên vùng', 'name', o.name, { type: 'text', w2: 1 }) + S('Loại cây', 'plant', o.plant || '', [['', 'Chọn…'], ...C.NEEDS.map(n => [n.name, n.name])]) + F('Nhu cầu', 'need', o.need, { u: 'mm/ng' });
    h += F('Cao độ mặt vùng', 'z', o.z == null ? '' : o.z, { u: 'm', ph: 'nền' }) + S('Cây minh họa 3D', 'fill', o.fill === false ? '0' : '1', [['1', 'Tự rải'], ['0', 'Không rải']]);
    h += `<h3 class="w2">Hình: ${esc(SH.kindName(o))}</h3>`;
    if (sh.t === 'circle') h += F('Bán kính', 'sh.r', sh.r, { u: 'm' }) + F('Bán kính trong', 'sh.ri', sh.ri || 0, { u: 'm' }) + F('Góc bắt đầu', 'sh.a0', sh.a0 || 0, { u: '°' }) + F('Góc kết thúc', 'sh.a1', sh.a1 == null ? 360 : sh.a1, { u: '°' }) + `<p class="hint w2">Góc 0–360° là tròn đủ; bán kính trong &gt; 0 thành vành khuyên (bồn quanh gốc cây, quanh hồ). Kéo tay nắm để đổi tâm, bán kính, góc.</p>`;
    else if (sh.t === 'ellipse') h += F('Bán trục 1', 'sh.rx', sh.rx, { u: 'm' }) + F('Bán trục 2', 'sh.ry', sh.ry, { u: 'm' }) + F('Xoay', 'sh.rot', sh.rot || 0, { u: '°' });
    else if (sh.t === 'strip') h += F('Bề rộng dải', 'sh.w', sh.w, { u: 'm' }) + S('Tuyến', 'sh.smooth', sh.smooth ? '1' : '0', [['1', 'Uốn cong trơn'], ['0', 'Gấp khúc']]) + `<p class="hint w2">Kéo các đỉnh tuyến để uốn dải; chọn đỉnh rồi “Xóa đỉnh”.</p>`;
    else if (sh.t === 'spline') h += `<p class="hint w2">Đường cong đi qua ${sh.ctrl.length} điểm điều khiển. Kéo điểm để uốn, chọn điểm rồi “Xóa đỉnh”, hoặc “Chèn điểm” để thêm.</p>`;
    h += `<div class="w2 btns">${!o.shape ? `<button type="button" data-cmd="smooth">Bo cong các cạnh</button>` : `<button type="button" data-cmd="unshape">Chuyển về đa giác</button>`}${!o.shape || sh.t === 'spline' || sh.t === 'strip' ? `<button type="button" data-cmd="insvx">Chèn điểm</button>` : ''}<button type="button" data-cmd="holeOn">Khoét lỗ…</button></div>`;
    const uh = (o.holes || []).map((x, i) => [x, i]).filter(([x]) => !x.auto);
    if (uh.length) h += `<p class="hint w2">${uh.length} lỗ khoét (lối đi, hồ, gốc cây không tưới): ${uh.map(([x, i], k) => `<button type="button" data-cmd="delhole" data-i="${i}">Bỏ lỗ ${k + 1} (${fm(N.polyArea(x.pts), 2)} m²)</button>`).join(' ')}</p>`;
    h += `<p class="hint w2">Diện tích ${fm(SH.areaOf(o), 2)} m²${ir ? ` · ${ir.n} béc · cường độ ${fm(ir.rate, 1)} mm/h${ir.minutes ? ` · cần <b>${fm(ir.minutes, 0)} phút</b>/ngày` : ''}` : ''}.</p>`;
    const plant = (o.plant || o.name || '').split(/[ ,]/)[0];
    const sug = plant ? C.emittersForPlant(o.plant || '').slice(0, 4) : [];
    if (sug.length) h += `<p class="hint w2">Béc gợi ý: ${sug.map(e => esc(e.name)).join('; ')}.</p>`;
  } else if (sel.t === 'dim') h += F('Khoảng lệch', 'off', o.off, { u: 'm' });
  else if (sel.t === 'note') h += F('Nội dung', 'text', o.text, { type: 'text', w2: 1 });
  if (sel.vi != null && o.pts) { const p = (sel.t === 'area' ? SH.handles(o) : o.pts)[sel.vi] || [0, 0]; h += `<h3 class="w2">Đỉnh ${sel.vi + 1}</h3>` + F('x', 'vx', p[0], { u: 'm' }) + F('y', 'vy', p[1], { u: 'm' }) + (sel.t === 'pipe' ? F('Cao độ z', 'vz', p[2], { u: 'm' }) + `<div class="w2 btns"><button type="button" data-cmd="riser">Thêm ống đứng tại đỉnh</button><button type="button" data-cmd="delvx">Xóa đỉnh</button></div>` : `<div class="w2"><button type="button" data-cmd="delvx">Xóa đỉnh</button></div>`); }
  return h + `</div><div class="btns"><button type="button" data-cmd="del">Xóa</button><button type="button" data-cmd="dup">Nhân bản</button></div>`;
}
const plantOpts = () => PL.GROUPS.map(g => ({ g, o: Object.values(PL.PLANTS).filter(p => p.group === g).map(p => [p.key, p.name]) }));
function plantHTML(o) {
  const sp = PL.spec(o), w = PW.find(x => x.id === o.id);
  let h = S('Loại cây', 'sp', o.sp, plantOpts(), { w2: 1 }) + F('Tên riêng', 'name', o.name || '', { type: 'text', w2: 1, ph: sp.name.split(/[(,–]/)[0].trim() });
  h += F('Đường kính tán', 'd', PL.val(o, 'd'), { u: 'm' }) + F('Cao', 'h', PL.val(o, 'h'), { u: 'm' }) + F('Vùng rễ cần tưới (bán kính)', 'root', PL.val(o, 'root'), { u: 'm' }) + F('Nước mỗi ngày', 'need', PL.val(o, 'need'), { u: 'L/ng' }) + F('Cao độ đặt (mặt sàn, mặt đất)', 'z', o.z || 0, { u: 'm' });
  if (sp.form === 'hanging') h += F('Treo cao trên sàn', 'hang', o.hang == null ? sp.hang || 2 : o.hang, { u: 'm' });
  if (w) h += `<p class="hint w2 ${w.Lh > 0 ? '' : 'bad'}">${w.Lh > 0 ? `Nhận ${fm(w.Lh, 1)} L/h từ ${w.n} béc → đủ ${fm(w.need, 1)} L sau <b>${fm(w.minutes, 0)} phút</b>.` : 'Chưa có béc nào tưới tới vùng rễ cây này (hoặc khu đang tắt).'}</p>`;
  const sug = (sp.em || []).filter(k => C.EMITTERS[k]);
  h += `<p class="hint w2">Gợi ý: ${sug.map(k => esc(C.EMITTERS[k].name)).join('; ')}${sp.per > 1 ? ` · ${sp.per} béc mỗi cây` : ''}${sp.note ? ' · ' + esc(sp.note) : ''}.</p>`;
  if (sug.length) h += `<div class="w2 btns">${S('', 'pem', opt.pem && sug.includes(opt.pem) ? opt.pem : sug[0], sug.map(k => [k, C.EMITTERS[k].name]))}<button type="button" data-cmd="plantEm" class="pri">Đặt béc gợi ý cho cây</button></div>`;
  return h;
}
function itemHTML(o) {
  let h = '';
  if (o.kind === 'emitter') {
    const e = C.EMITTERS[o.em] || {}, r = R && R.ok ? R.emitters.find(x => x.id === o.id) : null;
    h += S('Loại béc', 'em', o.em, emOpts(), { w2: 1 }) + F('Cao độ béc', 'z', o.z, { u: 'm' }) + S('Dây nối', 'tube', o.tube || '', [['', 'Tự động theo béc'], ...Object.entries(C.PIPES).filter(([, p]) => p.group === 'micro' || p.key === 'pe16').map(([k, p]) => [k, p.name])]);
    h += F('Dài dây nối', 'tubeLen', o.tubeLen == null ? '' : o.tubeLen, { u: 'm', ph: 'tự tính' });
    if (e.arc || e.pat === 'spray' || e.pat === 'rotor' || e.pat === 'impact') h += F('Góc phun', 'arc', o.arc == null ? e.arc || 360 : o.arc, { u: '°' }) + F('Hướng phun', 'rot', o.rot || 0, { u: '°' });
    h += F('Nhu cầu mỗi ngày', 'need', o.need == null ? '' : o.need, { u: 'L/ng', ph: 'theo vùng' });
    h += `<p class="hint w2"><b>${esc(C.PATTERNS[e.pat] || '')}</b>${e.r ? `, bán kính ${fm(e.r, 2)} m` : ''}. ${fm(e.qn, 1)} L/h ở ${fm(e.pn, 1)} bar, làm việc ${fm(e.pmin, 1)}–${fm(e.pmax, 1)} bar. Hợp với: ${esc((e.plants || []).join(', '))}.</p>`;
    if (r) h += `<p class="hint w2">Kết quả: áp ${fm(r.Pe / BAR, 2)} bar · ${fm(r.q, 1)} L/h · ${{ ok: 'đủ áp', low: 'thiếu áp', dry: 'không ra nước', high: 'quá áp', off: 'khu đang tắt' }[r.st]}${r.r ? ` · bán kính thực ${fm(r.r, 2)} m` : ''}${r.direct ? '' : ` · dây ${esc(C.PIPES[r.tube].name)} ${fm(r.L, 2)} m`}${o.need ? ` · đủ ${fm(o.need, 1)} L sau ${fm(o.need / Math.max(r.q, 1e-6) * 60, 0)} phút` : ''}.</p>`;
  } else if (o.kind === 'pump') {
    const p = C.PUMPS[o.pump] || {};
    h += S('Máy bơm', 'pump', o.pump, pumpOpts(), { w2: 1 }) + F('Cao độ đặt bơm', 'z', o.z, { u: 'm' }) + `<p class="hint w2">H<sub>max</sub> ${p.hmax} m · Q<sub>max</sub> ${p.qmax} L/ph · ${p.w} W · ${esc(p.volt || '')} · tự hút ${p.suct} m. Đặt bơm đúng tại đầu ống ra.</p>`;
    if (R && R.ok && R.src.pump) h += `<p class="hint w2">Điểm làm việc: ${fm(R.Q / 60, 2)} L/ph, cột áp ${fm(R.Hpump, 1)} m, áp ra ${fm(R.Hroot / BAR, 2)} bar, hút ${fm(R.src.lift, 1)} m.</p>`;
  } else if (o.kind === 'source') {
    h += S('Loại nguồn', 'src', o.src, Object.entries(C.SOURCES).map(([k, s]) => [k, s.name]), { w2: 1 }) + F(o.src === 'tap' ? 'Cao độ vòi' : o.src === 'well' ? 'Cao độ miệng giếng' : 'Cao độ đáy bồn', 'z', o.z, { u: 'm' });
    if (o.src === 'tap') h += F('Áp khi đóng vòi', 'bar', o.bar == null ? 2 : o.bar, { u: 'bar' }) + F('Lưu lượng mở hết', 'lpm', o.lpm == null ? 15 : o.lpm, { u: 'L/ph' });
    else if (o.src === 'well') h += F('Mặt nước sâu', 'depth', o.depth == null ? 5 : o.depth, { u: 'm' });
    else h += F('Cột nước trong bồn', 'water', o.water == null ? 1 : o.water, { u: 'm' }) + S('Dung tích', 'cap', o.cap || 1000, [[20, 'Xô 20 L'], [100, 'Thùng 100 L'], ...C.TANKS.map(t => [t.L, `Bồn ${t.L} L (cao ${t.h} m)`]), [5000, 'Bể 5 m³']]);
    const wl = N.waterLevel(o);
    if (wl != null && o.src !== 'tap') { const em = (R && R.ok ? R.emitters : []).map(e => e.it.z); h += `<p class="hint w2">Mực nước ở cao độ ${fm(wl, 2)} m${em.length ? `; cột nước tĩnh tới béc thấp nhất ${fm(wl - Math.min(...em), 2)} m (${fm((wl - Math.min(...em)) / BAR, 2)} bar)` : ''}. ${esc(C.SOURCES[o.src].hint)}.</p>`; }
    else h += `<p class="hint w2">${esc(C.SOURCES[o.src].hint)}.</p>`;
  } else if (o.kind === 'timer') {
    const t = C.TIMERS[o.timer] || C.TIMERS.digi;
    h += S('Bộ hẹn giờ', 'timer', o.timer, timerOpts(), { w2: 1 }) + F('Cao độ lắp', 'z', o.z, { u: 'm' }) + `<p class="hint w2">${t.cycle ? 'Chu kỳ giây' : `${t.zones} khu · ${t.prog} chương trình · ${t.starts} giờ bắt đầu · bước ${t.step} phút`} · nguồn ${esc(t.power)} · van ${esc(t.valve)}. ${esc(t.feat.join(', '))}. Lập trình và mô phỏng ở thẻ “Bộ hẹn giờ”.</p>`;
  } else {
    const list = eqOpts(o.kind === 'sensor' ? 'sensor' : o.kind);
    if (list.length) h += S('Thiết bị', 'model', o.model || list[0][0], list, { w2: 1 });
    if (o.kind === 'valve') h += F('Khu số', 'zone', o.zone || 1);
    if (o.kind === 'prv') h += F('Áp đặt', 'set', o.set == null ? 1.5 : o.set, { u: 'bar' });
    h += F('Cao độ', 'z', o.z, { u: 'm' });
    const eq = C.EQUIP[o.model];
    if (eq && eq.minP != null) h += `<p class="hint w2">Cần chênh áp ≥ ${fm(eq.minP, 1)} bar để mở · điện ${esc(eq.power)}.</p>`;
    h += `<p class="hint w2">Đặt thiết bị nằm trên đường ống (bắt điểm “trên ống”).</p>`;
  }
  const spec = o.kind === 'emitter' ? C.EMITTERS[o.em] : o.kind === 'pump' ? C.PUMPS[o.pump] : o.kind === 'timer' ? C.TIMERS[o.timer] : C.EQUIP[o.model];
  if (spec && (spec.note || spec.src)) h += `<p class="hint w2 lnote"><b>${esc(spec.src || 'Ghi chú')}</b>${spec.note ? ': ' + esc(spec.note) : ''}${spec.url && /^https:\/\//.test(spec.url) ? ` · <a href="${esc(spec.url)}" target="_blank" rel="noopener noreferrer">trang sản phẩm ↗</a>` : ''}</p>`;
  return h + F('Nhãn', 'label', o.label || '', { type: 'text', w2: 1 });
}
function nodeHTML() {
  const f = FITS.find(x => Math.abs(x.x - sel.x) < 0.02 && Math.abs(x.y - sel.y) < 0.02 && !x.link);
  const key = Math.round(sel.x * 50) + ',' + Math.round(sel.y * 50), cur = doc.fits[key] || '';
  const kinds = [['', 'Tự động'], ['elbow', 'Co'], ['tee', 'Tê'], ['cap', 'Bịt'], ['coupling', 'Nối thẳng'], ['reducer', 'Nối giảm'], ['rtee', 'Tê giảm'], ['start', 'Khởi thủy'], ['valve', 'Van khóa'], ['male', 'Nối ren'], ['none', 'Không']];
  return `<h3>Điểm nối (${fm(sel.x, 2)}; ${fm(sel.y, 2)})</h3><p class="hint">Phụ kiện hiện tại: <b>${f ? esc(f.name) + (f.count > 1 ? ' ×' + f.count : '') : 'không có'}</b>${f && f.auto ? ' (tự nhận theo số ống và góc)' : ''}.</p>
  <div class="chips">${kinds.map(([k, t]) => `<button type="button" data-fit="${k}" aria-pressed="${cur === k}">${t}</button>`).join('')}</div>
  <p class="hint">Khởi thủy dùng cho dây 4/7, 3/5 (nối gai, đục lỗ ống 16/20) hoặc ống 6/8 mm (nút cắm nhanh).</p>`;
}
function resHTML(only) {
  let h = '<div class="sres">';
  if (!R || !R.ok) h += `<p class="hint">${esc((G && G.warn[0] && G.warn[0].text) || 'Chưa tính được.')}</p>`;
  else {
    const on = R.emitters.filter(e => e.st !== 'off'), cnt = s => on.filter(e => e.st === s).length;
    const pmin = on.length ? Math.min(...on.map(e => e.Pe)) : 0;
    h += `<div class="kpi"><div><b>${fm(R.Q / 60, R.Q / 60 < 10 ? 2 : 1)}</b><span>L/phút</span></div><div><b>${fm(R.Hroot / BAR, 2)}</b><span>bar tại ${R.src.pump ? 'bơm' : 'nguồn'}</span></div><div><b>${fm(pmin / BAR, 2)}</b><span>bar béc yếu nhất</span></div><div><b>${cnt('ok')}/${on.length}</b><span>béc đủ áp</span></div></div>`;
    if (R.src.pump) h += `<p class="hint">${esc(R.src.pump.name)}: cột áp ${fm(R.Hpump, 1)} m, hút ${fm(R.src.lift, 1)} m.</p>`;
    if (IRR) {
      h += IRR.areas.map(a => `<p class="hint"><b>${esc(a.name)}</b>: ${fm(a.A, 1)} m², ${a.n} béc, ${fm(a.rate, 1)} mm/h${a.minutes ? ` → <b>${fm(a.minutes, 0)} phút</b> cho ${fm(a.need, 1)} mm` : ''}.</p>`).join('');
      if (IRR.minutes) h += `<p class="hint">Thời gian tưới đề xuất cho khu đang chạy: <b>${fm(IRR.minutes, 0)} phút/ngày</b>.</p>`;
    }
    const w = (G.warn || []).concat(R.warn);
    h += w.length ? `<ul class="warn sm">${w.map(x => `<li><b class="${{ bad: 'ba', warn: 'wa', info: 'ok' }[x.lvl]}">${{ bad: 'Lỗi', warn: 'Lưu ý', info: 'Tin' }[x.lvl]}</b><span>${esc(x.text)}</span></li>`).join('')}</ul>` : '<p class="hint ok">Không có cảnh báo.</p>';
  }
  return h + '</div>';
}
function fitHTML() {
  if (!FITS.length) return '<p class="hint">Chưa có phụ kiện.</p>';
  const m = new Map(); for (const f of FITS) m.set(f.name, (m.get(f.name) || 0) + f.count);
  return `<p class="hint">Tự nhận từ bản vẽ: bịt ở đầu ống cụt, co ở chỗ gấp > 20°, tê ở chỗ 3 ống gặp nhau, nối giảm khi đổi cỡ, khởi thủy cho dây béc. Bấm vào một điểm nối trên bản vẽ để đổi.</p><table class="mini">${[...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v}</td></tr>`).join('')}</table>`;
}
function renderZoneSel() {
  const el = $('#cadZone'); if (!el || !G) return;
  el.innerHTML = `<option value="all">Tất cả khu cùng lúc</option>` + G.zones.map(z => `<option value="${esc(z)}"${opt.zone === z ? ' selected' : ''}>Chỉ khu ${esc(z)}</option>`).join('');
  el.value = opt.zone;
}
function renderLvlSel() {
  const el = $('#cadLvl'); if (!el) return;
  const L = levels(); lvlRange();
  el.innerHTML = `<option value="">${L.length ? 'Mọi tầng' : 'Một tầng (chưa khai báo tầng)'}</option>` + L.map(l => `<option value="${esc(l.id)}">${esc(l.name)} · ${l.z >= 0 ? '+' : ''}${fm(l.z, 2)} m</option>`).join('');
  el.value = opt.lvlId;
}
function renderBom() {
  const el = $('#cadBom'); if (!el || !BOM) return;
  el.innerHTML = `<thead><tr><th>Nhóm</th><th>Vật tư</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>${BOM.list.map(r => `<tr><td>${esc(r.group)}</td><td>${esc(r.name)}</td><td>${r.qty} ${esc(r.unit)}</td><td>${r.price ? fm(r.price, 0) : '–'}</td><td>${r.total ? fm(r.total, 0) : '–'}</td></tr>`).join('')}<tr class="tot"><td></td><td>Tổng tham khảo</td><td></td><td></td><td>${fm(BOM.total, 0)} đ</td></tr></tbody>`;
}

/* ---------- Sửa thuộc tính ---------- */
side.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.side) { sideTab = b.dataset.side; renderSide(); return; }
  if (b.dataset.fit != null) { snapshot(); const key = Math.round(sel.x * 50) + ',' + Math.round(sel.y * 50); if (b.dataset.fit) doc.fits[key] = b.dataset.fit; else delete doc.fits[key]; changed(); return; }
  const c = b.dataset.cmd, o = find(sel); if (!c) return;
  if (c === 'del') { del(); return; }
  if (c === 'dup' && o) { snapshot(); const n = JSON.parse(JSON.stringify(o)); n.id = nid(sel.t[0]); if (sel.t === 'area') SH.moveArea(n, o, 0.5, 0.5); else if (n.pts) n.pts = n.pts.map(p => [p[0] + 0.5, p[1] + 0.5].concat(p.length > 2 ? [p[2]] : [])); else if (n.a) { n.a = [n.a[0] + 0.5, n.a[1] + 0.5]; n.b = [n.b[0] + 0.5, n.b[1] + 0.5]; } else { n.x += 0.5; n.y += 0.5; } listOf(sel.t).push(n); sel = { t: sel.t, id: n.id }; changed(); }
  if (c === 'reverse' && o) { snapshot(); o.pts.reverse(); changed(); }
  if (c === 'smooth' && o) { snapshot(); o.shape = { t: 'spline', ctrl: o.pts.map(p => [p[0], p[1]]) }; SH.regen(o); sel.vi = null; changed(); }
  if (c === 'unshape' && o) { snapshot(); o.pts = SH.simplify(o.pts, 0.01); delete o.shape; (o.holes || []).forEach(x => { delete x.auto; }); sel.vi = null; changed(); }
  if (c === 'insvx' && o) {
    snapshot();
    const L = SH.editPts(o) || o.pts, i = sel.vi != null ? sel.vi : L.length - 1, j = (i + 1) % L.length, closed = !(o.shape && o.shape.t === 'strip');
    const a = L[i], b = closed || j > i ? L[j] : [a[0] + 0.5, a[1]];
    L.splice(i + 1, 0, [+((a[0] + b[0]) / 2).toFixed(3), +((a[1] + b[1]) / 2).toFixed(3)]);
    if (o.shape) SH.regen(o); sel.vi = i + 1; changed();
  }
  if (c === 'holeOn' && o) { opt.ashape = opt.ashape === 'rect' ? 'rect' : opt.ashape; opt.hole = true; const keep = sel; setTool('area'); sel = keep; toast('Vẽ hình lỗ khoét bên trong vùng (lối đi, hồ, gốc cây)'); render(); }
  if (c === 'delhole' && o) { snapshot(); o.holes.splice(+b.dataset.i, 1); changed(); }
  if (c === 'plantEm' && o) {
    snapshot();
    const k = opt.pem && C.EMITTERS[opt.pem] ? opt.pem : (PL.spec(o).em || []).find(x => C.EMITTERS[x]) || 'pc4', e = C.EMITTERS[k], sp = PL.spec(o);
    const n = Math.max(1, sp.per || 1), rr = Math.max(0.05, PL.val(o, 'root') * 0.6), list = [];
    const zEm = (+o.z || 0) + (sp.form === 'hanging' ? (o.hang == null ? sp.hang || 2 : +o.hang) + 0.1 : sp.pot ? Math.min(0.45, PL.val(o, 'h') * 0.4) : 0) + (e.pat === 'mist' || e.pat === 'spray' ? (e.h || 0.3) : e.inline ? 0 : 0.05);
    for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, d = n === 1 ? 0 : rr; list.push(E(k, o.x + d * Math.cos(t), o.y + d * Math.sin(t), +zEm.toFixed(3), sp.need ? { need: +(PL.val(o, 'need') / n).toFixed(2) } : {})); }
    doc.items.push(...list); toast(`Đã đặt ${list.length} ${e.name}; nối vào ống gần nhất (≤ ${fm(doc.maxLink == null ? 3 : doc.maxLink, 1)} m)`); changed();
  }
  if (c === 'array' && o) {
    snapshot();
    const e = C.EMITTERS[opt.em] || C.EMITTERS.pc4, off = opt.arOff == null ? 0.3 : +opt.arOff, dz = opt.arDz === '' || opt.arDz == null ? (e.h || 0) : +opt.arDz;
    const list = along(o.pts, Math.max(0.1, +opt.arSp || 0.5), Math.max(0, +opt.arSt || 0.3), e.inline ? 0 : off, (x, y, z) => E(opt.em, x, y, +((z == null ? 0 : z) + (e.inline ? 0 : dz)).toFixed(3)));
    doc.items.push(...list); toast(`Đã rải ${list.length} béc`); changed();
  }
  if (c === 'riser' && o && sel.vi != null) { snapshot(); const p = o.pts[sel.vi], nz = +((p[2] || 0) + 1).toFixed(2); o.pts.splice(sel.vi + 1, 0, [p[0], p[1], nz]); for (let i = sel.vi + 2; i < o.pts.length; i++) o.pts[i][2] = nz; sel.vi++; toast('Đã thêm ống đứng; sửa cao độ z của đỉnh trên'); changed(); }
  if (c === 'delvx' && o) { const L = sel.t === 'area' ? SH.editPts(o) : o.pts; if (L && L.length > (sel.t === 'area' && !(o.shape && o.shape.t === 'strip') ? 3 : 2)) { snapshot(); L.splice(sel.vi, 1); if (o.shape) SH.regen(o); sel.vi = null; changed(); } }
});
let lastSnapT = 0;
side.addEventListener('input', e => {
  const el = e.target, f = el.dataset.f; if (!f) return;
  const v = el.type === 'number' ? (el.value === '' ? null : parseFloat(el.value)) : el.value;
  if (Date.now() - lastSnapT > 1200) { snapshot(); lastSnapT = Date.now(); }
  if (f.startsWith('doc.')) { doc[f.slice(4)] = v; changed(); return; }
  if (f === 'pem') { opt.pem = v; return; }
  if (f.startsWith('ar.')) { const k = { 'ar.em': 'em', 'ar.sp': 'arSp', 'ar.off': 'arOff', 'ar.st': 'arSt', 'ar.dz': 'arDz' }[f]; opt[k] = v; if (k === 'em') $('#cadEm').value = v; return; }
  const o = find(sel); if (!o) return;
  if (f === 'zall') { if (v != null) o.pts.forEach(p => { p[2] = v; }); }
  else if (sel.t === 'area' && (f === 'vx' || f === 'vy')) { if (v != null) { const p = SH.handles(o)[sel.vi]; if (p) { p[f === 'vx' ? 0 : 1] = v; SH.setHandle(o, sel.vi, p); } } }
  else if (f === 'vx' || f === 'vy' || f === 'vz') { if (v != null) o.pts[sel.vi][{ vx: 0, vy: 1, vz: 2 }[f]] = v; }
  else if (f.startsWith('sh.') && o.shape) { const k = f.slice(3); o.shape[k] = k === 'smooth' ? v === '1' : v == null ? (k === 'ri' || k === 'a0' || k === 'rot' ? 0 : o.shape[k]) : v; if (k === 'a1' && o.shape.a1 <= (o.shape.a0 || 0)) o.shape.a1 = (o.shape.a0 || 0) + 360; SH.regen(o); }
  else if (f === 'fill') { if (v === '0') o.fill = false; else delete o.fill; }
  else if (sel.t === 'plant' && f === 'sp') { const sp = PL.PLANTS[v]; o.sp = v; if (sp) Object.assign(o, { d: sp.d, h: sp.h, need: sp.need, root: sp.root }); delete o.hang; }
  else if (sel.t === 'area' && f === 'z' && v == null) delete o.z;
  else if (f === 'plant') { o.plant = v; const n = C.NEEDS.find(x => x.name === v); if (n && n.u === 'mm') o.need = n.v; }
  else o[f] = v;
  if (el.tagName === 'SELECT') changed(); else { render(); clearTimeout(tCalc); tCalc = setTimeout(() => { calc(); }, 300); }
});
const listOf = t => ({ pipe: doc.pipes, wall: doc.walls, area: doc.areas, item: doc.items, dim: doc.dims, note: doc.notes, plant: doc.plants }[t]);
function del() {
  if (!sel) return;
  snapshot();
  if (sel.t === 'node') { sel = null; changed(); return; }
  const o = find(sel);
  const EL = o && sel.vi != null ? (sel.t === 'area' ? SH.editPts(o) : o.pts) : null;
  if (EL && EL.length > 2) { EL.splice(sel.vi, 1); if (o.shape) SH.regen(o); }
  else { const L = listOf(sel.t); const i = L.findIndex(x => x.id === sel.id); if (i >= 0) L.splice(i, 1); }
  sel = null; changed();
}

/* ---------- Chuột / chạm ---------- */
const ptrs = new Map();
let pinch = null, moved = false, lastDown = null;
svg.addEventListener('pointerdown', e => {
  svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: view.s, tx: view.tx, ty: view.ty, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; drag = null; return; }
  const w = toW(e); cursor = w;
  if (e.button === 1 || space || tool === 'pan') { drag = { pan: true, x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }; return; }
  if (e.button === 2) { finish(); return; }
  const t = e.target.closest('[data-t]');
  if (tool === 'select') {
    if (t && t.dataset.t === 'vx') { const o = find({ t: sel.t, id: t.dataset.id }); sel.vi = +t.dataset.vi; snapshot(); drag = { vx: true, o, i: sel.vi }; renderSide(); render(); return; }
    if (t && t.dataset.t === 'vx-node') { sel = { t: 'node', x: +t.dataset.x, y: +t.dataset.y }; sideTab = 'prop'; changed(true); return; }
    if (t && t.dataset.id) {
      sel = { t: t.dataset.t, id: t.dataset.id }; sideTab = 'prop';
      // bấm gần đỉnh ống → chọn điểm nối
      if (sel.t === 'pipe') { const o = find(sel), i = o.pts.findIndex(p => Math.hypot(p[0] - w[0], p[1] - w[1]) < 8 / view.s); if (i >= 0) sel.vi = i; }
      snapshot(); drag = { move: true, start: w, orig: JSON.parse(JSON.stringify(find(sel))) };
      changed(true); return;
    }
    drag = { pan: true, x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, desel: true }; return;
  }
  const sp = snap(w, draft && draft.pts ? draft.pts[draft.pts.length - 1] : null); snapR = sp;
  if (tool === 'area' && opt.ashape !== 'poly' && opt.ashape !== 'spline' && opt.ashape !== 'strip') {
    const hole = opt.hole && sel && sel.t === 'area' ? sel.id : null;
    if (opt.ashape === 'rect' || opt.ashape === 'ellipse') { draft = { kind: opt.ashape === 'rect' ? 'rect' : 'ellipse', tool: 'arect', pts: [sp.p], hole }; drag = { rect: true }; return; }
    if (opt.ashape === 'circle' || opt.ashape === 'ring') { draft = { kind: opt.ashape, pts: [sp.p], hole }; drag = { rect: true }; return; }
    if (opt.ashape === 'free') { draft = { kind: 'free', pts: [w.slice()], hole }; drag = { free: true }; return; }
    if (opt.ashape === 'sector') {
      if (!draft || draft.kind !== 'sector') draft = { kind: 'sector', pts: [], hole };
      draft.pts.push(sp.p);
      if (draft.pts.length === 3) { const pv = draftShape(sp.p); if (pv) addArea(pv.pts, pv.shape); draft = null; changed(); return; }
      render(); return;
    }
  }
  if (tool === 'plant') {
    snapshot(); const c = PLANT(opt.plant, sp.p[0], sp.p[1], +opt.base || 0);
    doc.plants.push(c); sel = { t: 'plant', id: c.id }; sideTab = 'prop'; changed(); return;
  }
  if (tool === 'wall' || tool === 'pipe' || tool === 'area') {
    // nhấp đúp tự nhận: bản vẽ dựng lại sau mỗi lần nhấp nên sự kiện dblclick của trình duyệt có thể không tới
    const now = performance.now(), dbl = draft && lastDown && now - lastDown.t < 420 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < 7;
    lastDown = { t: now, x: e.clientX, y: e.clientY };
    if (dbl) { lastDown = null; finish(); return; }
    if (!draft) draft = { kind: tool === 'area' && opt.ashape !== 'poly' ? opt.ashape : tool, pts: [], zs: [], hole: tool === 'area' && opt.hole && sel && sel.t === 'area' ? sel.id : null };
    const last = draft.pts[draft.pts.length - 1];
    if (!last || Math.hypot(last[0] - sp.p[0], last[1] - sp.p[1]) > 1e-4) { draft.pts.push(sp.p); draft.zs.push(sp.z); }
    render(); return;
  }
  if (tool === 'room' || tool === 'arect') { draft = { kind: 'rect', tool, pts: [sp.p] }; drag = { rect: true }; return; }
  if (tool === 'dim') { if (!draft) draft = { kind: 'dim', pts: [sp.p] }; else { snapshot(); doc.dims.push({ id: nid('d'), a: draft.pts[0], b: sp.p, off: 0.4 }); draft = null; changed(); } render(); return; }
  if (tool === 'emitter') {
    snapshot(); const em = C.EMITTERS[opt.em] || {}, onPipe = sp.kind.includes('ống') ? sp.z : null;
    const it = E(opt.em, sp.p[0], sp.p[1], +((onPipe != null ? onPipe : opt.base) + (em.inline ? 0 : em.h || 0)).toFixed(3));
    if (em.arc && em.arc < 360) it.arc = em.arc;
    doc.items.push(it); sel = { t: 'item', id: it.id }; changed(); return;
  }
  if (tool === 'device') {
    snapshot();
    const k = opt.dev, it = { id: nid('i'), kind: k, x: sp.p[0], y: sp.p[1], z: sp.z != null ? sp.z : opt.base + (k === 'timer' ? 1.2 : k === 'sensor' ? 2 : 0) };
    if (k === 'source') Object.assign(it, { src: 'tap', bar: 2, lpm: 15 });
    if (k === 'pump') it.pump = 'per200';
    if (k === 'timer') it.timer = 'orbitBhyve';
    if (k === 'valve') { it.model = 'sv24'; it.zone = Math.max(0, ...doc.items.filter(i => i.kind === 'valve').map(i => +i.zone || 0)) + 1; }
    const m = eqOpts(k === 'sensor' ? 'sensor' : k); if (m.length && !it.model) it.model = m[0][0];
    if (k === 'prv') it.set = 1.5;
    doc.items.push(it); sel = { t: 'item', id: it.id }; sideTab = 'prop'; changed(); return;
  }
  if (tool === 'note') { snapshot(); const n = { id: nid('n'), x: sp.p[0], y: sp.p[1], text: 'Ghi chú' }; doc.notes.push(n); sel = { t: 'note', id: n.id }; changed(); setTimeout(() => { const i = side.querySelector('[data-f="text"]'); if (i) { i.focus(); i.select(); } }, 30); }
});
svg.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = svg.getBoundingClientRect();
    const ns = Math.max(5, Math.min(600, pinch.s * d / pinch.d)), cx = pinch.c[0] - r.left, cy = pinch.c[1] - r.top;
    view.s = ns; view.tx = cx - (cx - pinch.tx) * ns / pinch.s + (c[0] - pinch.c[0]); view.ty = cy - (cy - pinch.ty) * ns / pinch.s + (c[1] - pinch.c[1]); render(); return;
  }
  const w = toW(e); cursor = w;
  if (drag && drag.pan) { if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) moved = true; view.tx = drag.tx + e.clientX - drag.x; view.ty = drag.ty + e.clientY - drag.y; render(); return; }
  if (drag && drag.free) { const l = draft.pts[draft.pts.length - 1]; if (Math.hypot(w[0] - l[0], w[1] - l[1]) * view.s > 4) draft.pts.push(w.slice()); render(); return; }
  if (drag && drag.vx) { const sp = snap(w); if (sel.t === 'area') SH.setHandle(drag.o, drag.i, sp.p); else { drag.o.pts[drag.i][0] = sp.p[0]; drag.o.pts[drag.i][1] = sp.p[1]; } moved = true; render(); return; }
  if (drag && drag.move) {
    const o = find(sel), sp = snap(w), d = [sp.p[0] - drag.start[0], sp.p[1] - drag.start[1]], g0 = drag.orig;
    if (Math.hypot(d[0], d[1]) > 1e-6) moved = true;
    if (sel.t === 'area') SH.moveArea(o, g0, d[0], d[1]);
    else if (o.pts) o.pts = g0.pts.map(p => [+(p[0] + d[0]).toFixed(3), +(p[1] + d[1]).toFixed(3)].concat(p.length > 2 ? [p[2]] : []));
    else if (o.a) { o.a = [g0.a[0] + d[0], g0.a[1] + d[1]]; o.b = [g0.b[0] + d[0], g0.b[1] + d[1]]; }
    else if (sel.t === 'item') { const s2 = snap(w); o.x = s2.p[0]; o.y = s2.p[1]; }
    else { o.x = +(g0.x + d[0]).toFixed(3); o.y = +(g0.y + d[1]).toFixed(3); }
    render(); return;
  }
  snapR = tool === 'select' || tool === 'pan' ? null : snap(w, draft && draft.pts && !['rect', 'ellipse', 'circle', 'ring', 'sector'].includes(draft.kind) ? draft.pts[draft.pts.length - 1] : null);
  render(); status();
});
svg.addEventListener('pointerup', e => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
  if (drag && drag.free && draft) {
    const tol = Math.max(0.02, 3 / view.s), pts = SH.simplify(draft.pts, tol);
    if (pts.length >= 3 && N.polyArea(pts) > 0.01) { const ctrl = pts.length > 40 ? SH.simplify(pts, tol * 2) : pts; const shape = { t: 'spline', ctrl: ctrl.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)]) }; addArea(SH.gen(shape), shape); }
    draft = null; drag = null; changed(); return;
  }
  if (drag && drag.rect && draft && draft.kind !== 'rect') {
    const pv = draftShape(snapR ? snapR.p : draft.pts[0]);
    if (pv) { addArea(pv.pts, pv.shape); draft = null; drag = null; changed(); return; }
    draft = null;
  }
  if (drag && drag.rect && draft) {
    const a = draft.pts[0], b = snapR ? snapR.p : a;
    if (Math.abs(b[0] - a[0]) > 0.05 && Math.abs(b[1] - a[1]) > 0.05) {
      snapshot();
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
      if (draft.tool === 'room') doc.walls.push({ id: nid('w'), pts: rect(x, y, w, h), t: opt.wallT, h: opt.wallH, z: lvlZ() });
      else { undoS.pop(); addArea(poly(x, y, w, h)); }
      draft = null; drag = null; changed(); return;
    }
    draft = null;
  }
  if (drag && drag.desel && !moved) { sel = null; changed(true); }
  else if (drag && (drag.move || drag.vx)) { if (moved) changed(); else undoS.pop(); }
  drag = null;
});
svg.addEventListener('dblclick', e => { if (draft) { e.preventDefault(); finish(); } });
svg.addEventListener('contextmenu', e => e.preventDefault());
svg.addEventListener('wheel', e => {
  e.preventDefault();
  const r = svg.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, f = Math.exp(-e.deltaY * 0.0015), ns = Math.max(5, Math.min(600, view.s * f));
  view.tx = cx - (cx - view.tx) * ns / view.s; view.ty = cy - (cy - view.ty) * ns / view.s; view.s = ns; render();
}, { passive: false });
function finish() {
  if (!draft || !draft.pts) return;
  const pts = draft.pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  if (draft.kind === 'wall' && pts.length >= 2) { snapshot(); doc.walls.push({ id: nid('w'), pts, t: opt.wallT, h: opt.wallH, z: lvlZ() }); }
  if (draft.kind === 'area' && pts.length >= 3) addArea(pts);
  if (draft.kind === 'spline' && pts.length >= 3) { const shape = { t: 'spline', ctrl: pts.map(p => [p[0], p[1]]) }; addArea(SH.gen(shape), shape); }
  if (draft.kind === 'strip' && pts.length >= 2) { const shape = { t: 'strip', path: pts.map(p => [p[0], p[1]]), w: opt.stripW, smooth: opt.stripSmooth }; addArea(SH.gen(shape), shape); }
  if (draft.kind === 'pipe' && pts.length >= 2) {
    snapshot();
    const z = opt.base + opt.pz, P = [];
    pts.forEach((p, i) => {
      const zs = draft.zs[draft.pts.indexOf(p)];
      // nối vào ống/thiết bị khác cao độ → tự thêm ống đứng
      if (i === 0 && zs != null && Math.abs(zs - z) > 0.15) { P.push([p[0], p[1], zs]); P.push([p[0], p[1], z]); }
      else if (i === pts.length - 1 && zs != null && Math.abs(zs - z) > 0.15) { P.push([p[0], p[1], z]); P.push([p[0], p[1], zs]); }
      else P.push([p[0], p[1], zs != null && (i === 0 || i === pts.length - 1) ? zs : z]);
    });
    const p = { id: nid('l'), type: opt.pipe, pts: P }; doc.pipes.push(p); sel = { t: 'pipe', id: p.id };
  }
  draft = null; changed();
}
function status() {
  const t = { select: 'Chọn / di chuyển', pan: 'Kéo màn hình', wall: 'Tường (nhấp đúp để kết thúc)', room: 'Phòng chữ nhật (kéo)', area: 'Vùng tưới: ' + ({ poly: 'đa giác, nhấp đúp để kết thúc', rect: 'chữ nhật, kéo chéo', circle: 'tròn, kéo từ tâm ra', ring: 'vành khuyên, kéo từ tâm ra', sector: 'hình quạt, nhấp tâm → điểm đầu cung → điểm cuối cung', ellipse: 'elip, kéo khung bao', spline: 'đường cong trơn qua các điểm, nhấp đúp để khép', free: 'vẽ tay, giữ chuột và vẽ', strip: 'dải theo tuyến, nhấp đúp để kết thúc' }[opt.ashape] || '') + (opt.hole ? ' · đang khoét lỗ' : ''), plant: 'Đặt cây (nhấp lên bản vẽ)', pipe: 'Ống (nhấp đúp/Enter để kết thúc)', emitter: 'Đặt béc', device: 'Đặt thiết bị', dim: 'Đo kích thước', note: 'Ghi chú' }[tool];
  stat.textContent = `x ${fm(cursor[0], 2)} · y ${fm(cursor[1], 2)} m · ${t}${snapR && snapR.kind ? ' · bắt: ' + snapR.kind : ''}${opt.ortho ? ' · thẳng góc' : ''}`;
}

/* ---------- Thanh công cụ ---------- */
const TOOLS = [['select', 'Chọn', 'V'], ['pan', 'Kéo', 'H'], ['wall', 'Tường', 'W'], ['room', 'Phòng', 'R'], ['area', 'Vùng tưới', 'A'], ['plant', 'Cây', 'C'], ['pipe', 'Ống', 'P'], ['emitter', 'Béc', 'E'], ['device', 'Thiết bị', 'D'], ['dim', 'Đo', 'M'], ['note', 'Ghi chú', 'T']];
function bar() {
  $('#cadTools').innerHTML = TOOLS.map(([k, t, h]) => `<button type="button" data-tool="${k}" aria-pressed="${tool === k}" title="${t}${h ? ' (' + h + ')' : ''}">${t}</button>`).join('');
  const ctx = $('#cadCtx');
  let h = '';
  if (tool === 'pipe') h = `<label>Loại ống <select id="cadPipe">${pipeOpts().map(g => `<optgroup label="${g.g}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.pipe ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Cách lắp <select id="cadMount">${[['0.02', 'Đặt sàn/đất'], ['-0.2', 'Âm đất 20 cm'], ['0.3', 'Chạy chân tường 30 cm'], ['1', 'Trên tường 1 m'], ['2.3', 'Treo giàn 2,3 m']].map(([v, t]) => `<option value="${v}"${+v === opt.pz ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="c"><input type="checkbox" id="cadHug"${opt.hug ? ' checked' : ''}> Bám sát mép tường</label><label>cách <input id="cadHugOff" type="number" step="0.01" value="${opt.hugOff}" style="width:70px"> m</label>`;
  else if (tool === 'emitter') h = `<label>Loại béc <select id="cadEm">${emOpts().map(g => `<optgroup label="${g.g}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.em ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><span class="hint">${esc(emHint(opt.em))}</span>`;
  else if (tool === 'device') h = `<label>Thiết bị <select id="cadDev">${DEV.map(([k, t]) => `<option value="${k}"${k === opt.dev ? ' selected' : ''}>${t}</option>`).join('')}</select></label><span class="hint">Đặt trên đường ống để thiết bị có tác dụng thủy lực.</span>`;
  else if (tool === 'area') h = `<span class="chips" role="group" aria-label="Kiểu vẽ vùng">${ASHAPES.map(([k, t]) => `<button type="button" data-ashape="${k}" aria-pressed="${opt.ashape === k}">${t}</button>`).join('')}</span>` + (opt.ashape === 'strip' ? `<label>Rộng <input id="cadStripW" type="number" step="0.05" value="${opt.stripW}" style="width:70px"> m</label><label class="c"><input type="checkbox" id="cadStripS"${opt.stripSmooth ? ' checked' : ''}> Uốn cong</label>` : '') + `<label class="c" title="Chọn một vùng trước, hình vẽ tiếp theo sẽ khoét thành lỗ trong vùng đó"><input type="checkbox" id="cadHole"${opt.hole ? ' checked' : ''}> Khoét lỗ vào vùng đang chọn</label>`;
  else if (tool === 'plant') h = `<label>Cây <select id="cadPlant">${plantOpts().map(g => `<optgroup label="${esc(g.g)}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.plant ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><span class="hint">${esc(plantHint(opt.plant))}</span>`;
  else if (tool === 'wall' || tool === 'room') h = `<label>Dày <input id="cadWT" type="number" step="0.01" value="${opt.wallT}" style="width:70px"> m</label><label>Cao <input id="cadWH" type="number" step="0.1" value="${opt.wallH}" style="width:70px"> m</label>`;
  else h = `<span class="hint">Chọn đối tượng để sửa thuộc tính; bấm vào điểm nối (dấu cam) để chọn co, tê, bịt.</span>`;
  ctx.innerHTML = h + `<label>Cao độ nền <input id="cadBase" type="number" step="0.1" value="${opt.base}" style="width:70px"> m</label>`;
}
const ASHAPES = [['poly', 'Đa giác'], ['rect', 'Chữ nhật'], ['circle', 'Tròn'], ['sector', 'Quạt'], ['ring', 'Vành khuyên'], ['ellipse', 'Elip'], ['spline', 'Đường cong'], ['free', 'Vẽ tay'], ['strip', 'Dải theo tuyến']];
const plantHint = k => { const p = PL.PLANTS[k]; return p ? `tán Ø${fm(p.d, 2)} m · cao ${fm(p.h, 1)} m · ${fm(p.need, p.need < 1 ? 2 : 1)} L/ngày${p.note ? ' · ' + p.note : ''}` : ''; };
const emHint = k => { const e = C.EMITTERS[k]; return e ? `${C.PATTERNS[e.pat]}${e.r ? ', R ' + fm(e.r, 1) + ' m' : ''} · hợp: ${e.plants.slice(0, 3).join(', ')}${e.note ? ` · ${e.src || 'ghi chú'}: ${e.note}` : ''}` : ''; };
function setTool(t) { if (draft) finish(); tool = t; draft = null; bar(); render(); status(); }
document.querySelector('#tab-mat-bang').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (b) { if (b.dataset.tool !== 'area') opt.hole = false; setTool(b.dataset.tool); return; }
  const as = e.target.closest('[data-ashape]'); if (as) { draft = null; opt.ashape = as.dataset.ashape; bar(); render(); status(); return; }
  const c = e.target.closest('[data-pcmd]'); if (!c) return;
  const k = c.dataset.pcmd;
  if (k === 'undo' && undoS.length) { redoS.push(JSON.stringify(doc)); restore(undoS.pop()); }
  if (k === 'redo' && redoS.length) { undoS.push(JSON.stringify(doc)); restore(redoS.pop()); }
  if (k === 'fit') fit();
  if (k === 'zin' || k === 'zout') { const W = svg.clientWidth / 2, H = svg.clientHeight / 2, f = k === 'zin' ? 1.3 : 1 / 1.3; view.tx = W - (W - view.tx) * f; view.ty = H - (H - view.ty) * f; view.s *= f; render(); }
  if (k === 'clear') { snapshot(); doc = norm({ name: 'Bản vẽ mới', maxLink: 3 }); opt.lvlId = ''; sel = null; changed(); fit(); }
  if (k === 'copy') { const j = JSON.stringify(doc); try { navigator.clipboard.writeText(j).then(() => toast('Đã sao chép bản vẽ (JSON)'), () => toast('Không sao chép được')); } catch (er) { toast('Không sao chép được'); } }
  if (k === 'paste') { const t = $('#cadImp'); t.hidden = !t.hidden; }
  if (k === 'load') { try { const d = JSON.parse($('#cadImpTxt').value); if (!Array.isArray(d.pipes)) throw 0; snapshot(); doc = norm(d); opt.lvlId = ''; sel = null; $('#cadImp').hidden = true; changed(); fit(); toast('Đã nạp bản vẽ'); } catch (er) { toast('JSON bản vẽ không hợp lệ'); } }
});
document.querySelector('#tab-mat-bang').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cadPipe') opt.pipe = t.value;
  if (t.id === 'cadMount') opt.pz = +t.value;
  if (t.id === 'cadHug') opt.hug = t.checked;
  if (t.id === 'cadHugOff') opt.hugOff = +t.value || 0;
  if (t.id === 'cadEm') { opt.em = t.value; bar(); }
  if (t.id === 'cadDev') opt.dev = t.value;
  if (t.id === 'cadPlant') { opt.plant = t.value; bar(); }
  if (t.id === 'cadStripW') opt.stripW = Math.max(0.05, +t.value || 0.6);
  if (t.id === 'cadStripS') opt.stripSmooth = t.checked;
  if (t.id === 'cadHole') { opt.hole = t.checked; status(); }
  if (t.id === 'cadLvl') { opt.lvlId = t.value; const l = doc.levels.find(x => x.id === t.value); if (l) opt.base = l.z; sel = null; bar(); render(); renderSide(); toast(l ? `Đang vẽ ${l.name}: đối tượng tầng khác mờ đi, cao độ nền ${fm(l.z, 2)} m` : 'Hiện mọi tầng'); }
  if (t.id === 'cadWT') opt.wallT = +t.value || 0.2;
  if (t.id === 'cadWH') opt.wallH = +t.value || 2.8;
  if (t.id === 'cadBase') opt.base = +t.value || 0;
  if (t.id === 'cadZone') { opt.zone = t.value; calc(); }
  if (t.id === 'cadSnap') opt.snap = t.checked;
  if (t.id === 'cadOrtho') opt.ortho = t.checked;
  if (t.id === 'cadGrid') { opt.grid = +t.value; render(); }
  if (t.id === 'cadSample') { const s = SAMPLES[t.value]; if (s) { snapshot(); doc = norm(s.make()); sel = null; opt.zone = 'all'; opt.lvlId = ''; opt.base = 0; bar(); changed(); fit(); toast('Đã mở mẫu: ' + s.name); } t.value = ''; }
  if (t.dataset.layer) { opt.L[t.dataset.layer] = t.checked ? 1 : 0; render(); }
});
document.addEventListener('keydown', e => {
  if (!document.querySelector('#tab-mat-bang').classList.contains('on')) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'SELECT' || tg.tagName === 'TEXTAREA')) return;
  if (e.key === 'Shift') shift = true;
  if (e.key === ' ') { space = true; e.preventDefault(); return; }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); document.querySelector(e.shiftKey ? '[data-pcmd="redo"]' : '[data-pcmd="undo"]').click(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); document.querySelector('[data-pcmd="redo"]').click(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const map = { v: 'select', h: 'pan', w: 'wall', r: 'room', a: 'area', c: 'plant', p: 'pipe', e: 'emitter', d: 'device', m: 'dim', t: 'note' };
  if (map[k]) { setTool(map[k]); e.preventDefault(); }
  else if (e.key === 'Escape') { if (draft && draft.pts && draft.pts.length > 1 && draft.kind !== 'rect' && draft.kind !== 'dim') finish(); else { draft = null; sel = null; opt.hole = false; if (tool === 'area') bar(); changed(true); } }
  else if (e.key === 'Enter') finish();
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); del(); }
  else if (k === 'g') { opt.snap = !opt.snap; $('#cadSnap').checked = opt.snap; toast('Bắt điểm: ' + (opt.snap ? 'bật' : 'tắt')); }
  else if (k === 'o') { opt.ortho = !opt.ortho; $('#cadOrtho').checked = opt.ortho; toast('Thẳng góc: ' + (opt.ortho ? 'bật' : 'tắt')); }
  else if (k === 'f') fit();
});
document.addEventListener('lib:change', () => { bar(); calc(); });
document.addEventListener('keyup', e => { if (e.key === 'Shift') shift = false; if (e.key === ' ') space = false; });

function toast(m) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

$('#cadSample').innerHTML = '<option value="">Mở bản vẽ mẫu…</option>' + Object.entries(SAMPLES).map(([k, s]) => `<option value="${k}">${esc(s.name)}</option>`).join('');
const roP = new ResizeObserver(() => { if (!svg.clientWidth) return; if (!roP.done) { roP.done = 1; fit(); } else render(); }); roP.observe(svg);
bar(); calc();
window.addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch (e) {} });
window.TuoiPlan = { drawExport: V => render(V), bounds, pipeCol, pipeW, icon: (k, it) => (ICON[k] || (() => ''))(it || {}), ST, get BOM() { return BOM; }, get FITS() { return FITS; }, get layers() { return opt.L; }, get zone() { return opt.zone; },
  get doc() { return doc; }, get G() { return G; }, get R() { return R; }, get IRR() { return IRR; }, solve: active => G ? N.solve(G, active) : null, fit, useEmitter: k => { opt.em = k; setTool('emitter'); toast('Bấm lên bản vẽ để đặt béc; bắt điểm vào ống để nối'); }, openSample: k => { const s = SAMPLES[k]; if (s) { doc = norm(s.make()); sel = null; opt.lvlId = ''; changed(); fit(); } },
  get PW() { return PW; }, nid, levels, vis,
  edit(fn, o) { snapshot(); fn(doc); if (o && o.sel) sel = o.sel; changed(o && o.noCalc); },
  commit(noCalc) { changed(noCalc); },
  setDoc(d, msg) { snapshot(); doc = norm(d); sel = null; opt.lvlId = ''; opt.base = 0; opt.zone = 'all'; bar(); changed(); fit(); if (msg) toast(msg); },
  plant: PLANT, select(t, id) { sel = { t, id }; sideTab = 'prop'; changed(true); }, toast };
}
