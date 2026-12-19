/* Thẻ "Bộ hẹn giờ": bộ điều khiển mô phỏng theo từng hãng */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, Sim = window.TuoiSim;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const KEY = 'tuoi-hen-gio-v1';
const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const PN = ['A', 'B', 'C', 'D', 'E', 'F'];
const root = $('#ctl');
const ZC = ['#2f8fd6', '#2e9b57', '#d4541b', '#7d4fd8', '#c0392b', '#0f8b8d', '#b7791f', '#d53f8c'];

let st;
try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
if (!st || !st.progs) st = { model: null, progs: [{ days: [0, 1, 2, 3, 4, 5, 6], starts: ['06:00', ''], run: {} }], seasonal: 100, rainDelay: 0, sensor: true, raining: false, cycle: { on: 30, off: 15, from: '08:00', to: '17:00' }, follow: true };
let manual = null, log = [], lastZone = null;

/* ---------- Dữ liệu từ mặt bằng ---------- */
let info = null;
function readPlan() {
  const P = window.TuoiPlan;
  const z = [];
  if (P && P.G && P.G.root != null) {
    const ids = P.G.zones.length ? P.G.zones : ['1'];
    for (const id of ids) {
      const R = P.G.zones.length ? P.solve(new Set([id])) : P.solve(null);
      const ir = R && R.ok ? N.irrigation(P.G, R) : null;
      const em = R && R.ok ? R.emitters.filter(e => e.st !== 'off') : [];
      z.push({ id, name: 'Khu ' + id, Q: R && R.ok ? R.Q : 0, n: em.length, sug: ir && ir.minutes ? ir.minutes : null, W: R && R.src && R.src.pump ? R.src.pump.w : 0, low: em.filter(e => e.st === 'low' || e.st === 'dry').length });
    }
    const timers = P.doc.items.filter(i => i.kind === 'timer');
    if (!timers.some(t => t.id === st.tmId)) st.tmId = timers[0] ? timers[0].id : null;
    const tm = timers.find(t => t.id === st.tmId);
    let valves = P.doc.items.filter(i => i.kind === 'valve'), zs = z;
    if (timers.length > 1 && tm) {
      const own = v => (v.tm && timers.some(t => t.id === v.tm) ? v.tm : timers[0].id) === tm.id;
      const mine = new Set(valves.filter(own).map(v => String(v.zone || 1))), other = new Set(valves.filter(v => !own(v)).map(v => String(v.zone || 1)));
      valves = valves.filter(own);
      zs = z.filter(x => mine.has(x.id) || (!other.has(x.id) && tm === timers[0]));
      if (!zs.length) zs = [{ id: '-', name: 'Chưa gán van', Q: 0, n: 0, sug: null, W: 0 }];
    }
    info = { zones: zs, timers: timers.map(t => ({ id: t.id, name: t.label || (C.TIMERS[t.timer] || {}).name || 'Bộ hẹn giờ' })), timer: tm ? tm.timer : null, valves, pump: P.G.pump ? C.PUMPS[P.G.pump.pump] : null, src: P.G.src, name: P.doc.name };
  } else info = { zones: [{ id: '1', name: 'Khu 1', Q: 0, n: 0, sug: null, W: 0 }], timers: [], timer: null, valves: [], pump: null, src: null, name: '' };
  if (!st.model || (st.follow && info.timer)) st.model = info.timer || st.model || 'orbitBhyve';
  // lần đầu: điền sẵn thời gian gợi ý cho chương trình A
  if (!st.init && info.zones.some(z => z.sug)) { st.init = 1; const p = st.progs[0], n = Math.max(1, p.starts.filter(x => tmin(x) != null).length); for (const z of info.zones) p.run[z.id] = Math.max(1, Math.ceil((z.sug || 5) / n)); }
}
const T = () => C.TIMERS[st.model] || C.TIMERS.digi;
const zonesUsed = () => info.zones.slice(0, T().zones);

