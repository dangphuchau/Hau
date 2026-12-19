/* Thẻ "Tính nhanh": mô hình theo nhánh */
{
const M = window.TuoiModel, BAR = M.BAR;
const C = window.TuoiCatalog;

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const fb = m => M.fmt(m / BAR, 2);
const lpm = q => M.fmt(q / 60, q / 60 < 10 ? 2 : 1);
const KEY = 'tuoi-he-thong-v1';
let seq = 1;
const nid = () => 'b' + Date.now().toString(36) + (seq++);

/* ---------- Trạng thái và mẫu ---------- */
const B = o => Object.assign({ id: nid(), name: 'Nhánh mới', zone: 1, emit: 'pc4', cust: { qn: 4, pn: 1, x: 0.5, pmin: 0.5, pmax: 3 }, n: 10, sp: 0.5, first: '', pipe: 'pe16', center: false, dz: 0, feedPipe: 'pe16', feedLen: 2, feedDz: 0, micro: 0.5, microDz: 0, microType: 't4', need: 1, needUnit: 'L', area: '' }, o);
const Z = o => Object.assign({ id: 1, name: 'Khu 1', timer: 'digi', starts: '06:00, 17:00', dur: '', on: 15, off: 20, from: '08:00', to: '17:00' }, o);
const SRC = { kind: 'pump', pump: 'per200', custom: { hmax: 20, qmax: 30, w: 125, n: 1.3, sub: false }, lift: 1, tankL: 0, tapBar: 2, tapLpm: 15, gravH: 1 };
const S = o => ({ src: Object.assign({}, SRC, o.src), main: Object.assign({ pipe: 'pe20', len: 15, dz: 0, minor: 10 }, o.main), eq: Object.assign({ filter: true, valve: false, check: false, prv: 0 }, o.eq), branches: o.branches.map(B), zones: o.zones.map(Z), cost: Object.assign({ elec: 3000, water: 12000 }, o.cost) });

/* Mẫu lắp đặt theo công trình (ban công, sân vườn) — mỗi mẫu có diễn họa SVG trong quickart.js */
const BLANK = () => S({
  src: { kind: 'tap', tapBar: 2, tapLpm: 15 },
  main: { pipe: 'pe16', len: 5, dz: 0 }, eq: { filter: true },
  branches: [{ name: 'Nhánh 1', emit: 'pc4', n: 10, sp: 0.5, feedLen: 1, micro: 0.5, need: 1 }],
  zones: [{ id: 1, name: 'Khu 1', timer: 'digi', starts: '06:00' }] });
const TEMPLATES = [
  { k: 'balRail', g: 'bal', name: 'Ban công chậu sàn + chậu treo', desc: 'Bơm màng 12V hút từ xô 30 L, nhỏ giọt bù áp cho chậu sàn, béc cắm mũi tên cho chậu treo lan can.', tags: ['Bơm 12V', 'Nhỏ giọt 2 L/h', 'Ống 16 + 4 mm'], make: () => S({
    src: { kind: 'pump', pump: 'dia60', lift: 0.3, tankL: 30 },
    main: { pipe: 'pe16', len: 3, dz: 0.5 }, eq: { filter: true, prv: 1.5 },
    branches: [
      { name: 'Chậu dưới sàn', emit: 'pc2', n: 10, sp: 0.5, feedLen: 1, micro: 0.6, microDz: 0.3, need: 1 },
      { name: 'Chậu treo lan can', emit: 'arrow', n: 6, sp: 0.6, feedLen: 1, feedDz: 1, micro: 0.4, need: 1.2 }
    ],
    zones: [{ id: 1, name: 'Ban công', timer: 'digi', starts: '06:30, 17:30' }] }) },
  { k: 'balTap', g: 'bal', name: 'Ban công nước máy, timer gắn vòi', desc: 'Không cần bơm: timer pin gắn thẳng vòi, nhỏ giọt gốc chậu và phun sương cho giỏ lan treo.', tags: ['Nước máy', 'Timer vòi', 'Phun sương'], make: () => S({
    src: { kind: 'tap', tapBar: 3, tapLpm: 15 },
    main: { pipe: 'pe16', len: 4, dz: 0.8 }, eq: { filter: true },
    branches: [
      { name: 'Chậu gốc', emit: 'pc4', n: 8, sp: 0.5, feedLen: 1, micro: 0.5, need: 1.5 },
      { name: 'Giỏ lan treo', emit: 'mist1', n: 3, sp: 0.6, pipe: 'pe16', feedLen: 1, feedDz: 1.2, micro: 0.3, needUnit: 'none', need: '' }
    ],
    zones: [{ id: 1, name: 'Ban công', timer: 'tap', starts: '07:00, 17:30' }] }) },
  { k: 'balHigh', g: 'bal', name: 'Ban công chung cư cao tầng', desc: 'Nước máy áp cao ở tầng thấp: van giảm áp về 1,5 bar, bộ điều khiển WiFi hẹn giờ từ điện thoại, bồn cây dài.', tags: ['Van giảm áp', 'WiFi', 'Bồn dài 3 m'], make: () => S({
    src: { kind: 'tap', tapBar: 3.5, tapLpm: 20 },
    main: { pipe: 'pe16', len: 6, dz: 0.3 }, eq: { filter: true, prv: 1.5 },
    branches: [{ name: 'Bồn cây dài', emit: 'pc4', n: 14, sp: 0.25, feedLen: 1.5, micro: 0.3, need: 1 }],
    zones: [{ id: 1, name: 'Ban công', timer: 'wifi', starts: '06:00, 18:00' }] }) },
  { k: 'balVeg', g: 'bal', name: 'Ban công rau sạch thùng xốp', desc: 'Dây nhỏ giọt 16 mm đục sẵn 20 cm chạy dọc 4 thùng xốp, bơm mini từ xô, tưới 2 lần mỗi ngày.', tags: ['Dây nhỏ giọt 16', 'Bơm mini', '4 thùng xốp'], make: () => S({
    src: { kind: 'pump', pump: 'dia36', lift: 0.3, tankL: 30 },
    main: { pipe: 'pe16', len: 3, dz: 0.4 }, eq: { filter: true, prv: 1.5 },
    branches: [{ name: 'Thùng xốp rau', emit: 'line16', n: 12, sp: 0.2, pipe: 'pe16', feedLen: 1, micro: 0, need: 4, needUnit: 'mm', area: 1.6 }],
    zones: [{ id: 1, name: 'Rau', timer: 'digi', starts: '06:00, 16:30' }] }) },
  { k: 'gLawn', g: 'garden', name: 'Sân vườn bãi cỏ, 2 khu van điện', desc: 'Bơm ly tâm 750 W, béc pop-up thu lên mặt cỏ khi không tưới, 2 van điện chia khu trước và sau.', tags: ['Pop-up', 'Bơm 750 W', '2 khu'], make: () => S({
    src: { kind: 'pump', pump: 'cen750', lift: 3 },
    main: { pipe: 'pvc34', len: 25, dz: 0 }, eq: { filter: true, valve: true },
    branches: [
      { name: 'Cỏ sân trước', zone: 1, emit: 'popup', n: 4, sp: 4, pipe: 'pvc27', feedPipe: 'pvc34', feedLen: 5, micro: 0, need: 5, needUnit: 'mm', area: 64 },
      { name: 'Cỏ sân sau', zone: 2, emit: 'popup', n: 4, sp: 4, pipe: 'pvc27', feedPipe: 'pvc34', feedLen: 14, micro: 0, need: 5, needUnit: 'mm', area: 64 }
    ],
    zones: [{ id: 1, name: 'Sân trước', timer: 'ctrl', starts: '05:30' }, { id: 2, name: 'Sân sau', timer: 'ctrl', starts: '06:00' }] }) },
  { k: 'gFlower', g: 'garden', name: 'Vườn hoa + bụi hàng rào', desc: 'Béc phun mưa mini cho bồn hoa, nhỏ giọt từng gốc bụi hàng rào; dùng nước máy, chia 2 khu.', tags: ['Phun mưa', 'Nhỏ giọt gốc', 'Nước máy'], make: () => S({
    src: { kind: 'tap', tapBar: 2.5, tapLpm: 20 },
    main: { pipe: 'pe20', len: 12, dz: 0 }, eq: { filter: true, valve: true },
    branches: [
      { name: 'Bồn hoa', zone: 1, emit: 'spray', n: 8, sp: 1.2, feedPipe: 'pe20', feedLen: 4, micro: 0.5, microDz: 0.3, need: 4, needUnit: 'mm', area: 10 },
      { name: 'Gốc hàng rào', zone: 2, emit: 'pc8', n: 12, sp: 0.8, feedPipe: 'pe20', feedLen: 8, micro: 0.4, need: 3 }
    ],
    zones: [{ id: 1, name: 'Bồn hoa', timer: 'ctrl', starts: '06:00' }, { id: 2, name: 'Hàng rào', timer: 'ctrl', starts: '06:20' }] }) },
  { k: 'gFruit', g: 'garden', name: 'Vườn cây ăn trái, bơm giếng', desc: 'Bơm hỏa tiễn thả giếng 12 m, van giảm áp 2 bar, béc sủi gốc tạo vũng thấm quanh gốc cây; ống PE 25 chạy dọc hàng cây.', tags: ['Bơm giếng', 'Sủi gốc', 'Ống 25 mm'], make: () => S({
    src: { kind: 'pump', pump: 'well370', lift: -12 },
    main: { pipe: 'pe25', len: 20, dz: 12 }, eq: { filter: true, check: true, prv: 2 },
    branches: [{ name: 'Hàng cây', emit: 'bubbler', n: 16, sp: 4, pipe: 'pe25', feedPipe: 'pe25', feedLen: 5, micro: 0.5, need: 20 }],
    zones: [{ id: 1, name: 'Vườn cây', timer: 'ctrl', starts: '05:30' }] }) },
  { k: 'gRoof', g: 'garden', name: 'Vườn sân thượng, bơm dưới nhà', desc: 'Bơm màng 100 W đặt tầng trệt hút từ bồn, đẩy lên sân thượng cao 9 m: dây nhỏ giọt cho luống rau, béc 8 L/h cho chậu lớn.', tags: ['Đẩy cao 9 m', 'Luống rau', 'Chậu lớn'], make: () => S({
    src: { kind: 'pump', pump: 'dia100', lift: 0.5, tankL: 200 },
    main: { pipe: 'pe20', len: 18, dz: 9 }, eq: { filter: true, check: true, prv: 1.8 },
    branches: [
      { name: 'Luống rau', emit: 'line16', n: 40, sp: 0.3, pipe: 'pe16', feedLen: 2, micro: 0, need: 5, needUnit: 'mm', area: 12 },
      { name: 'Chậu cây lớn', emit: 'pc8', n: 8, sp: 0.8, feedLen: 4, micro: 1, microDz: 0.4, need: 6 }
    ],
    zones: [{ id: 1, name: 'Sân thượng', timer: 'digi', starts: '06:00, 17:00' }] }) }
];

let state, out = null, selZone = 0, curPreset = '';
const undo = [];
let last = '';
const openBr = new Set();
// Mỗi lần mở app: bắt đầu lại từ đầu (không nạp cấu hình cũ); dự án đã lưu vẫn mở được qua mục Dự án.
state = BLANK(); state._preset = ''; curPreset = '';
if (state.branches[0]) openBr.add(state.branches[0].id);
last = JSON.stringify(state);

/* ---------- Ô nhập ---------- */
const idOf = p => 'i-' + p.replace(/\./g, '-');
const get = p => p.split('.').reduce((o, k) => (o == null ? o : o[k]), state);
function setP(p, v) { const ks = p.split('.'), k = ks.pop(); const o = ks.reduce((o, k) => (o[k] == null ? (o[k] = {}) : o[k]), state); o[k] = v; }
const num = (lbl, p, o = {}) => `<label class="f${o.u ? ' u' : ''}${o.w2 ? ' w2' : ''}"><span>${lbl}</span><input id="${idOf(p)}" data-p="${p}" type="number" step="any" inputmode="decimal"${o.min != null ? ` min="${o.min}"` : ''} value="${esc(get(p))}"${o.ph != null ? ` placeholder="${esc(o.ph)}"` : ''}>${o.u ? `<em>${o.u}</em>` : ''}</label>`;
const txt = (lbl, p, o = {}) => `<label class="f${o.w2 ? ' w2' : ''}"><span>${lbl}</span><input id="${idOf(p)}" data-p="${p}" type="${o.type || 'text'}" value="${esc(get(p))}"${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}></label>`;
const sel = (lbl, p, opts, o = {}) => { const v = String(get(p)); return `<label class="f${o.w2 ? ' w2' : ''}"><span>${lbl}</span><select id="${idOf(p)}" data-p="${p}"${o.re ? ' data-re="1"' : ''}${o.t ? ` data-t="${o.t}"` : ''}>${opts.map(x => x.g ? `<optgroup label="${esc(x.g)}">${x.o.map(([k, t]) => `<option value="${esc(k)}"${String(k) === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</optgroup>` : `<option value="${esc(x[0])}"${String(x[0]) === v ? ' selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`; };
const chk = (lbl, p) => `<label class="c"><input id="${idOf(p)}" data-p="${p}" type="checkbox"${get(p) ? ' checked' : ''}>${lbl}</label>`;
const pipeOpts = Object.entries(M.PIPES).map(([k, p]) => [k, `${p.name} (trong ${M.fmt(p.id, 1)} mm)`]);
const emitOpts = (() => { const g = {}; for (const [k, e] of Object.entries(M.EMITTERS)) (g[e.cat] = g[e.cat] || []).push([k, `${e.name} · ${M.fmt(e.pmin, 1)}–${M.fmt(e.pmax, 1)} bar`]); return Object.entries(g).map(([c, o]) => ({ g: c, o })).concat([{ g: 'Khác', o: [['custom', 'Tùy chỉnh theo nhãn béc…']] }]); })();

function renderInputs() {
  const s = state.src, kind = s.kind;
  const pumpOpts = Object.entries(C.PUMP_TYPES).map(([t, g]) => ({ g, o: Object.entries(M.PUMPS).filter(([, p]) => p.type === t).map(([k, p]) => [k, `${p.name} · ${p.hmax} m · ${p.qmax} L/ph`]) })).filter(x => x.o.length).concat([{ g: 'Khác', o: [['custom', 'Tùy chỉnh theo nhãn máy…']] }]);
  let h = `<div class="g">${sel('Nguồn nước', 'src.kind', [['pump', 'Bơm (đặt dưới nhà, cạnh bể/xô)'], ['tap', 'Nước máy trực tiếp'], ['gravity', 'Bồn trên cao tự chảy']], { w2: 1, re: 1 })}`;
  if (kind === 'pump') {
    h += sel('Máy bơm', 'src.pump', pumpOpts, { w2: 1, re: 1 });
    if (s.pump === 'custom') {
      h += num('Cột áp tối đa H<sub>max</sub>', 'src.custom.hmax', { u: 'm' }) + num('Lưu lượng tối đa Q<sub>max</sub>', 'src.custom.qmax', { u: 'L/ph' }) + num('Công suất', 'src.custom.w', { u: 'W' }) + sel('Dạng bơm', 'src.custom.n', [['2', 'Ly tâm'], ['1.3', 'Đẩy cao (bánh cánh xoáy)'], ['1', 'Bơm màng 12/24V']], { t: 'n' }) + `<div class="w2">${chk('Bơm chìm (đặt ngập trong nước)', 'src.custom.sub')}</div>`;
    } else { const p = M.PUMPS[s.pump]; if (p) h += `<p class="hint w2">H<sub>max</sub> ${fm(p.hmax)} m (${fm(p.hmax / BAR, 1)} bar) · Q<sub>max</sub> ${fm(p.qmax)} L/phút · ${fm(p.w, 0)} W. Thông số tham khảo, nên sửa theo nhãn máy.</p>`; }
    h += num('Bơm cao hơn mặt nước', 'src.lift', { u: 'm' }) + num('Dung tích bể/xô (0 = bể lớn)', 'src.tankL', { u: 'L', min: 0 });
    h += `<p class="hint w2">Mặt nước cao hơn bơm thì nhập số âm. Bơm màng mini chỉ tự hút được 1–2 m.</p>`;
  } else if (kind === 'tap') {
    h += num('Áp nước máy khi đóng vòi', 'src.tapBar', { u: 'bar', min: 0 }) + num('Lưu lượng khi mở hết vòi', 'src.tapLpm', { u: 'L/ph', min: 0 });
    h += `<p class="hint w2">Đo nhanh: hứng xô 10 L ở vòi mở hết, bấm giờ; 10 ÷ số phút = L/phút. Áp nước máy thường 0,5–2 bar, yếu vào giờ cao điểm.</p>`;
  } else {
    h += num('Cột nước trong bồn (mực nước)', 'src.gravH', { u: 'm', min: 0 });
    h += `<p class="hint w2">Cột nước tới béc = mực nước trong bồn + độ cao đáy bồn so với điểm chia nhánh. Bồn trên mái cao hơn điểm chia 6 m thì nhập −6 ở ô “Điểm chia nhánh cao hơn nguồn”. Muốn nhập thẳng tổng cột nước H thì đặt mực nước = H và ô đó = 0.</p>`;
  }
  $('#fSrc').innerHTML = h + '</div>';

  $('#fMain').innerHTML = `<div class="g">${sel('Ống chính', 'main.pipe', pipeOpts, { w2: 1 })}${num('Chiều dài ống chính', 'main.len', { u: 'm', min: 0 })}${num(kind === 'pump' ? 'Điểm chia nhánh cao hơn bơm' : 'Điểm chia nhánh cao hơn nguồn', 'main.dz', { u: 'm' })}${num('Co, tê, khởi thủy (cộng thêm)', 'main.minor', { u: '%', min: 0 })}${num('Van giảm áp (0 = không lắp)', 'eq.prv', { u: 'bar', min: 0 })}
  <div class="w2">${chk('Lọc lưới/đĩa đầu nguồn', 'eq.filter')}${chk('Van điện từ mỗi khu', 'eq.valve')}${chk('Van một chiều', 'eq.check')}</div></div>`;

  const zOpts = state.zones.map(z => [String(z.id), z.name]);
  $('#fBr').innerHTML = state.branches.map((b, i) => {
    const P = 'branches.' + i, e = b.emit === 'custom' ? null : M.EMITTERS[b.emit];
    const inline = e && e.inline;
    let x = `<details class="br" data-id="${esc(b.id)}"${openBr.has(b.id) ? ' open' : ''}><summary><b>${esc(b.name)}</b><span class="pill" id="bs-${esc(b.id)}"></span></summary><div class="body"><div class="g">`;
    x += txt('Tên nhánh', P + '.name') + sel('Thuộc khu', P + '.zone', zOpts);
    x += `<h3 class="w2">Béc</h3>` + sel('Loại béc', P + '.emit', emitOpts, { w2: 1, re: 1 });
    if (b.emit === 'custom') x += num('Lưu lượng định mức', P + '.cust.qn', { u: 'L/h' }) + num('tại áp', P + '.cust.pn', { u: 'bar' }) + num('Số mũ x (0 = bù áp)', P + '.cust.x') + num('Áp tối thiểu', P + '.cust.pmin', { u: 'bar' }) + num('Áp tối đa', P + '.cust.pmax', { u: 'bar' });
    x += num(inline ? 'Số lỗ nhỏ giọt' : 'Số béc', P + '.n', { min: 1 }) + num(inline ? 'Khoảng cách lỗ' : 'Khoảng cách béc', P + '.sp', { u: 'm', min: 0 });
    x += `<h3 class="w2">Ống nhánh (ống mang béc)</h3>` + sel('Loại ống', P + '.pipe', pipeOpts, { w2: 1 }) + sel('Cấp nước vào', P + '.center', [['false', 'Đầu nhánh'], ['true', 'Giữa nhánh']], { t: 'bool' }) + num('Cuối nhánh cao hơn đầu', P + '.dz', { u: 'm' }) + num('Đầu nhánh tới béc đầu', P + '.first', { u: 'm', ph: String(b.sp) });
    x += `<p class="hint w2" id="bl-${esc(b.id)}"></p>`;
    x += `<h3 class="w2">Ống dẫn từ điểm chia tới nhánh</h3>` + sel('Loại ống', P + '.feedPipe', pipeOpts, { w2: 1 }) + num('Chiều dài', P + '.feedLen', { u: 'm', min: 0 }) + num('Nhánh cao hơn điểm chia', P + '.feedDz', { u: 'm' });
    if (e) x += `<p class="hint w2">${esc(C.PATTERNS[e.pat] || '')}${e.r ? ` · bán kính tưới ~${fm(e.r, 2)} m` : ''}${e.arc && e.arc < 360 ? ` · góc ${e.arc}°` : ''} · nối ${esc({ barb4: 'dây 4 ly', push6: 'ống 6 mm cắm nhanh', inline: 'trong ống', thread: 'ren 1/2"' }[e.conn] || '')}. Hợp với: ${esc(e.plants.join(', '))}.</p>`;
    if (!inline) x += `<h3 class="w2">Dây nối từ ống nhánh tới béc</h3>` + sel('Loại dây', P + '.microType', Object.entries(C.PIPES).filter(([, p]) => p.group === 'micro').map(([k, p]) => [k, p.name + ' · ' + p.join])) + num('Dài mỗi dây (0 = gắn thẳng)', P + '.micro', { u: 'm', min: 0 }) + num('Béc cao hơn ống nhánh', P + '.microDz', { u: 'm' });
    x += `<h3 class="w2">Nhu cầu nước</h3>` + sel('Cách tính', P + '.needUnit', [['L', 'Lít mỗi béc mỗi ngày'], ['mm', 'mm mỗi ngày theo diện tích'], ['none', 'Không tính, tự đặt phút']], { re: 1 });
    if (b.needUnit !== 'none') x += num(b.needUnit === 'mm' ? 'Lượng nước' : 'Lít mỗi béc', P + '.need', { u: b.needUnit === 'mm' ? 'mm/ng' : 'L/ng', min: 0 });
    if (b.needUnit === 'mm') x += num('Diện tích tưới', P + '.area', { u: 'm²', min: 0, ph: 'tự tính' });
    x += `<label class="f w2"><span>Điền nhanh theo loại cây</span><select data-need="${i}" id="need-${esc(b.id)}"><option value="">Chọn mẫu…</option>${M.NEEDS.map((n, j) => `<option value="${j}">${esc(n.name)}: ${fm(n.v)} ${n.u === 'mm' ? 'mm/ngày' : 'L/ngày'}</option>`).join('')}</select></label>`;
    x += `</div><div class="btns"><button type="button" data-act="dupBr" data-i="${i}">Nhân bản</button><button type="button" data-act="delBr" data-i="${i}"${state.branches.length < 2 ? ' disabled' : ''}>Xóa nhánh</button></div></div></details>`;
    return x;
  }).join('');

  const tOpts = [...new Set(Object.values(M.TIMERS).map(t => t.brand))].map(b => ({ g: b, o: Object.entries(M.TIMERS).filter(([, t]) => t.brand === b).map(([k, t]) => [k, t.name]) }));
  $('#fZone').innerHTML = state.zones.map((z, i) => {
    const P = 'zones.' + i, t = M.TIMERS[z.timer] || M.TIMERS.digi;
    let x = `<div class="g" style="margin-bottom:14px">` + txt('Tên khu', P + '.name') + sel('Đồng hồ hẹn giờ', P + '.timer', tOpts, { re: 1 });
    if (t.cycle) x += num('Mỗi lần phun', P + '.on', { u: 'giây', min: 1 }) + num('Nghỉ giữa 2 lần', P + '.off', { u: 'phút', min: 0 }) + txt('Từ giờ', P + '.from', { type: 'time' }) + txt('Đến giờ', P + '.to', { type: 'time' });
    else x += txt('Giờ bắt đầu', P + '.starts', { ph: '06:00, 17:00' }) + num('Mỗi lần tưới', P + '.dur', { u: 'phút', min: 0, ph: 'tự động' });
    x += `<p class="hint w2" id="zs-${i}"></p>`;
    if (state.zones.length > 1) x += `<div class="w2"><button type="button" data-act="delZone" data-i="${i}">Xóa khu</button></div>`;
    return x + '</div>';
  }).join('');

  $('#fCost').innerHTML = `<div class="g">${num('Giá điện', 'cost.elec', { u: 'đ/kWh', min: 0 })}${num('Giá nước máy', 'cost.water', { u: 'đ/m³', min: 0 })}</div>`;
  $('#undo').disabled = !undo.length;
  if (out) decorate();
}

function readVal(el) {
  if (el.type === 'checkbox') return el.checked;
  if (el.dataset.t === 'bool') return el.value === 'true';
  if (el.dataset.t === 'n') return parseFloat(el.value);
  if (el.type === 'number') return el.value === '' ? '' : parseFloat(el.value);
  return el.value;
}

/* ---------- Sự kiện ---------- */
let tCalc = 0, tSave = 0;
function changed(reInputs) {
  if (reInputs) { const a = document.activeElement && document.activeElement.id; renderInputs(); if (a) { const el = document.getElementById(a); if (el) el.focus(); } }
  clearTimeout(tCalc); tCalc = setTimeout(calc, 140);
  clearTimeout(tSave); tSave = setTimeout(commit, 500);
}
function commit() {
  const j = JSON.stringify(state);
  if (j === last) return;
  undo.push(last); if (undo.length > 60) undo.shift();
  last = j; $('#undo').disabled = false;
  try { localStorage.setItem(KEY, j); } catch (e) {}
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.need != null) {
    const n = M.NEEDS[+el.value], b = state.branches[+el.dataset.need];
    if (n && b) { b.need = n.v; b.needUnit = n.u; changed(true); }
    return;
  }
  const p = el.dataset.p; if (!p) return;
  setP(p, readVal(el));
  if (p === 'src.kind' || p === 'src.pump') { curPreset = ''; state._preset = ''; markPresets(); }
  if (/^branches\.\d+\.name$/.test(p)) { const d = el.closest('details'); if (d) d.querySelector('summary b').textContent = el.value; }
  if (/^zones\.\d+\.name$/.test(p)) { changed(false); return; }
  changed(!!el.dataset.re);
});
document.addEventListener('change', e => { if (/^zones\.\d+\.name$/.test(e.target.dataset.p || '')) renderInputs(); });
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('br')) { if (d.open) openBr.add(d.dataset.id); else openBr.delete(d.dataset.id); } }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, i = +t.dataset.i;
  if (a === 'addBr') { const z = state.zones[selZone] || state.zones[0]; const b = B({ name: 'Nhánh ' + (state.branches.length + 1), zone: z.id }); state.branches.push(b); openBr.add(b.id); changed(true); }
  if (a === 'dupBr') { const b = JSON.parse(JSON.stringify(state.branches[i])); b.id = nid(); b.name += ' (2)'; state.branches.splice(i + 1, 0, b); openBr.add(b.id); changed(true); }
  if (a === 'delBr' && state.branches.length > 1) { state.branches.splice(i, 1); changed(true); }
  if (a === 'addZone') { const id = Math.max(0, ...state.zones.map(z => +z.id || 0)) + 1; state.zones.push(Z({ id, name: 'Khu ' + id, timer: state.zones[0].timer === 'cyc' ? 'digi' : state.zones[0].timer, starts: '07:00' })); changed(true); }
  if (a === 'delZone' && state.zones.length > 1) { const z = state.zones.splice(i, 1)[0]; state.branches.forEach(b => { if (String(b.zone) === String(z.id)) b.zone = state.zones[0].id; }); selZone = 0; changed(true); }
  if (a === 'zone') { selZone = i; drawHero(); drawChart(); drawBudget(); }
  if (a === 'preset') { const p = TEMPLATES.find(p => p.k === t.dataset.k); if (p) { state = p.make(); state._preset = p.k; curPreset = p.k; selZone = 0; openBr.clear(); openBr.add(state.branches[0].id); markPresets(); changed(true); toast('Đã nạp mẫu: ' + p.name); } }
  if (a === 'fresh') { state = BLANK(); state._preset = ''; curPreset = ''; selZone = 0; openBr.clear(); openBr.add(state.branches[0].id); markPresets(); changed(true); toast('Bắt đầu thiết kế mới'); }
  if (a === 'tplg') { tplG = t.dataset.g; markPresets(); }
  if (a === 'usePump') { state.src.kind = 'pump'; state.src.pump = t.dataset.k; curPreset = ''; state._preset = ''; markPresets(); changed(true); toast('Đã đổi sang ' + M.PUMPS[t.dataset.k].name); }
});
document.addEventListener('keydown', e => { const t = e.target.closest && e.target.closest('.rw.pick'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); } });
$('#undo').addEventListener('click', () => { if (!undo.length) return; clearTimeout(tSave); last = undo.pop(); state = JSON.parse(last); try { localStorage.setItem(KEY, last); } catch (e) {} curPreset = state._preset || ''; markPresets(); renderInputs(); calc(); });
$('#copy').addEventListener('click', () => {
  const j = JSON.stringify(state, null, 1);
  const done = () => toast('Đã sao chép cấu hình');
  const fail = () => { $('#imp').hidden = false; $('#impBtn').setAttribute('aria-expanded', 'true'); $('#impTxt').value = j; $('#impTxt').select(); toast('Chọn và sao chép trong ô bên dưới'); };
  try { navigator.clipboard.writeText(j).then(done, fail); } catch (e) { fail(); }
});
$('#impBtn').addEventListener('click', () => { const h = !$('#imp').hidden; $('#imp').hidden = h; $('#impBtn').setAttribute('aria-expanded', String(!h)); });
$('#impGo').addEventListener('click', () => {
  try {
    const s = JSON.parse($('#impTxt').value);
    if (!s || !Array.isArray(s.branches) || !Array.isArray(s.zones)) throw 0;
    state = S(s); state.branches.forEach((b, i) => { b.id = s.branches[i].id || b.id; });
    selZone = 0; curPreset = ''; markPresets(); changed(true); $('#imp').hidden = true; toast('Đã nạp cấu hình');
  } catch (e) { toast('Cấu hình không hợp lệ'); }
});
let tToast = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tToast); tToast = setTimeout(() => t.classList.remove('on'), 2200); }
let tplG = 'all';
const ART = k => (window.TuoiArt ? window.TuoiArt.scene(k) : '');
function markPresets() {
  const el = $('#presets'); if (!el) return;
  const G = [['all', 'Tất cả'], ['bal', 'Ban công'], ['garden', 'Sân vườn']];
  const list = TEMPLATES.filter(p => tplG === 'all' || p.g === tplG);
  el.innerHTML = `<div class="tplhead"><div class="seg" role="group" aria-label="Lọc mẫu">${G.map(([k, t]) => `<button type="button" data-act="tplg" data-g="${k}" aria-pressed="${k === tplG}">${t}</button>`).join('')}</div><span class="tplnote">Chọn một mẫu lắp đặt để nạp sẵn thiết bị, hoặc bắt đầu trống rồi tự thêm nhánh.</span></div>
  <div class="tplgrid"><button type="button" class="tpl fresh" data-act="fresh" aria-pressed="${!curPreset}"><span class="art">${ART('blank')}</span><span class="tt"><i class="kind">Mới</i><b>Bắt đầu từ đầu</b><small>Nước máy, 1 nhánh trống — tự nhập theo công trình thực tế.</small></span></button>
  ${list.map(p => `<button type="button" class="tpl ${p.g}" data-act="preset" data-k="${p.k}" aria-pressed="${p.k === curPreset}"><span class="art">${ART(p.k)}</span><span class="tt"><i class="kind">${p.g === 'bal' ? 'Ban công' : 'Sân vườn'}</i><b>${esc(p.name)}</b><small>${esc(p.desc)}</small><span class="tags">${p.tags.map(x => `<em>${esc(x)}</em>`).join('')}</span></span></button>`).join('')}</div>`;
}

