/* Thẻ "Mô phỏng 3D": dựng mặt bằng thành không gian 3D, hạt nước theo kiểu béc, bản đồ lượng nước đã tưới */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, Sim = window.TuoiSim, PL = window.TuoiPlants, SH = window.TuoiShape;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const box = $('#v3'), msg = $('#v3msg');
const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let T = null, loading = null, visible = false;
let renderer, scene, camera, world, water, hud, prog, leg, sun;
const cam = { th: -0.9, ph: 0.95, r: 14, tgt: [0, 0, 0] };
const ui = { mode: 'all', play: true, speed: 60, place: '', plant: 'potM' };
let selObj = [];
let plan = null, G = null, cache = new Map(), cur = null, heats = [], emState = [], floorY = 0, built = '', camInit = false, plantObj = new Map(), plantL = new Map(), pick = [];
let simT = 0, lastTs = 0, lastHeat = 0;

function load() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (loading) return loading;
  loading = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = SRC; s.async = true;
    s.onload = () => window.THREE ? res(window.THREE) : rej(new Error('no THREE'));
    s.onerror = () => rej(new Error('load'));
    document.head.appendChild(s);
  });
  return loading;
}

/* ---------- Khởi tạo ---------- */
let persp = null, ortho = null, sky = null, clipP = null, ov = null, lab = null;
function makeSky() {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(0x2f6fbf) }, mid: { value: new T.Color(0x9cc7ea) }, hor: { value: new T.Color(0xe6eef2) }, gnd: { value: new T.Color(0xc9d2c4) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, hor, gnd; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mix(hor, mid, smoothstep(0.0, 0.2, h)), top, smoothstep(0.2, 0.95, h)) : mix(hor, gnd, smoothstep(0.0, -0.06, h)); gl_FragColor = vec4(c, 1.0); }'
  });
  const s = new T.Mesh(new T.SphereGeometry(350, 32, 16), m); s.renderOrder = -10; s.frustumCulled = false; s.userData.sky = 1; return s;
}
function init() {
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.localClippingEnabled = true; renderer.physicallyCorrectLights = false;
  box.appendChild(renderer.domElement);
  scene = new T.Scene();
  sky = makeSky(); scene.add(sky);
  scene.fog = new T.Fog(new T.Color(0xe6eef2).convertSRGBToLinear(), 45, 240);
  // ánh sáng môi trường từ bầu trời: vật liệu có phản xạ, bóng mềm, màu tự nhiên
  try { const pm = new T.PMREMGenerator(renderer), es = new T.Scene(); es.add(makeSky()); scene.environment = pm.fromScene(es, 0.04).texture; pm.dispose(); } catch (e) { console.warn(e); }
  persp = new T.PerspectiveCamera(45, 1, 0.05, 900); camera = persp;
  ortho = new T.OrthographicCamera(-5, 5, 5, -5, -400, 1200);
  scene.add(new T.HemisphereLight(0xdcecff, 0x58663f, 0.35));
  sun = new T.DirectionalLight(0xfff0d6, 2.1); sun.position.set(8, 18, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; scene.add(sun); scene.add(sun.target);
  clipP = [new T.Plane(new T.Vector3(0, -1, 0), 1e5)];
  ov = new T.Group(); ov.renderOrder = 999; scene.add(ov);
  hud = document.createElement('div'); hud.className = 'hud'; box.appendChild(hud);
  prog = document.createElement('div'); prog.className = 'prog'; box.appendChild(prog);
  leg = document.createElement('div'); leg.className = 'v3leg'; leg.innerHTML = `Lượng nước đã tưới<div class="gr"></div><div style="display:flex;justify-content:space-between"><span>0</span><span>5</span><span>10+ mm</span></div>`; box.appendChild(leg);
  lab = document.createElement('div'); lab.className = 'v3lab'; box.appendChild(lab);
  edUI();
  controls();
  hud.addEventListener('click', onHud); hud.addEventListener('change', onHud);
  new ResizeObserver(size).observe(box); size();
  requestAnimationFrame(frame);
}
function size() {
  if (!renderer) return;
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  persp.aspect = w / h; persp.updateProjectionMatrix();
}

/* ---------- Thiết kế trực tiếp trong 3D: công cụ kiểu SketchUp / Revit ---------- */
const TOOLS = [
  ['sel', 'Chọn', 'V', 'Nhấp để chọn (Shift: chọn thêm) · kéo đối tượng để dời · kéo mũi tên để dời theo trục · kéo nền để xoay cảnh'],
  ['move', 'Dời / sao chép', 'M', 'Kéo đối tượng hoặc mũi tên trục X·Y·Z · giữ Ctrl khi thả để sao chép · thả xong gõ số + Enter để dời đúng khoảng'],
  ['rot', 'Xoay', 'Q', 'Kéo vòng tròn vàng quanh đối tượng; bước 5° (Shift: 15°)'],
  ['lift', 'Nâng / hạ', 'U', 'Kéo lên xuống để đổi cao độ; PageUp / PageDown nâng hạ 5 cm'],
  ['pipe', 'Vẽ ống', 'P', 'Nhấp từng điểm · bắt điểm vào đầu ống, thân ống, thiết bị · ↑/↓ nâng hạ ống đứng · gõ chiều dài + Enter · Enter hoặc nhấp đúp để kết thúc · Esc hủy'],
  ['em', 'Đặt béc', 'E', 'Nhấp lên ống để gắn béc vào ống, hoặc lên nền / chậu'],
  ['plant', 'Đặt cây / chậu', 'C', 'Nhấp lên nền, sàn, vùng tưới để đặt cây theo cỡ chậu đã chọn'],
  ['meas', 'Đo', 'K', 'Nhấp hai điểm để đo khoảng cách thật (bắt điểm ống, béc, thiết bị) · Esc xóa số đo'],
  ['orbit', 'Xoay cảnh', 'O', 'Kéo chuột trái để xoay quanh, chuột phải để dời, cuộn để phóng tại con trỏ']
];
const ICO = {
  sel: '<path d="M5 3l12 8-5 1.2 3 6-2.2 1-3-6L5 17z"/>',
  move: '<path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3" fill="none"/>',
  rot: '<path d="M19 12a7 7 0 1 1-2.1-5M19 3v4h-4" fill="none"/>',
  lift: '<path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5" fill="none"/>',
  pipe: '<path d="M3 18h6V8h12" fill="none" stroke-width="3"/><circle cx="9" cy="18" r="2"/><circle cx="9" cy="8" r="2"/>',
  em: '<path d="M12 21v-7M8 21h8M12 14l-6-8M12 14l6-8M12 14V4" fill="none"/>',
  plant: '<path d="M7 14h10l-1.5 7h-7z"/><path d="M12 14c0-5 3-8 7-9-1 4-3 7-7 9zM12 14c0-4-2-6-6-7 0 3 2 6 6 7z"/>',
  meas: '<path d="M3 16l13-13 5 5-13 13zM7 12l2 2M10 9l2 2M13 6l2 2" fill="none"/>',
  orbit: '<ellipse cx="12" cy="12" rx="9" ry="4" fill="none"/><path d="M12 3v18" fill="none"/><circle cx="12" cy="12" r="2"/>'
};
const ed = { tool: 'sel', grid: 0.05, snap: true, ph: 0.02, lift: 0, draw: null, vcb: '', meas: [], mA: null, drag: null, last: null, cut: false, cutH: 1.5, ortho: false, snapHit: null, hoverObj: null, cursor: null };
let t3bar, t3opt, t3view, t3st, giz = null, gizKind = '', hoverBox = null, rubber = null, marker = null;
const isEdit = () => ed.tool === 'sel' || ed.tool === 'move' || ed.tool === 'rot' || ed.tool === 'lift';
const svgI = k => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`;
function edUI() {
  t3bar = document.createElement('div'); t3bar.className = 't3bar'; t3bar.setAttribute('role', 'toolbar'); t3bar.setAttribute('aria-label', 'Công cụ thiết kế 3D');
  t3bar.innerHTML = TOOLS.map(([k, n, key], i) => `${i === 4 || i === 7 ? '<i></i>' : ''}<button type="button" data-t3="${k}" title="${n} (${key})" aria-label="${n}">${svgI(k)}</button>`).join('') +
    `<i></i><button type="button" data-t3a="dup" title="Nhân bản (Ctrl+D)" aria-label="Nhân bản"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg></button><button type="button" data-t3a="del" title="Xóa (Delete)" aria-label="Xóa"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>`;
  t3opt = document.createElement('div'); t3opt.className = 't3opt';
  t3view = document.createElement('div'); t3view.className = 't3view';
  t3view.innerHTML = `<button type="button" data-t3v="top" title="Mặt bằng (nhìn từ trên)">Trên</button><button type="button" data-t3v="front" title="Mặt đứng trước">Trước</button><button type="button" data-t3v="right" title="Mặt đứng bên phải">Phải</button><button type="button" data-t3v="iso" title="Phối cảnh 3D">3D</button><button type="button" data-t3v="fit" title="Vừa khung (F)">Vừa</button><button type="button" data-t3v="ortho" title="Song song (không phối cảnh) / phối cảnh">Song song</button><button type="button" data-t3v="cut" title="Mặt cắt ngang: ẩn phần phía trên cao độ đã chọn">Cắt</button><input type="range" data-t3v="cutH" min="0" max="20" step="0.1" value="1.5" aria-label="Cao độ mặt cắt" hidden><span class="cutv" hidden></span>`;
  t3st = document.createElement('div'); t3st.className = 't3st';
  box.append(t3bar, t3opt, t3view, t3st);
  t3bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t3) setT3(b.dataset.t3); else act(b.dataset.t3a); });
  t3view.addEventListener('click', e => { const b = e.target.closest('button'); if (b) viewCmd(b.dataset.t3v); });
  t3view.addEventListener('input', e => { if (e.target.dataset.t3v === 'cutH') { ed.cutH = +e.target.value; cutApply(); } });
  t3opt.addEventListener('change', optChange); t3opt.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t3a) act(b.dataset.t3a); });
  box.addEventListener('pointerenter', () => { ed.in = true; }); box.addEventListener('pointermove', () => { ed.in = true; }, { passive: true }); box.addEventListener('pointerleave', () => { ed.in = false; });
  document.addEventListener('keydown', onKey, true);
  // giữ cảnh mới nhất khi thả chuột vào ô điều khiển
  for (const el of [t3bar, t3opt, t3view]) el.addEventListener('pointerdown', e => e.stopPropagation());
  setT3('sel');
}
function setT3(k) {
  if (ed.draw && k !== 'pipe') cancelDraw(); if (k !== 'meas') ed.meas = [];
  ed.tool = k; ed.mA = null; ed.vcb = ''; ed.lift = 0;
  t3bar.querySelectorAll('[data-t3]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t3 === k));
  if (renderer) renderer.domElement.style.cursor = k === 'orbit' ? 'grab' : isEdit() ? 'default' : 'crosshair';
  optRender(); gizmoPlace(); overlay(); status();
}
function optRender() {
  const P = window.TuoiPlan, o = P ? P.opt : {}, t = ed.tool;
  const grid = `<label>Bước bắt<select data-o="grid">${[[0, 'Tắt'], [0.01, '1 cm'], [0.05, '5 cm'], [0.1, '10 cm'], [0.25, '25 cm'], [0.5, '50 cm']].map(([v, n]) => `<option value="${v}"${(ed.snap ? ed.grid : 0) === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
  let h = `<b>${TOOLS.find(x => x[0] === t)[1]}</b>`;
  if (t === 'pipe') h += `<label>Loại ống<select data-o="pipe">${Object.entries(C.PIPES).map(([k, p]) => `<option value="${k}"${k === o.pipe ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><label>Cách mặt<input type="number" data-o="ph" step="0.01" min="0" value="${ed.ph}"> m</label>${grid}`;
  else if (t === 'em') { const cats = [...new Set(Object.values(C.EMITTERS).map(e => e.cat || 'Khác'))]; h += `<label>Béc<select data-o="em">${cats.map(c => `<optgroup label="${esc(c)}">${Object.entries(C.EMITTERS).filter(([, e]) => (e.cat || 'Khác') === c).map(([k, e]) => `<option value="${k}"${k === o.em ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`; }
  else if (t === 'plant') h += `<label>Cây<select data-o="plant">${PL.GROUPS.map(g => `<optgroup label="${esc(g)}">${Object.values(PL.PLANTS).filter(p => p.group === g).map(p => `<option value="${p.key}"${p.key === o.plant ? ' selected' : ''}>${esc(p.name.split(/[(]/)[0].trim())}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Chậu<select data-o="pd"><option value="0">Theo loại cây</option>${[15, 20, 25, 30, 40, 50, 60, 80, 100].map(v => `<option value="${v}"${+o.pd === v ? ' selected' : ''}>Ø${v} cm</option>`).join('')}</select></label><label class="ck"><input type="checkbox" data-o="pzone"${o.pzone ? ' checked' : ''}> Thành vùng tưới</label>`;
  else if (t === 'meas') h += `<button type="button" data-t3a="mclr">Xóa số đo</button>`;
  else if (t === 'rot') h += `<button type="button" data-t3a="r-90">⟲ 90°</button><button type="button" data-t3a="r90">⟳ 90°</button><button type="button" data-t3a="r15">⟳ 15°</button>`;
  else if (t !== 'orbit') h += grid + `<span class="mut">Mũi tên: dời 5 cm · Shift: 50 cm</span>`;
  t3opt.innerHTML = h;
}
function optChange(e) {
  const P = window.TuoiPlan, k = e.target.dataset.o, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (!k || !P) return;
  if (k === 'grid') { ed.snap = +v > 0; if (+v > 0) ed.grid = +v; }
  else if (k === 'ph') ed.ph = Math.max(0, +v || 0);
  else if (k === 'pd') P.opt.pd = +v;
  else P.opt[k] = v;
}
const P_ = () => window.TuoiPlan;
const to3 = p => new T.Vector3(p[0], +p[2] || 0, p[1]);
const R3 = v => +(+v).toFixed(3);
function scr(v) { const r = renderer.domElement, q = v.clone().project(camera); return [(q.x + 1) / 2 * r.clientWidth, (1 - q.y) / 2 * r.clientHeight, q.z]; }
function mxy(e) { const r = renderer.domElement.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
// điểm bắt: đầu/đỉnh ống, thiết bị, béc, tâm cây; thân ống (chiếu vuông góc trên màn hình)
function snapCands() {
  const out = [], segs = [];
  for (const p of plan.pipes) { p.pts.forEach((v, i) => out.push({ p: [v[0], v[1], +v[2] || 0], kind: i === 0 || i === p.pts.length - 1 ? 'Đầu ống' : 'Đỉnh ống', pid: p.id })); for (let i = 0; i + 1 < p.pts.length; i++) segs.push({ a: p.pts[i], b: p.pts[i + 1], pid: p.id }); }
  for (const it of plan.items) out.push({ p: [it.x, it.y, +it.z || 0], kind: it.kind === 'emitter' ? 'Béc' : 'Thiết bị' });
  for (const c of plan.plants || []) out.push({ p: [c.x, c.y, +c.z || 0], kind: 'Tâm cây' });
  if (ed.draw) ed.draw.pts.forEach((v, i) => i < ed.draw.pts.length - 1 && out.push({ p: v, kind: 'Điểm đang vẽ' }));
  return { out, segs };
}
function surfAt(e) {
  const hits = ray(e).intersectObjects(pick, false);
  if (hits.length) { const q = hits[0].point; return { p: [q.x, q.z, q.y], kind: hits[0].object.userData.deck != null ? 'Mặt sàn / nền' : 'Mặt', deck: +hits[0].object.userData.deck || 0 }; }
  const q = rayPlane(e, floorY); return q ? { p: [q.x, q.z, floorY], kind: 'Nền', deck: floorY } : null;
}
function snapAt(e, o) {
  o = o || {}; const m = mxy(e), from = o.from;
  let best = null, bd = 14;
  if (!e.altKey) {
    const { out, segs } = snapCands();
    for (const c of out) { const s = scr(to3(c.p)); if (s[2] > 1) continue; const d = Math.hypot(s[0] - m[0], s[1] - m[1]); if (d < bd) { bd = d; best = Object.assign({ pri: 1 }, c); } }
    if (!best && o.segs !== false) { let sd = 10; for (const g of segs) {
      const a = scr(to3(g.a)), b = scr(to3(g.b)); if (a[2] > 1 || b[2] > 1) continue;
      const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy; if (L2 < 4) continue;
      const t = Math.max(0, Math.min(1, ((m[0] - a[0]) * vx + (m[1] - a[1]) * vy) / L2)), d = Math.hypot(a[0] + vx * t - m[0], a[1] + vy * t - m[1]);
      if (d < sd && t > 0.02 && t < 0.98) { sd = d; const A = g.a, B = g.b; best = { p: [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, (+A[2] || 0) + ((+B[2] || 0) - (+A[2] || 0)) * t], kind: 'Trên thân ống', pid: g.pid, seg: 1 }; }
    } }
  }
  if (best) { best.p = best.p.map(R3); return best; }
  // không bắt được điểm: mặt phẳng ngang qua điểm trước (đang vẽ), hoặc bề mặt dưới con trỏ
  let r;
  if (from) { const y = (+from[2] || 0) + (o.lift || 0), q = rayPlane(e, y); if (!q) return null; r = { p: [q.x, q.z, y], kind: '' }; }
  else { r = surfAt(e); if (!r) return null; if (o.up) r.p[2] += o.up; }
  if (from) {
    const dx = r.p[0] - from[0], dy = r.p[1] - from[1], a = Math.abs(Math.atan2(dy, dx)) * 180 / Math.PI;
    if ((a < 6 || a > 174) && !e.altKey) { r.p[1] = from[1]; r.axis = 'x'; r.kind = 'Theo trục X'; }
    else if (Math.abs(a - 90) < 6 && !e.altKey) { r.p[0] = from[0]; r.axis = 'y'; r.kind = 'Theo trục Y'; }
  }
  if (ed.snap && !e.altKey) { const g = ed.grid; if (r.axis !== 'y') r.p[0] = from && r.axis === 'x' ? from[0] + Math.round((r.p[0] - from[0]) / g) * g : Math.round(r.p[0] / g) * g; if (r.axis !== 'x') r.p[1] = from && r.axis === 'y' ? from[1] + Math.round((r.p[1] - from[1]) / g) * g : Math.round(r.p[1] / g) * g; if (!r.kind) r.kind = 'Lưới ' + Math.round(g * 100) + ' cm'; }
  r.p = r.p.map(R3); return r;
}
/* ----- lớp phủ: dấu bắt điểm, dây cao su, đường ống đang vẽ, số đo ----- */
const ovMat = c => new T.LineBasicMaterial({ color: c, depthTest: false, transparent: true });
// nét phủ dày cố định theo điểm ảnh (ống trụ không bị che)
function wpp(v) { const h = renderer.domElement.clientHeight || 600; return camera.isOrthographicCamera ? (camera.top - camera.bottom) / h : camera.position.distanceTo(v) * 2 * Math.tan(persp.fov * Math.PI / 360) / h; }
function tubeL(pts, c, px) {
  const g = new T.Group(), m = new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.95 });
  for (let i = 0; i + 1 < pts.length; i++) { const a = to3(pts[i]), b = to3(pts[i + 1]), r = wpp(a.clone().add(b).multiplyScalar(0.5)) * (px || 1.6); const o = cyl([a.x, a.y, a.z], [b.x, b.y, b.z], r, m); if (o) { o.renderOrder = 999; g.add(o); } }
  return g;
}
function line(pts, c, dash) {
  if (!dash) return tubeL(pts, c);
  const g = new T.BufferGeometry().setFromPoints(pts.map(to3)); const m = dash ? new T.LineDashedMaterial({ color: c, dashSize: 0.08, gapSize: 0.05, depthTest: false, transparent: true }) : ovMat(c);
  const l = new T.Line(g, m); if (dash) l.computeLineDistances(); l.renderOrder = 999; return l;
}
const SNAPC = { 'Đầu ống': 0x00c853, 'Đỉnh ống': 0x00c853, 'Béc': 0x00b8d4, 'Thiết bị': 0x00b8d4, 'Tâm cây': 0x2e7d32, 'Trên thân ống': 0xff1744, 'Điểm đang vẽ': 0xffab00 };
function overlay() {
  if (!ov) return;
  while (ov.children.length) { const o = ov.children.pop(); o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material && q.parent !== ov && q.material.dispose) q.material.dispose(); }); }
  lab.innerHTML = ''; ed.labs = [];
  const s = ed.snapHit;
  if (s && !isEdit() && ed.tool !== 'orbit') {
    const m = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: SNAPC[s.kind] || 0xffffff, depthTest: false, transparent: true, opacity: 0.95 }));
    m.position.copy(to3(s.p)); m.renderOrder = 1000; m.userData.px = 6; ov.add(m);
    if (s.p[2] > floorY + 0.03) ov.add(line([s.p, [s.p[0], s.p[1], floorY]], 0x8899aa, true));
  }
  const D = ed.draw;
  if (D && D.pts.length) {
    const L = D.pts.slice(); if (s) { const last = L[L.length - 1]; if (ed.lift && s) L.push([last[0], last[1], R3(last[2] + ed.lift)]); L.push(s.p); }
    ov.add(line(L, 0x1e88ff));
    if (s) { const a = L[L.length - 2], b = s.p; if (s.axis) ov.add(line([a, b], s.axis === 'x' ? 0xff1744 : 0x00c853)); const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); addLab([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], fm(d, 2) + ' m' + (ed.lift ? ` · ống đứng ${ed.lift > 0 ? '+' : ''}${fm(ed.lift, 2)}` : '')); }
  }
  const M = ed.meas.slice(); if (ed.tool === 'meas' && ed.mA && s) M.push([ed.mA, s.p]);
  for (const [a, b] of M) { ov.add(line([a, b], 0xffab00)); const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), dz = b[2] - a[2]; addLab([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], fm(d, 3) + ' m' + (Math.abs(dz) > 0.005 ? ` · Δz ${fm(dz, 2)}` : ''), 'm'); }
  if (ed.drag && ed.drag.moved) { const g = ed.drag; addLab(toP(g.c), g.kind === 'rot' ? fm(g.da, 0) + '°' : 'Δ ' + fm(Math.hypot(g.d.x, g.d.y, g.d.z), 3) + ' m', 'd'); }
  posLabs();
}
const toP = v => [v.x, v.z, v.y];
function addLab(p, t, c) { const d = document.createElement('span'); d.textContent = t; if (c) d.className = c; lab.appendChild(d); ed.labs.push({ d, v: to3(p) }); }
function posLabs() { for (const l of ed.labs || []) { const s = scr(l.v); l.d.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-140%)`; l.d.style.display = s[2] > 1 ? 'none' : ''; } }
function status() {
  if (!t3st) return;
  const T0 = TOOLS.find(x => x[0] === ed.tool), c = ed.cursor, s = ed.snapHit;
  t3st.innerHTML = `<span class="tip">${esc(T0[3])}</span>${c ? `<span>X ${fm(c[0], 2)} · Y ${fm(c[1], 2)} · Z ${fm(c[2], 2)}</span>` : ''}${s && s.kind ? `<span class="sn">${esc(s.kind)}</span>` : ''}${ed.lift ? `<span class="sn">Ống đứng ${fm(ed.lift, 2)} m</span>` : ''}${ed.vcb ? `<span class="vcb">${ed.tool === 'pipe' ? 'Chiều dài' : ed.tool === 'rot' ? 'Góc' : 'Khoảng dời'}: <b>${esc(ed.vcb)}</b>▏</span>` : ''}`;
}
/* ----- tay nắm (gizmo) dời theo trục và vòng xoay ----- */
function gizmoMake() {
  giz = new T.Group(); giz.renderOrder = 1000;
  const arrow = (col, ax) => {
    const g = new T.Group(), m = new T.MeshBasicMaterial({ color: col, depthTest: false, transparent: true });
    const sh = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.8, 8), m); sh.position.y = 0.4;
    const hd = new T.Mesh(new T.ConeGeometry(0.07, 0.22, 14), m); hd.position.y = 0.9;
    const hit = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.05, 6), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false })); hit.position.y = 0.55;
    g.add(sh, hd, hit); g.traverse(o => { o.userData.ax = ax; o.renderOrder = 1000; });
    if (ax === 'x') g.rotation.z = -Math.PI / 2; if (ax === 'y') g.rotation.x = Math.PI / 2;
    g.userData.grp = ax; giz.add(g);
  };
  arrow(0xe53935, 'x'); arrow(0x43a047, 'y'); arrow(0x1e63e9, 'z');
  const ring = new T.Group(), rm = new T.MeshBasicMaterial({ color: 0xffc400, depthTest: false, transparent: true });
  const t1 = new T.Mesh(new T.TorusGeometry(0.75, 0.022, 8, 64), rm), t2 = new T.Mesh(new T.TorusGeometry(0.75, 0.1, 6, 32), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
  ring.add(t1, t2); ring.rotation.x = Math.PI / 2; ring.traverse(o => { o.userData.ax = 'r'; o.renderOrder = 1000; }); ring.userData.grp = 'r'; giz.add(ring);
  const dot = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); dot.renderOrder = 1001; dot.userData.ax = 'free'; giz.add(dot);
  scene.add(giz);
}
function selObjs() { const P = P_(); const L = P && P.selList ? P.selList() : []; return selObj.filter(o => L.some(s => s.t === o.userData.sel.t && s.id === o.userData.sel.id)); }
function selBox() { const b = new T.Box3(); for (const o of selObjs()) b.expandByObject(o); return b; }
function gizmoPlace() {
  if (!T || !scene) return; if (!giz) gizmoMake();
  const objs = selObjs(), show = isEdit() && objs.length && !ed.drag;
  if (!show) { if (!ed.drag) giz.visible = false; return; }
  const b = selBox(); if (b.isEmpty()) { giz.visible = false; return; }
  const c = b.getCenter(new T.Vector3()); giz.position.set(c.x, ed.tool === 'rot' ? b.min.y + 0.02 : b.max.y + 0.02, c.z); giz.visible = true;
  for (const g of giz.children) { const k = g.userData.grp || g.userData.ax; g.visible = ed.tool === 'rot' ? k === 'r' : ed.tool === 'lift' ? k === 'z' : k !== 'r'; }
}
function gizScale() {
  if (!giz || !giz.visible) return;
  const s = camera.isOrthographicCamera ? (camera.top - camera.bottom) * 0.12 : camera.position.distanceTo(giz.position) * 0.12;
  giz.scale.setScalar(s);
  for (const o of ov.children) if (o.userData.px) { const k = camera.isOrthographicCamera ? (camera.top - camera.bottom) / renderer.domElement.clientHeight : camera.position.distanceTo(o.position) * 2 * Math.tan(camera.fov * Math.PI / 360) / renderer.domElement.clientHeight; o.scale.setScalar(k * o.userData.px); }
}
function gizHit(e) {
  if (!giz || !giz.visible) return null;
  const hits = ray(e).intersectObjects(giz.children, true).filter(h => { let o = h.object; while (o && o !== giz) { if (!o.visible) return false; o = o.parent; } return true; });
  return hits.length ? hits[0].object.userData.ax : null;
}
/* ----- kéo dời / nâng / xoay với xem trước trực tiếp ----- */
function dragStart(e, ax) {
  const objs = selObjs(); if (!objs.length) return false;
  const b = selBox(), c = b.getCenter(new T.Vector3()); c.y = b.min.y;
  const d = { kind: ax === 'r' ? 'rot' : 'move', ax, objs: objs.map(o => ({ o, p0: o.position.clone(), r0: o.rotation.y })), c, d: new T.Vector3(), da: 0, moved: false, x0: e.clientX, y0: e.clientY };
  if (ax === 'z') { const n = new T.Vector3().subVectors(camera.position, c); n.y = 0; if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize(); d.plane = new T.Plane().setFromNormalAndCoplanarPoint(n, c); }
  else d.plane = new T.Plane(new T.Vector3(0, 1, 0), -c.y);
  const h = new T.Vector3(); if (!ray(e).ray.intersectPlane(d.plane, h)) return false; d.h0 = h;
  d.a0 = Math.atan2(h.z - c.z, h.x - c.x);
  ed.drag = d; ed.vcb = ''; giz.visible = ax === 'r';
  return true;
}
function dragMove(e) {
  const d = ed.drag, h = new T.Vector3(); if (!ray(e).ray.intersectPlane(d.plane, h)) return;
  if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 3) d.moved = true; if (!d.moved) return;
  const g = ed.snap && !e.altKey ? ed.grid : 0.001, sn = v => Math.round(v / g) * g;
  if (d.kind === 'rot') {
    let a = (Math.atan2(h.z - d.c.z, h.x - d.c.x) - d.a0) * 180 / Math.PI; a = ((a + 540) % 360) - 180; const st = e.shiftKey ? 15 : 5; d.da = Math.round(a / st) * st;
    const th = -d.da * Math.PI / 180;
    for (const x of d.objs) { const v = x.p0.clone().sub(d.c); v.applyAxisAngle(new T.Vector3(0, 1, 0), th); x.o.position.copy(v.add(d.c)); x.o.rotation.y = x.r0 + th; }
  } else {
    const v = h.clone().sub(d.h0);
    if (d.ax === 'x') d.d.set(sn(v.x), 0, 0); else if (d.ax === 'y') d.d.set(0, 0, sn(v.z)); else if (d.ax === 'z') d.d.set(0, sn(v.y), 0);
    else { d.d.set(sn(v.x), 0, sn(v.z)); if (e.shiftKey) { if (Math.abs(d.d.x) > Math.abs(d.d.z)) d.d.z = 0; else d.d.x = 0; } }
    for (const x of d.objs) x.o.position.copy(x.p0).add(d.d);
  }
  ed.cursor = toP(h); overlay(); status();
}
function dragEnd(e) {
  const d = ed.drag; ed.drag = null; const P = P_();
  if (!d.moved) { for (const x of d.objs) { x.o.position.copy(x.p0); x.o.rotation.y = x.r0; } gizmoPlace(); return false; }
  const L = P.selList();
  if (d.kind === 'rot') { if (d.da) rotSel(d.da, toP(d.c)); else gizmoPlace(); }
  else {
    const dd = [R3(d.d.x), R3(d.d.z), R3(d.d.y)];
    if (Math.hypot(...dd) < 1e-4) { gizmoPlace(); return true; }
    P.snapshot();
    if (e.ctrlKey || e.metaKey) { const out = P.copyObjs(L, dd); P.setSel(out); P.commit(); P.toast(`Đã sao chép ${out.length} đối tượng, dời ${fm(Math.hypot(...dd), 2)} m`); ed.last = { list: out, dir: dd, len: Math.hypot(...dd) }; }
    else { const m = P.mover(L); m.apply(dd); P.commit(); P.toast(`Đã dời ${fm(Math.hypot(...dd), 2)} m${m.n ? ' · ống, béc nối đi theo' : ''} · gõ số + Enter để dời đúng khoảng`); ed.last = { list: L, dir: dd, len: Math.hypot(...dd) }; }
  }
  overlay(); return true;
}
// xoay các đối tượng chọn quanh tâm c (toạ độ mặt bằng) một góc a (độ, chiều mặt bằng)
function rotSel(a, c) {
  const P = P_(), L = P.selList(); if (!L.length) return;
  if (!c) { const b = selBox(); if (b.isEmpty()) return; const v = b.getCenter(new T.Vector3()); c = [v.x, v.z, v.y]; }
  const r = a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), rp = (x, y) => [R3(c[0] + (x - c[0]) * cs - (y - c[1]) * sn), R3(c[1] + (x - c[0]) * sn + (y - c[1]) * cs)];
  P.edit(() => {
    for (const s of L) {
      const o = P.find(s); if (!o) continue;
      if (s.t === 'pipe') o.pts = o.pts.map(v => rp(v[0], v[1]).concat([+v[2] || 0]));
      else if (o.x != null) { const q = rp(o.x, o.y); o.x = q[0]; o.y = q[1]; if (s.t === 'deco' || (s.t === 'item' && o.kind === 'emitter')) o.rot = (((+o.rot || 0) + a) % 360 + 360) % 360; }
    }
  });
  P.toast(`Đã xoay ${fm(a, 0)}°`);
}
function nudge(dx, dy, dz) { const P = P_(), L = P.selList(); if (!L.length) return; P.snapshot(); P.mover(L).apply([dx, dy, dz]); P.commit(); }
function act(k) {
  const P = P_(); if (!P) return; const L = P.selList();
  if (k === 'mclr') { ed.meas = []; ed.mA = null; overlay(); return; }
  if (/^r-?\d+$/.test(k)) { rotSel(+k.slice(1)); return; }
  if (!L.length) { P.toast('Chọn đối tượng trước (công cụ Chọn, phím V)'); return; }
  if (k === 'dup') { P.snapshot(); const out = P.copyObjs(L, [0.5, 0.5, 0]); P.setSel(out); P.commit(); P.toast(`Đã nhân bản ${out.length} đối tượng (lệch 0,5 m)`); }
  if (k === 'del') { P.edit(d => { for (const s of L) { const A = P.listOf(s.t); if (!A) continue; const i = A.findIndex(x => x.id === s.id); if (i >= 0) A.splice(i, 1); } }); P.select(null); P.toast(`Đã xóa ${L.length} đối tượng`); }
}
/* ----- vẽ ống trong 3D ----- */
function drawPoint(s) {
  if (!s) return;
  if (!ed.draw) { ed.draw = { pts: [s.p.slice()], start: s }; ed.lift = 0; overlay(); return; }
  const D = ed.draw, last = D.pts[D.pts.length - 1];
  if (Math.hypot(s.p[0] - last[0], s.p[1] - last[1]) < 1e-3 && Math.abs(s.p[2] - last[2] - ed.lift) < 1e-3 && !ed.lift) { drawFinish(); return; }
  if (ed.lift) { const z = R3(last[2] + ed.lift); D.pts.push([last[0], last[1], z]); if (!s.pri) s.p[2] = z; ed.lift = 0; }
  if (Math.hypot(s.p[0] - last[0], s.p[1] - last[1], s.p[2] - D.pts[D.pts.length - 1][2]) > 1e-3) D.pts.push(s.p.slice());
  if (s.pri && D.pts.length > 1) { drawFinish(); return; }   // nối vào ống / thiết bị có sẵn: kết thúc đoạn
  overlay();
}
function drawFinish() {
  const D = ed.draw, P = P_(); ed.draw = null; ed.lift = 0; ed.vcb = '';
  if (!D || D.pts.length < 2) { overlay(); status(); return; }
  P.snapshot(); const p = P.addPipe(D.pts, P.opt.pipe); P.commit();
  const L = D.pts.reduce((m, v, i) => i ? m + Math.hypot(v[0] - D.pts[i - 1][0], v[1] - D.pts[i - 1][1], v[2] - D.pts[i - 1][2]) : 0, 0);
  P.toast(`Đã vẽ ống ${C.PIPES[p.type] ? C.PIPES[p.type].name : ''} dài ${fm(L, 2)} m · nối tê tự động ở chỗ chạm ống khác`);
  overlay(); status();
}
function cancelDraw() { ed.draw = null; ed.lift = 0; ed.vcb = ''; overlay(); status(); }
function vcbApply() {
  const v = parseFloat(ed.vcb.replace(',', '.')); ed.vcb = ''; const P = P_();
  if (!isFinite(v)) { status(); return; }
  if (ed.tool === 'pipe' && ed.draw) {
    const D = ed.draw, last = D.pts[D.pts.length - 1], s = ed.snapHit;
    let dx = s ? s.p[0] - last[0] : 1, dy = s ? s.p[1] - last[1] : 0; const l = Math.hypot(dx, dy);
    if (ed.lift) { D.pts.push([last[0], last[1], R3(last[2] + Math.sign(ed.lift) * v)]); ed.lift = 0; }
    else { if (l < 1e-3) { dx = 1; dy = 0; } else { dx /= l; dy /= l; } if (ed.lift) { D.pts.push([last[0], last[1], R3(last[2] + ed.lift)]); ed.lift = 0; } const b = D.pts[D.pts.length - 1]; D.pts.push([R3(b[0] + dx * v), R3(b[1] + dy * v), b[2]]); }
    overlay(); status(); return;
  }
  if (ed.tool === 'rot' && P.selList().length) { rotSel(v); return; }
  if (ed.last && ed.last.len > 1e-4) {
    const k = (v - ed.last.len) / ed.last.len, dd = ed.last.dir.map(x => R3(x * k));
    P.snapshot(); P.mover(ed.last.list).apply(dd); P.commit(); P.toast(`Đã chỉnh khoảng dời = ${fm(v, 3)} m`);
    ed.last = { list: ed.last.list, dir: ed.last.dir.map(x => x * (v / ed.last.len)), len: v };
  }
  status();
}
function placeEm(s) {
  const P = P_(); if (!s) return;
  const it = s.seg || /ống/.test(s.kind) ? P.placeAt('emitter', [s.p[0], s.p[1], null], { kind: 'ống', z: s.p[2] }) : P.placeAt('emitter', [s.p[0], s.p[1], s.p[2]]);
  if (it) P.toast(`Đã đặt ${(C.EMITTERS[it.em] || {}).name || 'béc'} tại cao độ ${fm(it.z, 2)} m`);
}
function placePlant(s) {
  const P = P_(); if (!s) return;
  const c = P.placeAt('plant', [s.p[0], s.p[1], s.deck != null ? R3(s.deck) : s.p[2]]);
  if (c) P.toast(`Đã đặt ${PL.spec(c).name.split(/[(,–]/)[0].trim()}${c.pd ? ' chậu Ø' + c.pd : ''}${c.zone ? ' · thành vùng tưới' : ''}`);
}
function clickAt(e) {
  const P = P_(); if (!P) return;
  const t = ed.tool;
  if (t === 'pipe') { const s = snapAt(e, { from: ed.draw ? ed.draw.pts[ed.draw.pts.length - 1] : null, lift: ed.lift, up: ed.ph }); drawPoint(s); return; }
  if (t === 'em') { placeEm(snapAt(e, {})); return; }
  if (t === 'plant') { placePlant(snapAt(e, { segs: false })); return; }
  if (t === 'meas') { const s = snapAt(e, { from: ed.mA }); if (!s) return; if (!ed.mA) ed.mA = s.p; else { ed.meas.push([ed.mA, s.p]); ed.mA = null; } overlay(); return; }
  if (t === 'orbit') return;
  const h = hitAny(e);
  if (h) P.setSel([{ t: h.t, id: h.id }], e.shiftKey); else if (!e.shiftKey) P.select(null);
}
function hover(e) {
  const t = ed.tool;
  if (t === 'pipe' || t === 'em' || t === 'plant' || t === 'meas') {
    const from = t === 'pipe' && ed.draw ? ed.draw.pts[ed.draw.pts.length - 1] : t === 'meas' ? ed.mA : null;
    ed.snapHit = snapAt(e, { from, lift: t === 'pipe' ? ed.lift : 0, up: t === 'pipe' && !from ? ed.ph : 0, segs: t !== 'plant' });
    ed.cursor = ed.snapHit ? ed.snapHit.p : null; overlay();
  } else {
    ed.snapHit = null; const s = surfAt(e); ed.cursor = s ? s.p.map(R3) : null;
    const h = t === 'orbit' ? null : hitAny(e), g = isEdit() ? gizHit(e) : null, key = h ? h.t + h.id : '';
    renderer.domElement.style.cursor = g ? (g === 'r' ? 'alias' : 'move') : h ? (ed.tool === 'sel' ? 'pointer' : 'move') : t === 'orbit' ? 'grab' : 'default';
    if (key !== ed.hoverObj) { ed.hoverObj = key; if (hoverBox) { scene.remove(hoverBox); hoverBox = null; } if (h && !P_().isSel(h.t, h.id)) { const b = new T.Box3().setFromObject(h.obj); if (!b.isEmpty()) { hoverBox = new T.Box3Helper(b, 0x4fc3f7); hoverBox.material.depthTest = false; hoverBox.renderOrder = 998; scene.add(hoverBox); } } }
  }
  status();
}
function onKey(e) {
  if (!visible || !renderer) return;
  const tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'SELECT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable);
  if (typing || !(ed.in || ed.draw || ed.drag || box.matches(':hover'))) return;
  const k = e.key, P = P_(), ctrl = e.ctrlKey || e.metaKey, stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (ctrl && (k === 'z' || k === 'Z' || k === 'y')) { if (ed.draw) cancelDraw(); return; }   // để mặt bằng hoàn tác
  if (ctrl && (k === 'd' || k === 'D')) { stop(); act('dup'); return; }
  if (/^[0-9.,]$/.test(k) || (k === '-' && !ed.vcb)) { if (ed.tool === 'pipe' && ed.draw || ed.tool === 'rot' || ed.last && isEdit()) { stop(); ed.vcb += k; status(); } return; }
  if (k === 'Enter') { stop(); if (ed.vcb) vcbApply(); else if (ed.draw) drawFinish(); return; }
  if (k === 'Backspace') { stop(); if (ed.vcb) { ed.vcb = ed.vcb.slice(0, -1); status(); } else if (ed.draw) { ed.draw.pts.pop(); if (!ed.draw.pts.length) ed.draw = null; overlay(); } else act('del'); return; }
  if (k === 'Delete') { stop(); act('del'); return; }
  if (k === 'Escape') { stop(); if (ed.drag) { for (const x of ed.drag.objs) { x.o.position.copy(x.p0); x.o.rotation.y = x.r0; } ed.drag = null; gizmoPlace(); } else if (ed.draw) cancelDraw(); else if (ed.mA || ed.meas.length) { ed.mA = null; ed.meas = []; overlay(); } else if (ed.vcb) { ed.vcb = ''; status(); } else if (ed.tool !== 'sel') setT3('sel'); else P.select(null); return; }
  const st = e.shiftKey ? 0.5 : 0.05;
  if (ed.draw && (k === 'ArrowUp' || k === 'ArrowDown')) { stop(); ed.lift = R3(ed.lift + (k === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 0.5 : 0.1)); overlay(); status(); return; }
  if (/^Arrow/.test(k) && isEdit() && P.selList().length) { stop(); nudge(k === 'ArrowLeft' ? -st : k === 'ArrowRight' ? st : 0, k === 'ArrowUp' ? -st : k === 'ArrowDown' ? st : 0, 0); return; }
  if ((k === 'PageUp' || k === 'PageDown') && P.selList().length) { stop(); nudge(0, 0, k === 'PageUp' ? st : -st); return; }
  if (ctrl || e.altKey) return;
  const map = { v: 'sel', m: 'move', q: 'rot', u: 'lift', p: 'pipe', e: 'em', c: 'plant', k: 'meas', o: 'orbit' }, lk = k.toLowerCase();
  if (map[lk]) { stop(); setT3(map[lk]); return; }
  if (lk === 'f') { stop(); viewCmd('fit'); return; }
}
/* ----- khung nhìn: trên, trước, phải, 3D, song song, mặt cắt ----- */
function viewCmd(k) {
  if (k === 'top') { cam.ph = 1.5695; cam.th = Math.PI / 2; ed.ortho = true; }
  else if (k === 'front') { cam.ph = 0.0; cam.th = Math.PI / 2; ed.ortho = true; }
  else if (k === 'right') { cam.ph = 0.0; cam.th = 0; ed.ortho = true; }
  else if (k === 'iso') { cam.ph = 0.62; cam.th = Math.PI / 4; ed.ortho = false; }
  else if (k === 'fit') home();
  else if (k === 'ortho') ed.ortho = !ed.ortho;
  else if (k === 'cut') { ed.cut = !ed.cut; if (ed.cut && plan) { const top = Math.max(floorY + 1.2, ...(plan.levels || []).map(l => l.z + 1.2)); ed.cutH = Math.min(ed.cutH, top); } cutApply(); }
  camera = ed.ortho ? ortho : persp;
  t3view.querySelector('[data-t3v="ortho"]').setAttribute('aria-pressed', ed.ortho);
  t3view.querySelector('[data-t3v="cut"]').setAttribute('aria-pressed', ed.cut);
  gizmoPlace();
}
function cutApply() {
  clipP[0].constant = ed.cut ? ed.cutH : 1e5;
  const r = t3view.querySelector('[data-t3v="cutH"]'), v = t3view.querySelector('.cutv');
  r.hidden = v.hidden = !ed.cut; if (plan) r.max = Math.max(4, Math.ceil(Math.max(floorY + 3, ...(plan.levels || []).map(l => l.z + 3)))); r.value = ed.cutH; v.textContent = fm(ed.cutH, 1) + ' m';
}
/* ----- chuột / chạm ----- */
function controls() {
  const el = renderer.domElement, pts = new Map();
  let mode = null, lx = 0, ly = 0, pinch = 0, down = null;
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); lx = e.clientX; ly = e.clientY;
    const ae = document.activeElement; if (ae && ae !== document.body && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(ae.tagName)) ae.blur();
    if (pts.size === 2) { if (ed.drag) { for (const x of ed.drag.objs) { x.o.position.copy(x.p0); x.o.rotation.y = x.r0; } ed.drag = null; } mode = 'two'; down = null; const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
    down = e.button === 0 ? [e.clientX, e.clientY] : null;
    if (e.button === 1) { mode = 'rot'; e.preventDefault(); return; }
    if (e.button === 2) { mode = 'pan'; return; }
    if (ed.tool === 'orbit') { mode = 'rot'; el.style.cursor = 'grabbing'; return; }
    if (isEdit()) {
      const g = gizHit(e);
      if (g) { if (dragStart(e, g)) { mode = 'drag'; return; } }
      const h = hitAny(e);
      if (h && ed.tool !== 'rot') {
        const P = P_(); if (!P.isSel(h.t, h.id)) P.setSel([{ t: h.t, id: h.id }], e.shiftKey);
        if (dragStart(e, ed.tool === 'lift' ? 'z' : 'free')) { mode = 'drag'; return; }
      }
    }
    mode = e.shiftKey ? 'pan' : 'rot';
  });
  el.addEventListener('pointermove', e => {
    if (mode === 'drag' && ed.drag) { dragMove(e); return; }
    if (!pts.has(e.pointerId)) { hover(e); return; }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (mode === 'two' && pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) cam.r = Math.max(0.6, Math.min(250, cam.r * pinch / d)); pinch = d;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; pan(mx - lx, my - ly); lx = mx; ly = my; return;
    }
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) return;
    if (mode === 'rot') { cam.th -= dx * 0.006; cam.ph = Math.max(-0.1, Math.min(1.5695, cam.ph + dy * 0.006)); }
    else if (mode === 'pan') pan(dx, dy);
    if (ed.tool === 'pipe' || ed.tool === 'meas') hover(e);
  });
  const up = e => {
    const wasDrag = mode === 'drag' && ed.drag, click = down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5;
    if (wasDrag) { const moved = dragEnd(e); if (!moved && click) clickAt(e); }
    else if (click) clickAt(e);
    down = null; if (ed.tool === 'orbit') el.style.cursor = 'grab';
    pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) mode = null; else { const p = [...pts.values()][0]; lx = p[0]; ly = p[1]; mode = 'rot'; }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('dblclick', e => { if (ed.tool === 'pipe' && ed.draw) { e.preventDefault(); drawFinish(); } else if (isEdit()) { const h = hitAny(e); if (h) { const b = new T.Box3().setFromObject(h.obj), c = b.getCenter(new T.Vector3()); cam.tgt = [c.x, c.y, c.z]; cam.r = Math.max(1.2, b.getSize(new T.Vector3()).length() * 2.2); } } });
  // cuộn: phóng to / thu nhỏ tại vị trí con trỏ
  el.addEventListener('wheel', e => {
    e.preventDefault();
    const k = Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * 0.0012))), r1 = Math.max(0.6, Math.min(250, cam.r * k)), f = 1 - r1 / cam.r;
    const hits = ray(e).intersectObjects(pick.concat(selObj), true), q = hits.length ? hits[0].point : rayPlane(e, cam.tgt[1]);
    if (q && f > -2) { cam.tgt[0] += (q.x - cam.tgt[0]) * f; cam.tgt[1] += (q.y - cam.tgt[1]) * f; cam.tgt[2] += (q.z - cam.tgt[2]) * f; }
    cam.r = r1;
  }, { passive: false });
}

/* ---------- Bố trí cây trực tiếp trong 3D ---------- */
function ndc(e) { const r = renderer.domElement.getBoundingClientRect(); return new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); }
function ray(e) { const rc = new T.Raycaster(); rc.setFromCamera(ndc(e), camera); return rc; }
function rayPlane(e, y) { const rc = ray(e), p = new T.Vector3(); return rc.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), p) ? p : null; }
function hitPlant(e) {
  const hits = ray(e).intersectObjects([...plantObj.values()], true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.plantId) o = o.parent; if (o) return o; }
  return null;
}
// cây, béc, thiết bị, ống dưới con trỏ → { t, id, obj }
function hitAny(e) {
  const hits = ray(e).intersectObjects(selObj, true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.sel) o = o.parent; if (o) return Object.assign({ obj: o, point: h.point }, o.userData.sel); }
  return null;
}
let hiGroup = null;
function highlight() {
  const P = window.TuoiPlan; if (!world || !P) return;
  if (hiGroup) { world.remove(hiGroup); hiGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  hiGroup = new T.Group(); world.add(hiGroup);
  const L = P.selList ? P.selList() : [];
  for (const s0 of L) for (const o of selObj) if (o.userData.sel.t === s0.t && o.userData.sel.id === s0.id) {
    const b = new T.Box3().setFromObject(o); if (b.isEmpty()) continue;
    const h = new T.Box3Helper(b, 0xff7a1a); h.material.depthTest = false; h.renderOrder = 997; hiGroup.add(h);
  }
  if (hoverBox) { scene.remove(hoverBox); hoverBox = null; ed.hoverObj = null; }
  gizmoPlace();
}
function pan(dx, dy) {
  // dời điểm nhìn theo mặt phẳng màn hình
  if (!camera) return;
  const h = renderer.domElement.clientHeight || 600, k = camera.isOrthographicCamera ? (camera.top - camera.bottom) / h : 2 * cam.r * Math.tan(persp.fov * Math.PI / 360) / h;
  camera.updateMatrixWorld(); const R = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), U = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  cam.tgt[0] += (-R.x * dx + U.x * dy) * k; cam.tgt[1] += (-R.y * dx + U.y * dy) * k; cam.tgt[2] += (-R.z * dx + U.z * dy) * k;
}

/* ---------- Vân bề mặt vẽ bằng canvas: cỏ, đất phủ, gạch lát ---------- */
const TEX = {};
function noiseTex(key, S, draw) {
  if (TEX[key]) return TEX[key];
  const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d');
  let s = 1234567; const rnd = () => ((s = Math.imul(s ^ (s >>> 13), 1103515245) + 12345 >>> 0) / 4294967296);
  draw(g, n, rnd);
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = renderer ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4; t.encoding = T.sRGBEncoding; t.userData = { S };
  return (TEX[key] = t);
}
const texGrass = () => noiseTex('grass', 1.6, (g, n, r) => {
  g.fillStyle = '#5f8f3e'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, rr = 20 + r() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() > 0.5 ? 'rgba(120,160,70,.35)' : 'rgba(60,100,40,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 9000; i++) { const x = r() * n, y = r() * n, l = 3 + r() * 7, a = -Math.PI / 2 + (r() - 0.5) * 0.9, c = 70 + r() * 90; g.strokeStyle = `rgba(${c * 0.55 | 0},${c + 30 | 0},${c * 0.35 | 0},.55)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
});
const texSoil = () => noiseTex('soil', 1.2, (g, n, r) => {
  g.fillStyle = '#6a4b32'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 6000; i++) { const x = r() * n, y = r() * n, s = 1 + r() * 4, c = r(); g.fillStyle = c > 0.7 ? 'rgba(150,110,70,.5)' : c > 0.35 ? 'rgba(60,40,25,.5)' : 'rgba(110,80,50,.45)'; g.fillRect(x, y, s, s * (0.5 + r())); }
  for (let i = 0; i < 400; i++) { const x = r() * n, y = r() * n; g.strokeStyle = 'rgba(140,100,55,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 18); g.stroke(); }
});
const texPave = () => noiseTex('pave', 1.2, (g, n, r) => {
  const k = n / 2; g.fillStyle = '#8f8a80'; g.fillRect(0, 0, n, n);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = 200 + (r() - 0.5) * 22; g.fillStyle = `rgb(${c | 0},${c - 6 | 0},${c - 16 | 0})`; g.fillRect(i * k + 3, j * k + 3, k - 6, k - 6); for (let q = 0; q < 900; q++) { g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,80,70'},.08)`; g.fillRect(i * k + 3 + r() * (k - 6), j * k + 3 + r() * (k - 6), 2, 2); } }
});
const surfMats = {};
function surfMat(k) {
  if (surfMats[k]) return surfMats[k];
  const tx = k === 'grass' || k === 'lawn' ? texGrass() : k === 'pave' ? texPave() : texSoil();
  return (surfMats[k] = new T.MeshStandardMaterial({ map: tx, color: k === 'grass' ? 0xd8e4cf : 0xffffff, roughness: k === 'pave' ? 0.78 : 1, metalness: 0 }));
}
// UV theo mét cho mặt phẳng: 1 ô vân = S mét
function uvMeters(geo, S, w, h) {
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) { if (w) uv.setXY(i, uv.getX(i) * w / S, uv.getY(i) * h / S); else uv.setXY(i, pos.getX(i) / S, pos.getY(i) / S); }
  uv.needsUpdate = true; return geo;
}
// màu hex khai báo theo sRGB → tuyến tính (đầu ra sRGB + tone mapping cho màu tự nhiên)
function linMats(root) {
  root.traverse(o => {
    if (o.userData.sky) return;
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (m.userData.lin) continue; m.userData.lin = 1;
      if (m.isShaderMaterial) continue;
      if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear();
      if (m.map) { m.map.encoding = T.sRGBEncoding; m.map.needsUpdate = true; }
      if (!m.isLineBasicMaterial && !m.isPointsMaterial) m.clippingPlanes = clipP;
      if (m.isMeshStandardMaterial && m.envMapIntensity === 1) m.envMapIntensity = m.metalness > 0.3 ? 1 : 0.6;
      m.needsUpdate = true;
    }
  });
}

