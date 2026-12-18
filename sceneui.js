/* Thẻ "Cảnh quan" bên phải khung thiết kế: thư viện minh họa, bấm để đặt hoặc kéo thả vào mặt bằng / mặt đứng */
(function () {
  'use strict';
  const SC = () => window.TuoiScene, P = () => window.TuoiPlan;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = { cat: 'all', view: 'plan', q: '' };
  const fm = v => (+v).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  function html() {
    const S = SC(); if (!S) return '<p class="hint">Chưa nạp thư viện cảnh quan.</p>';
    const d = P().doc, n = (d.deco || []).length, nl = (d.deco || []).filter(o => o.lock).length, cur = P().tool === 'deco' ? P().opt.deco : null;
    const items = Object.values(S.LIB).filter(x => st.cat === 'all' || x.cat === st.cat);
    const sl = P().sel, so = sl && sl.t === 'deco' && !P().multi.length ? P().find(sl) : null;
    let h = `<div class="dlib">`;
    if (so) h += `<div class="dsel">${S.thumb(so.k, 44)}<div><b>${esc(S.lib(so.k).name)}</b><div class="btns"><button type="button" data-cmd="drot" data-a="-90" title="Xoay trái 90°">⟲</button><button type="button" data-cmd="drot" data-a="90" title="Xoay phải 90°">⟳</button><button type="button" data-cmd="drot" data-a="15" title="Xoay 15°">15°</button><button type="button" data-cmd="dflip">Lật</button><button type="button" data-cmd="dseed">Đổi dáng</button><button type="button" data-cmd="dup">Nhân bản</button><button type="button" data-cmd="del">Xóa</button><button type="button" data-side="prop">Kích thước…</button></div></div></div>`;
    h += `<p class="hint">Bấm một mẫu rồi nhấp lên mặt bằng hoặc mặt đứng để đặt, hoặc <b>kéo thả</b> mẫu vào bản vẽ. Kích thước thật, xoay, đổi dáng trong Thuộc tính. Chỉ để minh họa, không tính nước.</p>`;
    h += `<div class="dlbar"><input type="search" id="dlQ" placeholder="Tìm: cây, xe, ghế…" value="${esc(st.q)}"><span class="chips"><button type="button" data-dl="view" data-v="plan" aria-pressed="${st.view === 'plan'}">Mặt bằng</button><button type="button" data-dl="view" data-v="elev" aria-pressed="${st.view === 'elev'}">Mặt đứng</button></span></div>`;
    h += `<div class="chips dlcats"><button type="button" data-dl="cat" data-v="all" aria-pressed="${st.cat === 'all'}">Tất cả</button>${S.CATS.map(([k, t]) => `<button type="button" data-dl="cat" data-v="${k}" aria-pressed="${st.cat === k}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="dgrid">${items.map(x => `<button type="button" class="dcard${cur === x.k ? ' on' : ''}" draggable="true" data-dk="${x.k}" data-name="${esc(x.name.toLowerCase())}" title="${esc(x.name)} — ${fm(x.w)} × ${fm(x.d)} m, cao ${fm(x.h)} m. Bấm để đặt, hoặc kéo thả vào bản vẽ">${S.thumb(x.k, 72, st.view)}<span>${esc(x.name)}</span><small>${fm(x.w)}×${fm(x.d)}×${fm(x.h)} m</small></button>`).join('')}</div>`;
    h += `<div class="btns dlfoot"><span class="hint">Đã đặt ${n} minh họa${nl ? `, ${nl} đang khóa` : ''}.</span>${nl ? '<button type="button" data-dl="unlock">Mở khóa tất cả</button>' : ''}${n ? '<button type="button" data-dl="lockground">Khóa nền (cỏ, sân, đường)</button><button type="button" class="danger" data-dl="clear">Xóa hết minh họa</button>' : ''}</div></div>`;
    return h;
  }
  function filter() { const side = document.querySelector('#cadSide'); if (!side) return; const q = st.q.trim().toLowerCase(); side.querySelectorAll('.dcard').forEach(b => { b.style.display = !q || b.dataset.name.includes(q) ? '' : 'none'; }); }
  function click(e) {
    const c = e.target.closest('[data-dk]');
    if (c) { const pl = P(); pl.opt.deco = c.dataset.dk; pl.setTool('deco'); pl.renderSide(); pl.toast('Nhấp lên mặt bằng hoặc mặt đứng để đặt: ' + SC().lib(c.dataset.dk).name); return true; }
    const b = e.target.closest('[data-dl]'); if (!b) return false;
    const a = b.dataset.dl, pl = P();
    if (a === 'view') st.view = b.dataset.v;
    if (a === 'cat') st.cat = b.dataset.v;
    if (a === 'unlock') pl.edit(d => { d.deco.forEach(o => { delete o.lock; }); });
    if (a === 'lockground') pl.edit(d => { d.deco.forEach(o => { if (SC().lib(o.k).ground) o.lock = true; }); });
    if (a === 'clear' && confirm('Xóa hết minh họa cảnh quan trong dự án này?')) pl.edit(d => { d.deco = []; });
    pl.renderSide(); filter(); return true;
  }
  function input(e) { if (e.target.id === 'dlQ') { st.q = e.target.value; filter(); return true; } return false; }
  document.addEventListener('dragstart', e => {
    const c = e.target.closest && e.target.closest('[data-dk]'); if (!c) return;
    e.dataTransfer.setData('text/tuoi-deco', c.dataset.dk); e.dataTransfer.setData('text/plain', SC().lib(c.dataset.dk).name); e.dataTransfer.effectAllowed = 'copy';
    const svg = c.querySelector('svg'); if (svg && e.dataTransfer.setDragImage) e.dataTransfer.setDragImage(svg, 36, 36);
  });
  (window.TuoiSide = window.TuoiSide || []).push({ k: 'scene', t: 'Cảnh quan', html, click, input });
  document.addEventListener('plan:tool', () => { const pl = P(); if (pl && pl.sideTab === 'scene') pl.renderSide(); });
})();