/* ---------- Tính và hiển thị ---------- */
function calc() {
  try { out = M.compute(state); } catch (err) { console.error(err); return; }
  if (selZone >= out.zones.length) selZone = 0;
  drawHero(); drawWarn(); drawChart(); drawBudget(); drawTable(); drawPumps(); drawPlan(); drawBom(); decorate();
  document.dispatchEvent(new CustomEvent('quick:calc'));
}

const zr = () => out && out.zones[selZone];
const sumN = (r, f) => r.branches.reduce((t, b) => t + f(b), 0);
const crit = r => r.branches.reduce((a, b) => (b.pemin / b.e.pminM < a.pemin / a.e.pminM ? b : a));

function decorate() {
  // trạng thái từng nhánh trên thẻ nhập + gợi ý thời gian
  for (const z of out.zones) for (const b of (z.run ? z.run.branches : [])) {
    const el = document.getElementById('bs-' + b.br.id); if (!el) continue;
    const bad = b.nDry + b.nLow;
    el.innerHTML = `${b.n} × ${esc(b.e.name)} · ${lpm(b.Q)} L/ph · <span class="${bad ? 'ba' : b.nHigh || b.qvar > 0.1 ? 'wa' : 'ok'}">${bad ? bad + ' béc thiếu áp' : b.nHigh ? 'quá áp' : b.qvar > 0.1 ? 'chênh ' + fm(b.qvar * 100, 0) + '%' : 'đủ áp'}</span>`;
    const l = document.getElementById('bl-' + b.br.id); if (l) { const L = (b.n - 1) * (+b.br.sp || 0) + (b.br.center ? +b.br.sp || 0 : (b.br.first === '' ? +b.br.sp : +b.br.first) || 0); l.textContent = `Ống nhánh dài khoảng ${fm(L)} m.`; }
  }
  for (const b of state.branches) if (!out.zones.some(z => z.run && z.run.branches.some(x => x.br.id === b.id))) { const el = document.getElementById('bs-' + b.id); if (el) el.textContent = 'chưa thuộc khu nào'; }
  out.zones.forEach((z, i) => {
    const el = document.getElementById('zs-' + i); if (!el) return;
    const p = z.plan;
    if (!z.run) { el.textContent = 'Khu này chưa có nhánh nào.'; return; }
    if (p.mode === 'cycle') el.textContent = `${p.cycles} lần phun/ngày, tổng ${fm(p.minutesDay)} phút, ${fm(p.Lday)} L/ngày.`;
    else el.textContent = p.sug != null ? `Gợi ý ${fm(p.sug, 0)} phút mỗi lần (đủ nhu cầu, đã tính độ đồng đều, làm tròn theo bước timer). ${p.auto ? 'Đang dùng gợi ý.' : ''}` : 'Đặt nhu cầu nước ở nhánh để có gợi ý thời gian.';
    const d = document.getElementById(idOf('zones.' + i + '.dur')); if (d) d.placeholder = p.sug != null ? 'tự động: ' + p.sug : 'tự động';
  });
}

