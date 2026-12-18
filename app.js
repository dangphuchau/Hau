/* Khung ứng dụng: chuyển thẻ theo #hash, đồng hồ mô phỏng dùng chung */
{
const TABS = ['tinh-nhanh', 'thiet-ke', 'so-do', 'hen-gio', 'thu-vien'];
// địa chỉ cũ: mặt bằng, mặt đứng, 3D nay nằm chung thẻ Thiết kế
const OLD = { 'mat-bang': 'plan', 'mat-dung': 'elev', 'mo-phong-3d': '3d' };
let cur = null;
function show() {
  let h = (location.hash || '').slice(1);
  if (OLD[h]) { const lay = OLD[h]; history.replaceState(null, '', '#thiet-ke'); h = 'thiet-ke'; setTimeout(() => window.TuoiDesign && window.TuoiDesign.layout(lay), 0); }
  const t = TABS.includes(h) ? h : 'tinh-nhanh';
  if (t === cur) return;
  cur = t;
  for (const k of TABS) {
    const s = document.getElementById('tab-' + k); if (s) s.classList.toggle('on', k === t);
    const a = document.querySelector(`nav.tabs a[data-tab="${k}"]`); if (a) { if (k === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  }
  document.title = { 'tinh-nhanh': 'Tính nhanh', 'thiet-ke': 'Thiết kế', 'so-do': 'Sơ đồ nguyên lý', 'hen-gio': 'Bộ hẹn giờ', 'thu-vien': 'Thư viện' }[t] + ' · Thiết kế hệ thống tưới tự động';
  document.dispatchEvent(new CustomEvent('tab:show', { detail: t }));
}
window.addEventListener('hashchange', () => { show(); window.scrollTo(0, 0); });
document.addEventListener('DOMContentLoaded', show);

/* Đồng hồ mô phỏng: giây trong tuần (0 = thứ Hai 00:00) */
const Sim = {
  t: 1 * 3600 * 24 * 0 + 5.5 * 3600, speed: 60, running: false, listeners: new Set(),
  set(t) { this.t = ((t % 604800) + 604800) % 604800; this.emit(0); },
  emit(dt) { for (const f of this.listeners) try { f(this.t, dt); } catch (e) { console.error(e); } },
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
};
let last = 0;
function loop(ts) {
  const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts;
  if (Sim.running && dt > 0) { const d = dt * Sim.speed; Sim.t = (Sim.t + d) % 604800; Sim.emit(d); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
Sim.dayName = t => ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'][Math.floor(t / 86400) % 7];
Sim.hhmm = t => { const s = Math.floor(t % 86400); return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0'); };
Sim.hhmmss = t => Sim.hhmm(t) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
window.TuoiSim = Sim;
}
