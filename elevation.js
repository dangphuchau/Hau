/* Thẻ "Mặt đứng": nhìn công trình theo chiều cao (trục ngang x hoặc y, trục đứng = cao độ z).
 * Vẽ tầng, ống đứng, ống nhánh, béc, cây; kéo đổi cao độ; cột áp tại từng béc; dựng nhanh nhà nhiều tầng. */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, BAR = M.BAR, PL = window.TuoiPlants, B = window.TuoiBuild;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const svg = $('#elev'), side = $('#elSide'), stat = $('#elStat');
const P = () => window.TuoiPlan;
const view = { s: 40, tx: 60, ty: 400 };
const opt = { dir: 'x', tool: 'select', head: true, plab: true, depth: 0.2, pipe: 'pvc27', em: 'pc4', plant: 'potM', grid: 0.05 };
let sel = null, drag = null, draft = null, cursor = [0, 0], visible = false, inited = false, lastDown = null;

/* ---------- Toạ độ: u = trục ngang của mặt đứng, z = cao độ ---------- */
const U = (x, y) => opt.dir === 'x' ? x : y;
const Wd = (x, y) => opt.dir === 'x' ? y : x;          // chiều sâu (trục bị chiếu)
const toS = (u, z) => [view.tx + u * view.s, view.ty - z * view.s];
const toW = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left - view.tx) / view.s, (view.ty - (e.clientY - r.top)) / view.s]; };
const setUV = (o, u, w) => { if (opt.dir === 'x') { o.x = +u.toFixed(3); if (w != null) o.y = +w.toFixed(3); } else { o.y = +u.toFixed(3); if (w != null) o.x = +w.toFixed(3); } };

function extent() {
  const d = P().doc, U0 = [], Z0 = [0];
  for (const p of d.pipes) for (const v of p.pts) { U0.push(U(v[0], v[1])); Z0.push(+v[2] || 0); }
  for (const w of d.walls) for (const v of w.pts) { U0.push(U(v[0], v[1])); Z0.push((+w.z || 0) + (+w.h || 2.8)); }
  for (const i of d.items) { U0.push(U(i.x, i.y)); Z0.push(+i.z || 0); }
  for (const c of d.plants) { U0.push(U(c.x, c.y)); Z0.push((+c.z || 0) + PL.val(c, 'h')); }
  for (const l of d.levels) Z0.push(l.z);
  if (!U0.length) U0.push(0, 6);
  return [Math.min(...U0), Math.min(...Z0), Math.max(...U0), Math.max(...Z0)];
}
function fit() {
  const [u0, z0, u1, z1] = extent(), W = svg.clientWidth || 800, H = svg.clientHeight || 560, pad = 1.2;
  view.s = Math.max(6, Math.min(300, Math.min((W - 120) / (u1 - u0 + 2 * pad), H / (z1 - z0 + 2 * pad))));
  view.tx = 70 + (W - 140) / 2 - (u0 + u1) / 2 * view.s; view.ty = H / 2 + (z0 + z1) / 2 * view.s;
  render();
}
const levels = () => P().doc.levels.slice().sort((a, b) => a.z - b.z);

/* ---------- Bắt điểm theo cao độ tầng ---------- */
function snapZ(z) {
  for (const l of levels()) for (const off of [0, 0.05, 0.3, 0.4]) if (Math.abs(z - (l.z + off)) < 8 / view.s) return { z: +(l.z + off).toFixed(3), k: off ? `${l.name} +${fm(off, 2)}` : l.name };
  return { z: Math.round(z / opt.grid) * opt.grid, k: '' };
}
function snap(w) {
  const tol = 10 / view.s, d = P().doc; let best = null;
  const cand = (u, z, wd, k) => { const dd = Math.hypot(u - w[0], z - w[1]); if (dd < tol && (!best || dd < best.d)) best = { p: [u, z], wd, k, d: dd }; };
  for (const p of d.pipes) for (const v of p.pts) cand(U(v[0], v[1]), +v[2] || 0, Wd(v[0], v[1]), 'đỉnh ống');
  for (const i of d.items) if (i.kind !== 'emitter') cand(U(i.x, i.y), +i.z || 0, Wd(i.x, i.y), 'thiết bị');
  if (best) return best;
  const sz = snapZ(w[1]);
  return { p: [Math.round(w[0] / opt.grid) * opt.grid, sz.z], k: sz.k || 'lưới' };
}

