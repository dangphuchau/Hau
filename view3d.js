/* Thẻ "Mô phỏng 3D": dựng mặt bằng thành không gian 3D, hạt nước theo kiểu béc, bản đồ lượng nước đã tưới */
{
const C = window.TuoiCatalog, N = window.TuoiNet, M = window.TuoiModel, Sim = window.TuoiSim;
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fm = (v, d) => M.fmt(v, d == null ? 1 : d);
const box = $('#v3'), msg = $('#v3msg');
const SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let T = null, loading = null, visible = false;
let renderer, scene, camera, world, water, hud, prog, leg;
const cam = { th: -0.9, ph: 0.95, r: 14, tgt: [0, 0, 0] };
const ui = { mode: 'all', play: true, speed: 60 };
let plan = null, G = null, cache = new Map(), cur = null, heat = null, emState = [], floorY = 0, built = '';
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
function init() {
  renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  box.appendChild(renderer.domElement);
  scene = new T.Scene(); scene.background = new T.Color(0xcfe3ef); scene.fog = new T.Fog(0xcfe3ef, 40, 120);
  camera = new T.PerspectiveCamera(50, 1, 0.05, 400);
  scene.add(new T.HemisphereLight(0xffffff, 0x6b7f5a, 0.85));
  const sun = new T.DirectionalLight(0xffffff, 0.75); sun.position.set(8, 18, 6); scene.add(sun);
  hud = document.createElement('div'); hud.className = 'hud'; box.appendChild(hud);
  prog = document.createElement('div'); prog.className = 'prog'; box.appendChild(prog);
  leg = document.createElement('div'); leg.className = 'v3leg'; leg.innerHTML = `Lượng nước đã tưới<div class="gr"></div><div style="display:flex;justify-content:space-between"><span>0</span><span>5</span><span>10+ mm</span></div>`; box.appendChild(leg);
  controls();
  hud.addEventListener('click', onHud); hud.addEventListener('change', onHud);
  new ResizeObserver(size).observe(box); size();
  requestAnimationFrame(frame);
}
function size() {
  if (!renderer) return;
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
function controls() {
  const el = renderer.domElement, pts = new Map();
  let mode = null, lx = 0, ly = 0, pinch = 0;
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); mode = pts.size === 2 ? 'two' : e.button === 2 || e.shiftKey ? 'pan' : 'rot'; lx = e.clientX; ly = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (mode === 'two' && pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) cam.r = Math.max(1.5, Math.min(150, cam.r * pinch / d)); pinch = d;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; pan(mx - lx, my - ly); lx = mx; ly = my; return;
    }
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (mode === 'rot') { cam.th -= dx * 0.006; cam.ph = Math.max(0.08, Math.min(1.52, cam.ph - dy * 0.006)); }
    else if (mode === 'pan') pan(dx, dy);
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) mode = null; else { const p = [...pts.values()][0]; lx = p[0]; ly = p[1]; mode = 'rot'; } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); cam.r = Math.max(1.5, Math.min(150, cam.r * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
}
function pan(dx, dy) {
  // dời điểm nhìn trên mặt phẳng ngang theo hướng màn hình
  const k = cam.r * 0.0017, c = Math.cos(cam.th), s = Math.sin(cam.th);
  cam.tgt[0] -= s * dx * k; cam.tgt[2] += c * dx * k;
  cam.tgt[0] -= c * dy * k; cam.tgt[2] -= s * dy * k;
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
  cache.clear();
  // cao độ nền: chân béc thấp nhất
  const ems = plan.items.filter(i => i.kind === 'emitter');
  floorY = ems.length ? Math.min(...ems.map(i => (+i.z || 0) - ((C.EMITTERS[i.em] || {}).h || 0))) : 0;
  floorY = Math.round(floorY * 20) / 20;
  const B = bounds(), pad = 2;
  const gx = B[0] - pad, gy = B[1] - pad, gw = B[2] - B[0] + 2 * pad, gh = B[3] - B[1] + 2 * pad;
  // đất
  const ground = new T.Mesh(new T.PlaneGeometry(gw + 40, gh + 40), mat(0x8f9a78)); ground.rotation.x = -Math.PI / 2; ground.position.set(gx + gw / 2, -0.01, gy + gh / 2); world.add(ground);
  if (floorY > 0.4) { // khối nhà bên dưới sàn
    const hb = new T.Mesh(new T.BoxGeometry(B[2] - B[0] + 0.2, floorY, B[3] - B[1] + 0.2), new T.MeshStandardMaterial({ color: 0xe8e1d6, transparent: true, opacity: 0.55 }));
    hb.position.set((B[0] + B[2]) / 2, floorY / 2 - 0.01, (B[1] + B[3]) / 2); world.add(hb);
  }
  const slab = new T.Mesh(new T.PlaneGeometry(B[2] - B[0] + 0.2, B[3] - B[1] + 0.2), mat(floorY > 0.4 ? 0xcfc8bb : 0xc9b48f)); slab.rotation.x = -Math.PI / 2; slab.position.set((B[0] + B[2]) / 2, floorY + 0.002, (B[1] + B[3]) / 2); world.add(slab);
  // vùng tưới + cây
  for (const a of plan.areas) {
    const sh = new T.Shape(a.pts.map(p => new T.Vector2(p[0], -p[1])));
    const m = new T.Mesh(new T.ShapeGeometry(sh), mat(/cỏ/i.test(a.plant || a.name) ? 0x6fae4f : 0x7a5a3a)); m.rotation.x = -Math.PI / 2; m.position.y = floorY + 0.006; world.add(m);
    plants(a);
  }
  // tường
  for (const w of plan.walls) for (let i = 0; i + 1 < w.pts.length; i++) {
    const a = w.pts[i], b = w.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
    const t = +w.t || 0.2, h = +w.h || 2.8;
    const m = new T.Mesh(new T.BoxGeometry(L + t, h, t), mat(0xf1ece4));
    m.position.set((a[0] + b[0]) / 2, floorY + h / 2, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]); world.add(m);
  }
  // ống
  for (const p of plan.pipes) {
    const pp = C.PIPES[p.type]; if (!pp) continue;
    const m = mat(/^pvc/.test(p.type) ? 0xb8c2c9 : /^ppr/.test(p.type) ? 0x3c9a62 : /^pu/.test(p.type) ? 0x5a9ccb : 0x222a30);
    for (let i = 0; i + 1 < p.pts.length; i++) { const a = p.pts[i], b = p.pts[i + 1], o = cyl(W3(a[0], a[1], (a[2] || 0) + 0.01), W3(b[0], b[1], (b[2] || 0) + 0.01), Math.max(0.006, pp.od / 2000) * 1.4, m); if (o) world.add(o); }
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
      else if (it.src === 'well') { const b = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.5, 20, 1, true), mat(0x9e9e9e)); b.position.y = 0.25; g.add(b); }
      else {
        const cap = +it.cap || 1000, tk = C.TANKS.find(t => t.L >= cap) || { d: cap <= 30 ? 0.3 : cap <= 120 ? 0.5 : 1.2, h: cap <= 30 ? 0.4 : cap <= 120 ? 0.6 : 1.6 };
        const r = (tk.d || 0.8) / 2, h = tk.h || 1.2, wl = Math.min(h, +it.water || h * 0.8);
        const shell = new T.Mesh(new T.CylinderGeometry(r, r, h, 24), new T.MeshStandardMaterial({ color: it.src === 'roof' ? 0x3d7fc4 : 0x8aa0b0, transparent: true, opacity: 0.35 })); shell.position.y = h / 2; g.add(shell);
        const wt = new T.Mesh(new T.CylinderGeometry(r * 0.96, r * 0.96, wl, 24), new T.MeshStandardMaterial({ color: 0x2f8fd6, transparent: true, opacity: 0.6 })); wt.position.y = wl / 2; g.add(wt);
        if (it.src === 'roof' && it.z > floorY + 1) { const st2 = new T.Mesh(new T.BoxGeometry(r * 2.2, it.z - floorY, r * 2.2), new T.MeshStandardMaterial({ color: 0xd8d2c8, transparent: true, opacity: 0.4 })); st2.position.y = -(it.z - floorY) / 2; g.add(st2); }
      }
    } else if (it.kind === 'valve') { const b = new T.Mesh(new T.BoxGeometry(0.12, 0.08, 0.08), mat(0x1d7a38)); b.position.y = 0.04; g.add(b); const s = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.08, 12), mat(0x222222)); s.position.y = 0.12; g.add(s); }
    else if (it.kind === 'timer') { const b = new T.Mesh(new T.BoxGeometry(0.2, 0.25, 0.07), mat(0x2b3940)); g.add(b); }
    else if (it.kind === 'sensor') { const b = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 12), mat(0xf4f4f4)); g.add(b); }
    else if (it.kind === 'tankP') { const b = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), mat(0xd63b30)); b.scale.y = 1.5; b.position.y = 0.2; g.add(b); }
    else { const b = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.07), mat(it.kind === 'prv' ? 0xb45309 : it.kind === 'filter' ? 0x1d6fa5 : 0x555555)); b.position.y = 0.035; g.add(b); }
    world.add(g);
  }
  // béc
  emState = [];
  for (const it of ems) {
    const sp = C.EMITTERS[it.em] || { pat: 'drip', h: 0.2, r: 0.2 };
    const m = new T.Mesh(sp.inline ? new T.SphereGeometry(0.012, 6, 4) : new T.CylinderGeometry(0.018, 0.025, 0.06, 8), new T.MeshStandardMaterial({ color: 0x9aa7b2 }));
    const p = W3(it.x, it.y, +it.z || 0); m.position.set(p[0], p[1] + (sp.inline ? 0 : 0.03), p[2]); world.add(m);
    if (!sp.inline && sp.h > 0.15) { const st2 = cyl(W3(it.x, it.y, (+it.z || 0) - sp.h), W3(it.x, it.y, +it.z || 0), 0.004, mat(0x333333)); if (st2) world.add(st2); }
    emState.push({ it, sp, mesh: m, acc: 0, L: 0 });
  }
  // nước
  if (water) { scene.remove(water.pts); water.pts.geometry.dispose(); }
  water = makeWater();
  scene.add(water.pts);
  initHeat(gx, gy, gw, gh);
  // camera
  cam.tgt = [(B[0] + B[2]) / 2, floorY, (B[1] + B[3]) / 2];
  cam.r = Math.max(4, Math.hypot(B[2] - B[0], B[3] - B[1]) * 1.15);
  built = JSON.stringify(plan).length + ':' + plan.items.length;
  refreshSolve(true);
}
function bounds() {
  const P = [];
  for (const o of [...plan.walls, ...plan.areas, ...plan.pipes]) for (const p of o.pts) P.push(p);
  for (const i of plan.items) if (i.kind !== 'source' || i.src !== 'roof') P.push([i.x, i.y]);
  if (!P.length) return [0, 0, 6, 6];
  return [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
}
function plants(a) {
  const A = N.polyArea(a.pts); if (A <= 0) return;
  const name = (a.plant || a.name || '').toLowerCase();
  if (/cỏ/.test(name)) return;
  const xs = a.pts.map(p => p[0]), ys = a.pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pot = /chậu|lan/.test(name), step = pot ? 0.55 : /rau/.test(name) ? 0.3 : 0.45;
  const geo = pot ? new T.CylinderGeometry(0.12, 0.09, 0.22, 10) : new T.ConeGeometry(0.1, 0.25, 7);
  const leaf = new T.SphereGeometry(pot ? 0.16 : 0.09, 8, 6);
  const list = [];
  for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) if (N.inPoly([x, y], a.pts)) list.push([x + (Math.sin(x * 12.9 + y * 7.1) * 0.06), y + Math.cos(x * 3.7 + y * 9.3) * 0.06]);
  if (!list.length || list.length > 1500) return;
  const im = new T.InstancedMesh(geo, mat(pot ? 0xb35a2e : 0x3d8b3d), list.length), im2 = new T.InstancedMesh(leaf, mat(/hoa/.test(name) ? 0xd9488a : 0x4fa34a), list.length);
  const o = new T.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], floorY + (pot ? 0.11 : 0.12), p[1]); o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.position.y = floorY + (pot ? 0.32 : 0.26); const s = 0.8 + 0.4 * Math.abs(Math.sin(i * 1.7)); o.scale.set(s, s, s); o.updateMatrix(); im2.setMatrixAt(i, o.matrix); });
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
    cache.set(k, { key: k, R, irr, byId: new Map((R && R.emitters || []).map(e => [e.id, e])) });
  }
  cur = cache.get(k);
  for (const s of emState) {
    const e = cur.byId.get(s.it.id), st = e ? e.st : 'off';
    s.e = e && e.st !== 'off' && e.q > 0 ? e : null;
    s.mesh.material.color.setHex({ ok: 0x2fbf5b, low: 0xf0a400, dry: 0xe0352b, high: 0xc04fd8, off: 0x9aa7b2 }[st] || 0x9aa7b2);
    s.stamp = null;
  }
  hudRender();
}