function drawHero() {
  const z = zr(), r = z && z.run, el = $('#read');
  let tabs = out.zones.length > 1 ? `<div class="ztabs" role="group" aria-label="Chọn khu">${out.zones.map((x, i) => `<button type="button" data-act="zone" data-i="${i}" aria-pressed="${i === selZone}">${esc(x.zone.name)}</button>`).join('')}</div>` : '';
  if (!r) { el.innerHTML = tabs + '<h2>Khu này chưa có nhánh tưới</h2>'; drawSchem(); return; }
  const tot = sumN(r, b => b.n), dry = sumN(r, b => b.nDry), low = sumN(r, b => b.nLow), high = sumN(r, b => b.nHigh), ok = tot - dry - low;
  const head = r.Q < 0.01 ? 'Không có nước tới béc' : dry + low ? `Thiếu áp: ${dry + low}/${tot} béc dưới mức tối thiểu` : high ? `Dư áp: ${high}/${tot} béc vượt áp tối đa` : `Đủ áp: ${ok}/${tot} béc chạy đúng thông số`;
  const c = crit(r), p = z.plan;
  const srcLbl = r.src === 'pump' ? 'Cột áp bơm' : r.src === 'tap' ? 'Áp nước máy khi chạy' : 'Cột nước bồn';
  const req = r.req;
  let need = '';
  if (req && req.impossible) need = 'Không nguồn nào đạt áp thiết kế với cấu hình ống này.';
  else if (req) need = `Để mọi béc đạt áp thiết kế cần <b>${lpm(req.Q)} L/phút</b> ở cột áp <b>≥ ${fm(req.H)} m (${fm(req.H / BAR, 2)} bar)</b>${r.src === 'pump' ? ' tại bơm' : ' tại nguồn'}.`;
  el.innerHTML = tabs + `<h2>${esc(head)}</h2><div class="stats">
    <div class="stat"><b>${lpm(r.Q)}<small>L/phút</small></b><span>Lưu lượng (${fm(r.Q, 0)} L/h)</span></div>
    <div class="stat"><b>${fm(r.Hsrc)}<small>m</small></b><span>${srcLbl}, ${fb(r.Hsrc)} bar</span></div>
    <div class="stat ${c.nDry ? 'dead' : c.nLow ? 'hot' : ''}"><b>${fb(c.pemin)}<small>bar</small></b><span>Áp béc yếu nhất (${esc(c.name)}), cần ≥ ${fm(c.e.pmin, 2)}</span></div>
    <div class="stat"><b>${p.mode === 'cycle' ? fm(p.minutesDay, 0) : fm(p.dur, 0)}<small>phút</small></b><span>${p.mode === 'cycle' ? `phun mỗi ngày (${p.cycles} lần)` : `mỗi lần × ${p.runs} lần/ngày`}, ${fm(p.Lday, 0)} L/ngày</span></div>
  </div>${need ? `<div class="needbox">${need}</div>` : ''}`;
  drawSchem();
}