/* ---------- Lịch tuần ---------- */
const tmin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); return m ? (+m[1] % 24) * 60 + +m[2] : null; };
const roundStep = v => { const t = T(); return v <= 0 ? 0 : Math.max(t.min, Math.ceil(v / t.step) * t.step); };
function schedule() {
  const t = T(), ev = [], pct = t.seasonal ? st.seasonal / 100 : 1;
  if (t.cycle) {
    const a = tmin(st.cycle.from), b = tmin(st.cycle.to), on = Math.max(1, +st.cycle.on || 1), off = Math.max(0, +st.cycle.off || 0) * 60;
    if (a == null || b == null) return ev;
    for (let d = 0; d < 7; d++) for (let s = a * 60; s < b * 60; s += on + off) ev.push({ z: zonesUsed()[0].id, t0: d * 86400 + s, t1: d * 86400 + s + on, p: 'A' });
    return ev;
  }
  const progs = st.progs.slice(0, t.prog);
  for (let d = 0; d < 7; d++) {
    const starts = [];
    progs.forEach((p, i) => { if (!p.days.includes(d)) return; p.starts.slice(0, t.starts).forEach(s => { const m = tmin(s); if (m != null) starts.push({ m, p, i }); }); });
    starts.sort((a, b) => a.m - b.m);
    let busy = 0;
    for (const s of starts) {
      let t0 = Math.max(d * 86400 + s.m * 60, busy);
      for (const z of zonesUsed()) {
        const r = roundStep((+s.p.run[z.id] || 0) * pct);
        if (!r) continue;
        ev.push({ z: z.id, t0, t1: t0 + r * 60, p: PN[s.i] });
        t0 += r * 60;
      }
      busy = t0;
    }
  }
  return ev;
}
let EV = [];
function activeAt(t) {
  if (manual && t >= manual.t0 && t < manual.t1) return manual.z == null ? null : { z: manual.z, t1: manual.t1, p: 'tay' };
  if (st.raining && st.sensor && T().rain !== false) return null;
  if (st.rainDelay > 0) return null;
  for (const e of EV) {
    if (t >= e.t0 && t < e.t1) return e;
    if (e.t1 > 604800 && t + 604800 < e.t1 && t + 604800 >= e.t0) return e;
  }
  return null;
}
function nextAfter(t) {
  let best = null;
  for (const e of EV) { const d = (e.t0 - t + 604800) % 604800; if (!best || d < best.d) best = { e, d }; }
  return best;
}

