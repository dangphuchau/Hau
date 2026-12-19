/* Xuất hồ sơ: bản vẽ vector SVG khổ A3, PDF, Word (.docx), Excel (.xlsx), CSV */
(function () {
const M = window.TuoiModel, C = window.TuoiCatalog, BAR = M.BAR;
const $ = s => document.querySelector(s);
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const xml = s => esc(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const MM = 96 / 25.4, PW = 420 * MM, PH = 297 * MM;   // A3 ngang, đơn vị px 96 dpi
const SCALES = [20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000];
const FONT = "'Be Vietnam Pro', Arial, Helvetica, sans-serif", PDFFONT = 'BeVietnamPro';
// phông bản vẽ: [tên hiển thị, họ phông CSS, tên tệp, hệ số bề rộng chữ so với Be Vietnam Pro]
const FONTS = {
  bvp: ['Be Vietnam Pro', 'Be Vietnam Pro', 'BeVietnamPro', 1],
  inter: ['Inter', 'Inter', 'Inter', 1.02],
  montserrat: ['Montserrat', 'Montserrat', 'Montserrat', 1.12],
  manrope: ['Manrope', 'Manrope', 'Manrope', 1.03],
  jakarta: ['Plus Jakarta Sans', 'Plus Jakarta Sans', 'PlusJakartaSans', 1.01],
  lexend: ['Lexend', 'Lexend', 'Lexend', 1.1],
  arimo: ['Arimo (thay Helvetica, Arial)', 'Arimo', 'Arimo', 0.94],
  roboto: ['Roboto', 'Roboto', 'Roboto', 0.96],
  tomorrow: ['Tomorrow (kiểu kỹ thuật số)', 'Tomorrow', 'Tomorrow', 1.08]
};
const ffKey = k => (FONTS[k] ? k : 'bvp');
const ffCSS = k => `'${FONTS[ffKey(k)][1]}', 'Be Vietnam Pro', Arial, Helvetica, sans-serif`;
const ffPDF = k => (ffKey(k) === 'bvp' ? PDFFONT : 'F' + FONTS[ffKey(k)][2]);
let FW = 1;   // hệ số bề rộng của phông đang dựng tờ
const PAL = { '--bg': '#ffffff', '--ink': '#0f1d28', '--mut': '#526472', '--line': '#d4dee5', '--card': '#f0f5f8', '--blue': '#0a62b5', '--leaf': '#1d7a38', '--acc': '#d4541b', '--warn': '#a3500a', '--bad': '#bf2219', '--field': '#ffffff', '--deep': '#083554' };
const CDN = 'https://cdn.jsdelivr.net/npm/';
const LIBS = {
  zip: [CDN + 'jszip@3.10.1/dist/jszip.min.js', () => window.JSZip],
  pdf: [CDN + 'jspdf@2.5.2/dist/jspdf.umd.min.js', () => window.jspdf],
  table: [CDN + 'jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js', () => window.jspdf && window.jspdf.jsPDF.API.autoTable],
  svg: [CDN + 'svg2pdf.js@2.2.4/dist/svg2pdf.umd.min.js', () => window.svg2pdf]
};
const loading = {};
function lib(k) {
  const [src, ok] = LIBS[k];
  if (ok()) return Promise.resolve(ok());
  return loading[k] = loading[k] || new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = () => ok() ? res(ok()) : rej(new Error('Không nạp được ' + k));
    s.onerror = () => { delete loading[k]; rej(new Error('Không tải được thư viện xuất tệp (' + k + '). Kiểm tra kết nối mạng.')); };
    document.head.appendChild(s);
  });
}
function toast(m, long) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), long ? 5000 : 2600); }

/* ---------- Lưu tệp ---------- */
const MIME = { svg: 'image/svg+xml', pdf: 'application/pdf', png: 'image/png', json: 'application/json', csv: 'text/csv;charset=utf-8',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
let dlP = null;
const dl = () => dlP || (dlP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null));
async function save(name, data) {
  const ext = name.split('.').pop(), mime = MIME[ext] || 'application/octet-stream';
  const d = await dl();
  if (d) {
    try { await d.save({ filename: name, data }); return true; }
    catch (e) { console.warn('downloads', e); throw new Error('tệp chưa được lưu (đã hủy hoặc bị chặn)'); }
  }
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  return true;
}
const slug = s => String(s || 'he-thong-tuoi').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 50) || 'he-thong-tuoi';

/* ---------- Phông chữ ---------- */
const fontCache = {};
function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function font(w, file) {
  const k = (file || 'BeVietnamPro') + '-' + w;
  if (fontCache[k]) return fontCache[k];
  const r = await fetch(`fonts/${k}.ttf`); if (!r.ok) throw new Error('Không đọc được phông chữ ' + k);
  return fontCache[k] = b64(await r.arrayBuffer());
}
// @font-face nhúng (base64) cho ảnh PNG, tệp SVG tự chứa phông
async function fontCSS(ffs) {
  let css = '';
  for (const k of [...new Set(['bvp'].concat(ffs || []).map(ffKey))]) { const [, fam, file] = FONTS[k]; for (const [w, n] of [[400, 'Regular'], [700, 'Bold']]) css += `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/ttf;base64,${await font(n, file)})}`; }
  return css;
}
async function svgFont(el, ff) {
  const c = el.cloneNode(true);
  try { const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = await fontCSS([ff]); c.insertBefore(st, c.firstChild); } catch (e) {}
  return ser(c);
}

/* ---------- Thông tin công trình ---------- */
const P = () => window.TuoiPlan;
function project() {
  const el = $('#exName'), d = P().doc;
  return (el && el.value.trim()) || d.name || 'Hệ thống tưới tự động';
}
const today = () => new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
function pipeLengths() {
  const G = P().G, m = new Map(); if (!G) return [];
  for (const e of G.edges) if (!e.direct) m.set(e.type, (m.get(e.type) || 0) + e.L);
  return [...m].map(([t, L]) => ({ t, L, p: C.PIPES[t] || C.PIPES.pe16 })).sort((a, b) => b.p.od - a.p.od);
}
function emitterGroups() {
  const { doc, R } = P(), m = new Map();
  for (const it of doc.items) if (it.kind === 'emitter') {
    const g = m.get(it.em) || { k: it.em, sp: C.EMITTERS[it.em] || { name: 'Béc tùy chỉnh', pat: 'spray' }, n: 0, q: 0, on: 0, Pmin: Infinity, Pmax: 0, ok: 0, r: 0 };
    g.n++;
    const r = R && R.ok ? R.emitters.find(e => e.id === it.id) : null;
    if (r && r.st !== 'off') { g.on++; g.q += r.q; g.Pmin = Math.min(g.Pmin, r.Pe); g.Pmax = Math.max(g.Pmax, r.Pe); if (r.st === 'ok') g.ok++; g.r = Math.max(g.r, r.r || 0); }
    m.set(it.em, g);
  }
  return [...m.values()];
}
const DEVN = { source: 'Nguồn nước', pump: 'Máy bơm', filter: 'Bộ lọc', valve: 'Van điện từ', ball: 'Van khóa tay', check: 'Van một chiều', prv: 'Van giảm áp', gauge: 'Đồng hồ áp', meter: 'Đồng hồ nước', venturi: 'Bộ châm phân', psw: 'Rơ-le áp', tankP: 'Bình tích áp', air: 'Van xả khí', float: 'Phao chống cạn', timer: 'Bộ hẹn giờ', sensor: 'Cảm biến' };
function devices() {
  const m = new Map();
  for (const it of P().doc.items) if (it.kind !== 'emitter') { const x = m.get(it.kind) || { kind: it.kind, it, n: 0 }; x.n++; m.set(it.kind, x); }
  return [...m.values()];
}
function summary() {
  const { doc, G, R, IRR, BOM } = P(), rows = [];
  const src = doc.items.find(i => i.kind === 'source'), tm = doc.items.find(i => i.kind === 'timer'), pu = doc.items.find(i => i.kind === 'pump');
  rows.push(['Công trình', project()]);
  rows.push(['Ngày lập', today()]);
  if (src) rows.push(['Nguồn nước', src.src === 'tap' ? `Nước máy ${fm(+src.bar || 2, 1)} bar` : src.src === 'well' ? `Giếng khoan sâu ${fm(+src.depth || 5, 1)} m` : `${src.src === 'roof' ? 'Bồn trên mái' : 'Bồn/bể chứa'}, cột nước ${fm(+src.water || 1, 1)} m, đáy bồn cao ${fm(+src.z || 0, 1)} m`]);
  if (pu) { const p = C.PUMPS[pu.pump]; rows.push(['Máy bơm', p ? `${p.name} (Hmax ${p.hmax} m, Qmax ${p.qmax} L/ph, ${p.w} W)` : 'Bơm tùy chỉnh']); }
  if (tm) { const t = C.TIMERS[tm.timer]; if (t) rows.push(['Bộ hẹn giờ', `${t.brand} – ${t.name}`]); }
  if (G) rows.push(['Số khu tưới', String(G.zones.length || 1)]);
  rows.push(['Khu đang tính', P().zone === 'all' ? 'Tất cả khu cùng lúc' : 'Khu ' + P().zone]);
  if (R && R.ok) {
    const on = R.emitters.filter(e => e.st !== 'off');
    rows.push(['Tổng lưu lượng', `${fm(R.Q / 60, 2)} L/phút (${fm(R.Q / 1000, 2)} m³/h)`]);
    rows.push([`Áp tại ${R.src.pump ? 'đầu đẩy bơm' : 'nguồn'}`, `${fm(R.Hroot / BAR, 2)} bar (${fm(R.Hroot, 1)} m cột nước)`]);
    if (on.length) rows.push(['Áp tại béc', `${fm(Math.min(...on.map(e => e.Pe)) / BAR, 2)} – ${fm(Math.max(...on.map(e => e.Pe)) / BAR, 2)} bar`]);
    rows.push(['Béc đủ áp', `${on.filter(e => e.st === 'ok').length}/${on.length}`]);
  }
  if (IRR && IRR.minutes) rows.push(['Thời gian tưới đề xuất', `${fm(IRR.minutes, 0)} phút/ngày`]);
  for (const x of pipeLengths()) rows.push(['Chiều dài ' + x.p.name.replace(/^Ống |^Dây /, ''), `${fm(x.L, 1)} m`]);
  if (BOM) rows.push(['Chi phí vật tư tham khảo', `${fm(BOM.total, 0)} đ`]);
  return rows;
}
function warnings() { const { G, R } = P(); return ((G && G.warn) || []).concat((R && R.warn) || []); }

