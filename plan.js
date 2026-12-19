/* Thẻ "Mặt bằng": trình vẽ kiểu CAD cho hệ thống tưới */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, BAR = M.BAR, SH = window.TuoiShape, PL = window.TuoiPlants, LY = window.TuoiLayout;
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
  stub: { name: 'Ban công: ống chờ ren trong Ø21 → bơm tăng áp → timer Orbit 3 cổng (chậu + phun sương)', make() {
    const Z = 0.4, tm = nid('t');
    const items = [
      { id: nid('s'), kind: 'source', src: 'stub', dn: 21, thread: 'female', bar: 1, x: 0.2, y: 0.2, z: Z, label: 'Ống chờ Ø21 ren trong' },
      { id: nid('f'), kind: 'filter', model: 'filter34', x: 0.5, y: 0.2, z: Z },
      { id: nid('p'), kind: 'pump', pump: 'dia100', x: 0.85, y: 0.2, z: Z },
      { id: tm, kind: 'timer', timer: 'orb3port', x: 1.2, y: 0.2, z: Z, label: 'Orbit 3 cổng' },
      { id: nid('v'), kind: 'valve', model: 'tport', zone: 1, tm, x: 1.5, y: 0.2, z: Z, label: 'Cổng 1' },
      { id: nid('v'), kind: 'valve', model: 'tport', zone: 2, tm, x: 1.5, y: 0.5, z: Z, label: 'Cổng 2' },
      { id: nid('v'), kind: 'valve', model: 'tport', zone: 3, tm, x: 1.5, y: 0.8, z: Z, label: 'Cổng 3' },
      { id: nid('q'), kind: 'prv', model: 'prv', set: 1.5, x: 1.65, y: 0.2, z: Z },
      { id: nid('q'), kind: 'prv', model: 'prv', set: 1.5, x: 1.7, y: 0.8, z: Z }
    ];
    const plants = [];
    for (let x = 2.2; x <= 5.65; x += 0.55) { items.push(E('pc4', x, 0.45, 0.25)); plants.push(PLANT('potM', x, 0.5, 0)); }
    for (let x = 2.3; x <= 5.7; x += 0.7) { items.push(E('mist6', x, 1.25, 2.3)); plants.push(PLANT('hangPot', x, 1.25, 0)); }
    for (let x = 2.4; x <= 5.7; x += 1.1) { items.push(E('adj8', x, 2.0, 0.5)); plants.push(PLANT('potL', x, 2.0, 0)); }
    return {
      name: 'Ban công ống chờ Ø21', maxLink: 1.5,
      walls: [{ id: nid('w'), pts: [[0, 0], [6, 0]], t: 0.2, h: 2.8 }, { id: nid('w'), pts: [[6, 0], [6, 2.5]], t: 0.2, h: 2.8 }, { id: nid('w'), pts: [[0, 2.5], [0, 0]], t: 0.2, h: 2.8 }, { id: nid('w'), pts: [[6, 2.5], [0, 2.5]], t: 0.12, h: 1.1 }],
      areas: [
        { id: nid('a'), name: 'K1 Chậu sát tường', plant: 'Chậu vừa', need: 2, pts: poly(1.9, 0.2, 4, 0.6) },
        { id: nid('a'), name: 'K2 Chậu treo phun sương', plant: 'Lan, dương xỉ', need: 1, pts: poly(1.9, 1.0, 4, 0.5) },
        { id: nid('a'), name: 'K3 Chậu lớn lan can', plant: 'Chậu lớn', need: 3, pts: poly(1.9, 1.65, 4, 0.7) }
      ],
      pipes: [
        { id: nid('l'), type: 'pvc21', pts: [[0.2, 0.2, Z], [0.5, 0.2, Z], [0.85, 0.2, Z], [1.2, 0.2, Z]], label: 'Ống chờ → lọc → bơm → timer' },
        { id: nid('l'), type: 'pe16', pts: [[1.2, 0.2, Z], [1.5, 0.2, Z], [1.65, 0.2, Z], [1.8, 0.2, Z], [1.8, 0.2, 0.02], [5.8, 0.2, 0.02]], label: 'K1 ống 16 nhỏ giọt chậu' },
        { id: nid('l'), type: 'pe16', pts: [[1.2, 0.2, Z], [1.35, 0.5, Z], [1.5, 0.5, Z], [1.7, 0.5, Z]], label: 'Ra cổng 2' },
        { id: nid('l'), type: 'pu6', pts: [[1.7, 0.5, Z], [1.7, 0.5, 2.3], [1.7, 1.25, 2.3], [5.8, 1.25, 2.3]], label: 'K2 ống 6 mm phun sương' },
        { id: nid('l'), type: 'pe16', pts: [[1.2, 0.2, Z], [1.35, 0.8, Z], [1.5, 0.8, Z], [1.7, 0.8, Z], [1.9, 0.8, Z], [1.9, 0.8, 0.02], [1.9, 2.25, 0.02], [5.8, 2.25, 0.02]], label: 'K3 ống 16 chân lan can' }
      ],
      items, plants, fits: {},
      dims: [{ id: nid('d'), a: [0, 0], b: [6, 0], off: -0.5 }, { id: nid('d'), a: [6, 0], b: [6, 2.5], off: 0.5 }],
      notes: [{ id: nid('n'), x: 0.2, y: 1.2, text: 'Chủ nhà chừa ống chờ Ø21 ren trong, áp ~1 bar' }, { id: nid('n'), x: 2.4, y: 1.55, text: 'Giàn treo 2,3 m' }]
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
const areaMem = new Map(), pipeMem = new Map();
function norm(d) { areaMem.clear(); pipeMem.clear(); ['walls', 'areas', 'pipes', 'items', 'dims', 'notes', 'plants', 'levels', 'deco', 'tags'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; }); d.fits = d.fits || {}; return d; }
norm(doc);
const view = { s: 50, tx: 40, ty: 40 };
let tool = 'select', sel = null, multi = [], draft = null, cursor = [0, 0], snapR = null, drag = null, shift = false, space = false, ctrl = false, lastOp = null, mv = null, pp0 = null, hoverX = null;
const opt = { auto: { mode: 'spray', em: 'popup', k: 100, row: 0.4, step: 0.3, pipe: 'pe16', pz: 0, clear: true, sp: 'potM', pmode: 'grid', psp: '', pclear: false }, srcKind: 'tap', ashape: 'poly', stripW: 0.6, stripSmooth: true, hole: false, plant: 'potM', lvlId: '', pipe: 'pe16', pz: 0.02, base: 0, em: 'pc4', dev: 'valve', devModel: 'sv24', wallT: 0.2, wallH: 2.8, snap: true, ortho: false, hug: true, hugOff: 0.06, grid: 0.1, zone: 'all', follow: true, copy: false,
  L: { grid: 1, deco: 1, walls: 1, areas: 1, cover: 1, plants: 1, pipes: 1, links: 1, fits: 1, items: 1, labels: 1, dims: 1, plen: 1, wdim: 1, flow: 0 } };
let G = null, R = null, FITS = [], IRR = null, BOM = null, PW = [];
const undoS = [], redoS = [];
function snapshot() { undoS.push(JSON.stringify(doc)); if (undoS.length > 80) undoS.shift(); redoS.length = 0; }
function restore(j) { doc = norm(JSON.parse(j)); sel = null; multi = []; changed(); }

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
  if (t === 'item' || t === 'plant' || t === 'wall' || t === 'area' || t === 'deco') return on(o.z);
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
  if (window.TuoiScene) for (const o of doc.deco || []) P.push(...window.TuoiScene.corners(o));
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
// Bắt điểm kiểu SketchUp: điểm cuối, trung điểm, giao điểm, trên cạnh, theo trục X/Y từ điểm trước, thẳng hàng với điểm khác
const SNAPCOL = { end: '#1f9d3a', mid: '#0aa5b5', int: '#222', edge: '#d4541b', axisX: '#d62d20', axisY: '#1f9d3a', align: '#7d4fd8', grid: '#0a62b5', hug: '#d4541b' };
function snap(w, from, o) {
  o = o || {};
  const tol = 11 / view.s, ex = o.ex || null, skip = (t, id) => ex && ex.has(t + ':' + id);
  let best = null;
  const cand = (p, kind, pri, z, col) => { const d = Math.hypot(p[0] - w[0], p[1] - w[1]); if (d < tol && (!best || pri < best.pri || (pri === best.pri && d < best.d))) best = { p: [p[0], p[1]], kind, d, pri, z, col }; };
  const guides = [];
  const vp = doc.pipes.filter(pp => vis('pipe', pp) && !skip('pipe', pp.id));
  const vw = doc.walls.filter(x => vis('wall', x) && !skip('wall', x.id)), va = doc.areas.filter(x => vis('area', x) && !skip('area', x.id));
  if (opt.snap) {
    for (const pp of vp) pp.pts.forEach((v, i) => { if (!(ex && ex.has('pv:' + pp.id + ':' + i))) cand(v, i === 0 || i === pp.pts.length - 1 ? 'điểm cuối ống' : 'đỉnh ống', 0, v[2], SNAPCOL.end); });
    for (const i of doc.items) if (vis('item', i) && !skip('item', i.id)) cand([i.x, i.y], i.kind === 'emitter' ? 'béc' : 'thiết bị', 0, i.z, SNAPCOL.end);
    for (const c of doc.plants) if (vis('plant', c) && !skip('plant', c.id)) cand([c.x, c.y], 'tâm cây', 0.5, c.z, SNAPCOL.end);
    for (const x of vw) x.pts.forEach(v => cand(v, 'góc tường', 1, undefined, SNAPCOL.end));
    for (const x of va) (x.shape ? SH.handles(x) : x.pts).forEach(v => cand(v, 'đỉnh vùng', 1, undefined, SNAPCOL.end));
    if (o.from) cand(o.from, 'điểm đầu', 1, undefined, SNAPCOL.end);
    const segs = [];
    for (const pp of vp) for (let i = 0; i + 1 < pp.pts.length; i++) segs.push({ a: pp.pts[i], b: pp.pts[i + 1], k: 'ống', pri: 2, pid: pp.id });
    for (const x of vw) for (let i = 0; i + 1 < x.pts.length; i++) segs.push({ a: x.pts[i], b: x.pts[i + 1], k: 'tường', pri: 2.4 });
    for (const x of va) if (!x.shape || x.shape.t === 'strip') { const P = x.pts; for (let i = 0; i < P.length; i++) segs.push({ a: P[i], b: P[(i + 1) % P.length], k: 'cạnh vùng', pri: 2.6 }); }
    if (!best || best.pri > 0.5) {
      const near = [];
      for (const sg of segs) {
        const L = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]); if (L < 1e-6) continue;
        if (L * view.s > 30) cand([(sg.a[0] + sg.b[0]) / 2, (sg.a[1] + sg.b[1]) / 2], 'trung điểm ' + sg.k, 1.5, sg.a[2] != null ? (sg.a[2] + (sg.b[2] || 0)) / 2 : undefined, SNAPCOL.mid);
        const r = N.projSeg(w, sg.a, sg.b); if (r.d < tol * 2.5) near.push(Object.assign({ r }, sg));
      }
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
        const x = inter(near[i], near[j]); if (!x) continue;
        const r1 = N.projSeg(x, near[i].a, near[i].b), r2 = N.projSeg(x, near[j].a, near[j].b);
        if (r1.d < 1e-3 && r2.d < 1e-3) cand(x, 'giao điểm', 1.2, near[i].pid ? r1.q[2] : near[j].pid ? r2.q[2] : undefined, SNAPCOL.int);
      }
      if (o.from || from) { const F0 = o.from || from; for (const sg of near) { const dx = sg.b[0] - sg.a[0], dy = sg.b[1] - sg.a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-9) continue; const t = ((F0[0] - sg.a[0]) * dx + (F0[1] - sg.a[1]) * dy) / L2; if (t < 0 || t > 1) continue; const f = [sg.a[0] + dx * t, sg.a[1] + dy * t]; if (Math.hypot(f[0] - F0[0], f[1] - F0[1]) < 0.05) continue; cand(f, 'vuông góc ' + sg.k, 1.3, sg.pid && sg.a[2] != null ? (sg.a[2] + ((sg.b[2] || 0) - sg.a[2]) * t) : undefined, SNAPCOL.int); } }
      for (const sg of near) if (sg.r.d < tol * 0.8) cand(sg.r.q, sg.k === 'ống' ? 'trên ống (chèn điểm)' : 'trên ' + sg.k, sg.pri, sg.pid ? sg.r.q[2] : undefined, SNAPCOL.edge);
    }
    if (opt.hug && ['pipe', 'emitter', 'device'].includes(tool) && (!best || best.pri > 1)) {
      const near = hugLines().map(l => Object.assign(l, { r: N.projSeg(w, l.a, l.b) })).filter(l => l.r.d < tol * 1.3);
      let corner = null;
      for (let i = 0; i < near.length && !corner; i++) for (let j = i + 1; j < near.length; j++) { if (Math.abs(near[i].u[0] * near[j].u[1] - near[i].u[1] * near[j].u[0]) < 0.2) continue; const x = inter(near[i], near[j]); if (x && Math.hypot(x[0] - w[0], x[1] - w[1]) < tol * 1.6) { corner = x; break; } }
      if (corner) best = { p: corner, kind: 'góc tường (sát mép)', pri: 1, d: 0, col: SNAPCOL.hug };
      else if (near.length) { const l = near.sort((a, b) => a.r.d - b.r.d)[0]; if (best && best.pri >= 2.3) best = null; cand(l.r.q, 'sát mép tường', 2.3, undefined, SNAPCOL.hug); }
    }
  }
  let p = best ? best.p : w.slice(), kind = best ? best.kind : '', col = best ? best.col : SNAPCOL.grid, axis = null;
  if (from && (opt.ortho || shift) && !(best && best.pri <= 1.5)) {
    const dx = p[0] - from[0], dy = p[1] - from[1], L = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4;
    const Lr = opt.snap ? Math.round(L / opt.grid) * opt.grid : L;
    p = [from[0] + Math.cos(a) * Lr, from[1] + Math.sin(a) * Lr]; kind = 'khóa góc 45°'; col = SNAPCOL.align;
    guides.push({ a: from, b: p, col });
  } else if (!best || best.pri >= 2) {
    // suy luận theo trục từ điểm trước
    if (from && opt.snap) {
      const dx = p[0] - from[0], dy = p[1] - from[1], L = Math.hypot(dx, dy);
      if (L > tol) {
        const ang = Math.abs(Math.atan2(dy, dx)) * 180 / Math.PI;
        if (ang < 4 || ang > 176) axis = 'x'; else if (Math.abs(ang - 90) < 4) axis = 'y';
        if (axis && best) { // trên ống/tường + theo trục: giao của trục với cạnh đó
          axis = null;
        }
        if (axis === 'x') { p = [p[0], from[1]]; kind = 'theo trục X'; col = SNAPCOL.axisX; }
        if (axis === 'y') { p = [from[0], p[1]]; kind = 'theo trục Y'; col = SNAPCOL.axisY; }
      }
    }
    // thẳng hàng với điểm khác (đường chấm)
    if (opt.snap && !best && !o.noAlign) {
      const keys = [];
      for (const pp of vp) for (const v of pp.pts) keys.push(v);
      for (const i of doc.items) if (vis('item', i) && !skip('item', i.id) && i.kind !== 'emitter') keys.push([i.x, i.y]);
      for (const x of vw) for (const v of x.pts) keys.push(v);
      if (from) keys.push(from);
      let bx = null, by = null;
      for (const k of keys) {
        if (Math.hypot(k[0] - p[0], k[1] - p[1]) < tol) continue;
        const ddx = Math.abs(k[0] - p[0]), ddy = Math.abs(k[1] - p[1]);
        if (axis !== 'y' && ddx < tol * 0.7 && (!bx || ddx < bx.d)) bx = { k, d: ddx };
        if (axis !== 'x' && ddy < tol * 0.7 && (!by || ddy < by.d)) by = { k, d: ddy };
      }
      if (bx) { p = [bx.k[0], p[1]]; guides.push({ a: bx.k, b: p, col: SNAPCOL.axisY, dash: 1 }); }
      if (by) { p = [p[0], by.k[1]]; guides.push({ a: by.k, b: p, col: SNAPCOL.axisX, dash: 1 }); }
      if (bx || by) { kind = (kind ? kind + ' · ' : '') + 'thẳng hàng điểm'; if (!axis) col = SNAPCOL.align; }
    }
    if (axis) guides.push({ a: from, b: p, col });
    if (!best && !axis && !guides.length && opt.snap) { p = [Math.round(w[0] / opt.grid) * opt.grid, Math.round(w[1] / opt.grid) * opt.grid]; kind = 'lưới'; }
  }
  return { p: [+p[0].toFixed(3), +p[1].toFixed(3)], kind, z: best ? best.z : undefined, col, guides, pri: best ? best.pri : 9 };
}

/* ---------- Thao tác nhanh: ống dọc tường, offset ống, rải béc theo đoạn, kéo đoạn ống ---------- */
// tìm đường đi dọc mép tường giữa hai điểm nằm trên mép (đồ thị các góc trong/góc ngoài)
function hugRoute(P, Q) {
  const Ls = hugLines(), tol = 0.015, nodes = [], adj = [], lineN = Ls.map(() => []);
  const tOn = (l, p) => (p[0] - l.a[0]) * l.u[0] + (p[1] - l.a[1]) * l.u[1], len = l => Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]);
  const node = p => { let i = nodes.findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2e-3); if (i < 0) { i = nodes.length; nodes.push([p[0], p[1]]); adj.push([]); } return i; };
  for (let i = 0; i < Ls.length; i++) for (let j = i + 1; j < Ls.length; j++) {
    const A = Ls[i], B = Ls[j]; if (Math.abs(A.u[0] * B.u[1] - A.u[1] * B.u[0]) < 0.2) continue;
    const x = inter(A, B); if (!x) continue;
    const ta = tOn(A, x), tb = tOn(B, x), La = len(A), Lb = len(B), e = 2e-3;
    if (ta < -e || ta > La + e || tb < -e || tb > Lb + e) continue;
    const ea = ta < e || ta > La - e, eb = tb < e || tb > Lb - e; if (ea !== eb) continue; // bỏ giao chéo mép trong – mép ngoài
    const n = node(x); lineN[i].push({ t: ta, n }); lineN[j].push({ t: tb, n });
  }
  const put = p => { let b = null; Ls.forEach((l, i) => { const r = N.projSeg(p, l.a, l.b); if (r.d < tol && (!b || r.d < b.d)) b = { i, d: r.d }; }); if (!b) return -1; const n = node(p); lineN[b.i].push({ t: tOn(Ls[b.i], p), n }); return n; };
  const s0 = put(P), e0 = put(Q); if (s0 < 0 || e0 < 0 || s0 === e0) return null;
  for (const L of lineN) { L.sort((a, b) => a.t - b.t); for (let k = 0; k + 1 < L.length; k++) { const w = L[k + 1].t - L[k].t; if (L[k].n === L[k + 1].n) continue; adj[L[k].n].push([L[k + 1].n, w]); adj[L[k + 1].n].push([L[k].n, w]); } }
  const D = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set(); D[s0] = 0;
  for (;;) { let u = -1; for (let i = 0; i < nodes.length; i++) if (!done.has(i) && D[i] < Infinity && (u < 0 || D[i] < D[u])) u = i; if (u < 0 || u === e0) break; done.add(u); for (const [v, w] of adj[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; prev[v] = u; } }
  if (D[e0] === Infinity) return null;
  const path = []; for (let v = prev[e0]; v >= 0 && v !== s0; v = prev[v]) path.unshift(nodes[v]);
  return path.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)]);
}
// đường song song cách d (d > 0: bên trái theo chiều vẽ), góc vát theo giao tuyến
function offsetPts(P, d) {
  const n = P.length, U = [];
  for (let i = 0; i + 1 < n; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); U.push(L > 1e-6 ? [(b[0] - a[0]) / L, (b[1] - a[1]) / L] : null); }
  for (let i = 0; i < U.length; i++) if (!U[i]) U[i] = U[i - 1] || U.slice(i + 1).find(Boolean) || [1, 0];
  return P.map((p, i) => {
    const u0 = i > 0 ? U[i - 1] : null, u1 = i < n - 1 ? U[i] : null; let nn;
    if (u0 && u1) { const n0 = [-u0[1], u0[0]], n1 = [-u1[1], u1[0]], m = [n0[0] + n1[0], n0[1] + n1[1]], ml = Math.hypot(m[0], m[1]); if (ml < 1e-6) nn = n1; else { const c = Math.max(0.25, (m[0] * n1[0] + m[1] * n1[1]) / ml); nn = [m[0] / ml / c, m[1] / ml / c]; } }
    else { const u = u0 || u1; nn = [-u[1], u[0]]; }
    return [+(p[0] + nn[0] * d).toFixed(3), +(p[1] + nn[1] * d).toFixed(3)].concat(p.length > 2 ? [p[2]] : []);
  });
}
function offsetPipe(o, d, copy) {
  const pts = offsetPts(o.pts, d);
  if (copy) { const n = JSON.parse(JSON.stringify(o)); n.id = nid('l'); n.pts = pts; delete n.autoDv; doc.pipes.push(n); return n; }
  o.pts = pts; return o;
}
// vị trí theo chiều dài cong trên ống (chỉ tính phần nằm ngang)
function pipeCum(p) { const c = [0]; for (let i = 0; i + 1 < p.pts.length; i++) c.push(c[i] + Math.hypot(p.pts[i + 1][0] - p.pts[i][0], p.pts[i + 1][1] - p.pts[i][1])); return c; }
function pipeAt(p, sArc) {
  const c = pipeCum(p); let i = 0; while (i < c.length - 2 && c[i + 1] < sArc) i++;
  const a = p.pts[i], b = p.pts[i + 1], L = c[i + 1] - c[i] || 1e-9, t = Math.max(0, Math.min(1, (sArc - c[i]) / L));
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: (+a[2] || 0) + ((+b[2] || 0) - (+a[2] || 0)) * t, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] };
}
function pipeNear(w, tolPx) {
  let best = null;
  for (const p of doc.pipes) if (vis('pipe', p)) { const c = pipeCum(p); for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], b = p.pts[i + 1], r = N.projSeg(w, a, b); if (!best || r.d < best.d) best = { d: r.d, p, s: c[i] + r.t * (c[i + 1] - c[i]), q: r.q }; } }
  return best && best.d < (tolPx || 14) / view.s ? best : null;
}
let spr = null; // điểm đầu đang chọn của công cụ Rải béc
function spreadApply(p, s0, s1, n) {
  const e = C.EMITTERS[opt.em] || C.EMITTERS.pc4, a = Math.min(s0, s1), b = Math.max(s0, s1), L = b - a, off = e.inline ? 0 : Math.max(0, +opt.spOff || 0), dz = e.inline ? 0 : (e.h || 0);
  const T = opt.spEnds !== false ? (n === 1 ? [a + L / 2] : Array.from({ length: n }, (_, k) => a + k * L / (n - 1))) : Array.from({ length: n }, (_, k) => a + (k + 0.5) * L / n);
  let j = 0;
  for (const t of T) { const q = pipeAt(p, t), sd = opt.spSide === 'right' ? -1 : opt.spSide === 'zig' ? (j % 2 ? -1 : 1) : 1; j++; doc.items.push(E(opt.em, +(q.x - q.u[1] * off * sd).toFixed(3), +(q.y + q.u[0] * off * sd).toFixed(3), +(q.z + dz).toFixed(3))); }
  return { n: T.length, sp: n > 1 ? L / (opt.spEnds !== false ? n - 1 : n) : 0, L };
}
function spreadClick(e, w) {
  const h = pipeNear(w); if (!h) { toast('Nhấp lên đường ống để chọn điểm đầu đoạn rải béc'); return; }
  if (!spr || spr.p !== h.p) { spr = { p: h.p, s: h.s, q: h.q }; toast('Đã chọn điểm đầu · nhấp điểm cuối trên cùng ống (có bắt điểm đỉnh ống, đầu ống)'); render(); return; }
  // bắt về đỉnh/đầu ống gần nhất
  let s1 = h.s; const c = pipeCum(h.p); for (const v of c) if (Math.abs(v - s1) * view.s < 10) s1 = v;
  const L = Math.abs(s1 - spr.s); if (L < 0.02) { toast('Đoạn quá ngắn'); return; }
  const em = C.EMITTERS[opt.em] || C.EMITTERS.pc4, sp0 = em.inline ? 0.3 : em.r ? em.r : 0.4, nDef = Math.max(1, Math.round(L / sp0) + (opt.spEnds !== false ? 1 : 0)), p = spr.p, s0 = spr.s;
  numEdit(e, nDef, `Số béc rải trên đoạn ${fm(L, 2)} m`, v => { snapshot(); const n = Math.max(1, Math.round(v)), r = spreadApply(p, s0, s1, n); spr = null; toast(`Đã rải ${r.n} ${em.name} trên ${fm(r.L, 2)} m · cách đều ${fm(r.sp, 2)} m`); changed(); }, true);
  // ô nhập mặc định = số gợi ý: Enter là rải luôn
  const i0 = document.querySelector('.plenin'); if (i0) { i0.step = '1'; i0.min = '1'; i0.value = nDef; i0.select(); }
}
// kéo một đoạn ống song song (hai đỉnh của đoạn dời theo pháp tuyến)
let segLast = null;
function segMove(o, i, a0, b0, n, d) {
  // kèm các đỉnh trùng vị trí (ống đứng) ở hai đầu đoạn
  const same = (j, q) => o.pts[j] && Math.hypot(o.pts[j][0] - q[0], o.pts[j][1] - q[1]) < 1e-3;
  const mv = (j, q) => { o.pts[j][0] = +(q[0] + n[0] * d).toFixed(3); o.pts[j][1] = +(q[1] + n[1] * d).toFixed(3); };
  const S = segMove.idx && segMove.idx.o === o && segMove.idx.i === i ? segMove.idx : (segMove.idx = { o, i, A: [], B: [] });
  if (!S.A.length) { for (let j = i; j >= 0 && same(j, a0); j--) S.A.push(j); for (let j = i + 1; j < o.pts.length && same(j, b0); j++) S.B.push(j); }
  for (const j of S.A) mv(j, a0); for (const j of S.B) mv(j, b0);
}
/* ---------- Chèn điểm vào ống khi đặt thiết bị / nối ống ---------- */
function splitPipeAt(p, o) {
  o = o || {}; const out = [], tol = o.tol || 0.03;
  for (const pp of doc.pipes) {
    if (o.skip && o.skip.has(pp.id)) continue;
    if (pp.pts.some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < tol && (p[2] == null || Math.abs((v[2] || 0) - p[2]) < 0.2))) continue;
    for (let i = 0; i + 1 < pp.pts.length; i++) {
      const r = N.projSeg(p, pp.pts[i], pp.pts[i + 1]);
      if (r.d < tol && r.t > 1e-3 && r.t < 1 - 1e-3 && (p[2] == null || Math.abs(r.q[2] - p[2]) < 0.2)) { pp.pts.splice(i + 1, 0, [+r.q[0].toFixed(3), +r.q[1].toFixed(3), +r.q[2].toFixed(3)]); out.push({ pid: pp.id, vi: i + 1 }); break; }
    }
  }
  return out;
}

/* ---------- Di chuyển có kéo theo đối tượng nối (ống, thiết bị trên ống) ---------- */
const HYDK = new Set(['source', 'pump', 'valve', 'filter', 'prv', 'check', 'ball', 'gauge', 'meter', 'venturi', 'psw', 'tankP', 'air']);
function mover(list, o) {
  o = o || {};
  const objs = list.map(s => ({ s, o: find(s) })).filter(x => x.o);
  const pvSel = o.vertex; // { pid, vi } chỉ dời một đỉnh
  const follow = opt.follow !== false && !o.noFollow;
  if (follow) {
    // chèn điểm ở chỗ thiết bị nằm giữa đoạn ống, chỗ ống khác chạm giữa đoạn ống đang dời
    for (const { s, o: it } of objs) if (s.t === 'item' && HYDK.has(it.kind)) splitPipeAt([it.x, it.y, +it.z || 0]);
    for (const { s, o: pp } of objs) if (s.t === 'pipe') {
      const others = doc.pipes.filter(q => q.id !== pp.id);
      for (const q of others) for (const v of [q.pts[0], q.pts[q.pts.length - 1]]) splitPipeAt([v[0], v[1], v[2] || 0], { skip: new Set(others.map(x => x.id)) });
      for (const it of doc.items) if (HYDK.has(it.kind)) splitPipeAt([it.x, it.y, +it.z || 0], { skip: new Set(others.map(x => x.id)) });
    }
  }
  const orig = objs.map(x => ({ s: x.s, o: x.o, g: JSON.parse(JSON.stringify(x.o)) }));
  const ids = new Set(list.map(s => s.t + ':' + s.id));
  const keys = [];
  if (pvSel) { const pp = doc.pipes.find(q => q.id === pvSel.pid); if (pp) keys.push(pp.pts[pvSel.vi]); }
  else for (const { s, o: x } of objs) { if (s.t === 'item' && (HYDK.has(x.kind) || x.kind === 'emitter')) keys.push([x.x, x.y, +x.z || 0]); if (s.t === 'pipe') x.pts.forEach(v => keys.push(v)); }
  const fol = [], folIt = [];
  if (follow) {
    for (const k of keys) {
      for (const pp of doc.pipes) pp.pts.forEach((v, i) => {
        if (ids.has('pipe:' + pp.id) && !pvSel) return;
        if (pvSel && pp.id === pvSel.pid && i === pvSel.vi) return;
        if (Math.hypot(v[0] - k[0], v[1] - k[1]) < 0.03 && Math.abs((v[2] || 0) - (k[2] || 0)) < 0.16 && !fol.some(f => f.v === v)) fol.push({ v, g: v.slice() });
      });
      for (const it of doc.items) {
        if (ids.has('item:' + it.id) || folIt.some(f => f.o === it) || !HYDK.has(it.kind)) continue;
        if (Math.hypot(it.x - k[0], it.y - k[1]) < 0.03 && Math.abs((+it.z || 0) - (k[2] || 0)) < 0.25) folIt.push({ o: it, g: [it.x, it.y, +it.z || 0] });
      }
    }
    // béc nằm trên ống đang dời (dây nhỏ giọt, béc ren trên ống) đi theo ống
    for (const { s, o: pp } of objs) if (s.t === 'pipe') for (const it of doc.items) {
      if (it.kind !== 'emitter' || ids.has('item:' + it.id) || folIt.some(f => f.o === it)) continue;
      const sp = C.EMITTERS[it.em] || {};
      if (!(sp.inline || sp.conn === 'thread')) continue;
      for (let i = 0; i + 1 < pp.pts.length; i++) if (N.projSeg([it.x, it.y], pp.pts[i], pp.pts[i + 1]).d < 0.03) { folIt.push({ o: it, g: [it.x, it.y, +it.z || 0] }); break; }
    }
  }
  // dời vùng thì béc, cây, ống trong vùng đi theo
  if (!o.noFollow && !pvSel) for (const { s, o: ar } of objs) if (s.t === 'area') {
    const m = { pts: ar.pts.map(v => v.slice()), z: +ar.z || 0 };
    for (const it of doc.items) if (!ids.has('item:' + it.id) && !folIt.some(f => f.o === it) && inOld(m, it.x, it.y, +it.z || 0)) folIt.push({ o: it, g: [it.x, it.y, +it.z || 0] });
    for (const c of doc.plants) if (!ids.has('plant:' + c.id) && !folIt.some(f => f.o === c) && inOld(m, c.x, c.y, +c.z || 0)) folIt.push({ o: c, g: [c.x, c.y, +c.z || 0] });
    for (const pp of doc.pipes) if (!ids.has('pipe:' + pp.id)) for (const v of pp.pts) if (inOld(m, v[0], v[1], v[2] || 0) && !fol.some(f => f.v === v)) fol.push({ v, g: v.slice() });
  }
  const ex = new Set(ids);
  for (const { o: it } of folIt) ex.add((it.kind ? 'item:' : 'plant:') + it.id);
  if (pvSel) ex.add('pv:' + pvSel.pid + ':' + pvSel.vi);
  const R3 = v => +v.toFixed(3);
  return {
    ex, n: fol.length + folIt.length,
    apply(d) {
      const dx = d[0] || 0, dy = d[1] || 0, dz = d[2] || 0;
      if (pvSel) { const pp = doc.pipes.find(q => q.id === pvSel.pid), g = orig.find(x => x.s.t === 'pipe' && x.s.id === pvSel.pid); if (pp && g) { const v = g.g.pts[pvSel.vi]; pp.pts[pvSel.vi] = [R3(v[0] + dx), R3(v[1] + dy), R3((v[2] || 0) + dz)]; } }
      else for (const { s, o: x, g } of orig) {
        if (s.t === 'area') { SH.moveArea(x, g, dx, dy); if (dz) x.z = R3((+g.z || 0) + dz); }
        else if (s.t === 'pipe') x.pts = g.pts.map(v => [R3(v[0] + dx), R3(v[1] + dy), R3((v[2] || 0) + dz)]);
        else if (s.t === 'wall') { x.pts = g.pts.map(v => [R3(v[0] + dx), R3(v[1] + dy)]); if (dz) x.z = R3((+g.z || 0) + dz); }
        else if (s.t === 'dim') { x.a = [R3(g.a[0] + dx), R3(g.a[1] + dy)]; x.b = [R3(g.b[0] + dx), R3(g.b[1] + dy)]; }
        else { x.x = R3(g.x + dx); x.y = R3(g.y + dy); if (dz && (s.t === 'item' || s.t === 'plant' || s.t === 'deco')) x.z = R3((+g.z || 0) + dz); }
      }
      for (const f of fol) { f.v[0] = R3(f.g[0] + dx); f.v[1] = R3(f.g[1] + dy); f.v[2] = R3((f.g[2] || 0) + dz); }
      for (const f of folIt) { f.o.x = R3(f.g[0] + dx); f.o.y = R3(f.g[1] + dy); if (dz) f.o.z = R3(f.g[2] + dz); }
      for (const { s, o: x } of orig) if (s.t === 'area') memArea(x);
    }
  };
}
// danh sách đang chọn (chọn nhiều + đối tượng chính)
const selList = () => { const L = multi.slice(); if (sel && sel.id && !L.some(x => x.t === sel.t && x.id === sel.id)) L.push({ t: sel.t, id: sel.id }); return L; };
function copyObjs(list, d) {
  const out = [];
  for (const s of list) {
    const o = find(s); if (!o) continue;
    const n = JSON.parse(JSON.stringify(o)); n.id = nid(s.t[0]); listOf(s.t).push(n);
    out.push({ t: s.t, id: n.id });
  }
  const m = mover(out, { noFollow: true }); m.apply(d); return out;
}