/* Sơ đồ: mặt cắt độ cao, bơm → ống chính → các nhánh */
const schem = $('#schem');
function drawSchem() {
  if (!out) return;
  const W = Math.max(320, schem.clientWidth || 600), Hh = Math.round(Math.min(470, Math.max(300, W * 0.58)));
  schem.setAttribute('viewBox', `0 0 ${W} ${Hh}`); schem.setAttribute('height', Hh);
  const s = state.src, kind = s.kind, mDz = +state.main.dz || 0, lift = kind === 'pump' ? (+s.lift || 0) : 0;
  const z = zr(), runMap = new Map();
  out.zones.forEach((zz, i) => { if (zz.run) zz.run.branches.forEach(b => runMap.set(b.br.id, { b, active: i === selZone })); });
  const brs = state.branches.map(b => ({ b, z0: mDz + (+b.feedDz || 0), dz: +b.dz || 0, r: runMap.get(b.id) }));
  let zlo = Math.min(0, -lift - 0.6, mDz, ...brs.map(x => Math.min(x.z0, x.z0 + x.dz))) - 0.6;
  let zhi = Math.max(3, kind === 'gravity' ? (+s.gravH || 1) + 0.6 : 0, mDz + 1, ...brs.map(x => Math.max(x.z0, x.z0 + x.dz) + Math.max(0, +x.b.microDz || 0) + 1.2));
  const top = 22, bot = 26, L = 46;
  const y = v => top + (zhi - v) / (zhi - zlo) * (Hh - top - bot);
  const C = { pipe: '#9fd6ff', txt: '#e9f4ff', mut: 'rgba(233,244,255,.62)', grid: 'rgba(255,255,255,.13)', water: '#2f86c9' };
  const st = { ok: '#6fe08a', low: '#ffc14d', dry: '#ff6e62', high: '#f59bff' };
  let g = '';
  // vạch độ cao
  const stepZ = zhi - zlo > 24 ? 6 : 3;
  for (let v = Math.ceil(zlo / stepZ) * stepZ; v <= zhi; v += stepZ) {
    g += `<line x1="${L}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" stroke="${C.grid}" stroke-dasharray="${v === 0 ? '0' : '3 5'}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="${C.mut}">${v > 0 ? '+' : ''}${v} m</text>`;
  }
  // nguồn
  const xs = L + 46, y0 = y(0);
  if (kind === 'pump') {
    const wl = y(-lift), tb = Math.max(wl + 18, y(Math.min(-lift, 0) - 0.5));
    g += `<rect x="${L + 6}" y="${Math.min(wl, y0) - 12}" width="36" height="${tb - Math.min(wl, y0) + 12}" rx="4" fill="rgba(255,255,255,.06)" stroke="${C.mut}"/><rect x="${L + 7}" y="${wl}" width="34" height="${Math.max(2, tb - wl - 1)}" fill="${C.water}" opacity=".85"/>`;
    g += `<path d="M${L + 24} ${wl + 8} V${y0} H${xs}" fill="none" stroke="${C.pipe}" stroke-width="2.5"/>`;
    g += `<rect x="${xs}" y="${y0 - 13}" width="36" height="26" rx="6" fill="#e9f4ff"/><circle cx="${xs + 13}" cy="${y0}" r="8" fill="#083554"/><circle cx="${xs + 13}" cy="${y0}" r="3" fill="#e9f4ff"/>`;
    g += `<text x="${xs - 2}" y="${y0 + 30}" font-size="12" fill="${C.txt}">Bơm</text>`;
  } else if (kind === 'tap') {
    g += `<rect x="${xs}" y="${y0 - 10}" width="28" height="20" rx="4" fill="#e9f4ff"/><rect x="${xs + 9}" y="${y0 - 20}" width="10" height="10" fill="#e9f4ff"/><text x="${xs - 8}" y="${y0 + 30}" font-size="12" fill="${C.txt}">Nước máy</text>`;
  } else {
    const gh = +s.gravH || 1;
    g += `<rect x="${xs - 2}" y="${y(gh + 0.3)}" width="40" height="${y0 - y(gh + 0.3)}" rx="5" fill="rgba(255,255,255,.08)" stroke="${C.mut}"/><rect x="${xs - 1}" y="${y(gh)}" width="38" height="${y0 - y(gh)}" fill="${C.water}" opacity=".85"/><text x="${xs - 2}" y="${y0 + 18}" font-size="12" fill="${C.txt}">Bồn</text>`;
  }
  const xo = xs + 36, xr = xo + 22, xn = xr + 34;
  // làn của từng nhánh, tránh chồng nhau
  const lanes = brs.map((x, i) => ({ i, yy: y(x.z0) })).sort((a, b) => a.yy - b.yy);
  const gap = 46, minY = top + 18;
  lanes.forEach((l, k) => { if (k === 0) l.yy = Math.max(l.yy, minY); else l.yy = Math.max(l.yy, lanes[k - 1].yy + gap); });
  const over = lanes.length ? lanes[lanes.length - 1].yy - (Hh - bot - 6) : 0;
  if (over > 0) for (let k = lanes.length - 1; k >= 0; k--) { lanes[k].yy -= over; if (k < lanes.length - 1 && lanes[k].yy > lanes[k + 1].yy - gap) lanes[k].yy = lanes[k + 1].yy - gap; }
  const ym = y(mDz), yAll = lanes.map(l => l.yy).concat([ym]);
  g += `<path d="M${xo} ${y0} H${xr} V${ym} H${xn}" fill="none" stroke="${C.pipe}" stroke-width="4" stroke-linejoin="round"/>`;
  g += `<line x1="${xn}" x2="${xn}" y1="${Math.min(...yAll)}" y2="${Math.max(...yAll)}" stroke="${C.pipe}" stroke-width="3"/>`;
  const mp = M.PIPES[state.main.pipe];
  const ml = `${mp ? mp.name.replace('Ống ', '') : ''} · ${fm(+state.main.len || 0)} m${mDz ? ` · ${mDz > 0 ? 'lên' : 'xuống'} ${fm(Math.abs(mDz))} m` : ''}`;
  const midY = (y0 + ym) / 2;
  if (Math.abs(y0 - ym) > 70) g += `<text transform="translate(${xr - 7} ${midY}) rotate(-90)" text-anchor="middle" font-size="12" fill="${C.txt}">${esc(ml)}</text>`;
  else g += `<text x="${xs - 4}" y="${y0 - 22}" font-size="12" fill="${C.txt}">${esc(ml)}</text>`;
  // nhánh
  const xL = xn + 36, xR = W - 14;
  lanes.forEach(l => {
    const x = brs[l.i], b = x.b, rr = x.r, act = rr && rr.active, ly = l.yy;
    const slope = Math.max(-26, Math.min(26, y(x.z0 + x.dz) - y(x.z0)));
    const op = act ? 1 : 0.38;
    const n = Math.max(1, Math.round(+b.n || 1)), m = Math.max(1, Math.min(n, Math.floor((xR - xL) / 11)));
    const center = b.center && n > 1, xm = (xL + xR) / 2;
    let s2 = `<g opacity="${op}">`;
    if (center) s2 += `<path d="M${xn} ${ly} H${xL - 14} V${ly - 12} H${xm} V${ly + slope / 2}" fill="none" stroke="${C.pipe}" stroke-width="2.5"/>`;
    else s2 += `<line x1="${xn}" x2="${xL}" y1="${ly}" y2="${ly}" stroke="${C.pipe}" stroke-width="2.5"/>`;
    s2 += `<line x1="${xL}" x2="${xR}" y1="${ly}" y2="${ly + slope}" stroke="${C.pipe}" stroke-width="2.5"/><circle cx="${xn}" cy="${ly}" r="3.5" fill="${C.pipe}"/>`;
    const nodes = rr ? rr.b.nodes : null, stem = (+b.micro || 0) > 0 ? 7 : 0;
    for (let k = 0; k < m; k++) {
      const t = m === 1 ? 0.5 : k / (m - 1), px = xL + 6 + t * (xR - xL - 12), py = ly + slope * (px - xL) / (xR - xL);
      const nd = nodes ? nodes[Math.round(t * (n - 1))] : null, col = nd ? st[nd.st] : '#9bb3c7';
      if (stem) s2 += `<line x1="${px}" x2="${px}" y1="${py}" y2="${py - stem}" stroke="${C.pipe}" stroke-width="1"/>`;
      s2 += `<circle cx="${px}" cy="${py - stem}" r="4" fill="${col}"/>`;
    }
    const info = rr ? (act ? (W < 560 ? ` · ${fb(rr.b.pemin)} bar` : ` · ${lpm(rr.b.Q)} L/ph · ${fb(rr.b.pemin)}–${fb(rr.b.pemax)} bar`) : ' · khu khác') : ' · chưa thuộc khu';
    s2 += `<text x="${xL}" y="${ly - (center ? 18 : 12) - (stem ? 4 : 0)}" font-size="13" fill="${C.txt}"><tspan font-weight="700">${esc(b.name)}</tspan><tspan fill="${C.mut}">${esc(info)}</tspan></text></g>`;
    g += s2;
  });
  schem.innerHTML = g;
}