/* ---------- Dựng cảnh ---------- */
const mat = c => new T.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.05 });
function cyl(a, b, r, m) {
  const va = new T.Vector3(...a), vb = new T.Vector3(...b), L = va.distanceTo(vb); if (L < 1e-4) return null;
  const g = new T.CylinderGeometry(r, r, L, 10, 1), o = new T.Mesh(g, m);
  o.position.copy(va).add(vb).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return o;
}
const W3 = (x, y, z) => [x, z, y];   // mặt bằng (x, y, cao độ z) → 3D (x, lên, sâu)
function build() {
  const P = window.TuoiPlan; if (!P || !P.doc) return;
  plan = P.doc; G = P.G;
  if (world) { scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  world = new T.Group(); scene.add(world);
  cache.clear(); plantObj.clear(); pick = []; selObj = []; hiGroup = null;
  // cao độ nền: chân béc thấp nhất (công trình nhiều tầng: sàn tầng thấp nhất)
  const ems = plan.items.filter(i => i.kind === 'emitter'), lv = (plan.levels || []).slice().sort((a, b) => a.z - b.z);
  floorY = ems.length ? Math.min(...ems.map(i => (+i.z || 0) - ((C.EMITTERS[i.em] || {}).h || 0))) : 0;
  if (lv.length) floorY = Math.min(floorY, lv[0].z, 0);
  floorY = Math.round(floorY * 20) / 20;
  const B = bounds(), pad = 2;
  const gx = B[0] - pad, gy = B[1] - pad, gw = B[2] - B[0] + 2 * pad, gh = B[3] - B[1] + 2 * pad;
  // đất
  const GW = Math.max(gw, gh) + 500, ground = new T.Mesh(uvMeters(new T.PlaneGeometry(GW, GW), texGrass().userData.S, GW, GW), surfMat('grass')); ground.rotation.x = -Math.PI / 2; ground.position.set(gx + gw / 2, -0.01, gy + gh / 2); ground.userData.deck = 0; ground.receiveShadow = true; world.add(ground); pick.push(ground);
  if (sun) { const cx = gx + gw / 2, cz = gy + gh / 2, R0 = Math.max(gw, gh) / 2 + 6, sc = sun.shadow.camera; sun.position.set(cx + 10, 30, cz + 8); sun.target.position.set(cx, 0, cz); sc.left = -R0; sc.right = R0; sc.top = R0; sc.bottom = -R0; sc.near = 1; sc.far = 90; sc.updateProjectionMatrix(); }
  // sàn các tầng: khung bao các tường, vùng, cây cùng tầng
  for (let i = 0; i < lv.length; i++) {
    const z = lv[i].z, hi = i + 1 < lv.length ? lv[i + 1].z - 0.3 : Infinity; if (z < floorY + 0.3) continue;
    const on = v => v >= z - 0.3 && v < hi, Q = [];
    for (const w of plan.walls) if (on(+w.z || 0)) w.pts.forEach(p => Q.push(p));
    for (const a of plan.areas) if (on(+a.z || 0)) a.pts.forEach(p => Q.push(p));
    for (const c of plan.plants || []) if (on(+c.z || 0)) Q.push([c.x, c.y]);
    if (Q.length < 2) continue;
    const x0 = Math.min(...Q.map(p => p[0])), x1 = Math.max(...Q.map(p => p[0])), y0 = Math.min(...Q.map(p => p[1])), y1 = Math.max(...Q.map(p => p[1]));
    const sl = new T.Mesh(new T.BoxGeometry(Math.max(0.3, x1 - x0) + 0.1, 0.12, Math.max(0.3, y1 - y0) + 0.1), new T.MeshStandardMaterial({ color: 0xd9d3c7, roughness: 0.9 }));
    sl.position.set((x0 + x1) / 2, z - 0.06, (y0 + y1) / 2); sl.receiveShadow = true; sl.castShadow = true; sl.userData.deck = z; world.add(sl); pick.push(sl);
  }
  if (floorY > 0.4 && !lv.length) { // khối nhà bên dưới sàn
    const hb = new T.Mesh(new T.BoxGeometry(B[2] - B[0] + 0.2, floorY, B[3] - B[1] + 0.2), new T.MeshStandardMaterial({ color: 0xe8e1d6, transparent: true, opacity: 0.55 }));
    hb.position.set((B[0] + B[2]) / 2, floorY / 2 - 0.01, (B[1] + B[3]) / 2); world.add(hb);
  }
  if (!lv.length || floorY > 0.3) { const slab = new T.Mesh(uvMeters(new T.PlaneGeometry(B[2] - B[0] + 0.2, B[3] - B[1] + 0.2), 1.2, B[2] - B[0] + 0.2, B[3] - B[1] + 0.2), surfMat('pave')); slab.receiveShadow = true; slab.rotation.x = -Math.PI / 2; slab.position.set((B[0] + B[2]) / 2, floorY + 0.002, (B[1] + B[3]) / 2); slab.userData.deck = floorY; world.add(slab); pick.push(slab); }
  // vùng tưới (có lỗ khoét) + cây minh họa
  for (const a of plan.areas) {
    const sh = new T.Shape(a.pts.map(p => new T.Vector2(p[0], -p[1])));
    for (const hl of a.holes || []) sh.holes.push(new T.Path(hl.pts.map(p => new T.Vector2(p[0], -p[1]))));
    const az = a.z != null ? +a.z : floorY;
    const lawn = /cỏ/i.test(a.plant || a.name), m = new T.Mesh(uvMeters(new T.ShapeGeometry(sh), lawn ? 1.6 : 1.2), surfMat(lawn ? 'lawn' : 'soil')); m.receiveShadow = true; m.rotation.x = -Math.PI / 2; m.position.y = az + 0.006; m.userData.deck = az; world.add(m); pick.push(m);
    if (a.fill !== false && !(plan.plants || []).some(c => SH.inArea([c.x, c.y], a, c.z))) plants(a, az);
  }
  // minh họa cảnh quan
  if (window.TuoiScene) for (const o of plan.deco || []) { try { const m = window.TuoiScene.mesh(o, T, mat, cyl); m.userData.sel = { t: 'deco', id: o.id }; world.add(m); selObj.push(m); } catch (e) { console.warn(e); } }
  // cây đã bố trí trên mặt bằng
  for (const c of plan.plants || []) { const o = makePlant(c); o.userData.sel = { t: 'plant', id: c.id }; world.add(o); plantObj.set(c.id, o); selObj.push(o); }
  // tường
  const MT = window.TuoiMat, wmCache = new Map();
  const wallMat = (w) => { // vân vật liệu thật, lặp theo kích thước viên gạch / tấm ốp
    const k = MT && MT.MATS[w.mat] ? w.mat : 'plaster', M0 = MT ? MT.get(k) : { c3: 0xf1ece4, rough: 0.8 };
    if (w.col) { const ck = 'c' + w.col; if (!wmCache.has(ck)) wmCache.set(ck, new T.MeshStandardMaterial({ color: parseInt(w.col.slice(1), 16), roughness: 0.9 })); return wmCache.get(ck); }
    if (M0.glass) { if (!wmCache.has('glass')) wmCache.set('glass', new T.MeshStandardMaterial({ color: M0.c3, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.38 })); return wmCache.get('glass'); }
    const cv = MT && MT.canvas(k); if (!cv) return mat(M0.c3);
    const key = k;
    if (!wmCache.has(key)) { const tx = new T.CanvasTexture(cv.canvas); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(1 / cv.w, 1 / cv.h); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; wmCache.set(key, new T.MeshStandardMaterial({ map: tx, color: 0xffffff, roughness: M0.rough, metalness: 0.02 })); }
    return wmCache.get(key);
  };
  // UV theo mét (vân liên tục giữa các khối tường quanh ô cửa)
  const uvM = (geo, l, hh, d, u0, v0) => { const uv = geo.attributes.uv, S = [[d, hh, 0], [d, hh, 0], [l, d, u0], [l, d, u0], [l, hh, u0], [l, hh, u0]]; for (let f = 0; f < 6; f++) for (let j = 0; j < 4; j++) { const n = f * 4 + j; uv.setXY(n, uv.getX(n) * S[f][0] + S[f][2], uv.getY(n) * S[f][1] + (f < 2 || f > 3 ? v0 : 0)); } uv.needsUpdate = true; };
  const glassM = new T.MeshStandardMaterial({ color: 0x9fd0e6, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.4 });
  const frameM = new T.MeshStandardMaterial({ color: 0xf3f0ea, roughness: 0.5 }), doorM = new T.MeshStandardMaterial({ color: 0x8a5a2e, roughness: 0.6 });
  for (const w of plan.walls) {
    const ops = MT ? MT.opsOf(w) : [], C0 = MT ? MT.cum(w.pts) : null;
    for (let i = 0; i + 1 < w.pts.length; i++) {
      const a = w.pts[i], b = w.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
      const t = +w.t || 0.2, h = +w.h || 2.8, wz = w.z != null ? +w.z : floorY, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, ry = -Math.atan2(uy, ux);
      const box = (s0, s1, z0, z1, m, tt, ext) => { // khối dọc đoạn tường từ s0..s1 (m), cao z0..z1
        const l = s1 - s0 + (ext || 0); if (l < 1e-3 || z1 - z0 < 1e-3) return;
        const geo = new T.BoxGeometry(l, z1 - z0, tt || t); uvM(geo, l, z1 - z0, tt || t, s0, z0);
        const o = new T.Mesh(geo, m), c = (s0 + s1) / 2; o.castShadow = true; o.receiveShadow = true;
        o.position.set(a[0] + ux * c, wz + (z0 + z1) / 2, a[1] + uy * c); o.rotation.y = ry; world.add(o); return o;
      };
      if (h < 1.6) { box(0, L, 0, h, new T.MeshStandardMaterial({ color: 0xf1ece4, transparent: true, opacity: 0.55 }), t, t); continue; }
      const so = ops.filter(o => o.i === i).map(o => ({ o, a: o.a - C0[i], b: o.b - C0[i] }));
      let s0 = -t / 2; const m = wallMat(w);
      for (const q of so) {
        box(s0, q.a, 0, h, m);
        const sill = Math.max(0, Math.min(h, q.o.sill)), top = Math.min(h, sill + q.o.h);
        box(q.a, q.b, 0, sill, m); box(q.a, q.b, top, h, m);
        // khung + kính / cánh cửa
        const wd = q.b - q.a, c = (q.a + q.b) / 2, hh = top - sill, add = (mm, l, hgt, d, zc, off) => { const o = new T.Mesh(new T.BoxGeometry(l, hgt, d), mm); o.position.set(a[0] + ux * (c + (off || 0)), wz + zc, a[1] + uy * (c + (off || 0))); o.rotation.y = ry; world.add(o); };
        if (q.o.t !== 'gap') {
          add(frameM, wd, 0.05, t * 0.6, top - 0.025); add(frameM, 0.05, hh, t * 0.6, sill + hh / 2, -wd / 2 + 0.025); add(frameM, 0.05, hh, t * 0.6, sill + hh / 2, wd / 2 - 0.025);
          if (/^door/.test(q.o.t)) add(doorM, wd - 0.1, hh - 0.05, 0.04, sill + (hh - 0.05) / 2);
          else { add(glassM, wd - 0.1, hh - 0.1, 0.012, sill + hh / 2); if (sill > 0.05) add(frameM, wd + 0.1, 0.04, t + 0.06, sill - 0.02); if (wd > 1.1) add(frameM, 0.04, hh, t * 0.5, sill + hh / 2); }
        }
        s0 = q.b;
      }
      box(s0, L + t / 2, 0, h, m);
    }
  }
  // ống
  const hx = c => parseInt(String(c).slice(1), 16);
  const matCache = new Map(), matC = (c, rough) => { const k = c + ':' + rough; if (!matCache.has(k)) matCache.set(k, new T.MeshStandardMaterial({ color: hx(c), roughness: rough, metalness: 0.02 })); return matCache.get(k); };
  for (const p of plan.pipes) {
    const pp = C.PIPES[p.type]; if (!pp) continue;
    const mt = P.matOf ? P.matOf(p.type) : { pipe: '#222a30' }, m = matC(mt.pipe, /^pvc|^ppr/.test(pp.fam) ? 0.45 : 0.6);
    const pg = new T.Group(); pg.userData.sel = { t: 'pipe', id: p.id };
    for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], b = p.pts[i + 1], o = cyl(W3(a[0], a[1], (a[2] || 0) + 0.01), W3(b[0], b[1], (b[2] || 0) + 0.01), Math.max(0.006, pp.od / 2000) * 1.4, m); if (o) pg.add(o); }
    world.add(pg); selObj.push(pg);
  }
  // phụ kiện: thân + vành nối theo hướng ống, màu vật liệu
  if (P.FITS && P.matOf) for (const f of P.FITS) {
    const pa = C.PIPES[f.pa] || C.PIPES.pe16, mt = P.matOf(f.pa), r = Math.max(0.008, pa.od / 2000) * 1.4 * 1.32, c = W3(f.x, f.y, (f.z || 0) + 0.01);
    if (f.link) { const o = new T.Mesh(new T.SphereGeometry(Math.max(0.006, r * 0.55), 8, 6), matC('#1b1b1b', 0.6)); o.position.set(...c); world.add(o); continue; }
    const body = matC(mt.body, 0.4), rim = matC(mt.rim, 0.45);
    const hub = new T.Mesh(new T.SphereGeometry(r * 1.05, 14, 10), body); hub.position.set(...c); world.add(hub);
    const Ls = Math.max(0.03, pa.od * 1.4 / 1000);
    for (const d of f.dirs || []) {
      const rr = Math.max(0.008, (C.PIPES[d.t] || pa).od / 2000) * 1.4 * 1.32, e = [c[0] + d.v[0] * Ls, c[1] + d.v[2] * Ls, c[2] + d.v[1] * Ls], e2 = [c[0] + d.v[0] * Ls * 1.2, c[1] + d.v[2] * Ls * 1.2, c[2] + d.v[1] * Ls * 1.2];
      const o = cyl(c, e, rr, body); if (o) world.add(o);
      const o2 = cyl(e, e2, rr * 1.08, rim); if (o2) world.add(o2);
      if (f.kind === 'cap') break;
    }
  }
  // dây nối béc
  if (G) for (const e of G.emitters) {
    if (e.direct) continue; const h = G.nodes[e.host];
    const o = cyl(W3(h.x, h.y, h.z + 0.01), W3(e.it.x, e.it.y, +e.it.z || 0), 0.0035, mat(0x111111)); if (o) world.add(o);
  }
  // thiết bị
  for (const it of plan.items) {
    if (it.kind === 'emitter') continue;
    const p = W3(it.x, it.y, +it.z || 0), g = new T.Group(); g.position.set(...p);
    if (it.kind === 'pump') { const b = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.28, 16), mat(0x1f6fbf)); b.rotation.z = Math.PI / 2; b.position.y = 0.14; g.add(b); const m2 = new T.Mesh(new T.BoxGeometry(0.22, 0.2, 0.2), mat(0x37474f)); m2.position.set(-0.22, 0.12, 0); g.add(m2); }
    else if (it.kind === 'source') {
      if (it.src === 'tap') { const b = new T.Mesh(new T.BoxGeometry(0.08, 0.1, 0.08), mat(0xb0b7bd)); b.position.y = 0.6; g.add(b); const c = cyl([0, 0, 0], [0, 0.6, 0], 0.01, mat(0x8a949b)); g.add(c); }
      else if (it.src === 'stub' || it.src === 'main' || it.src === 'floortap') { const r = (+(it.dn || 21)) / 2000; const c = cyl([0, 0, -0.12], [0, 0, 0], r, mat(0x9aa6ae)); g.add(c); const t = new T.Mesh(new T.CylinderGeometry(r * 1.25, r * 1.25, 0.03, 16), mat(0x6d7880)); t.rotation.x = Math.PI / 2; t.position.z = 0.015; g.add(t); }
      else if (it.src === 'well') { const b = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.5, 20, 1, true), mat(0x9e9e9e)); b.position.y = 0.25; g.add(b); }
      else {
        const cap = +it.cap || 1000, tk = C.TANKS.find(t => t.L >= cap) || { d: cap <= 30 ? 0.3 : cap <= 120 ? 0.5 : 1.2, h: cap <= 30 ? 0.4 : cap <= 120 ? 0.6 : 1.6 };
        const r = (tk.d || 0.8) / 2, h = tk.h || 1.2, wl = Math.min(h, +it.water || h * 0.8);
        const shell = new T.Mesh(new T.CylinderGeometry(r, r, h, 24), new T.MeshStandardMaterial({ color: it.src === 'roof' ? 0x3d7fc4 : 0x8aa0b0, transparent: true, opacity: 0.35 })); shell.position.y = h / 2; g.add(shell);
        const wt = new T.Mesh(new T.CylinderGeometry(r * 0.96, r * 0.96, wl, 24), new T.MeshStandardMaterial({ color: 0x2f8fd6, transparent: true, opacity: 0.6 })); wt.position.y = wl / 2; g.add(wt);
        if (it.src === 'roof' && it.z > floorY + 1 && !lv.length) { const st2 = new T.Mesh(new T.BoxGeometry(r * 2.2, it.z - floorY, r * 2.2), new T.MeshStandardMaterial({ color: 0xd8d2c8, transparent: true, opacity: 0.4 })); st2.position.y = -(it.z - floorY) / 2; g.add(st2); }
      }
    } else if (it.kind === 'valve') { const b = new T.Mesh(new T.BoxGeometry(0.12, 0.08, 0.08), mat(0x1d7a38)); b.position.y = 0.04; g.add(b); const s = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.08, 12), mat(0x222222)); s.position.y = 0.12; g.add(s); }
    else if (it.kind === 'timer') { const b = new T.Mesh(new T.BoxGeometry(0.2, 0.25, 0.07), mat(0x2b3940)); g.add(b); }
    else if (it.kind === 'sensor') { const b = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 12), mat(0xf4f4f4)); g.add(b); }
    else if (it.kind === 'tankP') { const b = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), mat(0xd63b30)); b.scale.y = 1.5; b.position.y = 0.2; g.add(b); }
    else { const b = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.07), mat(it.kind === 'prv' ? 0xb45309 : it.kind === 'filter' ? 0x1d6fa5 : 0x555555)); b.position.y = 0.035; g.add(b); }
    g.userData.sel = { t: 'item', id: it.id }; world.add(g); selObj.push(g);
  }
  // béc
  emState = [];
  for (const it of ems) {
    const sp = C.EMITTERS[it.em] || { pat: 'drip', h: 0.2, r: 0.2 };
    const m = new T.Mesh(sp.inline ? new T.SphereGeometry(0.012, 6, 4) : new T.CylinderGeometry(0.016, 0.024, 0.06, 12), new T.MeshStandardMaterial({ color: 0x9aa7b2, roughness: 0.35, metalness: 0.1 })); m.castShadow = true;
    const p = W3(it.x, it.y, +it.z || 0); m.position.set(p[0], p[1] + (sp.inline ? 0 : 0.03), p[2]); m.userData.sel = { t: 'item', id: it.id }; world.add(m); selObj.push(m);
    if (!sp.inline && sp.h > 0.15) { const st2 = cyl(W3(it.x, it.y, (+it.z || 0) - sp.h), W3(it.x, it.y, +it.z || 0), 0.004, mat(0x333333)); if (st2) world.add(st2); }
    emState.push({ it, sp, mesh: m, acc: 0, L: 0 });
  }
  // mặt nhận nước: nền và sàn từng tầng (béc rơi xuống mặt cao nhất bên dưới nó)
  const dz = [floorY, ...plan.areas.map(a => a.z != null ? +a.z : floorY), ...lv.map(l => l.z).filter(z => z > floorY + 0.3)].map(z => Math.round(z * 20) / 20);
  const decks = [...new Set(dz)].sort((a, b) => a - b);
  for (const st of emState) { const z = (+st.it.z || 0) + 0.05; st.deck = 0; decks.forEach((d, i) => { if (d <= z) st.deck = i; }); }
  // nước
  if (water) { scene.remove(water.pts); water.pts.geometry.dispose(); }
  water = makeWater();
  scene.add(water.pts);
  initHeat(gx, gy, gw, gh, decks);
  // camera: chỉ đặt lần đầu, dựng lại (đặt cây, sửa bản vẽ) giữ góc nhìn
  if (!camInit) home();
  built = JSON.stringify(plan).length + ':' + plan.items.length;
  linMats(world); linMats(water.pts); cutApply();
  highlight();
  refreshSolve(true);
}
function home() {
  const B = bounds(), top = Math.max(floorY, ...((plan.levels || []).map(l => l.z)));
  cam.tgt = [(B[0] + B[2]) / 2, floorY + (top - floorY) * 0.4, (B[1] + B[3]) / 2];
  cam.r = Math.max(4, Math.hypot(B[2] - B[0], B[3] - B[1], (top - floorY) * 1.2) * 1.15);
  // nhà nhiều tầng: nhìn từ phía ban công (ngoài mặt tiền, hướng +y)
  if ((plan.levels || []).length) { cam.th = 1.05; cam.ph = 0.42; cam.tgt[1] = floorY + (top - floorY) * 0.5; cam.r *= 1.2; }
  camInit = true;
}
function bounds() {
  const P = [];
  for (const o of [...plan.walls, ...plan.areas, ...plan.pipes]) for (const p of o.pts) P.push(p);
  for (const i of plan.items) if (i.kind !== 'source' || i.src !== 'roof') P.push([i.x, i.y]);
  if (!P.length) return [0, 0, 6, 6];
  return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
}
// dựng cây theo dáng: chậu đất nung có vành, tán nhiều cụm lá, thân thuôn, cau, tre, rau, sen đá…
function rnd(seed) { let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const leafMats = new Map();
function leafMat(hex, k) {
  const key = hex + ':' + k; if (leafMats.has(key)) return leafMats.get(key);
  const c = new T.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h + (k - 1) * 0.015, Math.min(1, hsl.s * (0.9 + k * 0.08)), Math.max(0.06, Math.min(0.6, hsl.l * (0.62 + k * 0.14))));
  const m = new T.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0, flatShading: true, envMapIntensity: 0.35 }); leafMats.set(key, m); return m;
}
const potMats = {};
function potMat(k) { return potMats[k] || (potMats[k] = new T.MeshStandardMaterial(k === 'soil' ? { color: 0x4a3423, roughness: 1 } : k === 'rim' ? { color: 0xa8532c, roughness: 0.7 } : { color: 0xb8643a, roughness: 0.68 })); }
function potMesh(r, h, flat) {
  const P = flat ? [[0, 0], [r * 0.92, 0], [r, h * 0.15], [r, h], [r * 0.9, h], [r * 0.88, h * 0.85], [0, h * 0.85]]
    : [[0, 0], [r * 0.7, 0], [r * 0.74, h * 0.04], [r * 0.93, h * 0.84], [r * 1.05, h * 0.86], [r * 1.07, h], [r * 0.95, h], [r * 0.93, h * 0.92], [0, h * 0.92]];
  const g = new T.Group();
  const body = new T.Mesh(new T.LatheGeometry(P.map(p => new T.Vector2(p[0], p[1])), 28), potMat('pot')); body.castShadow = true; body.receiveShadow = true; g.add(body);
  const soil = new T.Mesh(new T.CircleGeometry(r * (flat ? 0.88 : 0.93), 24), potMat('soil')); soil.rotation.x = -Math.PI / 2; soil.position.y = h * (flat ? 0.86 : 0.9); g.add(soil);
  return g;
}
// cụm lá: nhiều khối đa diện lệch nhau trong hình elip (cx, cy, cz, bán kính ngang R, cao H)
function canopy(g, R0, cx, cy, cz, R, H, hex, n) {
  for (let i = 0; i < n; i++) {
    const a = R0() * 6.283, rr = Math.sqrt(R0()) * R * 0.55, yy = (R0() - 0.35) * H * 0.55, s = R * (0.42 + R0() * 0.28);
    const m = new T.Mesh(new T.IcosahedronGeometry(s, 1), leafMat(hex, Math.floor(R0() * 3)));
    m.position.set(cx + Math.cos(a) * rr, cy + yy, cz + Math.sin(a) * rr); m.scale.set(1, Math.max(0.55, H / (2 * R)) * (0.8 + R0() * 0.3), 1);
    m.rotation.set(R0() * 3, R0() * 3, R0() * 3); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
}
function flowers(g, R0, cx, cy, cz, R, H, hex, n) {
  const fm0 = new T.MeshStandardMaterial({ color: hex, roughness: 0.55, emissive: hex, emissiveIntensity: 0.06 });
  for (let i = 0; i < n; i++) { const a = R0() * 6.283, ph = R0() * 1.2, s = Math.max(0.014, R * 0.07) * (0.8 + R0() * 0.5); const m = new T.Mesh(new T.IcosahedronGeometry(s, 0), fm0); m.position.set(cx + Math.cos(a) * Math.cos(ph) * R * 0.92, cy + Math.sin(ph) * H * 0.45, cz + Math.sin(a) * Math.cos(ph) * R * 0.92); g.add(m); }
}
function makePlant(c) {
  const sp = PL.spec(c), d = Math.max(0.08, PL.val(c, 'd')), h = Math.max(0.05, PL.val(c, 'h')), g = new T.Group(), R0 = rnd(c.id || c.sp);
  const leaf = sp.leaf || 0x3f8f3f, trunkM = new T.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.95 });
  const pr0 = +c.pd > 0 ? c.pd / 200 : 0;
  let y0 = 0;
  if (sp.form === 'hanging') {
    const hz = c.hang == null ? sp.hang || 2 : +c.hang, pr = pr0 || Math.max(0.08, d * 0.3), ph = Math.max(0.1, pr * 0.8);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; g.add(cyl([Math.cos(a) * pr, hz + ph, Math.sin(a) * pr], [0, hz + ph + 0.45, 0], 0.002, mat(0x444444))); }
    const pot = potMesh(pr, ph); pot.position.y = hz; g.add(pot);
    // dây lá rủ xuống quanh miệng chậu
    const ns = 12, seg = 7, im = new T.InstancedMesh(new T.IcosahedronGeometry(0.032, 0), leafMat(leaf, 1), ns * seg), oo = new T.Object3D(); let n = 0;
    for (let k = 0; k < ns; k++) { const a = k / ns * 6.283 + R0() * 0.4, L = Math.min(0.9, d * (0.5 + R0() * 0.7)); for (let j = 0; j < seg; j++) { const t = j / (seg - 1), rr = pr * 0.95 + t * 0.06 + Math.sin(t * 3 + k) * 0.02; oo.position.set(Math.cos(a) * rr, hz + ph * 0.95 - t * L, Math.sin(a) * rr); const sc = 1.25 - t * 0.5; oo.scale.set(sc, sc * 0.8, sc); oo.rotation.set(R0() * 3, R0() * 3, R0() * 3); oo.updateMatrix(); im.setMatrixAt(n++, oo.matrix); } }
    im.castShadow = true; g.add(im);
    canopy(g, R0, 0, hz + ph + 0.06, 0, Math.max(pr, d * 0.45), 0.2, leaf, 6);
    if (sp.flower) flowers(g, R0, 0, hz + ph, 0, d * 0.5, 0.25, sp.flower, 8);
  } else {
    if (sp.pot) {
      const bons = sp.form === 'bonsai', ph = bons ? 0.1 : +c.ph > 0 ? c.ph / 100 : pr0 ? pr0 * 1.8 : Math.min(0.45, h * 0.4), pr = pr0 || Math.max(0.07, bons ? d * 0.45 : d * 0.32);
      if (sp.form === 'veg' && sp.key === 'box') { const b = new T.Mesh(new T.BoxGeometry(d, 0.3, d * 0.66), new T.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.9 })); b.position.y = 0.15; b.castShadow = true; g.add(b); const s = new T.Mesh(new T.PlaneGeometry(d * 0.94, d * 0.6), potMat('soil')); s.rotation.x = -Math.PI / 2; s.position.y = 0.29; g.add(s); y0 = 0.29; }
      else { g.add(potMesh(pr, ph, bons)); y0 = ph * 0.9; }
    }
    const H = Math.max(0.05, h - y0), f = sp.form;
    if (f === 'tree' || f === 'bonsai') {
      const cr = d / 2, sy = Math.min(1, H * 0.6 / cr), cyc = y0 + H - cr * sy, tr = Math.max(0.012, d * 0.05);
      const tk = new T.Mesh(new T.CylinderGeometry(tr * 0.55, tr, cyc - y0, 8), trunkM); tk.position.y = (y0 + cyc) / 2; tk.castShadow = true; g.add(tk);
      for (let k = 0; k < 3; k++) { const a = k * 2.1 + R0(); g.add(cyl([0, cyc - cr * 0.3 * sy, 0], [Math.cos(a) * cr * 0.5, cyc + cr * 0.1, Math.sin(a) * cr * 0.5], tr * 0.35, trunkM)); }
      canopy(g, R0, 0, cyc, 0, cr, cr * 2 * sy, leaf, f === 'bonsai' ? 5 : 9);
      if (sp.flower) flowers(g, R0, 0, cyc, 0, cr, cr * 2 * sy, sp.flower, 14);
    } else if (f === 'palm') {
      const top = y0 + H * 0.85, n = 6; let prev = [0, y0, 0];
      for (let k = 1; k <= n; k++) { const t = k / n, p = [Math.sin(t * 1.2) * d * 0.06, y0 + (top - y0) * t, 0]; g.add(cyl(prev, p, Math.max(0.025, d * 0.035) * (1 - t * 0.35), new T.MeshStandardMaterial({ color: 0x8d7b5e, roughness: 1 }))); prev = p; }
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * 6.283 + R0() * 0.3, L = d * (0.45 + R0() * 0.15), geo = new T.PlaneGeometry(L, 0.16, 8, 1), pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + L / 2; pos.setY(i, pos.getY(i) * (1 - x / L * 0.8)); pos.setZ(i, -x * x / L * 0.9); pos.setX(i, x); }
        geo.computeVertexNormals();
        const fr = new T.Mesh(geo, new T.MeshStandardMaterial({ color: new T.Color(leaf).offsetHSL(0, 0, (R0() - 0.5) * 0.08), roughness: 0.8, side: T.DoubleSide }));
        fr.position.set(prev[0], top, prev[2]); fr.rotation.set(-Math.PI / 2 + 0.25, 0, a, 'YXZ'); fr.rotation.y = -a; fr.rotation.x = 0.35; fr.castShadow = true; g.add(fr);
      }
    } else if (f === 'bamboo') {
      const cm = new T.MeshStandardMaterial({ color: 0x9cbf5c, roughness: 0.6 });
      for (let k = 0; k < 7; k++) { const a = R0() * 6.283, r = d * 0.25 * R0(), lean = 0.08 + R0() * 0.1, top = [Math.cos(a) * (r + H * lean), y0 + H * (0.8 + R0() * 0.2), Math.sin(a) * (r + H * lean)]; g.add(cyl([Math.cos(a) * r, y0, Math.sin(a) * r], top, 0.014, cm)); canopy(g, R0, top[0], top[1] - 0.2, top[2], d * 0.25, 0.5, leaf, 3); }
    } else if (f === 'hedge') {
      const L = Math.max(0.6, d * 1.6); for (let k = 0; k < 6; k++) canopy(g, R0, -L / 2 + (k + 0.5) * L / 6, y0 + H * 0.5, 0, d * 0.42, H, leaf, 3);
    } else if (f === 'succulent') {
      for (let k = 0; k < 16; k++) { const a = k * 2.4, t = k / 16, L = d * (0.32 - t * 0.15); const m = new T.Mesh(new T.ConeGeometry(L * 0.28, L, 5), leafMat(leaf, k % 3)); m.position.set(Math.cos(a) * L * 0.35, y0 + L * 0.35, Math.sin(a) * L * 0.35); m.rotation.set(0, -a, 0.9 - t * 0.7, 'YXZ'); m.rotation.z = -(0.9 - t * 0.7); m.rotation.y = -a; g.add(m); }
      if (H > d * 0.8) { const b = new T.Mesh(new T.CylinderGeometry(d * 0.2, d * 0.24, H, 9), leafMat(leaf, 1)); b.position.y = y0 + H / 2; g.add(b); }
    } else if (f === 'veg') {
      const n = sp.key === 'box' ? 4 : 1;
      for (let j = 0; j < n; j++) { const ox = n > 1 ? (j - 1.5) * d * 0.22 : 0; for (let k = 0; k < 9; k++) { const a = k * 2.4 + R0(), L = Math.max(0.08, H * (0.7 + R0() * 0.4)); const m = new T.Mesh(new T.SphereGeometry(L * 0.5, 7, 5), leafMat(leaf, k % 3)); m.scale.set(0.45, 1, 0.16); m.position.set(ox + Math.cos(a) * L * 0.18, y0 + L * 0.42, Math.sin(a) * L * 0.18); m.rotation.set(0, -a, 0); m.rotateZ(0.45); m.castShadow = true; g.add(m); } }
    } else if (f === 'vine') {
      g.add(cyl([0, y0, 0], [0, y0 + H, 0], 0.008, new T.MeshStandardMaterial({ color: 0x9b8a6a, roughness: 1 })));
      for (let k = 0; k < 8; k++) canopy(g, R0, Math.cos(k * 1.7) * d * 0.15, y0 + H * (0.15 + k / 9), Math.sin(k * 1.7) * d * 0.15, d * 0.3, H * 0.18, leaf, 2);
      if (sp.flower) flowers(g, R0, 0, y0 + H * 0.5, 0, d * 0.35, H * 0.8, sp.flower, 10);
    } else if (f === 'grass') {
      const im = new T.InstancedMesh(new T.ConeGeometry(0.012, 0.09, 3), leafMat(leaf, 1), 60), o = new T.Object3D();
      for (let k = 0; k < 60; k++) { const a = R0() * 6.283, r = Math.sqrt(R0()) * d / 2; o.position.set(Math.cos(a) * r, y0 + 0.04, Math.sin(a) * r); o.rotation.set((R0() - 0.5) * 0.5, 0, (R0() - 0.5) * 0.5); o.updateMatrix(); im.setMatrixAt(k, o.matrix); }
      g.add(im);
    } else {
      canopy(g, R0, 0, y0 + H * 0.55, 0, d / 2, Math.max(0.1, H * 0.9), leaf, Math.max(4, Math.min(9, Math.round(d * 10))));
      if (sp.flower) flowers(g, R0, 0, y0 + H * 0.6, 0, d / 2, H * 0.9, sp.flower, 12);
    }
  }
  g.position.set(+c.x || 0, +c.z || 0, +c.y || 0);
  g.userData.plantId = c.id;
  return g;
}