/* ---------- Hạt nước ---------- */
const MAXP = 9000;
function makeWater() {
  const pos = new Float32Array(MAXP * 3), g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const m = new T.PointsMaterial({ color: 0x1e7fe0, size: 0.06, transparent: true, opacity: 0.9, depthWrite: false });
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
  const sp = s.sp, it = s.it, p = W3(it.x, it.y, +it.z || 0), fl = floorY + 0.01;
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

/* ---------- Bản đồ lượng nước (mm) ---------- */
function initHeat(gx, gy, gw, gh) {
  const cs = Math.max(0.05, Math.sqrt(gw * gh / 40000));
  const nx = Math.ceil(gw / cs), ny = Math.ceil(gh / cs);
  const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
  const tex = new T.CanvasTexture(cv); tex.magFilter = T.LinearFilter;
  const m = new T.Mesh(new T.PlaneGeometry(nx * cs, ny * cs), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(gx + nx * cs / 2, floorY + 0.012, gy + ny * cs / 2);
  world.add(m);
  heat = { gx, gy, cs, nx, ny, mm: new Float32Array(nx * ny), cv, ctx: cv.getContext('2d'), tex, img: null };
  heat.img = heat.ctx.createImageData(nx, ny);
  // ô thuộc từng vùng
  heat.areas = plan.areas.map(a => { const cells = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (N.inPoly([gx + (i + 0.5) * cs, gy + (j + 0.5) * cs], a.pts)) cells.push(j * nx + i); return { a, cells }; });
  simT = 0;
  for (const s of emState) s.L = 0;
}
function stampOf(s) {
  // danh sách ô + trọng số (mm trên mỗi lít)
  const h = heat, sp = s.sp, it = s.it, e = s.e;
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
  return { cells, ws };
}
function addWater(dtSim) {
  if (!heat || dtSim <= 0) return;
  for (const s of emState) {
    if (!s.e) continue;
    const L = s.e.q * dtSim / 3600; s.L += L;
    if (!s.stamp) s.stamp = stampOf(s);
    const { cells, ws } = s.stamp;
    for (let k = 0; k < cells.length; k++) heat.mm[cells[k]] += L * ws[k];
  }
}
function drawHeat() {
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
    <button type="button" data-h="view">Nhìn từ trên</button>`;
}
function onHud(e) {
  const t = e.target.closest('[data-h]'); if (!t) return;
  const k = t.dataset.h;
  if (e.type === 'click' && k === 'play') { ui.play = !ui.play; if (ui.mode === 'timer') Sim.running = ui.play; hudRender(); }
  if (e.type === 'change' && k === 'speed') { ui.speed = +t.value; if (ui.mode === 'timer') Sim.speed = ui.speed; }
  if (e.type === 'change' && k === 'mode') { ui.mode = t.value; if (ui.mode === 'timer') { Sim.running = ui.play; Sim.speed = Math.max(ui.speed, 60); ui.speed = Sim.speed; } refreshSolve(true); }
  if (e.type === 'click' && k === 'dry') { heat.mm.fill(0); simT = 0; for (const s of emState) s.L = 0; drawHeat(); }
  if (e.type === 'click' && k === 'view') { cam.ph = cam.ph > 1.3 ? 0.95 : 1.5; }
}
function progRender() {
  if (!prog || !cur) return;
  const clk = $('#v3clk');
  if (clk) clk.textContent = ui.mode === 'timer' ? `${Sim.dayName(Sim.t)} ${Sim.hhmmss(Sim.t)}` : `${String(Math.floor(simT / 3600)).padStart(2, '0')}:${String(Math.floor(simT / 60) % 60).padStart(2, '0')}:${String(Math.floor(simT % 60)).padStart(2, '0')}`;
  let h = `<b>${cur.key === 'none' ? 'Không khu nào đang tưới' : cur.key === 'all' ? 'Tất cả khu đang tưới' : 'Khu ' + cur.key.slice(1) + ' đang tưới'}${cur.R && cur.R.Q ? ` · ${fm(cur.R.Q / 60, 2)} L/ph` : ''}</b>`;
  if (heat) for (const { a, cells } of heat.areas) {
    if (!cells.length) continue;
    let s = 0; for (const c of cells) s += heat.mm[c];
    const avg = s / cells.length, need = +a.need || 0, ir = cur.irr && cur.irr.areas.find(x => x.id === a.id);
    const rate = ir ? ir.rate : 0, pct = need ? Math.min(1, avg / need) : 0;
    const eta = need && rate > 0 && avg < need ? (need - avg) / rate * 60 : null;
    h += `<div>${esc(a.name)}: ${fm(avg, 1)}${need ? ' / ' + fm(need, 1) : ''} mm${avg >= need && need ? ' ✓ đủ' : eta != null ? ` · còn ${fmtMin(eta)}` : rate <= 0 ? ' · không có béc đang tưới' : ''}${ir && ir.minutes ? ` <span style="opacity:.7">(cần ${fmtMin(ir.minutes)}/ngày)</span>` : ''}<div class="bar"><i class="${pct >= 1 ? 'done' : ''}" style="width:${(pct * 100).toFixed(1)}%"></i></div></div>`;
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
  if (ts - lastHeat > 120) { lastHeat = ts; if (heat) drawHeat(); progRender(); }
  const t = cam.tgt, c = Math.cos(cam.ph), s = Math.sin(cam.ph);
  camera.position.set(t[0] + cam.r * c * Math.cos(cam.th), t[1] + cam.r * s, t[2] + cam.r * c * Math.sin(cam.th));
  camera.lookAt(t[0], t[1], t[2]);
  renderer.render(scene, camera);
}
function sig() { const P = window.TuoiPlan; return P && P.doc ? JSON.stringify(P.doc).length + ':' + P.doc.items.length + ':' + P.doc.pipes.length : ''; }
function show() {
  visible = true;
  if (!T) {
    load().then(three => { T = three; msg.remove(); init(); build(); }).catch(() => { msg.textContent = 'Không tải được thư viện 3D (three.js). Kiểm tra kết nối mạng rồi mở lại thẻ này.'; });
    return;
  }
  size();
  if (sig() !== built) build(); else refreshSolve(true);
}
document.addEventListener('tab:show', e => { if (e.detail === 'mo-phong-3d') show(); else visible = false; });
document.addEventListener('plan:calc', () => { cache.clear(); if (visible && T) { if (sig() !== built) build(); else refreshSolve(true); } });
}