/* ---------- Chuyển SVG sang dạng độc lập (không phụ thuộc CSS trang) ---------- */
const PLAN_STYLE = [
  ['.wall', { fill: 'none', stroke: '#4a5660', 'stroke-linejoin': 'miter', 'stroke-linecap': 'square' }],
  ['.area', { fill: '#1d7a38', 'fill-opacity': '0.08', stroke: '#1d7a38', 'stroke-width': '1.2', 'stroke-dasharray': '6 4' }],
  ['.cov', { fill: '#3898ec', 'fill-opacity': '0.1', stroke: '#3898ec', 'stroke-opacity': '0.6', 'stroke-width': '0.7' }],
  ['.cov.bad', { fill: '#f0a400', 'fill-opacity': '0.1', stroke: '#f0a400', 'stroke-opacity': '0.85', 'stroke-dasharray': '4 3' }],
  ['.pipe.fast', { 'stroke-dasharray': '10 3' }],
  ['.link', { 'stroke-width': '0.9', 'stroke-dasharray': '3 2', 'stroke-opacity': '0.85' }],
  ['.wire', { fill: 'none', stroke: '#7d4fd8', 'stroke-width': '0.8', 'stroke-dasharray': '2 4', 'stroke-opacity': '0.8' }],
  ['.t', { 'font-size': '9.5', fill: '#0f1d28', halo: 1 }],
  ['.pl', { fill: '#526472' }],
  ['.lbl text', { 'font-size': '11', fill: '#1d7a38', halo: 1 }],
  ['.dim path', { stroke: '#526472', 'stroke-width': '0.7', fill: 'none' }],
  ['.dim text', { 'font-size': '10.5', fill: '#0f1d28', halo: 1 }],
  ['.note text', { 'font-size': '11', 'font-style': 'italic', fill: '#526472', halo: 1 }],
  ['.fit.man path', { stroke: '#7d4fd8' }], ['.fit.man rect', { stroke: '#7d4fd8' }],
  ['.opv', { fill: '#ffffff' }], ['.opw', { fill: '#e3f2fa', stroke: '#2b3a44', 'stroke-width': '0.9' }], ['.opg', { stroke: '#2b7fb0', 'stroke-width': '0.7', fill: 'none' }],
  ['.opj', { stroke: '#2b3a44', 'stroke-width': '1.2', fill: 'none' }], ['.opl', { stroke: '#2b3a44', 'stroke-width': '1.1', fill: 'none' }], ['.opl2', { fill: '#ffffff', stroke: '#2b3a44', 'stroke-width': '0.9' }],
  ['.opa', { fill: 'none', stroke: '#2b3a44', 'stroke-width': '0.7', 'stroke-dasharray': '4 3' }],
  ['.wdim path', { stroke: '#526472', 'stroke-width': '0.7', fill: 'none' }], ['.wdim text', { 'font-size': '10', fill: '#0f1d28', halo: 1 }], ['.wdim.sub text', { 'font-size': '9', fill: '#526472' }],
  ['.plen rect', { fill: '#ffffff', stroke: '#526472', 'stroke-width': '0.6' }], ['.plen text', { 'font-size': '9', fill: '#0f1d28', 'font-weight': '700' }],
  ['.clamp', { stroke: '#4a5660', 'stroke-width': '1', fill: 'none' }], ['.pipe.hid', { 'stroke-dasharray': '6 3' }],
  ['.gh', { opacity: '0.18' }], ['.pw', { fill: 'none', 'stroke-width': '0.9', 'stroke-dasharray': '3 2' }], ['.pw.ok', { stroke: '#1e7fe0' }], ['.pw.no', { stroke: '#e0352b' }]
];
const ELEV_STYLE = [
  ['.earth', { fill: '#efe6d6' }], ['.gline', { stroke: '#7a6a52', 'stroke-width': '1.6' }],
  ['.slab', { fill: '#cfd6dc' }], ['.lvline', { stroke: '#8796a1', 'stroke-width': '0.8', 'stroke-dasharray': '8 5' }],
  ['.lvmark', { fill: 'none', stroke: '#0f1d28', 'stroke-width': '1' }], ['.lvt', { 'font-size': '11', 'font-weight': '700', fill: '#0f1d28' }],
  ['.lvz', { 'font-size': '10.5', fill: '#526472' }], ['.lvh', { 'font-size': '10.5', fill: '#526472' }],
  ['.ewall', { stroke: '#4a5660', 'stroke-width': '0.8' }], ['.ewall:not(.m)', { fill: '#78848e', 'fill-opacity': '0.12' }], ['.ewall.rail', { fill: 'none', 'stroke-dasharray': '4 3' }],
  ['.earea', { fill: '#1d7a38', 'fill-opacity': '0.55' }], ['.eclamp', { fill: 'none', stroke: '#2b3a44', 'stroke-width': '1' }],
  ['.et', { 'font-size': '9.5', fill: '#0f1d28', halo: 1 }], ['.et.b', { 'font-weight': '700' }],
  ['.head', { stroke: '#3898ec', 'stroke-opacity': '0.55', 'stroke-width': '3.5' }], ['.headcap', { stroke: '#1e7fe0', 'stroke-width': '1.6' }],
  ['.headp', { stroke: '#1e7fe0', 'stroke-width': '1.6', 'stroke-dasharray': '5 3' }], ['.dimz', { stroke: '#0f1d28', 'stroke-width': '1', fill: 'none' }],
  ['.tank', { fill: '#3d7fc4', 'fill-opacity': '0.15', stroke: '#0a62b5', 'stroke-width': '1.4' }], ['.tankw', { fill: '#2f8fd6', 'fill-opacity': '0.45' }]
];
const SCH_STYLE = [
  ['text', { 'font-size': '13', fill: '#0f1d28' }],
  ['.m', { fill: '#526472', 'font-size': '12' }],
  ['.b', { 'font-weight': '700' }],
  ['.pp', { fill: 'none', stroke: '#0a62b5', 'stroke-width': '4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
  ['.pm', { fill: 'none', stroke: '#0f1d28', 'stroke-width': '1.6' }],
  ['.ctl', { fill: 'none', stroke: '#7d4fd8', 'stroke-width': '1.5', 'stroke-dasharray': '5 4' }],
  ['.sym', { fill: '#ffffff', stroke: '#0f1d28', 'stroke-width': '2' }],
  ['.box', { fill: '#f0f5f8', stroke: '#d4dee5' }]
];
const varRe = /var\((--[\w-]+)\)/g;
const unvar = s => s.replace(varRe, (m, v) => PAL[v] || '#000');
function rgba(el) {
  for (const a of ['fill', 'stroke']) {
    const v = el.getAttribute(a), m = v && v.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/);
    if (m) { el.setAttribute(a, '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('')); el.setAttribute(a + '-opacity', m[4]); }
    if (v === 'transparent') el.remove();
  }
}
function standalone(root, map, k, pdf, post) {
  for (const [sel, st] of map) for (const el of root.querySelectorAll(sel)) for (const [a, v] of Object.entries(st)) if (a === 'halo') el.dataset.halo = 1; else el.setAttribute(a, v);
  for (const el of root.querySelectorAll('[style]')) {
    for (const d of el.getAttribute('style').split(';')) { const [a, v] = d.split(':').map(s => s && s.trim()); if (a && v) el.setAttribute(a, unvar(v).replace(/px$/, '')); }
    el.removeAttribute('style');
  }
  for (const el of root.querySelectorAll('[vector-effect]')) {
    const sw = parseFloat(el.getAttribute('stroke-width') || '1');
    el.setAttribute('stroke-width', +(sw * k).toPrecision(4));
    const da = el.getAttribute('stroke-dasharray'); if (da) el.setAttribute('stroke-dasharray', da.split(/[\s,]+/).map(x => +(parseFloat(x) * k).toPrecision(4)).join(' '));
    el.removeAttribute('vector-effect');
  }
  for (const el of root.querySelectorAll('[fill],[stroke]')) rgba(el);
  if (post) post(root);
  for (const el of root.querySelectorAll('title')) el.remove();
  for (const el of root.querySelectorAll('[data-halo]')) {
    const h = el.cloneNode(true);
    h.setAttribute('fill', '#ffffff'); h.setAttribute('stroke', '#ffffff'); h.setAttribute('stroke-width', '2.6'); h.setAttribute('stroke-linejoin', 'round');
    el.parentNode.insertBefore(h, el); el.setAttribute('stroke', 'none');
  }
  for (const el of root.querySelectorAll('*')) {
    for (const a of [...el.attributes]) if (a.name === 'class' || a.name.startsWith('data-') || a.name === 'role' || a.name === 'aria-label') el.removeAttribute(a.name);
    if (pdf && el.getAttribute('font-style') === 'italic') el.setAttribute('font-style', 'normal');
  }
  return root;
}
const parse = s => new DOMParser().parseFromString(s, 'image/svg+xml').documentElement;
const ser = el => '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(el);

/* ---------- Bản in: khổ giấy, nét, màu, khung tên ---------- */
const PAPERS = { A4: [297, 210], A3: [420, 297], A2: [594, 420] };
const SCALES_ALL = [5, 10, 20, 25, 30, 40, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000];
// độ dày nét in (mm), theo thói quen bản vẽ kỹ thuật: khung, ống chính đậm; ống nhánh vừa; dây, kích thước, vùng phun mảnh
// nét mảnh để không lấp hình dạng ký hiệu (ống chính 0,5 · nhánh 0,35 · dây béc 0,2; nền, kích thước 0,09–0,25)
const PEN0 = { frame: 0.5, tb: 0.35, thin: 0.13, main: 0.5, lat: 0.35, micro: 0.2, link: 0.13, area: 0.18, cover: 0.09, dim: 0.13, plant: 0.1, wall: 0.25, level: 0.13 };
const PEN_NAMES = { frame: 'Khung bản vẽ', tb: 'Viền khung tên', thin: 'Kẻ trong khung tên', main: 'Ống chính (≥ 25 mm)', lat: 'Ống nhánh 16–21 mm', micro: 'Dây béc 4–8 mm', link: 'Dây nối béc', area: 'Viền vùng tưới', cover: 'Vùng phun', dim: 'Đường kích thước', plant: 'Tán cây', wall: 'Viền tường', level: 'Đường cao độ tầng' };
const TB_NAMES = [['unit', 'Đơn vị thiết kế'], ['owner', 'Chủ đầu tư'], ['project', 'Công trình'], ['place', 'Địa điểm'], ['lead', 'Chủ trì'], ['drawn', 'Thiết kế'], ['check', 'Kiểm tra'], ['date', 'Ngày'], ['rev', 'Lần sửa'], ['note', 'Ghi chú']];
const SHEET0 = { plan: { title: 'MẶT BẰNG BỐ TRÍ HỆ THỐNG TƯỚI', no: 'TT-01' }, elev: { title: 'MẶT ĐỨNG HỆ THỐNG TƯỚI', no: 'TT-02' } };
// cỡ chữ in: chiều cao chữ ghi chú (mm), mặc định theo khổ giấy; chữ khác tỉ lệ theo (tiêu đề lớn hơn, nhãn nhỏ hơn)
const FMM0 = { A4: 2, A3: 2.5, A2: 3 }, FMM_MIN = 1, FMM_MAX = 5;
const fmmOf = o => { const d = FMM0[o.paper] || 2.5; let v = +o.fmm; if (!(v > 0)) v = d * ((+o.font || 100) / 100); return Math.round(Math.min(FMM_MAX, Math.max(FMM_MIN, v)) * 10) / 10; };
function popt(over) {
  const d = P().doc, o = d.print || {};
  const r = Object.assign({ paper: 'A3', orient: 'land', scale: 0, mode: 'sys', pen: 1, legend: true, params: true, font: 100, tbOn: true, sym: 'std', symK: 1.5, tags: 'leader', cover: 'line', plen: true, dimSt: 'arrow' }, o, over || {});
  r.ff = ffKey(r.ff); r.fmm = fmmOf(r); r.fmmAuto = !(+o.fmm > 0) && !(over && +over.fmm > 0);
  r.pens = Object.assign({}, PEN0, o.pens || {});
  r.tb = Object.assign({ unit: '', owner: '', project: '', place: '', lead: '', drawn: '', check: '', date: '', rev: '', note: '' }, o.tb || {});
  if (!r.tb.project) r.tb.project = project();
  if (!r.tb.date) r.tb.date = today();
  r.sheets = { plan: Object.assign({}, SHEET0.plan, (o.sheets || {}).plan || {}), elev: Object.assign({}, SHEET0.elev, (o.sheets || {}).elev || {}) };
  return r;
}
function sheetLayout(o) {
  let [w, h] = PAPERS[o.paper] || PAPERS.A3; if (o.orient === 'port') [w, h] = [h, w];
  const mL = o.paper === 'A4' ? 15 : o.paper === 'A3' ? 20 : 25, m = o.paper === 'A4' ? 7 : 10;
  const fx = mL, fy = m, fw = w - mL - m, fh = h - 2 * m;
  // f: hệ số chữ (chữ ghi chú 9,5·f px = fmm mm); k: so với cỡ chuẩn của khổ → khung tên, cột chú thích giãn theo chữ
  const fmm = fmmOf(o), f = fmm * MM / 9.5, k = fmm / (FMM0[o.paper] || 2.5), kk = Math.max(0.85, k);
  const tbH = Math.min((o.paper === 'A4' ? 40 : o.paper === 'A3' ? 52 : 60) * kk, fh * 0.5);
  const L = { w, h, frame: [fx, fy, fw, fh], f, fmm, k };
  if (o.tbOn === false) { // không khung tên: hình vẽ chiếm cả khung; chú thích (nếu bật) là cột hẹp bên phải / dải dưới
    if (!o.legend) L.dwg = [fx, fy, fw, fh];
    else if (o.orient !== 'port') { const cw = Math.min((o.paper === 'A4' ? 62 : o.paper === 'A3' ? 84 : 100) * kk, fw * 0.36); L.col = [fx + fw - cw, fy, cw, fh]; L.dwg = [fx, fy, fw - cw, fh]; }
    else { const bh = Math.min((o.paper === 'A4' ? 56 : 74) * kk, fh * 0.4); L.col = [fx, fy + fh - bh, fw, bh]; L.dwg = [fx, fy, fw, fh - bh]; }
    return L;
  }
  if (o.orient !== 'port') {
    const cw = Math.min((o.paper === 'A4' ? 74 : o.paper === 'A3' ? 100 : 122) * kk, fw * 0.42);
    L.tb = [fx + fw - cw, fy + fh - tbH, cw, tbH];
    if (o.legend) { L.col = [fx + fw - cw, fy, cw, fh - tbH]; L.dwg = [fx, fy, fw - cw, fh]; } else L.dwg = [fx, fy, fw, fh - tbH];
  } else {
    const bh = Math.min(o.legend ? (o.paper === 'A4' ? 66 : o.paper === 'A3' ? 88 : 106) * kk : tbH + 8, fh * 0.5), tw = Math.min((o.paper === 'A4' ? 96 : 125) * kk, fw * 0.6);
    L.tb = [fx + fw - tw, fy + fh - bh, tw, bh];
    if (o.legend) L.col = [fx, fy + fh - bh, fw - tw, bh];
    L.dwg = [fx, fy, fw, fh - bh];
  }
  return L;
}
// tỉ lệ: chuẩn nhỏ nhất vừa khung, hoặc vừa khít (lẻ), hoặc người dùng chọn
function pickScale(o, ext, aw, ah) {
  const need = Math.max(ext[0] * 1000 / aw, ext[1] * 1000 / ah);
  if (o.scale === 'fill') return Math.max(1, Math.ceil(need * 10) / 10);
  if (+o.scale > 0) return +o.scale;
  return SCALES_ALL.find(n => n >= need) || Math.ceil(need / 500) * 500;
}
const hexRGB = c => { let m = String(c).trim(); if (/^#[0-9a-f]{3}$/i.test(m)) m = '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3]; if (!/^#[0-9a-f]{6}$/i.test(m)) { const r = m.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/); return r ? [+r[1], +r[2], +r[3]] : null; } return [1, 3, 5].map(i => parseInt(m.slice(i, i + 2), 16)); };
const toHex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const NAMED = { white: '#ffffff', black: '#000000', none: null };
// in thang xám hoặc đen trắng: nét màu thành đen, mảng màu thành xám nhạt theo độ sáng
function recolor(root, mode, skip) {
  if (mode === 'color') return;
  if (mode === 'sys') mode = 'bw';
  for (const el of root.querySelectorAll('*')) for (const a of ['fill', 'stroke', 'stop-color']) {
    if (skip && skip.contains(el)) continue;
    let v = el.getAttribute(a); if (!v || v === 'none' || v.startsWith('url(')) continue;
    if (NAMED[v] !== undefined) v = NAMED[v]; if (!v) continue;
    const c = hexRGB(v); if (!c) continue;
    const l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    let g;
    if (mode === 'gray') g = l * 255;
    else if (a === 'stroke' || el.tagName === 'text') g = l > 0.93 ? 255 : 0;
    else g = l > 0.93 ? 255 : l < 0.2 ? 0 : 150 + l * 95;
    el.setAttribute(a, toHex([g, g, g]));
  }
}
// in "nổi bật hệ thống": ống, phụ kiện, béc, thiết bị màu đen (vẽ trên cùng); kích thước, ghi chú xám đậm;
// tường, vùng, cây, minh họa xám nhạt dần theo độ sáng gốc → nhìn rõ thiết bị, không bị vật khác che
function toneSys(root) {
  const SYS = '.sys,.fit,.it,[data-t="pipe"],[data-t="item"],.rise', ANN = '.ann,.dim,.wdim,.plen2,.co';
  for (const el of root.querySelectorAll('*')) {
    const S = el.closest(SYS), A = !S && el.closest(ANN), tx = el.tagName === 'text' || el.tagName === 'tspan';
    for (const a of ['fill', 'stroke', 'stop-color']) {
      let v = el.getAttribute(a); if (!v || v === 'none' || v.startsWith('url(')) continue;
      if (NAMED[v] !== undefined) v = NAMED[v]; if (!v) continue;
      const c = hexRGB(v); if (!c) continue;
      const l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
      let g;
      if (S) g = a === 'stroke' ? (l > 0.93 ? 255 : 0) : (l > 0.85 ? 255 : 0);
      else if (A) g = l > 0.93 ? 255 : a === 'stroke' ? 38 : 26;
      else if (tx) g = l > 0.93 ? 255 : 107;
      else if (a === 'stroke') g = l > 0.97 ? 255 : Math.min(205, 125 + l * 100);
      else g = l > 0.97 ? 255 : 214 + l * 36;
      el.setAttribute(a, toHex([g, g, g]));
    }
    if (!S && !A && el.getAttribute('fill-opacity') && +el.getAttribute('fill-opacity') > 0.5 && el.tagName !== 'text') el.setAttribute('fill-opacity', '0.5');
  }
}
// bề rộng ước lượng của chuỗi (px) theo cỡ chữ: chữ hoa, đậm rộng hơn
const tW = (t, fs, b) => { let n = 0; for (const ch of String(t || '')) n += ch === ' ' ? 0.28 : /[0-9]/.test(ch) ? 0.58 : ch !== ch.toLowerCase() ? 0.7 : /[.,:;·|il]/.test(ch) ? 0.3 : 0.56; return n * fs * FW * (b ? 1.07 : 1); };
function wrapT(t, maxW, fs, b) { const words = String(t || '').split(/\s+/), out = []; let cur = ''; for (const w0 of words) { const nx = cur ? cur + ' ' + w0 : w0; if (tW(nx, fs, b) > maxW && cur) { out.push(cur); cur = w0; } else cur = nx; } if (cur) out.push(cur); return out.length ? out : ['']; }
// cỡ chữ vừa ô: không vượt cỡ chuẩn, thu nhỏ khi ô hẹp (bề rộng và chiều cao, px)
const fitFs = (t, fs, maxW, maxH, b) => Math.max(fs * 0.45, Math.min(fs, maxH, t ? maxW / Math.max(1e-6, tW(t, 1, b)) : fs));
const fitCut = (t, mw, fs, b) => { t = String(t); if (tW(t, fs, b) <= mw) return t; while (t.length > 2 && tW(t + '…', fs, b) > mw) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const cutT = (s, n) => (s = String(s)).length > n ? s.slice(0, n - 1) + '…' : s;
// khung tên kiểu hồ sơ thiết kế Việt Nam
function titleBlock(x, y, w, h, f, o, sh, N) {
  const pen = o.pens, X = v => v * MM, tb = o.tb;
  const rows = [
    { k: 'ĐƠN VỊ THIẾT KẾ', v: tb.unit, wt: 1, b: 1 },
    { k: 'CHỦ ĐẦU TƯ', v: tb.owner, wt: 1 },
    { k: 'CÔNG TRÌNH', v: tb.project, wt: 1.45, b: 1, big: 1 },
    { k: 'ĐỊA ĐIỂM', v: tb.place, wt: 1 },
    { k: 'TÊN BẢN VẼ', v: sh.title, wt: 1.45, b: 1, big: 1 },
    { sig: 1, wt: 1.5 },
    { info: 1, wt: 1.15 }
  ];
  if (tb.note) rows.splice(5, 0, { k: 'GHI CHÚ', v: tb.note, wt: 1 });
  const tw = rows.reduce((s, r) => s + r.wt, 0), lw = Math.min(Math.max(26, 26 * f * 9.5 / MM / 2.5), w * 0.34);
  let g = `<rect x="${X(x)}" y="${X(y)}" width="${X(w)}" height="${X(h)}" fill="#ffffff" stroke="#0f1d28" stroke-width="${X(pen.tb)}"/>`;
  let yy = y;
  const ls = 6.5 * f, lab = (t, tx, ty, mw) => `<text x="${X(tx)}" y="${X(ty)}" font-size="${(mw ? fitFs(t, ls, X(mw), ls) : ls).toFixed(2)}" fill="#526472">${xml(t)}</text>`;
  for (const r of rows) {
    const rh = h * r.wt / tw;
    if (yy > y) g += `<path d="M${X(x)} ${X(yy)}H${X(x + w)}" stroke="#0f1d28" stroke-width="${X(pen.thin)}"/>`;
    if (r.sig) {
      const cells = [['CHỦ TRÌ', tb.lead], ['THIẾT KẾ', tb.drawn], ['KIỂM TRA', tb.check]], cw = w / 3;
      cells.forEach(([k, v], i) => { const cx = x + i * cw; if (i) g += `<path d="M${X(cx)} ${X(yy)}V${X(yy + rh)}" stroke="#0f1d28" stroke-width="${X(pen.thin)}"/>`; const fv = fitFs(v, 8.5 * f, X(cw - 3), X(rh) - ls * 1.6 - X(2.5)); g += lab(k, cx + 1.6, yy + 1 + ls / MM) + `<text x="${X(cx + cw / 2)}" y="${(X(yy + rh) - Math.max(X(1.2), fv * 0.3)).toFixed(2)}" text-anchor="middle" font-size="${fv.toFixed(2)}" fill="#0f1d28">${xml(v || '')}</text>`; });
    } else if (r.info) {
      const cells = [['TỈ LỆ', `1:${N}`], ['KHỔ', `${o.paper}`], ['NGÀY', tb.date], ['BẢN VẼ SỐ', sh.no + (tb.rev ? ` (${tb.rev})` : '')]], ws = [0.2, 0.17, 0.3, 0.33];
      let cx = x;
      cells.forEach(([k, v], i) => { const cw = w * ws[i]; if (i) g += `<path d="M${X(cx)} ${X(yy)}V${X(yy + rh)}" stroke="#0f1d28" stroke-width="${X(pen.thin)}"/>`; const fv = fitFs(v, (i === 3 ? 11 : 9) * f, X(cw - 2.4), X(rh) - ls * 1.3 - X(1.6), 1); g += lab(k, cx + 1.4, yy + 0.8 + ls / MM) + `<text x="${X(cx + cw / 2)}" y="${(X(yy + rh) - Math.max(X(1), fv * 0.25)).toFixed(2)}" text-anchor="middle" font-size="${fv.toFixed(2)}" font-weight="700" fill="#0f1d28">${xml(v || '')}</text>`; cx += cw; });
    } else {
      g += `<path d="M${X(x + lw)} ${X(yy)}V${X(yy + rh)}" stroke="#0f1d28" stroke-width="${X(pen.thin)}"/>` + lab(r.k, x + 1.6, yy + rh / 2 + ls * 0.35 / MM, lw - 2.4);
      // giá trị: giữ cỡ chuẩn, xuống dòng (tối đa 2–3 dòng), thu nhỏ nếu ô vẫn chật
      const mw = X(w - lw - 3), mh = X(rh) - X(1.2), nmax = r.big ? 3 : 2;
      let fs = (r.big ? 10.5 : 8.8) * f, L;
      for (let it = 0; it < 30; it++) { L = wrapT(r.v || '', mw, fs, r.b); if (L.length <= nmax && L.length * fs * 1.15 <= mh && L.every(t => tW(t, fs, r.b) <= mw)) break; fs *= 0.93; }
      const lh = fs * 1.15;
      const y0 = X(yy + rh / 2) - (L.length - 1) * lh / 2 + fs * 0.35;
      L.forEach((t, i) => { g += `<text x="${X(x + lw + 1.6)}" y="${(y0 + i * lh).toFixed(2)}" font-size="${fs.toFixed(2)}"${r.b ? ' font-weight="700"' : ''} fill="#0f1d28">${xml(t)}</text>`; });
    }
    yy += rh;
  }
  return g;
}
// xếp các khối chú thích theo cột trong khung (dọc: 1 cột; dải dưới: nhiều cột)
function flow(box, blocks, f) {
  const [x, y, w, h] = box, X = v => v * MM, pad = 3, nc = Math.max(1, Math.floor(w / (78 * f))), cw = (w - pad * 2) / nc, top = y + pad + 2, avail = h - pad * 2 - 2;
  // chia khối vào cột, rồi dàn đều trong từng cột: giãn dòng tới 1,45 lần, phần dư chia vào khoảng trước các mục lớn
  const cols = [[]]; let used = 0, more = false;
  for (const b of blocks) {
    if (used + b.h > avail) { if (cols.length >= nc) { more = true; break; } cols.push([]); used = 0; }
    cols[cols.length - 1].push(b); used += b.h;
  }
  let g = '';
  cols.forEach((L, c) => {
    const tot = L.reduce((s0, b) => s0 + b.h, 0); if (!tot) return;
    const room = avail - (more && c === cols.length - 1 ? 6 * f : 0), sp = Math.min(1.45, Math.max(1, room / tot));
    const heads = L.filter((b, i) => b.head && i > 0).length, gap = heads ? Math.min(10 * f, Math.max(0, room - tot * sp) / heads) : 0;
    let cy = top;
    L.forEach((b, i) => { if (b.head && i > 0) cy += gap; g += b.draw(x + pad + c * cw, cy, cw - 2); cy += b.h * sp; });
  });
  if (more) g += `<text x="${X(x + w - pad)}" y="${X(y + h - 1.5)}" text-anchor="end" font-size="${(7 * f).toFixed(2)}" fill="#526472">… (xem thêm trong hồ sơ)</text>`;
  return g;
}
function legendBlocks(kind, o, f, s) {
  const T = P(), X = v => v * MM, B = [], fs = 9 * f, rowH = 5.2 * f;
  const head = t => B.push({ head: 1, h: 6.5 * f, draw: (x, y) => `<text x="${X(x)}" y="${X(y + 4)}" font-size="${(10.5 * f).toFixed(2)}" font-weight="700" fill="#0f1d28">${xml(t)}</text>` });
  const ent = (sym, t, c) => B.push({ h: rowH, draw: (x, y, w) => `${sym(X(x), X(y + rowH / 2 - 0.3))}<text x="${X(x + 13 * f)}" y="${X(y + rowH / 2 + 1)}" font-size="${fs.toFixed(2)}" fill="${c || '#0f1d28'}">${xml(fitCut(t, X(w) - X(13 * f), fs))}</text>` });
  const penPx = t => { const p = C.PIPES[t] || C.PIPES.pe16; return X((p.group === 'micro' ? o.pens.micro : p.od >= 25 ? o.pens.main : o.pens.lat) * o.pen); };
  const SY = kind === 'plan' && o.sym !== 'real' && window.TuoiSym, mono = o.mode === 'sys' || o.mode === 'bw';
  if (kind === 'plan' && SY) {
    head('CHÚ THÍCH KÝ HIỆU');
    B.push({ h: 4 * f, draw: (x, y, w) => `<text x="${X(x)}" y="${X(y + 2.6 * f)}" font-size="${(6.5 * f).toFixed(2)}" fill="#526472">${xml(fitCut('Theo ' + SY.STD, X(w), 6.5 * f))}</text>` });
    const pls = pipeLengths(), sk = (0.85 * f).toFixed(3);
    if (pls.length) { head('Ống'); for (const x of pls.slice(0, 10)) ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="${mono ? '#000' : T.pipeCol(x.t)}" stroke-width="${penPx(x.t).toFixed(2)}" stroke-linecap="butt"${x.p.group === 'micro' ? ` stroke-dasharray="${X(1.2)} ${X(0.8)}"` : ''}/>`, `${x.p.name.replace(/^Ống |^Dây /, '')} — ${fm(x.L, 1)} m`); }
    const used = new Set((T.FITS || []).map(q => q.link ? 'link' : q.kind));
    const FK = [['tee', 'Tê (chấm đậm tại nút)'], ['elbow', 'Co 90°'], ['cap', 'Bịt cuối ống'], ['reducer', 'Nối giảm (đầu to → nhỏ)'], ['coupling', 'Nối thẳng'], ['male', 'Nối ren ngoài/trong'], ['valve', 'Van khóa trên ống'], ['link', 'Khởi thủy / tê ren gắn dây béc']];
    const fk = FK.filter(([k]) => used.has(k) || k === 'tee' || k === 'cap');
    if (fk.length) { head('Phụ kiện ống'); for (const [k, t] of fk) ent((sx, sy) => `<path d="M${sx} ${sy}h${X(9 * f)}" stroke="#000" stroke-width="${X(0.3)}"/><g transform="translate(${(sx + X(4.5 * f)).toFixed(2)} ${sy.toFixed(2)}) scale(${sk})">${SY.fit({ kind: k === 'link' ? 'tee' : k, link: k === 'link', dirs: [{ v: [1, 0, 0] }, { v: [-1, 0, 0] }] })}</g>`, t); }
    ent((sx, sy) => `<g transform="translate(${(sx + X(4.5 * f)).toFixed(2)} ${sy.toFixed(2)}) scale(${sk})">${SY.fit({ kind: 'riser', dirs: [{ v: [0, 0, 1] }] })}</g><g transform="translate(${(sx + X(9 * f)).toFixed(2)} ${sy.toFixed(2)}) scale(${sk})">${SY.fit({ kind: 'riser', dirs: [{ v: [0, 0, -1] }] })}</g>`, 'Ống đứng đi lên (·) / đi xuống (×)');
    const eg = emitterGroups();
    if (eg.length) { head('Béc tưới'); for (const g of eg.slice(0, 12)) ent((sx, sy) => `<g transform="translate(${(sx + X(4.5 * f)).toFixed(2)} ${sy.toFixed(2)}) scale(${sk})">${SY.em(g.sp, { arc: g.sp.arc || 360, rot: 0 })}</g>`, `${g.n} × ${g.sp.name}${g.sp.r && !g.sp.inline ? ` · R ${fm(g.sp.r, 1)} m` : ''}`); }
    const dv = devices();
    if (dv.length) { head('Thiết bị'); for (const x of dv.slice(0, 14)) ent((sx, sy) => `<g transform="translate(${(sx + X(4.5 * f)).toFixed(2)} ${sy.toFixed(2)}) scale(${(0.7 * f).toFixed(3)})">${SY.dev(x.kind, x.it)}</g>`, `${x.n} × ${DEVN[x.kind] || x.kind}`); }
    head('Ký hiệu khác');
    if (o.cover !== 'off') ent((sx, sy) => `<circle cx="${sx + X(4.5 * f)}" cy="${sy}" r="${X(2 * f)}" fill="${o.cover === 'line' ? 'none' : '#d9d9d9'}" stroke="#8c8c8c" stroke-width="${X(o.pens.cover * o.pen)}" stroke-dasharray="${X(1.2)} ${X(0.8)}"/>`, 'Vùng phun theo bán kính thực');
    ent((sx, sy) => `<rect x="${sx}" y="${sy - X(1.6 * f)}" width="${X(9 * f)}" height="${X(3.2 * f)}" fill="#efefef" stroke="#999" stroke-width="${X(o.pens.area * o.pen)}" stroke-dasharray="${X(1.6)} ${X(1)}"/>`, 'Vùng tưới, tường, cây: nét xám (theo tỉ lệ thật)');
    ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="#111" stroke-width="${X(o.pens.link * o.pen)}" stroke-dasharray="${X(0.9)} ${X(0.6)}"/>`, 'Dây nối béc 4/7, 6/8 mm');
    if (T.doc.items.some(i => i.kind === 'timer')) ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="#000" stroke-width="${X(0.2)}" stroke-dasharray="${X(0.6)} ${X(1)}"/>`, 'Dây điều khiển van');
    B.push({ h: rowH, draw: (x, y, w) => `<text x="${X(x)}" y="${X(y + 3)}" font-size="${(6.5 * f).toFixed(2)}" fill="#526472">${xml(fitCut(`Ký hiệu hệ thống phóng ${fm(+o.symK || 1.5, 1)}× để dễ đọc, không theo tỉ lệ`, X(w), 6.5 * f))}</text>` });
  } else if (kind === 'plan') {
    head('CHÚ THÍCH');
    const pls = pipeLengths();
    if (pls.length) { head('Ống'); for (const x of pls.slice(0, 10)) ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="${T.pipeCol(x.t)}" stroke-width="${penPx(x.t).toFixed(2)}" stroke-linecap="round"${x.p.group === 'micro' ? ` stroke-dasharray="${X(1.2)} ${X(0.8)}"` : ''}/>`, `${x.p.name.replace(/^Ống |^Dây /, '')} — ${fm(x.L, 1)} m`); }
    if (T.FITS && T.FITS.length && T.fitSVG) {
      const main = pls.length ? pls[0].t : 'pe16', mt = T.matOf(main);
      head('Phụ kiện (' + mt.name + ')');
      const ss = 1.6 * MM * 1000 / ((C.PIPES[main] || {}).od || 20) * 1.6;
      const mk = (k, dirs) => T.fitSVG({ kind: k, pa: main, pb: k === 'reducer' ? 'pe16' : null, dirs: dirs.map(v => ({ v, t: main })).concat(k === 'reducer' ? [{ v: [-1, 0, 0], t: 'pe16' }] : []) }, ss);
      const icons = [['tee', [[1, 0, 0], [-1, 0, 0], [0, 1, 0]], 'tê'], ['elbow', [[1, 0, 0], [0, 1, 0]], 'co'], ['cap', [[1, 0, 0]], 'bịt'], ['reducer', [[1, 0, 0]], 'nối giảm'], ['male', [[1, 0, 0], [-1, 0, 0]], 'nối ren']];
      B.push({ h: 10 * f, draw: (x, y, w) => icons.map(([k, d, t], i) => { const cx = X(x + 5 * f + i * Math.min(w / icons.length, 16 * f)); return `<g transform="translate(${cx.toFixed(2)} ${X(y + 3.4 * f).toFixed(2)}) scale(${(0.9 * f).toFixed(3)})">${mk(k, d)}</g><text x="${cx.toFixed(2)}" y="${X(y + 9 * f).toFixed(2)}" text-anchor="middle" font-size="${(6.5 * f).toFixed(2)}" fill="#526472">${t}</text>`; }).join('') });
      ent((sx, sy) => `<circle cx="${sx + X(4 * f)}" cy="${sy}" r="${X(1.4 * f)}" fill="${mt.pipe}" stroke="#000" stroke-width="0.6"/><circle cx="${sx + X(4 * f)}" cy="${sy}" r="${X(0.45 * f)}" fill="#fff"/>`, 'Ống đứng đi lên (· ) / đi xuống (×)');
    }
    const eg = emitterGroups();
    if (eg.length) { head('Béc tưới'); for (const g of eg.slice(0, 12)) ent((sx, sy) => `<circle cx="${sx + X(4 * f)}" cy="${sy}" r="${X(1.5 * f)}" fill="#2fbf5b" stroke="#ffffff" stroke-width="0.8"/>`, `${g.n} × ${g.sp.name}${g.sp.r && !g.sp.inline ? ` · R ${fm(g.sp.r, 1)} m` : ''}`); }
    const dv = devices();
    if (dv.length) { head('Thiết bị'); for (const x of dv.slice(0, 14)) ent((sx, sy) => `<g transform="translate(${(sx + X(4 * f)).toFixed(2)} ${sy.toFixed(2)}) scale(${(0.55 * f).toFixed(3)})">${unvar(T.icon(x.kind, x.it)).replace(/<text[^>]*>K[^<]*<\/text>/, '')}</g>`, `${x.n} × ${DEVN[x.kind] || x.kind}`); }
    head('Ký hiệu khác');
    ent((sx, sy) => `<circle cx="${sx + X(4 * f)}" cy="${sy}" r="${X(2 * f)}" fill="#3898ec" fill-opacity="0.12" stroke="#3898ec" stroke-width="${X(o.pens.cover * o.pen)}"/>`, 'Vùng phun theo bán kính thực');
    ent((sx, sy) => `<rect x="${sx}" y="${sy - X(1.6 * f)}" width="${X(9 * f)}" height="${X(3.2 * f)}" fill="#1d7a38" fill-opacity="0.08" stroke="#1d7a38" stroke-width="${X(o.pens.area * o.pen)}" stroke-dasharray="${X(1.6)} ${X(1)}"/>`, 'Vùng tưới (diện tích, thời gian)');
    ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="#111" stroke-width="${X(o.pens.link * o.pen)}" stroke-dasharray="${X(0.9)} ${X(0.6)}"/>`, 'Dây nối béc 4/7, 6/8 mm');
    if (T.doc.items.some(i => i.kind === 'timer')) ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="#7d4fd8" stroke-width="${X(0.2)}" stroke-dasharray="${X(0.6)} ${X(1)}"/>`, 'Dây điều khiển van');
    if (o.mode === 'color') B.push({ h: rowH, draw: (x, y) => `<text x="${X(x)}" y="${X(y + 3)}" font-size="${(7 * f).toFixed(2)}" fill="#526472">Màu béc: xanh đủ áp · cam thiếu · đỏ khô · tím quá áp</text>` });
  } else {
    const E = window.TuoiElev;
    head('ÁP LỰC THEO TẦNG');
    for (const r of E.byLevel().filter(r => r.em.length)) {
      const on = r.em.filter(e => e.st !== 'off');
      const t = !on.length ? `${r.l.name}: ${r.em.length} béc · khu tắt` : `${r.l.name} (+${fm(r.l.z, 2)} m): ${on.length} béc · ${fm(Math.min(...on.map(e => e.Pe)) / BAR, 2)}–${fm(Math.max(...on.map(e => e.Pe)) / BAR, 2)} bar`;
      B.push({ h: rowH, draw: (x, y, w) => `<text x="${X(x)}" y="${X(y + 3)}" font-size="${fs.toFixed(2)}" fill="${on.some(e => e.st !== 'ok') ? '#a3500a' : '#0f1d28'}">${xml(cutT(t, Math.floor(w / (1.62 * f))))}</text>` });
    }
    head('KÝ HIỆU');
    ent((sx, sy) => `<path d="M${sx + X(4 * f)} ${sy + X(1.8 * f)}V${sy - X(2 * f)}" stroke="#3898ec" stroke-opacity="0.55" stroke-width="${X(0.9)}"/>`, 'Cột áp còn lại tại béc (1 m = 0,1 bar)');
    ent((sx, sy) => `<circle cx="${sx + X(4 * f)}" cy="${sy}" r="${X(1.4 * f)}" fill="#2fbf5b" stroke="#ffffff"/>`, 'Béc: xanh đủ áp, cam thiếu, tím quá áp');
    ent((sx, sy) => `<rect x="${sx}" y="${sy - X(0.8 * f)}" width="${X(9 * f)}" height="${X(1.6 * f)}" fill="#cfd6dc"/>`, 'Sàn tầng, cao độ hoàn thiện');
    ent((sx, sy) => `<path d="M${sx} ${sy}h${X(10 * f)}" stroke="#8d99a3" stroke-width="${X(o.pens.main * o.pen)}"/>`, 'Ống đứng, ống nhánh theo màu vật liệu');
  }
  if (o.params) {
    head('THÔNG SỐ CHÍNH');
    for (const [k, v] of summary().filter(r => !/^(Công trình|Ngày lập)$/.test(r[0]))) B.push({ h: 4.5 * f, draw: (x, y, w) => `<text x="${X(x)}" y="${X(y + 3.2)}" font-size="${(8 * f).toFixed(2)}" fill="#0f1d28"><tspan font-weight="700">${xml(k)}:</tspan> ${xml(cutT(v, Math.max(8, Math.floor(w / (1.6 * f)) - k.length)))}</text>` });
  }
  return B;
}
// đặt nét in theo loại đối tượng (đơn vị px màn hình, standalone đổi sang tỉ lệ bản vẽ)
function penPlan(root, o) {
  const d = P().doc, pen = (k) => o.pens[k] * o.pen * MM;
  for (const el of root.querySelectorAll('[data-t="pipe"]')) { const p = d.pipes.find(x => x.id === el.dataset.id), pp = C.PIPES[p && p.type] || C.PIPES.pe16; el.setAttribute('stroke-width', (pp.group === 'micro' ? pen('micro') : pp.od >= 25 ? pen('main') : pen('lat')).toFixed(3)); }
  for (const el of root.querySelectorAll('.phl')) { if (o.mode !== 'color') { el.remove(); continue; } const w = parseFloat(el.getAttribute('stroke-width')) || 1; el.setAttribute('stroke-width', Math.min(w, pen('main') * 0.3).toFixed(3)); el.removeAttribute('transform'); }
  for (const el of root.querySelectorAll('.manr')) el.remove();
}
function planStyle(o) {
  const pen = k => (o.pens[k] * o.pen * MM).toFixed(3), f = sheetLayout(o).f;
  return PLAN_STYLE.map(([s0, st]) => [s0, Object.assign({}, st)]).concat([
    ['.area', { 'stroke-width': pen('area'), 'stroke-dasharray': `${(1.8 * MM).toFixed(2)} ${(1 * MM).toFixed(2)}` }],
    ['.link', { 'stroke-width': pen('link'), 'stroke-dasharray': `${(0.9 * MM).toFixed(2)} ${(0.6 * MM).toFixed(2)}` }], ['.wire', { 'stroke-width': pen('link') }],
    ['.cov', { 'stroke-width': pen('cover') }], ['.cov.bad', { 'stroke-width': pen('cover') }],
    ['.dim path', { 'stroke-width': pen('dim') }],
    ['.plant circle', { 'stroke-width': pen('plant') }],
    ['.wall', { stroke: o.mode === 'bw' ? '#2b2b2b' : '#4a5660', 'stroke-width': pen('wall') }], ['.cov.line', { fill: 'none', 'stroke-dasharray': `${(1.2 * MM).toFixed(2)} ${(0.8 * MM).toFixed(2)}` }],
    ['.dima', { fill: '#263238', stroke: 'none' }], ['.wdim .dima', { fill: '#263238', stroke: 'none' }], ['.plen2 text', { 'font-size': (8 * f).toFixed(2), fill: '#1a1a1a', halo: 1 }],
    ['.wdim path', { 'stroke-width': pen('dim') }], ['.wdim text', { 'font-size': (10 * f).toFixed(2) }], ['.wdim.sub text', { 'font-size': (9 * f).toFixed(2) }], ['.plen text', { 'font-size': (9 * f).toFixed(2) }],
    ['.t', { 'font-size': (9.5 * f).toFixed(2) }], ['.lbl text', { 'font-size': (11 * f).toFixed(2) }], ['.dim text', { 'font-size': (10.5 * f).toFixed(2) }], ['.note text', { 'font-size': (11 * f).toFixed(2) }]
  ]);
}
function elevStyle(o) {
  const pen = k => (o.pens[k] * o.pen * MM).toFixed(3), f = sheetLayout(o).f;
  return ELEV_STYLE.map(([s0, st]) => [s0, Object.assign({}, st)]).concat([
    ['.lvline', { 'stroke-width': pen('level') }], ['.ewall', { 'stroke-width': pen('wall') }], ['.gline', { 'stroke-width': pen('main') }],
    ['.et', { 'font-size': (9.5 * f).toFixed(2) }], ['.lvt', { 'font-size': (11 * f).toFixed(2) }], ['.lvz', { 'font-size': (10.5 * f).toFixed(2) }]
  ]);
}
function penElev(root, o) {
  const d = P().doc, pen = k => o.pens[k] * o.pen * MM;
  for (const g of root.querySelectorAll('[data-t="pipe"]')) { const p = d.pipes.find(x => x.id === g.dataset.id), pp = C.PIPES[p && p.type] || C.PIPES.pe16; for (const el of g.querySelectorAll('polyline')) el.setAttribute('stroke-width', (pp.group === 'micro' ? pen('micro') : pp.od >= 25 ? pen('main') : pen('lat')).toFixed(3)); }
}
// ghi chú bằng đường dẫn mũi tên: chữ xếp ở hai cột lề trái/phải của khung hình, mũi tên chỉ thẳng vào ký hiệu
// (thiết bị: tên + model; béc: một mũi tên cho mỗi loại "n × tên"; ống: đoạn dài nhất của mỗi loại "tên — chiều dài")
function callouts(V, o, f, box, cw, dlr) {
  const T = P(), d = T.doc, X = v => v * MM, fs = 8.5 * f, lh = fs * 1.25, zk = +o.symK || 1.5, items = [];
  const scr = (x, y) => [x * V.s + V.tx, y * V.s + V.ty];
  for (const it of d.items) {
    if (it.kind === 'emitter') continue;
    let nm = DEVN[it.kind] || it.kind, md = '';
    if (it.kind === 'pump') md = (C.PUMPS[it.pump] || {}).name || '';
    else if (it.kind === 'timer') { const t = C.TIMERS[it.timer]; md = t ? (t.name.startsWith(t.brand) ? t.name : t.brand + ' ' + t.name) : ''; }
    else if (it.kind === 'source') nm = it.src === 'tap' ? 'Nguồn nước máy' : it.src === 'well' ? 'Giếng khoan' : it.src === 'roof' ? 'Bồn mái' : 'Bồn/bể chứa';
    if (it.label) md = it.label;
    items.push({ p: scr(it.x, it.y), t: [nm, md ? cutT(md, 34) : ''].filter(Boolean), r: 9 * zk });
  }
  const eg = new Map();
  for (const it of d.items) if (it.kind === 'emitter') { const g = eg.get(it.em) || { n: 0, it }; g.n++; eg.set(it.em, g); }
  for (const [em, g] of eg) { const sp = C.EMITTERS[em] || {}; items.push({ p: scr(g.it.x, g.it.y), t: [`${g.n} × ${cutT(sp.name || 'béc', 30)}`, sp.r && !sp.inline ? `R ${fm(sp.r, 1)} m` : ''].filter(Boolean), r: 5 * zk }); }
  const pt = new Map();
  for (const p of d.pipes) for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], b = p.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = pt.get(p.type); if (!c || L > c.L) pt.set(p.type, { L, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }); }
  const tot = new Map(); for (const x of pipeLengths()) tot.set(x.t, x.L);
  for (const [t, c] of pt) { const pp = C.PIPES[t] || {}; items.push({ p: scr(c.m[0], c.m[1]), t: [`${(pp.name || t).replace(/^Ống |^Dây /, '')}`, `tổng ${fm(tot.get(t) || 0, 1)} m`], r: 2 }); }
  const [bx, by, bw, bh] = box.map(X), cwp = X(cw), mid = bx + bw / 2;
  // chia hai bên theo vị trí, rồi cân số mục: chuyển mục gần trục giữa nhất sang bên ít hơn
  let L = items.filter(c => c.p[0] < mid), R = items.filter(c => c.p[0] >= mid);
  while (Math.abs(L.length - R.length) > 2) { const [A, B2] = L.length > R.length ? [L, R] : [R, L]; A.sort((a, b) => Math.abs(a.p[0] - mid) - Math.abs(b.p[0] - mid)); B2.push(A.shift()); }
  L.sort((a, b) => a.p[1] - b.p[1]); R.sort((a, b) => a.p[1] - b.p[1]);
  let g = '';
  const side = (arr, left) => {
    const hs = arr.map(c => c.t.length * lh + 3 * f), top = by + 6 * f, bot = by + bh - 4 * f;
    // xếp theo y mục tiêu, đẩy xuống để không chồng, rồi dồn ngược lên nếu tràn đáy
    // gom nhóm chồng nhau, đặt mỗi nhóm giữa trung bình vị trí mục tiêu (mũi tên ít xiên nhất), giữ trong khung
    let gs = arr.map((c, i) => ({ i0: i, n: 1, h: hs[i], want: c.p[1] - hs[i] / 2, sw: c.p[1] - hs[i] / 2 }));
    const place = g => Math.min(bot - g.h, Math.max(top, g.sw / g.n));
    for (let ch = true; ch;) { ch = false; for (let j = 0; j + 1 < gs.length; j++) { const a = gs[j], b = gs[j + 1]; if (place(a) + a.h > place(b) - 1e-6) { let off = a.h, sw = a.sw; for (let q = 0; q < b.n; q++) sw += arr[b.i0 + q].p[1] - hs[b.i0 + q] / 2 - (q ? hs.slice(b.i0, b.i0 + q).reduce((x, y) => x + y, 0) : 0) - off; gs.splice(j, 2, { i0: a.i0, n: a.n + b.n, h: a.h + b.h, sw }); ch = true; break; } } }
    const ys = []; for (const g of gs) { let y = place(g); for (let q = 0; q < g.n; q++) { ys.push(y); y += hs[g.i0 + q]; } }
    arr.forEach((c, i) => {
      const y = ys[i], tx = left ? Math.max(bx + cwp, dlr[0]) - 2 * f : Math.min(bx + bw - cwp, dlr[1]) + 2 * f, an = left ? 'end' : 'start', ly = y + lh * 0.8;
      const wMax = cwp - 4 * f, tws = c.t.map((t, j) => fitCut(t, wMax, j ? fs * 0.88 : fs, !j));
      c.t.forEach((t, j) => { g += `<text x="${tx.toFixed(2)}" y="${(y + lh * (j + 0.8)).toFixed(2)}" text-anchor="${an}" font-size="${(j ? fs * 0.88 : fs).toFixed(2)}"${j ? ' fill="#333333"' : ' font-weight="700" fill="#000000"'}>${xml(tws[j])}</text>`; });
      const w0 = Math.min(wMax, tW(tws[0], fs, 1)), sx = left ? tx + 1.5 * f : tx - 1.5 * f, sh = left ? sx + 4 * f : sx - 4 * f;
      // đường dẫn: gạch ngang dưới chữ → vai ngang → thẳng tới ký hiệu, đầu mũi tên dừng ở mép ký hiệu
      const ux = c.p[0] - sh, uy = c.p[1] - (ly + 1.2 * f), D = Math.hypot(ux, uy) || 1, ex = c.p[0] - ux / D * c.r, ey = c.p[1] - uy / D * c.r;
      const ul = left ? tx - w0 : tx + w0, ah = 2.6 * MM * 0.55 * f, aw2 = ah * 0.36, nx = -uy / D, ny = ux / D, bx0 = ex - ux / D * ah, by0 = ey - uy / D * ah;
      g += `<path d="M${ul.toFixed(2)} ${(ly + 1.2 * f).toFixed(2)}H${sh.toFixed(2)}L${bx0.toFixed(2)} ${by0.toFixed(2)}" fill="none" stroke="#000000" stroke-width="${X(0.13).toFixed(3)}"/>`;
      g += `<polygon points="${ex.toFixed(2)},${ey.toFixed(2)} ${(bx0 + nx * aw2).toFixed(2)},${(by0 + ny * aw2).toFixed(2)} ${(bx0 - nx * aw2).toFixed(2)},${(by0 - ny * aw2).toFixed(2)}" fill="#000000"/>`;
    });
  };
  side(L, true); side(R, false);
  return `<g>${g}</g>`;
}
// một tờ bản vẽ: kind 'plan' | 'elev'
function buildSheet(kind, pdf, over) {
  const o = popt(over), L = sheetLayout(o), f = L.f, X = v => v * MM, T = P(), sh = Object.assign({}, o.sheets[kind]);
  FW = FONTS[o.ff][3];
  if (kind === 'elev' && window.TuoiElev && !/\(/.test(sh.title)) sh.title += ' (' + (window.TuoiElev.dirName || '').toUpperCase() + ')';
  const W = X(L.w), H = X(L.h), [dx, dy, dw, dh] = L.dwg, padIn = 5, titleH = 13 * f;
  const STD = kind === 'plan' && o.sym !== 'real', CO = STD && o.tags === 'leader', cwC = CO ? Math.min(40 * Math.max(0.85, L.k), dw * 0.22) : 0;
  const aw = dw - 2 * padIn - 2 * cwC, ah = dh - 2 * padIn - titleH;
  let ext, cx, cy;
  if (kind === 'plan') { const [a, b, c, d] = T.bounds(), pad = 0.8; ext = [c - a + 2 * pad, d - b + 2 * pad]; cx = (a + c) / 2; cy = (b + d) / 2; }
  else { const [u0, z0, u1, z1] = window.TuoiElev.extent(), pu = 3.4, pz = 1.6; ext = [u1 - u0 + 2 * pu, z1 - z0 + 2 * pz]; cx = (u0 + u1) / 2 + 0.6; cy = (z0 + z1) / 2; }
  const N = pickScale(o, ext, aw, ah), s = 1000 / N * MM;
  const mx = X(dx + dw / 2), my = X(dy + padIn + ah / 2);
  const V = kind === 'plan' ? { s, tx: mx - cx * s, ty: my - cy * s, W, H } : { s, tx: mx - cx * s, ty: my + cy * s, W, H };
  if (STD) V.pr = { symK: +o.symK || 1.5, cover: o.cover || 'line', tags: o.tags || 'leader', plen: o.plen !== false, dimSt: o.dimSt || 'arrow', areaLbl: o.tags !== 'none' };
  const dwg = unvar(kind === 'plan' ? T.drawExport(V) : window.TuoiElev.svg(V));
  let h = `<rect x="0" y="0" width="${W.toFixed(2)}" height="${H.toFixed(2)}" fill="#ffffff"/>`;
  const [fx, fy, fw, fh] = L.frame;
  h += `<clipPath id="dclip"><rect x="${X(dx)}" y="${X(dy)}" width="${X(dw)}" height="${X(dh - titleH)}"/></clipPath><g clip-path="url(#dclip)" id="dwg">${dwg}</g>`;
  if (CO) h += callouts(V, o, f, [dx + padIn, dy + padIn, dw - 2 * padIn, dh - 2 * padIn - titleH], cwC, [mx - ext[0] * s / 2, mx + ext[0] * s / 2]);
  // tên bản vẽ dưới hình
  const ty = dy + dh - padIn - 2, tcx = dx + dw / 2, tt = `${sh.title}`;
  const fT = fitFs(tt, 13.5 * f, X(dw - 10), 13.5 * f, 1), tWidth = Math.min(X(dw - 10), tW(tt, fT, 1));
  h += `<text x="${X(tcx)}" y="${X(ty) - 9 * f}" text-anchor="middle" font-size="${fT.toFixed(2)}" font-weight="700" fill="#0f1d28">${xml(tt)}</text>`;
  h += `<path d="M${X(tcx) - tWidth / 2} ${X(ty) - 5.5 * f}h${tWidth}M${X(tcx) - tWidth / 2} ${X(ty) - 3.6 * f}h${tWidth}" stroke="#0f1d28" stroke-width="${X(0.35)}" fill="none"/>`;
  h += `<text x="${X(tcx)}" y="${X(ty) + 6 * f}" text-anchor="middle" font-size="${(9.5 * f).toFixed(2)}" fill="#0f1d28">TỈ LỆ 1:${N}</text>`;
  if (kind === 'plan') {
    // thước tỉ lệ, mũi tên bắc
    const Ls = [0.5, 1, 2, 5, 10, 20, 50, 100].find(v => v * s >= X(26 * f)) || 100, sx = X(dx + padIn + 2), sy = X(dy + dh - titleH - padIn - 2), seg = Ls * s / 4;
    for (let i = 0; i < 4; i++) h += `<rect x="${(sx + i * seg).toFixed(2)}" y="${(sy - X(1.4)).toFixed(2)}" width="${seg.toFixed(2)}" height="${X(1.4).toFixed(2)}" fill="${i % 2 ? '#ffffff' : '#0f1d28'}" stroke="#0f1d28" stroke-width="${X(0.13)}"/>`;
    h += `<text x="${sx}" y="${sy - X(2.4)}" font-size="${(7.5 * f).toFixed(2)}" fill="#0f1d28">0</text><text x="${(sx + Ls * s).toFixed(2)}" y="${sy - X(2.4)}" font-size="${(7.5 * f).toFixed(2)}" fill="#0f1d28" text-anchor="middle">${fm(Ls, 1)} m</text>`;
    const nx = X(dx + dw - padIn - 8 * f), ny = X(dy + padIn + 9 * f), nr = X(5.5 * f);
    h += `<g transform="translate(${nx.toFixed(2)} ${ny.toFixed(2)})"><circle r="${nr.toFixed(2)}" fill="#ffffff" stroke="#0f1d28" stroke-width="${X(0.25)}"/><path d="M0 ${-nr * 0.88}L${nr * 0.38} ${nr * 0.55}L0 ${nr * 0.25}Z" fill="#0f1d28"/><path d="M0 ${-nr * 0.88}L${-nr * 0.38} ${nr * 0.55}L0 ${nr * 0.25}Z" fill="#ffffff" stroke="#0f1d28" stroke-width="${X(0.18)}"/><text y="${-nr - 2.5 * f}" text-anchor="middle" font-size="${(9 * f).toFixed(2)}" font-weight="700" fill="#0f1d28">B</text></g>`;
  }
  // khung, cột chú thích, khung tên
  h += `<rect x="${X(fx)}" y="${X(fy)}" width="${X(fw)}" height="${X(fh)}" fill="none" stroke="#0f1d28" stroke-width="${X(o.pens.frame)}"/>`;
  if (L.col) {
    const [cx0, cy0, cw0, ch0] = L.col;
    h += `<rect x="${X(cx0)}" y="${X(cy0)}" width="${X(cw0)}" height="${X(ch0)}" fill="#ffffff" stroke="#0f1d28" stroke-width="${X(o.pens.tb)}"/>`;
    h += flow(L.col, legendBlocks(kind, o, f, s), f);
  }
  if (L.tb) h += titleBlock(...L.tb, f, o, sh, N);
  const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}mm" height="${L.h}mm" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" font-family="${pdf ? ffPDF(o.ff) : ffCSS(o.ff)}">${h}</svg>`);
  const dg = el.querySelector('#dwg');
  const tone = o.mode === 'sys' ? toneSys : null;
  if (kind === 'plan') { penPlan(dg, o); standalone(dg, planStyle(o), 1 / s, pdf, tone); }
  else { penElev(dg, o); standalone(dg, elevStyle(o), 1, pdf, tone); }
  standalone(el, [], 1, pdf);
  recolor(el, o.mode, o.mode === 'sys' ? dg : null);
  return { el, N, w: L.w, h: L.h, W, H, o };
}
function planSheet(pdf, over) { return buildSheet('plan', pdf, over); }
function elevSheet(pdf, over) { return buildSheet('elev', pdf, over); }

async function sheetPdf(kind, over) {
  const e = buildSheet(kind, true, over), pdf = await pdfDoc(e.w, e.h, e.o.ff);
  await drawSvg(pdf, e.el, 0, 0, e.w, e.h);
  return pdf.output('blob');
}
async function elevPdf() {
  const e = elevSheet(true), pdf = await pdfDoc(e.w, e.h);
  await drawSvg(pdf, e.el, 0, 0, e.w, e.h);
  return pdf.output('blob');
}

/* ---------- Sơ đồ nguyên lý ---------- */
function schSheet(pdf) {
  if (window.TuoiSchematic) window.TuoiSchematic.render();
  const src = $('#prin'), vb = (src.getAttribute('viewBox') || '0 0 1000 600').split(/\s+/).map(Number);
  const [x0, y0, w, hh] = vb, top = 56;
  const inner = unvar(src.innerHTML);
  const title = `<rect x="${x0}" y="${y0 - top}" width="${w}" height="${hh + top}" fill="#ffffff"/><text x="${x0 + 40}" y="${y0 - top + 30}" font-size="20" font-weight="700" fill="#0f1d28">SƠ ĐỒ NGUYÊN LÝ HỆ THỐNG TƯỚI</text><text x="${x0 + 40}" y="${y0 - top + 48}" font-size="12" fill="#526472">${xml(project())} · ${today()}</text>`;
  const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0 - top} ${w} ${hh + top}" width="${w}" height="${hh + top}" font-family="${pdf ? ffPDF(popt().ff) : ffCSS(popt().ff)}">${title}<g id="sch">${inner}</g></svg>`);
  standalone(el.querySelector('#sch'), SCH_STYLE, 1, pdf);
  standalone(el, [], 1, pdf);
  return { el, w, h: hh + top };
}

