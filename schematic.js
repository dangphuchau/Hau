/* Thẻ "Sơ đồ nguyên lý": nguồn → bơm → thiết bị → van khu → nhánh → béc, kèm dây điều khiển */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, BAR = M.BAR;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const bar = m => m == null || !isFinite(m) ? '' : fm(m / BAR, 2) + ' bar';
let mode = 'plan';

/* ---------- Dữ liệu ---------- */
function fromPlan() {
  const P = window.TuoiPlan; if (!P || !P.G) return null;
  const G = P.G, R = P.R, d = N.describe(G, R && R.ok ? R : null);
  const srcIt = G.src;
  d.source = srcIt ? { kind: srcIt.src || 'tap', name: C.SOURCES[srcIt.src || 'tap'].name, info: d.source.info, z: srcIt.z } : null;
  d.Pout = R && R.ok ? R.Hroot : null; d.Q = R && R.ok ? R.Q : null;
  d.title = P.doc.name || 'Mặt bằng';
  for (const z of d.zones) for (const b of z.branches) b.label = `${C.PIPES[b.pipe] ? C.PIPES[b.pipe].name.replace('Ống ', '') : ''}`;
  return d;
}
function fromQuick() {
  const Q = window.TuoiQuick; if (!Q || !Q.out) return null;
  const s = Q.state, o = Q.out, src = s.src;
  const d = { title: 'Tính nhanh', inline: [], sensors: [], zones: [] };
  if (src.kind === 'tap') d.source = { kind: 'tap', name: C.SOURCES.tap.name, info: `${fm(src.tapBar, 1)} bar, ${fm(src.tapLpm, 0)} L/ph` };
  else if (src.kind === 'gravity') d.source = { kind: 'roof', name: C.SOURCES.roof.name, info: `cột nước ${fm(src.gravH, 1)} m` };
  else {
    d.source = { kind: 'ground', name: 'Bồn/bể chứa', info: `hút sâu ${fm(src.lift, 1)} m${src.tankL ? `, ${fm(src.tankL, 0)} L` : ''}` };
    const p = src.pump === 'custom' ? { name: 'Bơm tùy chỉnh', hmax: src.custom.hmax, qmax: src.custom.qmax, w: src.custom.w } : C.PUMPS[src.pump];
    d.pump = { name: p.name, info: `Hmax ${p.hmax} m · Qmax ${p.qmax} L/ph · ${p.w} W` };
  }
  if (s.eq.filter) d.inline.push({ kind: 'filter', name: 'Bộ lọc' });
  if (s.eq.check) d.inline.push({ kind: 'check', name: 'Van một chiều' });
  if (+s.eq.prv > 0) d.inline.push({ kind: 'prv', name: `Van giảm áp ${fm(+s.eq.prv, 1)} bar` });
  d.inline.push({ kind: 'pipe', name: `${C.PIPES[s.main.pipe].name} ${fm(s.main.len, 0)} m${+s.main.dz ? `, lên ${fm(s.main.dz, 1)} m` : ''}` });
  const z0 = s.zones[0], t = C.TIMERS[z0 && z0.timer] || C.TIMERS.digi;
  d.controller = { name: t.name, brand: t.brand };
  const multi = s.zones.length > 1 || s.eq.valve;
  for (const z of o.zones) {
    const run = z.run;
    d.zones.push({ name: z.zone.name, valve: multi ? 'Van điện từ' : null, P: run ? run.P0 : null,
      branches: run ? run.branches.map(b => ({ emitter: C.EMITTERS[b.br.emit] || { name: 'Béc tùy chỉnh', pat: 'drip' }, pipe: b.br.pipe, tube: +b.br.micro > 0 ? (b.br.microType || 't4') : null, n: b.n, Pmin: b.pemin, name: b.name, label: b.name })) : [] });
  }
  const r0 = o.zones.find(z => z.run);
  d.Pout = r0 ? r0.run.Pout : null; d.Q = r0 ? r0.run.Q : null;
  return d;
}