/* ---------- Vẽ ---------- */
const ST = { ok: '#2fbf5b', low: '#f0a400', dry: '#e0352b', high: '#c04fd8', off: '#9aa7b2' };
function plantSil(c, u, z) {
  const sp = PL.spec(c), d = PL.val(c, 'd'), h = PL.val(c, 'h'), s = view.s, [X, Y] = toS(u, z);
  const leaf = '#' + (sp.leaf || 0x3f8f3f).toString(16).padStart(6, '0'), r = d / 2 * s, H = h * s;
  let g = '';
  if (sp.form === 'hanging') { const hz = c.hang == null ? sp.hang || 2 : +c.hang, [, Yh] = toS(u, z + hz); g += `<path d="M${X} ${Yh - 0.4 * s}V${toS(u, z + hz + 0.6)[1]}" stroke="#666" stroke-width="1"/><path d="M${X - r * 0.5} ${Yh - 0.2 * s}h${r}l-${r * 0.15} ${0.2 * s}h-${r * 0.7}Z" fill="#b35a2e"/><ellipse cx="${X}" cy="${Yh}" rx="${r * 0.7}" ry="${0.25 * s}" fill="${leaf}" opacity=".85"/>`; return g; }
  const potH = sp.pot ? Math.min(0.45, h * 0.4) * s : 0;
  if (sp.pot) g += `<path d="M${X - r * 0.45} ${Y - potH}h${r * 0.9}l-${r * 0.1} ${potH}h-${r * 0.7}Z" fill="#b35a2e"/>`;
  const base = Y - potH, top = Y - H;
  if (sp.form === 'tree' || sp.form === 'bonsai' || sp.form === 'frangipani') g += `<path d="M${X} ${base}V${top + r * 0.8}" stroke="#6b4a2b" stroke-width="${Math.max(2, d * s * 0.06)}"/><ellipse cx="${X}" cy="${top + Math.min(r, (base - top) * 0.45)}" rx="${r}" ry="${Math.min(r, (base - top) * 0.45)}" fill="${leaf}" opacity=".85"/>`;
  else if (sp.form === 'palm' || sp.form === 'bamboo') { g += `<path d="M${X} ${base}V${top + 4}" stroke="#7a6a4a" stroke-width="2"/>`; for (let k = -2; k <= 2; k++) g += `<path d="M${X} ${top + 4}q${k * r * 0.35} ${-r * 0.2} ${k * r * 0.5} ${r * 0.5}" fill="none" stroke="${leaf}" stroke-width="3"/>`; }
  else if (sp.form === 'grass') g += `<path d="M${X - r} ${Y}h${2 * r}" stroke="${leaf}" stroke-width="4"/>`;
  else g += `<ellipse cx="${X}" cy="${(base + top) / 2}" rx="${r * 0.9}" ry="${Math.max(3, (base - top) / 2)}" fill="${leaf}" opacity=".85"/>`;
  if (sp.flower) g += `<circle cx="${X + r * 0.3}" cy="${top + (base - top) * 0.3}" r="3" fill="#${sp.flower.toString(16).padStart(6, '0')}"/>`;
  return g;
}
function render(ex) {
  const pl = P(); if (!pl || !pl.doc) return '';
  const d = pl.doc, R = pl.R, G = pl.G, s = view.s, W = ex ? ex.W : svg.clientWidth || 800, H = ex ? ex.H : svg.clientHeight || 560;
  const V = ex ? Object.assign({}, view) : view, sel0 = sel, draft0 = draft; if (ex) { Object.assign(view, { s: ex.s, tx: ex.tx, ty: ex.ty }); sel = null; draft = null; }
  try {
  const [u0, , u1] = extent(), L = levels();
  let g = '';
  // đất
  const [gx0, gy] = toS(u0 - 3, 0), [gx1] = toS(u1 + 3, 0);
  g += `<rect x="${gx0}" y="${gy}" width="${gx1 - gx0}" height="${Math.max(0, H - gy + 20)}" class="earth"/><path d="M${gx0} ${gy}H${gx1}" class="gline"/>`;
  // tầng
  for (let i = 0; i < L.length; i++) {
    const l = L[i], [x0, y] = toS(u0 - 1.2, l.z), [x1] = toS(u1 + 1.2, l.z);
    g += `<g data-t="lvl" data-id="${l.id}" class="lvl${sel && sel.t === 'lvl' && sel.id === l.id ? ' sel' : ''}"><rect x="${x0}" y="${y}" width="${x1 - x0}" height="${Math.max(2, 0.12 * s)}" class="slab"/><path d="M${x0 - 40} ${y}H${x1 + 10}" class="lvline"/>`;
    g += `<g transform="translate(${x0 - 44} ${y})"><path d="M0 0l-6 -9h12z" class="lvmark"/><text x="-10" y="-12" text-anchor="end" class="lvt">${esc(l.name)}</text><text x="-10" y="3" text-anchor="end" class="lvz">${l.z >= 0 ? '+' : ''}${fm(l.z, 2)}</text></g></g>`;
    if (i + 1 < L.length) { const [, y2] = toS(0, L[i + 1].z); g += `<text x="${x0 - 50}" y="${(y + y2) / 2 + 4}" text-anchor="end" class="lvh">cao ${fm(L[i + 1].z - l.z, 2)} m</text>`; }
  }
  // tường (chiếu): khối từ chân tới đỉnh
  for (const w of d.walls) {
    const us = w.pts.map(p => U(p[0], p[1])), a = Math.min(...us), b = Math.max(...us), z = +w.z || 0, h = +w.h || 2.8;
    const [X0, Y0] = toS(a, z + h), [X1, Y1] = toS(b, z);
    const thin = b - a < 0.25;
    g += `<rect x="${X0 - (thin ? 1.5 : 0)}" y="${Y0}" width="${Math.max(3, X1 - X0)}" height="${Y1 - Y0}" class="ewall${h < 1.6 ? ' rail' : ''}"/>`;
  }
  // vùng: dải xanh tại cao độ mặt vùng
  for (const a of d.areas) {
    const us = a.pts.map(p => U(p[0], p[1])), z = +a.z || 0, [X0, Y] = toS(Math.min(...us), z), [X1] = toS(Math.max(...us), z);
    g += `<rect x="${X0}" y="${Y - Math.max(3, 0.08 * s)}" width="${X1 - X0}" height="${Math.max(3, 0.08 * s)}" class="earea"/>`;
  }
  // cây
  for (const c of d.plants) g += `<g data-t="plant" data-id="${c.id}" class="eplant${sel && sel.t === 'plant' && sel.id === c.id ? ' sel' : ''}">${plantSil(c, U(c.x, c.y), +c.z || 0)}</g>`;
  // ống
  for (const p of d.pipes) {
    const pts = p.pts.map(v => toS(U(v[0], v[1]), +v[2] || 0)), col = pl.pipeCol(p.type), wdt = pl.pipeW(p.type) + 0.6;
    const isS = sel && sel.t === 'pipe' && sel.id === p.id;
    g += `<polyline data-t="pipe" data-id="${p.id}" points="${pts.map(q => q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${wdt}" stroke-linejoin="round" stroke-linecap="round" class="epipe${isS ? ' sel' : ''}"/>`;
    // nhãn ống đứng: gộp các đoạn đứng liền nhau
    for (let i = 0; i + 1 < p.pts.length;) {
      const vert = k => k + 1 < p.pts.length && Math.abs(U(p.pts[k + 1][0], p.pts[k + 1][1]) - U(p.pts[k][0], p.pts[k][1])) < 0.05 && Math.abs((+p.pts[k + 1][2] || 0) - (+p.pts[k][2] || 0)) > 0.05;
      if (!vert(i)) { i++; continue; }
      let j = i; while (vert(j)) j++;
      const a = p.pts[i], b = p.pts[j], dz = Math.abs((+b[2] || 0) - (+a[2] || 0));
      if (dz > 2.5) { const m = toS(U(a[0], a[1]), ((+a[2] || 0) + (+b[2] || 0)) / 2); g += `<text transform="translate(${m[0] - 7} ${m[1]}) rotate(-90)" text-anchor="middle" class="et">${esc((C.PIPES[p.type] || {}).name || p.type)} · cao ${fm(dz, 2)} m</text>`; }
      i = j;
    }
    if (isS && !ex) p.pts.forEach((v, i) => { const q = toS(U(v[0], v[1]), +v[2] || 0); g += `<rect data-t="vx" data-id="${p.id}" data-vi="${i}" x="${q[0] - 5}" y="${q[1] - 5}" width="10" height="10" class="hdl${sel.vi === i ? ' on' : ''}"/>`; });
  }
  // cột áp: mỗi tầng một vạch tại béc áp thấp nhất (cao đúng tỉ lệ: 1 m cột nước = 0,1 bar)
  if (opt.head && R && R.ok) {
    const grp = [];
    for (const r of byLevel(R)) { const on = r.em.filter(e => e.st !== 'off' && e.Pe > 0); if (on.length) grp.push(on.reduce((m, e) => e.Pe < m.Pe ? e : m, on[0])); }
    for (const e of grp) {
      const u = U(e.it.x, e.it.y), z = +e.it.z || 0, [X, Y] = toS(u, z), [, Yt] = toS(u, z + e.Pe);
      g += `<path d="M${X} ${Y}V${Yt}" class="head"/><path d="M${X - 6} ${Yt}h12" class="headcap"/><text x="${X - 8}" y="${Y - 16}" text-anchor="end" class="et">cột áp ${fm(e.Pe, 1)} m</text>`;
    }
  }
  // thiết bị
  const labX = new Map();
  for (const it of d.items) {
    const [X, Y] = toS(U(it.x, it.y), +it.z || 0), isS = sel && sel.t === 'item' && sel.id === it.id;
    if (it.kind === 'emitter') {
      const r = R && R.ok ? R.emitters.find(e => e.id === it.id) : null, col = r ? ST[r.st] : '#9aa7b2';
      g += `<g data-t="item" data-id="${it.id}" class="eit${isS ? ' sel' : ''}" transform="translate(${X} ${Y})"><circle r="9" fill="transparent"/><circle r="4.5" fill="${col}" stroke="#fff" stroke-width="1.2"/>${opt.plab && r && s > 14 && (() => { const k = Math.round(Y / 6), l = labX.get(k); if (l != null && Math.abs(X - l) < 40) return false; labX.set(k, X); return true; })() ? `<text x="7" y="-5" class="et">${fm(r.Pe / BAR, 2)}</text>` : ''}</g>`;
    } else {
      g += `<g data-t="item" data-id="${it.id}" class="eit${isS ? ' sel' : ''}" transform="translate(${X} ${Y})"><circle r="14" fill="transparent"/>${pl.icon(it.kind, it)}${it.kind === 'source' && it.src !== 'tap' ? srcTank(it) : ''}${['pump', 'source', 'timer'].includes(it.kind) || isS ? `<text ${it.kind === 'pump' ? 'x="16" y="4"' : it.kind === 'timer' ? 'y="-16" text-anchor="middle"' : it.kind === 'source' ? 'y="18" text-anchor="middle"' : 'y="26" text-anchor="middle"'} class="et">${esc(it.label || ({ pump: (C.PUMPS[it.pump] || {}).name, timer: 'Bộ hẹn giờ', source: 'Nguồn' }[it.kind] || ''))}</text>` : ''}</g>`;
    }
  }
  // chú thích cột áp tổng
  if (R && R.ok) g += annot(d, R);
  // nét đang vẽ
  if (draft && draft.pts.length) { const pts = draft.pts.concat([draft.cur || draft.pts[draft.pts.length - 1]]).map(p => toS(p[0], p[1])); g += `<polyline points="${pts.map(q => q.join(',')).join(' ')}" class="draft"/>`; }
  if (draft && draft.cur && !ex) { const q = toS(draft.cur[0], draft.cur[1]); g += `<text x="${q[0] + 10}" y="${q[1] - 8}" class="et snapt">${esc(draft.k || '')} z ${fm(draft.cur[1], 2)} m</text>`; }
  if (ex) return g;
  svg.innerHTML = g;
  } finally { if (ex) { Object.assign(view, V); sel = sel0; draft = draft0; } }
}
function srcTank(it) {
  const cap = +it.cap || 1000, tk = C.TANKS.find(t => t.L >= cap) || { d: 0.8, h: 1.2 }, s = view.s, w = (tk.d || 0.8) * s, h = (tk.h || 1.2) * s, wl = Math.min(tk.h || 1.2, +it.water || 1) * s;
  return `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="3" class="tank"/><rect x="${-w / 2 + 2}" y="${-wl}" width="${w - 4}" height="${wl}" class="tankw"/>`;
}
function annot(d, R) {
  const on = R.emitters.filter(e => e.st !== 'off'); if (!on.length) return '';
  const top = on.reduce((m, e) => (+e.it.z || 0) > (+m.it.z || 0) ? e : m, on[0]), low = on.reduce((m, e) => (+e.it.z || 0) < (+m.it.z || 0) ? e : m, on[0]);
  const root = d.items.find(i => i.kind === 'pump') || d.items.find(i => i.kind === 'source');
  if (!root) return '';
  const [, , u1] = extent(), xa = toS(u1 + 0.9, 0)[0];
  const zr = +root.z || 0, zt = +top.it.z || 0, [, y0] = toS(0, zr), [, y1] = toS(0, zt);
  let g = `<path d="M${xa} ${y0}V${y1}M${xa - 5} ${y0}h10M${xa - 5} ${y1}h10" class="dimz"/><text transform="translate(${xa + 14} ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle" class="et b">Chênh cao ${fm(zt - zr, 2)} m = ${fm((zt - zr) / BAR, 2)} bar</text>`;
  if (R.src && R.src.pump) { const yP = toS(0, zr + R.Hroot)[1]; g += `<path d="M${xa + 34} ${y0}V${yP}" class="headp"/><text transform="translate(${xa + 48} ${y0 - 8}) rotate(-90)" class="et">Cột áp sau bơm ${fm(R.Hroot, 1)} m (${fm(R.Hroot / BAR, 2)} bar)</text>`; }
  return g;
}