/* ---------- Ảnh PNG (cho Word, xem nhanh) ---------- */
async function png(el, W, H, scale) {
  let css = '';
  try { css = await fontCSS([popt().ff]); } catch (e) {}
  const c = el.cloneNode(true), st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = css; c.insertBefore(st, c.firstChild);
  c.setAttribute('width', W); c.setAttribute('height', H);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, 'image/png'));
}

/* ---------- Ảnh 4K (3840×2160) ---------- */
async function image4k(kind) {
  const W = 1920, H = 1080, T = P();
  if (kind === '3d') { if (!window.TuoiView3D || !window.TuoiView3D.ready) throw new Error('Mở khung nhìn 3D (nút 3D hoặc Mặt bằng + 3D) rồi xuất lại'); return window.TuoiView3D.shot(3840, 2160); }
  let V, dwg;
  if (kind === 'plan') { const [a, b, c, d] = T.bounds(), pad = 1, s = Math.min((W - 80) / (c - a + 2 * pad), (H - 110) / (d - b + 2 * pad)); V = { s, tx: W / 2 - (a + c) / 2 * s, ty: (H + 30) / 2 - (b + d) / 2 * s, W, H }; dwg = unvar(T.drawExport(V)); }
  else { const [u0, z0, u1, z1] = window.TuoiElev.extent(), pu = 3, pz = 1.4, s = Math.min((W - 80) / (u1 - u0 + 2 * pu), (H - 110) / (z1 - z0 + 2 * pz)); V = { s, tx: W / 2 - (u0 + u1) / 2 * s, ty: (H + 30) / 2 + (z0 + z1) / 2 * s, W, H }; dwg = unvar(window.TuoiElev.svg(V)); }
  const title = kind === 'plan' ? 'MẶT BẰNG BỐ TRÍ HỆ THỐNG TƯỚI' : 'MẶT ĐỨNG HỆ THỐNG TƯỚI' + (window.TuoiElev && window.TuoiElev.dirName ? ' (' + window.TuoiElev.dirName.toUpperCase() + ')' : '');
  const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${ffCSS(popt().ff)}"><rect width="${W}" height="${H}" fill="#ffffff"/><g id="dwg">${dwg}</g><text x="40" y="44" font-size="22" font-weight="700" fill="#0f1d28">${xml(title)}</text><text x="40" y="68" font-size="13" fill="#526472">${xml(project())} · ${today()} · ảnh 3840×2160</text></svg>`);
  const dg = el.querySelector('#dwg');
  if (kind === 'plan') standalone(dg, PLAN_STYLE, 1 / V.s, false); else standalone(dg, ELEV_STYLE, 1, false);
  standalone(el, [], 1, false);
  return png(el, W, H, 2);
}

