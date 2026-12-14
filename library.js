/* Thẻ "Thư viện": tra cứu ống, phụ kiện, béc, bơm, bộ hẹn giờ, thiết bị, cây → béc */
{
const C = window.TuoiCatalog, M = window.TuoiModel;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const money = v => v ? fm(v, 0) + ' đ' : '–';
const root = $('#lib');
const CATS = [['em', 'Béc tưới'], ['pump', 'Máy bơm'], ['pipe', 'Ống'], ['fit', 'Phụ kiện'], ['timer', 'Bộ hẹn giờ'], ['eq', 'Van, lọc, cảm biến'], ['plant', 'Cây → béc']];
let cat = 'em', q = '', fitPipe = 'pe16';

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
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="M0 ${H - 4}H${W}M0 0V${H - 4}" stroke="var(--line)"/><path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--blue)" stroke-width="2"/><text x="4" y="11" font-size="10" fill="var(--mut)">${p.hmax} m</text><text x="${W - 4}" y="${H - 8}" font-size="10" fill="var(--mut)" text-anchor="end">${p.qmax} L/ph</text></svg>`;
}
const match = (...xs) => !q || xs.join(' ').toLowerCase().includes(q);
function cards() {
  let h = '';
  if (cat === 'em') {
    for (const [k, e] of Object.entries(C.EMITTERS)) if (match(e.name, e.cat, e.plants.join(' '), C.PATTERNS[e.pat])) h += `<div class="lc"><h4>${esc(e.name)}</h4>${emIcon(e)}<div class="k">${esc(e.cat)} · ${esc(C.PATTERNS[e.pat])}${e.arc && e.arc < 360 ? ` · góc ${e.arc}°` : ''}</div><div class="k">${fm(e.qn, e.qn < 10 ? 1 : 0)} L/h ở ${fm(e.pn, 1)} bar${e.pc ? ' · bù áp' : ''} · làm việc ${fm(e.pmin, 1)}–${fm(e.pmax, 1)} bar · nối ${esc({ barb4: 'gai 4 ly', push6: 'cắm nhanh 6 mm', inline: 'liền ống', thread: 'ren 1/2"' }[e.conn] || e.conn)}${e.h ? ` · cao ${fm(e.h, 1)} m` : ''}</div><div class="tags">${e.plants.map(p => `<span>${esc(p)}</span>`).join('')}</div><div class="btns" style="margin-top:4px;justify-content:space-between;align-items:center"><span class="price">${money(e.price)}</span><button type="button" data-use="${k}">Đặt lên mặt bằng</button></div></div>`;
  } else if (cat === 'pump') {
    for (const [t, tn] of Object.entries(C.PUMP_TYPES)) {
      const L = Object.entries(C.PUMPS).filter(([, p]) => p.type === t && match(p.name, tn, p.volt));
      if (L.length) h += `<h3 style="grid-column:1/-1;margin:10px 0 0">${esc(tn)}</h3>` + L.map(([k, p]) => `<div class="lc"><h4>${esc(p.name)}</h4>${pumpCurve(p)}<div class="k">Cột áp max ${p.hmax} m (${fm(p.hmax / M.BAR, 1)} bar) · lưu lượng max ${p.qmax} L/ph · ${p.w} W · ${esc(p.volt)}</div><div class="k">${p.sub ? 'Đặt chìm trong nước' : `Tự hút ${p.suct} m`} · đẩy cao tới ~${fm(p.hmax * 0.7, 0)} m khi còn ${fm(p.qmax * 0.55, 0)} L/ph</div><span class="price">${money(p.price)}</span></div>`).join('');
    }
  } else if (cat === 'pipe') {
    for (const g of ['micro', 'lateral', 'main']) {
      const L = Object.entries(C.PIPES).filter(([, p]) => p.group === g && match(p.name, p.join));
      if (L.length) h += `<h3 style="grid-column:1/-1;margin:10px 0 0">${{ micro: 'Dây nối béc', lateral: 'Ống nhánh', main: 'Ống chính' }[g]}</h3>` + L.map(([k, p]) => `<div class="lc"><h4><i style="display:inline-block;width:${Math.max(6, p.od)}px;height:${Math.max(6, p.od)}px;border-radius:50%;border:${Math.max(1.5, (p.od - p.id) / 2)}px solid ${p.col || '#333'};vertical-align:middle;margin-right:8px"></i>${esc(p.name)}</h4><div class="k">Ngoài ${p.od} mm · trong ${fm(p.id, 1)} mm · ${esc(p.join)}</div><div class="k">Lưu lượng nên dùng ≤ ${fm(Math.PI * (p.id / 1000) ** 2 / 4 * 1.5 * 60000, p.id < 8 ? 2 : 0)} L/ph (1,5 m/s)</div><span class="price">${money(p.price)} / m</span></div>`).join('');
    }
  } else if (cat === 'fit') {
    h += `<div style="grid-column:1/-1" class="chips">${Object.entries(C.PIPES).map(([k, p]) => `<button type="button" data-fp="${k}" aria-pressed="${k === fitPipe}">${esc(p.name.replace(/^Ống |^Dây /, ''))}</button>`).join('')}</div>`;
    const glyph = { elbow: 'M8 8V24H24', tee: 'M4 10H28M16 10V26', cross: 'M4 16H28M16 4V28', cap: 'M4 16H18M20 6V26', coupling: 'M4 16H28M12 10V22M20 10V22', reducer: 'M4 12L28 14V18L4 20Z', male: 'M4 16H16M16 10H28V22H16Z', female: 'M4 16H14M14 10H26V22H14Z', valve: 'M6 10L26 22V10L6 22Z', start: 'M16 4V28M6 16H26', saddle: 'M4 20H28M16 20V6', rtee: 'M4 10H28M16 10V26' };
    for (const f of C.fittingsFor(fitPipe)) if (match(f.name, f.family)) h += `<div class="lc"><h4><svg viewBox="0 0 32 32" style="width:32px;height:32px;vertical-align:middle;margin-right:8px"><path d="${glyph[f.kind] || glyph.coupling}" fill="none" stroke="var(--acc)" stroke-width="3"/></svg>${esc(f.name)}</h4><div class="k">${esc(f.family)}</div><span class="price">${money(f.price)}</span></div>`;
    h += `<p class="hint" style="grid-column:1/-1">Dây 4/7 mm, 3/5 mm nối vào ống 16/20 mm bằng khởi thủy gai (đục lỗ 3–4 mm). Ống 6/8 mm dùng nút cắm nhanh (push-fit) hoặc khởi thủy cắm nhanh. Béc ren 1/2" lắp qua tê ren trong hoặc đai khởi thủy (yên ngựa) trên ống PVC/PE lớn.</p>`;
  } else if (cat === 'timer') {
    const brands = [...new Set(Object.values(C.TIMERS).map(t => t.brand))];
    for (const b of brands) {
      const L = Object.entries(C.TIMERS).filter(([, t]) => t.brand === b && match(t.name, b, t.feat.join(' ')));
      if (L.length) h += `<h3 style="grid-column:1/-1;margin:10px 0 0">${esc(b)}</h3>` + L.map(([k, t]) => `<div class="lc"><h4>${esc(t.name)}</h4><div class="k">${t.cycle ? 'Chu kỳ giây/phút' : `${t.zones} khu · ${t.prog} chương trình · ${t.starts} giờ bắt đầu · bước ${t.step} phút`}</div><div class="k">Nguồn ${esc(t.power)} · ngõ ra ${esc(t.valve)}</div><div class="tags">${t.feat.map(f => `<span>${esc(f)}</span>`).join('')}${t.wifi ? '<span>Wi-Fi</span>' : ''}${t.seasonal ? '<span>% theo mùa</span>' : ''}${t.rain ? '<span>cảm biến mưa</span>' : ''}${t.pump ? '<span>rơ-le bơm</span>' : ''}</div><div class="btns" style="margin-top:4px"><button type="button" data-timer="${k}">Mô phỏng bộ này</button></div></div>`).join('');
    }
  } else if (cat === 'eq') {
    const KN = { filter: 'Lọc', valve: 'Van điện từ', ball: 'Van tay', check: 'Van một chiều', prv: 'Van giảm áp', air: 'Van xả khí', gauge: 'Đồng hồ', psw: 'Rơ-le áp', tankP: 'Bình tích áp', float: 'Phao', sensor: 'Cảm biến', venturi: 'Châm phân', meter: 'Đồng hồ nước', box: 'Hộp van', wire: 'Dây điện', stake: 'Cọc cắm' };
    for (const [k, e] of Object.entries(C.EQUIP)) if (match(e.name, KN[e.kind])) h += `<div class="lc"><h4>${esc(e.name)}</h4><div class="k">${esc(KN[e.kind] || e.kind)}${e.dp ? ` · tổn thất ${fm(e.dp, 1)} m ở ${fm(e.q0 / 60, 0)} L/ph` : ''}${e.minP != null ? ` · cần ≥ ${fm(e.minP, 1)} bar` : ''}${e.power ? ` · ${esc(e.power)}` : ''}</div><span class="price">${money(e.price)}</span></div>`;
  } else if (cat === 'plant') {
    for (const n of C.NEEDS) if (match(n.name)) {
      const word = n.name.split(/[ ,(]/)[0];
      const L = C.emittersForPlant(n.name).length ? C.emittersForPlant(n.name) : C.emittersForPlant(word);
      h += `<div class="lc"><h4>${esc(n.name)}</h4><div class="k">Nhu cầu khoảng ${fm(n.v, n.v < 1 ? 2 : 1)} ${n.u === 'mm' ? 'mm/ngày (L/m²)' : 'L/ngày'}</div><div class="tags">${L.slice(0, 5).map(e => `<span>${esc(e.name)}</span>`).join('') || '<span>Nhỏ giọt bù áp 2–4 L/h</span>'}</div></div>`;
    }
  }
  return h || '<p class="hint">Không tìm thấy.</p>';
}
function render() {
  root.innerHTML = `<div class="libbar"><input type="search" id="libQ" placeholder="Tìm: lan, bãi cỏ, Orbit, 16 mm…" value="${esc(q)}" aria-label="Tìm trong thư viện">${CATS.map(([k, t]) => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${t}</button>`).join('')}</div><div class="cards" id="libCards">${cards()}</div>`;
}
root.addEventListener('input', e => { if (e.target.id === 'libQ') { q = e.target.value.trim().toLowerCase(); $('#libCards').innerHTML = cards(); } });
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cat) { cat = b.dataset.cat; render(); }
  if (b.dataset.fp) { fitPipe = b.dataset.fp; $('#libCards').innerHTML = cards(); }
  if (b.dataset.use && window.TuoiPlan) { location.hash = '#mat-bang'; setTimeout(() => window.TuoiPlan.useEmitter(b.dataset.use), 50); }
  if (b.dataset.timer) { try { const s = JSON.parse(localStorage.getItem('tuoi-hen-gio-v1') || '{}'); s.model = b.dataset.timer; s.follow = false; if (!s.progs) s.progs = [{ days: [0, 1, 2, 3, 4, 5, 6], starts: ['06:00', ''], run: {} }]; localStorage.setItem('tuoi-hen-gio-v1', JSON.stringify(s)); } catch (er) {} window.TuoiCtl && window.TuoiCtl.setModel && window.TuoiCtl.setModel(b.dataset.timer); location.hash = '#hen-gio'; }
});
document.addEventListener('tab:show', e => { if (e.detail === 'thu-vien' && !root.firstChild) render(); });
}