function drawWarn() {
  const lv = { bad: ['Lỗi', 'ba'], warn: ['Lưu ý', 'wa'], info: ['Thông tin', 'ok'] };
  const w = out.warn.slice().sort((a, b) => ['bad', 'warn', 'info'].indexOf(a.lvl) - ['bad', 'warn', 'info'].indexOf(b.lvl));
  $('#warnSub').textContent = w.length ? `${w.filter(x => x.lvl === 'bad').length} lỗi, ${w.filter(x => x.lvl === 'warn').length} lưu ý.` : '';
  $('#warn').innerHTML = w.length ? w.map(x => `<li><b class="${lv[x.lvl][1]}">${lv[x.lvl][0]}</b><span>${esc(x.text)}</span></li>`).join('') : '<li><b class="ok">Ổn</b><span>Hệ thống đạt áp, lưu lượng đều, vận tốc trong ống hợp lý.</span></li>';
}

/* Biểu đồ bơm – hệ thống */
const chart = $('#chart');
function niceStep(max, n) { const r = max / n, p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
function drawChart() {
  const z = out && zr(), r = z && z.run;
  if (!r) { chart.innerHTML = ''; return; }
  const W = Math.max(300, chart.clientWidth || 600), H = 280, l = 46, rt = 14, t = 14, b = 40;
  chart.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const src = M.sourceInfo(state), add = src.kind === 'pump' ? src.lift : 0;
  const Hs = q => src.H(q) + add;
  const qOp = r.Q / 60, qReq = r.req && !r.req.impossible ? r.req.Q / 60 : 0;
  let xMax = Math.max(qOp, qReq, 0.5) * 2.2;
  if (src.kind === 'pump') xMax = Math.min(xMax, src.pump.qmax * 1.02);
  if (src.kind === 'tap') xMax = Math.min(xMax, (+state.src.tapLpm || 15) * 1.02);
  xMax = Math.max(xMax, qOp * 1.15, qReq * 1.15, 0.2);
  const sys = r.curve.map(([q, h]) => [q / 60, h]).filter(p => p[0] <= xMax * 1.001);
  let yMax = Math.max(Hs(0), r.Hsrc, r.req && !r.req.impossible ? r.req.H : 0, ...sys.map(p => p[1]), 1) * 1.12;
  const X = v => l + v / xMax * (W - l - rt), Y = v => t + (1 - v / yMax) * (H - t - b);
  const sx = niceStep(xMax, Math.max(3, Math.floor(W / 110))), sy = niceStep(yMax, 5);
  let g = '';
  for (let v = 0; v <= yMax; v += sy) g += `<line class="ax" x1="${l}" x2="${W - rt}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${fm(v, 1)}</text>`;
  for (let v = 0; v <= xMax + 1e-9; v += sx) g += `<text x="${X(v)}" y="${H - b + 18}" text-anchor="middle">${fm(v, 2)}</text>`;
  g += `<text x="${W - rt}" y="${H - 4}" text-anchor="end">Lưu lượng, L/phút</text><text x="${l}" y="${t - 2}" text-anchor="start" dy="-2">m</text>`;
  const pts = []; for (let i = 0; i <= 60; i++) { const q = xMax * i / 60, h = Hs(q * 60); if (h < -yMax * 0.05) break; pts.push([X(q), Y(Math.max(h, 0))]); }
  g += `<path class="pump" d="M${pts.map(p => p.join(' ')).join(' L')}" fill="none" stroke-width="3"/>`;
  if (sys.length > 1) g += `<path class="sys" d="M${sys.map(p => X(p[0]) + ' ' + Y(Math.min(p[1], yMax))).join(' L')}" fill="none" stroke-width="3"/>`;
  g += `<text class="lbl" x="${X(0) + 6}" y="${Y(Hs(0)) - 8}">${esc(src.kind === 'pump' ? 'Bơm' : src.kind === 'tap' ? 'Nước máy' : 'Bồn')}</text>`;
  if (sys.length > 1) { const p = sys[sys.length - 1]; g += `<text class="lbl" x="${Math.min(X(p[0]), W - rt - 70)}" y="${Math.max(Y(Math.min(p[1], yMax)) - 8, t + 12)}" style="fill:var(--acc)">Hệ thống</text>`; }
  if (r.req && !r.req.impossible) g += `<circle class="rq" cx="${X(qReq)}" cy="${Y(r.req.H)}" r="6" stroke-width="2.5"/>`;
  const ox = X(qOp), oy = Y(r.Hsrc), right = ox < W * 0.6;
  g += `<circle class="op" cx="${ox}" cy="${oy}" r="6"/><text class="lbl" x="${ox + (right ? 10 : -10)}" y="${Math.max(oy - 12, t + 12)}" text-anchor="${right ? 'start' : 'end'}">Làm việc: ${fm(qOp, 2)} L/ph, ${fm(r.Hsrc)} m</text>`;
  if (r.req && !r.req.impossible) g += `<text x="${X(qReq) + (X(qReq) < W * 0.6 ? 10 : -10)}" y="${Y(r.req.H) + 22}" text-anchor="${X(qReq) < W * 0.6 ? 'start' : 'end'}" dy="${Math.abs(Y(r.req.H) - oy) < 30 ? 34 : 0}" style="fill:var(--leaf);font-weight:600">Cần: ${fm(qReq, 2)} L/ph, ${fm(r.req.H)} m</text>`;
  chart.innerHTML = g;
  $('#chartT').textContent = out.zones.length > 1 ? `Bơm gặp hệ thống ở đâu – ${z.zone.name}` : 'Bơm gặp hệ thống ở đâu';
}

function drawBudget() {
  const z = zr(), r = z && z.run, el = $('#bud');
  if (!r || r.Q < 0.01) { el.innerHTML = ''; $('#budSub').textContent = r ? 'Không có dòng chảy nên không có phân bổ áp.' : ''; return; }
  const c = crit(r), d = c.nodes[c.crit];
  const items = [
    ['Hút từ mặt nước lên bơm', r.lift],
    ['Nâng lên theo ống chính', r.mDz],
    ['Ma sát ống chính', r.hfMain],
    ['Lọc, van', r.hEq],
    ['Van giảm áp bỏ đi', r.prvLoss],
    [`Ống dẫn tới ${c.name}`, c.P0 - c.Pin],
    [`Dọc ống nhánh tới béc số ${c.crit + 1}`, c.Pin - d.P],
    ['Dây 4 mm và độ cao béc', d.P - d.Pe],
    ['Áp còn lại tại béc', d.Pe]
  ].filter(x => Math.abs(x[1]) > 0.02);
  const S = items.reduce((t, x) => t + Math.abs(x[1]), 0) || 1;
  $('#budSub').textContent = `Theo đường tới béc yếu nhất (${c.name}, béc số ${c.crit + 1}). Số âm là phần được lợi nhờ đi xuống dốc.`;
  el.innerHTML = items.map(([k, v], i) => `<div class="rw"><span>${esc(k)}</span><div class="trk"><div class="fill" style="width:${Math.abs(v) / S * 100}%;background:${i === items.length - 1 ? 'var(--leaf)' : v < 0 ? 'var(--leaf)' : 'var(--blue)'}"></div></div><span class="v">${fm(v)} m · ${fm(Math.abs(v) / S * 100, 0)}%</span></div>`).join('')
    + `<div class="rw total"><span>${r.src === 'pump' ? 'Cột áp bơm tạo ra' : 'Áp nguồn'}</span><span></span><span class="v">${fm(r.Hsrc)} m · ${fb(r.Hsrc)} bar</span></div>`;
}

function drawTable() {
  const rows = [];
  const minor = +state.main.minor || 10;
  out.zones.forEach(z => (z.run ? z.run.branches : []).forEach((b, k) => {
    const nmax = b.Q > 0 ? M.maxEmitters(b.br, b.Pin, minor) : 0;
    const ap = z.plan.applied[k];
    const cls = b.nDry || b.nLow ? 'ba' : b.nHigh || b.qvar > 0.1 ? 'wa' : 'ok';
    rows.push(`<tr><td><b>${esc(b.name)}</b><br><span class="pill">${esc(z.zone.name)} · ${b.n} × ${esc(b.e.name)}</span></td><td>${lpm(b.Q)}</td><td>${fb(b.Pin)}</td><td class="${cls}">${fb(b.pemax)} → ${fb(b.pemin)}</td><td>${fm(b.qmax, 1)} → ${fm(b.qmin, 1)}</td><td class="${b.qvar > 0.2 ? 'ba' : b.qvar > 0.1 ? 'wa' : ''}">${fm(b.qvar * 100, 0)}%</td><td>${nmax >= 4096 ? '> 4000' : nmax}</td><td>${fm(ap.day, 1)} L${ap.ratio != null ? `<br><span class="pill">${fm(ap.ratio * 100, 0)}% nhu cầu</span>` : ''}${ap.mm != null ? `<br><span class="pill">${fm(ap.mm, 1)} mm, ${fm(ap.pr, 1)} mm/h</span>` : ''}</td></tr>`);
  }));
  $('#tbl').innerHTML = `<thead><tr><th>Nhánh</th><th>L/phút</th><th>Áp vào, bar</th><th>Áp béc, bar</th><th>q béc, L/h</th><th>Chênh</th><th>Tối đa</th><th>Nước/ngày</th></tr></thead><tbody>${rows.join('')}</tbody>`;
}

function drawPumps() {
  const P = out.pumps, el = $('#pumps');
  if (!P) { el.innerHTML = ''; $('#pumpSub').textContent = 'Chưa xác định được yêu cầu.'; return; }
  const cur = state.src.kind === 'pump' ? state.src.pump : null;
  $('#pumpSub').textContent = `Yêu cầu khó nhất: ${lpm(P.req.Q)} L/phút ở cột áp ${fm(P.req.H)} m. Vạch đen là mức cần; thanh là cột áp bơm đạt được ở lưu lượng đó. Chạm một dòng để thử bơm đó.`;
  el.innerHTML = P.list.map(x => {
    const w = Math.max(0, Math.min(x.margin / 2, 1)) * 100;
    const col = x.margin >= 1.1 ? 'var(--leaf)' : x.margin >= 1 ? 'var(--warn)' : 'var(--bad)';
    const txt = !x.okLift ? (x.pump.sub ? 'phải đặt ngập nước' : 'không hút nổi') : x.margin <= 0 ? 'không đủ' : `${fm(Math.max(0, x.H))} m${x.margin > 2.5 ? ' · dư nhiều' : ''}`;
    return `<div class="rw pick" role="button" tabindex="0" data-act="usePump" data-k="${x.key}"><span>${esc(x.pump.name)}${x.key === cur ? '<span class="tag cur">đang chọn</span>' : ''}${x.key === P.best ? '<span class="tag best">gợi ý</span>' : ''}</span><div class="trk"><div class="fill" style="width:${w}%;background:${col}"></div><div class="mark" style="left:50%"></div></div><span class="v">${esc(txt)}</span></div>`;
  }).join('');
}

function drawPlan() {
  const lanes = out.zones.map(z => {
    const p = z.plan, segs = p.segs.map(([s, d]) => { s = ((s % 1440) + 1440) % 1440; return `<div class="seg" style="left:${s / 14.4}%;width:${Math.max(d / 14.4, 0.25)}%"></div>`; }).join('');
    const win = p.mode === 'cycle' ? `<div class="win" style="left:${p.window[0] / 14.4}%;width:${p.window[1] / 14.4}%"></div>` : '';
    const hrs = [3, 6, 9, 12, 15, 18, 21].map(h => `<div class="hr" style="left:${h / 24 * 100}%"></div>`).join('');
    return `<div class="lane"><span><b>${esc(z.zone.name)}</b></span><div class="trk24" aria-label="Lịch ${esc(z.zone.name)}">${hrs}${win}${segs}</div></div>`;
  }).join('');
  const hours = `<div class="hours"><i></i><div>${[0, 6, 12, 18, 24].map(h => `<span style="left:${h / 24 * 100}%">${h}h</span>`).join('')}</div></div>`;
  $('#tl').innerHTML = lanes + hours;
  $('#tlSub').innerHTML = out.zones.map(z => { const p = z.plan; if (!z.run) return `${esc(z.zone.name)}: chưa có nhánh.`; return `${esc(z.zone.name)}: ${p.mode === 'cycle' ? `${p.cycles} lần × ${fm(p.dur * 60, 0)} giây` : `${p.runs} lần × ${fm(p.dur, 0)} phút${p.auto ? ' (tự động)' : ''}`}, ${fm(p.Lday, 0)} L/ngày, ${esc(p.timer.name.toLowerCase())}.`; }).join('<br>');
  const T = out.totals, tap = state.src.kind === 'tap';
  $('#tot').innerHTML = `<div><b>${fm(T.Lday, 0)} L</b><span>nước mỗi ngày</span></div><div><b>${fm(T.m3month, 2)} m³</b><span>nước mỗi tháng</span></div><div><b>${fm(T.kWhMonth, 1)} kWh</b><span>điện bơm mỗi tháng</span></div><div><b class="acc">${fm(T.vndMonth, 0)} đ</b><span>chi phí mỗi tháng (${tap ? 'nước máy' : 'điện'})</span></div>`;
}

let lastBom = [];
function drawBom() {
  const m = new Map(), add = (k, q, note) => { const x = m.get(k) || { q: 0, note }; x.q += q; m.set(k, x); };
  const pName = k => (M.PIPES[k] || M.PIPES.pe16).name;
  if (+state.main.len > 0) add(pName(state.main.pipe), +state.main.len, 'm');
  let n4 = 0, stake = 0, caps = 0, tees = Math.max(0, state.branches.length - 1);
  for (const b of state.branches) {
    const n = Math.max(1, Math.round(+b.n || 1)), sp = +b.sp || 0, e = M.EMITTERS[b.emit];
    if (+b.feedLen > 0) add(pName(b.feedPipe), +b.feedLen, 'm');
    add(pName(b.pipe), (n - 1) * sp + (b.center ? sp : (b.first === '' ? sp : +b.first || 0)) + 0.3, 'm');
    const micro = e && e.inline ? 0 : +b.micro || 0;
    if (micro > 0) { const mt = b.microType || 't4'; add(pName(mt), n * micro, 'm'); add(C.fitting('start', mt, b.pipe).name, n, 'cái'); if (!e || e.cat !== 'Phun sương') stake += n; }
    if (!(e && e.inline)) add(e ? e.name : 'Béc tùy chỉnh', n, 'cái');
    caps += b.center ? 2 : 1; if (b.center) tees++;
  }
  const rows = [];
  for (const [k, x] of m) rows.push([k, x.note === 'm' ? Math.ceil(x.q * 1.1) + ' m' : x.q + ' ' + x.note, /^Khởi thủy/.test(k) ? 'đục lỗ ống bằng dùi đúng cỡ' : '']);
  if (stake) rows.push(['Cọc cắm giữ béc', stake + ' cái', '']);
  rows.push(['Bịt cuối ống nhánh', caps + ' cái', '']);
  if (tees) rows.push(['Tê chia nhánh', tees + ' cái', 'kèm khởi thủy/nối ren theo cỡ ống']);
  const eq = state.eq, nz = state.zones.length;
  if (eq.filter) rows.push(['Lọc lưới hoặc lọc đĩa', '1 cái', 'đặt ngay sau bơm/vòi']);
  if (eq.valve || nz > 1) rows.push(['Van điện từ', nz + ' cái', 'loại tác động trực tiếp nếu áp thấp']);
  if (eq.check) rows.push(['Van một chiều', '1 cái', '']);
  if (+eq.prv > 0) rows.push(['Van giảm áp', '1 cái', `đặt ${fm(+eq.prv, 1)} bar`]);
  const timers = [...new Set(state.zones.map(z => z.timer))];
  timers.forEach(t => rows.push([(M.TIMERS[t] || M.TIMERS.digi).name, (t === 'ctrl' ? 1 : state.zones.filter(z => z.timer === t).length) + ' bộ', t === 'ctrl' ? `${nz} khu` : '']));
  if (state.src.kind === 'pump') rows.push([(state.src.pump === 'custom' ? 'Bơm tùy chỉnh' : M.PUMPS[state.src.pump].name), '1 cái', '']);
  lastBom = rows;
  $('#bom').innerHTML = `<thead><tr><th>Vật tư</th><th>Số lượng</th><th>Ghi chú</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody>`;
}

const roS = new ResizeObserver(() => drawSchem()); roS.observe(schem);
const roC = new ResizeObserver(() => { if (out) drawChart(); }); roC.observe(chart);
document.addEventListener('lib:change', () => { renderInputs(); calc(); });
window.TuoiQuick = { get state() { return state; }, load(s0) { if (!s0 || !Array.isArray(s0.branches) || !Array.isArray(s0.zones)) return false; clearTimeout(tSave); state = JSON.parse(JSON.stringify(s0)); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} curPreset = state._preset || ''; selZone = 0; markPresets(); renderInputs(); calc(); return true; }, get out() { return out; }, get bom() { return lastBom; } };
markPresets(); renderInputs(); calc();
}