/* ---------- Ký hiệu ---------- */
const sym = {
  tap: (x, y) => `<g transform="translate(${x} ${y})"><rect x="-22" y="-14" width="30" height="20" rx="4" class="sym"/><path d="M8 -6h14v16" class="pm" stroke-width="5" stroke="var(--blue)"/><path d="M-10 -14v-8h-8" class="pm"/></g>`,
  roof: (x, y) => `<g transform="translate(${x} ${y})"><rect x="-26" y="-34" width="52" height="56" rx="6" class="sym"/><rect x="-24" y="-8" width="48" height="28" rx="4" fill="rgba(56,152,236,.35)"/><path d="M-24 -8h48" stroke="var(--blue)" stroke-dasharray="4 3"/></g>`,
  ground: (x, y) => `<g transform="translate(${x} ${y})"><rect x="-26" y="-30" width="52" height="52" rx="4" class="sym"/><rect x="-24" y="-4" width="48" height="24" rx="3" fill="rgba(56,152,236,.35)"/><path d="M-34 -30h68" class="pm" stroke-dasharray="3 3"/></g>`,
  well: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-14 -24V24H14V-24" class="sym"/><path d="M-14 8H14" stroke="var(--blue)" stroke-width="2"/></g>`,
  pump: (x, y) => `<g transform="translate(${x} ${y})"><circle r="20" class="sym"/><path d="M-8 -11L12 0L-8 11Z" fill="var(--ink)"/></g>`,
  filter: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -16L16 0L0 16L-16 0Z" class="sym"/><path d="M-10 0H10" class="pm" stroke-dasharray="3 3"/></g>`,
  check: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-12 -10L8 0L-12 10Z" class="sym"/><path d="M10 -12V12" class="pm" stroke-width="3"/></g>`,
  prv: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-14 -9L14 9V-9L-14 9Z" class="sym"/><path d="M0 0V-22M-6 -16L0 -22L6 -16" class="pm"/></g>`,
  ball: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-14 -9L14 9V-9L-14 9Z" class="sym" fill="var(--ink)"/></g>`,
  gauge: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V-14" class="pm"/><circle cy="-24" r="11" class="sym"/><path d="M0 -24L6 -30" class="pm" stroke="#c0261d"/></g>`,
  meter: (x, y) => `<g transform="translate(${x} ${y})"><circle r="13" class="sym"/><text y="5" text-anchor="middle" class="b">M</text></g>`,
  venturi: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-16 -10L-4 -3H4L16 -10V10L4 3H-4L-16 10Z" class="sym"/><path d="M0 -3V-22" class="pm"/><rect x="-8" y="-36" width="16" height="14" class="sym"/></g>`,
  tankP: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V-12" class="pm"/><rect x="-10" y="-40" width="20" height="28" rx="10" fill="#e03c31"/></g>`,
  psw: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V-12" class="pm"/><rect x="-10" y="-32" width="20" height="20" class="sym"/><text y="-17" text-anchor="middle" class="b">P</text></g>`,
  air: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V-10" class="pm"/><path d="M-8 -10H8L0 -24Z" class="sym"/></g>`,
  valve: (x, y) => `<g transform="translate(${x} ${y})"><path d="M-14 -9L14 9V-9L-14 9Z" class="sym" fill="#1d7a38" stroke="#1d7a38"/><path d="M0 0V-14" class="pm"/><rect x="-9" y="-30" width="18" height="16" class="sym"/><text y="-18" text-anchor="middle" class="b" style="font-size:11px">S</text></g>`,
  cap: (x, y) => `<path d="M${x} ${y - 9}V${y + 9}" stroke="var(--ink)" stroke-width="5"/>`,
  start: (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="var(--ink)"/>`
};
function emSym(x, y, e) {
  const p = e.pat;
  if (p === 'drip' || p === 'dripline' || p === 'tape') return `<g transform="translate(${x} ${y})"><circle r="7" class="sym"/><path d="M0 4C3 9 3 12 0 13C-3 12 -3 9 0 4Z" fill="var(--blue)"/></g>`;
  if (p === 'bubbler') return `<g transform="translate(${x} ${y})"><circle r="7" class="sym"/><path d="M-6 -8Q0 -16 6 -8" class="pm" stroke="var(--blue)"/></g>`;
  if (p === 'mist') return `<g transform="translate(${x} ${y})"><circle r="6" class="sym"/>${[-8, 0, 8].map(dx => `<circle cx="${dx}" cy="-12" r="2" fill="var(--blue)" opacity=".6"/>`).join('')}</g>`;
  if (p === 'stream') return `<g transform="translate(${x} ${y})"><path d="M-6 6L0 -4L6 6Z" class="sym"/><path d="M0 -4V-16" class="pm" stroke="var(--blue)"/></g>`;
  return `<g transform="translate(${x} ${y})"><circle r="7" class="sym"/><path d="M0 -7Q-14 -18 -20 -6M0 -7Q14 -18 20 -6" class="pm" stroke="var(--blue)"/></g>`;
}

/* ---------- Vẽ ---------- */
function render() {
  const svg = $('#prin'); if (!svg) return;
  const d = mode === 'plan' ? fromPlan() : fromQuick();
  if (!d || !d.source) { svg.setAttribute('viewBox', '0 0 820 120'); svg.innerHTML = `<text x="20" y="60">${mode === 'plan' ? 'Mặt bằng chưa có nguồn nước. Hãy đặt “Nguồn nước” ở thẻ Mặt bằng.' : 'Chưa có kết quả tính nhanh.'}</text>`; return; }
  let h = '', x = 110, pumpX = null;
  const yMain = 200;
  // nguồn
  h += (sym[d.source.kind] || sym.tap)(x, yMain);
  h += `<text x="${x}" y="${yMain + 48}" text-anchor="middle" class="b">${esc(shortSrc(d.source.kind))}</text><text x="${x}" y="${yMain + 64}" text-anchor="middle" class="m">${esc(trim(d.source.info || '', 30))}</text>`;
  const segs = [];
  let px = x + 30;
  if (d.pump) {
    x += 175; segs.push([px, x - 22]);
    h += sym.pump(x, yMain) + `<text x="${x}" y="${yMain + 40}" text-anchor="middle" class="b">${esc(trim(d.pump.name, 26))}</text><text x="${x}" y="${yMain + 56}" text-anchor="middle" class="m">${esc(d.pump.info)}</text>`;
    if (d.Pout != null) h += `<text x="${x + 26}" y="${yMain - 26}" class="m">ra ${bar(d.Pout)}</text>`;
    px = x + 22; pumpX = x;
  }
  for (const it of d.inline) {
    if (it.kind === 'pipe') { x += 150; segs.push([px, x]); h += `<text x="${(px + x) / 2}" y="${yMain - 12}" text-anchor="middle" class="m">${esc(trim(it.name, 30))}</text>`; px = x; continue; }
    x += 125; segs.push([px, x - 16]);
    h += (sym[it.kind] || sym.filter)(x, yMain) + `<text x="${x}" y="${yMain + 34}" text-anchor="middle" class="m">${esc(trim(it.name, 17))}</text>`;
    if (it.P != null) h += `<text x="${x}" y="${yMain + 50}" text-anchor="middle" class="m">${bar(it.P)}</text>`;
    px = x + 16;
  }
  // ống góp
  const mx = x + 70; segs.push([px, mx]);
  const zones = d.zones.length ? d.zones : [];
  let rows = 0; for (const z of zones) rows += Math.max(1, z.branches.length);
  const rowH = 66, top = 110;
  let y = top;
  const zy = [];
  for (const z of zones) { const n = Math.max(1, z.branches.length); zy.push({ y, n }); y += n * rowH + 22; }
  const ymin = Math.min(yMain, zy.length ? zy[0].y + 20 : yMain), ymax = Math.max(yMain, zy.length ? zy[zy.length - 1].y + 20 : yMain);
  h = segs.map(([a, b]) => `<path d="M${a} ${yMain}H${b}" class="pp"/>`).join('') + h;
  h += `<path d="M${mx} ${yMain}H${mx}M${mx} ${ymin}V${ymax}" class="pp"/>`;
  if (zones.length > 1) h += `<text x="${mx - 6}" y="${ymin - 12}" text-anchor="end" class="m">Ống góp (manifold)</text>`;
  let W = mx + 200, ctlTargets = [];
  if (pumpX != null) ctlTargets.push([pumpX, yMain - 20, 'Rơ-le bơm']);
  zones.forEach((z, i) => {
    const zy0 = zy[i].y + 20;
    let vx = mx + 60;
    h += `<path d="M${mx} ${zy0}H${vx - 14}" class="pp"/>`;
    if (z.valve) { h += sym.valve(vx, zy0) + `<text x="${vx}" y="${zy0 + 26}" text-anchor="middle" class="b">${esc(z.name)}</text>`; ctlTargets.push([vx, zy0 - 30, z.name]); }
    else h += `<path d="M${vx - 14} ${zy0}H${vx + 14}" class="pp"/><text x="${vx}" y="${zy0 + 26}" text-anchor="middle" class="b">${esc(z.name)}</text>`;
    if (z.P != null) h += `<text x="${vx}" y="${zy0 + 42}" text-anchor="middle" class="m">${bar(z.P)}</text>`;
    const bx = vx + 40;
    const nb = Math.max(1, z.branches.length);
    h += `<path d="M${vx + 14} ${zy0}H${bx}V${zy0 + (nb - 1) * rowH}" class="pp" style="stroke-width:3"/>`;
    z.branches.forEach((b, j) => {
      const yy = zy0 + j * rowH, micro = b.tube && C.PIPES[b.tube] && C.PIPES[b.tube].group === 'micro';
      const show = Math.min(b.n, 6), step = 70;
      const xEnd = bx + 40 + show * step + 30;
      h += `<path d="M${bx} ${yy}H${xEnd}" class="pp" style="stroke-width:${b.pipe && /pvc|pe25|pe32/.test(b.pipe) ? 4 : 2.5}"/>`;
      h += `<text x="${bx + 10}" y="${yy - 8}" class="m">${esc(trim((b.name ? b.name + ' · ' : '') + (C.PIPES[b.pipe] ? C.PIPES[b.pipe].name.replace('Ống ', '') : ''), 44))}</text>`;
      for (let k = 0; k < show; k++) {
        const ex = bx + 60 + k * step;
        if (micro) { h += sym.start(ex, yy) + `<path d="M${ex} ${yy}V${yy + 18}H${ex + 14}" class="pm" stroke-width="1.4"/>` + emSym(ex + 22, yy + 18, b.emitter); }
        else h += emSym(ex, yy, b.emitter);
      }
      h += sym.cap(xEnd, yy);
      h += `<text x="${xEnd + 14}" y="${yy - 4}" class="b">${b.n} × ${esc(trim(b.emitter.name, 34))}</text>`;
      const tb = micro ? `dây ${C.PIPES[b.tube].name.replace(/^Dây |^Ống /, '')} · ${C.PIPES[b.tube].join || ''}` : '';
      h += `<text x="${xEnd + 14}" y="${yy + 12}" class="m">${esc(C.PATTERNS[b.emitter.pat] || '')}${b.emitter.r ? ` R ${fm(b.emitter.r, 1)} m` : ''}${b.Pmin != null && isFinite(b.Pmin) ? ` · béc yếu nhất ${bar(b.Pmin)}` : ''}</text>`;
      if (tb) h += `<text x="${xEnd + 14}" y="${yy + 27}" class="m">${esc(trim(tb, 60))}</text>`;
      W = Math.max(W, xEnd + 440);
    });
  });
  // bộ điều khiển
  const H = Math.max(ymax + 110, yMain + 120);
  if (d.controller) {
    const cx = 40, cy = 20, cw = 230;
    h += `<rect x="${cx}" y="${cy}" width="${cw}" height="56" rx="8" class="box"/><text x="${cx + 12}" y="${cy + 22}" class="b">${esc(trim(d.controller.brand + ' – ' + d.controller.name, 30))}</text><text x="${cx + 12}" y="${cy + 42}" class="m">Bộ hẹn giờ / điều khiển</text>`;
    let lane = cy + 28;
    for (const [tx, ty] of ctlTargets) { h += `<path d="M${cx + cw} ${lane}H${tx}V${ty}" class="ctl"/>`; lane += 4; }
    d.sensors.forEach((s, i) => { const sx = cx + cw + 40 + i * 150; h += `<path d="M${cx + 30 + i * 20} ${cy}V${cy - 8}H${sx}" class="ctl"/><text x="${sx + 6}" y="${cy - 4}" class="m">${esc(trim(s, 24))}</text>`; });
  }
  svg.setAttribute('viewBox', `0 ${d.sensors && d.sensors.length ? -10 : 0} ${W} ${H}`);
  svg.style.minWidth = Math.min(W, 1400) + 'px';
  svg.innerHTML = `<defs></defs>` + h + `<g transform="translate(${W - 330} ${H - 24})"><path d="M0 -4H24" class="pp" style="stroke-width:3"/><text x="30" y="0" class="m">ống nước</text><path d="M100 -4H124" class="ctl"/><text x="130" y="0" class="m">dây điều khiển</text><circle cx="232" cy="-4" r="4" fill="var(--ink)"/><text x="242" y="0" class="m">khởi thủy</text></g>`;
  const note = $('#prinNote');
  if (note) note.textContent = `${d.title}${d.Q != null ? ` · tổng lưu lượng ${fm(d.Q / 60, 2)} L/phút` : ''}. Mỗi nhánh vẽ tối đa 6 béc đại diện; số béc thật ghi bên phải.`;
}
const shortSrc = k => ({ tap: 'Nước máy', roof: 'Bồn trên mái', ground: 'Bồn / bể chứa', well: 'Giếng khoan' }[k] || 'Nguồn');
const trim = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;

document.addEventListener('click', e => {
  const b = e.target.closest('[data-sch]'); if (!b) return;
  mode = b.dataset.sch;
  document.querySelectorAll('[data-sch]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  render();
});
let visible = false;
document.addEventListener('tab:show', e => { visible = e.detail === 'so-do'; if (visible) render(); });
document.addEventListener('plan:calc', () => { if (visible && mode === 'plan') render(); });
document.addEventListener('quick:calc', () => { if (visible && mode === 'quick') render(); });
window.TuoiSchematic = { render };
}