/* ---------- Bảng bên ---------- */
function byLevel(R) {
  const L = levels(), rows = L.map((l, i) => ({ l, lo: l.z - 0.3, hi: i + 1 < L.length ? L[i + 1].z - 0.3 : Infinity, em: [] }));
  if (!rows.length) rows.push({ l: { name: 'Toàn bộ', z: 0 }, lo: -Infinity, hi: Infinity, em: [] });
  if (R && R.ok) for (const e of R.emitters) { const z = +e.it.z || 0, r = rows.find(x => z >= x.lo && z < x.hi) || rows[0]; r.em.push(e); }
  return rows;
}
function sideHTML() {
  const pl = P(), d = pl.doc, R = pl.R, L = levels();
  let h = '';
  const o = sel && findSel();
  if (o) h += selHTML(o);
  h += `<h3>Tầng công trình</h3>`;
  h += L.length ? `<table class="mini lvtab"><tr><th>Tên</th><th>Cao độ (m)</th><th></th></tr>${L.map(l => `<tr><td><input data-lv="${l.id}" data-k="name" value="${esc(l.name)}"></td><td><input data-lv="${l.id}" data-k="z" type="number" step="0.05" value="${l.z}"></td><td><button type="button" data-ecmd="dellv" data-id="${l.id}" aria-label="Xóa tầng">×</button></td></tr>`).join('')}</table>` : '<p class="hint">Chưa khai báo tầng. Thêm tầng hoặc dùng “Dựng nhanh nhà nhiều tầng”.</p>';
  h += `<div class="g"><label class="f"><span>Số tầng</span><input id="elN" type="number" min="1" max="30" value="${Math.max(1, L.length - 1) || 4}"></label><label class="f u"><span>Cao mỗi tầng</span><input id="elFh" type="number" step="0.1" value="${L.length > 1 ? +(L[1].z - L[0].z).toFixed(2) : 3.4}"><em>m</em></label></div><div class="btns"><button type="button" data-ecmd="even">Chia tầng đều</button><button type="button" data-ecmd="addlv">Thêm một tầng</button></div><p class="hint">Sửa cao độ tầng không dời ống, béc; kéo đối tượng trên mặt đứng để đổi cao độ (bắt vào sàn tầng, +5 cm, +30 cm, +40 cm).</p>`;
  if (R && R.ok) {
    const rows = byLevel(R).filter(r => r.em.length);
    if (rows.length) {
      h += `<h3>Áp lực theo tầng</h3><table class="mini"><tr><th>Tầng</th><th>Béc</th><th>Áp thấp–cao (bar)</th><th>Tình trạng</th></tr>`;
      for (const r of rows) {
        const on = r.em.filter(e => e.st !== 'off');
        if (!on.length) { h += `<tr><td>${esc(r.l.name)}</td><td>${r.em.length}</td><td>–</td><td>khu đang tắt</td></tr>`; continue; }
        const lo = Math.min(...on.map(e => e.Pe)) / BAR, hi = Math.max(...on.map(e => e.Pe)) / BAR, bad = on.filter(e => e.st !== 'ok');
        const st = !bad.length ? '<b class="ok">đủ áp</b>' : bad.some(e => e.st === 'high') ? '<b class="wa">quá áp → van giảm áp</b>' : '<b class="ba">thiếu áp → bơm lớn hơn / ống to hơn</b>';
        h += `<tr><td>${esc(r.l.name)}</td><td>${on.length}</td><td>${fm(lo, 2)}–${fm(hi, 2)}</td><td>${st}</td></tr>`;
      }
      h += `</table>`;
    }
    const w = (pl.G.warn || []).concat(R.warn);
    if (w.length) h += `<ul class="warn sm">${w.slice(0, 6).map(x => `<li><b class="${{ bad: 'ba', warn: 'wa', info: 'ok' }[x.lvl]}">${{ bad: 'Lỗi', warn: 'Lưu ý', info: 'Tin' }[x.lvl]}</b><span>${esc(x.text)}</span></li>`).join('')}</ul>`;
  } else h += `<p class="hint">${esc((pl.G && pl.G.warn[0] && pl.G.warn[0].text) || 'Chưa tính được.')}</p>`;
  h += `<h3>Dựng nhanh</h3><div class="btns"><button type="button" class="pri" data-ecmd="wiz">Dựng nhanh nhà nhiều tầng…</button></div><p class="hint">Bơm ở tầng trệt (hoặc bồn mái), ống đứng trong hộp kỹ thuật, mỗi ban công một khu có van điện từ, van giảm áp và béc cho từng chậu.</p>`;
  return h;
}
function findSel() {
  const d = P().doc;
  if (sel.t === 'item') return d.items.find(i => i.id === sel.id);
  if (sel.t === 'plant') return d.plants.find(i => i.id === sel.id);
  if (sel.t === 'pipe') return d.pipes.find(i => i.id === sel.id);
  if (sel.t === 'lvl') return d.levels.find(i => i.id === sel.id);
  return null;
}
function selHTML(o) {
  const R = P().R;
  let h = '<h3>Đối tượng đang chọn</h3><div class="g">';
  const F = (l, k, v, u) => `<label class="f${u ? ' u' : ''}"><span>${l}</span><input data-sf="${k}" type="number" step="0.01" value="${v == null ? '' : +(+v).toFixed(3)}">${u ? `<em>${u}</em>` : ''}</label>`;
  if (sel.t === 'pipe') {
    h += `<p class="hint w2"><b>${esc(o.label || (C.PIPES[o.type] || {}).name)}</b> · ${o.pts.length} đỉnh.</p>`;
    if (sel.vi != null && o.pts[sel.vi]) { const v = o.pts[sel.vi]; h += F(opt.dir === 'x' ? 'x' : 'y', 'u', U(v[0], v[1]), 'm') + F('Cao độ z', 'z', v[2], 'm'); }
    else h += `<p class="hint w2">Bấm vào ô vuông trên ống để chọn đỉnh rồi kéo đổi cao độ.</p>`;
  } else if (sel.t === 'lvl') h += `<p class="hint w2">${esc(o.name)} · cao độ ${fm(o.z, 2)} m. Sửa trong bảng tầng bên dưới.</p>`;
  else {
    const name = sel.t === 'plant' ? (o.name || PL.spec(o).name) : o.kind === 'emitter' ? (C.EMITTERS[o.em] || {}).name : o.label || o.kind;
    h += `<p class="hint w2"><b>${esc(name)}</b></p>` + F(opt.dir === 'x' ? 'x' : 'y', 'u', U(o.x, o.y), 'm') + F('Cao độ z', 'z', o.z, 'm');
    if (o.kind === 'emitter' && R && R.ok) { const r = R.emitters.find(e => e.id === o.id); if (r) h += `<p class="hint w2">Áp ${fm(r.Pe / BAR, 2)} bar (${fm(r.Pe, 1)} m cột nước) · ${fm(r.q, 1)} L/h · ${{ ok: 'đủ áp', low: 'thiếu áp', dry: 'không ra nước', high: 'quá áp', off: 'khu đang tắt' }[r.st]}.</p>`; }
    if (sel.t === 'plant') { const w = (P().PW || []).find(x => x.id === o.id); if (w) h += `<p class="hint w2">${w.Lh > 0 ? `Nhận ${fm(w.Lh, 1)} L/h · đủ ${fm(w.need, 1)} L sau ${fm(w.minutes, 0)} phút.` : 'Chưa có béc tưới tới cây này.'}</p>`; }
  }
  return h + `</div><div class="btns"><button type="button" data-ecmd="plan">Mở trên mặt bằng</button><button type="button" data-ecmd="del">Xóa</button></div>`;
}
function renderSide() { if (!side.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') side.innerHTML = sideHTML(); }

/* ---------- Thanh công cụ ---------- */
const TOOLS = [['select', 'Chọn, kéo cao độ'], ['pan', 'Kéo màn hình'], ['pipe', 'Ống đứng / ống nhánh'], ['emitter', 'Béc'], ['plant', 'Cây'], ['level', 'Thêm sàn tầng']];
function bar() {
  $('#elTools').innerHTML = TOOLS.map(([k, t]) => `<button type="button" data-etool="${k}" aria-pressed="${opt.tool === k}">${t}</button>`).join('') +
    `<span class="sep"></span><select id="elDir" aria-label="Hướng nhìn"><option value="x"${opt.dir === 'x' ? ' selected' : ''}>Mặt đứng chính (trục x)</option><option value="y"${opt.dir === 'y' ? ' selected' : ''}>Mặt đứng bên (trục y)</option></select>` +
    `<label class="c"><input type="checkbox" id="elHead"${opt.head ? ' checked' : ''}> Cột áp tại béc</label><label class="c"><input type="checkbox" id="elPlab"${opt.plab ? ' checked' : ''}> Số bar</label>` +
    `<button type="button" data-ecmd="fit">Vừa khung</button>`;
  let c = '';
  if (opt.tool === 'pipe') c = `<label>Loại ống <select id="elPipe">${Object.entries(C.PIPES).map(([k, p]) => `<option value="${k}"${k === opt.pipe ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`;
  if (opt.tool === 'emitter') c = `<label>Béc <select id="elEm">${Object.entries(C.EMITTERS).map(([k, e]) => `<option value="${k}"${k === opt.em ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>`;
  if (opt.tool === 'plant') c = `<label>Cây <select id="elPlant">${Object.values(PL.PLANTS).map(p => `<option value="${p.key}"${p.key === opt.plant ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`;
  if (['pipe', 'emitter', 'plant'].includes(opt.tool)) c += `<label>Vẽ tại ${opt.dir === 'x' ? 'y' : 'x'} = <input id="elDepth" type="number" step="0.05" value="${opt.depth}" style="width:80px"> m</label><span class="hint">Chọn một đỉnh ống hoặc thiết bị để lấy mặt phẳng vẽ của nó.</span>`;
  if (opt.tool === 'level') c = '<span class="hint">Nhấp vào cao độ cần thêm sàn tầng.</span>';
  if (opt.tool === 'select') c = '<span class="hint">Kéo béc, cây, thiết bị hoặc đỉnh ống để đổi cao độ và vị trí ngang. Nhấp đúp để kết thúc nét ống.</span>';
  $('#elCtx').innerHTML = c;
}

/* ---------- Chuột ---------- */
svg.addEventListener('pointerdown', e => {
  svg.setPointerCapture(e.pointerId);
  const w = toW(e), t = e.target.closest('[data-t]');
  if (e.button === 1 || opt.tool === 'pan') { drag = { pan: 1, x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }; return; }
  if (e.button === 2) { finish(); return; }
  if (opt.tool === 'select') {
    if (t && t.dataset.t === 'vx') { sel.vi = +t.dataset.vi; drag = { vx: 1, snap: 0 }; renderSide(); render(); return; }
    if (t && t.dataset.id) {
      sel = { t: t.dataset.t, id: t.dataset.id };
      const o = findSel();
      if (sel.t === 'pipe') { const i = o.pts.findIndex(v => Math.hypot(U(v[0], v[1]) - w[0], (+v[2] || 0) - w[1]) < 8 / view.s); sel.vi = i >= 0 ? i : null; }
      if (o && o.x != null) opt.depth = +Wd(o.x, o.y).toFixed(3);
      if (sel.t !== 'lvl') drag = { move: 1, start: w, orig: JSON.parse(JSON.stringify(o)), snap: 0 };
      renderSide(); render(); return;
    }
    sel = null; drag = { pan: 1, x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }; renderSide(); render(); return;
  }
  const sp = snap(w);
  if (opt.tool === 'pipe') {
    const now = performance.now(), dbl = draft && lastDown && now - lastDown.t < 420 && Math.hypot(e.clientX - lastDown.x, e.clientY - lastDown.y) < 7;
    lastDown = { t: now, x: e.clientX, y: e.clientY };
    if (dbl) { lastDown = null; finish(); return; }
    if (!draft) { draft = { pts: [], wd: sp.wd != null ? sp.wd : opt.depth }; if (sp.wd != null) opt.depth = sp.wd; }
    let p = sp.p; const l = draft.pts[draft.pts.length - 1];
    if (l && !e.shiftKey) { if (Math.abs(p[0] - l[0]) < Math.abs(p[1] - l[1])) p = [l[0], p[1]]; else p = [p[0], l[1]]; }   // ống đứng / ống ngang
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 1e-3) draft.pts.push(p);
    render(); return;
  }
  if (opt.tool === 'emitter' || opt.tool === 'plant') {
    const pl = P(), u = sp.p[0], z = sp.p[1];
    pl.edit(d => {
      if (opt.tool === 'emitter') { const it = { id: pl.nid('e'), kind: 'emitter', em: opt.em, z: +z.toFixed(3) }; setUV(it, u, opt.depth); d.items.push(it); sel = { t: 'item', id: it.id }; }
      else { const c = pl.plant(opt.plant, 0, 0, +z.toFixed(3)); setUV(c, u, opt.depth); d.plants.push(c); sel = { t: 'plant', id: c.id }; }
    });
    return;
  }
  if (opt.tool === 'level') {
    const z = Math.round(w[1] / 0.05) * 0.05, pl = P();
    pl.edit(d => { const n = d.levels.length; d.levels.push({ id: pl.nid('lv'), name: n ? `Lầu ${n}` : 'Tầng trệt', z: +z.toFixed(2) }); });
    pl.toast(`Đã thêm sàn tầng ở cao độ ${fm(z, 2)} m`);
  }
});
svg.addEventListener('pointermove', e => {
  const w = toW(e); cursor = w;
  if (drag && drag.pan) { view.tx = drag.tx + e.clientX - drag.x; view.ty = drag.ty + e.clientY - drag.y; render(); return; }
  if (drag && (drag.move || drag.vx)) {
    const o = findSel(); if (!o) return;
    if (!drag.snap) { drag.snap = 1; P().edit(() => {}, { noCalc: true }); }   // lưu một bước hoàn tác
    const o2 = findSel(), sp = snap(w);
    if (drag.vx) { const v = o2.pts[sel.vi]; const sz = snapZ(w[1]); if (opt.dir === 'x') v[0] = +sp.p[0].toFixed(3); else v[1] = +sp.p[0].toFixed(3); v[2] = sz.z; stat.textContent = `z ${fm(sz.z, 2)} m ${sz.k}`; }
    else if (sel.t === 'pipe') { const du = w[0] - drag.start[0], dz = snapZ(drag.orig.pts[0][2] + w[1] - drag.start[1]).z - drag.orig.pts[0][2]; o2.pts = drag.orig.pts.map(v => { const n = v.slice(); if (opt.dir === 'x') n[0] = +(v[0] + du).toFixed(3); else n[1] = +(v[1] + du).toFixed(3); n[2] = +((+v[2] || 0) + dz).toFixed(3); return n; }); }
    else { const sz = snapZ((+drag.orig.z || 0) + w[1] - drag.start[1]); setUV(o2, U(drag.orig.x, drag.orig.y) + Math.round((w[0] - drag.start[0]) / opt.grid) * opt.grid); o2.z = sz.z; stat.textContent = `z ${fm(sz.z, 2)} m ${sz.k}`; }
    render(); return;
  }
  if (draft) { const sp = snap(w), l = draft.pts[draft.pts.length - 1]; let p = sp.p; if (l && !e.shiftKey) p = Math.abs(p[0] - l[0]) < Math.abs(p[1] - l[1]) ? [l[0], p[1]] : [p[0], l[1]]; draft.cur = p; draft.k = sp.k; render(); }
  stat.textContent = `${opt.dir} ${fm(w[0], 2)} · z ${fm(w[1], 2)} m${draft ? ' · Shift: nét xiên' : ''}`;
});
svg.addEventListener('pointerup', () => { if (drag && (drag.move || drag.vx) && drag.snap) P().commit(); drag = null; });
svg.addEventListener('dblclick', e => { if (draft) { e.preventDefault(); finish(); } });
svg.addEventListener('contextmenu', e => e.preventDefault());
svg.addEventListener('wheel', e => {
  e.preventDefault();
  const r = svg.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top, f = Math.exp(-e.deltaY * 0.0015), ns = Math.max(4, Math.min(500, view.s * f));
  view.tx = cx - (cx - view.tx) * ns / view.s; view.ty = cy - (cy - view.ty) * ns / view.s; view.s = ns; render();
}, { passive: false });
function finish() {
  if (!draft) return;
  const pts = draft.pts;
  if (pts.length >= 2) {
    const pl = P(), wd = draft.wd;
    pl.edit(d => { const p = { id: pl.nid('l'), type: opt.pipe, pts: pts.map(([u, z]) => opt.dir === 'x' ? [+u.toFixed(3), +wd.toFixed(3), +z.toFixed(3)] : [+wd.toFixed(3), +u.toFixed(3), +z.toFixed(3)]) }; d.pipes.push(p); sel = { t: 'pipe', id: p.id }; });
  }
  draft = null; render();
}

/* ---------- Sự kiện bảng bên, thanh công cụ ---------- */
const tab = $('#tab-mat-dung');
tab.addEventListener('click', e => {
  const pc = e.target.closest('[data-pcmd]'); if (pc) { const t = document.querySelector(`#tab-mat-bang [data-pcmd="${pc.dataset.pcmd}"]`); if (t) t.click(); return; }
  const b = e.target.closest('[data-etool]'); if (b) { if (draft) finish(); opt.tool = b.dataset.etool; bar(); return; }
  const c = e.target.closest('[data-ecmd]'); if (!c) return;
  const k = c.dataset.ecmd, pl = P();
  if (k === 'fit') fit();
  if (k === 'dellv') pl.edit(d => { d.levels = d.levels.filter(l => l.id !== c.dataset.id); });
  if (k === 'addlv') { const L = levels(), z = L.length ? L[L.length - 1].z + (L.length > 1 ? L[L.length - 1].z - L[L.length - 2].z : 3.4) : 0; pl.edit(d => d.levels.push({ id: pl.nid('lv'), name: L.length ? `Lầu ${L.length}` : 'Tầng trệt', z: +z.toFixed(2) })); }
  if (k === 'even') { const n = Math.max(1, Math.min(30, +$('#elN').value || 4)), fh = Math.max(2.2, +$('#elFh').value || 3.4); pl.edit(d => { d.levels = []; for (let i = 0; i <= n; i++) d.levels.push({ id: pl.nid('lv'), name: i === 0 ? 'Tầng trệt' : i === n ? 'Sân thượng' : `Lầu ${i}`, z: +(i * fh).toFixed(2) }); }); fit(); }
  if (k === 'del' && sel) { const t = sel; sel = null; pl.edit(d => { const L = { item: d.items, plant: d.plants, pipe: d.pipes }[t.t]; if (L) { const i = L.findIndex(x => x.id === t.id); if (i >= 0) L.splice(i, 1); } }); }
  if (k === 'plan' && sel) { const t = sel; location.hash = '#mat-bang'; setTimeout(() => pl.select(t.t, t.id), 60); }
  if (k === 'wiz') openWiz();
  if (k === 'wizGo') runWiz();
  if (k === 'wizX') $('#elWiz').close();
});
tab.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'elDir') { opt.dir = t.value; bar(); fit(); }
  if (t.id === 'elHead') { opt.head = t.checked; render(); }
  if (t.id === 'elPlab') { opt.plab = t.checked; render(); }
  if (t.id === 'elPipe') opt.pipe = t.value;
  if (t.id === 'elEm') opt.em = t.value;
  if (t.id === 'elPlant') opt.plant = t.value;
  if (t.id === 'elDepth') opt.depth = +t.value || 0;
  if (t.dataset.lv) { const id = t.dataset.lv, k = t.dataset.k, v = k === 'z' ? +t.value : t.value; P().edit(d => { const l = d.levels.find(x => x.id === id); if (l) l[k] = v; }); }
  if (t.dataset.sf && sel) {
    const v = +t.value, k = t.dataset.sf; if (!Number.isFinite(v)) return;
    P().edit(() => { const o = findSel(); if (!o) return; if (sel.t === 'pipe') { const p = o.pts[sel.vi]; if (!p) return; if (k === 'z') p[2] = v; else if (opt.dir === 'x') p[0] = v; else p[1] = v; } else if (k === 'z') o.z = v; else setUV(o, v); });
  }
});
document.addEventListener('keydown', e => {
  if (!tab.classList.contains('on')) return;
  const tg = e.target; if (tg && /INPUT|SELECT|TEXTAREA/.test(tg.tagName)) return;
  if (e.key === 'Enter') finish();
  if (e.key === 'Escape') { draft = null; sel = null; render(); renderSide(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); tab.querySelector('[data-ecmd="del"]') && tab.querySelector('[data-ecmd="del"]').click(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); document.querySelector('[data-pcmd="undo"]').click(); }
});

/* ---------- Dựng nhanh nhà nhiều tầng ---------- */
function openWiz() {
  const D = Object.assign({}, B.DEF, (P().doc.build || {}));
  const pumpOpt = `<option value="auto" selected>Tự chọn theo cột áp</option>` + Object.entries(C.PUMPS).filter(([, p]) => !p.sub).map(([k, p]) => `<option value="${k}">${esc(p.name)} · ${p.hmax} m</option>`).join('');
  $('#elWizBody').innerHTML = `<div class="g">
    <label class="f"><span>Tổng số tầng (trệt + lầu)</span><input name="floors" type="number" min="2" max="30" value="${D.floors}"></label>
    <label class="f u"><span>Cao mỗi tầng</span><input name="fh" type="number" step="0.1" value="${D.fh}"><em>m</em></label>
    <label class="f w2"><span>Ban công cần tưới ở tầng (0 = trệt; ví dụ 2,3,4)</span><input name="balc" value="${esc((D.balc || []).join(', '))}"></label>
    <label class="f u"><span>Dài ban công</span><input name="bw" type="number" step="0.1" value="${D.bw}"><em>m</em></label>
    <label class="f u"><span>Sâu ban công</span><input name="bd" type="number" step="0.1" value="${D.bd}"><em>m</em></label>
    <label class="f"><span>Số chậu mỗi ban công</span><input name="pots" type="number" min="1" max="40" value="${D.pots}"></label>
    <label class="f"><span>Loại cây trong chậu</span><select name="plant">${Object.values(PL.PLANTS).filter(p => p.pot).map(p => `<option value="${p.key}"${p.key === D.plant ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label class="f"><span>Kiểu tưới</span><select name="emit"><option value="drip"${D.emit === 'drip' ? ' selected' : ''}>Nhỏ giọt từng chậu</option><option value="mist"${D.emit === 'mist' ? ' selected' : ''}>Phun sương treo</option><option value="both"${D.emit === 'both' ? ' selected' : ''}>Nhỏ giọt + phun sương</option></select></label>
    <label class="f"><span>Béc nhỏ giọt</span><select name="em">${Object.entries(C.EMITTERS).filter(([, e]) => e.pat === 'drip' || e.pat === 'bubbler').map(([k, e]) => `<option value="${k}"${k === D.em ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>
    <label class="f"><span>Nguồn nước</span><select name="src"><option value="ground"${D.src === 'ground' ? ' selected' : ''}>Bồn tầng trệt + bơm tăng áp</option><option value="tap"${D.src === 'tap' ? ' selected' : ''}>Nước máy + bơm tăng áp</option><option value="roof"${D.src === 'roof' ? ' selected' : ''}>Bồn mái tự chảy (không bơm)</option></select></label>
    <label class="f"><span>Máy bơm</span><select name="pump">${pumpOpt}</select></label>
    <label class="f"><span>Ống đứng</span><select name="riser">${['pvc21', 'pvc27', 'pvc34', 'pe20', 'pe25', 'ppr20', 'ppr25'].filter(k => C.PIPES[k]).map(k => `<option value="${k}"${k === D.riser ? ' selected' : ''}>${esc(C.PIPES[k].name)}</option>`).join('')}</select></label>
    <label class="f"><span>Mỗi ban công một khu (van điện từ)</span><select name="zones"><option value="1"${D.zones ? ' selected' : ''}>Có</option><option value="0"${!D.zones ? ' selected' : ''}>Không, van tay</option></select></label>
    <label class="f"><span>Van giảm áp nhánh nhỏ giọt</span><select name="prv"><option value="1"${D.prv ? ' selected' : ''}>Có (1,8 bar)</option><option value="0"${!D.prv ? ' selected' : ''}>Không</option></select></label>
  </div><p class="hint">Bản vẽ hiện tại sẽ được thay (Hoàn tác để quay lại). Ống đứng có điểm rẽ nhánh +40 cm trên sàn mỗi ban công.</p>`;
  $('#elWiz').showModal();
}
function runWiz() {
  const f = $('#elWizBody'), v = n => f.querySelector(`[name="${n}"]`).value;
  const o = { floors: +v('floors'), fh: +v('fh'), balc: v('balc'), bw: +v('bw'), bd: +v('bd'), pots: +v('pots'), plant: v('plant'), emit: v('emit'), em: v('em'), src: v('src'), pump: v('pump'), riser: v('riser'), zones: v('zones') === '1', prv: v('prv') === '1' };
  const d = B.make(o);
  if (!d.items.some(i => i.kind === 'emitter')) { P().toast('Chưa chọn ban công nào trong số tầng đã nhập'); return; }
  $('#elWiz').close();
  P().setDoc(d, `Đã dựng ${d.levels.length - 1} tầng, ${d.build.balc.length} ban công${d.build.pump ? ' · ' + C.PUMPS[d.build.pump].name : ''}`);
  sel = null; setTimeout(fit, 50);
}

/* ---------- Khởi động ---------- */
function show() {
  visible = true;
  if (!inited) { inited = true; bar(); new ResizeObserver(() => { if (visible && svg.clientWidth) render(); }).observe(svg); setTimeout(fit, 20); }
  else { render(); }
  renderSide();
}
document.addEventListener('tab:show', e => { if (e.detail === 'mat-dung') show(); else visible = false; });
document.addEventListener('plan:calc', () => { if (sel && !findSel()) sel = null; if (visible) { render(); renderSide(); } });
window.TuoiElev = { svg: ex => render(ex), extent, byLevel: () => byLevel(P().R), levels, get view() { return view; }, get dir() { return opt.dir; }, fit };
}