function plants(a, fy) {
  const A = N.polyArea(a.pts); if (A <= 0) return;
  const floorY = fy;
  const name = (a.plant || a.name || '').toLowerCase();
  if (/cỏ/.test(name)) return;
  const xs = a.pts.map(p => p[0]), ys = a.pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pot = /chậu|lan/.test(name), step = pot ? 0.55 : /rau/.test(name) ? 0.3 : 0.45;
  const geo = pot ? new T.CylinderGeometry(0.12, 0.09, 0.22, 10) : new T.ConeGeometry(0.1, 0.25, 7);
  const leaf = new T.IcosahedronGeometry(pot ? 0.16 : 0.09, 1);
  const list = [];
  for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) if (SH.inArea([x, y], { pts: a.pts, holes: a.holes })) list.push([x + (Math.sin(x * 12.9 + y * 7.1) * 0.06), y + Math.cos(x * 3.7 + y * 9.3) * 0.06]);
  if (!list.length || list.length > 1500) return;
  const im = new T.InstancedMesh(geo, mat(pot ? 0xb35a2e : 0x3d8b3d), list.length), im2 = new T.InstancedMesh(leaf, new T.MeshStandardMaterial({ color: /hoa/.test(name) ? 0xd9488a : 0x4fa34a, roughness: 0.85, flatShading: true }), list.length); im.castShadow = im2.castShadow = true;
  const o = new T.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], floorY + (pot ? 0.11 : 0.12), p[1]); o.scale.set(1, 1, 1); o.rotation.set(0, 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.position.y = floorY + (pot ? 0.32 : 0.26); const s = 0.8 + 0.4 * Math.abs(Math.sin(i * 1.7)); o.scale.set(s, s * 0.85, s); o.rotation.set(0, i * 2.1, 0); o.updateMatrix(); im2.setMatrixAt(i, o.matrix); });
  world.add(im); world.add(im2);
}

