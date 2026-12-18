/* Thẻ "Thiết kế": chia khung mặt bằng / mặt đứng / 3D, khung đang thao tác, bố cục nhớ lại */
{
const $ = s => document.querySelector(s);
const KEY = 'tuoi-bo-cuc-v1';
const LAYS = { plan: ['plan'], elev: ['elev'], '3d': ['3d'], 'plan-elev': ['plan', 'elev'], 'plan-3d': ['plan', '3d'], all: ['plan', 'elev', '3d'] };
let lay = 'plan-elev';
try { const v = localStorage.getItem(KEY); if (LAYS[v]) lay = v; } catch (e) {}
const D = {
  active: 'plan',
  get lay() { return lay; },
  shows: k => LAYS[lay].includes(k) && $('#tab-thiet-ke').classList.contains('on'),
  layout(k) {
    if (!LAYS[k]) return;
    lay = k; try { localStorage.setItem(KEY, k); } catch (e) {}
    const P = $('#panes'); if (!P) return;
    P.className = 'panes lay-' + k;
    P.querySelectorAll('.pane').forEach(el => { el.hidden = !LAYS[k].includes(el.dataset.pane); });
    if (!LAYS[k].includes(D.active)) D.active = LAYS[k][0];
    mark();
    document.querySelectorAll('[data-lay]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lay === k)));
    document.dispatchEvent(new CustomEvent('design:layout', { detail: k }));
  }
};
function mark() { document.querySelectorAll('#panes .pane').forEach(el => el.classList.toggle('act', LAYS[lay].length > 1 && el.dataset.pane === D.active)); }
document.addEventListener('pointerdown', e => { const p = e.target.closest && e.target.closest('#panes .pane'); if (p && D.active !== p.dataset.pane) { D.active = p.dataset.pane; mark(); } }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-lay]'); if (b) D.layout(b.dataset.lay); });
document.addEventListener('tab:show', e => { if (e.detail === 'thiet-ke') setTimeout(() => D.layout(lay), 0); });
window.TuoiDesign = D;
D.layout(lay);
}
