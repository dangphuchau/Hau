/* Hiệu ứng "giọt nước" cho các mục chọn: vệt sáng theo con trỏ, giọt nước lan khi nhấn, nảy nhẹ khi bật/tắt. */
(function () {
'use strict';
const SEL = 'button:not(:disabled), nav.tabs a, .tpl, [role=button], .days label, .chip';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function host(e) {
  const el = e.target.closest && e.target.closest(SEL);
  if (!el || el.closest('svg') || el.closest('[data-nolq]')) return null;
  return el;
}
function prep(el) {
  if (el.classList.contains('lq')) return;
  const cs = getComputedStyle(el);
  if (cs.position === 'static') el.classList.add('lq'); // .lq đặt position:relative + overflow:hidden
  else { el.classList.add('lq'); el.style.position = cs.position; }
}
document.addEventListener('pointermove', e => {
  const el = host(e); if (!el) return;
  prep(el);
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
  el.style.setProperty('--my', (e.clientY - r.top) + 'px');
}, { passive: true });
document.addEventListener('pointerdown', e => {
  if (calm.matches || e.button > 0) return;
  const el = host(e); if (!el) return;
  prep(el);
  const r = el.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const d = Math.max(36, Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) * 2);
  for (const cls of ['drop', 'drop ring']) {
    const s = document.createElement('span');
    s.className = cls; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `left:${x}px;top:${y}px;--d:${d}px`;
    el.appendChild(s);
    setTimeout(() => s.remove(), 1100);
  }
}, { passive: true });
// nảy nhẹ khi một mục chọn chuyển trạng thái
document.addEventListener('click', e => {
  if (calm.matches) return;
  const el = e.target.closest && e.target.closest('[aria-pressed], nav.tabs a, .tpl');
  if (!el) return;
  requestAnimationFrame(() => {
    const t = el.isConnected ? el : document.querySelector(`[data-k="${el.dataset.k || '_'}"]`);
    if (!t) return;
    t.classList.remove('lq-pop'); void t.offsetWidth; t.classList.add('lq-pop');
    setTimeout(() => t.classList.remove('lq-pop'), 600);
  });
});
})();