/* ---------- Thủy lực theo khu ---------- */
function activeKey() {
  if (ui.mode === 'timer') { const z = window.TuoiCtl ? window.TuoiCtl.activeZone(Sim.t) : null; return z == null ? 'none' : 'z' + z; }
  return ui.mode === 'all' ? 'all' : 'z' + ui.mode.slice(1);
}
function refreshSolve(force) {
  const P = window.TuoiPlan; if (!P || !P.G) return;
  const k = activeKey();
  if (!force && cur && cur.key === k) return;
  if (!cache.has(k)) {
    let R = null;
    if (k === 'none') R = { ok: true, none: true, emitters: [], Q: 0 };
    else R = P.solve(k === 'all' ? null : new Set([k.slice(1)]));
    const irr = R && R.ok && !R.none ? N.irrigation(P.G, R) : null;
    const pw = R && R.ok && !R.none ? N.plantWater(P.G, R, (plan.plants || []).map(c => Object.assign({}, c, { root: PL.val(c, 'root'), need: PL.val(c, 'need'), h: PL.top(c) }))) : [];
    cache.set(k, { key: k, R, irr, pw, byId: new Map((R && R.emitters || []).map(e => [e.id, e])) });
  }
  cur = cache.get(k);
  for (const s of emState) {
    const e = cur.byId.get(s.it.id), st = e ? e.st : 'off';
    s.e = e && e.st !== 'off' && e.q > 0 ? e : null;
    s.mesh.material.color.setHex({ ok: 0x2fbf5b, low: 0xf0a400, dry: 0xe0352b, high: 0xc04fd8, off: 0x9aa7b2 }[st] || 0x9aa7b2).convertSRGBToLinear();
    s.stamp = null;
  }
  hudRender();
}

