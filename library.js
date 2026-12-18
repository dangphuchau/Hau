/* Thẻ "Thư viện": tra cứu, sửa, thêm thiết bị; lọc theo hãng, xuất xứ */
{
const C = window.TuoiCatalog, M = window.TuoiModel, U = window.TuoiUser;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const money = v => v ? fm(v, 0) + ' đ' : '–';
const root = $('#lib');
const CATS = [['em', 'Béc tưới'], ['pump', 'Máy bơm'], ['pipe', 'Ống'], ['fit', 'Phụ kiện'], ['timer', 'Bộ hẹn giờ'], ['eq', 'Van, lọc, cảm biến'], ['plant', 'Cây → béc']];
let cat = 'em', q = '', fitPipe = 'pe16', origin = '', mine = false, srcF = '';

function emIcon(e) {
  const r = Math.min(28, 6 + (e.r || 0.2) * 6), arc = e.arc || 360, c = 'var(--blue)';
  let s = `<svg viewBox="-60 -32 120 64" aria-hidden="true">`;
  if (e.pat === 'mist') for (let i = 0; i < 26; i++) { const a = i * 2.4, rr = (i % 7) / 7 * r; s += `<circle cx="${Math.cos(a) * rr}" cy="${Math.sin(a) * rr}" r="1.6" fill="${c}" opacity=".5"/>`; }
  else if (e.pat === 'drip' || e.pat === 'bubbler') s += `<circle r="${r}" fill="${c}" opacity=".18"/><path d="M0 -8C5 0 5 5 0 7C-5 5 -5 0 0 -8Z" fill="${c}"/>`;
  else if (e.pat === 'dripline') { s += `<path d="M-56 0H56" stroke="var(--ink)" stroke-width="3"/>`; for (let x = -45; x <= 45; x += 18) s += `<ellipse cx="${x}" rx="8" ry="6" fill="${c}" opacity=".25"/>`; }
  else if (arc >= 360) s += `<circle r="${r}" fill="${c}" opacity=".16" stroke="${c}"/>`;
  else { const a1 = -arc / 2 * Math.PI / 180, a2 = arc / 2 * Math.PI / 180; s += `<path d="M0 0L${r * Math.cos(a1)} ${r * Math.sin(a1)}A${r} ${r} 0 ${arc > 180 ? 1 : 0} 1 ${r * Math.cos(a2)} ${r * Math.sin(a2)}Z" fill="${c}" opacity=".16" stroke="${c}" transform="rotate(-90)"/>`; }
  if (e.pat === 'rotor' || e.pat === 'impact') s += `<path d="M0 0L${r} -4" stroke="${c}" stroke-width="2"/>`;
  s += `<circle r="3" fill="var(--ink)"/><text x="${r + 6}" y="4" font-size="11" fill="var(--mut)">${e.r && e.pat !== 'dripline' ? 'R ' + fm(e.r, 1) + ' m' : ''}</text></svg>`;
  return s;
}
function pumpCurve(p) {
  const W = 220, H = 60, pts = [];
  for (let i = 0; i <= 20; i++) { const Q = p.qmax * i / 20; pts.push([i / 20 * W, H - 4 - (M.pumpHead(p, Q * 60) / p.hmax) * (H - 10)]); }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H - 4}H${W}M0 0V${H - 4}" stroke="var(--line)"/><path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--blue)" stroke-width="2"/><text x="4" y="11" font-size="10" fill="var(--mut)">${esc(p.hmax)} m</text><text x="${W - 4}" y="${H - 8}" font-size="10" fill="var(--mut)" text-anchor="end">${esc(p.qmax)} L/ph</text></svg>`;
}
const match = (o, ...xs) => (!origin || (o.origin || 'Phổ thông') === origin) && (!srcF || (srcF === '_none' ? !o.src : o.src === srcF)) && (!mine || U.isUser(cat, o.key) || U.isEdited(cat, o.key)) && (!q || [o.name, o.brand, o.origin, o.src, o.note, ...xs].join(' ').toLowerCase().includes(q));
const who = (c, o) => `<div class="k who">${(o.brand || 'Phổ thông') === 'Phổ thông' && (o.origin || 'Phổ thông') === 'Phổ thông' ? 'Hàng phổ thông' : esc(o.brand || 'Phổ thông') + ' · ' + esc(o.origin || 'Phổ thông')}${o.src ? ` <b class="badge src">${esc(o.src)}</b>` : ''}${U.isUser(c, o.key) ? ' <b class="badge">của tôi</b>' : U.isEdited(c, o.key) ? ' <b class="badge ed">đã sửa</b>' : ''}</div>${noteHTML(o)}`;
const noteHTML = o => (o.note ? `<div class="k lnote">${esc(o.note)}</div>` : '') + (o.url && /^https:\/\//.test(o.url) ? `<a class="k lurl" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">Xem trang sản phẩm${o.src ? ' trên ' + esc(o.src) : ''} ↗</a>` : '');
const sources = () => [...new Set([C.PIPES, C.EMITTERS, C.PUMPS, C.TIMERS, C.EQUIP].flatMap(x => Object.values(x).map(o => o.src).filter(Boolean)))];
const tools = (c, k, extra) => `${(it => `<div class="price">${!it.price && it.src ? 'Giá: liên hệ' : money(it.price)}</div>`)(C[{ em: 'EMITTERS', pump: 'PUMPS', pipe: 'PIPES', timer: 'TIMERS', eq: 'EQUIP' }[c]][k])}<div class="btns lcb">${extra || ''}<button type="button" data-ed="${c}:${k}">Sửa</button><button type="button" data-dup="${c}:${k}" title="Nhân bản thành thiết bị mới">Nhân bản</button></div>`;
function cards() {
  let h = '';
  if (cat === 'em') {
    for (const [k, e] of Object.entries(C.EMITTERS)) if (match(e, e.cat, e.plants.join(' '), C.PATTERNS[e.pat])) h += `<div class="lc"><h4>${esc(e.name)}</h4>${who('em', e)}${emIcon(e)}<div class="k">${esc(e.cat)} · ${esc(C.PATTERNS[e.pat])}${e.arc && e.arc < 360 ? ` · góc ${e.arc}°` : ''}</div><div class="k">${fm(e.qn, e.qn < 10 ? 1 : 0)} L/h ở ${fm(e.pn, 1)} bar${e.pc ? ' · bù áp' : ''} · làm việc ${fm(e.pmin, 1)}–${fm(e.pmax, 1)} bar · nối ${esc({ barb4: 'gai 4 ly', push6: 'cắm nhanh 6 mm', inline: 'liền ống', thread: 'ren 1/2"' }[e.conn] || e.conn)}${e.h ? ` · cao ${fm(e.h, 1)} m` : ''}</div><div class="tags">${(e.plants || []).map(p => `<span>${esc(p)}</span>`).join('')}</div>${tools('em', k, `<button type="button" data-use="${k}">Đặt lên bản vẽ</button>`)}</div>`;
  } else if (cat === 'pump') {
    for (const [t, tn] of Object.entries(C.PUMP_TYPES)) {
      const L = Object.entries(C.PUMPS).filter(([, p]) => p.type === t && match(p, tn, p.volt));
      if (L.length) h += `<h3 class="lh">${esc(tn)}</h3>` + L.map(([k, p]) => `<div class="lc"><h4>${esc(p.name)}</h4>${who('pump', p)}${pumpCurve(p)}<div class="k">Cột áp max ${esc(p.hmax)} m (${fm(p.hmax / M.BAR, 1)} bar) · lưu lượng max ${esc(p.qmax)} L/ph · ${esc(p.w)} W · ${esc(p.volt)}</div><div class="k">${p.sub ? 'Đặt chìm trong nước' : `Tự hút ${esc(p.suct)} m`} · đẩy cao tới ~${fm(p.hmax * 0.7, 0)} m khi còn ${fm(p.qmax * 0.55, 0)} L/ph</div>${tools('pump', k)}</div>`).join('');
    }
  } else if (cat === 'pipe') {
    for (const g of ['micro', 'lateral', 'main']) {
      const L = Object.entries(C.PIPES).filter(([, p]) => p.group === g && match(p, p.join));
      if (L.length) h += `<h3 class="lh">${{ micro: 'Dây nối béc', lateral: 'Ống nhánh', main: 'Ống chính' }[g]}</h3>` + L.map(([k, p]) => `<div class="lc"><h4><i class="pipe-dot" style="width:${Math.max(8, Math.min(40, p.od))}px;height:${Math.max(8, Math.min(40, p.od))}px;border:${Math.max(1.5, (p.od - p.id) / 2)}px solid ${esc(p.col || '#333')}"></i>${esc(p.name)}</h4>${who('pipe', p)}<div class="k">Ngoài ${esc(p.od)} mm · trong ${fm(p.id, 1)} mm · ${esc(p.join)}</div><div class="k">Lưu lượng nên dùng ≤ ${fm(Math.PI * (p.id / 1000) ** 2 / 4 * 1.5 * 60000, p.id < 8 ? 2 : 0)} L/ph (1,5 m/s)</div>${tools('pipe', k)}</div>`).join('');
    }
  } else if (cat === 'fit') {
    h += `<div class="chips w-all">${Object.entries(C.PIPES).filter(([, p]) => !origin || p.origin === origin).map(([k, p]) => `<button type="button" data-fp="${k}" aria-pressed="${k === fitPipe}">${esc(p.name.replace(/^Ống |^Dây /, ''))}</button>`).join('')}</div>`;
    const P = C.PIPES[fitPipe] || C.PIPES.pe16, fam = C.FAM[P.fam];
    h += `<div class="w-all btns" style="align-items:center"><span class="hint">Họ phụ kiện: <b>${esc(fam.label)}</b> (${esc(fam.size)})${fam.brand ? ' · ' + esc(fam.brand) : ''}${U.isEdited('fam', P.fam) ? ' <b class="badge ed">đã sửa</b>' : ''}. Giá các loại tính theo giá co 90°.</span><button type="button" data-ed="fam:${P.fam}">Sửa giá họ phụ kiện</button></div>`;
    const glyph = { elbow: 'M8 8V24H24', tee: 'M4 10H28M16 10V26', cross: 'M4 16H28M16 4V28', cap: 'M4 16H18M20 6V26', coupling: 'M4 16H28M12 10V22M20 10V22', reducer: 'M4 12L28 14V18L4 20Z', male: 'M4 16H16M16 10H28V22H16Z', female: 'M4 16H14M14 10H26V22H14Z', valve: 'M6 10L26 22V10L6 22Z', start: 'M16 4V28M6 16H26', saddle: 'M4 20H28M16 20V6', rtee: 'M4 10H28M16 10V26' };
    for (const f of C.fittingsFor(fitPipe)) if (!q || (f.name + f.family).toLowerCase().includes(q)) h += `<div class="lc"><h4><svg viewBox="0 0 32 32" class="fg"><path d="${glyph[f.kind] || glyph.coupling}" fill="none" stroke="var(--acc)" stroke-width="3"/></svg>${esc(f.name)}</h4><div class="k">${esc(f.family)}</div><span class="price">${money(f.price)}</span></div>`;
    h += `<p class="hint w-all">Dây 4/7 mm, 3/5 mm nối vào ống 16/20 mm bằng khởi thủy gai (đục lỗ 3–4 mm). Ống 6/8 mm dùng nút cắm nhanh (push-fit) hoặc khởi thủy cắm nhanh. Béc ren 1/2" lắp qua tê ren trong hoặc đai khởi thủy (yên ngựa) trên ống PVC/PE lớn.</p>`;
  } else if (cat === 'timer') {
    const brands = [...new Set(Object.values(C.TIMERS).map(t => t.brand))];
    for (const b of brands) {
      const L = Object.entries(C.TIMERS).filter(([, t]) => t.brand === b && match(t, (t.feat || []).join(' ')));
      if (L.length) h += `<h3 class="lh">${esc(b)}</h3>` + L.map(([k, t]) => `<div class="lc"><h4>${esc(t.name)}</h4>${who('timer', t)}<div class="k">${t.cycle ? 'Chu kỳ giây/phút' : `${esc(t.zones)} khu · ${esc(t.prog)} chương trình · ${esc(t.starts)} giờ bắt đầu · bước ${esc(t.step)} phút`}</div><div class="k">Nguồn ${esc(t.power)} · ngõ ra ${esc(t.valve)}</div><div class="tags">${(t.feat || []).map(f => `<span>${esc(f)}</span>`).join('')}${t.wifi ? '<span>Wi-Fi</span>' : ''}${t.seasonal ? '<span>% theo mùa</span>' : ''}${t.rain ? '<span>cảm biến mưa</span>' : ''}${t.pump ? '<span>rơ-le bơm</span>' : ''}</div>${tools('timer', k, `<button type="button" data-timer="${k}">Mô phỏng</button>`)}</div>`).join('');
    }
  } else if (cat === 'eq') {
    for (const [kind, kn] of Object.entries(U.EQ_KINDS)) {
      const L = Object.entries(C.EQUIP).filter(([, e]) => e.kind === kind && match(e, kn));
      if (L.length) h += `<h3 class="lh">${esc(kn)}</h3>` + L.map(([k, e]) => `<div class="lc"><h4>${esc(e.name)}</h4>${who('eq', e)}<div class="k">${['kit', 'part', 'tool', 'hose', 'panel'].includes(e.kind) ? esc(U.EQ_KINDS[e.kind]) : e.dp ? `Tổn thất ${fm(e.dp, 1)} m ở ${fm(e.q0 / 60, 0)} L/ph` : 'Không tính tổn thất'}${e.minP != null ? ` · cần ≥ ${fm(e.minP, 1)} bar` : ''}${e.set ? ` · áp đặt ${fm(e.set, 2)} bar` : ''}${e.power ? ` · ${esc(e.power)}` : ''}</div>${tools('eq', k)}</div>`).join('');
    }
  } else if (cat === 'plant') {
    for (const n of C.NEEDS) if (!q || n.name.toLowerCase().includes(q)) {
      const word = n.name.split(/[ ,(]/)[0];
      const L = C.emittersForPlant(n.name).length ? C.emittersForPlant(n.name) : C.emittersForPlant(word);
      h += `<div class="lc"><h4>${esc(n.name)}</h4><div class="k">Nhu cầu khoảng ${fm(n.v, n.v < 1 ? 2 : 1)} ${n.u === 'mm' ? 'mm/ngày (L/m²)' : 'L/ngày'}</div><div class="tags">${L.slice(0, 6).map(e => `<span>${esc(e.name)}</span>`).join('') || '<span>Nhỏ giọt bù áp 2–4 L/h</span>'}</div></div>`;
    }
  }
  return h || '<p class="hint">Không tìm thấy.</p>';
}
function counts() {
  const c = U.count();
  return c.added || c.edited ? `${c.added} thiết bị của tôi, ${c.edited} thiết bị đã sửa` : 'Chưa có thiết bị tự thêm hoặc sửa';
}
function render() {
  const editable = ['em', 'pump', 'pipe', 'timer', 'eq'].includes(cat);
  root.innerHTML = `<div class="libbar"><input type="search" id="libQ" placeholder="Tìm: lan, bãi cỏ, Netafim, Hunter, 16 mm…" value="${esc(q)}" aria-label="Tìm trong thư viện">
      <select id="libOrigin" aria-label="Xuất xứ" style="width:auto"><option value="">Mọi xuất xứ</option>${(C.ORIGINS || []).map(o => `<option${o === origin ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>
      <select id="libSrc" aria-label="Nguồn thiết bị" style="width:auto"><option value="">Mọi nguồn</option>${sources().map(o => `<option value="${esc(o)}"${o === srcF ? ' selected' : ''}>Chỉ hàng ${esc(o)}</option>`).join('')}<option value="_none"${srcF === '_none' ? ' selected' : ''}>Thư viện chung</option></select>
      <label class="c" style="min-height:44px"><input type="checkbox" id="libMine"${mine ? ' checked' : ''}> Chỉ thiết bị của tôi / đã sửa</label></div>
    <div class="libbar">${CATS.map(([k, t]) => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${t}</button>`).join('')}</div>
    <div class="libbar mylib"><span class="hint" id="libCount">${counts()}</span><span style="flex:1"></span>${editable ? `<button type="button" class="pri" data-new="${cat}">Thêm ${esc(U.NAME[cat].toLowerCase())} mới</button>` : ''}<button type="button" data-lib="export">Lưu thư viện ra tệp</button><button type="button" data-lib="copy">Sao chép thư viện</button><button type="button" data-lib="import">Nhập thư viện</button></div>
    <div class="card" id="libImp" hidden><label class="f"><span>Chọn tệp .json đã lưu, hoặc dán nội dung</span><input type="file" id="libFile" accept=".json,application/json"><textarea id="libImpTxt" spellcheck="false" placeholder='{"app":"tuoi-thu-vien", …}'></textarea></label>
      <div class="btns"><button type="button" class="pri" data-lib="merge">Gộp vào thư viện hiện có</button><button type="button" data-lib="replace">Thay toàn bộ thư viện của tôi</button></div></div>
    <div class="cards" id="libCards">${cards()}</div>`;
}
const refreshCards = () => { const el = $('#libCards'); if (el) el.innerHTML = cards(); const c = $('#libCount'); if (c) c.textContent = counts(); };

/* ---------- Hộp sửa thiết bị ---------- */
const dlg = document.createElement('dialog'); dlg.className = 'edlg'; document.body.appendChild(dlg);
let edit = null;   // { cat, key | null (mới), base }
function openEditor(c, key, copyFrom) {
  const src = key ? U.CAT[c][key] : copyFrom ? U.CAT[c][copyFrom] : U.NEW[c];
  const o = JSON.parse(JSON.stringify(src || U.NEW[c]));
  if (!key && copyFrom) { o.name = (o.name || '') + ' (bản sao)'; o.brand = o.brand || ''; }
  edit = { cat: c, key };
  const f = U.SCHEMA[c].map(([k, lbl, t, extra]) => {
    const v = o[k];
    if (t === 'chk') return `<label class="c"><input type="checkbox" data-k="${k}"${v ? ' checked' : ''}> ${esc(lbl)}</label>`;
    if (t === 'sel') return `<label class="f"><span>${esc(lbl)}</span><select data-k="${k}">${extra().map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v) ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
    if (t === 'list') return `<label class="f"><span>${esc(lbl)}</span><input data-k="${k}" list="dl-${k}" value="${esc(v || '')}"><datalist id="dl-${k}">${extra().map(x => `<option value="${esc(x)}">`).join('')}</datalist></label>`;
    if (t === 'color') return `<label class="f"><span>${esc(lbl)}</span><input type="color" data-k="${k}" value="${esc(/^#[0-9a-f]{6}$/i.test(v || '') ? v : '#222222')}"></label>`;
    if (t === 'note') return `<label class="f w2" style="grid-column:1/-1"><span>${esc(lbl)}</span><textarea data-k="${k}" rows="3">${esc(v || '')}</textarea></label>`;
    if (t === 'list-text') return `<label class="f w2"><span>${esc(lbl)}</span><input data-k="${k}" value="${esc((v || []).join(', '))}"></label>`;
    if (t === 'num') return `<label class="f u"><span>${esc(lbl)}</span><input type="number" step="any" inputmode="decimal" data-k="${k}" value="${esc(v == null ? '' : v)}"><em>${esc(extra || '')}</em></label>`;
    return `<label class="f${k === 'name' || k === 'label' ? ' w2' : ''}"><span>${esc(lbl)}</span><input data-k="${k}" value="${esc(v == null ? '' : v)}"></label>`;
  }).join('');
  const isUser = key && U.isUser(c, key), isEd = key && U.isEdited(c, key);
  dlg.innerHTML = `<form method="dialog" id="edForm"><h2 class="sec">${key ? 'Sửa' : 'Thêm'} ${esc(U.NAME[c].toLowerCase())}</h2>
    <p class="sub">${key ? (isUser ? 'Thiết bị bạn đã thêm.' : 'Thiết bị có sẵn; sửa xong vẫn khôi phục được thông số gốc.') : 'Thiết bị mới được lưu trong thư viện của bạn trên trình duyệt này và dùng được ngay ở mọi thẻ.'} Mọi bản vẽ và tính toán đang mở sẽ tính lại theo thông số mới.</p>
    <div class="g">${f}</div><ul class="warn sm" id="edErr" hidden></ul>
    <div class="btns"><button type="submit" class="pri" value="save">Lưu vào thư viện</button><button type="button" data-x="cancel">Hủy</button>${isEd ? '<button type="button" data-x="reset">Khôi phục thông số gốc</button>' : ''}${isUser ? '<button type="button" data-x="del">Xóa thiết bị</button>' : ''}</div></form>`;
  try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
  const first = dlg.querySelector('[data-k]'); if (first) first.focus();
}
function readForm() {
  const o = {};
  dlg.querySelectorAll('[data-k]').forEach(el => { o[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
  return o;
}
dlg.addEventListener('submit', e => {
  e.preventDefault();
  const o = readForm(), err = U.validate(edit.cat, o), box = dlg.querySelector('#edErr');
  if (err.length) { box.hidden = false; box.innerHTML = err.map(x => `<li><b class="ba">Lỗi</b><span>${esc(x)}</span></li>`).join(''); return; }
  const k = edit.key ? U.update(edit.cat, edit.key, o) : U.add(edit.cat, o);
  dlg.close(); toast(edit.key ? 'Đã lưu thông số mới' : 'Đã thêm vào thư viện của bạn');
  if (!edit.key && edit.cat === 'pipe') fitPipe = k;
  refreshCards();
});
dlg.addEventListener('click', e => {
  const b = e.target.closest('[data-x]'); if (!b) return;
  if (b.dataset.x === 'cancel') dlg.close();
  if (b.dataset.x === 'reset') { U.reset(edit.cat, edit.key); dlg.close(); toast('Đã khôi phục thông số gốc'); refreshCards(); }
  if (b.dataset.x === 'del') {
    if (b.dataset.sure) { U.remove(edit.cat, edit.key); dlg.close(); toast('Đã xóa thiết bị'); refreshCards(); }
    else { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để xóa'; b.classList.add('danger'); }
  }
});
function toast(m) { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }

root.addEventListener('input', e => { if (e.target.id === 'libQ') { q = e.target.value.trim().toLowerCase(); refreshCards(); } });
root.addEventListener('change', e => {
  if (e.target.id === 'libOrigin') { origin = e.target.value; refreshCards(); }
  if (e.target.id === 'libSrc') { srcF = e.target.value; refreshCards(); }
  if (e.target.id === 'libMine') { mine = e.target.checked; refreshCards(); }
  if (e.target.id === 'libFile' && e.target.files[0]) { const r = new FileReader(); r.onload = () => { $('#libImpTxt').value = r.result; }; r.readAsText(e.target.files[0]); }
});
root.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cat) { cat = b.dataset.cat; render(); }
  if (b.dataset.fp) { fitPipe = b.dataset.fp; refreshCards(); }
  if (b.dataset.ed) { const [c, k] = b.dataset.ed.split(':'); openEditor(c, k); }
  if (b.dataset.dup) { const [c, k] = b.dataset.dup.split(':'); openEditor(c, null, k); }
  if (b.dataset.new) openEditor(b.dataset.new, null);
  if (b.dataset.use && window.TuoiPlan) { location.hash = '#thiet-ke'; if (window.TuoiDesign) window.TuoiDesign.layout('plan'); setTimeout(() => window.TuoiPlan.useEmitter(b.dataset.use), 50); }
  if (b.dataset.timer) { window.TuoiCtl && window.TuoiCtl.setModel && window.TuoiCtl.setModel(b.dataset.timer); location.hash = '#hen-gio'; }
  const L = b.dataset.lib;
  if (L === 'export') { try { await window.TuoiExport.save('thu-vien-tuoi.json', U.exportJSON()); toast('Đã lưu tệp thư viện'); } catch (er) { toast('Không lưu được: ' + er.message); } }
  if (L === 'copy') { try { await navigator.clipboard.writeText(U.exportJSON()); toast('Đã sao chép thư viện (JSON)'); } catch (er) { $('#libImp').hidden = false; $('#libImpTxt').value = U.exportJSON(); $('#libImpTxt').select(); toast('Chọn và sao chép trong ô bên dưới'); } }
  if (L === 'import') { const c = $('#libImp'); c.hidden = !c.hidden; }
  if (L === 'merge' || L === 'replace') {
    try { const n = U.importJSON($('#libImpTxt').value, L); $('#libImp').hidden = true; toast(`Đã nhập ${n} thiết bị`); render(); }
    catch (er) { toast('Tệp thư viện không hợp lệ'); }
  }
});
document.addEventListener('tab:show', e => { if (e.detail === 'thu-vien' && !root.firstChild) render(); });
}