/* ---------- Bảng khối lượng ---------- */
function bomRows() {
  if (window.TuoiBoq) return window.TuoiBoq.rows();
  const B = P().BOM; if (!B) return [];
  const order = ['Nguồn', 'Bơm', 'Thiết bị', 'Điều khiển', 'Ống', 'Phụ kiện', 'Béc', 'Điện', 'Vật tư phụ'];
  const ix = g => { const i = order.indexOf(g); return i < 0 ? 99 : i; };
  return B.list.slice().sort((a, b) => ix(a.group) - ix(b.group)).map(r => ({ group: r.group, name: r.name, unit: r.unit, qty: r.qty, price: r.price || 0, note: srcNote(r.name) }));
}
const NAMEDB = () => [C.PIPES, C.EMITTERS, C.PUMPS, C.EQUIP, C.TIMERS].flatMap(o => Object.values(o));
function srcNote(name) { const it = NAMEDB().find(x => x.name === name || (x.brand + ' – ' + x.name) === name); return it && it.src ? `${it.src}${it.url ? ' · ' + it.url : ''}` : ''; }
function quickRows() {
  const Q = window.TuoiQuick, db = NAMEDB();
  return (Q && Q.bom || []).map(([name, q, note]) => {
    const m = String(q).match(/^([\d.,]+)\s*(.*)$/) || [0, '1', ''], it = db.find(x => x.name === name) || Object.values(C.TIMERS).find(t => t.name === name);
    return { group: /^Ống|^Dây/.test(name) ? 'Ống' : /Béc|Phun|Nhỏ giọt/i.test(name) ? 'Béc' : 'Vật tư', name, unit: m[2] || 'cái', qty: parseFloat(m[1].replace(',', '.')) || 0, price: it && it.price || 0, note: [note, it && it.src ? it.src + (it.url ? ' · ' + it.url : '') : ''].filter(Boolean).join(' · ') };
  });
}

