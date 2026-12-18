/* Bảng thống kê khối lượng sửa được.
 * Số lượng tự bóc từ bản vẽ; người dùng sửa tên, ĐVT, số lượng, đơn giá (lưu trong doc.boq.over),
 * thêm dòng tự do hoặc lấy từ thư viện (doc.boq.extra), hao hụt ống, nhân công %, VAT %.
 * Xuất Excel/CSV/Word dùng TuoiBoq.rows(). */
{
const C = window.TuoiCatalog, M = window.TuoiModel;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 0 : d);
const P = () => window.TuoiPlan;
const ORDER = ['Nguồn', 'Bơm', 'Thiết bị', 'Điều khiển', 'Ống', 'Phụ kiện', 'Béc', 'Điện', 'Vật tư phụ', 'Bổ sung'];
const ix = g => { const i = ORDER.indexOf(g); return i < 0 ? 98 : i; };
const keyOf = r => r.group + '|' + r.name;
const BASE_WASTE = 10;   // network.bom đã cộng 10% hao hụt ống
function cfg(d) { d = d || P().doc; const b = d.boq || {}; return { over: b.over || {}, extra: b.extra || [], waste: b.waste == null ? BASE_WASTE : +b.waste, labor: +b.labor || 0, vat: +b.vat || 0 }; }
const NAMEDB = () => [C.PIPES, C.EMITTERS, C.PUMPS, C.EQUIP, C.TIMERS].flatMap(o => Object.values(o));
function srcNote(name) { const it = NAMEDB().find(x => x.name === name || (x.brand + ' – ' + x.name) === name); return it && it.src ? `${it.src}${it.url ? ' · ' + it.url : ''}` : ''; }