/* ---------- Giao diện ---------- */
function timerOpts() {
  const g = t => t.brand + (t.src ? ' · ' + t.src : '');
  const brands = [...new Set(Object.values(C.TIMERS).map(g))];
  return brands.map(b => `<optgroup label="${esc(b)}">${Object.entries(C.TIMERS).filter(([, t]) => g(t) === b).map(([k, t]) => `<option value="${k}"${k === st.model ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</optgroup>`).join('');
}
function compat() {
  const t = T(), w = [];
  if (info.zones.length > t.zones) w.push(['bad', `Mặt bằng có ${info.zones.length} khu nhưng ${t.name} chỉ điều khiển ${t.zones} khu – khu ${info.zones.slice(t.zones).map(z => z.id).join(', ')} sẽ không được tưới.`]);
  const need = { '24VAC': ['24VAC'], relay: ['220V', '12V'], '9V latching': ['9V latching'], 'built-in': [] }[t.valve] || [];
  for (const v of info.valves) {
    const eq = C.EQUIP[v.model] || C.EQUIP.sv24;
    if (t.valve === 'built-in') { w.push(['warn', `${t.name} có van sẵn gắn vòi; van điện từ khu ${v.zone} trên bản vẽ không được điều khiển.`]); break; }
    if (!need.includes(eq.power)) w.push(['bad', `Khu ${v.zone}: ${eq.name} (${eq.power}) không hợp với ngõ ra ${t.valve} của bộ hẹn giờ.`]);
  }
  if (t.valve === 'relay' && info.valves.length > 1) w.push(['warn', 'Timer 1 kênh chỉ bật/tắt một tải: nhiều van điện cần bộ điều khiển nhiều khu.']);
  if (info.pump && t.tap) w.push(['bad', `${t.name} là van gắn vòi, không khởi động được bơm. Dùng timer 220V hoặc bộ điều khiển có rơ-le bơm.`]);
  if (info.pump && t.valve === '24VAC' && !t.pump) w.push(['warn', 'Bộ điều khiển không có ngõ khởi động bơm: cần rơ-le trung gian.']);
  if (info.pump && t.valve === '24VAC' && t.pump) w.push(['info', 'Đấu ngõ P/MV của bộ điều khiển vào cuộn hút khởi động từ (contactor) để bật bơm khi có khu chạy.']);
  if (info.src && info.src.src === 'tap' && !info.pump && t.valve === 'relay' && !info.valves.length) w.push(['warn', 'Dùng nước máy với timer ổ cắm: cần thêm van điện từ 220V thường đóng.']);
  if (info.pump && info.pump.w > 1100 && t.valve === 'relay') w.push(['warn', `Bơm ${info.pump.w} W: timer ổ cắm thường chịu tối đa 10–16 A, nên đóng qua khởi động từ.`]);
  for (const z of info.zones) if (z.low) w.push(['warn', `Khu ${z.id}: ${z.low} béc thiếu áp khi chạy riêng – xem lại ở thẻ Mặt bằng.`]);
  if (!info.zones.some(z => z.Q > 0)) w.push(['info', 'Chưa có kết quả thủy lực từ mặt bằng; lượng nước sẽ là 0.']);
  return w;
}
function render() {
  readPlan(); EV = schedule();
  const t = T();
  let progH = '';
  if (t.cycle) {
    progH = `<div class="prog-card"><h3 style="margin-top:0">Chu kỳ phun</h3><div class="g">
      <label class="f u"><span>Bật</span><input data-c="cycle.on" type="number" min="1" value="${esc(st.cycle.on)}"><em>giây</em></label>
      <label class="f u"><span>Nghỉ</span><input data-c="cycle.off" type="number" min="0" value="${esc(st.cycle.off)}"><em>phút</em></label>
      <label class="f"><span>Từ giờ</span><input data-c="cycle.from" type="time" value="${esc(st.cycle.from)}"></label>
      <label class="f"><span>Đến giờ</span><input data-c="cycle.to" type="time" value="${esc(st.cycle.to)}"></label></div></div>`;
  } else {
    while (st.progs.length < t.prog) st.progs.push({ days: [], starts: [''], run: {} });
    st.progs.slice(0, t.prog).forEach((p, i) => {
      const zs = zonesUsed();
      const used = p.days.length && p.starts.some(x => tmin(x) != null) && Object.values(p.run).some(v => +v > 0);
      progH += `<details class="prog-card"${used || i === 0 ? ' open' : ''}><summary style="cursor:pointer;font-weight:700;min-height:32px">Chương trình ${PN[i]}${used ? ` · ${p.days.map(k => DAYS[k]).join(' ')} · ${p.starts.filter(x => tmin(x) != null).join(', ')}` : ' · chưa dùng'}</summary>
        <div class="days" role="group" aria-label="Ngày tưới">${DAYS.map((d, k) => `<label><input type="checkbox" data-pd="${i}:${k}"${p.days.includes(k) ? ' checked' : ''}>${d}</label>`).join('')}</div>
        <h3>Giờ bắt đầu (tối đa ${t.starts})</h3><div class="g">${p.starts.slice(0, t.starts).map((s, k) => `<label class="f"><span>Lần ${k + 1}</span><input type="time" data-ps="${i}:${k}" value="${esc(s)}"></label>`).join('')}</div>
        ${p.starts.length < t.starts ? `<div class="btns"><button type="button" data-cc="addStart:${i}">Thêm giờ bắt đầu</button></div>` : ''}
        <h3>Thời gian chạy từng khu (bước ${t.step} phút)</h3><div class="g">${zs.map(z => `<label class="f u"><span>${esc(z.name)}${z.sug ? ` · gợi ý ${fm(z.sug, 0)}′` : ''}</span><input type="number" min="0" step="${t.step}" data-pr="${i}:${esc(z.id)}" value="${esc(p.run[z.id] == null ? '' : p.run[z.id])}" placeholder="0"><em>phút</em></label>`).join('')}</div>
        ${zs.some(z => z.sug) ? `<div class="btns"><button type="button" data-cc="sug:${i}">Điền thời gian gợi ý (chia đều số lần bắt đầu)</button></div>` : ''}</details>`;
    });
  }
  const w = compat();
  root.innerHTML = `<div class="ctl-grid">
    <div>
      <label class="f" style="margin-bottom:12px"><span>Bộ hẹn giờ</span><select id="ctlModel">${timerOpts()}</select></label>
      ${info.timers.length > 1 ? `<label class="f" style="margin-bottom:12px"><span>Bộ trên mặt bằng (${info.timers.length} bộ)</span><select id="ctlTm">${info.timers.map(x => `<option value="${esc(x.id)}"${x.id === st.tmId ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      <label class="c"><input type="checkbox" id="ctlFollow"${st.follow ? ' checked' : ''}> Lấy theo bộ hẹn giờ đặt trên mặt bằng</label>
      <div class="dev" style="margin-top:10px">
        <div class="brandname"><span>${esc(t.brand.toUpperCase())}</span><span>${t.wifi ? 'Wi-Fi' : esc(t.power)}</span></div>
        <div class="lcd" id="lcd" aria-live="polite"></div>
        <div class="keys">
          <button type="button" data-cc="run" class="go" id="ctlRun">▶ Chạy</button>
          <button type="button" data-cc="speed" id="ctlSpeed">×${Sim.speed}</button>
          <button type="button" data-cc="now">Giờ thật</button>
          <button type="button" data-cc="next">Tới lần tưới</button>
          <select id="ctlManZ" aria-label="Khu tưới tay" style="grid-column:span 2;min-height:46px;background:#3d4d58;color:#fff;border:0">${zonesUsed().map(z => `<option value="${esc(z.id)}">Tưới tay ${esc(z.name)}</option>`).join('')}</select>
          <button type="button" data-cc="manual" class="go">5 phút</button>
          <button type="button" data-cc="stop" class="stop">Dừng</button>
          ${t.rain || t.wifi ? `<button type="button" data-cc="rain" aria-pressed="${st.raining}" style="grid-column:span 2">${st.raining ? '☂ Đang mưa' : '☀ Trời khô'}</button><button type="button" data-cc="delay" style="grid-column:span 2">Hoãn mưa: ${st.rainDelay ? st.rainDelay + ' ngày' : 'tắt'}</button>` : ''}
        </div>
        <div class="zl" id="zl">${zonesUsed().map(z => `<span data-z="${esc(z.id)}">${esc(z.name)}</span>`).join('')}<span data-z="pump">Bơm</span></div>
      </div>
      ${t.seasonal ? `<label class="f u" style="margin-top:12px"><span>Điều chỉnh theo mùa (mùa khô 120%, mùa mưa 60%)</span><input type="number" id="ctlSeason" min="0" max="200" step="10" value="${st.seasonal}"><em>%</em></label>` : ''}
      <p class="hint" style="margin-top:10px">${esc(t.feat.join(' · '))}. Nguồn ${esc(t.power)}, ngõ ra van ${esc(t.valve)}.</p>${t.note ? `<p class="hint lnote">${esc(t.src || 'Ghi chú')}: ${esc(t.note)}</p>` : ''}
      ${w.length ? `<ul class="warn sm" style="margin-top:12px">${w.map(([l, x]) => `<li><b class="${{ bad: 'ba', warn: 'wa', info: 'ok' }[l]}">${{ bad: 'Lỗi', warn: 'Lưu ý', info: 'Tin' }[l]}</b><span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
    </div>
    <div>
      <section style="margin-bottom:16px"><h2 class="sec">Lịch tuần</h2><p class="sub" id="wkSub"></p><div class="week" id="wk"></div></section>
      <div class="big" id="ctlTot" style="margin-bottom:22px"></div>
      <h2 class="sec">Chương trình</h2><p class="sub">${t.cycle ? 'Timer chu kỳ: bật vài giây, nghỉ vài phút trong khung giờ.' : `Các giờ bắt đầu chạy lần lượt từng khu theo số phút đã đặt; chương trình trùng giờ sẽ xếp hàng chờ.`}</p>
      ${progH}
      <section style="margin-top:22px"><h2 class="sec">Nhật ký mô phỏng</h2><div class="log" id="ctlLog"></div></section>
    </div></div>`;
  renderWeek(); tick(Sim.t, 0);
}
function renderWeek() {
  const el = $('#wk'); if (!el) return;
  let h = '<div></div>' + DAYS.map(d => `<div class="h">${d}</div>`).join('');
  h += `<div class="ax">${[0, 6, 12, 18, 24].map(x => `<span style="top:${x / 24 * 100}%">${x}h</span>`).join('')}</div>`;
  for (let d = 0; d < 7; d++) {
    h += `<div class="cell">${EV.filter(e => Math.floor(e.t0 / 86400) === d).map(e => { const z = zonesUsed().findIndex(x => x.id === e.z); const a = (e.t0 % 86400) / 86400 * 100, b = Math.max(0.8, (e.t1 - e.t0) / 86400 * 100); return `<i class="ev" style="top:${a}%;height:${b}%;background:${ZC[z % ZC.length]}" title="${esc('Khu ' + e.z)} ${Sim.hhmm(e.t0)}–${Sim.hhmm(e.t1)}"></i>`; }).join('')}<i class="ev" id="now${d}" style="height:2px;background:var(--bad);display:none"></i></div>`;
  }
  el.innerHTML = h;
  // tổng
  let L = 0, kWh = 0, min = 0;
  const zs = zonesUsed();
  for (const e of EV) { const z = zs.find(x => x.id === e.z); if (!z) continue; const hrs = (e.t1 - e.t0) / 3600; L += z.Q * hrs; kWh += z.W / 1000 * hrs; min += hrs * 60; }
  const starts = EV.length;
  $('#wkSub').textContent = EV.length ? `${starts} lần mở van mỗi tuần, tổng ${fm(min, 0)} phút chạy. Mỗi màu là một khu; vạch đỏ là giờ mô phỏng.` : 'Chưa có lịch: chọn ngày, giờ bắt đầu và số phút cho từng khu.';
  const c = { elec: 3000, water: info.src && info.src.src === 'tap' ? 12000 : 0 };
  $('#ctlTot').innerHTML = `<div><b>${fm(L, 0)} L</b><span>nước mỗi tuần</span></div><div><b>${fm(L * 30 / 7 / 1000, 2)} m³</b><span>mỗi tháng</span></div><div><b>${fm(kWh * 30 / 7, 1)} kWh</b><span>điện bơm mỗi tháng</span></div><div><b class="acc">${fm((kWh * c.elec + L / 1000 * c.water) * 30 / 7, 0)} đ</b><span>chi phí mỗi tháng (tham khảo)</span></div>`;
}
function lcdText(t, a) {
  const tt = T();
  const head = `<b>${Sim.dayName(t)} ${Sim.hhmmss(t)}</b>`;
  if (a) { const left = Math.max(0, a.t1 - (a.t1 > 604800 && t < a.t0 ? t + 604800 : t)); return `${head}${a.p === 'tay' ? 'TƯỚI TAY' : 'CT ' + a.p} · KHU ${a.z} ĐANG TƯỚI\ncòn ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}${info.pump ? ' · BƠM BẬT' : ''}`; }
  if (st.rainDelay > 0) return `${head}HOÃN DO MƯA ${st.rainDelay} NGÀY`;
  if (st.raining && st.sensor && (tt.rain || tt.wifi)) return `${head}CẢM BIẾN MƯA: TẠM NGỪNG`;
  const n = nextAfter(t);
  return `${head}${n ? `Lần tới: ${Sim.dayName(n.e.t0)} ${Sim.hhmm(n.e.t0)}\nKhu ${n.e.z} · ${Math.round((n.e.t1 - n.e.t0) / 60)} phút` : 'CHƯA CÀI LỊCH'}${tt.seasonal && st.seasonal !== 100 ? ` · mùa ${st.seasonal}%` : ''}`;
}
function tick(t) {
  const a = activeAt(t);
  const lcd = $('#lcd'); if (lcd) lcd.innerHTML = lcdText(t, a);
  document.querySelectorAll('#zl span').forEach(s => s.classList.toggle('on', a ? (s.dataset.z === String(a.z) || (s.dataset.z === 'pump' && !!info.pump)) : false));
  const d = Math.floor(t / 86400);
  for (let k = 0; k < 7; k++) { const el = document.getElementById('now' + k); if (el) { el.style.display = k === d ? 'block' : 'none'; el.style.top = (t % 86400) / 864 + '%'; } }
  const z = a ? String(a.z) : null;
  if (z !== lastZone) {
    const how = a ? (a.p === 'tay' ? 'tưới tay' : 'chương trình ' + a.p) : '';
    if (lastZone && z) addLog(t, `Đóng van khu ${lastZone}, mở van khu ${z} (${how})`);
    else if (lastZone) addLog(t, `Đóng van khu ${lastZone}${info.pump ? ', tắt bơm' : ''}`);
    else if (z) addLog(t, `${info.pump ? 'Bật bơm, ' : ''}mở van khu ${z} (${how})`);
    lastZone = z;
    document.dispatchEvent(new CustomEvent('ctl:zone', { detail: z }));
  }
}
function addLog(t, s) { log.push(`${Sim.dayName(t)} ${Sim.hhmmss(t)}  ${s}`); if (log.length > 200) log.shift(); const el = $('#ctlLog'); if (el) { el.textContent = log.join('\n'); el.scrollTop = 1e9; } }
let tSave = 0;
const save = () => { clearTimeout(tSave); tSave = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }, 300); };

window.addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} });
root.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'ctlModel') { st.model = el.value; st.follow = false; save(); render(); return; }
  if (el.id === 'ctlTm') { st.tmId = el.value; st.follow = true; save(); readPlan(); EV = schedule(); render(); return; }
  if (el.id === 'ctlFollow') { st.follow = el.checked; save(); render(); return; }
  if (el.id === 'ctlSeason') { st.seasonal = Math.max(0, +el.value || 0); save(); EV = schedule(); renderWeek(); return; }
  if (el.dataset.pd) { const [i, k] = el.dataset.pd.split(':').map(Number), p = st.progs[i]; p.days = el.checked ? [...new Set([...p.days, k])].sort() : p.days.filter(x => x !== k); }
  else if (el.dataset.ps) { const [i, k] = el.dataset.ps.split(':').map(Number); st.progs[i].starts[k] = el.value; }
  else if (el.dataset.pr) { const [i, z] = el.dataset.pr.split(':'); st.progs[+i].run[z] = el.value === '' ? null : Math.max(0, +el.value); }
  else if (el.dataset.c) { const k = el.dataset.c.split('.')[1]; st.cycle[k] = el.type === 'number' ? +el.value : el.value; }
  else return;
  save(); EV = schedule(); renderWeek(); tick(Sim.t);
});
root.addEventListener('click', e => {
  const b = e.target.closest('[data-cc]'); if (!b) return;
  const [c, arg] = b.dataset.cc.split(':');
  if (c === 'run') { Sim.running = !Sim.running; b.textContent = Sim.running ? '❚❚ Tạm dừng' : '▶ Chạy'; document.dispatchEvent(new CustomEvent('sim:state')); }
  if (c === 'speed') { const L = [1, 60, 600, 3600]; Sim.speed = L[(L.indexOf(Sim.speed) + 1) % L.length]; b.textContent = '×' + Sim.speed; document.dispatchEvent(new CustomEvent('sim:state')); }
  if (c === 'now') { const d = new Date(); Sim.set(((d.getDay() + 6) % 7) * 86400 + d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()); }
  if (c === 'next') { const n = nextAfter(Sim.t); if (n) Sim.set(n.e.t0 - 5); }
  if (c === 'manual') { const z = $('#ctlManZ').value; manual = { z, t0: Sim.t, t1: Sim.t + 300 }; addLog(Sim.t, `Tưới tay khu ${z} 5 phút`); tick(Sim.t); }
  // Dừng: chặn lịch tới hết lượt đang chạy
  if (c === 'stop') { manual = null; const a = activeAt(Sim.t); if (a) manual = { z: null, t0: Sim.t, t1: a.t1 }; tick(Sim.t); addLog(Sim.t, 'Dừng tưới'); }
  if (c === 'rain') { st.raining = !st.raining; save(); render(); }
  if (c === 'delay') { st.rainDelay = [0, 1, 2, 3][([0, 1, 2, 3].indexOf(st.rainDelay) + 1) % 4]; save(); render(); }
  if (c === 'addStart') { st.progs[+arg].starts.push(''); save(); render(); }
  if (c === 'sug') { const p = st.progs[+arg], n = Math.max(1, p.starts.filter(s => tmin(s) != null).length); for (const z of zonesUsed()) if (z.sug) p.run[z.id] = roundStep(z.sug / n); save(); render(); }
});
Sim.on(t => { if (visible || window.TuoiCtl.listeners) tick(t); });
let visible = false;
document.addEventListener('tab:show', e => { visible = e.detail === 'hen-gio'; if (visible) render(); });
document.addEventListener('plan:calc', () => { if (visible) render(); });
document.addEventListener('lib:change', () => { if (visible) render(); });
window.TuoiCtl = {
  listeners: 0,
  ensure() { if (!info) { readPlan(); EV = schedule(); } },
  activeZone(t) { this.ensure(); const a = activeAt(t == null ? Sim.t : t); return a && a.z != null ? String(a.z) : null; },
  get model() { return T(); },
  get events() { this.ensure(); return EV; },
  refresh() { readPlan(); EV = schedule(); },
  setModel(k) { st.model = k; st.follow = false; save(); },
  get state() { return st; },
  load(s0) { if (!s0 || !s0.progs) return false; st = JSON.parse(JSON.stringify(s0)); save(); readPlan(); EV = schedule(); try { render(); } catch (e) {} return true; }
};
}