/* ---------- Excel (.xlsx) ---------- */
const colL = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
function sheetXML(sh) {
  let r = '';
  sh.rows.forEach((row, ri) => {
    if (!row) return;
    r += `<row r="${ri + 1}"${sh.heights && sh.heights[ri] ? ` ht="${sh.heights[ri]}" customHeight="1"` : ''}>`;
    row.forEach((c, ci) => {
      if (c == null || c === '') return;
      const o = typeof c === 'object' ? c : { v: c }, ref = colL(ci) + (ri + 1), s = o.s ? ` s="${o.s}"` : '';
      if (o.f) r += `<c r="${ref}"${s}><f>${xml(o.f)}</f>${o.v != null ? `<v>${o.v}</v>` : ''}</c>`;
      else if (typeof o.v === 'number') r += `<c r="${ref}"${s}><v>${isFinite(o.v) ? o.v : 0}</v></c>`;
      else if (o.v == null) r += `<c r="${ref}"${s}/>`;
      else r += `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xml(o.v)}</t></is></c>`;
    });
    r += '</row>';
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${sh.freeze ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : ''}<sheetFormatPr defaultRowHeight="19.5"/><cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.round(w * 1.15 * 10) / 10}" customWidth="1"/>`).join('')}</cols><sheetData>${r}</sheetData>${sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.6" right="0.5" top="0.7" bottom="0.7" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${sh.land ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
/* kiểu ô: 0 thường · 1 tiêu đề lớn · 2 đầu bảng · 3 chữ có viền · 4 số nguyên #,##0 · 5 số 0.00 · 6 tổng chữ đậm · 7 tổng số đậm · 8 ghi chú nghiêng · 9 nhãn đậm · 10 số 0.0 */
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="#,##0.0"/></numFmts>
<fonts count="5"><font><sz val="13"/><name val="Times New Roman"/><family val="1"/></font><font><b/><sz val="13"/><color rgb="FF083554"/><name val="Times New Roman"/><family val="1"/></font><font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Times New Roman"/><family val="1"/></font><font><b/><sz val="13"/><name val="Times New Roman"/><family val="1"/></font><font><i/><sz val="13"/><color rgb="FF526472"/><name val="Times New Roman"/><family val="1"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0A62B5"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F1F8"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFB7C6D1"/></left><right style="thin"><color rgb="FFB7C6D1"/></right><top style="thin"><color rgb="FFB7C6D1"/></top><bottom style="thin"><color rgb="FFB7C6D1"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="11"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
async function xlsx(sheets) {
  const Z = await lib('zip'), z = new Z();
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  z.file('docProps/core.xml', core(project()));
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  z.file('xl/styles.xml', STYLES);
  sheets.forEach((s, i) => z.file(`xl/worksheets/sheet${i + 1}.xml`, sheetXML(s)));
  return z.generateAsync({ type: 'blob', mimeType: MIME.xlsx, compression: 'DEFLATE' });
}
const core = t => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xml(t)}</dc:title><dc:creator>Công cụ tưới tự động</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`;
function bomSheet(rows, title) {
  const R = [[{ v: title, s: 1 }], [{ v: 'Công trình: ' + project(), s: 9 }], [{ v: 'Ngày lập: ' + today() + ' · Đơn giá tham khảo thị trường, sửa trực tiếp ở cột F, thành tiền tự tính lại.', s: 8 }], null,
    ['STT', 'Nhóm', 'Tên vật tư, thiết bị', 'ĐVT', 'Số lượng', 'Đơn giá (đ)', 'Thành tiền (đ)', 'Ghi chú'].map(v => ({ v, s: 2 }))];
  const h0 = R.length;
  rows.forEach((r, i) => { const n = R.length + 1; R.push([{ v: i + 1, s: 4 }, { v: r.group, s: 3 }, { v: r.name, s: 3 }, { v: r.unit, s: 3 }, { v: r.qty, s: r.qty % 1 ? 5 : 4 }, { v: r.price, s: 4 }, { f: `E${n}*F${n}`, v: r.qty * r.price, s: 4 }, { v: r.note || '', s: 3 }]); });
  const a = h0 + 1, b = R.length, sum = rows.reduce((s, r) => s + r.qty * r.price, 0), t = R.length + 1;
  R.push([{ v: '', s: 6 }, { v: '', s: 6 }, { v: 'Cộng vật tư', s: 6 }, { v: '', s: 6 }, { v: '', s: 6 }, { v: '', s: 6 }, { f: rows.length ? `SUM(G${a}:G${b})` : '0', v: sum, s: 7 }, { v: '', s: 6 }]);
  R.push([{ v: '', s: 3 }, { v: '', s: 3 }, { v: 'Nhân công lắp đặt (ước 25%)', s: 3 }, { v: '%', s: 3 }, { v: 25, s: 4 }, { v: '', s: 3 }, { f: `G${t}*E${t + 1}/100`, v: sum * 0.25, s: 4 }, { v: 'sửa tỉ lệ ở cột E', s: 3 }]);
  R.push([{ v: '', s: 3 }, { v: '', s: 3 }, { v: 'Thuế VAT', s: 3 }, { v: '%', s: 3 }, { v: 10, s: 4 }, { v: '', s: 3 }, { f: `(G${t}+G${t + 1})*E${t + 2}/100`, v: sum * 1.25 * 0.1, s: 4 }, { v: '', s: 3 }]);
  R.push([{ v: '', s: 6 }, { v: '', s: 6 }, { v: 'TỔNG CỘNG', s: 6 }, { v: '', s: 6 }, { v: '', s: 6 }, { v: '', s: 6 }, { f: `G${t}+G${t + 1}+G${t + 2}`, v: sum * 1.375, s: 7 }, { v: '', s: 6 }]);
  return { name: 'Khối lượng', cols: [6, 12, 44, 7, 10, 13, 15, 30], rows: R, merges: ['A1:H1', 'A2:H2', 'A3:H3'], freeze: h0, land: true, heights: { 0: 26, [h0 - 1]: 36 } };
}
function tableSheet(name, title, head, body, cols, fmt) {
  const R = [[{ v: title, s: 1 }], [{ v: project() + ' · ' + today(), s: 8 }], null, head.map(v => ({ v, s: 2 }))];
  for (const r of body) R.push(r.map((v, i) => ({ v, s: typeof v === 'number' ? (fmt && fmt[i]) || (v % 1 ? 5 : 4) : 3 })));
  return { name, cols, rows: R, merges: [`A1:${colL(head.length - 1)}1`], freeze: 4, heights: { 0: 26, 3: 36 }, land: head.length > 7 };
}
function planWorkbook() {
  const { doc, R, G, IRR } = P(), sheets = [bomSheet(bomRows().map(r => r), 'BẢNG TÍNH KHỐI LƯỢNG VẬT TƯ HỆ THỐNG TƯỚI')];
  const zoneOf = it => { if (!G || !R || !R.ok) return ''; const r = R.emitters.find(e => e.id === it.id); return r && r.zone ? 'Khu ' + r.zone : ''; };
  const ST = { ok: 'Đủ áp', low: 'Thiếu áp', dry: 'Không ra nước', high: 'Quá áp', off: 'Khu tắt' };
  const em = doc.items.filter(i => i.kind === 'emitter').map((it, i) => {
    const sp = C.EMITTERS[it.em] || {}, r = R && R.ok ? R.emitters.find(e => e.id === it.id) : null;
    return [i + 1, sp.name || it.em, sp.cat || '', zoneOf(it), +(+it.x).toFixed(2), +(+it.y).toFixed(2), +(+it.z || 0).toFixed(2), r ? +(r.Pe / BAR).toFixed(2) : '', r ? +r.q.toFixed(2) : '', r && r.r ? +r.r.toFixed(2) : '', r ? ST[r.st] : ''];
  });
  sheets.push(tableSheet('Béc tưới', 'DANH SÁCH BÉC TƯỚI VÀ KẾT QUẢ THỦY LỰC', ['STT', 'Loại béc', 'Nhóm', 'Khu', 'X (m)', 'Y (m)', 'Cao độ Z (m)', 'Áp (bar)', 'Lưu lượng (L/h)', 'Bán kính (m)', 'Trạng thái'], em, [6, 40, 16, 8, 9, 9, 11, 10, 13, 12, 14], { 4: 5, 5: 5, 6: 5, 7: 5, 8: 5, 9: 5 }));
  const pipes = doc.pipes.map((p, i) => {
    const L = p.pts.reduce((s, q, j) => j ? s + Math.hypot(q[0] - p.pts[j - 1][0], q[1] - p.pts[j - 1][1], (q[2] || 0) - (p.pts[j - 1][2] || 0)) : 0, 0);
    const ed = R && R.ok ? R.edges.filter(e => e.pid === p.id) : [], q = ed.length ? Math.max(...ed.map(e => e.q)) : 0, v = ed.length ? Math.max(...ed.map(e => e.v)) : 0;
    const zs = p.pts.map(x => x[2] || 0);
    return [i + 1, (C.PIPES[p.type] || {}).name || p.type, p.label || '', +L.toFixed(2), +Math.min(...zs).toFixed(2), +Math.max(...zs).toFixed(2), +(q / 60).toFixed(2), +v.toFixed(2)];
  });
  for (const x of pipeLengths()) if (!doc.pipes.some(p => p.type === x.t)) pipes.push(['', x.p.name, 'Dây nối béc (tự tính)', +x.L.toFixed(2), '', '', '', '']);
  sheets.push(tableSheet('Ống', 'ĐƯỜNG ỐNG TRÊN MẶT BẰNG', ['STT', 'Loại ống', 'Ghi chú', 'Dài (m)', 'Z thấp (m)', 'Z cao (m)', 'Q lớn nhất (L/ph)', 'Vận tốc max (m/s)'], pipes, [6, 40, 28, 10, 11, 11, 15, 15], { 3: 5, 4: 5, 5: 5, 6: 5, 7: 5 }));
  if (IRR) sheets.push(tableSheet('Vùng tưới', 'VÙNG TƯỚI VÀ THỜI GIAN TƯỚI', ['STT', 'Vùng', 'Cây trồng', 'Diện tích (m²)', 'Số béc', 'Lưu lượng (L/h)', 'Cường độ (mm/h)', 'Nhu cầu (mm/ngày)', 'Thời gian (phút/ngày)'],
    IRR.areas.map((a, i) => { const ar = doc.areas.find(x => x.id === a.id) || {}; return [i + 1, a.name, ar.plant || '', +a.A.toFixed(2), a.n, +a.Lh.toFixed(1), +a.rate.toFixed(2), +(+a.need).toFixed(1), a.minutes ? Math.round(a.minutes) : '']; }), [6, 24, 22, 14, 9, 14, 14, 16, 18], { 3: 5, 5: 10, 6: 5, 7: 10 }));
  sheets.push({ name: 'Thông số', cols: [32, 70], rows: [[{ v: 'THÔNG SỐ HỆ THỐNG', s: 1 }], null, ...summary().map(([a, b]) => [{ v: a, s: 6 }, { v: b, s: 3 }]), null, [{ v: 'Cảnh báo, lưu ý', s: 9 }], ...warnings().map(w => [{ v: { bad: 'Lỗi', warn: 'Lưu ý', info: 'Tin' }[w.lvl], s: 3 }, { v: w.text, s: 3 }])], merges: ['A1:B1'] });
  return xlsx(sheets);
}

/* ---------- Word (.docx) ---------- */
const W_NS = 'xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const run = (t, o = {}) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.c ? `<w:color w:val="${o.c}"/>` : ''}${o.sz ? `<w:sz w:val="${o.sz}"/>` : ''}</w:rPr><w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
const para = (t, o = {}) => `<w:p><w:pPr>${o.st ? `<w:pStyle w:val="${o.st}"/>` : ''}${o.al ? `<w:jc w:val="${o.al}"/>` : ''}${o.keep ? '<w:keepNext/>' : ''}</w:pPr>${Array.isArray(t) ? t.join('') : run(t, o)}</w:p>`;
const W_USE = 16838 - 1701 - 1134;
function wtable(head, body, widths, o = {}) {
  const t0 = widths.reduce((s, w) => s + w, 0); widths = widths.map(w => Math.floor(w * W_USE / t0)); const tw = widths.reduce((s, w) => s + w, 0);
  const cell = (v, w, h, right) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${h ? '<w:shd w:val="clear" w:color="auto" w:fill="0A62B5"/>' : ''}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40" w:line="252" w:lineRule="auto"/>${right ? '<w:jc w:val="right"/>' : ''}</w:pPr>${run(v, h ? { b: 1, c: 'FFFFFF' } : o.boldLast && o._last ? { b: 1 } : {})}</w:p></w:tc>`;
  const num = v => typeof v === 'number';
  let x = `<w:tbl><w:tblPr><w:tblW w:w="${tw}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:color="B7C6D1"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
  x += `<w:tr><w:trPr><w:tblHeader/></w:trPr>${head.map((h, i) => cell(h, widths[i], 1)).join('')}</w:tr>`;
  body.forEach((r, ri) => { o._last = ri === body.length - 1; x += `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((v, i) => cell(num(v) ? fm(v, v % 1 ? 2 : 0) : v, widths[i], 0, num(v))).join('')}</w:tr>`; });
  return x + '</w:tbl>' + para('');
}
let picId = 0;
function wpic(rid, svgRid, wCm, hCm, name) {
  const cx = Math.round(wCm * 360000), cy = Math.round(hCm * 360000), id = ++picId;
  return `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${name}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}">${svgRid ? `<a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="${svgRid}"/></a:ext></a:extLst>` : ''}</a:blip><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
const DSTYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:szCs w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="120" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="120" w:after="60"/></w:pPr><w:rPr><w:b/><w:caps/><w:color w:val="083554"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="0A62B5"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:before="60" w:after="200"/></w:pPr><w:rPr><w:i/><w:color w:val="526472"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style></w:styles>`;
async function docx() {
  const Z = await lib('zip'), z = new Z(), media = [], { doc, IRR } = P();
  const plan = planSheet(false), sch = schSheet(false);
  const planPng = await png(plan.el, plan.W, plan.H, Math.min(2, 4200 / plan.W)), schPng = await png(sch.el, sch.w, sch.h, Math.min(2.5, 3000 / sch.w));
  media.push(['plan.png', planPng], ['plan.svg', ser(plan.el)], ['sch.png', schPng], ['sch.svg', ser(sch.el)]);
  const usable = W_USE / 567, rels = media.map((m, i) => `<Relationship Id="rIdM${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m[0]}"/>`).join('');
  let b = para('THUYẾT MINH THIẾT KẾ HỆ THỐNG TƯỚI TỰ ĐỘNG', { st: 'Title' }) + para(project() + ' · ' + today(), { al: 'center', c: '526472' });
  b += para('1. Thông số chung', { st: 'Heading1' }) + wtable(['Hạng mục', 'Giá trị'], summary(), [4500, 10500]);
  b += para('2. Mặt bằng hệ thống', { st: 'Heading1' }) + wpic('rIdM1', 'rIdM2', usable * (plan.w >= plan.h ? 0.82 : 0.62), usable * (plan.w >= plan.h ? 0.82 : 0.62) * plan.h / plan.w, 'Mặt bằng') + para(`Hình 1. Mặt bằng hệ thống tưới, tỉ lệ 1:${plan.N} trên khổ ${plan.o.paper}`, { st: 'Caption' });
  const sw = usable, sh = Math.min(15.5, sw * sch.h / sch.w), sww = sh * sch.w / sch.h;
  b += para('3. Sơ đồ nguyên lý', { st: 'Heading1' }) + wpic('rIdM3', 'rIdM4', sww, sh, 'Sơ đồ nguyên lý') + para('Hình 2. Sơ đồ nguyên lý: nguồn nước – bơm – lọc – van khu – đường ống – béc', { st: 'Caption' });
  const rows = bomRows(), tot = rows.reduce((s, r) => s + r.qty * r.price, 0);
  b += para('4. Bảng tính khối lượng vật tư', { st: 'Heading1' }) + wtable(['STT', 'Nhóm', 'Tên vật tư', 'ĐVT', 'SL', 'Đơn giá (đ)', 'Thành tiền (đ)'],
    rows.map((r, i) => [i + 1, r.group, r.name, r.unit, r.qty, r.price, r.qty * r.price]).concat([['', '', 'Cộng vật tư (giá tham khảo)', '', '', '', tot]]), [850, 1500, 5700, 900, 1100, 1900, 2300], { boldLast: 1 });
  if (IRR && IRR.areas.length) b += para('5. Vùng tưới và thời gian tưới', { st: 'Heading1' }) + wtable(['Vùng', 'Cây trồng', 'Diện tích (m²)', 'Số béc', 'Cường độ (mm/h)', 'Nhu cầu (mm/ngày)', 'Thời gian (phút)'],
    IRR.areas.map(a => [a.name, (doc.areas.find(x => x.id === a.id) || {}).plant || '', +a.A.toFixed(1), a.n, +a.rate.toFixed(1), +(+a.need).toFixed(1), a.minutes ? Math.round(a.minutes) : '–']), [3000, 3000, 1800, 1200, 2000, 2200, 2200]);
  b += para('6. Béc tưới theo loại', { st: 'Heading1' }) + wtable(['Loại béc', 'Kiểu tưới', 'Số lượng', 'Đang chạy', 'Tổng L/h', 'Áp thấp – cao (bar)', 'Đủ áp'],
    emitterGroups().map(g => [g.sp.name, C.PATTERNS[g.sp.pat] || '', g.n, g.on, +g.q.toFixed(1), g.on ? `${fm(g.Pmin / BAR, 2)} – ${fm(g.Pmax / BAR, 2)}` : '–', `${g.ok}/${g.on}`]), [5200, 2200, 1200, 1300, 1400, 2300, 1300]);
  const w = warnings();
  b += para('7. Lưu ý kỹ thuật', { st: 'Heading1' }) + (w.length ? w.map(x => para([run(({ bad: 'Lỗi: ', warn: 'Lưu ý: ', info: 'Thông tin: ' })[x.lvl], { b: 1 }), run(x.text)])).join('') : para('Không có cảnh báo thủy lực.'));
  b += para('Thông số thiết bị và đơn giá là giá trị tham khảo; kiểm tra lại theo catalogue hãng và báo giá thực tế trước khi thi công.', { i: 1, c: '526472' });
  const body = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W_NS}><w:body>${b}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="svg" ContentType="image/svg+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  z.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  z.file('docProps/core.xml', core(project()));
  z.file('word/document.xml', body);
  z.file('word/styles.xml', DSTYLES);
  z.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${rels}</Relationships>`);
  for (const [n, d] of media) z.file('word/media/' + n, d);
  return z.generateAsync({ type: 'blob', mimeType: MIME.docx, compression: 'DEFLATE' });
}