/* ---------- Vẽ ---------- */
const ST = { ok: '#2fbf5b', low: '#f0a400', dry: '#e0352b', high: '#c04fd8', off: '#9aa7b2' };
const ICON = {
  source: it => it.src === 'stub' ? '<rect x="-11" y="-5" width="12" height="10" fill="#9aa6ae" stroke="#0a62b5" stroke-width="1.5"/><path d="M1 -6v12M4 -6v12M7 -6v12" stroke="#0a62b5" stroke-width="2"/><path d="M-11 -9v18" stroke="#5b6670" stroke-width="3"/><text x="2" y="-10" text-anchor="middle" font-size="8" font-weight="700" fill="#0a62b5">Ø' + (it.dn || 21) + '</text>' : it.src === 'tap' ? '<rect x="-10" y="-7" width="16" height="14" rx="3" fill="#0a62b5"/><path d="M6 -3h7v9" fill="none" stroke="#0a62b5" stroke-width="3"/>' :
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
// vật liệu: màu ống, thân phụ kiện, mép, vành nối, vệt sáng
const MAT = fam => /^pvc/.test(fam) ? { pipe: '#8d99a3', hi: '#eef3f6', body: '#eef1f3', edge: '#5d6a73', rim: '#c3cbd1', name: 'PVC' }
  : /^ppr/.test(fam) ? { pipe: '#2e8b57', hi: '#9fe0bb', body: '#3c9e66', edge: '#17502f', rim: '#2a7d4f', name: 'PPR' }
  : /^push/.test(fam) ? { pipe: '#4a90c2', hi: '#d7ecfa', body: '#f3f6f8', edge: '#2b6a97', rim: '#3a86c9', name: 'cắm nhanh' }
  : /^pe(20|25|32|40|50)/.test(fam) ? { pipe: '#2a3a44', hi: '#8a9aa4', body: '#20292f', edge: '#06090b', rim: '#2f78d0', name: 'HDPE nối nhanh' }
  : /^pe/.test(fam) ? { pipe: '#2a3a44', hi: '#8a9aa4', body: '#353d43', edge: '#06090b', rim: '#5a656e', name: 'LDPE nối gai' }
  : { pipe: '#111111', hi: '#777777', body: '#1e1e1e', edge: '#000000', rim: '#444444', name: 'dây' };
const matOf = t => MAT((C.PIPES[t] || C.PIPES.pe16).fam || t);
// ký hiệu phụ kiện vẽ theo hướng ống, cỡ theo đường kính ngoài thật (không nhỏ hơn nét ống), màu theo vật liệu
function fitSVG(f, s) {
  const pa = C.PIPES[f.pa] || C.PIPES.pe16, m = matOf(f.pa), pw = pipeW(f.pa);
  const rOf = t => { const p = C.PIPES[t] || pa; return Math.max(p.od * 0.66 / 1000 * s, pipeW(t) * 0.85 + 1.2); };
  const r = rOf(f.pa), L = Math.max(pa.od * 1.4 / 1000 * s, r * 1.9 + 1.5);
  const dirs = f.dirs || [], hz = dirs.filter(d => Math.hypot(d.v[0], d.v[1]) > 0.3), vt = dirs.filter(d => Math.hypot(d.v[0], d.v[1]) <= 0.3);
  const ang = v => (Math.atan2(v[1], v[0]) * 180 / Math.PI).toFixed(1), n2 = v => (+v).toFixed(2);
  const sw = Math.max(0.6, Math.min(1.1, r * 0.18));
  const stub = (a, rr, LL, mm) => { const rim = Math.max(1.4, LL * 0.2); return `<g transform="rotate(${a})"><rect x="0" y="${n2(-rr)}" width="${n2(LL)}" height="${n2(2 * rr)}" rx="${n2(Math.min(1.2, rr * 0.25))}" fill="${mm.body}" stroke="${mm.edge}" stroke-width="${sw}"/><rect x="${n2(LL - rim)}" y="${n2(-rr - 0.7)}" width="${n2(rim)}" height="${n2(2 * rr + 1.4)}" rx="0.7" fill="${mm.rim}" stroke="${mm.edge}" stroke-width="${sw * 0.8}"/><path d="M${n2(rr * 0.4)} ${n2(-rr * 0.42)}H${n2(LL - rim - 0.6)}" stroke="${mm.hi}" stroke-width="${n2(Math.max(0.5, rr * 0.26))}" stroke-linecap="round" opacity=".75"/></g>`; };
  const hub = rr => `<circle r="${n2(rr)}" fill="${m.body}" stroke="${m.edge}" stroke-width="${sw}"/><path d="M${n2(-rr * 0.5)} ${n2(-rr * 0.45)}a${n2(rr * 0.7)} ${n2(rr * 0.7)} 0 0 1 ${n2(rr * 0.85)} ${n2(-rr * 0.12)}" fill="none" stroke="${m.hi}" stroke-width="${n2(Math.max(0.5, rr * 0.25))}" stroke-linecap="round" opacity=".75"/>`;
  const riser = d => `<circle r="${n2(r * 0.72)}" fill="${matOf(d.t).pipe}" stroke="${m.edge}" stroke-width="${sw}"/>${d.v[2] > 0 ? `<circle r="${n2(Math.max(0.8, r * 0.22))}" fill="#fff"/>` : `<path d="M${n2(-r * 0.38)} ${n2(-r * 0.38)}L${n2(r * 0.38)} ${n2(r * 0.38)}M${n2(r * 0.38)} ${n2(-r * 0.38)}L${n2(-r * 0.38)} ${n2(r * 0.38)}" stroke="#fff" stroke-width="${n2(Math.max(0.7, r * 0.16))}"/>`}`;
  let g = '';
  const k = f.kind;
  if (f.link) {
    // khởi thủy / tê ren gắn béc trên thân ống: vòng ôm ống + ngõ ra nhỏ theo hướng dây
    const h = hz[0] ? ang(hz[0].v) : 0, rs = Math.max(1.6, rOf(f.pb) * 0.8), lm = matOf(f.pb);
    if (k === 'saddle') g += `<g transform="rotate(${h})"><rect x="${n2(-r * 0.7)}" y="${n2(-r * 1.25)}" width="${n2(r * 1.4)}" height="${n2(r * 2.5)}" rx="1" fill="${m.body}" stroke="${m.edge}" stroke-width="${sw}"/></g><circle r="${n2(r * 0.55)}" fill="${m.rim}" stroke="${m.edge}" stroke-width="${sw}"/>`;
    else g += (f.ld ? stub(ang(f.ld), rs * 0.75, Math.max(3, rs * 2.4), lm) : '') + `<circle r="${n2(rs * 1.15)}" fill="#1b1b1b" stroke="#000" stroke-width="0.6"/><circle r="${n2(rs * 0.5)}" fill="${m.rim}"/>`;
    return g;
  }
  if (k === 'cap') {
    const a = hz[0] ? ang(hz[0].v) : 0;
    g += `<g transform="rotate(${a})"><path d="M${n2(L * 0.55)} ${n2(-r)}H${n2(-L * 0.15)}a${n2(r * 0.7)} ${n2(r)} 0 0 0 0 ${n2(2 * r)}H${n2(L * 0.55)}Z" fill="${m.body}" stroke="${m.edge}" stroke-width="${sw}"/><rect x="${n2(L * 0.42)}" y="${n2(-r - 0.7)}" width="${n2(Math.max(1.4, L * 0.15))}" height="${n2(2 * r + 1.4)}" rx="0.7" fill="${m.rim}" stroke="${m.edge}" stroke-width="${sw * 0.8}"/><path d="M${n2(-L * 0.05)} ${n2(-r * 0.42)}H${n2(L * 0.36)}" stroke="${m.hi}" stroke-width="${n2(Math.max(0.5, r * 0.26))}" stroke-linecap="round" opacity=".75"/></g>`;
    return g + (vt[0] ? riser(vt[0]) : '');
  }
  if (k === 'reducer' && dirs.length >= 2) {
    const big = dirs.find(d => d.t === f.pa) || dirs[0], sm = dirs.find(d => d !== big) || dirs[1], r2 = rOf(sm.t);
    const hv = Math.hypot(big.v[0], big.v[1]) > 0.3 ? big.v : Math.hypot(sm.v[0], sm.v[1]) > 0.3 ? sm.v.map(c => -c) : null;
    if (!hv) return hub(r) + riser(big);
    g += `<g transform="rotate(${ang(hv)})"><path d="M${n2(L)} ${n2(-r)}V${n2(r)}H${n2(L * 0.15)}L${n2(-L * 0.45)} ${n2(r2)}H${n2(-L * 0.9)}V${n2(-r2)}H${n2(-L * 0.45)}L${n2(L * 0.15)} ${n2(-r)}Z" fill="${m.body}" stroke="${m.edge}" stroke-width="${sw}"/><rect x="${n2(L * 0.8)}" y="${n2(-r - 0.7)}" width="${n2(Math.max(1.4, L * 0.2))}" height="${n2(2 * r + 1.4)}" rx="0.7" fill="${m.rim}" stroke="${m.edge}" stroke-width="${sw * 0.8}"/><path d="M${n2(-L * 0.8)} ${n2(-r2 * 0.4)}H${n2(-L * 0.45)}L${n2(L * 0.15)} ${n2(-r * 0.42)}H${n2(L * 0.72)}" fill="none" stroke="${m.hi}" stroke-width="${n2(Math.max(0.5, r2 * 0.3))}" stroke-linecap="round" opacity=".75"/></g>`;
    return g;
  }
  if (k === 'male' || k === 'female' || k === 'coupling' || k === 'valve') {
    for (const d of hz) g += stub(ang(d.v), r, L, matOf(d.t));
    if (k === 'valve') g += hub(r * 1.15) + `<rect x="${n2(-r * 0.35)}" y="${n2(-r * 2.6)}" width="${n2(r * 0.7)}" height="${n2(r * 2.2)}" rx="0.8" fill="#d62d20" stroke="#7a1610" stroke-width="${sw}"/>`;
    else if (k !== 'coupling') { const R6 = r * 1.18; let hx = ''; for (let i = 0; i < 6; i++) { const t = Math.PI / 6 + i * Math.PI / 3; hx += (i ? 'L' : 'M') + n2(R6 * Math.cos(t)) + ' ' + n2(R6 * Math.sin(t)); } g += `<path d="${hx}Z" fill="${k === 'male' ? '#d8dde1' : m.body}" stroke="${m.edge}" stroke-width="${sw}"/><circle r="${n2(r * 0.55)}" fill="none" stroke="${m.edge}" stroke-width="${sw * 0.7}" stroke-dasharray="1 0.8"/>`; }
    return g + vt.map(riser).join('');
  }
  if (k === 'start') {
    const big = dirs.find(d => d.t === f.pa), sm = dirs.filter(d => d.t !== f.pa), rs = Math.max(1.6, rOf(f.pb) * 0.8);
    for (const d of sm) if (Math.hypot(d.v[0], d.v[1]) > 0.3) g += stub(ang(d.v), rs * 0.75, Math.max(3, rs * 2.4), matOf(d.t));
    return g + `<circle r="${n2(rs * 1.2)}" fill="#1b1b1b" stroke="#000" stroke-width="0.6"/><circle r="${n2(rs * 0.5)}" fill="${m.rim}"/>` + (big && Math.hypot(big.v[0], big.v[1]) <= 0.3 ? riser(big) : '');
  }
  // co, tê, tê giảm, thập: vành nối theo từng hướng ống + thân giữa
  for (const d of hz) g += stub(ang(d.v), rOf(d.t), L, m);
  g += hub(r * 1.1);
  for (const d of vt) g += riser(d);
  return g;
}
const pipeW = t => { const p = C.PIPES[t] || C.PIPES.pe16; return p.group === 'micro' ? 1.6 : Math.max(2.2, p.od / 6.5); };
const pipeCol = t => { const p = C.PIPES[t] || C.PIPES.pe16, f = p.fam || t; return /^pvc/.test(f) ? '#8d99a3' : /^ppr/.test(f) ? '#2e8b57' : /^push/.test(f) ? '#4a90c2' : p.group === 'micro' ? '#111' : '#2a3a44'; };

// tường: vật liệu thật (hoa văn theo mét), ô cửa đi / cửa sổ, kích thước tường tự động
const MT = () => window.TuoiMat;
function opSym(o, t, s) {
  const w = o.w, h2 = t / 2, k = 1 / s, sw = 'vector-effect="non-scaling-stroke"', fl = o.o.flip ? -1 : 1, side = o.o.side ? -1 : 1;
  let g = `<rect x="${-w / 2}" y="${-h2}" width="${w}" height="${t}" class="opv"/>`;
  const jamb = `<path d="M${-w / 2} ${-h2}V${h2}M${w / 2} ${-h2}V${h2}" class="opj" ${sw}/>`;
  if (o.t === 'window' || o.t === 'win2') {
    g += `<rect x="${-w / 2}" y="${-h2}" width="${w}" height="${t}" class="opw" ${sw}/><path d="M${-w / 2} ${-t * 0.12}H${w / 2}M${-w / 2} ${t * 0.12}H${w / 2}" class="opg" ${sw}/>`;
    if (o.t === 'win2') { const r = w / 2; g += `<path d="M${-w / 2} ${side * h2}L${-w / 2} ${side * (h2 + r * 0.7)}M${w / 2} ${side * h2}L${w / 2} ${side * (h2 + r * 0.7)}" class="opl" ${sw}/><path d="M${-w / 2} ${side * (h2 + r * 0.7)}A${r} ${r} 0 0 ${side > 0 ? 0 : 1} 0 ${side * h2}A${r} ${r} 0 0 ${side > 0 ? 0 : 1} ${w / 2} ${side * (h2 + r * 0.7)}" class="opa" ${sw}/>`; }
  } else if (o.t === 'door') {
    const hx = -fl * w / 2, ex = fl * w / 2, y0 = side * h2, y1 = side * (h2 + w);
    g += jamb + `<path d="M${hx} ${y0}L${hx} ${y1}" class="opl" ${sw}/><path d="M${hx} ${y1}A${w} ${w} 0 0 ${(fl * side) > 0 ? 0 : 1} ${ex} ${y0}" class="opa" ${sw}/>`;
  } else if (o.t === 'door2') {
    const r = w / 2, y0 = side * h2;
    g += jamb + `<path d="M${-w / 2} ${y0}V${side * (h2 + r)}M${w / 2} ${y0}V${side * (h2 + r)}" class="opl" ${sw}/><path d="M${-w / 2} ${side * (h2 + r)}A${r} ${r} 0 0 ${side > 0 ? 0 : 1} 0 ${y0}M${w / 2} ${side * (h2 + r)}A${r} ${r} 0 0 ${side > 0 ? 1 : 0} 0 ${y0}" class="opa" ${sw}/>`;
  } else if (o.t === 'slide') {
    g += jamb + `<rect x="${-w / 2}" y="${-t * 0.22}" width="${w * 0.55}" height="${t * 0.14}" class="opl2" ${sw}/><rect x="${-w * 0.05}" y="${t * 0.08}" width="${w * 0.55}" height="${t * 0.14}" class="opl2" ${sw}/><path d="M${-w * 0.2} ${-t * 0.45 - 4 * k}h${w * 0.4}m${-6 * k} ${-3 * k}l${6 * k} ${3 * k}l${-6 * k} ${3 * k}" class="opl" ${sw}/>`;
  } else g += jamb + `<path d="M${-w / 2} ${-h2}L${w / 2} ${h2}M${-w / 2} ${h2}L${w / 2} ${-h2}" class="opg" stroke-dasharray="4 3" ${sw}/>`;
  return g;
}
// cách lắp ống: cao độ mặc định so với sàn tầng, ký hiệu trên bản vẽ
const MOUNTS = [['', 'Tự do (theo cao độ đã vẽ)', null, 'Cao độ theo từng đỉnh ống.'], ['floor', 'Đặt trên sàn / mặt đất', 0.02, 'Ống nằm trên mặt sàn hoặc mặt đất, cố định bằng ghim.'], ['buried', 'Chôn âm đất / âm sàn', -0.25, 'Ống chôn sâu, vẽ nét đứt (khuất) trên mặt bằng.'], ['wallbase', 'Chạy sát chân tường', 0.12, 'Ống bám chân tường, có kẹp ôm cách nhau 0,6 m.'], ['wall', 'Treo trên tường (kẹp ôm)', 1.2, 'Ống treo trên mặt tường bằng kẹp ôm + vít nở cách nhau 0,8 m.'], ['ceiling', 'Treo trần / dưới sàn trên', -0.3, 'Treo bằng ty ren + quang treo; cao độ tính từ trần (âm = dưới trần).'], ['shaft', 'Đi trong hộp kỹ thuật', null, 'Ống đứng trong gen kỹ thuật, vẽ nét đứt trên mặt bằng, mặt đứng.']];
const MOUNT = Object.fromEntries(MOUNTS.map(m => [m[0], { name: m[1], z: m[2], hint: m[3] }]));
const shaftsOf = () => window.TuoiScene ? doc.deco.filter(d => d.k === 'shaft') : [];
function inShaftPt(p, z) { for (const d of shaftsOf()) { const D0 = window.TuoiScene.dims(d), a = -(+d.rot || 0) * Math.PI / 180, dx = p[0] - d.x, dy = p[1] - d.y, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(u) <= D0.w / 2 + 0.02 && Math.abs(v) <= D0.d / 2 + 0.02 && (z == null || (z >= (+d.z || 0) - 0.5 && z <= (+d.z || 0) + D0.h + 0.5))) return true; } return false; }
const inShaft = p => p.mount === 'shaft' || p.pts.some(v => inShaftPt(v, v[2]));
function floorOf(z) { const L = levels(); let f = 0; for (const l of L) if (l.z <= z + 0.4) f = l.z; return f; }
function ceilOf(z) { const L = levels(); for (const l of L) if (l.z > z + 0.4) return l.z; return floorOf(z) + 3.2; }
function mountApply(p) {
  const M0 = MOUNT[p.mount || '']; if (!M0 || M0.z == null) return false;
  // từng đỉnh theo sàn tầng của nó: ống đứng giữa các tầng vẫn giữ nguyên
  const h = p.mountH != null ? +p.mountH : M0.z, base = p.pts.map(v => p.mount === 'ceiling' ? ceilOf(+v[2] || 0) : floorOf(+v[2] || 0));
  p.pts.forEach((v, i) => { v[2] = +(base[i] + h).toFixed(3); });
  return true;
}
// ép ống sát mặt tường: mỗi đỉnh về đường bám gần nhất (góc: giao của hai đường)
function hugPipe(p) {
  const H0 = hugLines(); if (!H0.length) return 0;
  const near = q => H0.map(l => { const dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(-0.05, Math.min(1.05, ((q[0] - l.a[0]) * dx + (q[1] - l.a[1]) * dy) / L2)), x = [l.a[0] + dx * t, l.a[1] + dy * t]; return { l, x, d: Math.hypot(q[0] - x[0], q[1] - x[1]) }; }).sort((a, b) => a.d - b.d);
  let n = 0; const lim = 1.2;
  p.pts.forEach((v, i) => {
    const c = near(v); if (!c.length || c[0].d > lim) return;
    let q = c[0].x;
    const c2 = c.find(k => k !== c[0] && k.d < lim && Math.abs(k.l.u[0] * c[0].l.u[0] + k.l.u[1] * c[0].l.u[1]) < 0.3);
    if (c2) { const X = inter(c[0].l, c2.l); if (X && Math.hypot(X[0] - v[0], X[1] - v[1]) < lim * 1.2) q = X; }
    if (Math.hypot(q[0] - v[0], q[1] - v[1]) > 1e-4) { v[0] = +q[0].toFixed(3); v[1] = +q[1].toFixed(3); n++; }
  });
  return n;
}
// ký hiệu kẹp ôm (treo tường, chân tường), quang treo (trần) dọc ống
function mountSym(p, pw, k) {
  const m = p.mount; if (m !== 'wall' && m !== 'wallbase' && m !== 'ceiling') return '';
  const step = m === 'wall' ? 0.8 : m === 'wallbase' ? 0.6 : 1.2; let g = '';
  for (let i = 0; i + 1 < p.pts.length; i++) {
    const a = p.pts[i], b = p.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, n = Math.max(1, Math.floor(L / step)), r = pw / 2 + 2.5;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      const dw = q => { let d = Infinity; if (MT()) for (const w of doc.walls) d = Math.min(d, MT().project(w.pts, q).d); return d; }, sd = m === 'ceiling' ? 1 : dw([x - nx * 0.3, y - ny * 0.3]) <= dw([x + nx * 0.3, y + ny * 0.3]) ? 1 : -1;
      g += `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${k} ${k * sd})" class="clamp" pointer-events="none">${m === 'ceiling' ? `<circle r="${r + 1}" fill="none"/><path d="M${-r - 3} 0H${r + 3}M0 ${-r - 3}V${r + 3}"/>` : `<path d="M-2.5 ${-r - 4}V${r}M2.5 ${-r - 4}V${r}M-2.5 ${r}A2.5 2.5 0 0 0 2.5 ${r}"/><path d="M-6 ${-r - 4}H6"/><circle cx="-4.5" cy="${-r - 4}" r="1.2"/><circle cx="4.5" cy="${-r - 4}" r="1.2"/>`}</g>`;
    }
  }
  return g;
}
// kích thước liên kết: đầu dim bám đỉnh ống / góc tường / béc / thiết bị / cây → tự chạy theo khi kéo
function linkAt(p) {
  const e = 2e-3;
  for (const q of doc.pipes) { const i = q.pts.findIndex(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < e); if (i >= 0) return { t: 'pipe', id: q.id, vi: i, n: q.pts.length }; }
  for (const w of doc.walls) { const i = w.pts.findIndex(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < e); if (i >= 0) return { t: 'wall', id: w.id, vi: i, n: w.pts.length }; }
  for (const it of doc.items) if (Math.hypot(it.x - p[0], it.y - p[1]) < e) return { t: 'item', id: it.id };
  for (const c of doc.plants) if (Math.hypot(c.x - p[0], c.y - p[1]) < e) return { t: 'plant', id: c.id };
  return null;
}
function linkPos(L, old) {
  const o = find({ t: L.t, id: L.id }); if (!o) return null;
  if (L.t === 'item' || L.t === 'plant') return [o.x, o.y];
  if (o.pts.length !== L.n || !o.pts[L.vi]) { let bi = 0, bd = Infinity; o.pts.forEach((v, i) => { const d = Math.hypot(v[0] - old[0], v[1] - old[1]); if (d < bd) { bd = d; bi = i; } }); L.vi = bi; L.n = o.pts.length; }
  return [o.pts[L.vi][0], o.pts[L.vi][1]];
}
function syncDims() {
  for (const d of doc.dims) for (const k of ['a', 'b']) { const L = d['l' + k]; if (!L) continue; const q = linkPos(L, d[k]); if (!q) { delete d['l' + k]; continue; } d[k] = [+q[0].toFixed(4), +q[1].toFixed(4)]; }
}
function newDim(a, b) { const d = { id: nid('d'), a, b, off: 0.4 }, la = linkAt(a), lb = linkAt(b); if (la) d.la = la; if (lb) d.lb = lb; doc.dims.push(d); if (la || lb) toast('Kích thước đã gắn vào ' + [la, lb].filter(Boolean).map(x => ({ pipe: 'đỉnh ống', wall: 'góc tường', item: 'thiết bị', plant: 'cây' })[x.t]).join(' và ') + ': tự cập nhật khi kéo'); return d; }
// ---------- Đường kích thước: mũi tên (hoặc gạch chéo kiến trúc), chữ theo phương, đoạn ngắn thì đưa chữ, mũi tên ra ngoài ----------
let dimStyle = 'arrow';
function dimLine(ext, A, B, lab, k, cls, tAttr) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 1e-6) return '';
  const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], nr = [-u[1], u[0]], f4 = v => +v.toFixed(4);
  let ang = Math.atan2(u[1], u[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
  const tw = (String(lab).length * 6 + 6) * k, ah = 7 * k, aw = 2.2 * k, inside = L >= tw + 2 * ah + 2 * k;
  const at = (p, t) => [f4(p[0] + u[0] * t), f4(p[1] + u[1] * t)];
  let d = ext.map(([p, q]) => `M${f4(p[0])} ${f4(p[1])}L${f4(q[0])} ${f4(q[1])}`).join(''), ar = '';
  if (dimStyle === 'tick') {
    for (const p of [A, B]) d += `M${f4(p[0] + (u[0] + nr[0]) * 3.2 * k)} ${f4(p[1] + (u[1] + nr[1]) * 3.2 * k)}L${f4(p[0] - (u[0] + nr[0]) * 3.2 * k)} ${f4(p[1] - (u[1] + nr[1]) * 3.2 * k)}`;
    const a = at(A, -4 * k), b = at(B, inside ? 4 * k : tw + 6 * k); d += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
  } else {
    const tri = (tip, dir) => { const b0 = [tip[0] - dir * u[0] * ah, tip[1] - dir * u[1] * ah]; return `<polygon class="dima" points="${f4(tip[0])},${f4(tip[1])} ${f4(b0[0] + nr[0] * aw)},${f4(b0[1] + nr[1] * aw)} ${f4(b0[0] - nr[0] * aw)},${f4(b0[1] - nr[1] * aw)}"/>`; };
    if (inside) { ar = tri(A, -1) + tri(B, 1); d += `M${f4(A[0])} ${f4(A[1])}L${f4(B[0])} ${f4(B[1])}`; }
    else { ar = tri(A, 1) + tri(B, -1); const a = at(A, -2 * ah), b = at(B, 2 * ah + tw + 2 * k); d += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }
  }
  const m = inside ? [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] : at(B, (dimStyle === 'tick' ? 4 * k : 2 * ah) + tw / 2 + 2 * k);
  return `<g class="${cls}"><path d="${d}" vector-effect="non-scaling-stroke"/>${ar}<g transform="translate(${f4(m[0])} ${f4(m[1])}) rotate(${ang.toFixed(2)}) scale(${k})"${tAttr || ''}><text y="-4" text-anchor="middle">${lab}</text></g></g>`;
}
function dimSVG(d, k, sl) {
  const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], L = Math.hypot(dx, dy) || 1, off = +d.off || 0.4, nx = -dy / L, ny = dx / L;
  const A = [d.a[0] + nx * off, d.a[1] + ny * off], B = [d.b[0] + nx * off, d.b[1] + ny * off], sg = Math.sign(off) || 1;
  const ext = [[[d.a[0] + nx * sg * 2 * k, d.a[1] + ny * sg * 2 * k], [A[0] + nx * sg * 3 * k, A[1] + ny * sg * 3 * k]], [[d.b[0] + nx * sg * 2 * k, d.b[1] + ny * sg * 2 * k], [B[0] + nx * sg * 3 * k, B[1] + ny * sg * 3 * k]]];
  return `<g data-t="dim" data-id="${d.id}" class="dim${sl ? ' sel' : ''}">${dimLine(ext, A, B, fm(L, 2) + ' m', k, 'dimc', ` data-t="dimv" data-id="${d.id}" class="dimhit"`)}</g>`;
}
// chiều dài đoạn ống trên bản in: chữ nhỏ theo phương ống, nằm cạnh ống (không có khung che), đoạn ngắn bỏ qua
function plenPrint(p, k, s, zk) {
  let g = '';
  for (let i = 0; i + 1 < p.pts.length; i++) {
    const a = p.pts[i], b = p.pts[i + 1], Lh = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[2] || 0) - (a[2] || 0);
    if (Lh < 1e-3) continue;
    const L3 = Math.hypot(Lh, dz), txt = fm(L3, 2), tw = txt.length * 5.4 + 4;
    if (Lh * s < tw + 14 * zk) continue;
    let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    g += `<g transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) rotate(${ang.toFixed(2)}) scale(${k})" class="plen2"><text y="-3" text-anchor="middle">${txt}</text></g>`;
  }
  return g;
}
// ô nhập số tại con trỏ (dùng cho kích thước tường, kích thước gắn đối tượng)
function numEdit(e, cur, aria, apply, force) {
  const box = svg.parentNode, r = box.getBoundingClientRect(), inp = document.createElement('input');
  inp.type = 'number'; inp.step = '0.01'; inp.min = '0.01'; inp.value = +(+cur).toFixed(3); inp.className = 'plenin'; inp.setAttribute('aria-label', aria);
  inp.style.left = (e.clientX - r.left - 45) + 'px'; inp.style.top = (e.clientY - r.top - 16) + 'px';
  box.appendChild(inp); inp.focus(); inp.select();
  let done = false; const end = ok => { if (done) return; done = true; const v = parseFloat(String(inp.value).replace(',', '.')); inp.remove(); if (ok && v > 0 && (force || Math.abs(v - cur) > 1e-4)) apply(v); else render(); };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') end(true); if (ev.key === 'Escape') end(false); });
  inp.addEventListener('blur', () => end(true));
}
// co giãn: dời mọi điểm nằm phía sau mặt phẳng vuông góc đi qua trung điểm đoạn, theo phương đoạn (như Stretch của CAD)
function stretchAt(m, u, dlt, box, wSelf) {
  const R3 = v => +v.toFixed(3), beyond = (x, y) => (x - m[0]) * u[0] + (y - m[1]) * u[1] > 1e-6, inB = (x, y) => !box || (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]);
  const dx = u[0] * dlt, dy = u[1] * dlt, moved = [];
  const mvPt = v => { moved.push([v[0], v[1]]); v[0] = R3(v[0] + dx); v[1] = R3(v[1] + dy); };
  for (const v of wSelf.pts) if (beyond(v[0], v[1])) mvPt(v);
  const hit = (v) => moved.some(q => Math.hypot(q[0] - v[0], q[1] - v[1]) < 2e-3);
  for (const w of doc.walls) if (w !== wSelf) for (const v of w.pts) if (hit(v) || (opt.follow !== false && beyond(v[0], v[1]) && inB(v[0], v[1]) && w.pts.every(q => inB(q[0], q[1])))) { v[0] = R3(v[0] + dx); v[1] = R3(v[1] + dy); }
  if (opt.follow === false) return;
  for (const it of doc.items) if (beyond(it.x, it.y) && inB(it.x, it.y)) { it.x = R3(it.x + dx); it.y = R3(it.y + dy); }
  for (const c of doc.plants) if (beyond(c.x, c.y) && inB(c.x, c.y)) { c.x = R3(c.x + dx); c.y = R3(c.y + dy); }
  for (const o of doc.deco) if (beyond(o.x, o.y) && inB(o.x, o.y)) { o.x = R3(o.x + dx); o.y = R3(o.y + dy); }
  for (const p of doc.pipes) for (const v of p.pts) if (beyond(v[0], v[1]) && inB(v[0], v[1])) { v[0] = R3(v[0] + dx); v[1] = R3(v[1] + dy); }
  for (const a of doc.areas) {
    if (!a.pts.every(v => inB(v[0], v[1]))) continue;
    const all = a.pts.every(v => beyond(v[0], v[1])), some = a.pts.some(v => beyond(v[0], v[1]));
    if (all) { const g0 = JSON.parse(JSON.stringify(a)); SH.moveArea(a, g0, dx, dy); memArea(a); }
    else if (some && !a.shape) { for (const v of a.pts) if (beyond(v[0], v[1])) { v[0] = R3(v[0] + dx); v[1] = R3(v[1] + dy); } memArea(a); }
  }
}
function wallLenEdit(t, e) {
  const w = doc.walls.find(x => x.id === t.dataset.id), i = +t.dataset.i; if (!w) return;
  const a = w.pts[i], b = w.pts[i + 1]; if (!a || !b) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) return;
  sel = { t: 'wall', id: w.id }; multi = [];
  numEdit(e, L, `Chiều dài cạnh tường ${i + 1} (m)`, v => {
    snapshot(); const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const xs = w.pts.map(q => q[0]), ys = w.pts.map(q => q[1]), box = [Math.min(...xs) - 0.05, Math.min(...ys) - 0.05, Math.max(...xs) + 0.05, Math.max(...ys) + 0.05];
    stretchAt(m, u, v - L, box, w);
    toast(`Cạnh tường ${i + 1}: ${fm(L, 2)} → ${fm(v, 2)} m · tường nối, cửa, ống, béc, cây phía sau dời theo${opt.follow === false ? ' (tắt kéo theo: chỉ tường)' : ''}`); changed();
  });
}
// kích thước gắn đối tượng: gõ số mới → dời đối tượng ở đầu b (hoặc a) theo phương kích thước
function dimEdit(t, e) {
  const d = doc.dims.find(x => x.id === t.dataset.id); if (!d) return;
  const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]); if (L < 1e-4) return;
  sel = { t: 'dim', id: d.id }; multi = [];
  numEdit(e, L, 'Khoảng cách (m)', v => {
    snapshot(); const u = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L], dl = v - L;
    const end = d.lb ? 'b' : d.la ? 'a' : 'b', Lk = d['l' + end], sg = end === 'b' ? 1 : -1, dd = [+(u[0] * dl * sg).toFixed(4), +(u[1] * dl * sg).toFixed(4), 0];
    let what = 'đầu kích thước';
    if (Lk && (Lk.t === 'item' || Lk.t === 'plant')) { mover([{ t: Lk.t, id: Lk.id }]).apply(dd); what = Lk.t === 'plant' ? 'cây' : 'thiết bị/béc'; }
    else if (Lk && Lk.t === 'pipe') { mover([{ t: 'pipe', id: Lk.id }], { vertex: { pid: Lk.id, vi: Lk.vi } }).apply(dd); what = 'đỉnh ống'; }
    else if (Lk && Lk.t === 'wall') { const w = doc.walls.find(x => x.id === Lk.id), q = w && w.pts[Lk.vi]; if (q) { const old = q.slice(); for (const w2 of doc.walls) for (const v2 of w2.pts) if (Math.hypot(v2[0] - old[0], v2[1] - old[1]) < 2e-3) { v2[0] = +(v2[0] + dd[0]).toFixed(3); v2[1] = +(v2[1] + dd[1]).toFixed(3); } } what = 'góc tường'; }
    else { const P0 = d[end]; d[end] = [+(P0[0] + dd[0]).toFixed(4), +(P0[1] + dd[1]).toFixed(4)]; }
    toast(`Kích thước ${fm(L, 2)} → ${fm(v, 2)} m · đã dời ${what}`); changed();
  });
}
/* ---------- Nhãn dán: gắn vào ống, cây, thiết bị, vùng; chọn nội dung, vị trí, hướng chữ ---------- */
const TAGF = {
  pipe: [['kind', 'Loại ống'], ['dn', 'Đường kính Ø'], ['seg', 'Dài đoạn'], ['len', 'Dài cả tuyến'], ['flow', 'Mũi tên chiều nước'], ['q', 'Lưu lượng'], ['name', 'Tên/nhãn ống'], ['z', 'Cao độ']],
  plant: [['sp', 'Loại cây'], ['pot', 'Cỡ chậu'], ['need', 'Nước/ngày'], ['n', 'Số cây cùng loại']],
  item: [['name', 'Tên thiết bị/béc'], ['model', 'Model, quy cách'], ['p', 'Áp lực'], ['zone', 'Khu van']],
  area: [['name', 'Tên vùng'], ['A', 'Diện tích'], ['min', 'Phút tưới']]
};
const TAG0 = { pipe: { kind: 1, seg: 1, flow: 1 }, plant: { sp: 1 }, item: { name: 1 }, area: { name: 1, A: 1 } };
const TAGPOS = [['top', 'Trên'], ['bottom', 'Dưới'], ['left', 'Trái'], ['right', 'Phải'], ['on', 'Đè lên đối tượng']];
const TAGOR = [['along', 'Theo phương ống/đối tượng'], ['horiz', 'Nằm ngang, đọc trái → phải']];
const tagDef = t => { opt.tagDef = opt.tagDef || {}; return (opt.tagDef[t] = opt.tagDef[t] || Object.assign({}, TAG0[t])); };
const pipeShort = t => ((C.PIPES[t] || {}).name || t).replace(/^Ống |^Dây /, '');
function tagRef(tg) { const L = listOf(tg.t); return L ? L.find(o => o.id === tg.ref) : null; }
// điểm neo, phương (đơn vị), chiều nước của đoạn ống
function tagAnchor(tg, o) {
  if (tg.t === 'pipe') {
    const n = o.pts.length - 1; let i = Math.max(0, Math.min(n - 1, +tg.seg || 0)); const a = o.pts[i], b = o.pts[i + 1]; if (!a || !b) return null;
    const at = tg.at == null ? 0.5 : +tg.at, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = L > 1e-6 ? [(b[0] - a[0]) / L, (b[1] - a[1]) / L] : [1, 0];
    return { p: [a[0] + (b[0] - a[0]) * at, a[1] + (b[1] - a[1]) * at], u, i, L, a, b };
  }
  if (tg.t === 'area') { const c = N.centroid ? N.centroid(o.pts) : o.pts.reduce((s0, q) => [s0[0] + q[0] / o.pts.length, s0[1] + q[1] / o.pts.length], [0, 0]); return { p: c, u: [1, 0] }; }
  return { p: [o.x, o.y], u: [1, 0] };
}
function flowDir(p, i) {
  const a = p.pts[i], b = p.pts[i + 1]; if (!a || !b) return 1;
  for (const f of flowSegs()) {
    if (f.pid !== p.id || f.link) continue;
    const m = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2], r = N.projSeg(m, a, b);
    if (r.d < 0.02) { const d = (f.b[0] - f.a[0]) * (b[0] - a[0]) + (f.b[1] - f.a[1]) * (b[1] - a[1]); if (Math.abs(d) > 1e-9) return d > 0 ? 1 : -1; }
  }
  return 1;
}
function segFlowQ(p, i) {
  const a = p.pts[i], b = p.pts[i + 1]; if (!a || !b) return null;
  for (const f of flowSegs()) { if (f.pid !== p.id || f.link) continue; const m = [(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2]; if (N.projSeg(m, a, b).d < 0.02) return f.q; }
  return null;
}
function tagText(tg, o, A) {
  const S = tg.show || {}, out = [];
  if (tg.t === 'pipe') {
    const P0 = C.PIPES[o.type] || {};
    if (S.kind) out.push(pipeShort(o.type)); else if (S.dn) out.push('Ø' + (P0.od || ''));
    if (S.kind && S.dn && !/Ø\s?\d/.test(pipeShort(o.type))) out.push('Ø' + (P0.od || ''));
    if (S.seg && A) { const dz = (+A.b[2] || 0) - (+A.a[2] || 0); out.push('L=' + fm(Math.hypot(A.L, dz), 2) + ' m'); }
    if (S.len) { const L = o.pts.reduce((s0, q, j) => j ? s0 + Math.hypot(q[0] - o.pts[j - 1][0], q[1] - o.pts[j - 1][1], (q[2] || 0) - (o.pts[j - 1][2] || 0)) : 0, 0); out.push('ΣL=' + fm(L, 1) + ' m'); }
    if (S.q && A) { const q = segFlowQ(o, A.i); if (q != null) out.push(fm(q / 60, q < 600 ? 2 : 1) + ' L/ph'); }
    if (S.name && o.label) out.push(o.label);
    if (S.z && A) out.push('+' + fm(+A.a[2] || 0, 2));
  } else if (tg.t === 'plant') {
    const sp = PL.spec(o);
    if (S.sp) out.push(sp.name || 'Cây');
    if (S.pot && (o.pd || sp.pot)) out.push('chậu Ø' + (o.pd || Math.round(PL.val(o, 'd') * 100)));
    if (S.need) out.push(fm(PL.val(o, 'need'), 1) + ' L/ngày');
    if (S.n) out.push('×' + doc.plants.filter(c => c.sp === o.sp).length);
  } else if (tg.t === 'item') {
    if (S.name) out.push(o.kind === 'emitter' ? ((C.EMITTERS[o.em] || {}).name || 'Béc') : (o.label || itemLabel(o) || o.kind));
    if (S.model) { const m = o.kind === 'pump' ? (C.PUMPS[o.pump] || {}).name : o.kind === 'timer' ? (C.TIMERS[o.timer] || {}).name : (C.EQUIP[o.model] || {}).name; if (m) out.push(m); }
    if (S.p && R && R.ok) { const r = R.emitters.find(x => x.id === o.id); if (r) out.push(fm(r.Pe / BAR, 2) + ' bar'); }
    if (S.zone && o.zone) out.push('K' + o.zone);
  } else if (tg.t === 'area') {
    if (S.name) out.push(o.name || 'Vùng');
    if (S.A) out.push(fm(SH.areaOf(o), 1) + ' m²');
    if (S.min && IRR) { const a = IRR.areas.find(x => x.id === o.id); if (a && a.minutes) out.push(fm(a.minutes, 0) + ' phút'); }
  }
  if (tg.txt) out.push(tg.txt);
  return out.join(' · ');
}
function tagSVG(tg, k, sl) {
  const o = tagRef(tg); if (!o) return '';
  const A = tagAnchor(tg, o); if (!A) return '';
  const txt = tagText(tg, o, A), fs = (+tg.fs || 100) / 100, D = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0], on: [0, 0] }[tg.pos || 'top'] || [0, -1];
  const along = (tg.orient || (tg.t === 'pipe' ? 'along' : 'horiz')) === 'along' && tg.t === 'pipe';
  let ang = Math.atan2(A.u[1], A.u[0]) * 180 / Math.PI; const flip = ang > 90.01 || ang < -89.99; if (flip) ang += ang > 0 ? -180 : 180;
  const ur = flip ? [-A.u[0], -A.u[1]] : A.u, nr = [ur[1], -ur[0]]; // nr: pháp tuyến "phía trên" chữ
  const tw = txt.length * 5.7 * fs, gap = 5 + (tg.t === 'pipe' ? 2 : 8), dx = +tg.dx || 0, dy = +tg.dy || 0, f2 = v => +v.toFixed(2);
  let ox = 0, oy = 0, anc = 'middle', rot = 0, by = 3.5 * fs;
  if (along) {
    rot = ang;
    // phía "trên chữ" trên màn hình; Trái/Trên chọn phía có hướng gần với yêu cầu, ống thẳng đứng: Trên = bên trái, Dưới = bên phải
    const dn = D[0] * nr[0] + D[1] * nr[1], D2 = Math.abs(dn) < 0.35 ? { top: [-1, 0], bottom: [1, 0], left: [0, -1], right: [0, 1] }[tg.pos] || D : D, dn2 = D2[0] * nr[0] + D2[1] * nr[1];
    if (tg.pos === 'on') by = 3.5 * fs;
    else by = (Math.abs(dn) >= 0.35 ? dn : dn2) >= 0 ? -gap * 0.6 : gap + 7 * fs;
  } else {
    if (tg.pos === 'left') { anc = 'end'; ox = -gap; } else if (tg.pos === 'right') { anc = 'start'; ox = gap; }
    else if (tg.pos === 'bottom') by = gap + 8 * fs; else if (tg.pos !== 'on') by = -gap;
  }
  let g = `<g transform="translate(${f2(A.p[0])} ${f2(A.p[1])}) scale(${k})" data-t="tag" data-id="${tg.id}" class="tag${sl ? ' sel' : ''}">`;
  if (tg.t === 'pipe' && (tg.show || {}).flow) { const sg = flowDir(o, A.i), fa = Math.atan2(A.u[1], A.u[0]) * 180 / Math.PI + (sg < 0 ? 180 : 0); g += `<g transform="rotate(${f2(fa)})" class="tarw"><path d="M-9 0H4" fill="none" stroke-width="1.2"/><polygon points="9,0 1.5,-3.6 1.5,3.6"/></g>`; }
  if (txt) g += `<g transform="translate(${f2(ox + dx)} ${f2(oy + dy)}) rotate(${f2(rot)}) scale(${fs})"><text y="${f2(by / fs)}" text-anchor="${anc}">${esc(txt)}</text></g>`;
  return g + '</g>';
}
function tagClick(w, t) {
  if (t && t.dataset.t === 'tag') { sel = { t: 'tag', id: t.dataset.id }; multi = []; toProp(); changed(true); return; }
  let tt = t && ['pipe', 'item', 'plant', 'area'].includes(t.dataset.t) && t.dataset.id ? t.dataset.t : null, o = tt ? find({ t: tt, id: t.dataset.id }) : null;
  if (!o) { let best = null; for (const p of doc.pipes) if (vis('pipe', p)) for (let i = 0; i + 1 < p.pts.length; i++) { const r = N.projSeg(w, p.pts[i], p.pts[i + 1]); if (!best || r.d < best.d) best = { d: r.d, p }; } if (best && best.d < 14 / view.s) { tt = 'pipe'; o = best.p; } }
  if (!o) { toast('Nhấp vào ống, cây, thiết bị, béc hoặc vùng tưới để gắn nhãn'); return; }
  snapshot(); const tg = newTag(tt, o, w); if (!tg) return;
  sel = { t: 'tag', id: tg.id }; multi = []; toProp(); changed();
  toast(`Đã gắn nhãn cho ${{ pipe: 'ống', plant: 'cây', item: 'thiết bị', area: 'vùng' }[tt]} · sửa nội dung, vị trí ở bảng bên phải`);
}
function tagsSVG(k) { let g = ''; for (const tg of doc.tags) { const o = tagRef(tg); if (!o || !vis(tg.t, o)) continue; g += tagSVG(tg, k, isSelT('tag', tg.id)); } return g; }
const isSelT = (t, id) => (sel && sel.t === t && sel.id === id) || multi.some(x => x.t === t && x.id === id);
function newTag(t, o, w, def) {
  const D = def || tagDef(t), tg = { id: nid('g'), t, ref: o.id, show: Object.assign({}, D), pos: opt.tagPos || (t === 'pipe' ? 'top' : 'right'), orient: opt.tagOr || (t === 'pipe' ? 'along' : 'horiz') };
  delete tg.show.txt;
  if (D.txt) tg.txt = D.txt;
  if (t === 'pipe') {
    let best = null;
    for (let i = 0; i + 1 < o.pts.length; i++) { const a = o.pts[i], b = o.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue; const r = w ? N.projSeg(w, a, b) : { d: -L, t: 0.5 }; if (!best || r.d < best.d) best = { i, d: r.d, t: r.t }; }
    if (!best) return null; tg.seg = best.i; tg.at = +Math.min(0.95, Math.max(0.05, best.t)).toFixed(3);
  }
  doc.tags.push(tg); return tg;
}
function tagAll(t, perSeg) {
  const L = listOf(t).filter(o => vis(t, o) && (t !== 'item' || o.kind !== 'emitter' || opt.tagEm)); let n = 0;
  doc.tags = doc.tags.filter(tg => !(tg.t === t && tg.auto));
  for (const o of L) {
    if (t === 'pipe' && perSeg) { for (let i = 0; i + 1 < o.pts.length; i++) { const a = o.pts[i], b = o.pts[i + 1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.6) continue; const tg = newTag(t, o, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); if (tg) { tg.auto = 1; n++; } } continue; }
    if (t === 'pipe') { let bi = -1, bL = 0; for (let i = 0; i + 1 < o.pts.length; i++) { const a = o.pts[i], b = o.pts[i + 1], Lh = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Lh > bL) { bL = Lh; bi = i; } } if (bi < 0 || bL < 0.3) continue; const tg = newTag(t, o, [(o.pts[bi][0] + o.pts[bi + 1][0]) / 2, (o.pts[bi][1] + o.pts[bi + 1][1]) / 2]); if (tg) { tg.auto = 1; n++; } continue; }
    if (t === 'plant' && opt.tagOnePer) { if (doc.tags.some(tg => tg.t === 'plant' && tg.auto && (tagRef(tg) || {}).sp === o.sp)) continue; }
    const tg = newTag(t, o); if (tg) { tg.auto = 1; n++; }
  }
  return n;
}
function tagHTML(o) {
  const ref = tagRef(o); if (!ref) return '<p class="hint">Nhãn mồ côi (đối tượng đã xóa).</p>';
  const S = o.show || {}, nm = { pipe: 'ống ' + pipeShort(ref.type), plant: 'cây ' + (PL.spec(ref).name || ''), item: ref.kind === 'emitter' ? 'béc' : 'thiết bị', area: 'vùng ' + (ref.name || '') }[o.t];
  let h = `<h3 class="w2">Nhãn của ${esc(nm)}</h3><div class="w2 chips">${TAGF[o.t].map(([k, t]) => `<label class="c"><input type="checkbox" data-f="tg.${k}"${S[k] ? ' checked' : ''}> ${t}</label>`).join('')}</div>`;
  h += F('Chữ thêm', 'txt', o.txt || '', { type: 'text', w2: 1, ph: 'vd: đi âm tường, ống chờ…' });
  h += S0('Vị trí', 'pos', o.pos || 'top', TAGPOS) + (o.t === 'pipe' ? S0('Hướng chữ', 'orient', o.orient || 'along', TAGOR) : '') + F('Cỡ chữ', 'fs', o.fs || 100, { u: '%' });
  if (o.t === 'pipe') h += S0('Trên đoạn', 'seg', String(o.seg || 0), ref.pts.slice(1).map((q, i) => [String(i), `Đoạn ${i + 1} · ${fm(Math.hypot(q[0] - ref.pts[i][0], q[1] - ref.pts[i][1]), 2)} m`])) + F('Vị trí dọc đoạn', 'atp', Math.round((o.at == null ? 0.5 : o.at) * 100), { u: '%' });
  h += `<p class="hint w2">Kéo nhãn bằng công cụ Chọn để dời tự do; nhãn luôn đi theo đối tượng.</p><div class="w2 btns"><button type="button" data-cmd="tagReset">Về vị trí gốc</button><button type="button" data-cmd="tagSame">Áp kiểu này cho mọi nhãn ${o.t === 'pipe' ? 'ống' : o.t === 'plant' ? 'cây' : o.t === 'item' ? 'thiết bị' : 'vùng'}</button></div>`;
  return h;
}
const S0 = (lbl, f, v, list) => `<label class="f"><span>${lbl}</span><select data-f="${f}">${list.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
// nhãn chiều dài từng đoạn ống (bấm để gõ chiều dài)
function plenSVG(p, pw, k, s) {
  let g = ''; const hot = drag && drag.vx && sel && sel.t === 'pipe' && sel.id === p.id ? drag.i : null, mv0 = (drag && drag.move) || mv;
  for (let i = 0; i + 1 < p.pts.length; i++) {
    const a = p.pts[i], b = p.pts[i + 1], Lh = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[2] || 0) - (a[2] || 0);
    const hh = hot != null && (i === hot || i + 1 === hot);
    if (Lh < 1e-3) { if (Math.abs(dz) > 0.05 && (s > 30 || hh)) g += `<g transform="translate(${a[0]} ${a[1]}) scale(${k})" class="plen${hh ? ' hot' : ''}" data-t="plen" data-id="${p.id}" data-i="${i}"><rect x="11" y="-9" width="${dz < 0 ? 52 : 46}" height="15" rx="7"/><text x="${dz < 0 ? 37 : 34}" y="2.5" text-anchor="middle">↕ ${fm(Math.abs(dz), 2)}</text></g>`; continue; }
    if (Lh * s < 38 && !hh) continue;
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L3 = Math.hypot(Lh, dz); let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, fl = 1; if (ang > 90) { ang -= 180; fl = -1; } if (ang < -90) { ang += 180; fl = -1; }
    const txt = fm(L3, 2) + (Math.abs(dz) > 0.05 ? '*' : ''), wd = txt.length * 6.2 + 10, oy = -(pw / 2 + 10);
    g += `<g transform="translate(${m[0]} ${m[1]}) rotate(${ang}) scale(${k})" class="plen${hh || (mv0 && isSelPipe(p.id)) ? ' hot' : ''}" data-t="plen" data-id="${p.id}" data-i="${i}"><title>Đoạn ${i + 1}: ${fm(L3, 3)} m${Math.abs(dz) > 0.05 ? ` (ngang ${fm(Lh, 3)} m, chênh cao ${fm(dz, 2)} m)` : ''} · bấm để nhập chiều dài</title><rect x="${-wd / 2}" y="${oy - 7.5}" width="${wd}" height="15" rx="7"/><text y="${oy + 3.4}" text-anchor="middle">${txt}</text></g>`;
  }
  return g;
}
const isSelPipe = id => (sel && sel.t === 'pipe' && sel.id === id) || multi.some(m => m.t === 'pipe' && m.id === id);
// đổi chiều dài đoạn i: dời đỉnh i+1 và phần ống phía sau theo phương của đoạn
function setSegLen(p, i, L) {
  const a = p.pts[i], b = p.pts[i + 1]; if (!a || !b || !(L > 0)) return false;
  const Lh = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[2] || 0) - (a[2] || 0);
  if (Lh < 1e-3) { const d = Math.sign(dz || 1) * L - dz; for (let j = i + 1; j < p.pts.length; j++) p.pts[j][2] = +((p.pts[j][2] || 0) + d).toFixed(3); return true; }
  const L3 = Math.hypot(Lh, dz), k0 = L / L3, dx = (b[0] - a[0]) * (k0 - 1), dy = (b[1] - a[1]) * (k0 - 1), ddz = dz * (k0 - 1);
  const moveIt = (x, y, nx, ny) => { for (const it of doc.items) if (Math.hypot(it.x - x, it.y - y) < 2e-3) { it.x = +nx.toFixed(3); it.y = +ny.toFixed(3); } };
  for (let j = i + 1; j < p.pts.length; j++) { const v = p.pts[j], nx = v[0] + dx, ny = v[1] + dy; moveIt(v[0], v[1], nx, ny); for (const q of doc.pipes) if (q !== p) for (const u of q.pts) if (Math.hypot(u[0] - v[0], u[1] - v[1]) < 2e-3 && Math.abs((u[2] || 0) - (v[2] || 0)) < 0.02) { u[0] = +nx.toFixed(3); u[1] = +ny.toFixed(3); } v[0] = +nx.toFixed(3); v[1] = +ny.toFixed(3); v[2] = +((v[2] || 0) + ddz).toFixed(3); }
  return true;
}
function plenEdit(t, e) {
  const p = doc.pipes.find(x => x.id === t.dataset.id), i = +t.dataset.i; if (!p) return;
  const a = p.pts[i], b = p.pts[i + 1], Lh = Math.hypot(b[0] - a[0], b[1] - a[1]), cur = Lh < 1e-3 ? Math.abs((b[2] || 0) - (a[2] || 0)) : Math.hypot(Lh, (b[2] || 0) - (a[2] || 0));
  const box = svg.parentNode, r = box.getBoundingClientRect(), inp = document.createElement('input');
  inp.type = 'number'; inp.step = '0.01'; inp.min = '0.01'; inp.value = +cur.toFixed(3); inp.className = 'plenin'; inp.setAttribute('aria-label', `Chiều dài đoạn ống ${i + 1} (m)`);
  inp.style.left = (e.clientX - r.left - 45) + 'px'; inp.style.top = (e.clientY - r.top - 16) + 'px';
  box.appendChild(inp); inp.focus(); inp.select();
  sel = { t: 'pipe', id: p.id }; multi = [];
  let done = false; const end = ok => { if (done) return; done = true; const v = parseFloat(String(inp.value).replace(',', '.')); inp.remove(); if (ok && v > 0 && Math.abs(v - cur) > 1e-4) { snapshot(); setSegLen(p, i, v); toast(`Đoạn ${i + 1}: ${fm(cur, 2)} → ${fm(v, 2)} m · phần ống phía sau dời theo`); changed(); } else render(); };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') end(true); if (ev.key === 'Escape') end(false); });
  inp.addEventListener('blur', () => end(true));
}
// ---------- Dòng chảy: chiều nước, vận tốc, áp suất từng đoạn ----------
const PSTOP = [[0, '#d7301f'], [0.5, '#f46d43'], [1, '#fdae61'], [1.5, '#fee08b'], [2, '#a6d96a'], [2.6, '#1a9850'], [3.5, '#2c7bb6']];
function pcol(bar) {
  if (!(bar > 0)) return PSTOP[0][1];
  for (let i = 1; i < PSTOP.length; i++) if (bar <= PSTOP[i][0]) { const [a, ca] = PSTOP[i - 1], [b, cb] = PSTOP[i], t = (bar - a) / (b - a), h = c => [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16)), A = h(ca), B = h(cb); return '#' + A.map((v, j) => Math.round(v + (B[j] - v) * t).toString(16).padStart(2, '0')).join(''); }
  return PSTOP[PSTOP.length - 1][1];
}
function flowSegs() {
  if (!G || !R || !R.ok || !R.edges) return [];
  const out = [];
  G.edges.forEach((e, i) => {
    const r = R.edges[i]; if (!r) return;
    const A = G.nodes[e.a], B = G.nodes[e.b]; if (!A || !B) return;
    const down = G.parent[e.b] === e.a ? 1 : G.parent[e.a] === e.b ? -1 : 0;
    const [u, w] = down >= 0 ? [e.a, e.b] : [e.b, e.a], U0 = G.nodes[u], W0 = G.nodes[w];
    const Pu = R.P[u] / BAR, Pw = R.P[w] / BAR, pp = e.pid ? doc.pipes.find(x => x.id === e.pid) : null;
    if (pp && !vis('pipe', pp)) return;
    out.push({ a: [U0.x, U0.y, U0.z], b: [W0.x, W0.y, W0.z], q: r.q, v: r.v, Pa: Pu, Pb: Pw, link: !!e.link, type: e.type, w: pipeW(e.type), pid: e.pid, on: r.q > 1e-3 && down !== 0 });
  });
  return out;
}
// lớp phủ dòng chảy theo tọa độ màn hình (dùng chung mặt bằng, mặt đứng)
function flowSVG(segs, P2) {
  let g = '<g class="flowov">';
  for (const f of segs) {
    const A = P2(f.a), B = P2(f.b); if (!A || !B) continue;
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 2) continue;
    const pa = pcol(f.Pa), pb = pcol(f.Pb), w = Math.max(2.2, f.w * 0.7 + 1.2);
    if (!f.on) { g += `<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}" stroke="#8a97a2" stroke-width="${w.toFixed(1)}" stroke-dasharray="2 6" fill="none" stroke-linecap="round" opacity="0.7"/>`; continue; }
    const dur = Math.max(0.12, Math.min(6, 0.42 / Math.max(0.03, f.v)));
    // nền màu áp (đổi dần từ đầu vào tới đầu ra) + vạch trắng chạy theo chiều nước
    const id = 'fg' + Math.round(A[0] * 7 + A[1] * 13 + B[0] * 3 + B[1]).toString(36).replace('-', 'm') + (L | 0);
    g += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}"><stop offset="0" stop-color="${pa}"/><stop offset="1" stop-color="${pb}"/></linearGradient>`;
    g += `<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}" stroke="url(#${id})" stroke-width="${(w + 2.5).toFixed(1)}" fill="none" stroke-linecap="round" opacity="0.88"/>`;
    g += `<path d="M${A[0].toFixed(1)} ${A[1].toFixed(1)}L${B[0].toFixed(1)} ${B[1].toFixed(1)}" class="fl" stroke="#ffffff" stroke-width="${Math.max(1.2, w * 0.45).toFixed(1)}" stroke-dasharray="6 12" style="animation-duration:${dur.toFixed(2)}s;animation-delay:-${((performance.now() / 1000) % dur).toFixed(3)}s"><title>${f.link ? 'Dây nối béc' : 'Ống'} · ${fm(f.q / 60, 2)} L/ph · v ${fm(f.v, 2)} m/s · áp ${fm(f.Pa, 2)} → ${fm(f.Pb, 2)} bar</title></path>`;
    if (L > 60 && !f.link) { const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], an = Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI; g += `<path transform="translate(${m[0].toFixed(1)} ${m[1].toFixed(1)}) rotate(${an.toFixed(1)})" d="M-5 -5L4 0L-5 5Z" fill="#ffffff" stroke="${pb}" stroke-width="1.2"/>`; }
  }
  // điểm yếu nhất / mạnh nhất: béc
  if (R && R.ok) {
    const on = R.emitters.filter(e => e.st !== 'off' && vis('item', e.it)); if (on.length) {
      const lo = on.reduce((a, b) => b.Pe < a.Pe ? b : a), hi = on.reduce((a, b) => b.Pe > a.Pe ? b : a);
      for (const [e, t, c] of [[lo, 'Áp yếu nhất', '#d7301f'], [hi, 'Áp mạnh nhất', '#2c7bb6']]) { const p = P2([e.it.x, e.it.y, +e.it.z || 0]); if (!p || (e === hi && lo === hi && t === 'Áp mạnh nhất')) continue; g += `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><circle r="13" fill="none" stroke="${c}" stroke-width="2.5" class="flpulse"/><rect x="12" y="${t === 'Áp yếu nhất' ? -30 : 14}" width="${t.length * 6.4 + 54}" height="18" rx="9" fill="${c}"/><text x="${20}" y="${t === 'Áp yếu nhất' ? -17 : 27}" fill="#fff" font-size="11.5" font-weight="700">${t} ${fm(e.Pe / BAR, 2)} bar</text></g>`; }
    }
  }
  return g + '</g>';
}
function flowLegend() {
  for (const id of ['cad', 'elev']) {
    const el = document.getElementById(id); if (!el) continue;
    const box = el.parentNode; let lg = box.querySelector('.flowleg');
    if (!opt.L.flow) { if (lg) lg.remove(); continue; }
    if (!lg) { lg = document.createElement('div'); lg.className = 'flowleg'; box.appendChild(lg); }
    const fs = flowSegs().filter(f => f.on), vmax = fs.length ? Math.max(...fs.map(f => f.v)) : 0, ps = fs.flatMap(f => [f.Pa, f.Pb]);
    lg.innerHTML = `<b>Dòng chảy</b> · vạch trắng chạy theo chiều nước, càng nhanh vận tốc càng lớn<div class="bar"></div><div class="sc"><span>0</span><span>0,5</span><span>1</span><span>1,5</span><span>2</span><span>2,6</span><span>≥3,5 bar</span></div><div class="sc"><span>áp yếu</span><span>áp mạnh</span></div>${fs.length ? `<div>Áp trên ống ${fm(Math.min(...ps), 2)}–${fm(Math.max(...ps), 2)} bar · v lớn nhất ${fm(vmax, 2)} m/s${vmax > 1.5 ? ' (quá nhanh, nên tăng cỡ ống)' : ''}</div>` : '<div>Chưa có dòng chảy: kiểm tra nguồn, bơm, khu đang chạy.</div>'}`;
  }
}
function wallNear(p) {
  const M2 = MT(); if (!M2) return null; let best = null;
  for (const w of doc.walls) { if (!vis('wall', w)) continue; const q = M2.project(w.pts, p); if (q.d <= (+w.t || 0.2) / 2 + 10 / view.s && (!best || q.d < best.d)) best = { w, d: q.d, s: q.s, q: q.q, i: q.i }; }
  if (best) best.s = +(opt.snap ? Math.round(best.s / 0.05) * 0.05 : best.s).toFixed(3);
  return best;
}
function wallsSVG(s, k, isSel, ex) {
  const M2 = MT(); let g = '';
  const pat = M2 && s >= 14 && opt.wallTex !== false;
  if (M2) g += `<defs>${M2.defs('wm', 'plan', 1)}</defs>`;
  const dimSeen = new Set();
  for (const w of doc.walls) {
    const t = +w.t || 0.2, g0 = gh('wall', w), sl = isSel('wall', w.id), mt = M2 ? M2.get(w.mat) : { base: '#ccc', edge: '#5d6b75' };
    const R0 = M2 ? M2.runs(w) : { runs: [w.pts], ops: [] }, cl = !R0.ops.length && M2 && M2.isClosed(w.pts);
    const P = r => r.map(p => p[0] + ',' + p[1]).join(' ');
    const el = (r, extra) => cl ? `<polygon points="${P(r.slice(0, -1))}" ${extra}/>` : `<polyline points="${P(r)}" ${extra}/>`;
    const inner = Math.max(t * 0.35, t - 2.4 * k), fillC = w.col || mt.base;
    g += `<g class="wallg${sl ? ' sel' : ''}${g0}">`;
    // viền đậm (nét cắt) + lõi hoa văn
    for (const r of R0.runs) g += el(r, `fill="none" stroke="${mt.edge}" stroke-width="${t}" stroke-linejoin="miter" stroke-miterlimit="8" stroke-linecap="butt" class="wedge"`);
    for (const r of R0.runs) g += el(r, `fill="none" stroke="${pat && !w.col ? `url(#wm-${M2 ? (M2.MATS[w.mat] ? w.mat : 'plaster') : ''})` : fillC}" stroke-width="${+inner.toFixed(4)}" stroke-linejoin="miter" stroke-miterlimit="8" stroke-linecap="butt" class="wfill"`);
    if (!ex) g += `<polyline data-t="wall" data-id="${w.id}" points="${P(w.pts)}" fill="none" stroke="transparent" stroke-width="${t}" class="whit"/>`;
    for (const o of R0.ops) {
      const ang = Math.atan2(o.uy, o.ux) * 180 / Math.PI;
      g += `<g transform="translate(${o.P.x} ${o.P.y}) rotate(${ang})" class="op op-${o.t}${sel && sel.t === 'wall' && sel.id === w.id && sel.oi === w.ops.indexOf(o.o) ? ' on' : ''}"${ex ? '' : ` data-t="op" data-id="${w.id}" data-oi="${w.ops.indexOf(o.o)}"`}>${opSym(o, t, s)}</g>`;
    }
    g += `</g>`;
    if (opt.L.wdim && !g0 && s > 18) { const key = w.pts.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' '); if (!dimSeen.has(key)) { dimSeen.add(key); g += wallDims(w, t, k, R0.ops, s >= 45 || sl); } }
  }
  return g;
}
// kích thước tường: từng đoạn (mặt ngoài) + chia theo ô cửa
function wallDims(w, t, k, ops, detail) {
  const pts = w.pts, cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  let g = '';
  const one = (a, b, n, off, lab, cls, ii) => {
    const A = [a[0] + n[0] * off, a[1] + n[1] * off], B = [b[0] + n[0] * off, b[1] + n[1] * off];
    const ext = [[[a[0] + n[0] * t / 2, a[1] + n[1] * t / 2], [A[0] + n[0] * 3 * k, A[1] + n[1] * 3 * k]], [[b[0] + n[0] * t / 2, b[1] + n[1] * t / 2], [B[0] + n[0] * 3 * k, B[1] + n[1] * 3 * k]]];
    return dimLine(ext, A, B, lab, k, 'wdim' + (cls ? ' ' + cls : ''), ii != null ? ` data-t="wdim" data-id="${w.id}" data-i="${ii}" class="dimhit" pointer-events="all"` : '').replace('<g class="wdim', '<g pointer-events="none" class="wdim');
  };
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue;
    let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if ((m[0] + n[0] * 0.1 - cx) ** 2 + (m[1] + n[1] * 0.1 - cy) ** 2 < (m[0] - cx) ** 2 + (m[1] - cy) ** 2) n = [-n[0], -n[1]];
    const so = detail ? ops.filter(o => o.i === i) : [], off = t / 2 + 0.45 + (so.length ? 0.35 : 0);
    g += one(a, b, n, off, fm(L, 2), '', i);
    if (so.length) { // chuỗi kích thước chi tiết: tường – cửa – tường
      const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], C0 = MT().cum(pts)[i]; let s0 = 0;
      for (const o of so) { const p0 = o.a - C0, p1 = o.b - C0; if (p0 - s0 > 0.05) g += one([a[0] + u[0] * s0, a[1] + u[1] * s0], [a[0] + u[0] * p0, a[1] + u[1] * p0], n, t / 2 + 0.4, fm(p0 - s0, 2), 'sub'); g += one([a[0] + u[0] * p0, a[1] + u[1] * p0], [a[0] + u[0] * p1, a[1] + u[1] * p1], n, t / 2 + 0.4, fm(p1 - p0, 2), 'sub op'); s0 = p1; }
      if (L - s0 > 0.05) g += one([a[0] + u[0] * s0, a[1] + u[1] * s0], b, n, t / 2 + 0.4, fm(L - s0, 2), 'sub');
    }
  }
  return g;
}
function render(ex) {
  const V = ex || view, s = V.s, W = ex ? ex.W : svg.clientWidth || 800, H = ex ? ex.H : svg.clientHeight || 520, k = 1 / s;
  const sel0 = sel, draft0 = draft, snap0 = snapR; if (ex) { sel = null; draft = null; snapR = null; }
  // PR: trình bày bản in (ký hiệu chuẩn, không theo tỉ lệ, ghi chú bằng mũi tên ở ngoài)
  const PR = ex && ex.pr ? ex.pr : null, SY = PR && window.TuoiSym, zk = PR ? (+PR.symK || 1.5) : 1, inl = !PR || PR.tags === 'inline';
  dimStyle = (PR && PR.dimSt) || opt.dimSt || 'arrow';
  try {
  if (doc.dims.length) syncDims();
  syncPlantZones();
  const x0 = -V.tx / s, y0 = -V.ty / s, x1 = (W - V.tx) / s, y1 = (H - V.ty) / s;
  const px = v => `transform="translate(${v[0]} ${v[1]}) scale(${k})"`, pxs = v => `transform="translate(${v[0]} ${v[1]}) scale(${k * zk})"`;
  let g = `<g transform="matrix(${s} 0 0 ${s} ${V.tx} ${V.ty})">`;
  if (opt.L.grid && !ex) {
    let st = opt.grid; while (st * s < 9) st *= st < 1 ? 5 : 2;
    let d1 = '', d2 = '';
    for (let x = Math.floor(x0 / st) * st; x <= x1; x += st) { if (Math.abs(x - Math.round(x)) < 1e-6) d2 += `M${x} ${y0}V${y1}`; else d1 += `M${x} ${y0}V${y1}`; }
    for (let y = Math.floor(y0 / st) * st; y <= y1; y += st) { if (Math.abs(y - Math.round(y)) < 1e-6) d2 += `M${x0} ${y}H${x1}`; else d1 += `M${x0} ${y}H${x1}`; }
    g += `<path d="${d1}" class="g1" vector-effect="non-scaling-stroke"/><path d="${d2}" class="g2" vector-effect="non-scaling-stroke"/>`;
  }
  const isSel = (t, id) => (sel && sel.t === t && sel.id === id) || multi.some(m => m.t === t && m.id === id);
  const ring = pts => 'M' + pts.map(p => p[0] + ' ' + p[1]).join('L') + 'Z';
  if (opt.L.deco !== 0 && window.TuoiScene && doc.deco.length) {
    const SC = window.TuoiScene, list = doc.deco.slice().sort((a, b) => (SC.lib(b.k).ground - SC.lib(a.k).ground) || ((+a.z || 0) - (+b.z || 0)) || (SC.dims(a).h - SC.dims(b).h));
    for (const o of list) {
      const g0 = gh('deco', o), sl = isSel('deco', o.id), cr = SC.corners(o);
      const rf = SC.lib(o.k).g3 === 'roof' && doc.walls.length ? ` opacity="${opt.lvlId ? 0.85 : 0.32}"` : '';
      g += `<g data-t="deco" data-id="${o.id}" class="deco${g0}"${rf}${o.lock && !ex ? ' pointer-events="none"' : ''}>${SC.plan(o)}${ex ? '' : `<path d="${ring(cr)}" fill="transparent"/>`}${sl ? `<path d="${ring(cr)}" fill="none" stroke="#d4541b" stroke-width="1.6" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>` : ''}</g>`;
      if (sl && !ex && !multi.length) g += cr.map((c, i) => `<circle data-t="dh" data-id="${o.id}" data-i="${i}" cx="${c[0]}" cy="${c[1]}" r="${5 * k}" fill="#fff" stroke="#d4541b" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('');
    }
  }
  if (opt.L.areas) for (const a of doc.areas) {
    const A = SH.areaOf(a), c = SH.labelPt(a), g0 = gh('area', a);
    const ir = IRR && IRR.areas.find(x => x.id === a.id);
    g += `<path data-t="area" data-id="${a.id}" d="${ring(a.pts)}${(a.holes || []).map(h => ring(h.pts)).join('')}" fill-rule="evenodd" class="area${isSel('area', a.id) ? ' sel' : ''}${g0}" vector-effect="non-scaling-stroke"/>`;
    if (opt.L.labels && !g0 && (!PR || PR.areaLbl !== false)) g += `<g ${px(c)} class="lbl"><text text-anchor="middle" y="-4" font-weight="700">${esc(a.name)}</text><text text-anchor="middle" y="11">${fm(A, 1)} m²${ir && ir.minutes ? ` · ${fm(ir.minutes, 0)} phút` : ''}</text></g>`;
  }
  if (opt.L.plants) for (const c of doc.plants) {
    const sp = PL.spec(c), r = Math.max(0.06, (PL.val(c, 'd') || 0.3) / 2), w = PW.find(x => x.id === c.id), g0 = gh('plant', c);
    const leaf = '#' + (sp.leaf || 0x3f8f3f).toString(16).padStart(6, '0'), fl = sp.flower ? '#' + sp.flower.toString(16).padStart(6, '0') : null;
    const ok = w && w.Lh > 0, ring2 = !w ? '' : ok ? 'pw ok' : 'pw no';
    g += `<g data-t="plant" data-id="${c.id}" class="plant${isSel('plant', c.id) ? ' sel' : ''}${g0}"><circle cx="${c.x}" cy="${c.y}" r="${r}" fill="${leaf}" fill-opacity="${sp.form === 'grass' ? 0.12 : 0.28}" stroke="${leaf}" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
    if (sp.form === 'palm' || sp.form === 'tree') for (let k = 0; k < (sp.form === 'palm' ? 7 : 5); k++) { const t = k / (sp.form === 'palm' ? 7 : 5) * 6.283; g += `<path d="M${c.x} ${c.y}L${c.x + r * 0.92 * Math.cos(t)} ${c.y + r * 0.92 * Math.sin(t)}" stroke="${leaf}" stroke-width="1" vector-effect="non-scaling-stroke"/>`; }
    if (ring2 && !g0) g += `<circle cx="${c.x}" cy="${c.y}" r="${Math.max(0.05, +c.root || sp.root)}" class="${ring2}" vector-effect="non-scaling-stroke"/>`;
    if (+c.pd > 0) g += `<circle cx="${c.x}" cy="${c.y}" r="${c.pd / 200}" class="potrim" fill="none" stroke="#b35a2e" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`;
    g += `<g ${px([c.x, c.y])}>${sp.pot ? `<rect x="-4" y="-4" width="8" height="8" rx="2" fill="#b35a2e" stroke="#fff" stroke-width="1"/>` : `<circle r="3" fill="#6b4a2b" stroke="#fff" stroke-width="1"/>`}${fl ? `<circle cx="4" cy="-4" r="2.4" fill="${fl}"/>` : ''}${opt.L.labels && !g0 && inl && ((s >= 110 && r * s > 22) || isSel('plant', c.id)) ? `<text y="${Math.max(14, r * s + 11)}" text-anchor="middle" class="t">${esc(c.name || sp.name.split(/[(,–]/)[0].trim())}</text>` : ''}</g></g>`;
  }
  if (opt.L.cover && R && R.ok && !(PR && PR.cover === 'off')) for (const e of R.emitters) {
    const sp = C.EMITTERS[e.it.em]; if (!sp || e.st === 'off' || e.r <= 0 || !vis('item', e.it)) continue;
    const r = e.r, arc = +e.it.arc || sp.arc || 360, rot = (+e.it.rot || 0) * Math.PI / 180;
    const cl = (e.st === 'ok' ? 'cov' : 'cov bad') + (PR && PR.cover === 'line' ? ' line' : '');
    if (arc >= 359) g += `<circle cx="${e.it.x}" cy="${e.it.y}" r="${r}" class="${cl}" vector-effect="non-scaling-stroke"/>`;
    else { const a0 = rot - arc / 2 * Math.PI / 180, a1 = rot + arc / 2 * Math.PI / 180; g += `<path d="M${e.it.x} ${e.it.y}L${e.it.x + r * Math.cos(a0)} ${e.it.y + r * Math.sin(a0)}A${r} ${r} 0 ${arc > 180 ? 1 : 0} 1 ${e.it.x + r * Math.cos(a1)} ${e.it.y + r * Math.sin(a1)}Z" class="${cl}" vector-effect="non-scaling-stroke"/>`; }
  }
  if (opt.L.walls) g += wallsSVG(s, k, isSel, ex);
  if (!ex && tool === 'open' && cursor && MT()) { const h0 = wallNear(cursor); if (h0) { const M2 = MT(), k0 = opt.opT || 'door', wd = opt.opW || M2.OP0[k0].w, tw = +h0.w.t || 0.2, P0 = M2.at(h0.w.pts, h0.s); g += `<g transform="translate(${P0.x} ${P0.y}) rotate(${Math.atan2(P0.uy, P0.ux) * 180 / Math.PI})" pointer-events="none" opacity="0.75">${opSym({ t: k0, w: wd, o: {} }, tw, s)}<rect x="${-wd / 2}" y="${-tw / 2}" width="${wd}" height="${tw}" fill="none" stroke="#ff8a1f" stroke-width="2" vector-effect="non-scaling-stroke"/></g>`; } }
  let dimG = '';
  if (opt.L.dims) for (const d of doc.dims) dimG += dimSVG(d, k, isSel('dim', d.id));
  if (PR) g += `<g class="ann">${dimG}</g><g class="sys">`;
  if (opt.L.links && G) for (const e of G.emitters) {
    if (e.direct || !vis('item', e.it)) continue; const h = G.nodes[e.host];
    g += `<line x1="${h.x}" y1="${h.y}" x2="${e.it.x}" y2="${e.it.y}" class="link" stroke="${pipeCol(e.tube)}" vector-effect="non-scaling-stroke"/>`;
  }
  let plenG = '';
  if (opt.L.pipes) for (const p of doc.pipes) {
    const fast = R && R.ok && R.edges.some(e => e.pid === p.id && e.v > 1.5);
    const PP = C.PIPES[p.type] || C.PIPES.pe16, pw = Math.max(pipeW(p.type), PP.od / 1000 * s), ptsS = p.pts.map(v => v[0] + ',' + v[1]).join(' ');
    g += `<polyline data-t="pipe" data-id="${p.id}" points="${ptsS}" fill="none" stroke="${pipeCol(p.type)}" stroke-width="${+pw.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" class="pipe${isSel('pipe', p.id) ? ' sel' : ''}${fast ? ' fast' : ''}${p.mount === 'buried' || inShaft(p) ? ' hid' : ''}${gh('pipe', p)}"/>`;
    if (!gh('pipe', p) && s > 22) g += mountSym(p, pw, k);
    if (opt.L.plen && !gh('pipe', p) && s > 14 && (!PR || PR.plen !== false)) plenG += PR ? plenPrint(p, k, s, zk) : plenSVG(p, pw, k, s);
    if (!PR && PP.group !== 'micro' && pw >= 2.4 && !gh('pipe', p)) g += `<polyline points="${ptsS}" fill="none" stroke="${matOf(p.type).hi}" stroke-width="${+(pw * 0.28).toFixed(2)}" stroke-opacity="0.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" class="phl" pointer-events="none" transform="translate(${(-pw * 0.18 / s).toFixed(4)} ${(-pw * 0.18 / s).toFixed(4)})"/>`;
    for (let i = 0; i + 1 < p.pts.length; i++) {
      const a = p.pts[i], b = p.pts[i + 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3 && Math.abs((a[2] || 0) - (b[2] || 0)) > 1e-3 && SY) g += `<g ${pxs(a)}>${SY.fit({ kind: 'riser', dirs: [{ v: [0, 0, b[2] > a[2] ? 1 : -1] }] })}</g>`;
      else if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3 && Math.abs((a[2] || 0) - (b[2] || 0)) > 1e-3) g += `<g ${px(a)}><circle r="7" fill="#fff" stroke="${pipeCol(p.type)}" stroke-width="2"/><path d="M0 ${b[2] > a[2] ? 4 : -4}V${b[2] > a[2] ? -4 : 4}M-3 ${b[2] > a[2] ? -1 : 1}L0 ${b[2] > a[2] ? -4 : 4}L3 ${b[2] > a[2] ? -1 : 1}" fill="none" stroke="${pipeCol(p.type)}" stroke-width="1.5"/>${opt.L.labels ? `<text x="9" y="4" class="t">${fm(a[2], 2)}→${fm(b[2], 2)} m</text>` : ''}</g>`;
    }
    if (!ex && sel && sel.t === 'pipe' && sel.id === p.id && !multi.length && sideTab === 'prop') {
      const on = new Set(segsOf(p));
      for (const sg of segInfo(p)) { if (sg.riser) continue; const a = p.pts[sg.i], b = p.pts[sg.i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], y = on.has(sg.i);
        if (y) g += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#ff8a1f" stroke-opacity="0.45" stroke-width="${+(pw + 8).toFixed(1)}" stroke-linecap="round" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
        g += `<g ${px(m)} pointer-events="none"><circle r="8" fill="${y ? '#ff8a1f' : '#fff'}" stroke="#ff8a1f" stroke-width="1.5"/><text y="3.6" text-anchor="middle" font-size="10" font-weight="700" fill="${y ? '#fff' : '#c25a00'}">${sg.i + 1}</text></g>`; }
    }
    if (opt.L.labels && inl && s > 25 && vis('pipe', p)) {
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
    if (SY) { g += `<g ${pxs([f.x, f.y])} class="fit">${SY.fit(f)}</g>`; continue; }
    g += `<g ${px([f.x, f.y])} class="fit${f.auto ? '' : ' man'}" data-t="vx-node" data-x="${f.x}" data-y="${f.y}"><title>${esc(f.name)}${f.count > 1 ? ' ×' + f.count : ''}${f.auto ? ' (tự động)' : ' (đã chọn)'}</title><circle r="${f.link ? 5 : 9}" fill="transparent"/>${fitSVG(f, s)}${f.auto ? '' : `<circle r="${Math.max(7, (C.PIPES[f.pa] || C.PIPES.pe16).od * 1.2 / 1000 * s)}" fill="none" class="manr" stroke="#7d4fd8" stroke-width="1.2" stroke-dasharray="2 2"/>`}</g>`;
  }
  if (opt.L.items) for (const it of doc.items) {
    if (it.kind === 'emitter') {
      const r = R && R.ok ? R.emitters.find(e => e.id === it.id) : null, col = r ? ST[r.st] : '#9aa7b2', sp = C.EMITTERS[it.em] || {};
      const mark = sp.pat === 'mist' ? '<circle cx="-3" cy="-3" r="1" fill="#fff"/><circle cx="3" cy="-2" r="1" fill="#fff"/><circle cy="3" r="1" fill="#fff"/>' : sp.pat === 'drip' || sp.pat === 'dripline' || sp.pat === 'bubbler' ? '<path d="M0 -3C2 0 2 2 0 3C-2 2 -2 0 0 -3Z" fill="#fff"/>' : '<path d="M-3 0H3M0 -3V3" stroke="#fff" stroke-width="1.4"/>';
      const rr = sp.inline ? 3 : 5.5;
      if (SY) { g += `<g ${pxs([it.x, it.y])} class="it" data-t="item" data-id="${it.id}">${SY.em(sp, it)}${inl && opt.L.labels && r && !sp.inline && vis('item', it) ? `<text x="7" y="-6" class="t">${fm(r.Pe / BAR, 2)}</text>` : ''}</g>`; continue; }
      g += `<g ${px([it.x, it.y])} data-t="item" data-id="${it.id}" class="it${isSel('item', it.id) ? ' sel' : ''}${gh('item', it)}"><circle r="${rr + 3}" fill="transparent"/><circle r="${rr}" fill="${col}" stroke="#fff" stroke-width="1.2"/>${sp.inline ? '' : mark}${opt.L.labels && r && s > 55 && !sp.inline && vis('item', it) ? `<text x="7" y="-6" class="t">${fm(r.Pe / BAR, 2)}</text>` : ''}</g>`;
    } else {
      const f = ICON[it.kind] || (() => '<circle r="6" fill="#999"/>');
      if (SY) { g += `<g ${pxs([it.x, it.y])} class="it" data-t="item" data-id="${it.id}">${SY.dev(it.kind, it)}${inl && opt.L.labels && vis('item', it) && ['source', 'pump', 'timer'].includes(it.kind) ? `<text y="${(14 / zk + 10).toFixed(1)}" text-anchor="middle" class="t">${esc(it.label || itemLabel(it))}</text>` : ''}</g>`; continue; }
      g += `<g ${px([it.x, it.y])} data-t="item" data-id="${it.id}" class="it${isSel('item', it.id) ? ' sel' : ''}${gh('item', it)}"><circle r="15" fill="transparent"/>${f(it)}${opt.L.labels && vis('item', it) && (s >= 90 || isSel('item', it.id) || ['source', 'pump', 'timer'].includes(it.kind)) ? `<text y="24" text-anchor="middle" class="t">${esc(it.label || itemLabel(it))}</text>` : ''}</g>`;
    }
  }
  if (opt.L.items && G) {
    const tms = doc.items.filter(i => i.kind === 'timer');
    if (tms.length) for (const v of doc.items.filter(i => (i.kind === 'valve' && i.model !== 'tport') || i.kind === 'pump')) { const tm = tms.find(t => t.id === v.tm) || tms[0]; g += `<path d="M${tm.x} ${tm.y}H${v.x}V${v.y}" class="wire" vector-effect="non-scaling-stroke"/>`; }
  }
  if (!PR) g += dimG;
  if (PR) g += '</g><g class="ann">' + plenG + '</g>'; else g += plenG;
  for (const n of doc.notes) g += `<g ${px([n.x, n.y])} data-t="note" data-id="${n.id}" class="note${isSel('note', n.id) ? ' sel' : ''}"><text>${esc(n.text)}</text></g>`;
  if (doc.tags.length && opt.L.tags !== 0) g += PR ? `<g class="ann">${tagsSVG(k)}</g>` : tagsSVG(k);
  // tay nắm đỉnh
  if (sel && ['pipe', 'wall', 'area'].includes(sel.t)) {
    const o = find(sel); if (o) (sel.t === 'area' ? SH.handles(o) : o.pts).forEach((p, i) => { g += `<rect data-t="vx" data-id="${o.id}" data-vi="${i}" x="${p[0] - 4.5 * k}" y="${p[1] - 4.5 * k}" width="${9 * k}" height="${9 * k}" class="hdl${sel.vi === i ? ' on' : ''}"/>`; });
  }
  if (sel && sel.t === 'node') g += `<g ${px([sel.x, sel.y])}><circle r="10" class="nodesel"/></g>`;
  if (!ex && spr && tool === 'spread' && doc.pipes.includes(spr.p)) { const h = pipeNear(cursor, 40); g += `<g ${px(spr.q)}><circle r="6" class="nodesel"/></g>`; if (h && h.p === spr.p) { const a = Math.min(spr.s, h.s), b = Math.max(spr.s, h.s), P2 = []; for (let t = a; t < b; t += Math.max(0.02, (b - a) / 60)) { const q = pipeAt(spr.p, t); P2.push(q.x + ',' + q.y); } const q = pipeAt(spr.p, b); P2.push(q.x + ',' + q.y); g += `<polyline points="${P2.join(' ')}" class="sprl" vector-effect="non-scaling-stroke"/>`; } }
  // tay nắm giữa đoạn ống: kéo song song
  if (!ex && sel && sel.t === 'pipe' && !multi.length && tool === 'select') { const o = find(sel); if (o) for (let i = 0; i + 1 < o.pts.length; i++) { const a = o.pts[i], b = o.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L * s < 40) continue; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], an = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; g += `<g transform="translate(${m[0]} ${m[1]}) rotate(${an.toFixed(1)}) scale(${k})" data-t="pseg" data-id="${o.id}" data-i="${i}" class="pseg"><rect x="-9" y="-4" width="18" height="8" rx="2"/><path d="M0 -9V9M-3 -6L0 -9L3 -6M-3 6L0 9L3 6"/></g>`; } }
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
  // mặt phẳng mặt đứng (liên kết): đường cắt + hướng nhìn, kéo được
  const EP = !ex && window.TuoiElev && window.TuoiElev.plane ? window.TuoiElev.plane() : null;
  if (EP && EP.show) {
    const hz = EP.axis === 'y';   // mặt phẳng song song trục x (nhìn trước/sau)
    const d = EP.d, ar = EP.sign;
    const A = hz ? [x0, d] : [d, y0], B = hz ? [x1, d] : [d, y1], mid = hz ? [(x0 + x1) / 2, d] : [d, (y0 + y1) / 2];
    g += `<g class="secl" data-t="secline"><path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" vector-effect="non-scaling-stroke" class="secp"/><path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" vector-effect="non-scaling-stroke" class="sechit"/>`;
    for (const t of [0.12, 0.88]) { const q = hz ? [x0 + (x1 - x0) * t, d] : [d, y0 + (y1 - y0) * t]; g += `<g ${px(q)}><path d="${hz ? `M0 0V${-ar * 22}M-6 ${-ar * 14}L0 ${-ar * 22}L6 ${-ar * 14}` : `M0 0H${-ar * 22}M${-ar * 14} -6L${-ar * 22} 0L${-ar * 14} 6`}" class="secar"/><text x="${hz ? 8 : -ar * 26}" y="${hz ? -ar * 12 : -8}" class="t sect" text-anchor="${hz ? 'start' : ar > 0 ? 'end' : 'start'}">${esc(EP.name)}</text></g>`; }
    g += `</g>`;
  }
  if (!ex && hoverX && hoverX.src === 'elev') {
    const hz = hoverX.axis === 'y', v = hoverX.u;
    g += `<path d="${hz ? `M${v} ${y0}V${y1}` : `M${x0} ${v}H${x1}`}" class="hovl" vector-effect="non-scaling-stroke"/>`;
    if (hoverX.p) g += `<g ${px(hoverX.p)}><circle r="6" class="hovp"/><text x="9" y="-8" class="t">z ${fm(hoverX.z, 2)} m</text></g>`;
  }
  // khung chọn
  if (drag && drag.band) { const a = drag.band.a, b = drag.band.b; g += `<rect x="${Math.min(a[0], b[0])}" y="${Math.min(a[1], b[1])}" width="${Math.abs(b[0] - a[0])}" height="${Math.abs(b[1] - a[1])}" class="band${b[0] < a[0] ? ' cross' : ''}" vector-effect="non-scaling-stroke"/>`; }
  // kéo đẩy: cạnh đang trỏ
  if (pp0 && pp0.seg) g += `<path d="M${pp0.seg[0][0]} ${pp0.seg[0][1]}L${pp0.seg[1][0]} ${pp0.seg[1][1]}" class="ppedge" vector-effect="non-scaling-stroke"/>`;
  if (mv && mv.base) g += `<path d="M${mv.base[0]} ${mv.base[1]}L${mv.cur[0]} ${mv.cur[1]}" class="mvline" vector-effect="non-scaling-stroke"/><g ${px(mv.base)}><circle r="5" class="hovp"/></g>`;
  if (snapR && tool !== 'pan' && (tool !== 'select' || (drag && (drag.move || drag.vx)))) {
    const p = snapR.p, col = snapR.col || '#0a62b5';
    for (const gd of snapR.guides || []) g += `<path d="M${gd.a[0]} ${gd.a[1]}L${gd.b[0]} ${gd.b[1]}" stroke="${gd.col}" stroke-width="1.4" ${gd.dash ? 'stroke-dasharray="2 4"' : ''} vector-effect="non-scaling-stroke" fill="none"/>`;
    const k0 = snapR.kind || '';
    const sh = k0 === 'lưới' || !k0 ? `<path d="M-5 0H5M0 -5V5" stroke="${col}" stroke-width="1.5"/>` : /tường \(|sát mép/.test(k0) ? `<path d="M-6 5L0 -6L6 5Z" fill="none" stroke="${col}" stroke-width="2"/>` : /^trên/.test(k0) ? `<rect x="-5" y="-5" width="10" height="10" fill="none" stroke="${col}" stroke-width="2"/>` : /giao/.test(k0) ? `<path d="M-5 -5L5 5M5 -5L-5 5" stroke="${col}" stroke-width="2.2"/>` : /trung điểm/.test(k0) ? `<circle r="5" fill="${col}" fill-opacity=".25" stroke="${col}" stroke-width="2"/>` : /trục|thẳng hàng|45/.test(k0) ? `<circle r="3.5" fill="${col}"/>` : `<circle r="5.5" fill="none" stroke="${col}" stroke-width="2.2"/>`;
    let lab = k0;
    if (draft && draft.pts && draft.pts.length && draft.kind !== 'rect') { const a = draft.pts[draft.kind === 'circle' || draft.kind === 'ring' || draft.kind === 'sector' ? 0 : draft.pts.length - 1]; lab += ` · ${draft.kind === 'circle' || draft.kind === 'ring' || draft.kind === 'sector' ? 'R ' : ''}${fm(Math.hypot(p[0] - a[0], p[1] - a[1]), 2)} m`; }
    if (draft && draft.kind === 'rect' && draft.pts.length) { const a = draft.pts[0]; lab += ` · ${fm(Math.abs(p[0] - a[0]), 2)} × ${fm(Math.abs(p[1] - a[1]), 2)} m`; }
    if (draft && draft.kind === 'sector' && draft.pts.length === 2) { const a = draft.pts[0], d0 = Math.atan2(draft.pts[1][1] - a[1], draft.pts[1][0] - a[0]), d1 = Math.atan2(p[1] - a[1], p[0] - a[0]); let sp = (d1 - d0) * 180 / Math.PI; while (sp <= 0) sp += 360; lab = `góc ${fm(sp, 0)}°`; }
    if (mv && mv.base) lab += ` · dời ${fm(Math.hypot(mv.cur[0] - mv.base[0], mv.cur[1] - mv.base[1]), 2)} m`;
    if (drag && drag.move && drag.base) lab += ` · dời ${fm(Math.hypot(p[0] - drag.base[0], p[1] - drag.base[1]), 2)} m`;
    g += `<g ${px(p)}>${sh}<text x="9" y="-8" class="t snapt" style="fill:${col}">${esc(lab)}</text></g>`;
  }
  if (pp0 && pp0.on) g += `<g ${px(cursor)}><text x="10" y="18" class="t snapt">kéo ${fm(pp0.d || 0, 2)} m</text></g>`;
  if (ex) return g + '</g>';
  svg.innerHTML = g + '</g>' + (opt.L.flow ? flowSVG(flowSegs(), p => [p[0] * s + V.tx, p[1] * s + V.ty]) : '');
  document.dispatchEvent(new CustomEvent('plan:render'));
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
  const z = lvlZ(); if (z != null) { a.z = z; if (opt.lvlId) { a.lv = opt.lvlId; a.dz = 0; } }
  doc.areas.push(a); sel = { t: 'area', id: a.id };
}
function itemLabel(it) {
  if (it.kind === 'pump') return (C.PUMPS[it.pump] || { name: 'Bơm' }).name.replace(/^Bơm /, 'Bơm ');
  if (it.kind === 'source') return { tap: 'Nước máy', roof: 'Bồn mái', ground: 'Bể/bồn', well: 'Giếng', main: 'Thủy cục', floortap: 'Vòi tầng', stub: 'Ống chờ Ø' + (it.dn || 21) }[it.src] || 'Nguồn';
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
  const msg = syncAreas(); if (msg.length) toast(msg.join(' · '));
  syncPipes();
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
  if (opt.L.flow) flowLegend();
  document.dispatchEvent(new CustomEvent('plan:calc'));
}

/* ---------- Bảng thuộc tính ---------- */
let sideTab = 'prop'; const toProp = () => { if (sideTab !== 'calc') sideTab = 'prop'; };
const F = (lbl, f, v, o = {}) => `<label class="f${o.w2 ? ' w2' : ''}${o.u ? ' u' : ''}"><span>${lbl}</span><input data-f="${f}" type="${o.type || 'number'}" step="any" value="${esc(v == null ? '' : v)}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}>${o.u ? `<em>${o.u}</em>` : ''}</label>`;
const S = (lbl, f, v, opts, o = {}) => `<label class="f${o.w2 ? ' w2' : ''}"><span>${lbl}</span><select data-f="${f}">${opts.map(x => x.g ? `<optgroup label="${esc(x.g)}">${x.o.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>` : `<option value="${esc(x[0])}"${String(x[0]) === String(v) ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`;
const pipeOpts = () => [{ g: 'Dây nối béc', o: Object.entries(C.PIPES).filter(([, p]) => p.group === 'micro').map(([k, p]) => [k, p.name]) }, { g: 'Ống nhánh, ống chính', o: Object.entries(C.PIPES).filter(([, p]) => p.group !== 'micro').map(([k, p]) => [k, p.name]) }];
const srcTag = o => o.src ? ` · ${o.src}` : '';
const emOpts = () => { const g = {}; for (const [k, e] of Object.entries(C.EMITTERS)) { const c = e.cat + srcTag(e); (g[c] = g[c] || []).push([k, e.name]); } return Object.entries(g).map(([c, o]) => ({ g: c, o })); };
const pumpOpts = () => Object.entries(C.PUMP_TYPES).flatMap(([t, n]) => [null, 'tuoicay.com'].map(src => ({ g: n + (src ? ' · ' + src : ''), o: Object.entries(C.PUMPS).filter(([, p]) => p.type === t && (p.src || null) === src).map(([k, p]) => [k, `${p.name} · ${p.hmax} m · ${p.qmax} L/ph`]) }))).filter(x => x.o.length);
const timerOpts = () => [...new Set(Object.values(C.TIMERS).map(t => t.brand + srcTag(t)))].map(b => ({ g: b, o: Object.entries(C.TIMERS).filter(([, t]) => t.brand + srcTag(t) === b).map(([k, t]) => [k, t.name]) }));
const eqOpts = kind => Object.entries(C.EQUIP).filter(([, e]) => e.kind === kind).map(([k, e]) => [k, e.name + srcTag(e)]);

function renderSide() {
  const XT = window.TuoiSide || [], tabs = [['prop', 'Thuộc tính'], ...XT.filter(x => x.k === 'calc').map(x => [x.k, x.t]), ['res', 'Kết quả'], ['fit', 'Phụ kiện'], ...XT.filter(x => x.k !== 'calc').map(x => [x.k, x.t])];
  if (!tabs.some(x => x[0] === sideTab)) sideTab = 'prop';
  let h = `<div class="stabs">${tabs.map(([k, t]) => `<button type="button" data-side="${k}" aria-pressed="${sideTab === k}">${t}</button>`).join('')}</div>`;
  const xt = XT.find(x => x.k === sideTab);
  if (xt) { const a = document.activeElement; if (a && side.contains(a) && a.tagName === 'INPUT' && a.type !== 'checkbox') return; h += xt.html(); }
  else if (sideTab === 'prop') h += propHTML();
  else if (sideTab === 'res') h += resHTML();
  else h += fitHTML();
  const a = document.activeElement, keep = a && side.contains(a) && a.dataset.f ? a.dataset.f : null;
  if (keep && a.tagName === 'INPUT') { side.querySelectorAll('.sres').forEach(el => { const n = document.createElement('div'); n.innerHTML = resHTML(true); el.replaceWith(n.firstElementChild || n); }); return; }
  side.innerHTML = h;
}
function multiHTML() {
  const L = selList(), cnt = {};
  for (const s0 of L) { const o = find(s0); const k = s0.t === 'item' ? (o && o.kind === 'emitter' ? 'béc' : 'thiết bị') : { pipe: 'ống', wall: 'tường', area: 'vùng', plant: 'cây', note: 'ghi chú', dim: 'kích thước' }[s0.t]; cnt[k] = (cnt[k] || 0) + 1; }
  const ems = L.filter(s0 => s0.t === 'item' && (find(s0) || {}).kind === 'emitter'), pps = L.filter(s0 => s0.t === 'pipe'), pls = L.filter(s0 => s0.t === 'plant');
  let h = `<h3>Đang chọn ${L.length} đối tượng</h3><p class="hint">${Object.entries(cnt).map(([k, v]) => `${v} ${k}`).join(' · ')}. Kéo một đối tượng để dời cả nhóm (ống nối đi theo), hoặc dùng Dời (M) và gõ khoảng cách.</p><div class="g">`;
  if (ems.length) h += S(`Đổi loại cho ${ems.length} béc`, 'm.em', '', [['', 'Giữ nguyên…'], ...emOpts().flatMap(g => g.o)], { w2: 1 }) + F('Cao độ béc', 'm.z', '', { u: 'm', ph: 'giữ nguyên' });
  if (pps.length) h += S(`Đổi loại cho ${pps.length} ống`, 'm.type', '', [['', 'Giữ nguyên…'], ...pipeOpts().flatMap(g => g.o)], { w2: 1 }) + F('Cao độ cả ống', 'm.zall', '', { u: 'm', ph: 'giữ nguyên' });
  if (pls.length) h += S(`Đổi loại cho ${pls.length} cây`, 'm.sp', '', [['', 'Giữ nguyên…'], ...plantOpts().flatMap(g => g.o)], { w2: 1 });
  if (pps.length) h += dvHTML(pps.map(find).filter(Boolean));
  h += `</div><div class="btns">${pls.length ? `<button type="button" data-cmd="plantEmAll" class="pri">Đặt béc gợi ý cho các cây</button><button type="button" data-cmd="plantZoneAll">Mỗi cây thành 1 vùng tưới</button>` : ''}<button type="button" data-cmd="dup">Nhân bản nhóm</button><button type="button" data-cmd="del">Xóa ${L.length} đối tượng</button></div>`;
  return h;
}
const LYMODES = [['spray', 'Béc phun: góc 90°, mép 180°, lòng 360°'], ['square', 'Béc phun lưới vuông'], ['edge', 'Béc phun chỉ dọc mép'], ['rows', 'Dây nhỏ giọt theo hàng'], ['plants', 'Theo từng cây trong vùng']];
function autoHTML(o) {
  const A = opt.auto, ptsIn = doc.plants.filter(c => SH.inArea([c.x, c.y], o, c.z)).length;
  const emList = A.mode === 'rows' ? Object.entries(C.EMITTERS).filter(([, e]) => e.inline).map(([k, e]) => [k, e.name]) : A.mode === 'plants' ? Object.entries(C.EMITTERS).filter(([, e]) => ['drip', 'bubbler', 'mist', 'spray'].includes(e.pat)).map(([k, e]) => [k, e.name]) : Object.entries(C.EMITTERS).filter(([, e]) => ['spray', 'rotor', 'impact'].includes(e.pat) && e.r >= 0.8).map(([k, e]) => [k, `${e.name} · R ${fm(e.r, 1)} m`]);
  if (!emList.some(x => x[0] === A.em)) A.em = emList.length ? emList[0][0] : A.em;
  let h = `<h3 class="w2">Bố trí béc tự động</h3>` + S('Cách bố trí', 'au.mode', A.mode, LYMODES, { w2: 1 }) + (A.mode === 'plants' ? '' : S('Loại béc', 'au.em', A.em, emList, { w2: 1 }));
  if (A.mode !== 'plants') {
    const by = A.by || 'k', Ar = SH.areaOf(o), e = C.EMITTERS[A.em] || {};
    h += S('Chia theo', 'au.by', by, [['k', A.mode === 'rows' ? 'Khoảng cách lỗ' : 'Khoảng cách (% bán kính)'], ['area', 'Diện tích tưới mỗi béc'], ['n', 'Tổng số béc trong vùng'], ['rate', 'Cường độ tưới (mm/h)']], { w2: 1 });
    if (A.mode === 'rows') h += F('Hàng cách nhau', 'au.row', A.row, { u: 'm' }) + (by === 'k' ? F('Lỗ nhỏ giọt cách', 'au.step', A.step, { u: 'm' }) : '');
    else if (by === 'k') h += F('Khoảng cách béc', 'au.k', A.k, { u: '% R' });
    if (by === 'area') h += F('Diện tích mỗi béc', 'au.A', A.A == null ? '' : A.A, { u: 'm²', ph: A.mode === 'rows' ? '0,15' : '9' });
    if (by === 'n') h += F('Tổng số béc', 'au.n', A.n == null ? '' : A.n, { u: 'béc' });
    if (by === 'rate') h += F('Cường độ tưới', 'au.rate', A.rate == null ? '' : A.rate, { u: 'mm/h' });
    const sp = autoSpacing(o, A, e);
    h += `<p class="hint w2">Vùng ${fm(Ar, 2)} m²${sp.note ? ' · ' + sp.note : ''}.</p>`;
  }
  h += S('Nối ống nhánh', 'au.pipe', A.pipe, [['', 'Không vẽ ống'], ...pipeOpts()[1].o.filter(([k]) => /^pe|^pvc2[17]/.test(k))]) + F('Ống chạy cao hơn mặt vùng', 'au.pz', A.pz, { u: 'm' });
  h += `<label class="c w2"><input type="checkbox" data-f="au.clear"${A.clear ? ' checked' : ''}> Xóa béc cũ trong vùng trước khi bố trí</label>`;
  h += `<div class="w2 btns"><button type="button" class="pri" data-cmd="autoEm">Bố trí béc</button></div>`;
  h += `<h3 class="w2">Bố trí cây tự động</h3>` + S('Loại cây', 'au.sp', opt.plant, plantOpts(), { w2: 1 }) + S('Kiểu', 'au.pmode', A.pmode, [['grid', 'Lưới vuông'], ['tri', 'Lưới so le'], ['rows', 'Theo hàng'], ['edge', 'Dọc mép vùng']]) + F('Cây cách nhau', 'au.psp', A.psp, { u: 'm', ph: 'theo tán' });
  h += `<label class="c w2"><input type="checkbox" data-f="au.pclear"${A.pclear ? ' checked' : ''}> Xóa cây cũ trong vùng (${ptsIn} cây)</label><div class="w2 btns"><button type="button" class="pri" data-cmd="autoPlant">Bố trí cây</button>${ptsIn ? `<button type="button" data-cmd="autoPlantEm">Đặt béc gợi ý cho ${ptsIn} cây</button>` : ''}</div>`;
  return h;
}
function propHTML() {
  if (multi.length) return multiHTML();
  const o = find(sel);
  if (sel && sel.t === 'node') return nodeHTML();
  if (!o) return `<p class="hint">Chọn một đối tượng để sửa. Kéo nền để di chuyển, cuộn chuột để phóng to.</p>
   <h3>Phím tắt</h3><p class="hint">V chọn (kéo khung trái→phải: nằm trọn, phải→trái: chạm; Shift thêm/bớt) · H kéo màn hình (hoặc chuột phải/giữa, Space) · M dời (Ctrl: nhân bản, gõ “x5” rải 5 bản) · U kéo đẩy cạnh · W tường · R phòng · A vùng tưới · C cây · P ống · E béc · D thiết bị · K đo · T ghi chú · gõ số rồi Enter: kích thước chính xác (dài, “rộng;dài”, bán kính, khoảng dời) · Enter/nhấp đúp kết thúc · Esc hủy · Delete xóa · Ctrl+Z / Ctrl+Y · G bắt điểm · O thẳng góc (giữ Shift) · F vừa khung</p>
   <div class="g">${F('Tên bản vẽ', 'doc.name', doc.name, { type: 'text', w2: 1 })}${F('Dây nối béc tối đa', 'doc.maxLink', doc.maxLink == null ? 3 : doc.maxLink, { u: 'm' })}</div>`;
  let h = '<div class="g">';
  if (sel.t === 'pipe') {
    const L = o.pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - o.pts[i - 1][0], p[1] - o.pts[i - 1][1], (p[2] || 0) - (o.pts[i - 1][2] || 0)) : 0, 0);
    const P = C.PIPES[o.type];
    h += S('Loại ống', 'type', o.type, pipeOpts(), { w2: 1 }) + F('Nhãn', 'label', o.label || '', { type: 'text', w2: 1 }) + F('Cao độ cả ống', 'zall', o.pts[0][2], { u: 'm' }) + `<p class="hint w2">Dài ${fm(L, 2)} m · ngoài ${P.od} / trong ${P.id} mm · ${esc(P.join)}.</p>`;
    h += `<h3 class="w2">Cách lắp đặt</h3>` + S('Lắp đặt', 'mount', o.mount || '', MOUNTS.map(m => [m[0], m[1]]), { w2: 1 }) + (o.mount && MOUNT[o.mount].z != null ? F('Cao so với sàn', 'mountH', o.mountH != null ? o.mountH : MOUNT[o.mount].z, { u: 'm' }) : '') + `<p class="hint w2">${esc((MOUNT[o.mount || ''] || MOUNT['']).hint)}${inShaft(o) ? ' · Có đoạn nằm trong hộp kỹ thuật (vẽ nét đứt).' : ''}</p><div class="w2 btns"><button type="button" data-cmd="hugPipe">Ép sát mép tường</button><button type="button" data-cmd="mountApply">Đặt lại cao độ theo cách lắp</button></div>`;
    h += `<h3 class="w2">Offset ống (đường song song)</h3>` + F('Cách ống gốc', 'offD', opt.offD == null ? 0.3 : opt.offD, { u: 'm' }) + `<label class="c"><input type="checkbox" data-f="offCopy"${opt.offCopy !== false ? ' checked' : ''}> Giữ ống gốc (tạo ống mới)</label><div class="w2 btns"><button type="button" data-cmd="offL">Offset bên trái ↶</button><button type="button" data-cmd="offR">Offset bên phải ↷</button></div><p class="hint w2">Trái/phải theo chiều vẽ ống. Kéo tay nắm ⇕ giữa mỗi đoạn để dời song song từng đoạn (thả chuột rồi gõ số + Enter).</p>`;
    h += dvHTML([o]);
  } else if (sel.t === 'item') h += itemHTML(o);
  else if (sel.t === 'wall') h += F('Dày', 't', o.t, { u: 'm' }) + F('Cao', 'h', o.h, { u: 'm' }) + F('Cao độ chân tường', 'z', o.z == null ? 0 : o.z, { u: 'm' }) + wallHTML(o);
  else if (sel.t === 'plant') h += plantHTML(o);
  else if (sel.t === 'deco') h += decoHTML(o);
  else if (sel.t === 'area') {
    const ir = IRR && IRR.areas.find(x => x.id === o.id), sh = o.shape || {};
    h += F('Tên vùng', 'name', o.name, { type: 'text', w2: 1 }) + S('Loại cây', 'plant', o.plant || '', [['', 'Chọn…'], ...C.NEEDS.map(n => [n.name, n.name])]) + F('Nhu cầu', 'need', o.need, { u: 'mm/ng' });
    const LV = levels();
    h += `<h3 class="w2">Tầng và cao độ</h3>` + S('Vùng nằm ở tầng', 'lv', o.lv || '', [['', LV.length ? 'Không gắn tầng (nhập cao độ)' : 'Chưa khai báo tầng'], ...LV.map(l => [l.id, `${l.name} · sàn ${l.z >= 0 ? '+' : ''}${fm(l.z, 2)} m`])]);
    h += o.lv ? F('Cao hơn sàn tầng', 'dz', o.dz || 0, { u: 'm' }) : F('Cao độ mặt vùng', 'z', o.z == null ? '' : o.z, { u: 'm', ph: 'nền' });
    const nIn = doc.items.filter(it => SH.inArea([it.x, it.y], o, it.z)).length + doc.plants.filter(c => SH.inArea([c.x, c.y], o, c.z)).length;
    h += `<p class="hint w2">Mặt vùng ở cao độ <b>${fm(+o.z || 0, 2)} m</b>${o.lv ? ' (theo sàn tầng; đổi cao độ sàn thì vùng đi theo)' : ''}. Đổi tầng, cao độ, kéo dời vùng: ${nIn} béc, thiết bị, cây và ống trong vùng đi theo; ống nối ra ngoài vùng tự thêm đoạn ống đứng.${o.autoEm || o.autoPl || o.autoPE ? ' Vùng có <b>bố trí tự động</b>: sửa hình vùng thì ' + [o.autoPl ? 'cây' : '', o.autoEm || o.autoPE ? 'béc và ống nhánh' : ''].filter(Boolean).join(', ') + ' được bố trí lại.' : ''}</p>`;
    if (o.autoEm || o.autoPl || o.autoPE) h += `<div class="w2 btns"><button type="button" data-cmd="relay">Bố trí lại ngay</button><button type="button" data-cmd="unauto">Giữ nguyên, thôi tự bố trí lại</button></div>`;
    h += S('Cây minh họa 3D', 'fill', o.fill === false ? '0' : '1', [['1', 'Tự rải'], ['0', 'Không rải']]);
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
    h += autoHTML(o);
  } else if (sel.t === 'dim') h += F('Khoảng lệch', 'off', o.off, { u: 'm' });
  else if (sel.t === 'tag') h += tagHTML(o);
  else if (sel.t === 'note') h += F('Nội dung', 'text', o.text, { type: 'text', w2: 1 });
  if (sel.vi != null && o.pts) { const p = (sel.t === 'area' ? SH.handles(o) : o.pts)[sel.vi] || [0, 0]; h += `<h3 class="w2">Đỉnh ${sel.vi + 1}</h3>` + F('x', 'vx', p[0], { u: 'm' }) + F('y', 'vy', p[1], { u: 'm' }) + (sel.t === 'pipe' ? F('Cao độ z', 'vz', p[2], { u: 'm' }) + `<div class="w2 btns"><button type="button" data-cmd="riser">Thêm ống đứng tại đỉnh</button><button type="button" data-cmd="delvx">Xóa đỉnh</button></div>` : `<div class="w2"><button type="button" data-cmd="delvx">Xóa đỉnh</button></div>`); }
  return h + `</div><div class="btns"><button type="button" data-cmd="del">Xóa</button>${sel.t !== 'tag' ? '<button type="button" data-cmd="dup">Nhân bản</button>' : ''}${['pipe', 'plant', 'item', 'area'].includes(sel.t) ? '<button type="button" data-cmd="tagThis">Gắn nhãn</button>' : ''}</div>`;
}
const plantOpts = () => PL.GROUPS.map(g => ({ g, o: Object.values(PL.PLANTS).filter(p => p.group === g).map(p => [p.key, p.name]) }));
function wallHTML(o) {
  const M2 = MT(); if (!M2) return '';
  const L = M2.cum(o.pts), Lt = L[L.length - 1];
  let h = S('Vật liệu', 'mat', o.mat || 'plaster', M2.options(), { w2: 1 }) + `<label class="f"><span>Màu sơn (tùy chọn)</span><input data-f="col" type="color" value="${o.col || M2.get(o.mat).base}"></label>${o.col ? '<div class="btns"><button type="button" data-cmd="wcolX">Bỏ màu, dùng vân vật liệu</button></div>' : '<span></span>'}`;
  h += `<p class="hint w2">Dài ${fm(Lt, 2)} m · diện tích một mặt ${fm(Lt * (+o.h || 2.8), 1)} m² · ${(o.ops || []).length} ô cửa. Kéo ô cửa trên mặt bằng để dời dọc tường.</p>`;
  (o.ops || []).forEach((op, i) => {
    const d = M2.OP0[op.t] || M2.OP0.window;
    h += `<fieldset class="w2 opf${sel.oi === i ? ' on' : ''}"><legend>Ô cửa ${i + 1}</legend>` + S('Loại', `op.${i}.t`, op.t, Object.entries(M2.OPS)) + F('Tâm cách đầu tường', `op.${i}.at`, +(+op.at).toFixed(3), { u: 'm' }) + F('Rộng', `op.${i}.w`, op.w || d.w, { u: 'm' }) + F('Cao', `op.${i}.h`, op.h || d.h, { u: 'm' }) + F('Cao bậu (từ sàn)', `op.${i}.sill`, op.sill != null ? op.sill : d.sill, { u: 'm' })
      + `<label class="c"><input type="checkbox" data-f="op.${i}.flip"${op.flip ? ' checked' : ''}> Đảo bản lề</label><label class="c"><input type="checkbox" data-f="op.${i}.side"${op.side ? ' checked' : ''}> Mở phía bên kia</label><div class="btns"><button type="button" data-cmd="opdel" data-i="${i}">Xóa ô cửa</button></div></fieldset>`;
  });
  h += `<div class="w2 btns"><button type="button" data-cmd="opadd" data-k="door">+ Cửa đi</button><button type="button" data-cmd="opadd" data-k="window">+ Cửa sổ</button><button type="button" data-cmd="opadd" data-k="slide">+ Cửa lùa</button><button type="button" data-cmd="opeven">Rải cửa sổ đều</button></div>`;
  return h;
}
function plantHTML(o) {
  const sp = PL.spec(o), w = PW.find(x => x.id === o.id);
  let h = S('Loại cây', 'sp', o.sp, plantOpts(), { w2: 1 }) + F('Tên riêng', 'name', o.name || '', { type: 'text', w2: 1, ph: sp.name.split(/[(,–]/)[0].trim() });
  h += F('Đường kính tán', 'd', PL.val(o, 'd'), { u: 'm' }) + F('Cao', 'h', PL.val(o, 'h'), { u: 'm' }) + F('Vùng rễ cần tưới (bán kính)', 'root', PL.val(o, 'root'), { u: 'm' }) + F('Nước mỗi ngày', 'need', PL.val(o, 'need'), { u: 'L/ng' }) + F('Cao độ đặt (mặt sàn, mặt đất)', 'z', o.z || 0, { u: 'm' });
  if (sp.form === 'hanging') h += F('Treo cao trên sàn', 'hang', o.hang == null ? sp.hang || 2 : o.hang, { u: 'm' });
  h += `<h3 class="w2">Chậu</h3>` + F('Đường kính miệng chậu', 'pd', o.pd || '', { u: 'cm', ph: sp.pot ? 'chọn cỡ' : 'trồng đất' }) + F('Cao chậu', 'ph', o.ph || '', { u: 'cm', ph: o.pd ? fm(o.pd * 0.9, 0) : '' });
  h += `<div class="w2 chips potsz" role="group" aria-label="Cỡ chậu">${POT_SIZES.map(v => `<button type="button" data-cmd="potSize" data-v="${v}" aria-pressed="${+o.pd === v}">Ø${v}</button>`).join('')}</div>`;
  if (o.pd) h += `<p class="hint w2">Chậu Ø${o.pd}×${o.ph || fm(o.pd * 0.9, 0)} cm ≈ ${fm(Math.PI * (o.pd / 200) ** 2 * ((+o.ph || o.pd * 0.9) / 100) * 850, 0)} L đất → tưới ≈ ${fm(PL.val(o, 'need'), 2)} L/ngày (sửa ô Nước mỗi ngày nếu khác).</p>`;
  const za = o.zone && doc.areas.find(a => a.id === o.zone), zi = za && IRR && IRR.areas.find(x => x.id === za.id);
  h += `<h3 class="w2">Vùng tưới theo cây</h3>`;
  if (za) h += `<p class="hint w2">Cây này là <b>${esc(za.name)}</b>: tròn Ø${fm(potR(o) * 200, 0)} cm, ${fm(za.need, 1)} mm/ngày${zi ? ` · ${zi.n} béc${zi.minutes ? `, tưới ${fm(zi.minutes, 0)} phút/ngày` : ''}` : ''}. Dời cây hay đổi cỡ chậu thì vùng, béc đi theo.</p><div class="w2 btns"><button type="button" data-cmd="selZone">Chọn vùng</button><button type="button" data-cmd="plantUnzone">Bỏ liên kết vùng</button></div>`;
  else h += `<p class="hint w2">Biến cây (chậu) thành một vùng tưới riêng theo kích thước chậu: tự tính nhu cầu, đặt béc gợi ý, có thời gian tưới riêng.</p><div class="w2 btns"><button type="button" data-cmd="plantZone" class="pri">Dùng cây làm vùng tưới</button></div>`;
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
    h += S('Loại nguồn', 'src', o.src, Object.entries(C.SOURCES).map(([k, s]) => [k, s.name]), { w2: 1 }) + F(o.src === 'stub' ? 'Cao độ đầu ống chờ' : o.src === 'tap' || o.src === 'floortap' ? 'Cao độ vòi' : o.src === 'main' ? 'Cao độ đồng hồ nước' : o.src === 'well' ? 'Cao độ miệng giếng' : 'Cao độ đáy bồn', 'z', o.z, { u: 'm' });
    if (o.src === 'tap') h += F('Áp khi đóng vòi', 'bar', o.bar == null ? 2 : o.bar, { u: 'bar' }) + F('Lưu lượng mở hết', 'lpm', o.lpm == null ? 15 : o.lpm, { u: 'L/ph' });
    else if (o.src === 'main') h += F('Áp thủy cục tại đồng hồ', 'bar', o.bar == null ? 1.2 : o.bar, { u: 'bar' }) + F('Lưu lượng tối đa', 'lpm', o.lpm == null ? 25 : o.lpm, { u: 'L/ph' }) + `<p class="hint w2">Nối ống từ đây vào bể ngầm (đầu ống đổ trên mặt nước bể) để tính thời gian cấp đầy bể, hoặc nối thẳng tới hệ tưới.</p>`;
    else if (o.src === 'floortap') {
      h += S('Vòi lấy nước từ', 'feed', o.feed || 'roof', [['roof', 'Bồn mái (tự chảy xuống)'], ['main', 'Thủy cục trực tiếp'], ['measured', 'Áp đo tại vòi']], { w2: 1 });
      if ((o.feed || 'roof') === 'roof') { const tk = doc.items.find(i => i.kind === 'source' && i.src === 'roof'); h += F('Mực nước bồn mái', 'tankWl', o.tankWl == null ? '' : o.tankWl, { u: 'm', ph: tk ? 'theo bồn mái ' + fm(N.waterLevel(tk), 2) : 'cao độ vòi + 6' }); }
      else if (o.feed === 'main') h += F('Áp thủy cục', 'mainBar', o.mainBar == null ? 1.2 : o.mainBar, { u: 'bar' }) + F('Cao độ đồng hồ nước', 'meterZ', o.meterZ == null ? 0 : o.meterZ, { u: 'm' });
      else h += F('Áp khi đóng vòi', 'bar', o.bar == null ? 1.5 : o.bar, { u: 'bar' }) + F('Lưu lượng mở hết', 'lpm', o.lpm == null ? 15 : o.lpm, { u: 'L/ph' });
      if (o.feed !== 'measured') h += S('Ống cấp trong nhà', 'house', o.house || 'ppr25', pipeOpts()[1].o) + F('Dài ống cấp', 'houseL', o.houseL == null ? '' : o.houseL, { u: 'm', ph: 'tự tính' });
      if (G && G.comps) { const c = G.comps.find(x => x.rootItem === o); if (!c && G.itemNode.has(o.id)) h += `<p class="hint w2">Vòi này đang nằm trên đường ống nối từ nguồn khác (bồn mái/bơm) nên chỉ tính như van khóa.</p>`; }
      const hs = N.houseTap(o, doc); h += `<p class="hint w2">${hs.steps.map(([a, b]) => `${esc(a)}: <b>${esc(b)}</b>`).join(' · ')}.</p>`;
    }
    else if (o.src === 'stub') {
      const dn = +(o.dn || 21);
      h += S('Cỡ ống chờ', 'dn', dn, [[21, 'Ø21 (1/2")'], [27, 'Ø27 (3/4")'], [34, 'Ø34 (1")']]) + S('Kiểu ren', 'thread', o.thread || 'female', [['female', 'Ren trong (cái)'], ['male', 'Ren ngoài (đực)']]) + F('Áp tại ống chờ khi đóng', 'bar', o.bar == null ? 1.5 : o.bar, { u: 'bar' }) + F('Lưu lượng mở hết', 'lpm', o.lpm == null ? '' : o.lpm, { u: 'L/ph', ph: String({ 21: 20, 27: 35, 34: 60 }[dn] || 20) });
      const hasP = doc.items.some(i => i.kind === 'pump'), tms = doc.items.filter(i => i.kind === 'timer');
      h += `<p class="hint w2">Nối: ${o.thread === 'male' ? 'nối ren trong' : 'nối ren ngoài'} Ø${dn} + van khóa → lọc → ${hasP ? 'bơm tăng áp (đã có)' : '<b>nên thêm bơm tăng áp</b> nếu có phun sương/béc cần ≥ 2 bar'} → ${tms.length ? tms.length + ' bộ hẹn giờ' : 'timer Orbit 1/2/3 cổng'} → từng khu. Đo áp thật bằng đồng hồ khi đóng van.</p>`;
      if (!hasP) h += `<div class="row w2"><button type="button" class="btn sm" data-cmd="stubKit">+ Bơm tăng áp, lọc và timer Orbit 3 cổng</button></div>`;
    }
    else if (o.src === 'main' || o.src === 'floortap') {}
    else if (o.src === 'well') h += F('Mặt nước sâu', 'depth', o.depth == null ? 5 : o.depth, { u: 'm' });
    else h += F('Cột nước trong bồn', 'water', o.water == null ? 1 : o.water, { u: 'm' }) + S('Dung tích', 'cap', o.cap || 1000, [[20, 'Xô 20 L'], [100, 'Thùng 100 L'], ...C.TANKS.map(t => [t.L, `Bồn ${t.L} L (cao ${t.h} m)`]), [5000, 'Bể 5 m³']]);
    const wl = N.waterLevel(o);
    if (wl != null && !['tap', 'main', 'floortap', 'stub'].includes(o.src)) { const em = (R && R.ok ? R.emitters : []).map(e => e.it.z); h += `<p class="hint w2">Mực nước ở cao độ ${fm(wl, 2)} m${em.length ? `; cột nước tĩnh tới béc thấp nhất ${fm(wl - Math.min(...em), 2)} m (${fm((wl - Math.min(...em)) / BAR, 2)} bar)` : ''}. ${esc(C.SOURCES[o.src].hint)}.</p>`; }
    else h += `<p class="hint w2">${esc(C.SOURCES[o.src].hint)}.</p>`;
  } else if (o.kind === 'timer') {
    const t = C.TIMERS[o.timer] || C.TIMERS.digi;
    h += S('Bộ hẹn giờ', 'timer', o.timer, timerOpts(), { w2: 1 }) + F('Cao độ lắp', 'z', o.z, { u: 'm' }) + `<p class="hint w2">${t.cycle ? 'Chu kỳ giây' : `${t.zones} khu · ${t.prog} chương trình · ${t.starts} giờ bắt đầu · bước ${t.step} phút`} · nguồn ${esc(t.power)} · van ${esc(t.valve)}. ${esc(t.feat.join(', '))}. Lập trình và mô phỏng ở thẻ “Bộ hẹn giờ”.</p>`;
    if (!t.cycle) {
      const tms = doc.items.filter(i => i.kind === 'timer'), vs = doc.items.filter(i => i.kind === 'valve' && (i.tm || (tms[0] || {}).id) === o.id), zs = [...new Set(vs.map(v => String(v.zone || 1)))];
      h += `<p class="hint w2">Điều khiển ${vs.length} van, ${zs.length} khu${zs.length ? ' (' + zs.map(z => 'K' + esc(z)).join(', ') + ')' : ''}; tưới tuần tự từng khu.${zs.length > t.zones ? ` <b class="ba">Vượt ${t.zones} khu của bộ này</b>: chọn loại nhiều khu hơn hoặc thêm bộ hẹn giờ thứ hai và gán van cho nó.` : ''}</p>`;
      if (t.tap && t.zones > 1) h += `<div class="row w2"><button type="button" class="btn sm" data-cmd="tmPorts">Tạo ${t.zones} cổng ra (mỗi cổng một khu)</button></div>`;
      if (tms.length > 1) h += `<p class="hint w2">Hệ thống có ${tms.length} bộ hẹn giờ: chọn bộ điều khiển trong thuộc tính từng van; ở thẻ “Bộ hẹn giờ” chọn bộ cần lập trình.</p>`;
    }
  } else {
    const list = eqOpts(o.kind === 'sensor' ? 'sensor' : o.kind);
    if (list.length) h += S('Thiết bị', 'model', o.model || list[0][0], list, { w2: 1 });
    if (o.kind === 'valve') {
      h += F('Khu số', 'zone', o.zone || 1);
      const tms = doc.items.filter(i => i.kind === 'timer');
      if (tms.length) h += S('Điều khiển bởi', 'tm', o.tm || tms[0].id, tms.map(t => [t.id, (t.label || (C.TIMERS[t.timer] || {}).name || 'Bộ hẹn giờ')]), { w2: 1 });
    }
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
  const kinds = [['', 'Tự động'], ['elbow', 'Co'], ['tee', 'Tê'], ['cap', 'Bịt'], ['coupling', 'Nối thẳng'], ['reducer', 'Nối giảm'], ['rtee', 'Tê giảm'], ['start', 'Khởi thủy'], ['valve', 'Van khóa'], ['male', 'Nối ren ngoài'], ['female', 'Nối ren trong'], ['cross', 'Thập'], ['saddle', 'Tê ren cắm béc'], ['none', 'Không']];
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
  if (window.TuoiBoq) window.TuoiBoq.render();
  const el = $('#cadBom'); if (!el || !BOM) return;
  el.innerHTML = `<thead><tr><th>Nhóm</th><th>Vật tư</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody>${BOM.list.map(r => `<tr><td>${esc(r.group)}</td><td>${esc(r.name)}</td><td>${r.qty} ${esc(r.unit)}</td><td>${r.price ? fm(r.price, 0) : '–'}</td><td>${r.total ? fm(r.total, 0) : '–'}</td></tr>`).join('')}<tr class="tot"><td></td><td>Tổng tham khảo</td><td></td><td></td><td>${fm(BOM.total, 0)} đ</td></tr></tbody>`;
}

/* ---------- Bố trí tự động ---------- */
// béc gợi ý quanh một cây
/* ---------- Cây chậu làm vùng tưới ----------
   Vùng gắn cây (a.pl = id cây): hình tròn theo miệng chậu (hoặc vùng rễ), nhu cầu mm = L/ngày ÷ diện tích.
   Dời cây → vùng, béc, ống trong vùng đi theo; đổi cỡ chậu → vùng co giãn, béc tự bố trí lại. */
const POT_SIZES = [15, 20, 25, 30, 40, 50, 60, 80, 100];
const potR = c => (+c.pd > 0 ? +c.pd / 200 : Math.max(0.08, PL.val(c, 'root')));
const potNeedMM = (c, r) => +(PL.val(c, 'need') / (Math.PI * r * r)).toFixed(2);
// lượng nước theo thể tích đất trong chậu (≈ 8 %/ngày mùa khô), tán và vùng rễ theo miệng chậu
function potApply(c) {
  const d = +c.pd / 100, hh = (+c.ph > 0 ? +c.ph : c.pd * 0.9) / 100;
  if (!(d > 0)) return;
  const V = Math.PI * d * d / 4 * hh * 1000 * 0.85;
  c.root = +(d / 2 * 0.85).toFixed(3); c.need = +Math.max(0.05, V * 0.08).toFixed(2);
  if (PL.val(c, 'd') < d * 1.1) c.d = +(d * 1.25).toFixed(2);
}
function plantZone(c, o) {
  o = o || {};
  if (c.zone && doc.areas.some(a => a.id === c.zone)) return doc.areas.find(a => a.id === c.zone);
  const sp = PL.spec(c), r = potR(c), nm = c.name || sp.name.split(/[(,–]/)[0].trim(), base = /^Chậu/i.test(nm) ? '' : '– ' + nm;
  const a = { id: nid('a'), name: (`Chậu${c.pd ? ' Ø' + c.pd : ''} ` + base).trim(), pl: c.id, plant: nm, need: potNeedMM(c, r), shape: { t: 'circle', c: [c.x, c.y], r: +r.toFixed(3) }, pts: [] };
  SH.regen(a);
  a.z = +c.z || 0; if (c.lv) { a.lv = c.lv; a.dz = +c.dz || 0; }
  doc.areas.push(a); c.zone = a.id; memArea(a);
  // đã có béc tưới gốc cây này thì giữ, chưa có thì đặt béc gợi ý (tự bố trí lại khi đổi cỡ chậu)
  const has = doc.items.some(it => it.kind === 'emitter' && SH.inArea([it.x, it.y], a, it.z));
  if (o.em !== false && !has) { a.autoPE = { pipe: '', pz: 0 }; tagged(a, () => plantEmFill(a, a.autoPE)); }
  memArea(a);
  return a;
}
function plantUnzone(c) { const a = doc.areas.find(x => x.id === c.zone); if (a) { delete a.pl; delete a.autoPE; } delete c.zone; }
function syncPlantZones() {
  for (const a of doc.areas) {
    if (!a.pl) continue;
    const c = doc.plants.find(x => x.id === a.pl);
    if (!c || c.zone !== a.id) { delete a.pl; delete a.autoPE; continue; }
    const sh = a.shape && a.shape.t === 'circle' ? a.shape : (a.shape = { t: 'circle', c: [c.x, c.y], r: potR(c) });
    const dx = c.x - sh.c[0], dy = c.y - sh.c[1], dz = (+c.z || 0) - (+a.z || 0), r = +potR(c).toFixed(3), need = potNeedMM(c, r);
    const mov = Math.abs(dx) > 1e-6 || Math.abs(dy) > 1e-6 || Math.abs(dz) > 1e-6, rs = Math.abs(r - sh.r) > 1e-4;
    if (!mov && !rs && a.need === need) continue;
    const m = areaMem.get(a.id);
    if (mov && m) moveContents(m, [dx, dy, dz], new Set(['plant:' + c.id]));
    sh.c = [+c.x.toFixed(4), +c.y.toFixed(4)]; sh.r = r; a.z = +c.z || 0; a.need = need;
    if (a.lv && c.lv !== a.lv) { delete a.lv; delete a.dz; }
    SH.regen(a);
    if (rs && a.autoPE) relayout(a);
    memArea(a);
  }
}
// nhận cây: cây nào chưa có béc trong vùng rễ thì đặt béc gợi ý theo loại cây; tùy chọn tự đi ống nhánh tới ống gần nhất
function plantAutoEm(list, pipe) {
  let n = 0, pl = 0, pipes = 0; const byZ = new Map();
  for (const c of list) {
    const r = Math.max(0.15, PL.val(c, 'd') / 2);
    if (doc.items.some(it => it.kind === 'emitter' && Math.hypot(it.x - c.x, it.y - c.y) <= r && Math.abs((+it.z || 0) - (+c.z || 0)) < 2.5)) continue;
    const L = plantEmitters(c); doc.items.push(...L); n += L.length; pl++;
    const z = +((+c.z || 0) + 0.02).toFixed(2); if (!byZ.has(z)) byZ.set(z, []); byZ.get(z).push(...L.map(e => [e.x, e.y]));
  }
  if (pipe) for (const [z, pts] of byZ) pipes += autoPipe(null, pts, z, (C.EMITTERS[(doc.items.find(i => i.kind === 'emitter' && Math.hypot(i.x - pts[0][0], i.y - pts[0][1]) < 1e-3) || {}).em] || {}).pat === 'mist' ? 'pu6' : 'pe16');
  return { n, pl, pipes };
}
function plantEmitters(o, key) {
  const sp = PL.spec(o), k = key && C.EMITTERS[key] && (sp.em || []).includes(key) ? key : (sp.em || []).find(x => C.EMITTERS[x]) || 'pc4', e = C.EMITTERS[k];
  const n = Math.max(1, sp.per || 1), rr = Math.max(0.05, PL.val(o, 'root') * 0.6), list = [];
  const zEm = (+o.z || 0) + (sp.form === 'hanging' ? (o.hang == null ? sp.hang || 2 : +o.hang) + 0.1 : sp.pot ? Math.min(0.45, PL.val(o, 'h') * 0.4) : 0) + (e.pat === 'mist' || e.pat === 'spray' ? (e.h || 0.3) : e.inline ? 0 : 0.05);
  for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, d = n === 1 ? 0 : rr; list.push(E(k, o.x + d * Math.cos(t), o.y + d * Math.sin(t), +zEm.toFixed(3), sp.need ? { need: +(PL.val(o, 'need') / n).toFixed(2) } : {})); }
  return list;
}
// điểm neo: điểm gần nhất trên ống có sẵn cùng tầng (chèn điểm vào ống đó)
function anchorFor(pts, z) {
  let best = null;
  for (const pp of doc.pipes) for (let i = 0; i + 1 < pp.pts.length; i++) {
    const a = pp.pts[i], b = pp.pts[i + 1]; if (Math.abs((a[2] || 0) - z) > 1.2 && Math.abs((b[2] || 0) - z) > 1.2) continue;
    for (const p of pts) { const r = N.projSeg(p, a, b); if (!best || r.d < best.d) best = { d: r.d, q: r.q }; }
  }
  return best && best.d < 15 ? best.q : null;
}
// cổng ra của timer vòi nhiều cổng: mỗi cổng là một van gắn sẵn, tưới tuần tự từng khu
function tmPorts(tm, at) {
  const t = C.TIMERS[tm.timer] || {}, n = Math.max(1, t.zones || 1), z = +tm.z || 0, x0 = at ? at[0] : tm.x, y0 = at ? at[1] : tm.y, out = [];
  const tms = doc.items.filter(i => i.kind === 'timer'), own = v => (v.tm || (tms[0] || {}).id) === tm.id;
  const old = doc.items.filter(i => i.kind === 'valve' && i.model === 'tport' && i.tm === tm.id);
  const base = Math.max(0, ...doc.items.filter(i => i.kind === 'valve' && !own(i)).map(i => +i.zone || 0));
  for (let i = 0; i < n; i++) {
    const ex = old[i]; if (ex) { out.push(ex); continue; }
    const y = +(y0 + (i - (n - 1) / 2) * 0.3).toFixed(3), x = +(x0 + 0.35).toFixed(3);
    const v = { id: nid('i'), kind: 'valve', model: 'tport', zone: base + i + 1, tm: tm.id, x, y, z: +z.toFixed(3), label: 'Cổng ' + (i + 1) };
    doc.items.push(v); out.push(v);
    doc.pipes.push({ id: nid('l'), type: 'pe16', pts: [[x0, y0, z], [+(x0 + 0.18).toFixed(3), y, z], [x, y, z], [+(x + 0.3).toFixed(3), y, z]], label: 'Ra cổng ' + (i + 1) });
  }
  return out.length;
}
// bộ thiết bị cho ống chờ: van + lọc → bơm tăng áp → timer Orbit 3 cổng
function stubKit(src) {
  const z = +src.z || 0, x0 = src.x, y0 = src.y, P = (dx) => [+(x0 + dx).toFixed(3), y0, +z.toFixed(3)];
  doc.items.push({ id: nid('i'), kind: 'filter', model: 'filter34', x: P(0.35)[0], y: y0, z });
  doc.items.push({ id: nid('i'), kind: 'pump', pump: 'dia100', x: P(0.75)[0], y: y0, z });
  const tm = { id: nid('i'), kind: 'timer', timer: 'orb3port', x: P(1.15)[0], y: y0, z };
  doc.items.push(tm);
  doc.pipes.push({ id: nid('l'), type: 'pvc21', pts: [P(0), P(0.35), P(0.75), P(1.15)], label: 'Ống chờ → lọc → bơm → timer' });
  tmPorts(tm);
  return tm;
}
function autoPipe(area, pts, z, pipeT) {
  pipeT = pipeT === undefined ? opt.auto.pipe : pipeT;
  if (!pts.length || !pipeT) return 0;
  const anc = anchorFor(pts, z);
  const lines = LY.mst(pts, anc);
  for (const L of lines) {
    const P = L.map(p => [p[0], p[1], +z.toFixed(3)]);
    if (anc) { const e0 = P.findIndex(p => Math.hypot(p[0] - anc[0], p[1] - anc[1]) < 1e-3); if (e0 >= 0) { P[e0][2] = +anc[2].toFixed(3); if (Math.abs(anc[2] - z) > 0.05) { const q = [P[e0][0], P[e0][1], +z.toFixed(3)]; if (e0 === 0) P.splice(1, 0, q); else P.splice(e0, 0, q); } } }
    doc.pipes.push({ id: nid('l'), type: pipeT, pts: P, label: 'Ống nhánh tự động' });
  }
  if (anc) splitPipeAt(anc);
  return lines.length;
}
/* ---------- Vùng tưới: tầng, cao độ, đồ trong vùng đi theo vùng ---------- */
// đánh dấu đồ do bố trí tự động sinh ra cho vùng (để bố trí lại khi vùng đổi hình)
function tagged(a, fn) {
  const i0 = new Set(doc.items.map(x => x.id)), p0 = new Set(doc.pipes.map(x => x.id)), c0 = new Set(doc.plants.map(x => x.id));
  const r = fn();
  for (const x of doc.items) if (!i0.has(x.id)) x.ar = a.id;
  for (const x of doc.pipes) if (!p0.has(x.id)) x.ar = a.id;
  for (const x of doc.plants) if (!c0.has(x.id)) x.ar = a.id;
  return r;
}
function dropTagged(a, what) {
  if (what !== 'pl') { doc.items = doc.items.filter(x => x.ar !== a.id || x.kind !== 'emitter'); doc.pipes = doc.pipes.filter(x => x.ar !== a.id); }
  if (what === 'pl' || what === 'all') doc.plants = doc.plants.filter(x => x.ar !== a.id);
}
function plantFill(o, B) {
  const sp = PL.PLANTS[B.sp] || PL.PLANTS.potM, z = +o.z || 0;
  const sps = +B.psp > 0 ? +B.psp : Math.max(0.15, sp.d * (sp.form === 'grass' ? 1 : 1.05));
  const pts = LY.plants(o, sp.d, B.pmode, { sp: sps });
  for (const q of pts) doc.plants.push(PLANT(B.sp, q[0], q[1], z));
  return { n: pts.length, sps };
}
function plantEmFill(o, B) {
  const pl = o.pl ? doc.plants.filter(p => p.id === o.pl) : doc.plants.filter(p => SH.inArea([p.x, p.y], o, p.z));
  let n = 0; for (const p of pl) { const list = plantEmitters(p); doc.items.push(...list); n += list.length; }
  if (B.pipe) autoPipe(o, pl.map(p => [p.x, p.y + Math.min(0.25, PL.val(p, 'd') / 2)]), (+o.z || 0) + (+B.pz || 0) + 0.02, B.pipe);
  return n;
}
// bố trí lại theo cài đặt đã lưu của vùng
function relayout(a) {
  const done = [];
  if (a.autoPl) { dropTagged(a, 'pl'); tagged(a, () => plantFill(a, a.autoPl)); done.push('cây'); }
  if (a.autoPE || a.autoEm) {
    dropTagged(a, 'em');
    if (a.autoPE) tagged(a, () => plantEmFill(a, a.autoPE));
    if (a.autoEm) tagged(a, () => autoEmit(a, Object.assign({}, a.autoEm, { clear: false })));
    done.push('béc, ống nhánh');
  }
  return done;
}
const geoKey = a => JSON.stringify([a.pts, a.holes || []]);
function memArea(a) { areaMem.set(a.id, { pts: JSON.parse(JSON.stringify(a.pts)), z: +a.z || 0, key: geoKey(a) }); }
// gần biên trong 5 cm cũng tính là trong vùng (béc góc, béc mép)
function inOld(m, x, y, z) {
  const p = [x, y];
  let ok = N.inPoly(p, m.pts);
  if (!ok) for (let i = 0; i < m.pts.length && !ok; i++) if (N.projSeg(p, m.pts[i], m.pts[(i + 1) % m.pts.length]).d < 0.05) ok = true;
  return ok && z >= m.z - 0.3 && z <= m.z + 3.2;
}
// dời đồ trong vùng (theo hình cũ) đi d = [dx, dy, dz]; ống ra khỏi vùng thì thêm đoạn ống đứng ở mép
function moveContents(m, d, skip) {
  const [dx, dy, dz] = d, R3 = v => +v.toFixed(3);
  let n = 0;
  for (const it of doc.items) if (!(skip && skip.has('item:' + it.id)) && inOld(m, it.x, it.y, +it.z || 0)) { it.x = R3(it.x + dx); it.y = R3(it.y + dy); it.z = R3((+it.z || 0) + dz); n++; }
  for (const c of doc.plants) if (!(skip && skip.has('plant:' + c.id)) && inOld(m, c.x, c.y, +c.z || 0)) { c.x = R3(c.x + dx); c.y = R3(c.y + dy); c.z = R3((+c.z || 0) + dz); n++; }
  for (const pp of doc.pipes) {
    if (skip && skip.has('pipe:' + pp.id)) continue;
    const ins = pp.pts.map(v => inOld(m, v[0], v[1], v[2] || 0));
    if (!ins.some(Boolean)) continue;
    const out = [];
    pp.pts.forEach((v, i) => {
      if (ins[i]) {
        if (Math.abs(dz) > 0.01 && i > 0 && !ins[i - 1]) { const u = pp.pts[i - 1]; out.push([u[0], u[1], R3((u[2] || 0) + dz)]); }
        out.push([R3(v[0] + dx), R3(v[1] + dy), R3((v[2] || 0) + dz)]);
        if (Math.abs(dz) > 0.01 && i + 1 < pp.pts.length && !ins[i + 1]) { const u = pp.pts[i + 1]; out.push([u[0], u[1], R3((u[2] || 0) + dz)]); }
      } else out.push(v);
    });
    pp.pts = out; n++;
  }
  return n;
}
function transOf(A, B) {
  if (A.length !== B.length) return null;
  const dx = B[0][0] - A[0][0], dy = B[0][1] - A[0][1];
  for (let i = 0; i < A.length; i++) if (Math.abs(B[i][0] - A[i][0] - dx) > 1e-6 || Math.abs(B[i][1] - A[i][1] - dy) > 1e-6) return null;
  return [dx, dy];
}
// gọi trong changed(): vùng gắn tầng lấy cao độ theo sàn; vùng đổi chỗ / cao độ / hình thì đồ trong vùng đi theo
function syncAreas() {
  const msg = [];
  for (const a of doc.areas) {
    if (a.lv) { const l = doc.levels.find(x => x.id === a.lv); if (l) a.z = +(l.z + (+a.dz || 0)).toFixed(3); else { delete a.lv; delete a.dz; } }
    const m = areaMem.get(a.id);
    if (!m) { memArea(a); continue; }
    const dz = (+a.z || 0) - m.z, same = m.key === geoKey(a);
    if (same && Math.abs(dz) < 1e-6) continue;
    const tr = same ? [0, 0] : transOf(m.pts, a.pts);
    if (tr) { const n = moveContents(m, [tr[0], tr[1], dz]); if (n && Math.abs(dz) > 1e-6) msg.push(`${a.name || 'Vùng'}: ${n} đối tượng lên cao độ ${fm(+a.z || 0, 2)} m`); }
    else {
      if (Math.abs(dz) > 1e-6) moveContents(m, [0, 0, dz]);
      const r = relayout(a);
      if (r.length) msg.push(`${a.name || 'Vùng'}: đã bố trí lại ${r.join(', ')}`);
      else { const outN = doc.items.filter(it => it.kind === 'emitter' && inOld(m, it.x, it.y, +it.z || 0) && !SH.inArea([it.x, it.y], a, it.z)).length; if (outN) msg.push(`${outN} béc nằm ngoài ${a.name || 'vùng'} sau khi sửa`); }
    }
    memArea(a);
  }
  for (const id of [...areaMem.keys()]) if (!doc.areas.some(a => a.id === id)) areaMem.delete(id);
  return msg;
}
function syncMem() { for (const a of doc.areas) memArea(a); }

// đổi cách chia theo diện tích / số béc / cường độ ra khoảng cách
function autoSpacing(o, A, e) {
  const by = A.by || 'k', Ar = SH.areaOf(o), q = +e.qn || 1, r = Math.max(0.5, e.r || 2);
  if (A.mode === 'rows') {
    const row = Math.max(0.1, +A.row || 0.4); let step = Math.max(0.1, +A.step || 0.3);
    if (by === 'area' && +A.A > 0) step = +A.A / row;
    if (by === 'rate' && +A.rate > 0) step = q / +A.rate / row;
    if (by === 'n' && +A.n > 0) { const R = LY.rows(o, row); const Lt = R.rows.reduce((s0, x) => s0 + Math.hypot(x.b[0] - x.a[0], x.b[1] - x.a[1]), 0); step = Lt / +A.n; }
    step = Math.max(0.1, step);
    const n = Ar / (row * step);
    return { step, note: `lỗ cách ${fm(step, 2)} m, khoảng ${fm(n, 0)} lỗ, ${fm(n * q / Math.max(Ar, 1e-9), 1)} mm/h` };
  }
  let k = +A.k || 100;
  const sq = A.mode === 'square', fromA = a => (sq ? Math.sqrt(a) : Math.sqrt(2 * a / Math.sqrt(3))) / r * 100;
  if (by === 'area' && +A.A > 0) k = fromA(+A.A);
  if (by === 'rate' && +A.rate > 0) k = fromA(q / +A.rate);
  if (by === 'n' && +A.n > 0) {
    // tìm khoảng cách cho số béc gần nhất với số yêu cầu
    // khoảng cách lớn nhất mà số béc vẫn ≥ số yêu cầu (không để chỗ khô vì thiếu béc)
    let lo = 15, hi = 400, best = 15;
    for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2; if (layN(o, r, m, A) >= A.n) { best = m; lo = m; } else hi = m; }
    k = best;
  }
  k = Math.max(15, Math.min(400, k));
  const n = layN(o, r, k, A);
  return { k, note: `${by === 'k' ? '' : `khoảng cách ${fm(r * k / 100, 2)} m (${fm(k, 0)}% R) · `}${n} béc, ${fm(n * q / Math.max(Ar, 1e-9), 1)} mm/h${k > 110 && A.mode !== 'edge' ? ' · <b>cách xa hơn bán kính: có chỗ không ướt</b>' : ''}` };
}
function layN(o, r, k, A) { const L = A.mode === 'edge' ? LY.spray(o, r, { k: k / 100 }).filter(p => p.kind !== 'field') : LY.spray(o, r, { k: k / 100, square: A.mode === 'square' }); return L.length; }
function autoEmit(o, A0) {
  let A = A0 || opt.auto; const z = +o.z || 0, e = C.EMITTERS[A.em];
  if (e && A.mode !== 'plants' && A.by && A.by !== 'k') { const sp = autoSpacing(o, A, e); A = Object.assign({}, A, A.mode === 'rows' ? { step: sp.step } : { k: sp.k }); }
  if (A.clear) doc.items = doc.items.filter(it => !(it.kind === 'emitter' && SH.inArea([it.x, it.y], o, it.z)));
  const pz = z + (+A.pz || 0) + 0.02;
  if (A.mode === 'plants') {
    const pl = doc.plants.filter(p => SH.inArea([p.x, p.y], o, p.z)); if (!pl.length) return 'Vùng chưa có cây: dùng “Bố trí cây” trước';
    let n = 0; for (const p of pl) { const list = plantEmitters(p); doc.items.push(...list); n += list.length; }
    const np = autoPipe(o, pl.map(p => [p.x, +(p.y + Math.min(0.25, PL.val(p, 'd') / 2)).toFixed(3)]), pz, A.pipe);
    return `Đã đặt ${n} béc cho ${pl.length} cây${np ? `, ${np} đoạn ống nhánh` : ''}`;
  }
  if (!e) return 'Chọn loại béc';
  if (A.mode === 'rows') {
    const R = LY.rows(o, +A.row || 0.4), step = Math.max(0.1, +A.step || 0.3);
    let n = 0;
    for (const r of R.rows) {
      doc.pipes.push({ id: nid('l'), type: 'pe16', pts: [[r.a[0], r.a[1], +pz.toFixed(3)], [r.b[0], r.b[1], +pz.toFixed(3)]], label: 'Dây nhỏ giọt' });
      for (const q of LY.along(r.a, r.b, step, step / 2)) { doc.items.push(E(A.em, q[0], q[1], +pz.toFixed(3))); n++; }
    }
    if (R.rows.length > 1) {
      // ống cấp đầu hàng
      const H = R.head.map(p => [p[0], p[1], +pz.toFixed(3)]);
      doc.pipes.push({ id: nid('l'), type: A.pipe || 'pe16', pts: H, label: 'Ống cấp đầu hàng' });
      if (A.pipe) { const anc = anchorFor([H[0]], pz); if (anc) { doc.pipes.push({ id: nid('l'), type: A.pipe, pts: [[+anc[0].toFixed(3), +anc[1].toFixed(3), +anc[2].toFixed(3)], H[0].slice()], label: 'Ống nối tự động' }); splitPipeAt(anc); } }
    }
    return `Đã rải ${R.rows.length} hàng dây nhỏ giọt, ${n} lỗ nhỏ giọt`;
  }
  const r = Math.max(0.5, e.r || 2), L = A.mode === 'edge' ? LY.spray(o, r, { k: (+A.k || 100) / 100 }).filter(p => p.kind !== 'field') : LY.spray(o, r, { k: (+A.k || 100) / 100, square: A.mode === 'square' });
  const fixed = e.arc && e.arc < 360 && e.conn !== 'thread';
  for (const p of L) { const it = E(A.em, p.x, p.y, +(z + (e.h || 0.1)).toFixed(3)); if (!fixed || p.arc >= e.arc) { it.arc = fixed ? e.arc : p.arc; it.rot = p.rot; } doc.items.push(it); }
  const np = autoPipe(o, L.map(p => [p.x, p.y]), pz, A.pipe);
  const nc = L.filter(p => p.kind === 'corner').length, ne = L.filter(p => p.kind === 'edge').length, nf = L.length - nc - ne;
  return `Đã đặt ${L.length} ${e.name}: ${nc} góc, ${ne} mép, ${nf} giữa vùng (cách nhau ${fm(r * (+A.k || 100) / 100, 2)} m)${np ? ` · ${np} đoạn ống nhánh` : ''}`;
}

/* ---------- Chia béc tự động trên đoạn ống ---------- */
const DV0 = { m: 'step', step: 0.5, k: 100, n: 5, A: 0.5, W: 0.6, rate: 10, side: 'on', off: 0.3, st: 0.3, en: 0.3, even: true, cont: true, dz: '', clear: true, live: true };
const DVM = [['step', 'Khoảng cách cố định'], ['r', 'Theo bán kính béc (% R)'], ['n', 'Số béc trên mỗi đoạn'], ['total', 'Tổng số béc, chia theo chiều dài'], ['area', 'Theo diện tích tưới mỗi béc'], ['rate', 'Theo cường độ tưới (mm/h)']];
const DVS = [['on', 'Trên ống (cắm thẳng)'], ['left', 'Một bên trái (theo chiều ống)'], ['right', 'Một bên phải'], ['zig', 'Hai bên so le'], ['pair', 'Hai bên đối xứng']];
const dvOpt = () => (opt.dv = Object.assign({}, DV0, opt.dv || {}));
function segInfo(p) { const out = []; for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], b = p.pts[i + 1], Lh = Math.hypot(b[0] - a[0], b[1] - a[1]); out.push({ i, Lh, riser: Lh < 0.01, z: ((+a[2] || 0) + (+b[2] || 0)) / 2 }); } return out; }
const segDefault = p => segInfo(p).filter(s => !s.riser).map(s => s.i);
function segsOf(p) { if (!opt.dvSeg) opt.dvSeg = {}; let L = opt.dvSeg[p.id]; if (!L) L = opt.dvSeg[p.id] = p.autoDv && p.autoDv.segs ? p.autoDv.segs.slice() : segDefault(p); return L.filter(i => i < p.pts.length - 1); }
function dvSpacing(D, e) {
  const q = +e.qn || 1;
  if (D.m === 'r') return Math.max(0.05, (e.r || 0.5) * (+D.k || 100) / 100);
  if (D.m === 'area') return Math.max(0.05, (+D.A || 0.5) / Math.max(0.05, +D.W || 0.6));
  if (D.m === 'rate') return Math.max(0.05, q / Math.max(0.1, +D.rate || 10) / Math.max(0.05, +D.W || 0.6));
  return Math.max(0.05, +D.step || 0.5);
}
// tính vị trí béc (chưa ghi vào bản vẽ)
function dvPlan(p, D, segs, em, totalShare) {
  const e = C.EMITTERS[em] || C.EMITTERS.pc4, S0 = segInfo(p), on = new Set(segs);
  const chains = []; let cur = null;
  for (const s of S0) { if (!on.has(s.i) || s.riser) { cur = null; continue; } if (!cur || !D.cont) { cur = [s.i]; chains.push(cur); } else cur.push(s.i); }
  const out = [], sp = dvSpacing(D, e);
  for (const ch of chains) {
    const pts = [p.pts[ch[0]]].concat(ch.map(i => p.pts[i + 1])), segL = [];
    let L = 0; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segL.push(l); L += l; }
    if (L < 0.02) continue;
    let st = Math.max(0, +D.st || 0), en = Math.max(0, +D.en || 0); if (st + en > L) { st = en = L / 2; }
    const Le = L - st - en; let T = [];
    const evenN = n => { n = Math.max(1, Math.round(n)); return n === 1 ? [st + Le / 2] : Array.from({ length: n }, (_, i) => st + i * Le / (n - 1)); };
    if (D.m === 'n') T = evenN(+D.n || 1);
    else if (D.m === 'total') T = evenN(totalShare ? totalShare(L) : 1);
    else if (D.even) T = evenN(Le < 1e-6 ? 1 : Math.ceil(Le / sp - 1e-6) + 1);
    else for (let t = st; t <= st + Le + 1e-9; t += sp) T.push(t);
    T.forEach((t, j) => {
      let acc = 0, k = 0; while (k < segL.length - 1 && acc + segL[k] < t) { acc += segL[k]; k++; }
      const a = pts[k], b = pts[k + 1], l = segL[k] || 1e-9, u = Math.min(1, Math.max(0, (t - acc) / l));
      const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = (+a[2] || 0) + ((+b[2] || 0) - (+a[2] || 0)) * u;
      const off = e.inline ? 0 : Math.max(0, +D.off || 0);
      const sides = e.inline || D.side === 'on' || !off ? [0] : D.side === 'left' ? [1] : D.side === 'right' ? [-1] : D.side === 'zig' ? [j % 2 ? -1 : 1] : [1, -1];
      for (const sd of sides) out.push({ x: x - uy * off * sd, y: y + ux * off * sd, z, ux, uy, sd });
    });
  }
  return { list: out, sp, chains: chains.length };
}
function dvApply(pipes, D, em, keepTagged) {
  D = Object.assign({}, D); const e = C.EMITTERS[em] || C.EMITTERS.pc4;
  const segMap = new Map(pipes.map(p => [p.id, segsOf(p)]));
  // tổng số béc: chia theo chiều dài các đoạn được chọn
  let Ltot = 0; for (const p of pipes) for (const s of segInfo(p)) if (segMap.get(p.id).includes(s.i) && !s.riser) Ltot += s.Lh;
  let left = Math.max(1, +D.n || 1), Lleft = Ltot;
  const share = L => { const n = Lleft > 1e-9 ? Math.max(1, Math.round(left * L / Lleft)) : 1; left -= n; Lleft -= L; return n; };
  let n = 0, drop = 0;
  for (const p of pipes) {
    const segs = segMap.get(p.id);
    const before = doc.items.length;
    doc.items = doc.items.filter(it => !(it.kind === 'emitter' && it.dv === p.id));
    if (D.clear && !keepTagged) {
      const S0 = segInfo(p).filter(s => segs.includes(s.i)), lim = Math.max(+D.off || 0, 0) + 0.15;
      doc.items = doc.items.filter(it => {
        if (it.kind !== 'emitter' || it.dv) return true;
        for (const s of S0) { const a = p.pts[s.i], b = p.pts[s.i + 1]; if (Math.abs((+it.z || 0) - s.z) > 1.2) continue; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9; const t = Math.max(0, Math.min(1, ((it.x - a[0]) * dx + (it.y - a[1]) * dy) / L2)); if (Math.hypot(it.x - a[0] - dx * t, it.y - a[1] - dy * t) <= lim) return false; }
        return true;
      });
    }
    drop += before - doc.items.length;
    const R = dvPlan(p, D, segs, em, share), dz = D.dz === '' || D.dz == null ? (e.h || 0) : +D.dz;
    for (const q of R.list) {
      const it = E(em, q.x, q.y, +(q.z + (e.inline ? 0 : dz)).toFixed(3), { dv: p.id });
      // béc phun đặt một bên ống: quay nửa vòng ra phía ngoài
      if (q.sd && e.arc && e.conn === 'thread' && (D.side === 'left' || D.side === 'right')) { it.arc = 180; it.rot = +(Math.atan2(q.uy, q.ux) * 180 / Math.PI + (q.sd > 0 ? 0 : 180)).toFixed(1); }
      doc.items.push(it); n++;
    }
    p.autoDv = { D, em, segs: segs.slice(), n: p.pts.length };
    pipeMem.set(p.id, JSON.stringify(p.pts));
  }
  return { n, drop, Ltot };
}
// sửa ống (dời đỉnh, kéo dài…) thì béc đã chia tự chia lại
function syncPipes() {
  for (const p of doc.pipes) {
    if (!p.autoDv || p.autoDv.D.live === false) continue;
    const k = JSON.stringify(p.pts), m = pipeMem.get(p.id);
    if (m == null) { pipeMem.set(p.id, k); continue; }
    if (m === k) continue;
    if (p.autoDv.n !== p.pts.length) { p.autoDv.segs = segDefault(p); if (opt.dvSeg) delete opt.dvSeg[p.id]; }
    if (opt.dvSeg) opt.dvSeg[p.id] = p.autoDv.segs.slice();
    dvApply([p], p.autoDv.D, p.autoDv.em, true);
  }
  for (const id of pipeMem.keys()) if (!doc.pipes.some(p => p.id === id)) pipeMem.delete(id);
}
let tAu = 0;
function auRefresh() { clearTimeout(tAu); tAu = setTimeout(() => { const o = find(sel); if (!o || sel.t !== 'area') return; const el = [...side.querySelectorAll('p.hint')].find(p => /^Vùng [\d,.]+ m²/.test(p.textContent)); if (!el) return; const sp = autoSpacing(o, opt.auto, C.EMITTERS[opt.auto.em] || {}); el.innerHTML = `Vùng ${fm(SH.areaOf(o), 2)} m²${sp.note ? ' · ' + sp.note : ''}.`; }, 150); }
let tDv = 0;
function dvRefresh() { clearTimeout(tDv); tDv = setTimeout(() => { const el = side.querySelector('.dvsum'); if (!el) return; const pipes = selList().filter(x => x.t === 'pipe').map(find).filter(Boolean); if (!pipes.length) return; const tmp = document.createElement('div'); tmp.innerHTML = dvHTML(pipes); const n = tmp.querySelector('.dvsum'); if (n) el.innerHTML = n.innerHTML; }, 120); }
function dvHTML(pipes) {
  const D = dvOpt(), e = C.EMITTERS[opt.em] || C.EMITTERS.pc4, one = pipes.length === 1 ? pipes[0] : null;
  let h = `<h3 class="w2">Chia béc tự động trên ống</h3>`;
  if (one) {
    const segs = new Set(segsOf(one));
    h += `<div class="w2 dvsegs"><div class="hint">Chọn đoạn ống cần chia béc (đoạn được chọn tô cam, đánh số trên bản vẽ):</div>` + segInfo(one).map(s => `<label class="c${s.riser ? ' mut' : ''}"><input type="checkbox" data-dvseg="${s.i}"${segs.has(s.i) ? ' checked' : ''}${s.riser ? ' disabled' : ''}> Đoạn ${s.i + 1}: ${s.riser ? 'ống đứng' : fm(s.Lh, 2) + ' m'}</label>`).join('') +
      `<div class="btns"><button type="button" data-cmd="dvAll">Chọn hết</button><button type="button" data-cmd="dvNone">Bỏ hết</button><button type="button" data-cmd="dvInv">Đảo chọn</button></div></div>`;
  } else h += `<p class="hint w2">Chia trên ${pipes.length} ống đang chọn (bỏ qua ống đứng). Chọn từng ống để chọn đoạn riêng.</p>`;
  h += S('Loại béc', 'ar.em', opt.em, emOpts(), { w2: 1 }) + S('Cách chia', 'dv.m', D.m, DVM, { w2: 1 });
  if (D.m === 'step') h += F('Khoảng cách béc', 'dv.step', D.step, { u: 'm' });
  if (D.m === 'r') h += F('Khoảng cách', 'dv.k', D.k, { u: '% R' }) + `<p class="hint">R = ${fm(e.r || 0, 2)} m</p>`;
  if (D.m === 'n') h += F('Số béc mỗi đoạn', 'dv.n', D.n, { u: 'béc' });
  if (D.m === 'total') h += F('Tổng số béc', 'dv.n', D.n, { u: 'béc' });
  if (D.m === 'area') h += F('Diện tích mỗi béc', 'dv.A', D.A, { u: 'm²' }) + F('Bề rộng dải tưới', 'dv.W', D.W, { u: 'm' });
  if (D.m === 'rate') h += F('Cường độ tưới', 'dv.rate', D.rate, { u: 'mm/h' }) + F('Bề rộng dải tưới', 'dv.W', D.W, { u: 'm' });
  h += S('Vị trí béc', 'dv.side', D.side, DVS, { w2: 1 }) + (D.side !== 'on' && !e.inline ? F('Lệch khỏi ống', 'dv.off', D.off, { u: 'm' }) : '');
  h += F('Cách đầu đoạn', 'dv.st', D.st, { u: 'm' }) + F('Cách cuối đoạn', 'dv.en', D.en, { u: 'm' }) + F('Béc cao hơn ống', 'dv.dz', D.dz == null ? '' : D.dz, { u: 'm', ph: 'theo béc' });
  h += `<label class="c w2"><input type="checkbox" data-f="dv.even"${D.even ? ' checked' : ''}> Chia đều trong đoạn (khoảng cách thực ≤ khoảng cách đặt)</label>`;
  h += `<label class="c w2"><input type="checkbox" data-f="dv.cont"${D.cont ? ' checked' : ''}> Các đoạn liền nhau chia liên tục qua góc</label>`;
  h += `<label class="c w2"><input type="checkbox" data-f="dv.clear"${D.clear ? ' checked' : ''}> Xóa béc cũ dọc các đoạn chọn</label>`;
  h += `<label class="c w2"><input type="checkbox" data-f="dv.live"${D.live ? ' checked' : ''}> Sửa ống thì tự chia lại</label>`;
  // xem trước kết quả
  let n = 0, Lt = 0; const Lsh = []; for (const p of pipes) { const sg = segsOf(p); for (const s of segInfo(p)) if (sg.includes(s.i) && !s.riser) Lt += s.Lh; }
  let left = Math.max(1, +D.n || 1), Ll = Lt; const share = L => { const k = Ll > 1e-9 ? Math.max(1, Math.round(left * L / Ll)) : 1; left -= k; Ll -= L; return k; };
  for (const p of pipes) n += dvPlan(p, D, segsOf(p), opt.em, share).list.length;
  const q = n * (+e.qn || 0), W = D.m === 'area' || D.m === 'rate' ? +D.W || 0.6 : null;
  h += `<p class="hint w2 dvsum">→ <b>${n} ${esc(e.name)}</b> trên ${fm(Lt, 2)} m ống${n > 1 && Lt ? `, cách nhau khoảng ${fm(Lt / Math.max(1, n / (D.side === 'pair' && !e.inline ? 2 : 1) - 1), 2)} m` : ''} · tổng ${fm(q, 0)} L/h (${fm(q / 60, 1)} L/phút)${W && Lt ? ` · cường độ trên dải ${fm(W, 2)} m: <b>${fm(q / (Lt * W), 1)} mm/h</b>, ${fm(Lt * W / Math.max(1, n), 2)} m²/béc` : ''}.</p>`;
  const tagged = pipes.reduce((s, p) => s + doc.items.filter(it => it.dv === p.id).length, 0);
  h += `<div class="w2 btns"><button type="button" data-cmd="dvGo" class="pri">Chia béc</button>${tagged ? `<button type="button" data-cmd="dvDel">Xóa ${tagged} béc đã chia</button>` : ''}${one ? '<button type="button" data-cmd="reverse">Đảo chiều ống</button>' : ''}</div>`;
  return h;
}

/* ---------- Sửa thuộc tính ---------- */
side.addEventListener('click', e => {
  const xt = (window.TuoiSide || []).find(x => x.k === sideTab);
  if (xt && xt.click && !e.target.closest('[data-side]') && xt.click(e)) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.side) { sideTab = b.dataset.side; renderSide(); return; }
  if (b.dataset.fit != null) { snapshot(); const key = Math.round(sel.x * 50) + ',' + Math.round(sel.y * 50); if (b.dataset.fit) doc.fits[key] = b.dataset.fit; else delete doc.fits[key]; changed(); return; }
  const c = b.dataset.cmd, o = find(sel); if (!c) return;
  if (c === 'del') { del(); return; }
  if (c === 'dup' && multi.length) { snapshot(); const out = copyObjs(selList(), [0.5, 0.5]); multi = out.slice(0, -1); sel = Object.assign({}, out[out.length - 1]); changed(); return; }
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
  if (c === 'potSize' && o && sel.t === 'plant') { snapshot(); o.pd = +b.dataset.v; delete o.ph; potApply(o); changed(); renderSide(); return; }
  if (c === 'plantZone' && o && sel.t === 'plant') { snapshot(); const a = plantZone(o); toast(`Đã tạo ${a.name} · ${fm(a.need, 1)} mm/ngày`); changed(); return; }
  if (c === 'plantZoneAll') { snapshot(); const L = selList().filter(x => x.t === 'plant').map(find).filter(Boolean); for (const p of L) plantZone(p); toast(`Đã tạo ${L.length} vùng tưới theo chậu`); changed(); return; }
  if (c === 'plantUnzone' && o) { snapshot(); plantUnzone(o); toast('Đã bỏ liên kết: vùng giữ nguyên, không đi theo cây nữa'); changed(); return; }
  if (c === 'selZone' && o && o.zone) { sel = { t: 'area', id: o.zone }; multi = []; toProp(); render(); renderSide(); return; }
  if ((c === 'offL' || c === 'offR') && o && sel.t === 'pipe') { snapshot(); const d = (opt.offD == null ? 0.3 : +opt.offD) * (c === 'offL' ? -1 : 1), n = offsetPipe(o, d, opt.offCopy !== false); sel = { t: 'pipe', id: n.id }; multi = []; toast(`${opt.offCopy !== false ? 'Đã tạo ống song song' : 'Đã dời ống'} cách ${fm(Math.abs(d), 2)} m`); changed(); return; }
  if (c === 'tmPorts' && o && o.kind === 'timer') { snapshot(); const n = tmPorts(o); toast(`Đã tạo ${n} cổng ra cạnh timer: nối ống từ timer qua từng cổng tới khu tưới`); changed(); return; }
  if (c === 'stubKit' && o && o.kind === 'source') { snapshot(); stubKit(o); toast('Đã thêm lọc → bơm tăng áp → timer Orbit 3 cổng với 3 cổng ra K1–K3'); changed(); return; }
  if (c === 'tagThis' && o) { snapshot(); const tg = newTag(sel.t, o, cursor); if (tg) { sel = { t: 'tag', id: tg.id }; multi = []; } changed(); return; }
  if (c === 'tagReset' && o) { snapshot(); delete o.dx; delete o.dy; changed(); return; }
  if (c === 'tagSame' && o) { snapshot(); for (const tg of doc.tags) if (tg.t === o.t && tg !== o) { tg.show = Object.assign({}, o.show); tg.pos = o.pos; tg.orient = o.orient; if (o.fs) tg.fs = o.fs; else delete tg.fs; } opt.tagDef = opt.tagDef || {}; opt.tagDef[o.t] = Object.assign({}, o.show); toast('Đã áp kiểu nhãn cho mọi nhãn cùng loại'); changed(); return; }
  if (c === 'plantEm' && o) {
    snapshot(); const list = plantEmitters(o, opt.pem); doc.items.push(...list);
    toast(`Đã đặt ${list.length} ${(C.EMITTERS[list[0] && list[0].em] || {}).name || 'béc'}; nối vào ống gần nhất (≤ ${fm(doc.maxLink == null ? 3 : doc.maxLink, 1)} m)`); changed();
  }
  if (c === 'plantEmAll' || (c === 'autoPlantEm' && o)) {
    snapshot();
    const pl = c === 'plantEmAll' ? selList().filter(x => x.t === 'plant').map(find).filter(Boolean) : doc.plants.filter(p => SH.inArea([p.x, p.y], o, p.z));
    let n = 0;
    if (c === 'autoPlantEm') n = tagged(o, () => plantEmFill(o, { pipe: opt.auto.pipe, pz: opt.auto.pz }));
    else for (const p of pl) { const list = plantEmitters(p); doc.items.push(...list); n += list.length; }
    if (c === 'autoPlantEm') o.autoPE = { pipe: opt.auto.pipe, pz: opt.auto.pz };
    toast(`Đã đặt ${n} béc cho ${pl.length} cây${c === 'autoPlantEm' ? ' · sửa vùng thì béc tự bố trí lại' : ''}`); changed();
  }
  if (c === 'relay' && o) { snapshot(); const r = relayout(o); toast(r.length ? 'Đã bố trí lại ' + r.join(', ') : 'Vùng không có bố trí tự động'); changed(); }
  if (c === 'unauto' && o) { snapshot(); delete o.autoEm; delete o.autoPl; delete o.autoPE; toast('Béc, cây trong vùng giữ nguyên khi sửa vùng'); changed(); }
  if (c === 'autoEm' && o) { snapshot(); if (opt.auto.clear) dropTagged(o, 'em'); const A = Object.assign({}, opt.auto); const r = tagged(o, () => autoEmit(o, A)); o.autoEm = A; toast(r + ' · sửa vùng thì béc tự bố trí lại'); changed(); }
  if (c === 'autoPlant' && o) {
    snapshot(); const A = opt.auto, sp = PL.PLANTS[opt.plant] || PL.PLANTS.potM;
    if (A.pclear) doc.plants = doc.plants.filter(p => !SH.inArea([p.x, p.y], o, p.z));
    const B = { sp: opt.plant, pmode: A.pmode, psp: A.psp };
    const r = tagged(o, () => plantFill(o, B)); o.autoPl = B;
    toast(`Đã bố trí ${r.n} ${sp.name.split(/[(,–]/)[0].trim()} cách nhau ${fm(r.sps, 2)} m · sửa vùng thì cây tự bố trí lại`); changed();
  }
  if (sel && sel.t === 'pipe' && o && (c === 'hugPipe' || c === 'mountApply')) {
    snapshot(); const n = c === 'hugPipe' ? hugPipe(o) : mountApply(o) ? o.pts.length : 0;
    if (!n) { undoS.pop(); toast(c === 'hugPipe' ? 'Không có tường nào trong phạm vi 1,2 m quanh ống' : 'Chọn cách lắp có cao độ (sàn, chân tường, treo tường, trần)'); return; }
    toast(c === 'hugPipe' ? `Đã ép ${n} đỉnh ống sát mặt tường (cách ${fm(opt.hugOff, 2)} m)` : 'Đã đặt cao độ ống theo cách lắp'); changed(); return;
  }
  if (sel && sel.t === 'wall' && o && /^(opadd|opdel|opeven|wcolX)$/.test(c)) {
    snapshot(); const M2 = MT(); o.ops = o.ops || [];
    if (c === 'wcolX') delete o.col;
    if (c === 'opdel') { o.ops.splice(+b.dataset.i, 1); sel.oi = null; }
    if (c === 'opadd') { // đặt vào giữa đoạn dài nhất còn trống
      const C0 = M2.cum(o.pts); let bi = 0, bl = 0; for (let i = 0; i + 1 < o.pts.length; i++) { const l = C0[i + 1] - C0[i] - o.ops.filter(x => M2.at(o.pts, +x.at, C0).i === i).reduce((a, x) => a + (+x.w || 1), 0); if (l > bl) { bl = l; bi = i; } }
      const k0 = b.dataset.k, d = M2.OP0[k0]; o.ops.push(Object.assign({ t: k0, at: +((C0[bi] + C0[bi + 1]) / 2).toFixed(3) }, d)); sel.oi = o.ops.length - 1;
    }
    if (c === 'opeven') { // mỗi đoạn dài ≥ 2,4 m: cửa sổ cách đều ~3 m
      const C0 = M2.cum(o.pts); o.ops = o.ops.filter(x => !/^win/.test(x.t));
      for (let i = 0; i + 1 < o.pts.length; i++) { const l = C0[i + 1] - C0[i]; if (l < 2.4) continue; const n = Math.max(1, Math.round(l / 3)); for (let j = 0; j < n; j++) { const at = C0[i] + l * (j + 0.5) / n; if (o.ops.some(x => Math.abs(+x.at - at) < 1.2)) continue; o.ops.push(Object.assign({ t: 'window', at: +at.toFixed(3) }, M2.OP0.window)); } }
    }
    changed(); return;
  }
  if (sel && sel.t === 'deco' && o && /^d(rot|flip|seed|reset)$/.test(c)) {
    snapshot();
    if (c === 'drot') o.rot = +(((+o.rot || 0) + +b.dataset.a) % 360).toFixed(1);
    if (c === 'dflip') o.flip = !o.flip;
    if (c === 'dseed') o.seed = Math.random().toString(36).slice(2, 6);
    if (c === 'dreset') { delete o.w; delete o.d; delete o.h; }
    changed(); return;
  }
  if (c.startsWith('dv')) {
    const pipes = selList().filter(x => x.t === 'pipe').map(find).filter(Boolean);
    if (!pipes.length) return;
    if (!opt.dvSeg) opt.dvSeg = {};
    if (c === 'dvAll' || c === 'dvNone' || c === 'dvInv') { const p = pipes[0], all = segDefault(p), cur = segsOf(p); opt.dvSeg[p.id] = c === 'dvAll' ? all : c === 'dvNone' ? [] : all.filter(i => !cur.includes(i)); renderSide(); render(); return; }
    if (c === 'dvGo') {
      if (!pipes.some(p => segsOf(p).length)) { toast('Chưa chọn đoạn ống nào'); return; }
      snapshot(); const r = dvApply(pipes, dvOpt(), opt.em);
      toast(`Đã chia ${r.n} béc trên ${fm(r.Ltot, 2)} m ống${r.drop ? `, bỏ ${r.drop} béc cũ` : ''}${dvOpt().live ? ' · sửa ống thì tự chia lại' : ''}`); changed(); return;
    }
    if (c === 'dvDel') { snapshot(); let k = 0; for (const p of pipes) { const n0 = doc.items.length; doc.items = doc.items.filter(it => it.dv !== p.id); k += n0 - doc.items.length; delete p.autoDv; } toast(`Đã xóa ${k} béc đã chia`); changed(); return; }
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
  const xt = (window.TuoiSide || []).find(x => x.k === sideTab);
  if (xt && xt.input && xt.input(e)) return;
  const el = e.target, f = el.dataset.f; if (!f && el.dataset.dvseg == null) return;
  const v = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? null : parseFloat(el.value)) : el.value;
  if (el.dataset.dvseg != null) { const p = find(sel); if (p) { const L = segsOf(p).filter(i => i !== +el.dataset.dvseg); if (el.checked) L.push(+el.dataset.dvseg); opt.dvSeg[p.id] = L.sort((a, b) => a - b); render(); dvRefresh(); } return; }
  if (f && f.startsWith('dv.')) { const D = dvOpt(), k = f.slice(3); D[k] = el.type === 'number' && v == null ? '' : v; if (el.tagName === 'SELECT' || el.type === 'checkbox') renderSide(); else dvRefresh(); return; }
  if (f.startsWith('au.')) { const k = f.slice(3); if (k === 'sp') opt.plant = v; else opt.auto[k] = v; if (el.tagName === 'SELECT') renderSide(); else if (['A', 'n', 'rate', 'k', 'row', 'step'].includes(k)) auRefresh(); return; }
  if (Date.now() - lastSnapT > 1200) { snapshot(); lastSnapT = Date.now(); }
  if (f.startsWith('m.')) {
    const k = f.slice(2); if (v === '' || v == null) return;
    for (const s0 of selList()) { const o = find(s0); if (!o) continue;
      if (k === 'em' && s0.t === 'item' && o.kind === 'emitter') { o.em = v; delete o.arc; }
      if (k === 'z' && s0.t === 'item') o.z = v;
      if (k === 'type' && s0.t === 'pipe') o.type = v;
      if (k === 'zall' && s0.t === 'pipe') o.pts.forEach(p => { p[2] = v; });
      if (k === 'sp' && s0.t === 'plant') { const sp = PL.PLANTS[v]; o.sp = v; if (sp) Object.assign(o, { d: sp.d, h: sp.h, need: sp.need, root: sp.root }); }
    }
    changed(); return;
  }
  if (f.startsWith('doc.')) { doc[f.slice(4)] = v; changed(); return; }
  if (f === 'pem') { opt.pem = v; return; }
  if (f === 'offD') { opt.offD = v; return; }
  if (f === 'offCopy') { opt.offCopy = v; return; }
  if (f.startsWith('ar.')) { const k = { 'ar.em': 'em', 'ar.sp': 'arSp', 'ar.off': 'arOff', 'ar.st': 'arSt', 'ar.dz': 'arDz' }[f]; opt[k] = v; if (k === 'em') { $('#cadEm').value = v; dvRefresh(); } return; }
  const o = find(sel); if (!o) return;
  if (f === 'zall') { if (v != null) o.pts.forEach(p => { p[2] = v; }); }
  else if (sel.t === 'area' && (f === 'vx' || f === 'vy')) { if (v != null) { const p = SH.handles(o)[sel.vi]; if (p) { p[f === 'vx' ? 0 : 1] = v; SH.setHandle(o, sel.vi, p); } } }
  else if (f === 'vx' || f === 'vy' || f === 'vz') { if (v != null) o.pts[sel.vi][{ vx: 0, vy: 1, vz: 2 }[f]] = v; }
  else if (f.startsWith('sh.') && o.shape) { const k = f.slice(3); o.shape[k] = k === 'smooth' ? v === '1' : v == null ? (k === 'ri' || k === 'a0' || k === 'rot' ? 0 : o.shape[k]) : v; if (k === 'a1' && o.shape.a1 <= (o.shape.a0 || 0)) o.shape.a1 = (o.shape.a0 || 0) + 360; SH.regen(o); }
  else if (f === 'fill') { if (v === '0') o.fill = false; else delete o.fill; }
  else if (sel.t === 'deco') {
    if (f === 'dw' || f === 'dd' || f === 'dh') { if (v > 0) o[f.slice(1)] = v; }
    else if (f === 'dsc') { if (v > 0) { const D0 = window.TuoiScene.dims(o); o.w = +(D0.w * v / 100).toFixed(3); o.d = +(D0.d * v / 100).toFixed(3); o.h = +(D0.h * v / 100).toFixed(3); el.value = ''; renderSide(); } }
    else if (f === 'k') { o.k = v; delete o.w; delete o.d; delete o.h; changed(); return; }
    else if (f === 'col') { if (v) o.col = v; else delete o.col; }
    else if (f === 'lock') { if (v) o.lock = true; else delete o.lock; }
    else if (f === 'x' || f === 'y' || f === 'z' || f === 'rot') { if (v != null) o[f] = v; }
    changed(); return;
  }
  else if (sel.t === 'wall' && f.startsWith('op.')) {
    const [, i, k] = f.split('.'), op = (o.ops || [])[+i]; if (!op) return;
    if (k === 't') { op.t = v; const d = MT().OP0[v]; if (d) { op.w = d.w; op.h = d.h; op.sill = d.sill; } changed(); renderSide(); return; }
    if (k === 'flip' || k === 'side') { if (v) op[k] = true; else delete op[k]; }
    else if (v != null) op[k] = v;
    sel.oi = +i;
  }
  else if (sel.t === 'tag') {
    delete o.auto;
    if (f.startsWith('tg.')) { o.show = o.show || {}; if (v) o.show[f.slice(3)] = 1; else delete o.show[f.slice(3)]; }
    else if (f === 'atp') { if (v != null) o.at = +Math.min(1, Math.max(0, v / 100)).toFixed(3); }
    else if (f === 'seg') { o.seg = +v; }
    else if (f === 'fs') { if (v > 0) o.fs = v; }
    else o[f] = v;
    render(); return;
  }
  else if (sel.t === 'wall' && f === 'col') { o.col = v; }
  else if (sel.t === 'pipe' && (f === 'mount' || f === 'mountH')) { if (f === 'mount') { if (v) o.mount = v; else delete o.mount; delete o.mountH; } else o.mountH = v; mountApply(o); changed(); if (f === 'mount') renderSide(); return; }
  else if (sel.t === 'plant' && (f === 'pd' || f === 'ph')) { if (v > 0) o[f] = v; else delete o[f]; if (o.pd) potApply(o); changed(); return; }
  else if (sel.t === 'plant' && f === 'sp') { const sp = PL.PLANTS[v]; o.sp = v; if (sp) Object.assign(o, { d: sp.d, h: sp.h, need: sp.need, root: sp.root }); delete o.hang; }
  else if (sel.t === 'area' && f === 'z' && v == null) delete o.z;
  else if (sel.t === 'area' && f === 'lv') { if (v) { o.lv = v; o.dz = 0; } else { delete o.lv; delete o.dz; } changed(); return; }
  else if (sel.t === 'area' && f === 'dz') { o.dz = v || 0; changed(); return; }
  else if (sel.t === 'area' && f === 'z') { o.z = v; changed(); return; }
  else if (f === 'plant') { o.plant = v; const n = C.NEEDS.find(x => x.name === v); if (n && n.u === 'mm') o.need = n.v; }
  else o[f] = v;
  if (el.tagName === 'SELECT') changed(); else { render(); clearTimeout(tCalc); tCalc = setTimeout(() => { calc(); }, 300); }
});
const listOf = t => ({ pipe: doc.pipes, wall: doc.walls, area: doc.areas, item: doc.items, dim: doc.dims, note: doc.notes, plant: doc.plants, deco: doc.deco, tag: doc.tags }[t]);
function del() {
  if (!sel) return;
  snapshot();
  if (multi.length) {
    for (const s0 of selList()) { const L = listOf(s0.t); if (!L) continue; const i = L.findIndex(x => x.id === s0.id); if (i >= 0) L.splice(i, 1); }
    toast(`Đã xóa ${selList().length} đối tượng`); sel = null; multi = []; changed(); return;
  }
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
const exOf = list => new Set(list.map(x => x.t + ':' + x.id));
const inSel = s0 => selList().some(x => x.t === s0.t && x.id === s0.id);
function setActive() { if (window.TuoiDesign) window.TuoiDesign.active = 'plan'; }
// điểm cầm khi kéo: tâm thiết bị/cây, đỉnh ống gần nhất
function grabBase(s0, w) {
  const o = find(s0); if (!o) return w;
  if (o.x != null && o.y != null && s0.t !== 'note') return [o.x, o.y];
  if (o.pts) { let bi = -1, bd = 12 / view.s; o.pts.forEach((p, i) => { const d = Math.hypot(p[0] - w[0], p[1] - w[1]); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) return [o.pts[bi][0], o.pts[bi][1]]; }
  return w;
}
// kéo đẩy: cạnh gần con trỏ (vùng đa giác, vùng tròn/elip, đoạn tường)
function pushEdge(w) {
  const tol = 10 / view.s; let best = null;
  const try1 = (a, b, tg) => { const r = N.projSeg(w, a, b); if (r.d < tol && (!best || r.d < best.d)) best = Object.assign({ d: r.d, seg: [a, b] }, tg); };
  for (const ar of doc.areas) {
    if (!vis('area', ar)) continue;
    if (!ar.shape) { const P = ar.pts; for (let i = 0; i < P.length; i++) try1(P[i], P[(i + 1) % P.length], { t: 'area', id: ar.id, i, kind: 'edge' }); }
    else if (ar.shape.t === 'circle' || ar.shape.t === 'ellipse' || ar.shape.t === 'strip') { const P = ar.pts; for (let i = 0; i < P.length; i++) try1(P[i], P[(i + 1) % P.length], { t: 'area', id: ar.id, i, kind: ar.shape.t }); }
  }
  for (const wl of doc.walls) if (vis('wall', wl)) for (let i = 0; i + 1 < wl.pts.length; i++) try1(wl.pts[i], wl.pts[i + 1], { t: 'wall', id: wl.id, i, kind: 'wall' });
  return best;
}
function pushApply(P, d) {
  const o = find(P), g = P.g; if (!o) return;
  const R3 = v => +v.toFixed(3);
  if (P.kind === 'edge' || P.kind === 'wall') {
    const L = o.pts, n = P.n, i = P.i, j = P.kind === 'wall' ? i + 1 : (i + 1) % L.length;
    o.pts = g.pts.map(v => v.slice());
    for (const k of [i, j]) o.pts[k] = [R3(g.pts[k][0] + n[0] * d), R3(g.pts[k][1] + n[1] * d)];
    // tường kín (điểm đầu trùng điểm cuối)
    if (P.kind === 'wall') { const last = L.length - 1; if (Math.hypot(g.pts[0][0] - g.pts[last][0], g.pts[0][1] - g.pts[last][1]) < 1e-6) { if (i === 0) o.pts[last] = o.pts[0].slice(); if (j === last) o.pts[0] = o.pts[last].slice(); } }
  } else if (P.kind === 'circle') { o.shape.r = Math.max(0.05, R3(g.shape.r + d)); if (o.shape.ri && o.shape.ri >= o.shape.r) o.shape.ri = R3(o.shape.r * 0.6); SH.regen(o); }
  else if (P.kind === 'ellipse') { const k = Math.max(0.05, (P.r0 + d) / P.r0); o.shape.rx = R3(g.shape.rx * k); o.shape.ry = R3(g.shape.ry * k); SH.regen(o); }
  else if (P.kind === 'strip') { o.shape.w = Math.max(0.05, R3(g.shape.w + 2 * d)); SH.regen(o); }
}
// làm lại thao tác vừa rồi với khoảng chính xác (ô kích thước)
function redoOp(L, count) {
  if (!lastOp) return false;
  doc = norm(JSON.parse(lastOp.before));
  const d = lastOp.dir.map(c => c * L);
  if (lastOp.kind === 'move') mover(lastOp.list, { vertex: lastOp.vertex }).apply(d);
  else if (lastOp.kind === 'copy') { const n = Math.max(1, count || 1); let last = null; for (let k = 1; k <= n; k++) last = copyObjs(lastOp.list, d.map(c => c * k)); if (last) { multi = last.slice(0, -1); sel = last[last.length - 1]; } lastOp.n = n; }
  else if (lastOp.kind === 'push') { const P = Object.assign({}, lastOp.P, { g: JSON.parse(JSON.stringify(find(lastOp.P))) }); pushApply(P, L * lastOp.sign); }
  lastOp.L = L; changed(); return true;
}
function startMoveTool(w, t, e) {
  if (!mv) {
    if (t && t.dataset.id && !inSel({ t: t.dataset.t, id: t.dataset.id })) { sel = { t: t.dataset.t, id: t.dataset.id }; multi = []; }
    let list = selList(); if (!list.length) { toast('Chọn đối tượng cần dời trước (hoặc nhấp vào nó)'); return; }
    const base = snap(w).p; snapshot(); const before = undoS[undoS.length - 1];
    const copy = opt.copy || ctrl || e.ctrlKey || e.altKey, origList = list.slice();
    if (copy) { list = copyObjs(list, [0, 0]); multi = list.slice(0, -1); sel = Object.assign({}, list[list.length - 1]); }
    mv = { base, cur: base, list, origList, m: mover(list, { noFollow: copy }), before, copy };
    toast(copy ? 'Nhân bản: nhấp điểm đến hoặc gõ khoảng cách, sau đó gõ “x5” để rải 5 bản' : 'Dời: nhấp điểm đến hoặc gõ khoảng cách rồi Enter');
    render(); return;
  }
  endMoveTool();
}
function endMoveTool(L) {
  if (!mv) return;
  const d = [mv.cur[0] - mv.base[0], mv.cur[1] - mv.base[1]], Ld = Math.hypot(d[0], d[1]);
  if (L != null) { const u = Ld > 1e-9 ? [d[0] / Ld, d[1] / Ld] : [1, 0]; mv.m.apply([u[0] * L, u[1] * L]); d[0] = u[0] * L; d[1] = u[1] * L; }
  const n = Math.hypot(d[0], d[1]);
  if (n > 1e-9) segLast = null; lastOp = { kind: mv.copy ? 'copy' : 'move', before: mv.before, list: mv.copy ? mv.origList : mv.list, dir: [d[0] / n, d[1] / n, 0], L: n };
  mv = null; changed();
}
svg.addEventListener('pointerdown', e => {
  setActive();
  svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: view.s, tx: view.tx, ty: view.ty, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; drag = null; return; }
  const w = toW(e); cursor = w;
  if (e.button === 1 || space || tool === 'pan' || (e.button === 2 && !draft && !mv)) { drag = { pan: true, x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, rc: e.button === 2 }; return; }
  if (e.button === 2) { if (mv) { restore(undoS.pop()); mv = null; toast('Đã hủy dời'); } else finish(); return; }
  const t = e.target.closest('[data-t]');
  if (t && (t.dataset.t === 'wdim' || t.dataset.t === 'dimv') && !draft && !mv && (tool === 'select' || tool === 'dim')) { e.preventDefault(); ptrs.delete(e.pointerId); try { svg.releasePointerCapture(e.pointerId); } catch (er) {} (t.dataset.t === 'wdim' ? wallLenEdit : dimEdit)(t, e); return; }
  if (t && t.dataset.t === 'plen' && !draft && !mv) { e.preventDefault(); ptrs.delete(e.pointerId); try { svg.releasePointerCapture(e.pointerId); } catch (er) {} plenEdit(t, e); return; }
  if (tool === 'select') {
    if (t && t.dataset.t === 'secline' && window.TuoiElev) { drag = { sec: true }; return; }
    if (t && t.dataset.t === 'vx') {
      const o = find({ t: sel.t, id: t.dataset.id }); sel.vi = +t.dataset.vi; snapshot();
      drag = { vx: true, o, i: sel.vi, before: undoS[undoS.length - 1] };
      if (sel.t === 'pipe') { drag.m = mover([{ t: 'pipe', id: o.id }], { vertex: { pid: o.id, vi: sel.vi } }); drag.base = o.pts[sel.vi].slice(0, 2); }
      renderSide(); render(); return;
    }
    if (t && t.dataset.t === 'op') { const wl = doc.walls.find(x => x.id === t.dataset.id); if (wl) { sel = { t: 'wall', id: wl.id, oi: +t.dataset.oi }; multi = []; toProp(); snapshot(); drag = { op: true, w: wl, oi: +t.dataset.oi, before: undoS[undoS.length - 1] }; changed(true); return; } }
    if (t && t.dataset.t === 'pseg') { const o = doc.pipes.find(x => x.id === t.dataset.id), i = +t.dataset.i; if (o && o.pts[i + 1]) { const a = o.pts[i], b = o.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; segMove.idx = null; snapshot(); drag = { pseg: o, i, a0: a.slice(), b0: b.slice(), n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], w0: w, before: undoS[undoS.length - 1] }; return; } }
    if (t && t.dataset.t === 'tag') { const o = doc.tags.find(x => x.id === t.dataset.id); if (o) { sel = { t: 'tag', id: o.id }; multi = []; toProp(); snapshot(); drag = { tag: o, w0: w, dx0: +o.dx || 0, dy0: +o.dy || 0, before: undoS[undoS.length - 1] }; changed(true); return; } }
    if (t && t.dataset.t === 'vx-node') { sel = { t: 'node', x: +t.dataset.x, y: +t.dataset.y }; multi = []; toProp(); changed(true); return; }
    if (t && t.dataset.id) {
      const s0 = { t: t.dataset.t, id: t.dataset.id };
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        const L = selList(), i = L.findIndex(x => x.t === s0.t && x.id === s0.id);
        if (i >= 0) L.splice(i, 1); else L.push(s0);
        sel = L.length ? Object.assign({}, L[L.length - 1]) : null; multi = L.slice(0, -1); toProp(); changed(true); return;
      }
      if (!inSel(s0)) { sel = s0; multi = []; } else sel = Object.assign({}, s0);
      toProp();
      if (sel.t === 'pipe' && !multi.length) { const o = find(sel), i = o.pts.findIndex(p => Math.hypot(p[0] - w[0], p[1] - w[1]) < 8 / view.s); if (i >= 0) sel.vi = i; }
      const list = selList();
      snapshot(); drag = { move: true, base: grabBase(s0, w), m: mover(list), list, before: undoS[undoS.length - 1] };
      changed(true); return;
    }
    drag = { band: { a: w, b: w }, add: e.shiftKey || e.ctrlKey || e.metaKey }; return;
  }
  if (tool === 'move') { startMoveTool(w, t, e); return; }
  if (tool === 'push') {
    const P = pushEdge(w); if (!P) { toast('Đưa chuột tới cạnh vùng tưới hoặc tường rồi kéo'); return; }
    const o = find(P); snapshot();
    P.g = JSON.parse(JSON.stringify(o)); P.on = true; P.start = w; P.before = undoS[undoS.length - 1];
    const a = P.seg[0], b = P.seg[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    if (P.kind === 'circle' || P.kind === 'ellipse') { const c = o.shape.c; const v = [w[0] - c[0], w[1] - c[1]], lv = Math.hypot(v[0], v[1]) || 1; n = [v[0] / lv, v[1] / lv]; P.r0 = lv; }
    else if (P.t === 'area') { const m = [(a[0] + b[0]) / 2 + n[0] * 0.02, (a[1] + b[1]) / 2 + n[1] * 0.02]; if (SH.inPoly(m, o.pts)) n = [-n[0], -n[1]]; }
    else if (P.kind === 'strip') n = n;
    P.n = n; pp0 = P; sel = { t: P.t, id: P.id }; multi = []; render(); return;
  }
  if (tool === 'tag') { tagClick(w, t); return; }
  if (tool === 'spread') { e.preventDefault(); ptrs.delete(e.pointerId); try { svg.releasePointerCapture(e.pointerId); } catch (er) {} spreadClick(e, w); return; }
  const sp = snap(w, draft && draft.pts && !['rect', 'ellipse', 'circle', 'ring'].includes(draft.kind) ? draft.pts[draft.pts.length - 1] : null); snapR = sp;
  // hình kéo (chữ nhật, tròn, elip, phòng): nhấp lần hai để kết thúc
  if (draft && draft.click) { completeDrag(sp.p); return; }
  if (tool === 'area' && opt.ashape === 'plant') {
    let c = t && t.dataset.t === 'plant' ? doc.plants.find(x => x.id === t.dataset.id) : null;
    if (!c) { let b = null; for (const q of doc.plants) if (vis('plant', q)) { const d = Math.hypot(q.x - w[0], q.y - w[1]); if (d < Math.max(PL.val(q, 'd') / 2, 12 / view.s) && (!b || d < b.d)) b = { d, q }; } c = b && b.q; }
    if (!c) { toast('Nhấp vào một cây/chậu để biến thành vùng tưới'); return; }
    if (c.zone && doc.areas.some(a => a.id === c.zone)) { sel = { t: 'area', id: c.zone }; multi = []; toProp(); changed(true); toast('Cây này đã là vùng tưới'); return; }
    snapshot(); const a = plantZone(c); sel = { t: 'area', id: a.id }; multi = []; toProp(); changed(); toast(`${a.name}: vùng tưới theo chậu · nhấp tiếp các cây khác`); return;
  }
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
  if (tool === 'open') { const h0 = wallNear(w); if (!h0) { toast('Nhấp lên một bức tường để đặt cửa'); return; } snapshot(); const M2 = MT(), k0 = opt.opT || 'door'; h0.w.ops = h0.w.ops || []; h0.w.ops.push(Object.assign({ t: k0 }, M2.OP0[k0], { at: h0.s, w: opt.opW || M2.OP0[k0].w })); sel = { t: 'wall', id: h0.w.id, oi: h0.w.ops.length - 1 }; multi = []; toProp(); changed(); toast(`Đã đặt ${M2.OPS[k0].toLowerCase()} rộng ${fm(opt.opW || M2.OP0[k0].w, 2)} m`); return; }
  if (tool === 'plant') { placeAt('plant', [sp.p[0], sp.p[1], +opt.base || 0], sp); return; }
  if (tool === 'deco') { placeDeco(opt.deco || 'treeShade', sp.p[0], sp.p[1], +opt.base || 0); return; }
  if (tool === 'wall' || tool === 'pipe' || tool === 'area') {
    // nhấp đúp tự nhận: bản vẽ dựng lại sau mỗi lần nhấp nên sự kiện dblclick của trình duyệt có thể không tới
    const now = performance.now(), dbl = draft && lastDown && now - lastDown.t < 420 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < 7;
    lastDown = { t: now, x: e.clientX, y: e.clientY };
    if (dbl) { lastDown = null; finish(); return; }
    addDraftPt(sp); return;
  }
  if (tool === 'room' || tool === 'arect') { draft = { kind: 'rect', tool, pts: [sp.p] }; drag = { rect: true }; return; }
  if (tool === 'dim') { if (!draft) draft = { kind: 'dim', pts: [sp.p] }; else { snapshot(); newDim(draft.pts[0], sp.p); draft = null; changed(); } render(); return; }
  if (tool === 'emitter' || tool === 'device') { placeAt(tool, [sp.p[0], sp.p[1], sp.z != null ? sp.z : null], sp); return; }
  if (tool === 'note') { snapshot(); const n = { id: nid('n'), x: sp.p[0], y: sp.p[1], text: 'Ghi chú' }; doc.notes.push(n); sel = { t: 'note', id: n.id }; multi = []; changed(); setTimeout(() => { const i = side.querySelector('[data-f="text"]'); if (i) { i.focus(); i.select(); } }, 30); }
});
function addDraftPt(sp, z) {
  if (!draft) draft = { kind: tool === 'area' && opt.ashape !== 'poly' ? opt.ashape : tool, pts: [], zs: [], hole: tool === 'area' && opt.hole && sel && sel.t === 'area' ? sel.id : null };
  const last = draft.pts[draft.pts.length - 1];
  if (last && draft.kind === 'pipe' && opt.hug && opt.hugRoute !== false) { const rt = hugRoute(last, sp.p); if (rt && rt.length) { for (const q of rt) { draft.pts.push(q); draft.zs.push(undefined); } toast(`Đi ống dọc tường: thêm ${rt.length} góc theo mép tường`); } }
  if (!last || Math.hypot(last[0] - sp.p[0], last[1] - sp.p[1]) > 1e-4) { draft.pts.push(sp.p); draft.zs.push(z != null ? z : sp.z); }
  render();
}
// minh họa cảnh quan
function placeDeco(k, x, y, z, o) {
  if (!window.TuoiScene) return null;
  snapshot();
  const d = Object.assign({ id: nid('q'), k, x: +(+x).toFixed(3), y: +(+y).toFixed(3), z: +(+(z || 0)).toFixed(3), rot: +opt.decoRot || 0 }, o || {});
  doc.deco.push(d); sel = { t: 'deco', id: d.id }; multi = []; if (sideTab !== 'scene') toProp(); changed(); return d;
}
function decoHTML(o) {
  const SC = window.TuoiScene; if (!SC) return '';
  const L0 = SC.lib(o.k), D0 = SC.dims(o), same = Object.values(SC.LIB).filter(x => x.cat === L0.cat);
  let h = `<div class="w2 decoth">${SC.thumb(o.k, 76)}${SC.thumb(o.k, 76, 'elev')}<div><b>${esc(L0.name)}</b><div class="hint">Minh họa cảnh quan: hiện trên mặt bằng, mặt đứng, 3D và bản in; không tính nước.</div></div></div>`;
  h += S('Mẫu', 'k', o.k, SC.CATS.map(([c, n]) => ({ g: n, o: Object.values(SC.LIB).filter(x => x.cat === c).map(x => [x.k, x.name]) })), { w2: 1 });
  h += F('Dài (theo trục)', 'dw', +D0.w.toFixed(2), { u: 'm' }) + F('Rộng', 'dd', +D0.d.toFixed(2), { u: 'm' }) + F('Cao', 'dh', +D0.h.toFixed(2), { u: 'm' }) + F('Xoay', 'rot', o.rot || 0, { u: '°' }) + F('x', 'x', o.x, { u: 'm' }) + F('y', 'y', o.y, { u: 'm' }) + F('Cao độ chân', 'z', o.z || 0, { u: 'm' }) + F('Tỉ lệ nhanh', 'dsc', '', { u: '%', ph: '100' });
  if (/^(car|moto)$/.test(L0.p)) h += S('Màu xe', 'col', o.col || '', [['', 'Ngẫu nhiên'], ['#c0392b', 'Đỏ'], ['#f0f0f0', 'Trắng'], ['#2c5d9e', 'Xanh'], ['#3b3f44', 'Đen'], ['#e3b23c', 'Vàng']]);
  h += `<label class="c w2"><input type="checkbox" data-f="lock"${o.lock ? ' checked' : ''}> Khóa (không chọn nhầm khi bấm lên, vẫn chọn bằng khung)</label>`;
  h += `<div class="w2 btns"><button type="button" data-cmd="drot" data-a="-90">⟲ 90°</button><button type="button" data-cmd="drot" data-a="90">⟳ 90°</button><button type="button" data-cmd="drot" data-a="15">⟳ 15°</button><button type="button" data-cmd="dflip">Lật</button><button type="button" data-cmd="dseed">Đổi dáng</button><button type="button" data-cmd="dreset">Kích thước mẫu</button><button type="button" data-cmd="dup">Nhân bản</button><button type="button" data-cmd="del">Xóa</button></div>`;
  return h;
}
// đặt béc / thiết bị / cây tại p = [x, y, z|null] (dùng chung cho mặt bằng và mặt đứng)
function placeAt(kind, p, sp, o) {
  o = o || {}; snapshot();
  const onPipe = sp && /ống/.test(sp.kind || '') && sp.z != null;
  if (kind === 'plant') { const c = PLANT(opt.plant, p[0], p[1], p[2] != null ? p[2] : +opt.base || 0); if (+opt.pd > 0) { c.pd = +opt.pd; potApply(c); } doc.plants.push(c); if (opt.pzone) plantZone(c); sel = { t: 'plant', id: c.id }; multi = []; toProp(); changed(); return c; }
  if (kind === 'emitter') {
    const em = C.EMITTERS[opt.em] || {};
    const zb = p[2] != null && !o.abs ? p[2] : onPipe ? sp.z : opt.base;
    const it = E(opt.em, p[0], p[1], o.abs && p[2] != null ? +p[2].toFixed(3) : +((zb) + (em.inline ? 0 : em.h || 0)).toFixed(3));
    if (em.arc && em.arc < 360) it.arc = em.arc;
    if (em.conn === 'thread' && onPipe) splitPipeAt([p[0], p[1], sp.z]);
    doc.items.push(it); sel = { t: 'item', id: it.id }; multi = []; changed(); return it;
  }
  const k = opt.dev, z = p[2] != null ? p[2] : opt.base + (k === 'timer' ? 1.2 : k === 'sensor' ? 2 : 0);
  const it = { id: nid('i'), kind: k, x: p[0], y: p[1], z: +(+z).toFixed(3) };
  if (k === 'source') Object.assign(it, opt.srcKind === 'main' ? { src: 'main', bar: 1.2, lpm: 25 } : opt.srcKind === 'floortap' ? { src: 'floortap', feed: 'roof' } : opt.srcKind === 'roof' ? { src: 'roof', water: 1.2, cap: 1000 } : opt.srcKind === 'ground' ? { src: 'ground', water: 1.2, cap: 2000 } : opt.srcKind === 'stub' ? { src: 'stub', dn: 21, thread: 'female', bar: 1.5 } : { src: 'tap', bar: 2, lpm: 15 });
  if (k === 'pump') it.pump = 'per200';
  if (k === 'timer') it.timer = 'orbitBhyve';
  if (k === 'valve') { it.model = 'sv24'; it.zone = Math.max(0, ...doc.items.filter(i => i.kind === 'valve').map(i => +i.zone || 0)) + 1; }
  const m = eqOpts(k === 'sensor' ? 'sensor' : k); if (m.length && !it.model) it.model = m[0][0];
  if (k === 'prv') it.set = 1.5;
  // đặt trên ống: chèn đỉnh vào ống để thiết bị nằm đúng điểm nối, khi dời thiết bị ống đi theo
  let n = 0; if (HYDK.has(k) && (onPipe || o.split)) n = splitPipeAt([it.x, it.y, it.z]).length;
  doc.items.push(it); sel = { t: 'item', id: it.id }; multi = []; toProp(); changed();
  if (n) toast('Đã chèn điểm nối vào ống tại thiết bị');
  return it;
}
function completeDrag(b) {
  if (!draft) return;
  if (draft.kind !== 'rect') {
    const pv = draftShape(b);
    if (pv) addArea(pv.pts, pv.shape);
    draft = null; drag = null; changed(); return;
  }
  const a = draft.pts[0];
  if (Math.abs(b[0] - a[0]) > 0.02 && Math.abs(b[1] - a[1]) > 0.02) {
    snapshot();
    const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]);
    if (draft.tool === 'room') doc.walls.push({ id: nid('w'), pts: rect(x, y, w, h), t: opt.wallT, h: opt.wallH, z: lvlZ(), mat: opt.wallMat || 'plaster' });
    else { undoS.pop(); addArea(poly(x, y, w, h)); }
  }
  draft = null; drag = null; changed();
}
svg.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = svg.getBoundingClientRect();
    const ns = Math.max(5, Math.min(600, pinch.s * d / pinch.d)), cx = pinch.c[0] - r.left, cy = pinch.c[1] - r.top;
    view.s = ns; view.tx = cx - (cx - pinch.tx) * ns / pinch.s + (c[0] - pinch.c[0]); view.ty = cy - (cy - pinch.ty) * ns / pinch.s + (c[1] - pinch.c[1]); render(); return;
  }
  const w = toW(e); cursor = w;
  document.dispatchEvent(new CustomEvent('plan:hover', { detail: { x: w[0], y: w[1] } }));
  if (drag && drag.pan) { if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 3) moved = true; view.tx = drag.tx + e.clientX - drag.x; view.ty = drag.ty + e.clientY - drag.y; render(); return; }
  if (drag && drag.sec) { const E2 = window.TuoiElev; if (E2) { const sp = snap(w, null, { noAlign: true }); E2.setDepth(E2.plane().axis === 'y' ? sp.p[1] : sp.p[0]); } render(); return; }
  if (drag && drag.band) { drag.band.b = w; render(); return; }
  if (drag && drag.pseg) { let d = (w[0] - drag.w0[0]) * drag.n[0] + (w[1] - drag.w0[1]) * drag.n[1]; if (opt.snap) d = Math.round(d / 0.05) * 0.05; segMove(drag.pseg, drag.i, drag.a0, drag.b0, drag.n, d); drag.d = d; moved = true; render(); const st = $('#cadStat'); if (st) st.textContent = `Kéo đoạn ống ${drag.i + 1}: ${fm(d, 2)} m · thả chuột rồi gõ số + Enter để dời chính xác`; return; }
  if (drag && drag.tag) { drag.tag.dx = +(drag.dx0 + (w[0] - drag.w0[0]) * view.s).toFixed(1); drag.tag.dy = +(drag.dy0 + (w[1] - drag.w0[1]) * view.s).toFixed(1); delete drag.tag.auto; moved = true; render(); return; }
  if (drag && drag.op) { const q = MT().project(drag.w.pts, w), op = drag.w.ops[drag.oi]; if (op) { op.at = +(opt.snap ? Math.round(q.s / 0.05) * 0.05 : q.s).toFixed(3); moved = true; } render(); status(); return; }
  if (drag && drag.free) { const l = draft.pts[draft.pts.length - 1]; if (Math.hypot(w[0] - l[0], w[1] - l[1]) * view.s > 4) draft.pts.push(w.slice()); render(); return; }
  if (drag && drag.vx) {
    if (sel.t === 'pipe' && drag.m) { const sp = snap(w, null, { ex: drag.m.ex }); snapR = sp; drag.m.apply([sp.p[0] - drag.base[0], sp.p[1] - drag.base[1], 0]); }
    else { const sp = snap(w); snapR = sp; if (sel.t === 'area') SH.setHandle(drag.o, drag.i, sp.p); else { drag.o.pts[drag.i][0] = sp.p[0]; drag.o.pts[drag.i][1] = sp.p[1]; } }
    moved = true; render(); return;
  }
  if (drag && drag.move) {
    const sp = snap(w, drag.base, { ex: drag.m.ex }); snapR = sp;
    const d = [sp.p[0] - drag.base[0], sp.p[1] - drag.base[1]];
    if (Math.hypot(d[0], d[1]) > 1e-6) moved = true;
    drag.d = d; drag.m.apply([d[0], d[1], 0]);
    render(); return;
  }
  if (mv) { const sp = snap(w, mv.base, { ex: mv.m.ex }); snapR = sp; mv.cur = sp.p; mv.m.apply([sp.p[0] - mv.base[0], sp.p[1] - mv.base[1], 0]); render(); status(); return; }
  if (tool === 'push') {
    if (pp0 && pp0.on) { let d = (w[0] - pp0.start[0]) * pp0.n[0] + (w[1] - pp0.start[1]) * pp0.n[1]; if (opt.snap) d = Math.round(d / opt.grid) * opt.grid; pp0.d = d; pushApply(pp0, d); moved = true; }
    else pp0 = pushEdge(w);
    render(); status(); return;
  }
  snapR = tool === 'select' || tool === 'pan' ? null : snap(w, draft && draft.pts && !['rect', 'ellipse', 'circle', 'ring', 'sector'].includes(draft.kind) ? draft.pts[draft.pts.length - 1] : draft && draft.kind === 'sector' ? null : null);
  render(); status();
});
svg.addEventListener('pointerup', e => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
  if (drag && drag.band) {
    const a = drag.band.a, b = drag.band.b, cross = b[0] < a[0];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) * view.s < 4) { if (!drag.add) { sel = null; multi = []; } drag = null; changed(true); return; }
    const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    const inB = p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
    const hit = pts => cross ? pts.some(inB) : pts.every(inB);
    const L = drag.add ? selList() : [];
    const add = (t, id) => { if (!L.some(x => x.t === t && x.id === id)) L.push({ t, id }); };
    if (opt.L.items) for (const it of doc.items) if (vis('item', it) && inB([it.x, it.y])) add('item', it.id);
    if (opt.L.plants) for (const c of doc.plants) if (vis('plant', c) && inB([c.x, c.y])) add('plant', c.id);
    if (opt.L.deco !== 0 && window.TuoiScene) for (const o of doc.deco) if (!o.lock && vis('deco', o) && hit(window.TuoiScene.corners(o))) add('deco', o.id);
    if (opt.L.pipes) for (const pp of doc.pipes) if (vis('pipe', pp) && hit(pp.pts)) add('pipe', pp.id);
    if (opt.L.walls) for (const wl of doc.walls) if (vis('wall', wl) && hit(wl.pts)) add('wall', wl.id);
    if (opt.L.areas) for (const ar of doc.areas) if (vis('area', ar) && hit(ar.pts)) add('area', ar.id);
    for (const n of doc.notes) if (inB([n.x, n.y])) add('note', n.id);
    sel = L.length ? Object.assign({}, L[L.length - 1]) : null; multi = L.slice(0, -1); drag = null; toProp();
    if (L.length > 1) toast(`Đã chọn ${L.length} đối tượng · ${cross ? 'chạm khung' : 'nằm trọn trong khung'}`);
    changed(true); return;
  }
  if (drag && drag.sec) { drag = null; render(); return; }
  if (drag && drag.op) { if (!moved) undoS.pop(); drag = null; changed(); return; }
  if (drag && drag.tag) { if (!moved) undoS.pop(); drag = null; changed(true); return; }
  if (drag && drag.pseg) { if (!moved) { undoS.pop(); drag = null; return; } segLast = { o: drag.pseg, i: drag.i, a0: drag.a0, b0: drag.b0, n: drag.n, sg: Math.sign(drag.d || 1), t: Date.now() }; lastOp = null; drag = null; changed(); toast('Gõ khoảng dời chính xác rồi Enter (vd 0.5)'); return; }
  if (drag && drag.free && draft) {
    const tol = Math.max(0.02, 3 / view.s), pts = SH.simplify(draft.pts, tol);
    if (pts.length >= 3 && N.polyArea(pts) > 0.01) { const ctrl = pts.length > 40 ? SH.simplify(pts, tol * 2) : pts; const shape = { t: 'spline', ctrl: ctrl.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)]) }; addArea(SH.gen(shape), shape); }
    draft = null; drag = null; changed(); return;
  }
  if (drag && drag.rect && draft) {
    const a = draft.pts[0], b = snapR ? snapR.p : a;
    // chưa kéo: chuyển sang kiểu nhấp – nhấp (gõ kích thước ở ô Kích thước)
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) * view.s < 6) { draft.click = true; drag = null; render(); status(); return; }
    completeDrag(b); return;
  }
  if (tool === 'push' && pp0 && pp0.on) {
    if (moved && Math.abs(pp0.d || 0) > 1e-9) { segLast = null; lastOp = { kind: 'push', before: pp0.before, P: { t: pp0.t, id: pp0.id, i: pp0.i, kind: pp0.kind, n: pp0.n, r0: pp0.r0 }, sign: Math.sign(pp0.d) || 1, dir: [0, 0, 0], L: Math.abs(pp0.d) }; changed(); }
    else undoS.pop();
    pp0 = null; moved = false; return;
  }
  if (drag && drag.desel && !moved) { sel = null; multi = []; changed(true); }
  else if (drag && (drag.move || drag.vx)) {
    if (moved) {
      const d = drag.move ? drag.d || [0, 0] : snapR ? [snapR.p[0] - (drag.base || snapR.p)[0], snapR.p[1] - (drag.base || snapR.p)[1]] : [0, 0], n = Math.hypot(d[0], d[1]);
      if (n > 1e-9) segLast = null; lastOp = { kind: 'move', before: drag.before, list: drag.list || [{ t: sel.t, id: sel.id }], vertex: drag.vx && sel.t === 'pipe' ? { pid: sel.id, vi: drag.i } : null, dir: [d[0] / n, d[1] / n, 0], L: n };
      // thả thiết bị lên ống: chèn điểm nối
      if (drag.move) for (const s0 of selList()) { const o = find(s0); if (s0.t === 'item' && o && HYDK.has(o.kind)) splitPipeAt([o.x, o.y, +o.z || 0]); }
      changed();
    } else undoS.pop();
  }
  drag = null; snapR = null;
});
svg.addEventListener('dblclick', e => { if (draft) { e.preventDefault(); finish(); } });
svg.addEventListener('contextmenu', e => e.preventDefault());
svg.addEventListener('wheel', e => {
  e.preventDefault();
  const r = svg.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, f = Math.exp(-e.deltaY * 0.0015), ns = Math.max(5, Math.min(600, view.s * f));
  view.tx = cx - (cx - view.tx) * ns / view.s; view.ty = cy - (cy - view.ty) * ns / view.s; view.s = ns; render();
}, { passive: false });
svg.addEventListener('pointerleave', () => { document.dispatchEvent(new CustomEvent('plan:hover', { detail: null })); });
function finish() {
  if (!draft || !draft.pts) return;
  const pts = draft.pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  if (draft.kind === 'wall' && pts.length >= 2) { snapshot(); doc.walls.push({ id: nid('w'), pts, t: opt.wallT, h: opt.wallH, z: lvlZ(), mat: opt.wallMat || 'plaster' }); }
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
    // đầu ống chạm giữa ống khác: chèn điểm (tê) vào ống đó
    for (const q of P) splitPipeAt(q);
    const p = { id: nid('l'), type: opt.pipe, pts: P }; const mk0 = { '0.02': 'floor', '-0.2': 'buried', '0.3': 'wallbase', '1': 'wall', '2.3': 'ceiling' }[String(opt.pz)]; if (mk0 && opt.L) { p.mount = mk0; if (mk0 !== 'ceiling') p.mountH = opt.pz; } doc.pipes.push(p); sel = { t: 'pipe', id: p.id }; multi = [];
  }
  draft = null; changed();
}
function status() {
  const t = { select: 'Chọn / di chuyển', pan: 'Kéo màn hình', wall: 'Tường (nhấp đúp để kết thúc)', room: 'Phòng chữ nhật (kéo)', area: 'Vùng tưới: ' + ({ poly: 'đa giác, nhấp đúp để kết thúc', rect: 'chữ nhật, kéo chéo', circle: 'tròn, kéo từ tâm ra', ring: 'vành khuyên, kéo từ tâm ra', sector: 'hình quạt, nhấp tâm → điểm đầu cung → điểm cuối cung', ellipse: 'elip, kéo khung bao', spline: 'đường cong trơn qua các điểm, nhấp đúp để khép', free: 'vẽ tay, giữ chuột và vẽ', strip: 'dải theo tuyến, nhấp đúp để kết thúc' }[opt.ashape] || '') + (opt.hole ? ' · đang khoét lỗ' : ''), plant: 'Đặt cây (nhấp lên bản vẽ)', move: mv ? 'Dời: nhấp điểm đến hoặc gõ khoảng cách' : 'Dời: nhấp điểm gốc trên đối tượng (Ctrl: nhân bản)', push: 'Kéo đẩy cạnh vùng/tường (gõ khoảng cách sau khi kéo)', pipe: 'Ống (nhấp đúp/Enter để kết thúc)', emitter: 'Đặt béc', device: 'Đặt thiết bị', dim: 'Đo kích thước', note: 'Ghi chú' }[tool];
  stat.textContent = `x ${fm(cursor[0], 2)} · y ${fm(cursor[1], 2)} m · ${t}${snapR && snapR.kind ? ' · bắt: ' + snapR.kind : ''}${opt.ortho ? ' · thẳng góc' : ''}`;
}

/* ---------- Thanh công cụ ---------- */
const TOOLS = [['select', 'Chọn', 'V'], ['pan', 'Kéo màn hình', 'H'], ['move', 'Dời', 'M'], ['push', 'Kéo đẩy', 'U'], ['wall', 'Tường', 'W'], ['room', 'Phòng', 'R'], ['open', 'Cửa', 'I'], ['area', 'Vùng tưới', 'A'], ['plant', 'Cây', 'C'], ['deco', 'Cảnh quan', 'L'], ['pipe', 'Ống', 'P'], ['emitter', 'Béc', 'E'], ['device', 'Thiết bị', 'D'], ['dim', 'Đo', 'K'], ['note', 'Ghi chú', 'T'], ['tag', 'Nhãn', 'N'], ['spread', 'Rải béc', 'B']];
function bar() {
  $('#cadTools').innerHTML = TOOLS.map(([k, t, h]) => `<button type="button" data-tool="${k}" aria-pressed="${tool === k}" title="${t}${h ? ' (' + h + ')' : ''}">${t}</button>`).join('');
  const ctx = $('#cadCtx');
  let h = '';
  if (tool === 'pipe') h = `<label>Loại ống <select id="cadPipe">${pipeOpts().map(g => `<optgroup label="${g.g}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.pipe ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Cách lắp <select id="cadMount">${[['0.02', 'Đặt sàn/đất'], ['-0.2', 'Âm đất 20 cm'], ['0.3', 'Chạy chân tường 30 cm'], ['1', 'Treo tường 1 m (kẹp ôm)'], ['2.3', 'Treo giàn/trần 2,3 m']].map(([v, t]) => `<option value="${v}"${+v === opt.pz ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="c"><input type="checkbox" id="cadHug"${opt.hug ? ' checked' : ''}> Bám sát mép tường</label><label class="c" title="Khi điểm trước và điểm sau đều nằm trên mép tường: ống tự đi vòng theo các góc tường"><input type="checkbox" id="cadHugRoute"${opt.hugRoute !== false ? ' checked' : ''}> Tự đi theo góc tường</label><label>cách <input id="cadHugOff" type="number" step="0.01" value="${opt.hugOff}" style="width:70px"> m</label>`;
  else if (tool === 'spread') h = `<label>Loại béc <select id="cadEm">${emOpts().map(g => `<optgroup label="${g.g}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.em ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><label class="c"><input type="checkbox" id="cadSpEnds"${opt.spEnds !== false ? ' checked' : ''}> Có béc ở 2 đầu đoạn</label><label>Lệch khỏi ống <input id="cadSpOff" type="number" step="0.05" value="${opt.spOff || 0}" style="width:64px"> m</label><label>Phía <select id="cadSpSide">${[['left', 'Trái'], ['right', 'Phải'], ['zig', 'So le']].map(([k, t]) => `<option value="${k}"${k === (opt.spSide || 'left') ? ' selected' : ''}>${t}</option>`).join('')}</select></label><span class="hint">Nhấp điểm đầu trên ống → nhấp điểm cuối (có thể qua nhiều đoạn, bắt về đỉnh ống) → gõ số béc, Enter: béc chia đều trong khoảng đã chọn.</span>`;
  else if (tool === 'emitter') h = `<label>Loại béc <select id="cadEm">${emOpts().map(g => `<optgroup label="${g.g}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.em ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><span class="hint">${esc(emHint(opt.em))}</span>`;
  else if (tool === 'device') h = `<label>Thiết bị <select id="cadDev">${DEV.map(([k, t]) => `<option value="${k}"${k === opt.dev ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${opt.dev === 'source' ? `<label>Loại nguồn <select id="cadSrc">${Object.entries(C.SOURCES).map(([k, x]) => `<option value="${k}"${k === opt.srcKind ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}<span class="hint">Đặt lên đường ống: tự chèn điểm nối vào ống, khi dời thiết bị ống đi theo.</span>`;
  else if (tool === 'tag') { const tt = opt.tagT || 'pipe', D = tagDef(tt); h = `<label>Nhãn cho <select id="cadTagT">${[['pipe', 'Ống'], ['plant', 'Cây'], ['item', 'Thiết bị, béc'], ['area', 'Vùng tưới']].map(([k, t]) => `<option value="${k}"${k === tt ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${TAGF[tt].map(([k, t]) => `<label class="c"><input type="checkbox" data-tagf="${tt}.${k}"${D[k] ? ' checked' : ''}> ${t}</label>`).join('')}<label>Vị trí <select id="cadTagPos">${TAGPOS.map(([k, t]) => `<option value="${k}"${k === (opt.tagPos || (tt === 'pipe' ? 'top' : 'right')) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${tt === 'pipe' ? `<label>Chữ <select id="cadTagOr">${TAGOR.map(([k, t]) => `<option value="${k}"${k === (opt.tagOr || 'along') ? ' selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<button type="button" data-pcmd="tagAll">Gắn cho tất cả ${{ pipe: 'ống', plant: 'cây', item: 'thiết bị', area: 'vùng' }[tt]}</button>${tt === 'pipe' ? '<button type="button" data-pcmd="tagAllSeg">Mỗi đoạn ống một nhãn</button>' : ''}${tt === 'plant' ? `<label class="c"><input type="checkbox" id="cadTagOne"${opt.tagOnePer ? ' checked' : ''}> Mỗi loại cây 1 nhãn</label>` : ''}${tt === 'item' ? `<label class="c"><input type="checkbox" id="cadTagEm"${opt.tagEm ? ' checked' : ''}> Cả béc</label>` : ''}<button type="button" data-pcmd="tagClear">Xóa nhãn tự gắn</button><span class="hint">Nhấp vào ống, cây, thiết bị hoặc vùng để gắn nhãn; kéo nhãn để dời; sửa nội dung, vị trí ở bảng thuộc tính.</span>`; }
  else if (tool === 'move') h = `<label class="c"><input type="checkbox" id="cadCopy"${opt.copy ? ' checked' : ''}> Nhân bản (hoặc giữ Ctrl)</label><label class="c"><input type="checkbox" id="cadFollow"${opt.follow ? ' checked' : ''}> Kéo theo ống, thiết bị nối</label><span class="hint">Nhấp điểm gốc → nhấp điểm đến (bắt điểm, theo trục X đỏ / Y xanh). Gõ khoảng cách rồi Enter; sau khi nhân bản gõ “x5” để rải 5 bản, “/5” để chia đều.</span>`;
  else if (tool === 'push') h = `<span class="hint">Kéo cạnh vùng tưới (đa giác, tròn, elip, dải) hoặc đoạn tường ra/vào. Thả chuột rồi gõ khoảng cách chính xác + Enter.</span>`;
  else if (tool === 'area') h = `<span class="chips" role="group" aria-label="Kiểu vẽ vùng">${ASHAPES.map(([k, t]) => `<button type="button" data-ashape="${k}" aria-pressed="${opt.ashape === k}">${t}</button>`).join('')}</span>` + (opt.ashape === 'strip' ? `<label>Rộng <input id="cadStripW" type="number" step="0.05" value="${opt.stripW}" style="width:70px"> m</label><label class="c"><input type="checkbox" id="cadStripS"${opt.stripSmooth ? ' checked' : ''}> Uốn cong</label>` : '') + `<label class="c" title="Chọn một vùng trước, hình vẽ tiếp theo sẽ khoét thành lỗ trong vùng đó"><input type="checkbox" id="cadHole"${opt.hole ? ' checked' : ''}> Khoét lỗ vào vùng đang chọn</label>`;
  else if (tool === 'plant') h = `<label>Cây <select id="cadPlant">${plantOpts().map(g => `<optgroup label="${esc(g.g)}">${g.o.map(([k, t]) => `<option value="${k}"${k === opt.plant ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Chậu <select id="cadPd"><option value="">Theo loại cây</option>${POT_SIZES.map(v => `<option value="${v}"${+opt.pd === v ? ' selected' : ''}>Ø${v} cm</option>`).join('')}</select></label><label class="c" title="Mỗi cây đặt xuống thành một vùng tưới riêng theo cỡ chậu, có béc gợi ý"><input type="checkbox" id="cadPZone"${opt.pzone ? ' checked' : ''}> Thành vùng tưới</label><button type="button" data-pcmd="peAll" title="Nhận từng cây trên bản vẽ, đặt béc hợp loại cây cho những cây chưa có béc">Béc tự động cho mọi cây</button><label class="c"><input type="checkbox" id="cadPePipe"${opt.pePipe ? ' checked' : ''}> kèm ống nhánh</label><button type="button" data-pcmd="pzAll">Mọi cây thành vùng tưới</button><span class="hint">${esc(plantHint(opt.plant))}</span>`;
  else if (tool === 'deco' && window.TuoiScene) { const SC = window.TuoiScene; h = `<label>Mẫu <select id="cadDeco">${SC.CATS.map(([c, n]) => `<optgroup label="${esc(n)}">${Object.values(SC.LIB).filter(x => x.cat === c).map(x => `<option value="${x.k}"${x.k === opt.deco ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Xoay <input id="cadDecoRot" type="number" step="15" value="${opt.decoRot || 0}" style="width:70px"> °</label><span class="hint">Nhấp để đặt; hoặc kéo mẫu từ thẻ <b>Cảnh quan</b> bên phải thả vào mặt bằng, mặt đứng. Chỉ để minh họa, không tính nước.</span>`; }
  else if (tool === 'open' && MT()) h = `<label>Loại <select id="cadOp">${Object.entries(MT().OPS).map(([k, t]) => `<option value="${k}"${k === (opt.opT || 'door') ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label>Rộng <input id="cadOpW" type="number" step="0.05" value="${opt.opW || MT().OP0[opt.opT || 'door'].w}" style="width:70px"> m</label><span class="hint">Nhấp lên tường để khoét ô cửa (bắt theo bước 5 cm). Kéo ô cửa bằng công cụ Chọn để dời dọc tường; sửa cao, bậu cửa trong bảng thuộc tính.</span>`;
  else if (tool === 'wall' || tool === 'room') h = `<label>Vật liệu <select id="cadWM">${MT() ? MT().options().map(([k, t]) => `<option value="${k}"${k === (opt.wallMat || 'plaster') ? ' selected' : ''}>${t}</option>`).join('') : ''}</select></label><label>Dày <input id="cadWT" type="number" step="0.01" value="${opt.wallT}" style="width:70px"> m</label><label>Cao <input id="cadWH" type="number" step="0.1" value="${opt.wallH}" style="width:70px"> m</label>`;
  else h = `<label class="c"><input type="checkbox" id="cadFollow"${opt.follow ? ' checked' : ''}> Kéo theo ống, thiết bị nối</label><span class="hint">Kéo khung để chọn nhiều (trái→phải: nằm trọn, phải→trái: chạm). Shift+nhấp thêm/bớt. Bấm điểm nối (dấu cam) để chọn co, tê, bịt.</span>`;
  ctx.innerHTML = h + `<label>Cao độ nền <input id="cadBase" type="number" step="0.1" value="${opt.base}" style="width:70px"> m</label>`;
}
const ASHAPES = [['plant', 'Chọn cây'], ['poly', 'Đa giác'], ['rect', 'Chữ nhật'], ['circle', 'Tròn'], ['sector', 'Quạt'], ['ring', 'Vành khuyên'], ['ellipse', 'Elip'], ['spline', 'Đường cong'], ['free', 'Vẽ tay'], ['strip', 'Dải theo tuyến']];
const plantHint = k => { const p = PL.PLANTS[k]; return p ? `tán Ø${fm(p.d, 2)} m · cao ${fm(p.h, 1)} m · ${fm(p.need, p.need < 1 ? 2 : 1)} L/ngày${p.note ? ' · ' + p.note : ''}` : ''; };
const emHint = k => { const e = C.EMITTERS[k]; return e ? `${C.PATTERNS[e.pat]}${e.r ? ', R ' + fm(e.r, 1) + ' m' : ''} · hợp: ${e.plants.slice(0, 3).join(', ')}${e.note ? ` · ${e.src || 'ghi chú'}: ${e.note}` : ''}` : ''; };
function setTool(t) { spr = null; if (draft) finish(); if (mv) { restore(undoS.pop()); mv = null; } pp0 = null; tool = t; draft = null; bar(); render(); status(); document.dispatchEvent(new CustomEvent('plan:tool', { detail: t })); }
document.querySelector('#tab-thiet-ke').addEventListener('click', e => {
  const b = e.target.closest('[data-tool]'); if (b) { if (b.dataset.tool !== 'area') opt.hole = false; setTool(b.dataset.tool); return; }
  const as = e.target.closest('[data-ashape]'); if (as) { draft = null; opt.ashape = as.dataset.ashape; bar(); render(); status(); return; }
  const c = e.target.closest('[data-pcmd]'); if (!c) return;
  const k = c.dataset.pcmd;
  if (k === 'undo' && undoS.length) { redoS.push(JSON.stringify(doc)); restore(undoS.pop()); }
  if (k === 'redo' && redoS.length) { undoS.push(JSON.stringify(doc)); restore(redoS.pop()); }
  if (k === 'fit') fit();
  if (k === 'tagAll' || k === 'tagAllSeg') { snapshot(); const tt = opt.tagT || 'pipe', n = tagAll(tt, k === 'tagAllSeg'); toast(`Đã gắn ${n} nhãn`); changed(); }
  if (k === 'peAll') { snapshot(); const r = plantAutoEm(doc.plants.filter(c => vis('plant', c)), opt.pePipe); toast(r.n ? `Đã nhận ${r.pl} cây, đặt ${r.n} béc theo loại cây${r.pipes ? ` · ${r.pipes} ống nhánh` : ''}` : 'Mọi cây đã có béc'); changed(); }
  if (k === 'pzAll') { snapshot(); let n = 0; for (const c of doc.plants) if (vis('plant', c) && !(c.zone && doc.areas.some(a => a.id === c.zone))) { plantZone(c); n++; } toast(`Đã tạo ${n} vùng tưới theo cây/chậu`); changed(); }
  if (k === 'tagClear') { snapshot(); const n0 = doc.tags.length; doc.tags = doc.tags.filter(tg => !tg.auto); toast(`Đã xóa ${n0 - doc.tags.length} nhãn tự gắn (nhãn đã sửa tay được giữ)`); changed(); }
  if (k === 'house') houseDlg();
  if (k === 'plen' || k === 'wdim' || k === 'flow') { opt.L[k] = opt.L[k] ? 0 : 1; c.setAttribute('aria-pressed', !!opt.L[k]); if (k === 'flow') flowLegend(); render(); if (k === 'flow') document.dispatchEvent(new CustomEvent('plan:flow')); }
  if (k === 'zin' || k === 'zout') { const W = svg.clientWidth / 2, H = svg.clientHeight / 2, f = k === 'zin' ? 1.3 : 1 / 1.3; view.tx = W - (W - view.tx) * f; view.ty = H - (H - view.ty) * f; view.s *= f; render(); }
  if (k === 'clear') { snapshot(); doc = norm({ name: 'Bản vẽ mới', maxLink: 3 }); opt.lvlId = ''; sel = null; changed(); fit(); }
  if (k === 'copy') { const j = JSON.stringify(doc); try { navigator.clipboard.writeText(j).then(() => toast('Đã sao chép bản vẽ (JSON)'), () => toast('Không sao chép được')); } catch (er) { toast('Không sao chép được'); } }
  if (k === 'paste') { const t = $('#cadImp'); t.hidden = !t.hidden; }
  if (k === 'load') { try { const d = JSON.parse($('#cadImpTxt').value); if (!Array.isArray(d.pipes)) throw 0; snapshot(); doc = norm(d); opt.lvlId = ''; sel = null; $('#cadImp').hidden = true; changed(); fit(); toast('Đã nạp bản vẽ'); } catch (er) { toast('JSON bản vẽ không hợp lệ'); } }
});
document.querySelector('#tab-thiet-ke').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cadPipe') opt.pipe = t.value;
  if (t.id === 'cadMount') opt.pz = +t.value;
  if (t.id === 'cadHug') opt.hug = t.checked;
  if (t.id === 'cadHugRoute') opt.hugRoute = t.checked;
  if (t.id === 'cadSpEnds') opt.spEnds = t.checked;
  if (t.id === 'cadSpOff') opt.spOff = +t.value || 0;
  if (t.id === 'cadSpSide') opt.spSide = t.value;
  if (t.id === 'cadPePipe') opt.pePipe = t.checked;
  if (t.id === 'cadTagT') { opt.tagT = t.value; delete opt.tagPos; delete opt.tagOr; bar(); }
  if (t.id === 'cadTagPos') opt.tagPos = t.value;
  if (t.id === 'cadTagOr') opt.tagOr = t.value;
  if (t.id === 'cadTagOne') opt.tagOnePer = t.checked;
  if (t.id === 'cadTagEm') opt.tagEm = t.checked;
  if (t.dataset && t.dataset.tagf) { const [tt, f] = t.dataset.tagf.split('.'), D = tagDef(tt); if (t.checked) D[f] = 1; else delete D[f]; }
  if (t.id === 'cadHugOff') opt.hugOff = +t.value || 0;
  if (t.id === 'cadEm') { opt.em = t.value; bar(); }
  if (t.id === 'cadDev') { opt.dev = t.value; bar(); }
  if (t.id === 'cadSrc') opt.srcKind = t.value;
  if (t.id === 'cadDeco') opt.deco = t.value;
  if (t.id === 'cadWM') opt.wallMat = t.value;
  if (t.id === 'cadOp') { opt.opT = t.value; opt.opW = MT().OP0[t.value].w; bar(); }
  if (t.id === 'cadOpW') opt.opW = +t.value || null;
  if (t.id === 'cadDecoRot') opt.decoRot = +t.value || 0;
  if (t.id === 'cadCopy') opt.copy = t.checked;
  if (t.id === 'cadFollow') opt.follow = t.checked;
  if (t.id === 'cadPlant') { opt.plant = t.value; bar(); }
  if (t.id === 'cadPd') { opt.pd = +t.value || 0; }
  if (t.id === 'cadPZone') { opt.pzone = t.checked; }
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
  if (t.id === 'cadSample' && SAMPLES[t.value] && window.TuoiProject) { const k = t.value; t.value = ''; window.TuoiProject.create('', k); return; }
  if (t.id === 'cadSample') { const s = SAMPLES[t.value]; if (s) { snapshot(); doc = norm(s.make()); sel = null; opt.zone = 'all'; opt.lvlId = ''; opt.base = 0; bar(); changed(); fit(); toast('Đã mở mẫu: ' + s.name); } t.value = ''; }
  if (t.dataset.layer) { opt.L[t.dataset.layer] = t.checked ? 1 : 0; render(); }
});
/* ---------- Ô kích thước (gõ số khi đang vẽ/dời, như SketchUp) ---------- */
const vcb = $('#vcbIn');
function applyVCB(t0) {
  const t = String(t0 || '').trim().toLowerCase();
  if (!t) return false;
  const ar = t.match(/^(?:[x*]\s*(\d+)|(\d+)\s*[x*])$/), dv = t.match(/^\/\s*(\d+)$/);
  if ((ar || dv) && lastOp && lastOp.kind === 'copy') {
    const n = +(ar ? ar[1] || ar[2] : dv[1]);
    if (n >= 1 && n <= 200) { redoOp(dv ? lastOp.L / n : lastOp.L, n); toast(dv ? `Chia đều ${n} bản trong ${fm(lastOp.L * n, 2)} m` : `Đã rải ${n} bản, mỗi bản cách ${fm(lastOp.L, 2)} m`); return true; }
  }
  const nums = t.replace(/,/g, '.').split(/[;x*]/).map(v => parseFloat(v)).filter(v => Number.isFinite(v));
  if (!nums.length) return false;
  if (mv) { endMoveTool(Math.abs(nums[0])); toast(`Đã dời ${fm(Math.abs(nums[0]), 2)} m`); return true; }
  const cur = snapR ? snapR.p : cursor;
  if (draft && draft.pts && draft.pts.length) {
    const k = draft.kind, a = draft.pts[0];
    if (k === 'rect' || k === 'ellipse') { const w = Math.abs(nums[0]), h = Math.abs(nums[1] != null ? nums[1] : nums[0]); completeDrag([a[0] + (cur[0] >= a[0] ? w : -w), a[1] + (cur[1] >= a[1] ? h : -h)]); return true; }
    if (k === 'circle' || k === 'ring') { completeDrag([a[0] + Math.abs(nums[0]), a[1]]); return true; }
    if (k === 'sector') {
      if (draft.pts.length === 1) { const u = Math.atan2(cur[1] - a[1], cur[0] - a[0]) || 0; draft.pts.push([+(a[0] + Math.cos(u) * nums[0]).toFixed(3), +(a[1] + Math.sin(u) * nums[0]).toFixed(3)]); render(); return true; }
      const r = Math.hypot(draft.pts[1][0] - a[0], draft.pts[1][1] - a[1]), a0 = Math.atan2(draft.pts[1][1] - a[1], draft.pts[1][0] - a[0]) + nums[0] * Math.PI / 180;
      const pv = draftShape([a[0] + Math.cos(a0) * r, a[1] + Math.sin(a0) * r]); if (pv) addArea(pv.pts, pv.shape); draft = null; changed(); return true;
    }
    const last = draft.pts[draft.pts.length - 1];
    let p;
    if (nums.length >= 2) p = [last[0] + nums[0], last[1] + nums[1]];
    else { let dx = cur[0] - last[0], dy = cur[1] - last[1], L = Math.hypot(dx, dy); if (L < 1e-9) { dx = 1; dy = 0; L = 1; } p = [last[0] + dx / L * nums[0], last[1] + dy / L * nums[0]]; }
    p = [+p[0].toFixed(3), +p[1].toFixed(3)];
    if (k === 'dim') { snapshot(); newDim(draft.pts[0], p); draft = null; changed(); return true; }
    addDraftPt({ p }); return true;
  }
  if (segLast && Date.now() - segLast.t < 60000 && doc.pipes.includes(segLast.o)) { snapshot(); const d = nums[0] * segLast.sg; segMove(segLast.o, segLast.i, segLast.a0, segLast.b0, segLast.n, d); segLast.t = Date.now(); toast(`Đoạn ống ${segLast.i + 1} dời song song ${fm(Math.abs(d), 2)} m`); changed(); return true; }
  if (lastOp) { const L = Math.abs(nums[0]); redoOp(L); toast(`${{ move: 'Dời', copy: 'Nhân bản', push: 'Kéo đẩy' }[lastOp.kind]} chính xác ${fm(L, 2)} m`); return true; }
  toast('Gõ kích thước khi đang vẽ, đang dời, hoặc ngay sau khi kéo/dời/kéo đẩy');
  return false;
}
if (vcb) vcb.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); const v = vcb.value; vcb.value = ''; vcb.blur(); const D = window.TuoiDesign; if (D && D.active === 'elev' && window.TuoiElev && window.TuoiElev.vcb) window.TuoiElev.vcb(v); else applyVCB(v); }
  else if (e.key === 'Escape') { vcb.value = ''; vcb.blur(); }
});
const designOn = () => { const t = document.querySelector('#tab-thiet-ke'); return t && t.classList.contains('on'); };
document.addEventListener('keydown', e => {
  if (!designOn()) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'SELECT' || tg.tagName === 'TEXTAREA')) return;
  if (e.key === 'Control' || e.key === 'Meta') ctrl = true;
  if (!e.ctrlKey && !e.metaKey && !e.altKey && vcb && (/^[0-9.,;\-\/]$/.test(e.key) || (/^[x*]$/.test(e.key.toLowerCase()) && lastOp && lastOp.kind === 'copy'))) { vcb.focus(); vcb.value += e.key; e.preventDefault(); return; }
  const D = window.TuoiDesign; if (D && D.active === 'elev' && window.TuoiElev && window.TuoiElev.key && window.TuoiElev.key(e)) return;
  if (e.key === 'Shift') shift = true;
  if (e.key === ' ') { space = true; e.preventDefault(); return; }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); document.querySelector(e.shiftKey ? '[data-pcmd="redo"]' : '[data-pcmd="undo"]').click(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); document.querySelector('[data-pcmd="redo"]').click(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const map = { v: 'select', h: 'pan', m: 'move', u: 'push', w: 'wall', r: 'room', a: 'area', c: 'plant', p: 'pipe', e: 'emitter', d: 'device', k: 'dim', t: 'note', i: 'open', l: 'deco', n: 'tag', b: 'spread' };
  if (map[k]) { setTool(map[k]); e.preventDefault(); }
  else if (e.key === 'Escape') { if (mv) { restore(undoS.pop()); mv = null; toast('Đã hủy dời'); } else if (draft && draft.pts && draft.pts.length > 1 && !['rect', 'ellipse', 'circle', 'ring', 'dim', 'sector'].includes(draft.kind)) finish(); else { draft = null; sel = null; multi = []; pp0 = null; opt.hole = false; if (tool === 'area') bar(); changed(true); } }
  else if (e.key === 'Enter') finish();
  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); del(); }
  else if (k === 'g') { opt.snap = !opt.snap; $('#cadSnap').checked = opt.snap; toast('Bắt điểm: ' + (opt.snap ? 'bật' : 'tắt')); }
  else if (k === 'o') { opt.ortho = !opt.ortho; $('#cadOrtho').checked = opt.ortho; toast('Thẳng góc: ' + (opt.ortho ? 'bật' : 'tắt')); }
  else if (k === 'f') fit();
});
document.addEventListener('lib:change', () => { bar(); calc(); });
document.addEventListener('keyup', e => { if (e.key === 'Shift') shift = false; if (e.key === ' ') space = false; if (e.key === 'Control' || e.key === 'Meta') ctrl = false; });

function toast(m) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

$('#cadSample').innerHTML = '<option value="">Dự án mới từ mẫu…</option>' + Object.entries(SAMPLES).map(([k, s]) => `<option value="${k}">${esc(s.name)}</option>`).join('');
const roP = new ResizeObserver(() => { if (!svg.clientWidth) return; if (!roP.done) { roP.done = 1; fit(); } else render(); }); roP.observe(svg);
bar(); calc();
window.addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch (e) {} });
svg.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('text/tuoi-deco')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
svg.addEventListener('drop', e => { const k = e.dataTransfer.getData('text/tuoi-deco'); if (!k) return; e.preventDefault(); const w = toW(e), sp = opt.snap ? snap(w) : { p: w }; placeDeco(k, sp.p[0], sp.p[1], +opt.base || 0); });
// ---------- Dựng nhanh công trình (nhà phố, biệt thự, chung cư) ----------
function houseDlg() {
  const HS = window.TuoiHouse, M2 = MT(); if (!HS || !M2) return;
  let dl = $('#hsDlg');
  if (!dl) { dl = document.createElement('dialog'); dl.className = 'edlg'; dl.id = 'hsDlg'; document.body.appendChild(dl); }
  const ty = dl.dataset.ty || 'pho', D0 = HS.DEF[ty];
  const N = (id, l, v, u, st) => `<label class="f"><span>${l}</span><input id="hs_${id}" type="number" step="${st || 0.1}" value="${v}">${u ? `<small>${u}</small>` : ''}</label>`;
  const MS = (id, l, v) => `<label class="f"><span>${l}</span><select id="hs_${id}">${M2.options().map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  dl.innerHTML = `<h3>Dựng nhanh công trình</h3><p class="hint">Sinh tường có vật liệu thật, cửa đi, cửa sổ, ban công, hộp kỹ thuật mỗi tầng, mái, sân vườn và các vùng tưới gợi ý. Sau đó vẫn sửa từng tường, ô cửa như bình thường.</p>
  <div class="chips" role="group" aria-label="Loại công trình">${Object.entries(HS.TYPES).map(([k, t]) => `<button type="button" data-hst="${k}" aria-pressed="${k === ty}">${t}</button>`).join('')}</div>
  <div class="g">${N('W', 'Mặt tiền (rộng)', D0.W, 'm')}${N('D', 'Chiều sâu nhà', D0.D, 'm')}${N('n', 'Số tầng (không kể mái)', D0.n, '', 1)}${N('f1', 'Cao tầng trệt', D0.f1, 'm')}${N('fh', 'Cao các lầu', D0.fh, 'm')}${N('balc', 'Ban công đua ra', D0.balc, 'm')}${N('yard', 'Sân trước', D0.yard, 'm')}${ty === 'cc' ? N('units', 'Số căn mỗi dãy', D0.units, '', 1) : ''}
  ${MS('outer', 'Tường ngoài', D0.outer)}${MS('base', 'Tầng trệt / tường rào', D0.base || D0.outer)}${MS('inner', 'Tường ngăn trong', D0.inner)}
  <label class="f"><span>Mái</span><select id="hs_roof">${[['flat', 'Mái bằng, sân thượng'], ['hip', 'Mái thái 4 mái'], ['gable', 'Mái ngói 2 mái']].map(([k, t]) => `<option value="${k}"${k === D0.roof ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="f"><span>Đưa vào</span><select id="hs_mode"><option value="new">Dự án mới</option><option value="replace">Thay bản vẽ hiện tại</option><option value="add">Thêm vào bản vẽ hiện tại</option></select></label>
  <label class="c"><input type="checkbox" id="hs_planters"${D0.planters ? ' checked' : ''}> Bồn cây, vùng tưới gợi ý</label><label class="c"><input type="checkbox" id="hs_street"${D0.street ? ' checked' : ''}> Vỉa hè, đường phía trước</label></div>
  <div class="btns"><button type="button" class="pri" data-hs="go">Dựng công trình</button><button type="button" data-hs="x">Đóng</button></div>`;
  if (!dl.open) dl.showModal();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-hst],[data-hs]'); if (!t || !t.closest('#hsDlg')) return;
  const dl = $('#hsDlg');
  if (t.dataset.hst) { dl.dataset.ty = t.dataset.hst; houseDlg(); return; }
  if (t.dataset.hs === 'x') { dl.close(); return; }
  const v = id => { const el = $('#hs_' + id); return !el ? undefined : el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value; };
  const ty = dl.dataset.ty || 'pho', o = {}; for (const k of ['W', 'D', 'n', 'f1', 'fh', 'balc', 'yard', 'units', 'outer', 'base', 'inner', 'roof', 'planters', 'street']) { const x = v(k); if (x !== undefined && x !== '') o[k] = x; }
  const mode = v('mode'), B = window.TuoiHouse.make(ty, o);
  if (mode === 'new' && window.TuoiProject) window.TuoiProject.create(B.name, 'blank');
  snapshot();
  if (mode === 'replace') doc = norm({ name: B.name, maxLink: doc.maxLink == null ? 3 : doc.maxLink });
  if (mode !== 'add' || !doc.name) doc.name = B.name;
  for (const l of B.levels) if (!doc.levels.some(x => Math.abs(x.z - l.z) < 0.05)) doc.levels.push(l);
  for (const k of ['walls', 'deco', 'areas', 'notes', 'plants', 'dims']) doc[k].push(...B[k]);
  // vùng gắn tầng: dùng id tầng đã có cùng cao độ
  for (const a of B.areas) if (a.lv && !doc.levels.some(x => x.id === a.lv)) { const lz = B.levels.find(x => x.id === a.lv), m = lz && doc.levels.find(x => Math.abs(x.z - lz.z) < 0.05); if (m) a.lv = m.id; else delete a.lv; }
  dl.close(); opt.lvlId = ''; sel = null; multi = []; renderLvlSel(); changed(); fit();
  toast(`Đã dựng ${B.name}: ${B.walls.length} tường, ${B.walls.reduce((a, w) => a + (w.ops || []).length, 0)} ô cửa, ${B.areas.length} vùng tưới gợi ý`);
});
window.TuoiPlan = { drawExport: V => render(V), inShaft, MOUNT, flowSegs, flowSVG, pcol, flowLegend, bounds, pipeCol, pipeW, fitSVG, matOf, MAT, icon: (k, it) => (ICON[k] || (() => ''))(it || {}), ST, get BOM() { return BOM; }, get FITS() { return FITS; }, get layers() { return opt.L; }, get zone() { return opt.zone; },
  get doc() { return doc; }, get G() { return G; }, get R() { return R; }, get IRR() { return IRR; }, solve: active => G ? N.solve(G, active) : null, fit, useEmitter: k => { opt.em = k; setTool('emitter'); toast('Bấm lên bản vẽ để đặt béc; bắt điểm vào ống để nối'); }, openSample: k => { const s = SAMPLES[k]; if (s) { doc = norm(s.make()); sel = null; opt.lvlId = ''; changed(); fit(); } },
  get PW() { return PW; }, get view() { return view; }, nid, levels, vis,
  edit(fn, o) { snapshot(); fn(doc); if (o && o.sel) sel = o.sel; changed(o && o.noCalc); },
  commit(noCalc) { changed(noCalc); },
  loadDoc(d) { undoS.length = 0; redoS.length = 0; doc = norm(d); sel = null; multi = []; opt.lvlId = ''; opt.base = 0; opt.zone = 'all'; bar(); changed(); fit(); },
  samples: () => Object.entries(SAMPLES).map(([k, s]) => ({ k, name: s.name })), makeSample: k => SAMPLES[k] ? SAMPLES[k].make() : null,
  setDoc(d, msg) { snapshot(); doc = norm(d); sel = null; opt.lvlId = ''; opt.base = 0; opt.zone = 'all'; bar(); changed(); fit(); if (msg) toast(msg); },
  plant: PLANT, select(t, id) { sel = t ? { t, id } : null; multi = []; toProp(); changed(true); }, toast,
  get sideTab() { return sideTab; }, set sideTab(k) { sideTab = k; renderSide(); },
  get sel() { return sel; }, get multi() { return multi; }, selList, isSel: (t, id) => selList().some(x => x.t === t && x.id === id),
  setSel(list, add) { const L = add ? selList() : []; for (const x of list) if (!L.some(y => y.t === x.t && y.id === x.id)) L.push(x); sel = L.length ? Object.assign({}, L[L.length - 1]) : null; multi = L.slice(0, -1); toProp(); changed(true); },
  get tool() { return tool; }, setTool, get opt() { return opt; }, snapshot, undoPop() { undoS.pop(); }, get undoTop() { return undoS[undoS.length - 1]; }, restore,
  splitPipeAt, mover, placeAt, placeDeco, syncMem, syncAreas, find, listOf, copyObjs, render, renderSide, changed, applyVCB, redoOp,
  setLastOp(o) { lastOp = o; }, get lastOp() { return lastOp; },
  addPipe(P, type, label) { for (const q of P) splitPipeAt(q); const p = { id: nid('l'), type: type || opt.pipe, pts: P.map(q => [+q[0].toFixed(3), +q[1].toFixed(3), +(+q[2] || 0).toFixed(3)]) }; if (label) p.label = label; doc.pipes.push(p); sel = { t: 'pipe', id: p.id }; multi = []; return p; },
  set hover(h) { hoverX = h; render(); }, get view() { return view; }, get svg() { return svg; } };
}
