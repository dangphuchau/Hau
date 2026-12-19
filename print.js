/* Hộp thoại in bản vẽ: khổ A4–A2, tỉ lệ, nét in, màu/xám/đen trắng, khung tên sửa được, xem trước vector */
(function () {
  'use strict';
  const X = () => window.TuoiExport, P = () => window.TuoiPlan, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let kind = 'plan', tPrev = 0;
  const store = () => { const d = P().doc; d.print = d.print || {}; return d.print; };
  const mm = v => String(Math.round(v * 10) / 10).replace('.', ',') + ' mm';
  const hasElev = () => window.TuoiElev && P().doc.levels && P().doc.levels.length;

  function form() {
    const E = X(), o = E.popt(), sh = o.sheets[kind];
    const opt = (v, t, cur) => `<option value="${v}"${String(cur) === String(v) ? ' selected' : ''}>${t}</option>`;
    const sel = (k, list, cur, lab, tip) => `<label${tip ? ` title="${esc(tip)}"` : ''}>${lab}<select data-p="${k}">${list.map(([v, t]) => opt(v, t, cur)).join('')}</select></label>`;
    const txt = (k, v, lab, ph) => `<label>${lab}<input data-p="${k}" value="${esc(v)}"${ph ? ` placeholder="${esc(ph)}"` : ''}></label>`;
    const scales = [['0', 'Tự động (tỉ lệ chuẩn)'], ['fill', 'Vừa khít khổ giấy']].concat(E.SCALES_ALL.map(n => [n, '1:' + n]));
    return `<div class="prf">
      <fieldset><legend>Tờ bản vẽ</legend><div class="prg">
        ${sel('kind', [['plan', 'Mặt bằng']].concat(hasElev() ? [['elev', 'Mặt đứng']] : []), kind, 'Bản vẽ')}
        ${sel('paper', [['A4', 'A4 (297 × 210)'], ['A3', 'A3 (420 × 297)'], ['A2', 'A2 (594 × 420)']], o.paper, 'Khổ giấy')}
        ${sel('orient', [['land', 'Ngang'], ['port', 'Dọc']], o.orient, 'Hướng giấy')}
        ${sel('scale', scales, o.scale || 0, 'Tỉ lệ', 'Tự động: chọn tỉ lệ chuẩn lớn nhất mà hình vẫn vừa khung')}
        ${sel('mode', [['sys', 'Nổi bật hệ thống (thiết bị đen, nền xám)'], ['color', 'In màu'], ['gray', 'Thang xám'], ['bw', 'Đen trắng (nét đen)']], o.mode, 'Màu in', 'Nổi bật hệ thống: ống, phụ kiện, béc, thiết bị in đen và vẽ trên cùng; tường, vùng, cây in xám nhạt')}
        <label class="w2" title="Phông chữ cho toàn bộ chữ trên tờ in, PDF, SVG">Phông chữ<select data-p="ff" class="ffsel" style="font-family:${E.FONTS[o.ff][1]}">${Object.entries(E.FONTS).map(([k, f]) => `<option value="${k}" style="font-family:'${f[1]}'"${k === o.ff ? ' selected' : ''}>${f[0]}</option>`).join('')}</select></label>
        <label>Độ đậm nét <span class="prv" id="prPenV">${Math.round(o.pen * 100)}%</span><input type="range" min="0.6" max="1.6" step="0.05" data-p="pen" value="${o.pen}"></label>
        <label title="Chiều cao chữ ghi chú trên giấy in; tiêu đề, khung tên, chú thích tỉ lệ theo">Cỡ chữ in <span class="prv" id="prFontV">${mm(o.fmm)}${o.fmmAuto ? ' (theo khổ)' : ''}</span><input type="range" min="${E.FMM_MIN}" max="${E.FMM_MAX}" step="0.1" data-p="fmm" value="${o.fmm}"></label>
        <div class="prfs" role="group" aria-label="Cỡ chữ chuẩn"><span>Chữ chuẩn:</span>${[1, 1.8, 2.5, 3.5, 5].map(v => `<button type="button" data-pr="fmm" data-v="${v}" aria-pressed="${!o.fmmAuto && Math.abs(o.fmm - v) < 0.05}">${mm(v)}</button>`).join('')}<button type="button" data-pr="fmm" data-v="auto" aria-pressed="${o.fmmAuto}" title="A4: 2 mm · A3: 2,5 mm · A2: 3 mm">Theo khổ</button><input type="number" min="${E.FMM_MIN}" max="${E.FMM_MAX}" step="0.1" data-p="fmm" value="${o.fmm}" aria-label="Cỡ chữ (mm)"><em>mm</em></div>
        <label class="chk"><input type="checkbox" data-p="tbOn"${o.tbOn !== false ? ' checked' : ''}> Khung tên</label>
        <label class="chk"><input type="checkbox" data-p="legend"${o.legend ? ' checked' : ''}> Cột chú thích</label>
        <label class="chk"><input type="checkbox" data-p="params"${o.params ? ' checked' : ''}> Thông số chính</label>
      </div></fieldset>
      <fieldset${kind !== 'plan' ? ' disabled' : ''}><legend>Thể hiện hệ thống (mặt bằng)</legend><div class="prg">
        ${sel('sym', [['std', 'Ký hiệu quy ước TCVN/ISO'], ['real', 'Hình phụ kiện thật theo vật liệu']], o.sym, 'Ký hiệu', 'Ký hiệu một nét theo TCVN 4036, ISO 4067-1, ISO 14617-8; phóng to không theo tỉ lệ để nổi bật, tường giữ tỉ lệ thật')}
        <label title="Ký hiệu thiết bị, béc, phụ kiện phóng to bao nhiêu lần so với cỡ chuẩn (không theo tỉ lệ bản vẽ)">Phóng ký hiệu <span class="prv" id="prSymV">${(+o.symK).toFixed(1).replace('.', ',')}×</span><input type="range" min="1" max="3" step="0.1" data-p="symK" value="${o.symK}"></label>
        ${sel('tags', [['table', 'Ghi vào bảng thiết bị (không mũi tên)'], ['inline', 'Nhãn ngay cạnh ký hiệu'], ['none', 'Không ghi chú']], o.tags, 'Ghi chú thiết bị')}
        ${sel('cover', [['line', 'Chỉ đường viền nét đứt'], ['fill', 'Tô nhạt'], ['off', 'Ẩn']], o.cover, 'Vùng phun')}
        ${sel('dimSt', [['arrow', 'Mũi tên'], ['tick', 'Gạch chéo (kiến trúc)']], o.dimSt, 'Đầu đường kích thước')}
        <label class="chk"><input type="checkbox" data-p="plen"${o.plen !== false ? ' checked' : ''}> Chiều dài từng đoạn ống</label>
      </div></fieldset>
      <fieldset><legend>Tên bản vẽ</legend><div class="prg">
        ${txt('s.title', sh.title, 'Tên bản vẽ')}${txt('s.no', sh.no, 'Bản vẽ số')}
      </div></fieldset>
      <fieldset><legend>Khung tên</legend><div class="prg">
        ${E.TB_NAMES.map(([k, t]) => txt('tb.' + k, o.tb[k], t, k === 'date' ? 'dd/mm/yyyy' : '')).join('')}
      </div></fieldset>
      <details><summary>Độ dày nét in (mm)</summary><div class="prg pens">
        ${Object.keys(E.PEN0).map(k => `<label>${E.PEN_NAMES[k]}<input type="number" min="0.05" max="2" step="0.05" data-p="pen.${k}" value="${o.pens[k]}"></label>`).join('')}
        <div class="btns"><button type="button" data-pr="penreset">Nét mặc định</button></div>
      </div></details>
    </div>`;
  }
  function open() {
    if (!P()) return;
    let d = $('#prDlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'prDlg'; d.className = 'edlg prdlg';
      d.innerHTML = `<div class="prhead"><h3>In bản vẽ</h3><span class="sub" id="prInfo"></span><span style="flex:1"></span><button type="button" data-pr="svg">Xuất SVG</button><button type="button" data-pr="pdf" class="pri">Xuất PDF</button><button type="button" data-pr="print">In…</button><button type="button" data-pr="close" aria-label="Đóng">Đóng</button></div><div class="prbody"><div id="prForm"></div><div class="prprev"><div id="prPrev"></div></div></div>`;
      document.body.appendChild(d);
      d.addEventListener('input', onInput); d.addEventListener('change', onInput); d.addEventListener('click', onClick);
    }
    if (kind === 'elev' && !hasElev()) kind = 'plan';
    $('#prForm').innerHTML = form();
    d.showModal(); preview();
  }
  function onInput(e) {
    const k = e.target.dataset.p; if (!k) return;
    const st = store(), v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (k === 'kind') { kind = v; $('#prForm').innerHTML = form(); return preview(); }
    if (k === 'ff') { st.ff = v; e.target.style.fontFamily = `'${X().FONTS[v][1]}'`; P().commit(true); document.fonts.load(`700 16px '${X().FONTS[v][1]}'`).then(preview, preview); return; }
    if (k.startsWith('tb.')) (st.tb = st.tb || {})[k.slice(3)] = v;
    else if (k.startsWith('s.')) { st.sheets = st.sheets || {}; (st.sheets[kind] = st.sheets[kind] || {})[k.slice(2)] = v; }
    else if (k.startsWith('pen.')) { const n = parseFloat(v); if (n > 0) (st.pens = st.pens || {})[k.slice(4)] = n; }
    else if (k === 'pen') { st.pen = +v; const L = $('#prPenV'); if (L) L.textContent = Math.round(v * 100) + '%'; }
    else if (k === 'fmm') {
      const n = Math.min(X().FMM_MAX, Math.max(X().FMM_MIN, parseFloat(String(v).replace(',', '.')) || 0)); if (!n) return;
      st.fmm = Math.round(n * 10) / 10; delete st.font;
      const L = $('#prFontV'); if (L) L.textContent = mm(st.fmm);
      for (const el of document.querySelectorAll('#prDlg [data-p="fmm"]')) if (el !== e.target) el.value = st.fmm;
      for (const b of document.querySelectorAll('#prDlg [data-pr="fmm"]')) b.setAttribute('aria-pressed', String(b.dataset.v !== 'auto' && Math.abs(+b.dataset.v - st.fmm) < 0.05));
    }
    else if (k === 'scale') st.scale = v === 'fill' ? 'fill' : +v;
    else if (k === 'symK') { st.symK = +v; const L = $('#prSymV'); if (L) L.textContent = (+v).toFixed(1).replace('.', ',') + '×'; }
    else st[k] = v;
    if (k === 'tb.project') P().doc.name = v;
    P().commit(true);
    clearTimeout(tPrev); tPrev = setTimeout(preview, e.type === 'input' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' ? 250 : 0);
  }
  function preview() {
    const box = $('#prPrev'); if (!box) return;
    try {
      const s = X().buildSheet(kind, false);
      s.el.setAttribute('width', '100%'); s.el.removeAttribute('height'); s.el.style.aspectRatio = `${s.w} / ${s.h}`;
      box.style.width = s.h > s.w ? `min(100%, calc((94vh - 120px) * ${(s.w / s.h).toFixed(4)}))` : '100%';
      box.innerHTML = ''; box.appendChild(s.el);
      const o = s.o, m = { sys: 'nổi bật hệ thống', color: 'màu', gray: 'thang xám', bw: 'đen trắng' }[o.mode];
      const k = o.fmm / (X().FMM0[o.paper] || 2.5);
      $('#prInfo').textContent = `${o.paper} ${o.orient === 'port' ? 'dọc' : 'ngang'} · ${s.w} × ${s.h} mm · tỉ lệ 1:${s.N} · ${m} · chữ ${mm(o.fmm)}` + (k > 1.6 ? ' · chữ lớn so với khổ, nên chọn khổ lớn hơn' : '');
    } catch (err) { box.innerHTML = `<p class="sub">Chưa dựng được bản xem trước: ${esc(err.message)}</p>`; console.error(err); }
  }
  async function onClick(e) {
    const b = e.target.closest('[data-pr]'); if (!b) return;
    const a = b.dataset.pr, E = X(), name = `${kind === 'plan' ? 'mat-bang' : 'mat-dung'}-${E.slug(E.project())}-${E.popt().paper}`;
    if (a === 'close') return $('#prDlg').close();
    if (a === 'fmm') { const st = store(); if (b.dataset.v === 'auto') delete st.fmm; else st.fmm = +b.dataset.v; delete st.font; P().commit(true); $('#prForm').innerHTML = form(); return preview(); }
    if (a === 'penreset') { delete store().pens; P().commit(true); $('#prForm').innerHTML = form(); const det = $('#prForm details'); if (det) det.open = true; return preview(); }
    b.disabled = true; const t0 = b.textContent; b.textContent = 'Đang tạo…';
    try {
      if (a === 'svg') E.save(name + '.svg', await E.svgFont(E.buildSheet(kind, false).el, E.popt().ff));
      else if (a === 'pdf') E.save(name + '.pdf', await E.sheetPdf(kind));
      else if (a === 'print') printSheet();
    } catch (err) { console.error(err); P().toast('Không tạo được bản in: ' + err.message); }
    b.disabled = false; b.textContent = t0;
  }
  // in trực tiếp: trang riêng đúng khổ giấy, không lề máy in
  function printSheet() {
    const s = X().buildSheet(kind, false), f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    const w = f.contentWindow, doc = w.document;
    doc.open(); doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(X().project())}</title><style>@page{size:${s.w}mm ${s.h}mm;margin:0}html,body{margin:0;padding:0}svg{display:block;width:${s.w}mm;height:${s.h}mm}</style></head><body>${new XMLSerializer().serializeToString(s.el)}</body></html>`); doc.close();
    setTimeout(() => { w.focus(); w.print(); setTimeout(() => f.remove(), 2000); }, 300);
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-pr="open"]'); if (b) open(); });
  window.TuoiPrint = { open, preview, get kind() { return kind; }, set kind(k) { kind = k; } };
})();
