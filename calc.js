/* Thẻ "Bảng tính" bên cạnh bản vẽ: trình bày từng bước tính thủy lực với số thật của bản vẽ.
 * Nguồn/bơm → điểm làm việc → đường bất lợi (từng đoạn ống: Q, v, Re, λ, hf) → cân bằng năng lượng → béc → thời gian tưới. */
{
const N = window.TuoiNet, M = window.TuoiModel, C = window.TuoiCatalog, BAR = M.BAR, G = M.G || 9.81;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f = (v, d) => M.fmt(v, d == null ? 2 : d);
const P = () => window.TuoiPlan;
const st = { comp: null, target: null };
const STN = { ok: 'đủ áp', low: 'thiếu áp', dry: 'không ra nước', high: 'quá áp', off: 'tắt' };

function compName(c) {
  const it = c.rootItem || {};
  if (it.kind === 'pump') return 'Bơm ' + ((C.PUMPS[it.pump] || {}).name || '') + (c.src && c.src.tap ? ' (hút từ ' + (c.src.tap.label || 'vòi') + ')' : '');
  if (it.kind === 'source') return it.label || (C.SOURCES[it.src] || {}).name || 'Nguồn';
  return 'Nhánh ' + (c.i + 1);
}
// béc dùng để dò đường: béc đang chọn, nếu không có thì béc áp thấp nhất của hệ đang xem
function pickTarget(R, ci) {
  const pl = P(), sel = pl.sel;
  const on = R.emitters.filter(e => e.st !== 'off' && e.comp === ci);
  if (sel && sel.t === 'item') { const e = R.emitters.find(x => x.id === sel.id); if (e && e.comp === ci) return { e, why: 'béc đang chọn' }; }
  if (st.target) { const e = on.find(x => x.id === st.target); if (e) return { e, why: 'béc đã chọn trong bảng' }; }
  if (!on.length) return null;
  return { e: on.reduce((m, x) => x.Pe < m.Pe ? x : m, on[0]), why: 'béc áp thấp nhất (bất lợi nhất)' };
}
const row = (a, b, c) => `<tr><td>${a}</td><td>${b}</td>${c != null ? `<td>${c}</td>` : ''}</tr>`;

function html() {
  const pl = P(), R = pl.R, G0 = pl.G;
  const wide = document.querySelector('#tab-thiet-ke .cad') && document.querySelector('#tab-thiet-ke .cad').classList.contains('wide-side');
  let h = `<div class="calc"><div class="btns"><button type="button" data-cc="wide">${wide ? 'Thu hẹp bảng' : 'Mở rộng bảng'}</button><button type="button" data-cc="print">In bảng tính</button></div>`;
  if (!R || !R.ok || !G0) return h + `<p class="hint">Vẽ nguồn nước (hoặc bơm), ống và béc rồi nối với nhau: bảng tính sẽ hiện từng bước tính với số liệu của bản vẽ.</p></div>`;
  const comps = R.comps || [];
  let ci = st.comp != null && comps.some(c => c.i === st.comp) ? st.comp : R.main;
  const c = comps.find(x => x.i === ci) || comps[0]; ci = c.i;
  if (comps.length > 1) h += `<label class="f w2"><span>Hệ thống đang xem (${comps.length} hệ riêng)</span><select data-cc="comp">${comps.map(x => `<option value="${x.i}"${x.i === ci ? ' selected' : ''}>${esc(compName(x))}${x.emit ? ` · ${x.emit} béc` : ''}${x.inlets.length ? ' · cấp bồn' : ''}</option>`).join('')}</select></label>`;
  const src = c.src || {}, Q = c.Q, Qm = Q / 60;

  // 1. Nguồn
  h += `<h3>1. Nguồn nước${src.pump ? ' và bơm' : ''}</h3><table class="mini calc-t">`;
  h += row('Nguồn', esc(src.label || compName(c)));
  for (const s0 of src.steps || []) h += row(esc(s0[0]), esc(s0[1]));
  if (src.tap && src.tap.steps && src.tap.steps !== src.steps) for (const s0 of src.tap.steps) h += row(esc(s0[0]), esc(s0[1]));
  if (src.pump) {
    const p = src.pump, Hp = c.Hpump != null ? c.Hpump : M.pumpHead ? M.pumpHead(p, Q) : 0;
    h += row('Đường đặc tính bơm', `H = H<sub>max</sub>·(1 − (Q/Q<sub>max</sub>)<sup>n</sup>) = ${f(p.hmax, 1)}·(1 − (${f(Qm, 2)}/${f(p.qmax, 1)})<sup>${f(p.n || 1.3, 2)}</sup>) = <b>${f(Hp, 2)} m</b>`);
    if (src.wl != null && !src.tap) h += row('Mực nước hút', `${f(src.wl, 2)} m; ${src.lift > 0 ? `bơm cao hơn mặt nước ${f(src.lift, 2)} m${p.suct ? ` (tự hút tối đa ${f(p.suct, 1)} m)` : ''}` : `bơm thấp hơn mặt nước ${f(-src.lift, 2)} m (nước tự mồi)`}`);
    h += row('Công suất điện', `${f(p.w || 0, 0)} W · thủy lực ρgQH = ${f(1000 * G * Q / 3.6e6 * Hp, 0)} W`);
  }
  h += row('<b>Điểm làm việc</b>', `Q = <b>${f(Q, 0)} L/h</b> (${f(Qm, 2)} L/ph) · cột áp tại gốc H<sub>0</sub> = <b>${f(c.Hroot, 2)} m</b> (${f(c.Hroot / BAR, 2)} bar)`);
  h += `</table><p class="hint">Bộ giải lặp: tính lưu lượng mọi béc theo áp → cộng dồn về gốc → lấy cột áp nguồn tại lưu lượng đó → trừ tổn thất xuống từng nút; lặp tới khi áp mọi nút đổi dưới 1 mm${c.conv ? ' (đã hội tụ)' : ' — <b>chưa hội tụ</b>'}.</p>`;

  // cấp vào bồn
  if (c.inlets.length) {
    h += `<h3>Cấp nước vào bồn</h3><table class="mini calc-t"><tr><th>Bồn</th><th>Áp tại miệng xả</th><th>Lưu lượng</th><th>Thời gian đầy</th></tr>`;
    for (const t of c.inlets) { const cap = +t.tank.cap || 1000; h += `<tr><td>${esc(t.tank.label || (t.tank.src === 'roof' ? 'Bồn mái' : 'Bể'))} ${f(cap, 0)} L</td><td>${f(t.P, 2)} m</td><td>${f(t.q / 60, 1)} L/ph</td><td>${t.q > 1 ? f(cap / (t.q / 60), 0) + ' phút' : '<b class="ba">không lên</b>'}</td></tr>`; }
    h += `</table><p class="hint">Miệng ống xả tự do qua phao: q = C<sub>d</sub>·A·√(2gP), C<sub>d</sub> ≈ 0,35 (kể cả phao, co).</p>`;
  }

  // 2. Đường bất lợi
  const tg = pickTarget(R, ci);
  if (tg) {
    const gi = G0.emitters.findIndex(x => x.it.id === tg.e.id), node = gi >= 0 ? G0.emitters[gi].node : -1;
    const path = N.pathTo(G0, R, node);
    if (path && path.rows.length) {
      const rows = path.rows;
      h += `<h3>2. Đường nước tới ${tg.why}</h3><p class="hint">Bấm một dòng để chọn đoạn ống trên bản vẽ. Chọn béc khác trên bản vẽ để tính đường tới béc đó.</p>`;
      h += `<div class="tscroll"><table class="mini calc-t path"><tr><th>#</th><th>Ống</th><th>L (m)</th><th>Q (L/h)</th><th>v (m/s)</th><th>Re</th><th>λ</th><th>h<sub>f</sub> (m)</th><th>thiết bị (m)</th><th>Δz (m)</th><th>P cuối (m)</th></tr>`;
      let sf = 0, sd = 0, sz = 0;
      rows.forEach((r, i) => {
        sf += r.hf; sd += r.dev; sz += r.dz;
        const nm = r.link ? 'dây nối béc ' + (r.pipe.name || '').replace(/^Ống\s*/, '').replace(/^Dây\s*/, '') : (r.pipe.name || '').replace(/^Ống\s*/, '');
        h += `<tr${r.pid ? ` data-cpipe="${esc(r.pid)}"` : ''} class="${r.v > 1.5 ? 'warnrow' : ''}"><td>${i + 1}</td><td>${esc(nm)}</td><td>${f(r.L, 2)}</td><td>${f(r.q, 1)}</td><td>${f(r.v, 2)}</td><td>${f(r.Re, 0)}</td><td>${f(r.lam, 4)}</td><td>${f(r.hf, 3)}</td><td>${r.dev ? f(r.dev, 2) + (r.devItems.length ? ' <small>' + esc(r.devItems.map(x => x.kind === 'valve' ? 'van' : x.kind === 'filter' ? 'lọc' : x.kind === 'source' ? 'vòi/đồng hồ' : x.kind).join(', ')) + '</small>' : '') : ''}${r.prv ? ` <small>giảm áp ${f(r.prv, 1)} m</small>` : ''}</td><td>${f(r.dz, 2)}</td><td>${f(r.P, 2)}</td></tr>`;
      });
      h += `<tr class="tot"><td></td><td>Tổng</td><td>${f(rows.reduce((s, r) => s + r.L, 0), 1)}</td><td></td><td></td><td></td><td></td><td>${f(sf, 2)}</td><td>${f(sd, 2)}</td><td>${f(sz, 2)}</td><td></td></tr></table></div>`;
      // ví dụ một đoạn
      const r0 = rows.reduce((m, r) => r.hf > m.hf ? r : m, rows[0]), D = r0.pipe.id / 1000;
      h += `<details class="calcx" open><summary>Ví dụ tính đoạn tổn thất lớn nhất (#${rows.indexOf(r0) + 1})</summary><table class="mini calc-t">`;
      h += row('Đường kính trong', `D = ${f(r0.pipe.id, 1)} mm; độ nhám ε = ${f(r0.pipe.eps, 4)} mm`);
      h += row('Vận tốc', `v = Q/A = (${f(r0.q, 1)}/3,6·10<sup>6</sup>) / (π·${f(D, 4)}²/4) = <b>${f(r0.v, 3)} m/s</b>${r0.v > 1.5 ? ' <b class="wa">&gt; 1,5 m/s</b>' : ''}`);
      h += row('Số Reynolds', `Re = v·D/ν = ${f(r0.v, 3)}·${f(D, 4)}/10<sup>−6</sup> = <b>${f(r0.Re, 0)}</b> (${r0.Re <= 2000 ? 'chảy tầng' : r0.Re < 4000 ? 'chuyển tiếp' : 'chảy rối'})`);
      h += row('Hệ số ma sát', r0.Re <= 2000 ? `λ = 64/Re = <b>${f(r0.lam, 4)}</b>` : `Swamee–Jain: λ = 0,25 / [log(ε/3,7D + 5,74/Re<sup>0,9</sup>)]² = <b>${f(r0.lam, 4)}</b>`);
      h += row('Tổn thất dọc đường', `h<sub>f</sub> = λ·(L/D)·v²/2g${r0.link ? '' : '·(1 + 10% cục bộ)'} = ${f(r0.lam, 4)}·(${f(r0.L, 2)}/${f(D, 4)})·${f(r0.v, 3)}²/19,62${r0.link ? '' : '·1,1'}${r0.link ? ' + K·v²/2g (khớp nối)' : ''} = <b>${f(r0.hf, 3)} m</b>`);
      h += `</table></details>`;
      // cân bằng năng lượng
      const e = tg.e, prv = rows.some(r => r.prv), lhs = c.Hroot - sf - sd - sz;
      h += `<h3>3. Cân bằng năng lượng</h3><table class="mini calc-t">`;
      h += row('Áp tại béc', `P = H<sub>0</sub> − Σh<sub>f</sub> − Σh<sub>thiết bị</sub> − Δz = ${f(c.Hroot, 2)} − ${f(sf, 2)} − ${f(sd, 2)} − ${f(sz, 2)} = <b>${f(lhs, 2)} m</b>${prv ? ' <small>(van giảm áp giữ áp sau van, nên P thực khác)</small>' : ''}`);
      h += row('Bộ giải cho', `P = <b>${f(e.Pe, 2)} m = ${f(e.Pe / BAR, 2)} bar</b> → ${STN[e.st] || e.st}`);
      const sp = e.spec;
      h += row('Lưu lượng béc', sp.pc ? `Béc bù áp: P ≥ P<sub>min</sub> = ${f(sp.pminM, 1)} m → q = q<sub>n</sub> = <b>${f(e.q, 2)} L/h</b>` : `q = q<sub>n</sub>·(P/P<sub>n</sub>)<sup>x</sup> = ${f(sp.qn, 2)}·(${f(e.Pe, 2)}/${f(sp.pnM, 2)})<sup>${f(sp.x, 2)}</sup> = <b>${f(e.q, 2)} L/h</b>`);
      h += row('Khoảng áp cho phép', `${f(sp.pmin, 2)} – ${f(sp.pmax, 2)} bar (${f(sp.pminM, 1)} – ${f(sp.pmaxM, 1)} m)`);
      if (e.r) h += row('Bán kính phun', `R ≈ R<sub>n</sub>·√(P/P<sub>n</sub>) = <b>${f(e.r, 2)} m</b>`);
      h += `</table>`;
    }
  }

  // 4. Toàn hệ
  const on = R.emitters.filter(e => e.comp === ci && e.st !== 'off');
  if (on.length) {
    const cnt = k => on.filter(e => e.st === k).length, qs = on.map(e => e.q), qa = qs.reduce((s, v) => s + v, 0) / qs.length;
    const cu = qa > 0 ? 100 * (1 - qs.reduce((s, v) => s + Math.abs(v - qa), 0) / qs.length / qa) : 0;
    h += `<h3>4. Toàn hệ</h3><table class="mini calc-t">`;
    h += row('Số béc đang mở', `${on.length} (đủ áp ${cnt('ok')}, thiếu ${cnt('low')}, khô ${cnt('dry')}, quá áp ${cnt('high')})`);
    h += row('Tổng lưu lượng béc', `Σq = ${f(qs.reduce((s, v) => s + v, 0), 0)} L/h`);
    h += row('Áp béc thấp – cao', `${f(Math.min(...on.map(e => e.Pe)) / BAR, 2)} – ${f(Math.max(...on.map(e => e.Pe)) / BAR, 2)} bar`);
    h += row('Độ đồng đều (Christiansen)', `CU = 100·(1 − Σ|q − q̄|/(n·q̄)) = <b>${f(cu, 1)} %</b> ${cu >= 90 ? '<b class="ok">tốt</b>' : cu >= 80 ? '<b class="wa">chấp nhận</b>' : '<b class="ba">kém</b>'}`);
    h += `</table>`;
  }
  const IRR = pl.IRR;
  if (IRR && IRR.areas.length) {
    h += `<h3>5. Thời gian tưới theo vùng</h3><table class="mini calc-t"><tr><th>Vùng</th><th>Diện tích</th><th>Béc</th><th>Cường độ</th><th>Nhu cầu</th><th>Thời gian</th></tr>`;
    for (const a of IRR.areas) h += `<tr><td>${esc(a.name)}</td><td>${f(a.A, 1)} m²</td><td>${a.n}</td><td>${f(a.rate, 1)} mm/h</td><td>${a.need ? f(a.need, 1) + ' mm' : '–'}</td><td>${a.minutes != null ? f(a.minutes, 0) + ' phút' : '–'}</td></tr>`;
    h += `</table><p class="hint">Cường độ = Σq béc trong vùng / diện tích (1 L/m² = 1 mm). Thời gian = nhu cầu / cường độ.</p>`;
  }
  h += `<details class="calcx"><summary>Công thức và quy ước</summary><ul class="hint">
    <li>Cột áp đo bằng mét nước; 1 bar = ${f(BAR, 3)} m.</li>
    <li>Tổn thất Darcy–Weisbach h<sub>f</sub> = λ·(L/D)·v²/2g; λ = 64/Re khi chảy tầng (Re ≤ 2000), Swamee–Jain khi chảy rối, nội suy ở vùng chuyển tiếp; cộng 10% cho co, tê, nối trên ống chính.</li>
    <li>Tổn thất thiết bị (van, lọc, đồng hồ): Δh = Δh<sub>0</sub>·(Q/Q<sub>0</sub>)² theo thông số thư viện.</li>
    <li>Béc thường: q = q<sub>n</sub>·(P/P<sub>n</sub>)<sup>x</sup>; béc bù áp: q = q<sub>n</sub> khi P ≥ P<sub>min</sub>.</li>
    <li>Bơm: H = H<sub>max</sub>·(1 − (Q/Q<sub>max</sub>)<sup>n</sup>); hút từ vòi/thủy cục thì cộng thêm áp vòi.</li>
    <li>Vòi tầng cấp từ bồn mái: H = (mực nước bồn − cao độ vòi) − tổn thất ống cấp trong nhà − tổn thất vòi.</li>
  </ul></details></div>`;
  return h;
}
function click(e) {
  const pl = P(), b = e.target.closest('[data-cc]'), tr = e.target.closest('[data-cpipe]');
  if (tr) { pl.select('pipe', tr.dataset.cpipe); return true; }
  if (!b || b.tagName === 'SELECT') return false;
  if (b.dataset.cc === 'wide') { const cad = document.querySelector('#tab-thiet-ke .cad'); if (cad) cad.classList.toggle('wide-side'); pl.renderSide(); setTimeout(() => window.dispatchEvent(new Event('resize')), 50); return true; }
  if (b.dataset.cc === 'print') { const w = window.open('', '_blank'); if (!w) return true; w.document.write(`<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><title>Bảng tính thủy lực</title><style>body{font:13px system-ui;margin:20px}table{border-collapse:collapse;margin:6px 0}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left}button,select,label{display:none}.hint{color:#555}</style>${html()}<script>print()<\/script>`); w.document.close(); return true; }
  return false;
}
function input(e) {
  const t = e.target;
  if (t.dataset.cc === 'comp') { st.comp = +t.value; P().renderSide(); return true; }
  return false;
}
(window.TuoiSide = window.TuoiSide || []).push({ k: 'calc', t: 'Bảng tính', html, click, input });
window.TuoiCalc = { html };
}
