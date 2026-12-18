/* Quản lý dự án: lưu nhiều dự án trong trình duyệt, tạo mới, mở, đổi tên, nhân bản, xóa, xuất/nhập tệp */
(function () {
  'use strict';
  const IDX = 'tuoi-du-an-ds', CUR = 'tuoi-du-an-cur', PRE = 'tuoi-du-an:';
  const P = () => window.TuoiPlan, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nid = () => 'pj' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const toast = t => { const pl = P(); if (pl && pl.toast) pl.toast(t); };
  const fmtT = t => { if (!t) return ''; const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const fm = (v, d) => (+v).toLocaleString('vi-VN', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  let list = read(IDX) || [], cur = localStorage.getItem(CUR) || '', dirty = false, tSave = 0, lastSaved = 0, busy = false;

  function stats(d) {
    let L = 0;
    for (const p of d.pipes || []) for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i]; L += Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)); }
    return { em: (d.items || []).filter(i => i.kind === 'emitter').length, L: +L.toFixed(1), lv: (d.levels || []).length, ar: (d.areas || []).length };
  }
  function bundle() {
    const q = window.TuoiQuick, c = window.TuoiCtl;
    return { app: 'tuoi-tu-dong', v: 1, doc: P().doc, quick: q && q.state, ctl: c && c.state };
  }
  function writeIdx() { localStorage.setItem(IDX, JSON.stringify(list)); localStorage.setItem(CUR, cur); }
  function saveNow(quiet) {
    if (!P() || busy) return false;
    const d = P().doc, now = Date.now();
    let e = list.find(x => x.id === cur);
    if (!e) { e = { id: cur = cur || nid(), created: now }; list.unshift(e); }
    e.name = d.name || 'Dự án chưa đặt tên'; e.updated = now; e.st = stats(d);
    try { localStorage.setItem(PRE + e.id, JSON.stringify(bundle())); writeIdx(); }
    catch (er) { if (!quiet) toast('Bộ nhớ trình duyệt đã đầy: hãy xuất tệp dự án hoặc xóa bớt dự án cũ'); badge('lỗi lưu'); return false; }
    dirty = false; lastSaved = now; badge(); if (!quiet) toast('Đã lưu dự án “' + e.name + '”'); if ($('#pjDlg') && $('#pjDlg').open) renderDlg();
    return true;
  }
  const later = () => { dirty = true; badge(); clearTimeout(tSave); tSave = setTimeout(() => saveNow(true), 800); };
  function badge(err) {
    const n = $('#pjName'), s = $('#pjSaved'); if (!n || !P()) return;
    n.textContent = P().doc.name || 'Dự án chưa đặt tên';
    s.textContent = err ? 'Lỗi lưu' : dirty ? 'Đang lưu…' : lastSaved ? 'Đã lưu ' + fmtT(lastSaved).slice(0, 5) : 'Đã lưu';
    s.className = err ? 'bad' : '';
  }
  // nạp dự án vào ứng dụng
  function apply(b, id) {
    busy = true;
    try {
      cur = id; P().loadDoc(b.doc);
      if (b.quick && window.TuoiQuick && window.TuoiQuick.load) window.TuoiQuick.load(b.quick);
      if (b.ctl && window.TuoiCtl && window.TuoiCtl.load) window.TuoiCtl.load(b.ctl);
    } finally { busy = false; }
    writeIdx(); lastSaved = (list.find(x => x.id === id) || {}).updated || Date.now(); dirty = false; badge();
  }
  function open(id) {
    if (id === cur) return;
    if (dirty) saveNow(true);
    const b = read(PRE + id); if (!b || !b.doc) { toast('Không đọc được dự án này'); return; }
    apply(b, id); toast('Đã mở dự án “' + (b.doc.name || '') + '”');
  }
  function create(name, tpl) {
    if (dirty) saveNow(true);
    let d = null;
    if (tpl && !/^(blank|wiz|house)$/.test(tpl)) d = P().makeSample(tpl);
    d = d || { maxLink: 3 };
    d.name = name || (tpl && !/^(blank|wiz|house)$/.test(tpl) ? d.name : '') || 'Dự án mới ' + fmtT(Date.now()).slice(6);
    delete d.print;
    const id = nid(); list.unshift({ id, name: d.name, created: Date.now(), updated: Date.now(), st: stats(d) });
    busy = true; try { cur = id; P().loadDoc(d); } finally { busy = false; }
    saveNow(true);
    if (tpl === 'house') { const b = document.querySelector('[data-pcmd="house"]'); if (b) setTimeout(() => { b.click(); const m = document.querySelector('#hs_mode'); if (m) m.value = 'replace'; }, 50); }
    if (tpl === 'wiz') { const b = document.querySelector('[data-dcmd="wiz"]'); if (b) setTimeout(() => b.click(), 50); }
    toast('Đã tạo dự án “' + d.name + '”');
  }
  function saveAs(name) {
    const b = bundle(), d = JSON.parse(JSON.stringify(b.doc)); d.name = name || (d.name || 'Dự án') + ' (bản sao)';
    if (dirty) saveNow(true);
    const id = nid(); list.unshift({ id, name: d.name, created: Date.now(), updated: Date.now(), st: stats(d) });
    busy = true; try { cur = id; P().loadDoc(d); } finally { busy = false; }
    saveNow(true); toast('Đã lưu bản sao “' + d.name + '” và chuyển sang bản sao');
  }
  function dup(id) {
    const b = read(PRE + id); if (!b) return;
    b.doc.name = (b.doc.name || 'Dự án') + ' (bản sao)';
    const nidv = nid(), now = Date.now();
    try { localStorage.setItem(PRE + nidv, JSON.stringify(b)); } catch (e) { toast('Bộ nhớ trình duyệt đã đầy'); return; }
    const i = list.findIndex(x => x.id === id); list.splice(i + 1, 0, { id: nidv, name: b.doc.name, created: now, updated: now, st: stats(b.doc) }); writeIdx();
  }
  function rename(id, name) {
    name = String(name || '').trim(); if (!name) return;
    const e = list.find(x => x.id === id); if (!e) return;
    e.name = name;
    if (id === cur) { P().doc.name = name; P().commit(true); saveNow(true); }
    else { const b = read(PRE + id); if (b) { b.doc.name = name; try { localStorage.setItem(PRE + id, JSON.stringify(b)); } catch (er) {} } writeIdx(); }
    badge();
  }
  function remove(id) {
    const e = list.find(x => x.id === id); if (!e) return;
    if (!confirm(`Xóa dự án “${e.name}”? Không hoàn tác được (nên xuất tệp trước nếu cần giữ).`)) return;
    list = list.filter(x => x.id !== id); localStorage.removeItem(PRE + id);
    if (id === cur) { if (list.length) { const b = read(PRE + list[0].id); if (b) { apply(b, list[0].id); } else create('', 'blank'); } else { cur = ''; create('', 'blank'); } }
    writeIdx();
  }
  function slug(s) { return String(s || 'du-an').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'du-an'; }
  function download(id) {
    const b = id === cur || !id ? bundle() : read(PRE + id); if (!b) return;
    const out = Object.assign({ app: 'tuoi-tu-dong', v: 1, saved: new Date().toISOString(), name: b.doc.name }, b);
    const blob = new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = slug(b.doc.name) + '.tuoi.json'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  async function importFile(f) {
    let j; try { j = JSON.parse(await f.text()); } catch (e) { toast('Tệp không phải dự án hợp lệ'); return; }
    const b = j && j.doc ? j : j && Array.isArray(j.pipes) ? { doc: j } : null;
    if (!b || !Array.isArray(b.doc.pipes)) { toast('Tệp không phải dự án tưới'); return; }
    if (dirty) saveNow(true);
    b.doc.name = b.doc.name || f.name.replace(/\.tuoi\.json$|\.json$/i, '');
    const id = nid(), now = Date.now();
    list.unshift({ id, name: b.doc.name, created: now, updated: now, st: stats(b.doc) });
    apply({ doc: b.doc, quick: b.quick, ctl: b.ctl }, id); saveNow(true);
    toast('Đã mở tệp “' + f.name + '” thành dự án mới');
  }

  /* ---------- Hộp thoại ---------- */
  let q = '';
  function renderDlg() {
    const d = $('#pjDlg'); if (!d) return;
    const cE = list.find(x => x.id === cur) || {};
    const samples = P().samples();
    const rows = list.filter(x => !q || (x.name || '').toLowerCase().includes(q.toLowerCase())).map(x => {
      const s = x.st || {}, me = x.id === cur;
      return `<tr${me ? ' class="me"' : ''}><td><b>${esc(x.name)}</b>${me ? ' <span class="badge">đang mở</span>' : ''}<div class="sub">${s.em || 0} béc · ${fm(s.L || 0, 1)} m ống · ${s.ar || 0} vùng${s.lv ? ` · ${s.lv} tầng` : ''}</div></td><td class="sub">${fmtT(x.updated)}</td>
        <td><div class="pjact">${me ? '' : `<button type="button" class="pri" data-pj="open" data-id="${x.id}">Mở</button>`}<button type="button" data-pj="ren" data-id="${x.id}">Đổi tên</button><button type="button" data-pj="dup" data-id="${x.id}">Nhân bản</button><button type="button" data-pj="exp" data-id="${x.id}">Xuất tệp</button><button type="button" class="danger" data-pj="del" data-id="${x.id}">Xóa</button></div></td></tr>`;
    }).join('');
    let used = 0; try { for (const x of list) used += (localStorage.getItem(PRE + x.id) || '').length; } catch (e) {}
    d.innerHTML = `<div class="prhead"><h3>Dự án</h3><span style="flex:1"></span><button type="button" data-pj="close">Đóng</button></div>
      <div class="pjgrid">
        <section><h4>Dự án đang mở</h4>
          <label>Tên dự án<input id="pjCurName" value="${esc(P().doc.name || '')}"></label>
          <p class="sub">Tự động lưu sau mỗi thay đổi (bản vẽ, khối lượng, bản in, bộ hẹn giờ, tính nhanh). ${cE.created ? 'Tạo lúc ' + fmtT(cE.created) + '.' : ''} ${lastSaved ? 'Lưu lần cuối ' + fmtT(lastSaved) + '.' : ''}</p>
          <div class="btns"><button type="button" class="pri" data-pj="save">Lưu ngay (Ctrl+S)</button><button type="button" data-pj="saveas">Lưu thành bản sao…</button><button type="button" data-pj="exp" data-id="${cur}">Xuất tệp .tuoi.json</button></div>
        </section>
        <section><h4>Tạo dự án mới</h4>
          <label>Tên<input id="pjNewName" placeholder="VD: Sân vườn nhà anh Minh"></label>
          <label>Bắt đầu từ<select id="pjTpl"><option value="blank">Bản vẽ trống</option><option value="house">Công trình: nhà phố, biệt thự, chung cư (dựng nhanh)…</option><option value="wiz">Hệ tưới nhà nhiều tầng (dựng nhanh)…</option>${samples.map(s => `<option value="${s.k}">Mẫu: ${esc(s.name)}</option>`).join('')}</select></label>
          <div class="btns"><button type="button" class="pri" data-pj="new">Tạo dự án</button><label class="filebtn"><input type="file" id="pjFile" accept=".json,application/json" hidden><span>Mở tệp dự án…</span></label></div>
        </section>
      </div>
      <h4>Các dự án đã lưu (${list.length}) <span class="sub">· khoảng ${fm(used / 1024, 0)} KB trong trình duyệt</span></h4>
      <input id="pjQ" placeholder="Tìm theo tên…" value="${esc(q)}" style="max-width:320px">
      <div class="scroll pjlist"><table class="stack"><thead><tr><th>Tên</th><th>Sửa lần cuối</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="sub">Không có dự án</td></tr>'}</tbody></table></div>
      <p class="sub">Dự án lưu trong trình duyệt này. Muốn chuyển máy khác hoặc gửi cho người khác, hãy <b>Xuất tệp</b> rồi mở lại bằng <b>Mở tệp dự án</b>.</p>`;
  }
  function openDlg() {
    let d = $('#pjDlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'pjDlg'; d.className = 'edlg pjdlg'; document.body.appendChild(d);
      d.addEventListener('click', async e => {
        const b = e.target.closest('[data-pj]'); if (!b) return;
        const a = b.dataset.pj, id = b.dataset.id;
        if (a === 'close') return d.close();
        if (a === 'open') { open(id); d.close(); return; }
        if (a === 'save') saveNow();
        if (a === 'saveas') { const n = prompt('Tên bản sao', (P().doc.name || 'Dự án') + ' (bản sao)'); if (n == null) return; saveAs(n); d.close(); return; }
        if (a === 'new') { create($('#pjNewName').value.trim(), $('#pjTpl').value); d.close(); return; }
        if (a === 'ren') { const e0 = list.find(x => x.id === id); const n = prompt('Tên mới', e0 ? e0.name : ''); if (n) rename(id, n); }
        if (a === 'dup') dup(id);
        if (a === 'exp') download(id);
        if (a === 'del') remove(id);
        renderDlg();
      });
      d.addEventListener('input', e => {
        if (e.target.id === 'pjQ') { q = e.target.value; const p0 = e.target.selectionStart; renderDlg(); const el = $('#pjQ'); el.focus(); el.setSelectionRange(p0, p0); }
        if (e.target.id === 'pjCurName') { P().doc.name = e.target.value; P().commit(true); badge(); }
      });
      d.addEventListener('change', async e => { if (e.target.id === 'pjFile' && e.target.files[0]) { await importFile(e.target.files[0]); d.close(); } });
    }
    if (dirty) saveNow(true);
    renderDlg(); d.showModal();
  }

  /* ---------- Khởi động ---------- */
  function init() {
    if (!P()) return;
    // lần đầu: chuyển bản vẽ đang có thành dự án đầu tiên
    if (!list.length || !list.some(x => x.id === cur)) {
      const b = cur && read(PRE + cur);
      if (!b) { cur = list.length ? list[0].id : nid(); const bb = list.length && read(PRE + cur); if (bb && bb.doc) { busy = true; try { P().loadDoc(bb.doc); } finally { busy = false; } } else saveNow(true); }
    } else {
      // bản vẽ trong bộ nhớ làm việc mới hơn bản lưu dự án thì giữ bản làm việc
      const b = read(PRE + cur);
      if (b && b.doc && JSON.stringify(b.doc) !== JSON.stringify(P().doc)) saveNow(true);
    }
    lastSaved = (list.find(x => x.id === cur) || {}).updated || 0;
    writeIdx(); badge();
    document.addEventListener('plan:calc', () => { if (!busy) later(); });
    // tính nhanh, bộ hẹn giờ không phát plan:calc
    for (const id of ['#tab-tinh-nhanh', '#tab-hen-gio']) { const el = $(id); if (el) { el.addEventListener('change', () => { if (!busy) later(); }); el.addEventListener('click', e => { if (!busy && e.target.closest('button')) later(); }); } }
    window.addEventListener('pagehide', () => { if (dirty) saveNow(true); });
    document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); } });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-pj="dlg"]')) openDlg(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.TuoiProject = { open, create, saveNow, saveAs, rename, remove, dup, download, importFile, openDlg, get list() { return list; }, get cur() { return cur; } };
})();
