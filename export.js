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
async function font(w) {
  if (fontCache[w]) return fontCache[w];
  const r = await fetch(`fonts/BeVietnamPro-${w}.ttf`); if (!r.ok) throw new Error('Không đọc được phông chữ');
  return fontCache[w] = b64(await r.arrayBuffer());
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
  ['.gh', { opacity: '0.18' }], ['.pw', { fill: 'none', 'stroke-width': '0.9', 'stroke-dasharray': '3 2' }], ['.pw.ok', { stroke: '#1e7fe0' }], ['.pw.no', { stroke: '#e0352b' }]
];
const ELEV_STYLE = [
  ['.earth', { fill: '#efe6d6' }], ['.gline', { stroke: '#7a6a52', 'stroke-width': '1.6' }],
  ['.slab', { fill: '#cfd6dc' }], ['.lvline', { stroke: '#8796a1', 'stroke-width': '0.8', 'stroke-dasharray': '8 5' }],
  ['.lvmark', { fill: 'none', stroke: '#0f1d28', 'stroke-width': '1' }], ['.lvt', { 'font-size': '11', 'font-weight': '700', fill: '#0f1d28' }],
  ['.lvz', { 'font-size': '10.5', fill: '#526472' }], ['.lvh', { 'font-size': '10.5', fill: '#526472' }],
  ['.ewall', { fill: '#78848e', 'fill-opacity': '0.12', stroke: '#9aa7b2', 'stroke-width': '0.8' }], ['.ewall.rail', { fill: 'none', 'stroke-dasharray': '4 3' }],
  ['.earea', { fill: '#1d7a38', 'fill-opacity': '0.55' }],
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
function standalone(root, map, k, pdf) {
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

/* ---------- Bản vẽ mặt bằng khổ A3 ---------- */
function planSheet(pdf) {
  const T = P(), [a, b, c, d] = T.bounds(), pad = 1.2;
  const ax = 14 * MM, ay = 14 * MM, aw = 287 * MM, ah = 269 * MM;     // khung vẽ
  const want = +(($('#exScale') || {}).value || 0);
  let N = want;
  if (!N) { N = SCALES[SCALES.length - 1]; for (const n of SCALES) { const s = 1000 / n * MM; if ((c - a + 2 * pad) * s <= aw && (d - b + 2 * pad) * s <= ah - 30) { N = n; break; } } }
  const s = 1000 / N * MM, k = 1 / s;
  const V = { s, tx: ax + aw / 2 - (a + c) / 2 * s, ty: ay + (ah - 24) / 2 - (b + d) / 2 * s, W: PW, H: PH };
  const dwg = unvar(T.drawExport(V));
  const px = 305 * MM, pw = 101 * MM;
  let h = `<rect x="0" y="0" width="${PW}" height="${PH}" fill="#ffffff"/>`;
  h += `<rect x="${10 * MM}" y="${10 * MM}" width="${400 * MM}" height="${277 * MM}" fill="none" stroke="#0f1d28" stroke-width="1.6"/>`;
  h += `<path d="M${px - 3 * MM} ${10 * MM}V${287 * MM}" stroke="#0f1d28" stroke-width="1"/>`;
  h += `<clipPath id="dclip"><rect x="${ax - 2 * MM}" y="${ay - 2 * MM}" width="${aw + 4 * MM}" height="${ah + 4 * MM}"/></clipPath><g clip-path="url(#dclip)" id="dwg">${dwg}</g>`;
  // thước tỉ lệ + mũi tên bắc
  const L = [1, 2, 5, 10, 20, 50, 100].find(x => x * s >= 70) || 100, sx = ax + 4 * MM, sy = ay + ah - 8 * MM, seg = L * s / 4;
  for (let i = 0; i < 4; i++) h += `<rect x="${sx + i * seg}" y="${sy}" width="${seg}" height="5" fill="${i % 2 ? '#ffffff' : '#0f1d28'}" stroke="#0f1d28" stroke-width="0.7"/>`;
  h += `<text x="${sx}" y="${sy - 4}" font-size="9" fill="#0f1d28">0</text><text x="${sx + L * s}" y="${sy - 4}" font-size="9" fill="#0f1d28" text-anchor="middle">${L} m</text><text x="${sx + L * s + 10}" y="${sy + 6}" font-size="10" font-weight="700" fill="#0f1d28">TỈ LỆ 1:${N}</text>`;
  const nx = ax + aw - 10 * MM, ny = ay + 12 * MM;
  h += `<g transform="translate(${nx} ${ny})"><circle r="16" fill="none" stroke="#0f1d28" stroke-width="0.8"/><path d="M0 -14L6 8L0 3L-6 8Z" fill="#0f1d28"/><text y="-19" text-anchor="middle" font-size="11" font-weight="700" fill="#0f1d28">B</text></g>`;
  // khung chú thích
  let y = 18 * MM; const tx = px + 2 * MM, row = 15;
  const line = (t, o = {}) => { h += `<text x="${o.x || tx}" y="${y}" font-size="${o.fs || 9.5}"${o.b ? ' font-weight="700"' : ''} fill="${o.c || '#0f1d28'}">${xml(t)}</text>`; };
  const cut = (s, n) => (s = String(s)).length > n ? s.slice(0, n - 1) + '…' : s;
  line('CHÚ THÍCH', { b: 1, fs: 12 }); y += 18;
  line('Ống và dây', { b: 1 }); y += row;
  for (const x of pipeLengths().slice(0, 10)) { h += `<path d="M${tx} ${y - 3.5}H${tx + 26}" stroke="${T.pipeCol(x.t)}" stroke-width="${Math.min(5, T.pipeW(x.t))}" stroke-linecap="round"/>`; line(`${cut(x.p.name.replace(/^Ống |^Dây /, ''), 34)} — ${fm(x.L, 1)} m`, { x: tx + 32 }); y += row; }
  y += 4; line('Béc tưới', { b: 1 }); y += row;
  for (const g of emitterGroups().slice(0, 12)) { h += `<circle cx="${tx + 13}" cy="${y - 3.5}" r="5" fill="#2fbf5b" stroke="#ffffff" stroke-width="1"/>`; line(`${g.n} × ${cut(g.sp.name, 32)}${g.sp.r && !g.sp.inline ? ` · R ${fm(g.sp.r, 1)} m` : ''}`, { x: tx + 32 }); y += row; }
  y += 4; line('Thiết bị', { b: 1 }); y += row + 4;
  for (const x of devices().slice(0, 12)) { h += `<g transform="translate(${tx + 13} ${y - 5}) scale(0.75)">${unvar(T.icon(x.kind, x.it)).replace(/<text[^>]*>K[^<]*<\/text>/, '')}</g>`; line(`${x.n} × ${DEVN[x.kind] || x.kind}`, { x: tx + 32 }); y += row + 5; }
  y += 2; line('Ký hiệu khác', { b: 1 }); y += row;
  const sym = [
    [y => `<circle cx="${tx + 13}" cy="${y - 3.5}" r="7" fill="#3898ec" fill-opacity="0.12" stroke="#3898ec" stroke-opacity="0.6" stroke-width="0.7"/>`, 'Vùng phun theo bán kính thực'],
    [y => `<rect x="${tx + 2}" y="${y - 9}" width="22" height="11" fill="#1d7a38" fill-opacity="0.08" stroke="#1d7a38" stroke-width="1" stroke-dasharray="4 3"/>`, 'Vùng tưới (diện tích, thời gian)'],
    [y => `<path d="M${tx + 8} ${y - 9}V${y + 1}H${tx + 18}" fill="none" stroke="#d4541b" stroke-width="2"/>`, 'Co, tê, bịt, khởi thủy (phụ kiện)'],
    [y => `<path d="M${tx} ${y - 3.5}H${tx + 26}" stroke="#7d4fd8" stroke-width="0.8" stroke-dasharray="2 3"/>`, 'Dây điều khiển van'],
    [y => `<path d="M${tx} ${y - 3.5}H${tx + 26}" stroke="#111" stroke-width="0.9" stroke-dasharray="3 2"/>`, 'Dây nối béc (4/7, 6/8 mm)']
  ];
  for (const [g, t] of sym) { h += g(y); line(t, { x: tx + 32 }); y += row; }
  y += 2; line('Màu béc: xanh đủ áp · cam thiếu · đỏ khô · tím quá áp', { fs: 8.5, c: '#526472' }); y += 18;
  // thông số chính
  line('THÔNG SỐ CHÍNH', { b: 1, fs: 11 }); y += 15;
  const sm = summary().filter(r => !/^(Công trình|Ngày lập)$/.test(r[0]));
  for (const [kk, v] of sm) { if (y > 228 * MM) break; line(cut(kk + ': ' + v, 62), { fs: 8.5 }); y += 12; }
  // khung tên
  const by = 232 * MM, bw = 400 * MM + 10 * MM - (px - 3 * MM);
  const bx = px - 3 * MM, rows = [['CÔNG TRÌNH', project()], ['HẠNG MỤC', 'Mặt bằng hệ thống tưới tự động'], ['TỈ LỆ', `1:${N} (khổ A3)`], ['NGÀY', today()], ['THIẾT KẾ', ''], ['KIỂM TRA', ''], ['BẢN VẼ SỐ', 'TT-01']];
  const rh = (287 * MM - by) / rows.length;
  h += `<rect x="${bx}" y="${by}" width="${bw}" height="${287 * MM - by}" fill="#ffffff" stroke="#0f1d28" stroke-width="1"/>`;
  rows.forEach(([kk, v], i) => {
    const yy = by + i * rh;
    if (i) h += `<path d="M${bx} ${yy}H${bx + bw}" stroke="#0f1d28" stroke-width="0.5"/>`;
    h += `<text x="${bx + 2 * MM}" y="${yy + rh / 2 + 3}" font-size="8" fill="#526472">${kk}</text><text x="${bx + 24 * MM}" y="${yy + rh / 2 + 3.5}" font-size="${i ? 9.5 : 10.5}"${i < 2 ? ' font-weight="700"' : ''} fill="#0f1d28">${xml(cut(v, 44))}</text>`;
  });
  h += `<path d="M${bx + 22 * MM} ${by}V${287 * MM}" stroke="#0f1d28" stroke-width="0.5"/>`;
  const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 ${PW.toFixed(2)} ${PH.toFixed(2)}" font-family="${pdf ? PDFFONT : FONT}">${h}</svg>`);
  standalone(el.querySelector('#dwg'), PLAN_STYLE, k, pdf);
  standalone(el, [], 1, pdf);
  return { el, N };
}

/* ---------- Mặt đứng khổ A3 ---------- */
function elevSheet(pdf) {
  const E = window.TuoiElev, [u0, z0, u1, z1] = E.extent(), ax = 16 * MM, ay = 16 * MM, aw = 283 * MM, ah = 265 * MM;
  const want = +(($('#exScale') || {}).value || 0), padU = 3.2, padZ = 1.5;
  let N = want;
  if (!N) { N = SCALES[SCALES.length - 1]; for (const n of SCALES) { const s = 1000 / n * MM; if ((u1 - u0 + 2 * padU) * s <= aw && (z1 - z0 + 2 * padZ) * s <= ah - 20) { N = n; break; } } }
  const s = 1000 / N * MM;
  const V = { s, tx: ax + 30 * MM + (aw - 30 * MM) / 2 - (u0 + u1) / 2 * s, ty: ay + ah / 2 + (z0 + z1) / 2 * s, W: PW, H: PH };
  const dwg = unvar(E.svg(V));
  const px = 305 * MM;
  let h = `<rect x="0" y="0" width="${PW}" height="${PH}" fill="#ffffff"/><rect x="${10 * MM}" y="${10 * MM}" width="${400 * MM}" height="${277 * MM}" fill="none" stroke="#0f1d28" stroke-width="1.6"/><path d="M${px - 3 * MM} ${10 * MM}V${287 * MM}" stroke="#0f1d28" stroke-width="1"/>`;
  h += `<clipPath id="eclip"><rect x="${ax - 4 * MM}" y="${ay - 4 * MM}" width="${aw + 6 * MM}" height="${ah + 6 * MM}"/></clipPath><g clip-path="url(#eclip)" id="edwg">${dwg}</g>`;
  let y = 18 * MM; const tx = px + 2 * MM, row = 14, cut = (t, n) => (t = String(t)).length > n ? t.slice(0, n - 1) + '…' : t;
  const line = (t, o = {}) => { h += `<text x="${o.x || tx}" y="${y}" font-size="${o.fs || 9.5}"${o.b ? ' font-weight="700"' : ''} fill="${o.c || '#0f1d28'}">${xml(t)}</text>`; };
  line('ÁP LỰC THEO TẦNG', { b: 1, fs: 12 }); y += 18;
  for (const r of E.byLevel().filter(r => r.em.length)) {
    const on = r.em.filter(e => e.st !== 'off');
    if (!on.length) { line(`${r.l.name}: ${r.em.length} béc · khu tắt`); y += row; continue; }
    const lo = Math.min(...on.map(e => e.Pe)) / BAR, hi = Math.max(...on.map(e => e.Pe)) / BAR, bad = on.filter(e => e.st !== 'ok').length;
    line(cut(`${r.l.name} (+${fm(r.l.z, 2)} m): ${on.length} béc · ${fm(lo, 2)}–${fm(hi, 2)} bar`, 58), { c: bad ? '#a3500a' : '#0f1d28' }); y += row;
  }
  y += 6; line('KÝ HIỆU', { b: 1, fs: 11 }); y += 16;
  const sym = [
    [yy => `<path d="M${tx + 13} ${yy + 2}V${yy - 10}" stroke="#3898ec" stroke-opacity="0.55" stroke-width="3.5"/>`, 'Cột áp còn lại tại béc (1 m = 0,1 bar)'],
    [yy => `<circle cx="${tx + 13}" cy="${yy - 3.5}" r="4.5" fill="#2fbf5b" stroke="#ffffff"/>`, 'Béc: xanh đủ áp, cam thiếu, tím quá áp'],
    [yy => `<rect x="${tx + 2}" y="${yy - 6}" width="22" height="5" fill="#cfd6dc"/>`, 'Sàn tầng, cao độ hoàn thiện'],
    [yy => `<path d="M${tx} ${yy - 3.5}H${tx + 26}" stroke="#8d99a3" stroke-width="3"/>`, 'Ống đứng, ống nhánh theo màu loại ống']
  ];
  for (const [g, t] of sym) { h += g(y); line(t, { x: tx + 32 }); y += row + 2; }
  y += 6; line('THÔNG SỐ CHÍNH', { b: 1, fs: 11 }); y += 15;
  for (const [kk, v] of summary().filter(r => !/^(Công trình|Ngày lập)$/.test(r[0]))) { if (y > 228 * MM) break; line(cut(kk + ': ' + v, 62), { fs: 8.5 }); y += 12; }
  const by = 232 * MM, bx = px - 3 * MM, bw = 410 * MM - bx, rows = [['CÔNG TRÌNH', project()], ['HẠNG MỤC', `Mặt đứng hệ thống tưới (${E.dirName || (E.dir === 'x' ? 'mặt chính' : 'mặt bên')})`], ['TỈ LỆ', `1:${N} (khổ A3)`], ['NGÀY', today()], ['THIẾT KẾ', ''], ['KIỂM TRA', ''], ['BẢN VẼ SỐ', 'TT-02']], rh = (287 * MM - by) / rows.length;
  h += `<rect x="${bx}" y="${by}" width="${bw}" height="${287 * MM - by}" fill="#ffffff" stroke="#0f1d28" stroke-width="1"/><path d="M${bx + 22 * MM} ${by}V${287 * MM}" stroke="#0f1d28" stroke-width="0.5"/>`;
  rows.forEach(([kk, v], i) => { const yy = by + i * rh; if (i) h += `<path d="M${bx} ${yy}H${bx + bw}" stroke="#0f1d28" stroke-width="0.5"/>`; h += `<text x="${bx + 2 * MM}" y="${yy + rh / 2 + 3}" font-size="8" fill="#526472">${kk}</text><text x="${bx + 24 * MM}" y="${yy + rh / 2 + 3.5}" font-size="${i ? 9.5 : 10.5}"${i < 2 ? ' font-weight="700"' : ''} fill="#0f1d28">${xml(cut(v, 44))}</text>`; });
  h += `<text x="${ax}" y="${ay + 2 * MM}" font-size="14" font-weight="700" fill="#0f1d28">MẶT ĐỨNG HỆ THỐNG TƯỚI · TỈ LỆ 1:${N}</text>`;
  const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 ${PW.toFixed(2)} ${PH.toFixed(2)}" font-family="${pdf ? PDFFONT : FONT}">${h}</svg>`);
  standalone(el.querySelector('#edwg'), ELEV_STYLE, 1, pdf);
  standalone(el, [], 1, pdf);
  return { el, N };
}
async function elevPdf() {
  const pdf = await pdfDoc(), e = elevSheet(true);
  await drawSvg(pdf, e.el, 0, 0, 420, 297);
  return pdf.output('blob');
}

/* ---------- Sơ đồ nguyên lý ---------- */
function schSheet(pdf) {
  if (window.TuoiSchematic) window.TuoiSchematic.render();
  const src = $('#prin'), vb = (src.getAttribute('viewBox') || '0 0 1000 600').split(/\s+/).map(Number);
  const [x0, y0, w, hh] = vb, top = 56;
  const inner = unvar(src.innerHTML);
  const title = `<rect x="${x0}" y="${y0 - top}" width="${w}" height="${hh + top}" fill="#ffffff"/><text x="${x0 + 40}" y="${y0 - top + 30}" font-size="20" font-weight="700" fill="#0f1d28">SƠ ĐỒ NGUYÊN LÝ HỆ THỐNG TƯỚI</text><text x="${x0 + 40}" y="${y0 - top + 48}" font-size="12" fill="#526472">${xml(project())} · ${today()}</text>`;
  const el = parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0 - top} ${w} ${hh + top}" width="${w}" height="${hh + top}" font-family="${pdf ? PDFFONT : FONT}">${title}<g id="sch">${inner}</g></svg>`);
  standalone(el.querySelector('#sch'), SCH_STYLE, 1, pdf);
  standalone(el, [], 1, pdf);
  return { el, w, h: hh + top };
}

/* ---------- Ảnh PNG (cho Word, xem nhanh) ---------- */
async function png(el, W, H, scale) {
  let css = '';
  try { css = `@font-face{font-family:'Be Vietnam Pro';font-weight:400;src:url(data:font/ttf;base64,${await font('Regular')})}@font-face{font-family:'Be Vietnam Pro';font-weight:700;src:url(data:font/ttf;base64,${await font('Bold')})}`; } catch (e) {}
  const c = el.cloneNode(true), st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = css; c.insertBefore(st, c.firstChild);
  c.setAttribute('width', W); c.setAttribute('height', H);
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, 'image/png'));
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
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${sh.freeze ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sh.freeze}" topLeftCell="A${sh.freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : ''}<sheetFormatPr defaultRowHeight="16"/><cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${r}</sheetData>${sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${sh.land ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
/* kiểu ô: 0 thường · 1 tiêu đề lớn · 2 đầu bảng · 3 chữ có viền · 4 số nguyên #,##0 · 5 số 0.00 · 6 tổng chữ đậm · 7 tổng số đậm · 8 ghi chú nghiêng · 9 nhãn đậm · 10 số 0.0 */
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="#,##0.0"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="15"/><color rgb="FF083554"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font><font><i/><sz val="10"/><color rgb="FF526472"/><name val="Arial"/></font></fonts>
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
  return { name: 'Khối lượng', cols: [6, 13, 46, 8, 11, 14, 16, 40], rows: R, merges: ['A1:H1', 'A2:H2', 'A3:H3'], freeze: h0, heights: { 0: 24, [h0 - 1]: 30 } };
}
function tableSheet(name, title, head, body, cols, fmt) {
  const R = [[{ v: title, s: 1 }], [{ v: project() + ' · ' + today(), s: 8 }], null, head.map(v => ({ v, s: 2 }))];
  for (const r of body) R.push(r.map((v, i) => ({ v, s: typeof v === 'number' ? (fmt && fmt[i]) || (v % 1 ? 5 : 4) : 3 })));
  return { name, cols, rows: R, merges: [`A1:${colL(head.length - 1)}1`], freeze: 4, heights: { 0: 24, 3: 30 }, land: head.length > 7 };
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
function wtable(head, body, widths, o = {}) {
  const tw = widths.reduce((s, w) => s + w, 0);
  const cell = (v, w, h, right) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${h ? '<w:shd w:val="clear" w:color="auto" w:fill="0A62B5"/>' : ''}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/>${right ? '<w:jc w:val="right"/>' : ''}</w:pPr>${run(v, h ? { b: 1, c: 'FFFFFF' } : o.boldLast && o._last ? { b: 1 } : {})}</w:p></w:tc>`;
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
const DSTYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/><w:spacing w:after="60"/></w:pPr><w:rPr><w:b/><w:color w:val="083554"/><w:sz w:val="36"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="0A62B5"/><w:sz w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:color w:val="526472"/><w:sz w:val="18"/></w:rPr></w:style></w:styles>`;
async function docx() {
  const Z = await lib('zip'), z = new Z(), media = [], { doc, IRR } = P();
  const plan = planSheet(false), sch = schSheet(false);
  const planPng = await png(plan.el, PW, PH, 2), schPng = await png(sch.el, sch.w, sch.h, Math.min(2.5, 3000 / sch.w));
  media.push(['plan.png', planPng], ['plan.svg', ser(plan.el)], ['sch.png', schPng], ['sch.svg', ser(sch.el)]);
  const usable = 26.7, rels = media.map((m, i) => `<Relationship Id="rIdM${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m[0]}"/>`).join('');
  let b = para('THUYẾT MINH THIẾT KẾ HỆ THỐNG TƯỚI TỰ ĐỘNG', { st: 'Title' }) + para(project() + ' · ' + today(), { al: 'center', c: '526472' });
  b += para('1. Thông số chung', { st: 'Heading1' }) + wtable(['Hạng mục', 'Giá trị'], summary(), [4500, 10500]);
  b += para('2. Mặt bằng hệ thống', { st: 'Heading1' }) + wpic('rIdM1', 'rIdM2', usable * 0.82, usable * 0.82 * 297 / 420, 'Mặt bằng') + para(`Hình 1. Mặt bằng hệ thống tưới, tỉ lệ 1:${plan.N} trên khổ A3`, { st: 'Caption' });
  const sw = usable, sh = Math.min(15.5, sw * sch.h / sch.w), sww = sh * sch.w / sch.h;
  b += para('3. Sơ đồ nguyên lý', { st: 'Heading1' }) + wpic('rIdM3', 'rIdM4', sww, sh, 'Sơ đồ nguyên lý') + para('Hình 2. Sơ đồ nguyên lý: nguồn nước – bơm – lọc – van khu – đường ống – béc', { st: 'Caption' });
  const rows = bomRows(), tot = rows.reduce((s, r) => s + r.qty * r.price, 0);
  b += para('4. Bảng tính khối lượng vật tư', { st: 'Heading1' }) + wtable(['STT', 'Nhóm', 'Tên vật tư', 'ĐVT', 'SL', 'Đơn giá (đ)', 'Thành tiền (đ)'],
    rows.map((r, i) => [i + 1, r.group, r.name, r.unit, r.qty, r.price, r.qty * r.price]).concat([['', '', 'Cộng vật tư (giá tham khảo)', '', '', '', tot]]), [600, 1500, 6200, 900, 1000, 1900, 2300], { boldLast: 1 });
  if (IRR && IRR.areas.length) b += para('5. Vùng tưới và thời gian tưới', { st: 'Heading1' }) + wtable(['Vùng', 'Cây trồng', 'Diện tích (m²)', 'Số béc', 'Cường độ (mm/h)', 'Nhu cầu (mm/ngày)', 'Thời gian (phút)'],
    IRR.areas.map(a => [a.name, (doc.areas.find(x => x.id === a.id) || {}).plant || '', +a.A.toFixed(1), a.n, +a.rate.toFixed(1), +(+a.need).toFixed(1), a.minutes ? Math.round(a.minutes) : '–']), [3000, 3000, 1800, 1200, 2000, 2200, 2200]);
  b += para('6. Béc tưới theo loại', { st: 'Heading1' }) + wtable(['Loại béc', 'Kiểu tưới', 'Số lượng', 'Đang chạy', 'Tổng L/h', 'Áp thấp – cao (bar)', 'Đủ áp'],
    emitterGroups().map(g => [g.sp.name, C.PATTERNS[g.sp.pat] || '', g.n, g.on, +g.q.toFixed(1), g.on ? `${fm(g.Pmin / BAR, 2)} – ${fm(g.Pmax / BAR, 2)}` : '–', `${g.ok}/${g.on}`]), [5200, 2200, 1200, 1300, 1400, 2300, 1300]);
  const w = warnings();
  b += para('7. Lưu ý kỹ thuật', { st: 'Heading1' }) + (w.length ? w.map(x => para([run(({ bad: 'Lỗi: ', warn: 'Lưu ý: ', info: 'Thông tin: ' })[x.lvl], { b: 1 }), run(x.text)])).join('') : para('Không có cảnh báo thủy lực.'));
  b += para('Thông số thiết bị và đơn giá là giá trị tham khảo; kiểm tra lại theo catalogue hãng và báo giá thực tế trước khi thi công.', { i: 1, c: '526472', sz: 18 });
  const body = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W_NS}><w:body>${b}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="850" w:header="425" w:footer="425" w:gutter="0"/></w:sectPr></w:body></w:document>`;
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
async function pdfDoc() {
  await lib('pdf'); await Promise.all([lib('table'), lib('svg')]);
  const { jsPDF } = window.jspdf, pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: true });
  pdf.addFileToVFS('BeVietnamPro-Regular.ttf', await font('Regular')); pdf.addFont('BeVietnamPro-Regular.ttf', PDFFONT, 'normal');
  pdf.addFileToVFS('BeVietnamPro-Bold.ttf', await font('Bold')); pdf.addFont('BeVietnamPro-Bold.ttf', PDFFONT, 'bold');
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
  pdf.addPage('a4', 'portrait'); pdf.setFont(PDFFONT, 'bold'); pdf.setFontSize(14); pdf.setTextColor(8, 53, 84); pdf.text(title, 14, 18);
  pdf.setFont(PDFFONT, 'normal'); pdf.setFontSize(9); pdf.setTextColor(82, 100, 114); pdf.text(project() + ' · ' + today(), 14, 24);
  pdf.autoTable(Object.assign({ head: [head], body, startY: 29, theme: 'grid', margin: { left: 12, right: 12 },
    styles: { font: PDFFONT, fontSize: 8.5, cellPadding: 1.6, lineColor: [183, 198, 209], textColor: [15, 29, 40] },
    headStyles: { font: PDFFONT, fontStyle: 'bold', fillColor: [10, 98, 181], textColor: 255 }, alternateRowStyles: { fillColor: [244, 248, 251] } }, opt));
}
const n0 = v => v === '' || v == null ? '' : fm(v, 0), n2 = v => v === '' || v == null ? '' : fm(v, v % 1 ? 2 : 0);
async function fullPdf() {
  const pdf = await pdfDoc(), plan = planSheet(true);
  await drawSvg(pdf, plan.el, 0, 0, 420, 297);
  if (window.TuoiElev && P().doc.levels && P().doc.levels.length) { pdf.addPage('a3', 'landscape'); await drawSvg(pdf, elevSheet(true).el, 0, 0, 420, 297); }
  pdf.addPage('a3', 'landscape');
  const sch = schSheet(true), r = Math.min(400 / sch.w, 277 / sch.h);
  await drawSvg(pdf, sch.el, (420 - sch.w * r) / 2, 10, sch.w * r, sch.h * r);
  const rows = bomRows(), tot = rows.reduce((s, x) => s + x.qty * x.price, 0);
  tablePage(pdf, 'BẢNG TÍNH KHỐI LƯỢNG VẬT TƯ', ['STT', 'Nhóm', 'Tên vật tư', 'ĐVT', 'SL', 'Đơn giá', 'Thành tiền'],
    rows.map((x, i) => [i + 1, x.group, x.name, x.unit, n2(x.qty), n0(x.price), n0(x.qty * x.price)]).concat([[{ content: 'Cộng vật tư (đồng, giá tham khảo)', colSpan: 6, styles: { fontStyle: 'bold', halign: 'right' } }, { content: n0(tot), styles: { fontStyle: 'bold' } }]]),
    { columnStyles: { 0: { cellWidth: 9, halign: 'right' }, 1: { cellWidth: 20 }, 3: { cellWidth: 11 }, 4: { cellWidth: 12, halign: 'right' }, 5: { cellWidth: 20, halign: 'right' }, 6: { cellWidth: 24, halign: 'right' } } });
  let y = pdf.lastAutoTable.finalY + 10;
  const { IRR, doc } = P();
  pdf.autoTable({ head: [['Thông số', 'Giá trị']], body: summary(), startY: y, theme: 'grid', margin: { left: 12, right: 12 }, styles: { font: PDFFONT, fontSize: 8.5, cellPadding: 1.6 }, headStyles: { font: PDFFONT, fontStyle: 'bold', fillColor: [10, 98, 181] }, columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' } } });
  tablePage(pdf, 'BÉC TƯỚI THEO LOẠI', ['Loại béc', 'Kiểu tưới', 'SL', 'Tổng L/h', 'Áp (bar)', 'Đủ áp'],
    emitterGroups().map(g => [g.sp.name, C.PATTERNS[g.sp.pat] || '', g.n, fm(g.q, 1), g.on ? `${fm(g.Pmin / BAR, 2)}–${fm(g.Pmax / BAR, 2)}` : '–', `${g.ok}/${g.on}`]));
  if (IRR && IRR.areas.length) {
    y = pdf.lastAutoTable.finalY + 10;
    pdf.autoTable({ head: [['Vùng', 'Cây', 'Diện tích m²', 'Số béc', 'mm/h', 'Nhu cầu mm', 'Phút/ngày']], body: IRR.areas.map(a => [a.name, (doc.areas.find(x => x.id === a.id) || {}).plant || '', fm(a.A, 1), a.n, fm(a.rate, 1), fm(+a.need, 1), a.minutes ? fm(a.minutes, 0) : '–']), startY: y, theme: 'grid', margin: { left: 12, right: 12 }, styles: { font: PDFFONT, fontSize: 8.5, cellPadding: 1.6 }, headStyles: { font: PDFFONT, fontStyle: 'bold', fillColor: [29, 122, 56] } });
  }
  const w = warnings();
  if (w.length) { y = pdf.lastAutoTable.finalY + 10; pdf.autoTable({ head: [['Mức', 'Lưu ý kỹ thuật']], body: w.map(x => [{ bad: 'Lỗi', warn: 'Lưu ý', info: 'Tin' }[x.lvl], x.text]), startY: y, theme: 'grid', margin: { left: 12, right: 12 }, styles: { font: PDFFONT, fontSize: 8.5, cellPadding: 1.6 }, headStyles: { font: PDFFONT, fontStyle: 'bold', fillColor: [163, 80, 10] }, columnStyles: { 0: { cellWidth: 16 } } }); }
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
  'plan-svg': async () => save(`ban-ve-${slug(project())}.svg`, ser(planSheet(false).el)),
  'plan-pdf': async () => save(`ho-so-${slug(project())}.pdf`, await fullPdf()),
  'docx': async () => save(`thuyet-minh-${slug(project())}.docx`, await docx()),
  'xlsx': async () => save(`khoi-luong-${slug(project())}.xlsx`, await planWorkbook()),
  'csv': async () => save(`khoi-luong-${slug(project())}.csv`, csv([['STT', 'Nhóm', 'Tên vật tư', 'ĐVT', 'Số lượng', 'Đơn giá', 'Thành tiền']].concat(bomRows().map((r, i) => [i + 1, r.group, r.name, r.unit, r.qty, r.price, r.qty * r.price])))),
  'elev-svg': async () => save(`mat-dung-${slug(project())}.svg`, ser(elevSheet(false).el)),
  'elev-pdf': async () => save(`mat-dung-${slug(project())}.pdf`, await elevPdf()),
  'sch-svg': async () => save(`so-do-nguyen-ly-${slug(project())}.svg`, ser(schSheet(false).el)),
  'sch-pdf': async () => save(`so-do-nguyen-ly-${slug(project())}.pdf`, await schPdf()),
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
window.TuoiExport = { save, planSheet, elevSheet, schSheet, planWorkbook, docx, fullPdf, xlsx, bomRows, quickRows, summary, ser, lib };
})();