// các dòng sau khi áp chỉnh sửa (chưa gồm nhân công, VAT)
function lines(all) {
  const pl = P(), B = pl.BOM, c = cfg(), out = [];
  for (const r0 of B ? B.list : []) {
    const k = keyOf(r0), o = c.over[k] || {};
    let qty = r0.qty;
    if (r0.group === 'Ống' && c.waste !== BASE_WASTE) qty = Math.ceil(r0.qty / (1 + BASE_WASTE / 100) * (1 + c.waste / 100));
    const r = { key: k, auto: true, group: r0.group, name: o.name != null ? o.name : r0.name, unit: o.unit != null ? o.unit : r0.unit, qty: o.qty != null ? +o.qty : qty, price: o.price != null ? +o.price : r0.price || 0, aQty: qty, aPrice: r0.price || 0, aName: r0.name, aUnit: r0.unit, hide: !!o.hide, ed: o, note: o.note != null ? o.note : srcNote(r0.name) };
    if (all || !r.hide) out.push(r);
  }
  // dòng đã sửa nhưng không còn trên bản vẽ thì bỏ qua; dòng bổ sung giữ nguyên
  for (const x of c.extra) out.push({ key: 'x:' + x.id, id: x.id, extra: true, group: x.group || 'Bổ sung', name: x.name || '', unit: x.unit || 'cái', qty: +x.qty || 0, price: +x.price || 0, note: x.note || '' });
  out.sort((a, b) => ix(a.group) - ix(b.group));
  return out;
}
function totals(L) {
  const c = cfg(), sub = L.reduce((s, r) => s + r.qty * r.price, 0), labor = sub * c.labor / 100, vat = (sub + labor) * c.vat / 100;
  return { sub, labor, vat, total: sub + labor + vat, c };
}
// cho xuất file: kèm dòng nhân công, VAT
function rows() {
  const L = lines(), t = totals(L), out = L.map(r => ({ group: r.group, name: r.name, unit: r.unit, qty: r.qty, price: r.price, note: r.note || '' }));
  if (t.c.labor) out.push({ group: 'Chi phí khác', name: `Nhân công lắp đặt (${t.c.labor}% vật tư)`, unit: 'gói', qty: 1, price: Math.round(t.labor), note: '' });
  if (t.c.vat) out.push({ group: 'Chi phí khác', name: `Thuế VAT ${t.c.vat}%`, unit: 'gói', qty: 1, price: Math.round(t.vat), note: '' });
  return out;
}
function catOpts() {
  const grp = (g, o, nm) => `<optgroup label="${esc(g)}">${Object.entries(o).filter(([, x]) => x && x.name).map(([k, x]) => `<option value="${esc(g + '§' + k)}">${esc(nm ? nm(x) : x.name)}${x.price ? ' · ' + fm(x.price) + ' đ' : ''}</option>`).join('')}</optgroup>`;
  return `<option value="">+ Thêm từ thư viện…</option>${grp('Ống', C.PIPES)}${grp('Béc', C.EMITTERS)}${grp('Bơm', C.PUMPS)}${grp('Thiết bị', C.EQUIP)}${grp('Điều khiển', C.TIMERS, x => (x.brand ? x.brand + ' – ' : '') + x.name)}`;
}
function render() {
  const el = $('#boq'); if (!el) return;
  const a = document.activeElement; if (a && el.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'SELECT') && a.dataset.bq !== 'cat') return;
  const pl = P(); if (!pl) return;
  const L = lines(true), t = totals(L.filter(r => !r.hide)), c = t.c;
  const cell = (r, f, v, type, cls) => `<input data-bq="${f}" data-k="${esc(r.key)}" ${type === 'n' ? 'type="number" step="any" min="0"' : ''} value="${esc(v)}" class="${cls || ''}${!r.extra && r.ed && r.ed[f] != null ? ' edited' : ''}" aria-label="${f}">`;
  let h = `<div class="boqbar"><label class="f u"><span>Hao hụt ống</span><input data-bq="waste" type="number" step="1" min="0" value="${c.waste}"><em>%</em></label><label class="f u"><span>Nhân công</span><input data-bq="labor" type="number" step="1" min="0" value="${c.labor}"><em>% vật tư</em></label><label class="f u"><span>VAT</span><input data-bq="vat" type="number" step="1" min="0" value="${c.vat}"><em>%</em></label>
    <button type="button" data-bqc="add">+ Thêm dòng</button><select data-bq="cat">${catOpts()}</select><button type="button" data-bqc="reset" title="Bỏ mọi chỉnh sửa, trở về số tự tính">↺ Trở về số tự tính</button></div>`;
  h += `<div class="tscroll"><table class="boq"><thead><tr><th>#</th><th>Nhóm</th><th>Tên vật tư</th><th>ĐVT</th><th>Số lượng</th><th>Đơn giá (đ)</th><th>Thành tiền (đ)</th><th>Ghi chú</th><th></th></tr></thead><tbody>`;
  let i = 0;
  for (const r of L) {
    const hint = !r.extra && r.ed && (r.ed.qty != null || r.ed.price != null) ? ` title="Tự tính: ${fm(r.aQty, 2)} ${esc(r.aUnit)} × ${fm(r.aPrice)} đ"` : '';
    h += `<tr class="${r.hide ? 'off' : ''}${r.extra ? ' extra' : ''}"${hint}><td>${r.hide ? '' : ++i}</td><td>${r.extra ? cell(r, 'group', r.group, '', 'w6') : esc(r.group)}</td><td>${cell(r, 'name', r.name, '', 'wn')}</td><td>${cell(r, 'unit', r.unit, '', 'w4')}</td><td>${cell(r, 'qty', r.qty, 'n', 'w6')}</td><td>${cell(r, 'price', r.price, 'n', 'w8')}</td><td class="num">${fm(r.qty * r.price)}</td><td>${cell(r, 'note', r.note, '', 'w10')}</td><td class="act">`;
    if (r.extra) h += `<button type="button" data-bqc="del" data-k="${esc(r.key)}" aria-label="Xóa dòng">×</button>`;
    else h += `${r.ed && Object.keys(r.ed).some(k => k !== 'hide') ? `<button type="button" data-bqc="undo" data-k="${esc(r.key)}" title="Trở về số tự tính" aria-label="Trở về số tự tính">↺</button>` : ''}<button type="button" data-bqc="hide" data-k="${esc(r.key)}" title="${r.hide ? 'Đưa lại vào bảng' : 'Không tính dòng này'}" aria-label="Ẩn/hiện dòng">${r.hide ? '＋' : '−'}</button>`;
    h += `</td></tr>`;
  }
  if (!L.length) h += `<tr><td colspan="9" class="hint">Chưa có vật tư: vẽ ống, béc, thiết bị trên bản vẽ hoặc thêm dòng.</td></tr>`;
  h += `</tbody><tfoot><tr><td></td><td colspan="5">Cộng vật tư</td><td class="num">${fm(t.sub)}</td><td colspan="2"></td></tr>`;
  if (c.labor) h += `<tr><td></td><td colspan="5">Nhân công lắp đặt ${c.labor}%</td><td class="num">${fm(t.labor)}</td><td colspan="2"></td></tr>`;
  if (c.vat) h += `<tr><td></td><td colspan="5">VAT ${c.vat}%</td><td class="num">${fm(t.vat)}</td><td colspan="2"></td></tr>`;
  h += `<tr class="tot"><td></td><td colspan="5">Tổng cộng</td><td class="num">${fm(t.total)} đ</td><td colspan="2"></td></tr></tfoot></table></div>`;
  el.innerHTML = h;
}
function edit(fn) { P().edit(d => { d.boq = d.boq || {}; d.boq.over = d.boq.over || {}; d.boq.extra = d.boq.extra || []; fn(d.boq); }, { noCalc: true }); render(); }
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.bq || !t.closest('#boq')) return;
  const f = t.dataset.bq, k = t.dataset.k, num = t.type === 'number', v = num ? (t.value === '' ? null : Math.max(0, parseFloat(t.value))) : t.value;
  if (f === 'cat') {
    if (!t.value) return;
    const [g, key] = t.value.split('§'), src = { 'Ống': C.PIPES, 'Béc': C.EMITTERS, 'Bơm': C.PUMPS, 'Thiết bị': C.EQUIP, 'Điều khiển': C.TIMERS }[g], x = src && src[key];
    if (x) edit(b => b.extra.push({ id: 'x' + Date.now().toString(36), group: g, name: (g === 'Điều khiển' && x.brand ? x.brand + ' – ' : '') + x.name, unit: g === 'Ống' ? 'm' : 'cái', qty: 1, price: x.price || 0, note: x.src ? x.src + (x.url ? ' · ' + x.url : '') : '' }));
    return;
  }
  if (f === 'waste' || f === 'labor' || f === 'vat') { edit(b => { b[f] = v == null ? (f === 'waste' ? BASE_WASTE : 0) : v; }); return; }
  if (!k) return;
  if (k.startsWith('x:')) { edit(b => { const x = b.extra.find(r => r.id === k.slice(2)); if (x) x[f] = v; }); return; }
  edit(b => {
    const r = lines(true).find(x => x.key === k), o = b.over[k] = b.over[k] || {};
    const auto = r ? { name: r.aName, unit: r.aUnit, qty: r.aQty, price: r.aPrice }[f] : undefined;
    if (v == null || v === '' || v === auto) delete o[f]; else o[f] = v;
    if (!Object.keys(o).length) delete b.over[k];
  });
});
document.addEventListener('click', e => {
  const b = e.target.closest('#boq [data-bqc]'); if (!b) return;
  const c = b.dataset.bqc, k = b.dataset.k;
  if (c === 'add') edit(q => q.extra.push({ id: 'x' + Date.now().toString(36), group: 'Bổ sung', name: 'Vật tư mới', unit: 'cái', qty: 1, price: 0 }));
  if (c === 'del') edit(q => { q.extra = q.extra.filter(r => 'x:' + r.id !== k); });
  if (c === 'undo') edit(q => { const h = q.over[k] && q.over[k].hide; if (h) q.over[k] = { hide: true }; else delete q.over[k]; });
  if (c === 'hide') edit(q => { const o = q.over[k] = q.over[k] || {}; if (o.hide) delete o.hide; else o.hide = true; if (!Object.keys(o).length) delete q.over[k]; });
  if (c === 'reset' && confirm('Bỏ mọi chỉnh sửa số lượng, đơn giá và các dòng bổ sung?')) edit(q => { q.over = {}; q.extra = []; q.waste = BASE_WASTE; q.labor = 0; q.vat = 0; });
});
document.addEventListener('plan:calc', render);
window.TuoiBoq = { render, rows, lines, totals };
}