/* ---------- PDF ---------- */
async function pdfDoc(w, h, ff) {
  await lib('pdf'); await Promise.all([lib('table'), lib('svg')]);
  w = w || 420; h = h || 297;
  const { jsPDF } = window.jspdf, pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'mm', format: [w, h], compress: true });
  pdf.addFileToVFS('BeVietnamPro-Regular.ttf', await font('Regular')); pdf.addFont('BeVietnamPro-Regular.ttf', PDFFONT, 'normal');
  pdf.addFileToVFS('BeVietnamPro-Bold.ttf', await font('Bold')); pdf.addFont('BeVietnamPro-Bold.ttf', PDFFONT, 'bold');
  ff = ffKey(ff || popt().ff);
  if (ff !== 'bvp') { const nm = ffPDF(ff), file = FONTS[ff][2]; for (const [w0, st] of [['Regular', 'normal'], ['Bold', 'bold']]) { pdf.addFileToVFS(`${file}-${w0}.ttf`, await font(w0, file)); pdf.addFont(`${file}-${w0}.ttf`, nm, st); } }
  pdf.setFont(PDFFONT, 'normal');
  pdf.setProperties({ title: project(), subject: 'Hồ sơ hệ thống tưới tự động', creator: 'Công cụ tưới tự động' });
  return pdf;
}
async function drawSvg(pdf, el, x, y, w, h) {
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:10px;height:10px;overflow:hidden';
  box.appendChild(el); document.body.appendChild(box);
  try { const S = window.svg2pdf; await (S && S.svg2pdf ? S.svg2pdf(el, pdf, { x, y, width: w, height: h }) : pdf.svg(el, { x, y, width: w, height: h })); }
  finally { box.remove(); }
}
function tablePage(pdf, title, head, body, opt = {}) {
  pdf.addPage('a4', 'portrait'); pdf.setFont(ffPDF(popt().ff), 'bold'); pdf.setFontSize(14); pdf.setTextColor(8, 53, 84); pdf.text(title, 14, 18);
  pdf.setFont(ffPDF(popt().ff), 'normal'); pdf.setFontSize(9); pdf.setTextColor(82, 100, 114); pdf.text(project() + ' · ' + today(), 14, 24);
  pdf.autoTable(Object.assign({ head: [head], body, startY: 29, theme: 'grid', margin: { left: 12, right: 12 },
    styles: { font: ffPDF(popt().ff), fontSize: 8.5, cellPadding: 1.6, lineColor: [183, 198, 209], textColor: [15, 29, 40] },
    headStyles: { font: ffPDF(popt().ff), fontStyle: 'bold', fillColor: [10, 98, 181], textColor: 255 }, alternateRowStyles: { fillColor: [244, 248, 251] } }, opt));
}
const n0 = v => v === '' || v == null ? '' : fm(v, 0), n2 = v => v === '' || v == null ? '' : fm(v, v % 1 ? 2 : 0);
async function fullPdf() {
  const plan = planSheet(true), pdf = await pdfDoc(plan.w, plan.h);
  await drawSvg(pdf, plan.el, 0, 0, plan.w, plan.h);
  if (window.TuoiElev && P().doc.levels && P().doc.levels.length) { const e = elevSheet(true); pdf.addPage([e.w, e.h], e.w >= e.h ? 'landscape' : 'portrait'); await drawSvg(pdf, e.el, 0, 0, e.w, e.h); }
  pdf.addPage('a3', 'landscape');
  const sch = schSheet(true), r = Math.min(400 / sch.w, 277 / sch.h);
  await drawSvg(pdf, sch.el, (420 - sch.w * r) / 2, 10, sch.w * r, sch.h * r);
  const rows = bomRows(), tot = rows.reduce((s, x) => s + x.qty * x.price, 0);
  tablePage(pdf, 'BẢNG TÍNH KHỐI LƯỢNG VẬT TƯ', ['STT', 'Nhóm', 'Tên vật tư', 'ĐVT', 'SL', 'Đơn giá', 'Thành tiền'],
    rows.map((x, i) => [i + 1, x.group, x.name, x.unit, n2(x.qty), n0(x.price), n0(x.qty * x.price)]).concat([[{ content: 'Cộng vật tư (đồng, giá tham khảo)', colSpan: 6, styles: { fontStyle: 'bold', halign: 'right' } }, { content: n0(tot), styles: { fontStyle: 'bold' } }]]),
    { columnStyles: { 0: { cellWidth: 9, halign: 'right' }, 1: { cellWidth: 20 }, 3: { cellWidth: 11 }, 4: { cellWidth: 12, halign: 'right' }, 5: { cellWidth: 20, halign: 'right' }, 6: { cellWidth: 24, halign: 'right' } } });
  let y = pdf.lastAutoTable.finalY + 10;
  const { IRR, doc } = P();
  pdf.autoTable({ head: [['Thông số', 'Giá trị']], body: summary(), startY: y, theme: 'grid', margin: { left: 12, right: 12 }, styles: { font: ffPDF(popt().ff), fontSize: 8.5, cellPadding: 1.6 }, headStyles: { font: ffPDF(popt().ff), fontStyle: 'bold', fillColor: [10, 98, 181] }, columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' } } });
  tablePage(pdf, 'BÉC TƯỚI THEO LOẠI', ['Loại béc', 'Kiểu tưới', 'SL', 'Tổng L/h', 'Áp (bar)', 'Đủ áp'],
    emitterGroups().map(g => [g.sp.name, C.PATTERNS[g.sp.pat] || '', g.n, fm(g.q, 1), g.on ? `${fm(g.Pmin / BAR, 2)}–${fm(g.Pmax / BAR, 2)}` : '–', `${g.ok}/${g.on}`]));
  if (IRR && IRR.areas.length) {
    y = pdf.lastAutoTable.finalY + 10;
    pdf.autoTable({ head: [['Vùng', 'Cây', 'Diện tích m²', 'Số béc', 'mm/h', 'Nhu cầu mm', 'Phút/ngày']], body: IRR.areas.map(a => [a.name, (doc.areas.find(x => x.id === a.id) || {}).plant || '', fm(a.A, 1), a.n, fm(a.rate, 1), fm(+a.need, 1), a.minutes ? fm(a.minutes, 0) : '–']), startY: y, theme: 'grid', margin: { left: 12, right: 12 }, styles: { font: ffPDF(popt().ff), fontSize: 8.5, cellPadding: 1.6 }, headStyles: { font: ffPDF(popt().ff), fontStyle: 'bold', fillColor: [29, 122, 56] } });
  }
  const w = warnings();
  if (w.length) { y = pdf.lastAutoTable.finalY + 10; pdf.autoTable({ head: [['Mức', 'Lưu ý kỹ thuật']], body: w.map(x => [{ bad: 'Lỗi', warn: 'Lưu ý', info: 'Tin' }[x.lvl], x.text]), startY: y, theme: 'grid', margin: { left: 12, right: 12 }, styles: { font: ffPDF(popt().ff), fontSize: 8.5, cellPadding: 1.6 }, headStyles: { font: ffPDF(popt().ff), fontStyle: 'bold', fillColor: [163, 80, 10] }, columnStyles: { 0: { cellWidth: 16 } } }); }
  return pdf.output('blob');
}
async function schPdf() {
  const pdf = await pdfDoc(), sch = schSheet(true), r = Math.min(400 / sch.w, 277 / sch.h);
  await drawSvg(pdf, sch.el, (420 - sch.w * r) / 2, 10, sch.w * r, sch.h * r);
  return pdf.output('blob');
}
const csv = rows => '﻿' + rows.map(r => r.map(v => { const s = String(v == null ? '' : v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');

/* ---------- Nút bấm ---------- */
const JOBS = {
  'plan-svg': async () => save(`ban-ve-${slug(project())}.svg`, await svgFont(planSheet(false).el, popt().ff)),
  'plan-pdf': async () => save(`ho-so-${slug(project())}.pdf`, await fullPdf()),
  'docx': async () => save(`thuyet-minh-${slug(project())}.docx`, await docx()),
  'xlsx': async () => save(`khoi-luong-${slug(project())}.xlsx`, await planWorkbook()),
  'csv': async () => save(`khoi-luong-${slug(project())}.csv`, csv([['STT', 'Nhóm', 'Tên vật tư', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền']].concat(bomRows().map((r, i) => [i + 1, r.group, r.name, r.unit, r.qty, r.price, r.qty * r.price])))),
  'elev-svg': async () => save(`mat-dung-${slug(project())}.svg`, await svgFont(elevSheet(false).el, popt().ff)),
  'elev-pdf': async () => save(`mat-dung-${slug(project())}.pdf`, await elevPdf()),
  'sch-svg': async () => save(`so-do-nguyen-ly-${slug(project())}.svg`, ser(schSheet(false).el)),
  'sch-pdf': async () => save(`so-do-nguyen-ly-${slug(project())}.pdf`, await schPdf()),
  'plan-4k': async () => save(`mat-bang-4k-${slug(project())}.png`, await image4k('plan')),
  'elev-4k': async () => save(`mat-dung-4k-${slug(project())}.png`, await image4k('elev')),
  '3d-4k': async () => save(`phoi-canh-3d-4k-${slug(project())}.png`, await image4k('3d')),
  'sch-png': async () => { const s = schSheet(false); return save(`so-do-nguyen-ly-${slug(project())}.png`, await png(s.el, s.w, s.h, 2)); },
  'q-xlsx': async () => save('khoi-luong-tinh-nhanh.xlsx', await xlsx([bomSheet(quickRows(), 'BẢNG KHỐI LƯỢNG VẬT TƯ (TÍNH NHANH)')])),
  'q-csv': async () => save('khoi-luong-tinh-nhanh.csv', csv([['Vật tư', 'Số lượng', 'ĐVT', 'Đơn giá', 'Ghi chú']].concat(quickRows().map(r => [r.name, r.qty, r.unit, r.price, r.note]))))
};
let busy = false;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ex]'); if (!b || busy) return;
  const job = JOBS[b.dataset.ex]; if (!job) return;
  if (!/^q-/.test(b.dataset.ex) && !(P() && P().G)) { toast('Bản vẽ chưa có dữ liệu để xuất'); return; }
  busy = true; const t0 = b.textContent; b.disabled = true; b.textContent = 'Đang xuất…';
  try { await job(); toast('Đã xuất tệp'); }
  catch (err) { console.error(err); toast('Không xuất được: ' + (err && err.message || err), true); }
  finally { busy = false; b.disabled = false; b.textContent = t0; }
});
document.addEventListener('input', e => { if (e.target.id === 'exName' && P()) P().doc.name = e.target.value; });
document.addEventListener('plan:calc', () => { const el = $('#exName'); if (el && document.activeElement !== el && P()) el.value = P().doc.name || ''; });

dl();
window.TuoiExport = { FONTS, svgFont, FMM0, FMM_MIN, FMM_MAX, image4k, save, planSheet, elevSheet, buildSheet, sheetPdf, popt, sheetLayout, PAPERS, PEN0, PEN_NAMES, TB_NAMES, SHEET0, SCALES_ALL, slug, project, schSheet, planWorkbook, docx, fullPdf, xlsx, bomRows, quickRows, summary, ser, lib };
})();