/* ---------- Hạt nước ---------- */
const MAXP = 9000;
function makeWater() {
  const pos = new Float32Array(MAXP * 3), g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  // giọt nước tròn, viền sáng như phản chiếu
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const gx = cv.getContext('2d'), gr = gx.createRadialGradient(26, 26, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(170,215,255,.95)'); gr.addColorStop(0.8, 'rgba(60,140,230,.6)'); gr.addColorStop(1, 'rgba(60,140,230,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const tx = new T.CanvasTexture(cv);
  const m = new T.PointsMaterial({ color: 0x8cc4ff, map: tx, size: 0.05, transparent: true, opacity: 0.85, depthWrite: false, alphaTest: 0.02 });
  const pts = new T.Points(g, m); pts.frustumCulled = false;
  return { pts, pos, vel: new Float32Array(MAXP * 3), life: new Float32Array(MAXP), drag: new Float32Array(MAXP), floor: new Float32Array(MAXP), n: 0, free: [] };
}
function spawn(x, y, z, vx, vy, vz, life, drag, fl) {
  let i;
  if (water.n < MAXP) i = water.n++; else { i = (spawn.k = ((spawn.k || 0) + 1) % MAXP); }
  water.pos.set([x, y, z], i * 3); water.vel.set([vx, vy, vz], i * 3); water.life[i] = life; water.drag[i] = drag; water.floor[i] = fl;
}
function emit(s, dt) {
  const e = s.e; if (!e) return;
  const sp = s.sp, it = s.it, p = W3(it.x, it.y, +it.z || 0), fl = (heats[s.deck] ? heats[s.deck].z : floorY) + 0.01;
  const arc = (+it.arc || sp.arc || 360) * Math.PI / 180, rot = (+it.rot || 0) * Math.PI / 180;
  const r = Math.max(0.05, e.r || sp.r || 0.2), g = 9.81;
  let rate;
  if (sp.pat === 'spray' || sp.pat === 'rotor' || sp.pat === 'impact') rate = sp.pat === 'spray' ? 90 : 45;
  else if (sp.pat === 'mist') rate = 50; else if (sp.pat === 'bubbler') rate = 25; else rate = Math.min(6, 0.6 + e.q * 0.6);
  s.acc += rate * dt;
  const n = Math.floor(s.acc); s.acc -= n;
  for (let k = 0; k < n; k++) {
    if (sp.pat === 'spray' || sp.pat === 'rotor' || sp.pat === 'impact') {
      const th = sp.pat === 'spray' ? 0.38 : 0.45, rr = r * (sp.pat === 'spray' ? 0.35 + 0.65 * Math.sqrt(Math.random()) : 0.6 + 0.4 * Math.random());
      const h0 = Math.max(0, p[1] - fl), v = Math.sqrt(g * rr / (Math.sin(2 * th) + 2 * Math.cos(th) ** 2 * h0 / Math.max(rr, 0.1)));
      let a = sp.pat === 'spray' ? rot + (Math.random() - 0.5) * arc : (rot - arc / 2) + ((performance.now() / 1000 * (sp.pat === 'impact' ? 0.5 : 0.8)) % 1) * arc + (Math.random() - 0.5) * 0.05;
      if (arc >= 2 * Math.PI - 1e-3 && sp.pat !== 'spray') a = performance.now() / 1000 * 0.7 + (Math.random() - 0.5) * 0.05;
      spawn(p[0], p[1] + 0.03, p[2], Math.cos(a) * Math.cos(th) * v, Math.sin(th) * v, Math.sin(a) * Math.cos(th) * v, 4, 0, fl);
    } else if (sp.pat === 'mist') {
      const a = Math.random() * 6.283, v = 0.4 + Math.random() * 0.8;
      spawn(p[0], p[1], p[2], Math.cos(a) * v, -0.2 + Math.random() * 0.3, Math.sin(a) * v, 2.2, 2.6, fl);
    } else if (sp.pat === 'bubbler') {
      const a = Math.random() * 6.283, v = 0.25;
      spawn(p[0], p[1] + 0.02, p[2], Math.cos(a) * v, 0.9 + Math.random() * 0.3, Math.sin(a) * v, 1.5, 0, fl);
    } else {
      spawn(p[0] + (Math.random() - 0.5) * 0.01, p[1] - 0.01, p[2] + (Math.random() - 0.5) * 0.01, 0, -0.05, 0, 2, 0, fl);
    }
  }
}
function stepWater(dt) {
  const { pos, vel, life, drag, floor } = water;
  for (let i = 0; i < water.n; i++) {
    if (life[i] <= 0) { pos[i * 3 + 1] = -999; continue; }
    life[i] -= dt;
    const j = i * 3, d = drag[i];
    if (d) { const f = Math.exp(-d * dt); vel[j] *= f; vel[j + 2] *= f; vel[j + 1] = vel[j + 1] * f - 0.25 * dt; }
    else vel[j + 1] -= 9.81 * dt;
    pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
    if (pos[j + 1] < floor[i]) { life[i] = 0; pos[j + 1] = -999; }
  }
  water.pts.geometry.attributes.position.needsUpdate = true;
  water.pts.geometry.setDrawRange(0, water.n);
}

/* ---------- Bản đồ lượng nước (mm): mỗi mặt sàn một lớp ---------- */
function initHeat(gx, gy, gw, gh, decks) {
  const cs = Math.max(0.05, Math.sqrt(gw * gh / 40000));
  const nx = Math.ceil(gw / cs), ny = Math.ceil(gh / cs);
  const keep = new Map(heats.map(h => [h.key, h])), sig0 = `${gx.toFixed(2)},${gy.toFixed(2)},${nx},${ny}`;
  heats = decks.map(z => {
    const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
    const tex = new T.CanvasTexture(cv); tex.magFilter = T.LinearFilter;
    const m = new T.Mesh(new T.PlaneGeometry(nx * cs, ny * cs), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(gx + nx * cs / 2, z + 0.012, gy + ny * cs / 2); m.renderOrder = 2;
    world.add(m);
    const h = { key: sig0 + '@' + z, z, gx, gy, cs, nx, ny, mm: new Float32Array(nx * ny), cv, ctx: cv.getContext('2d'), tex, img: null };
    const old = keep.get(h.key); if (old) h.mm.set(old.mm);   // dựng lại cảnh (đặt cây, sửa bản vẽ) vẫn giữ lượng nước đã tưới
    h.img = h.ctx.createImageData(nx, ny);
    return h;
  });
  const deckOf = z => { let k = 0; heats.forEach((h, i) => { if (h.z <= z + 0.05) k = i; }); return k; };
  // ô thuộc từng vùng, trên đúng mặt sàn của vùng
  heatAreas = plan.areas.map(a => { const h = heats[deckOf(a.z != null ? +a.z : floorY)], cells = []; for (let j = 0; j < h.ny; j++) for (let i = 0; i < h.nx; i++) if (SH.inArea([gx + (i + 0.5) * cs, gy + (j + 0.5) * cs], { pts: a.pts, holes: a.holes })) cells.push(j * h.nx + i); return { a, h, cells }; });
  if (!heats.some(h => keep.has(h.key))) { simT = 0; for (const s of emState) s.L = 0; plantL.clear(); }
}
let heatAreas = [];
function stampOf(s) {
  // danh sách ô + trọng số (mm trên mỗi lít)
  const h = heats[s.deck] || heats[0], sp = s.sp, it = s.it, e = s.e;
  const r = Math.max(h.cs * 0.8, sp.pat === 'drip' || sp.pat === 'dripline' || sp.pat === 'bubbler' ? (sp.r || 0.25) : (e.r || sp.r || 0.3));
  const arc = (+it.arc || sp.arc || 360) * Math.PI / 180, rot = (+it.rot || 0) * Math.PI / 180;
  const cells = [], ws = [];
  const i0 = Math.floor((it.x - r - h.gx) / h.cs), i1 = Math.ceil((it.x + r - h.gx) / h.cs), j0 = Math.floor((it.y - r - h.gy) / h.cs), j1 = Math.ceil((it.y + r - h.gy) / h.cs);
  let sum = 0;
  for (let j = Math.max(0, j0); j <= Math.min(h.ny - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(h.nx - 1, i1); i++) {
    const x = h.gx + (i + 0.5) * h.cs - it.x, y = h.gy + (j + 0.5) * h.cs - it.y, d = Math.hypot(x, y);
    if (d > r) continue;
    if (arc < 2 * Math.PI - 1e-3 && d > h.cs) { let da = Math.atan2(y, x) - rot; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > arc / 2) continue; }
    const w = sp.pat === 'spray' || sp.pat === 'rotor' || sp.pat === 'impact' ? 1 : Math.max(0.15, 1 - d / r);
    cells.push(j * h.nx + i); ws.push(w); sum += w;
  }
  const cellA = h.cs * h.cs;
  for (let k = 0; k < ws.length; k++) ws[k] = ws[k] / sum / cellA;   // L → mm
  return { cells, ws, h };
}
function addWater(dtSim) {
  if (!heats.length || dtSim <= 0) return;
  for (const s of emState) {
    if (!s.e) continue;
    const L = s.e.q * dtSim / 3600; s.L += L;
    if (!s.stamp) s.stamp = stampOf(s);
    const { cells, ws, h } = s.stamp;
    for (let k = 0; k < cells.length; k++) h.mm[cells[k]] += L * ws[k];
  }
  if (cur && cur.pw) for (const w of cur.pw) if (w.Lh > 0) plantL.set(w.id, (plantL.get(w.id) || 0) + w.Lh * dtSim / 3600);
}
function drawHeat() {
  for (const heat of heats) {
    const d = heat.img.data, mm = heat.mm;
    for (let i = 0; i < mm.length; i++) {
      const v = mm[i], o = i * 4;
      if (v < 0.05) { d[o + 3] = 0; continue; }
      const t = Math.min(1, v / 10);
      // nâu ẩm → xanh lá → xanh dương đậm
      const c = t < 0.5 ? mix([201, 162, 107], [143, 191, 106], t * 2) : t < 0.8 ? mix([143, 191, 106], [47, 143, 214], (t - 0.5) / 0.3) : mix([47, 143, 214], [27, 63, 168], (t - 0.8) / 0.2);
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = Math.min(200, 70 + t * 160);
    }
    heat.ctx.putImageData(heat.img, 0, 0); heat.tex.needsUpdate = true;
  }
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ---------- HUD ---------- */
function hudRender() {
  if (!hud) return;
  const zs = G ? G.zones : [];
  hud.innerHTML = `<span class="clock" id="v3clk"></span>
    <button type="button" data-h="play" aria-pressed="${ui.play}">${ui.play ? '❚❚ Dừng' : '▶ Tưới'}</button>
    <select data-h="speed" aria-label="Tốc độ">${[1, 10, 60, 300].map(v => `<option value="${v}"${v === ui.speed ? ' selected' : ''}>×${v}</option>`).join('')}</select>
    <select data-h="mode" aria-label="Khu đang chạy"><option value="all"${ui.mode === 'all' ? ' selected' : ''}>Tất cả khu</option>${zs.map(z => `<option value="z${esc(z)}"${ui.mode === 'z' + z ? ' selected' : ''}>Khu ${esc(z)}</option>`).join('')}<option value="timer"${ui.mode === 'timer' ? ' selected' : ''}>Theo bộ hẹn giờ</option></select>
    <button type="button" data-h="dry">Làm khô</button>
    <span class="hsep"></span><span class="hhint" style="background:rgba(8,30,46,.6)">Thanh trái: công cụ thiết kế · phím V M Q U P E C K</span>`;
}
function onHud(e) {
  const t = e.target.closest('[data-h]'); if (!t) return;
  const k = t.dataset.h;
  if (e.type === 'click' && k === 'play') { ui.play = !ui.play; if (ui.mode === 'timer') Sim.running = ui.play; hudRender(); }
  if (e.type === 'change' && k === 'speed') { ui.speed = +t.value; if (ui.mode === 'timer') Sim.speed = ui.speed; }
  if (e.type === 'change' && k === 'mode') { ui.mode = t.value; if (ui.mode === 'timer') { Sim.running = ui.play; Sim.speed = Math.max(ui.speed, 60); ui.speed = Sim.speed; } refreshSolve(true); }
  if (e.type === 'click' && k === 'dry') { for (const h of heats) h.mm.fill(0); simT = 0; for (const s of emState) s.L = 0; plantL.clear(); drawHeat(); }
  if (e.type === 'click' && k === 'home') home();
}
function progRender() {
  if (!prog || !cur) return;
  const clk = $('#v3clk');
  if (clk) clk.textContent = ui.mode === 'timer' ? `${Sim.dayName(Sim.t)} ${Sim.hhmmss(Sim.t)}` : `${String(Math.floor(simT / 3600)).padStart(2, '0')}:${String(Math.floor(simT / 60) % 60).padStart(2, '0')}:${String(Math.floor(simT % 60)).padStart(2, '0')}`;
  let h = `<b>${cur.key === 'none' ? 'Không khu nào đang tưới' : cur.key === 'all' ? 'Tất cả khu đang tưới' : 'Khu ' + cur.key.slice(1) + ' đang tưới'}${cur.R && cur.R.Q ? ` · ${fm(cur.R.Q / 60, 2)} L/ph` : ''}</b>`;
  for (const { a, h: heat, cells } of heatAreas) {
    if (!cells.length) continue;
    let s = 0; for (const c of cells) s += heat.mm[c];
    const avg = s / cells.length, need = +a.need || 0, ir = cur.irr && cur.irr.areas.find(x => x.id === a.id);
    const rate = ir ? ir.rate : 0, pct = need ? Math.min(1, avg / need) : 0;
    const eta = need && rate > 0 && avg < need ? (need - avg) / rate * 60 : null;
    h += `<div>${esc(a.name)}: ${fm(avg, 1)}${need ? ' / ' + fm(need, 1) : ''} mm${avg >= need && need ? ' ✓ đủ' : eta != null ? ` · còn ${fmtMin(eta)}` : rate <= 0 ? ' · không có béc đang tưới' : ''}${ir && ir.minutes ? ` <span style="opacity:.7">(cần ${fmtMin(ir.minutes)}/ngày)</span>` : ''}<div class="bar"><i class="${pct >= 1 ? 'done' : ''}" style="width:${(pct * 100).toFixed(1)}%"></i></div></div>`;
  }
  const pl = plan.plants || [];
  if (pl.length && cur.pw) {
    const rows = pl.map(c => { const w = cur.pw.find(x => x.id === c.id) || { Lh: 0 }, need = PL.val(c, 'need'), got = plantL.get(c.id) || 0; return { c, w, need, got, done: need > 0 && got >= need, eta: w.Lh > 0 && got < need ? (need - got) / w.Lh * 60 : null }; });
    const done = rows.filter(r => r.done).length, dry = rows.filter(r => !r.w.Lh && !r.done).length, left = Math.max(0, ...rows.map(r => r.eta || 0));
    h += `<div>Cây đã bố trí: ${done}/${rows.length} đủ nước${left ? ` · còn ${fmtMin(left)}` : ''}${dry ? ` · <b style="color:#ffb4ad">${dry} cây không có béc tưới tới</b>` : ''}<div class="bar"><i class="${done === rows.length ? 'done' : ''}" style="width:${(done / rows.length * 100).toFixed(1)}%"></i></div></div>`;
    const show = rows.filter(r => !r.done).sort((a, b) => (b.eta == null) - (a.eta == null) || (b.eta || 0) - (a.eta || 0)).slice(0, 5);
    for (const r of show) h += `<div style="opacity:.92">· ${esc(r.c.name || PL.spec(r.c).name.split(/[(,–]/)[0].trim())}${r.c.z ? ` (+${fm(r.c.z, 1)} m)` : ''}: ${fm(r.got, r.got < 10 ? 1 : 0)}/${fm(r.need, r.need < 10 ? 1 : 0)} L${r.eta != null ? ` · còn ${fmtMin(r.eta)}` : r.w.Lh ? '' : ' · chưa có béc'}</div>`;
  }
  const pts = emState.filter(s => +s.it.need > 0);
  if (pts.length) {
    const done = pts.filter(s => s.L >= +s.it.need).length, run = pts.filter(s => s.e);
    const q = run.length ? run.reduce((m, s) => m + s.e.q, 0) / run.length : 0;
    const left = run.length ? Math.max(...run.map(s => Math.max(0, +s.it.need - s.L) / s.e.q * 60)) : null;
    h += `<div>Chậu/gốc có nhu cầu riêng: ${done}/${pts.length} đủ nước${left ? ` · còn ${fmtMin(left)}` : ''}${q ? ` · TB ${fm(q, 1)} L/h mỗi béc` : ''}<div class="bar"><i class="${done === pts.length ? 'done' : ''}" style="width:${(done / pts.length * 100).toFixed(1)}%"></i></div></div>`;
  }
  const L = emState.reduce((m, s) => m + s.L, 0);
  h += `<div style="opacity:.8">Đã dùng ${fm(L, L < 10 ? 1 : 0)} L nước</div>`;
  prog.innerHTML = h;
}
const fmtMin = m => m < 1 ? Math.round(m * 60) + ' giây' : m < 90 ? fm(m, m < 10 ? 1 : 0) + ' phút' : fm(m / 60, 1) + ' giờ';

/* ---------- Vòng lặp ---------- */
function frame(ts) {
  requestAnimationFrame(frame);
  if (!visible || !renderer) { lastTs = 0; return; }
  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0; lastTs = ts;
  if (ui.mode === 'timer') refreshSolve(false);
  const dtSim = ui.mode === 'timer' ? (Sim.running ? dt * Sim.speed : 0) : ui.play ? dt * ui.speed : 0;
  if (ui.mode !== 'timer') simT += dtSim;
  const flowing = ui.mode === 'timer' ? true : ui.play;
  if (flowing) for (const s of emState) emit(s, dt);
  stepWater(dt);
  addWater(dtSim);
  if (ts - lastHeat > 120) { lastHeat = ts; if (heats.length) drawHeat(); progRender(); }
  camUpd(persp.aspect);
  sky.position.copy(camera.position);
  gizScale(); posLabs();
  renderer.render(scene, camera);
}
function camUpd(aspect) {
  const t = cam.tgt, c = Math.cos(cam.ph), s = Math.sin(cam.ph), dir = [c * Math.cos(cam.th), s, c * Math.sin(cam.th)];
  const hh = cam.r * Math.tan(persp.fov * Math.PI / 360);
  if (camera === ortho) { ortho.left = -hh * aspect; ortho.right = hh * aspect; ortho.top = hh; ortho.bottom = -hh; ortho.updateProjectionMatrix(); }
  else if (persp.aspect !== aspect) { persp.aspect = aspect; persp.updateProjectionMatrix(); }
  const d = camera === ortho ? Math.max(cam.r, 60) : cam.r;
  camera.position.set(t[0] + d * dir[0], t[1] + d * dir[1], t[2] + d * dir[2]);
  camera.up.set(0, 1, 0); camera.lookAt(t[0], t[1], t[2]);
}
function sig() { const P = window.TuoiPlan; if (!P || !P.doc) return ''; const j = JSON.stringify(P.doc); let h = 5381; for (let i = 0; i < j.length; i++) h = (h * 33 + j.charCodeAt(i)) | 0; return j.length + ':' + h; }
function show() {
  visible = true;
  if (!T) {
    load().then(three => { T = three; msg.remove(); init(); build(); }).catch(() => { msg.textContent = 'Không tải được thư viện 3D (three.js). Kiểm tra kết nối mạng rồi mở lại thẻ này.'; });
    return;
  }
  size();
  if (sig() !== built) build(); else refreshSolve(true);
}
const want = () => window.TuoiDesign ? window.TuoiDesign.shows('3d') : false;
function vis3() { if (want()) show(); else visible = false; }
document.addEventListener('tab:show', vis3);
document.addEventListener('design:layout', () => setTimeout(vis3, 0));
// đối tượng đang chọn trên mặt bằng: tô sáng trong 3D
document.addEventListener('plan:render', () => { if (visible && T) highlight(); });
document.addEventListener('plan:calc', () => { cache.clear(); if (visible && T) { if (sig() !== built) build(); else refreshSolve(true); } });
// ảnh 4K của khung nhìn 3D hiện tại
function shot(w, h) {
  if (!renderer || !T) return Promise.reject(new Error('Mở khung nhìn 3D một lần trước khi xuất ảnh 3D'));
  if (sig() !== built) build();
  const el = renderer.domElement, ow = el.clientWidth || 800, oh = el.clientHeight || 500, pr = renderer.getPixelRatio(), oa = persp.aspect;
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); camUpd(w / h); sky.position.copy(camera.position); if (giz) giz.visible = false; ov.visible = false;
  renderer.render(scene, camera); ov.visible = true; gizmoPlace();
  const url = el.toDataURL('image/png');
  renderer.setPixelRatio(pr); renderer.setSize(ow, oh, false); el.style.width = ow + 'px'; el.style.height = oh + 'px'; camUpd(oa); renderer.render(scene, camera);
  return fetch(url).then(r => r.blob());
}
window.TuoiView3D = { shot, get ready() { return !!renderer; }, tool: k => setT3(k), view: viewCmd, get tool3() { return ed.tool; }, project: p => renderer ? scr(to3(p)) : null };
}
