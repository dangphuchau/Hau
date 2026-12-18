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
function init() {
  renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);
  scene = new T.Scene(); scene.background = new T.Color(0xcfe3ef); scene.fog = new T.Fog(0xcfe3ef, 40, 120);
  camera = new T.PerspectiveCamera(50, 1, 0.05, 400);
  scene.add(new T.HemisphereLight(0xffffff, 0x6b7f5a, 0.85));
  sun = new T.DirectionalLight(0xffffff, 0.85); sun.position.set(8, 18, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; scene.add(sun); scene.add(sun.target);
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
  let down = null, pdrag = null;
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); mode = pts.size === 2 ? 'two' : e.button === 2 || e.shiftKey ? 'pan' : 'rot'; lx = e.clientX; ly = e.clientY; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    down = pts.size === 1 && e.button === 0 ? [e.clientX, e.clientY] : null;
    if (ui.place === 'move' && down) { const h = hitAny(e); if (h && h.t !== 'pipe') { const P = window.TuoiPlan; P.select(h.t, h.id); pdrag = { t: h.t, id: h.id, obj: h.obj, y: h.point.y, p0: h.point.clone(), o0: h.obj.position.clone() }; mode = null; el.style.cursor = 'grabbing'; } }
  });
  el.addEventListener('pointermove', e => {
    if (pdrag) { const q = rayPlane(e, pdrag.y); if (q) pdrag.obj.position.set(pdrag.o0.x + q.x - pdrag.p0.x, pdrag.o0.y, pdrag.o0.z + q.z - pdrag.p0.z); return; }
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
  const up = e => {
    if (pdrag) {
      const o = pdrag.obj.position, dx = +(o.x - pdrag.o0.x).toFixed(3), dy = +(o.z - pdrag.o0.z).toFixed(3), sel = { t: pdrag.t, id: pdrag.id }; pdrag = null; el.style.cursor = 'grab'; pts.delete(e.pointerId); mode = null;
      const P = window.TuoiPlan;
      if (Math.hypot(dx, dy) > 1e-3) { P.snapshot(); P.mover([sel]).apply([dx, dy, 0]); P.commit(); P.toast(`Đã dời ${fm(Math.hypot(dx, dy), 2)} m (ống nối đi theo)`); }
      return;
    }
    if (down && e.type === 'pointerup' && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { if (ui.place) placeAt(e); else { const h = hitAny(e); window.TuoiPlan.select(h ? h.t : null, h ? h.id : null); } }
    down = null;
    pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size) mode = null; else { const p = [...pts.values()][0]; lx = p[0]; ly = p[1]; mode = 'rot'; } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); cam.r = Math.max(1.5, Math.min(150, cam.r * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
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
    const h = new T.Box3Helper(b, 0xff7a1a); hiGroup.add(h);
  }
}
function placeAt(e) {
  const P = window.TuoiPlan;
  if (ui.place === 'del') { const h = hitPlant(e); if (h) { const id = h.userData.plantId; P.edit(d => { d.plants = d.plants.filter(c => c.id !== id); }); } return; }
  if (ui.place !== 'add') return;
  const hits = ray(e).intersectObjects(pick, false); if (!hits.length) return;
  const q = hits[0].point, z = Math.max(0, +hits[0].object.userData.deck || 0);
  P.edit(d => { d.plants.push(P.plant(ui.plant, +q.x.toFixed(3), +q.z.toFixed(3), +z.toFixed(2))); });
  P.toast('Đã đặt ' + PL.PLANTS[ui.plant].name.split(/[(,–]/)[0].trim() + ' tại cao độ ' + fm(z, 2) + ' m');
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
  cache.clear(); plantObj.clear(); pick = []; selObj = []; hiGroup = null;
  // cao độ nền: chân béc thấp nhất (công trình nhiều tầng: sàn tầng thấp nhất)
  const ems = plan.items.filter(i => i.kind === 'emitter'), lv = (plan.levels || []).slice().sort((a, b) => a.z - b.z);
  floorY = ems.length ? Math.min(...ems.map(i => (+i.z || 0) - ((C.EMITTERS[i.em] || {}).h || 0))) : 0;
  if (lv.length) floorY = Math.min(floorY, lv[0].z, 0);
  floorY = Math.round(floorY * 20) / 20;
  const B = bounds(), pad = 2;
  const gx = B[0] - pad, gy = B[1] - pad, gw = B[2] - B[0] + 2 * pad, gh = B[3] - B[1] + 2 * pad;
  // đất
  const ground = new T.Mesh(new T.PlaneGeometry(gw + 40, gh + 40), mat(0x8f9a78)); ground.rotation.x = -Math.PI / 2; ground.position.set(gx + gw / 2, -0.01, gy + gh / 2); ground.userData.deck = 0; ground.receiveShadow = true; world.add(ground); pick.push(ground);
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
    sl.position.set((x0 + x1) / 2, z - 0.06, (y0 + y1) / 2); sl.userData.deck = z; world.add(sl); pick.push(sl);
  }
  if (floorY > 0.4 && !lv.length) { // khối nhà bên dưới sàn
    const hb = new T.Mesh(new T.BoxGeometry(B[2] - B[0] + 0.2, floorY, B[3] - B[1] + 0.2), new T.MeshStandardMaterial({ color: 0xe8e1d6, transparent: true, opacity: 0.55 }));
    hb.position.set((B[0] + B[2]) / 2, floorY / 2 - 0.01, (B[1] + B[3]) / 2); world.add(hb);
  }
  if (!lv.length || floorY > 0.3) { const slab = new T.Mesh(new T.PlaneGeometry(B[2] - B[0] + 0.2, B[3] - B[1] + 0.2), mat(floorY > 0.4 ? 0xcfc8bb : 0xc9b48f)); slab.rotation.x = -Math.PI / 2; slab.position.set((B[0] + B[2]) / 2, floorY + 0.002, (B[1] + B[3]) / 2); slab.userData.deck = floorY; world.add(slab); pick.push(slab); }
  // vùng tưới (có lỗ khoét) + cây minh họa
  for (const a of plan.areas) {
    const sh = new T.Shape(a.pts.map(p => new T.Vector2(p[0], -p[1])));
    for (const hl of a.holes || []) sh.holes.push(new T.Path(hl.pts.map(p => new T.Vector2(p[0], -p[1]))));
    const az = a.z != null ? +a.z : floorY;
    const m = new T.Mesh(new T.ShapeGeometry(sh), mat(/cỏ/i.test(a.plant || a.name) ? 0x6fae4f : 0x7a5a3a)); m.rotation.x = -Math.PI / 2; m.position.y = az + 0.006; m.userData.deck = az; world.add(m); pick.push(m);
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
    const m = new T.Mesh(sp.inline ? new T.SphereGeometry(0.012, 6, 4) : new T.CylinderGeometry(0.018, 0.025, 0.06, 8), new T.MeshStandardMaterial({ color: 0x9aa7b2 }));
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
// dựng cây theo dáng: chậu, cây gỗ, cau, bụi, treo, dây leo…
function makePlant(c) {
  const sp = PL.spec(c), d = Math.max(0.08, PL.val(c, 'd')), h = Math.max(0.05, PL.val(c, 'h')), g = new T.Group();
  const leaf = mat(sp.leaf || 0x3f8f3f), trunk = mat(0x6b4a2b), potM = mat(0xb35a2e);
  const add = (geo, m, x, y, z, sx, sy, sz) => { const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); if (sx) o.scale.set(sx, sy, sz); g.add(o); return o; };
  let y0 = 0;
  if (sp.form === 'hanging') {
    const hz = c.hang == null ? sp.hang || 2 : +c.hang, pr = Math.max(0.08, d * 0.3);
    g.add(cyl([0, hz + 0.12, 0], [0, hz + 0.7, 0], 0.003, mat(0x555555)));
    add(new T.CylinderGeometry(pr, pr * 0.7, 0.14, 12), potM, 0, hz + 0.05);
    add(new T.ConeGeometry(d / 2, 0.45, 9), leaf, 0, hz - 0.12).rotation.x = Math.PI;
    if (sp.flower) for (let k = 0; k < 4; k++) add(new T.SphereGeometry(0.03, 6, 4), mat(sp.flower), Math.cos(k * 1.6) * d * 0.3, hz - 0.05, Math.sin(k * 1.6) * d * 0.3);
  } else {
    if (sp.pot) { const ph = sp.form === 'bonsai' ? 0.09 : Math.min(0.45, h * 0.4), pr = Math.max(0.07, sp.form === 'bonsai' ? d * 0.45 : d * 0.32); add(new T.CylinderGeometry(pr, pr * 0.78, ph, 16), potM, 0, ph / 2); y0 = ph; }
    const H = Math.max(0.05, h - y0);
    if (sp.form === 'tree' || sp.form === 'bonsai') {
      const cr = d / 2, sy = Math.min(1, H * 0.55 / cr);
      g.add(cyl([0, y0, 0], [0, y0 + H - cr * sy, 0], Math.max(0.015, d * 0.045), trunk));
      add(new T.SphereGeometry(cr, 14, 10), leaf, 0, y0 + H - cr * sy, 0, 1, sy, 1);
    } else if (sp.form === 'palm') {
      const top = y0 + H * 0.85; g.add(cyl([0, y0, 0], [0, top, 0], Math.max(0.03, d * 0.035), mat(0x8a7a5a)));
      for (let k = 0; k < 8; k++) { const f = add(new T.BoxGeometry(d * 0.5, 0.02, 0.12), leaf, Math.cos(k * 0.785) * d * 0.22, top, Math.sin(k * 0.785) * d * 0.22); f.rotation.y = -k * 0.785; f.rotation.z = -0.45; }
    } else if (sp.form === 'bamboo') {
      for (let k = 0; k < 6; k++) { const a = k * 1.05, r = d * 0.25 * (k % 2 ? 1 : 0.5); g.add(cyl([Math.cos(a) * r, y0, Math.sin(a) * r], [Math.cos(a) * r * 1.4, y0 + H, Math.sin(a) * r * 1.4], 0.015, mat(0x8fb35a))); }
      add(new T.SphereGeometry(d / 2, 10, 8), leaf, 0, y0 + H * 0.8, 0, 1, 0.8, 1);
    } else if (sp.form === 'hedge') add(new T.BoxGeometry(Math.max(0.6, d * 1.6), H, d * 0.7), leaf, 0, y0 + H / 2);
    else if (sp.form === 'succulent') add(new T.CylinderGeometry(d * 0.25, d * 0.3, H, 10), leaf, 0, y0 + H / 2);
    else if (sp.form === 'vine') { g.add(cyl([0, y0, 0], [0, y0 + H, 0], 0.008, mat(0x9b8a6a))); add(new T.CylinderGeometry(d * 0.3, d * 0.35, H * 0.85, 10), leaf, 0, y0 + H * 0.5); }
    else if (sp.form === 'grass') add(new T.CylinderGeometry(d / 2, d / 2, 0.04, 20), leaf, 0, y0 + 0.02);
    else add(new T.SphereGeometry(d / 2, 12, 9), leaf, 0, y0 + H / 2, 0, 1, Math.max(0.25, H / d), 1);
    if (sp.flower) for (let k = 0; k < 6; k++) add(new T.SphereGeometry(Math.max(0.02, d * 0.06), 6, 4), mat(sp.flower), Math.cos(k * 1.1) * d * 0.33, y0 + H * (0.65 + 0.06 * (k % 3)), Math.sin(k * 1.1) * d * 0.33);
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
  const leaf = new T.SphereGeometry(pot ? 0.16 : 0.09, 8, 6);
  const list = [];
  for (let y = y0 + step / 2; y < y1; y += step) for (let x = x0 + step / 2; x < x1; x += step) if (SH.inArea([x, y], { pts: a.pts, holes: a.holes })) list.push([x + (Math.sin(x * 12.9 + y * 7.1) * 0.06), y + Math.cos(x * 3.7 + y * 9.3) * 0.06]);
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
    const pw = R && R.ok && !R.none ? N.plantWater(P.G, R, (plan.plants || []).map(c => Object.assign({}, c, { root: PL.val(c, 'root'), need: PL.val(c, 'need'), h: PL.top(c) }))) : [];
    cache.set(k, { key: k, R, irr, pw, byId: new Map((R && R.emitters || []).map(e => [e.id, e])) });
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
    <button type="button" data-h="view">Nhìn từ trên</button><button type="button" data-h="home">Vừa khung</button>
    <span class="hsep"></span>
    <select data-h="plant" aria-label="Loại cây để đặt">${PL.GROUPS.map(g => `<optgroup label="${esc(g)}">${Object.values(PL.PLANTS).filter(p => p.group === g).map(p => `<option value="${p.key}"${p.key === ui.plant ? ' selected' : ''}>${esc(p.name.split(/[(]/)[0].trim())}</option>`).join('')}</optgroup>`).join('')}</select>
    <button type="button" data-h="pl-add" aria-pressed="${ui.place === 'add'}">Đặt cây</button><button type="button" data-h="pl-move" aria-pressed="${ui.place === 'move'}" title="Kéo cây, béc, thiết bị trên mặt phẳng ngang">Dời</button><button type="button" data-h="pl-del" aria-pressed="${ui.place === 'del'}">Xóa cây</button>
    ${ui.place ? `<span class="hhint">${{ add: 'Nhấp lên nền, sàn hoặc vùng để đặt cây', move: 'Kéo cây, béc, thiết bị tới vị trí mới; ống nối đi theo', del: 'Nhấp vào cây để xóa' }[ui.place]}</span>` : ''}`;
}
function onHud(e) {
  const t = e.target.closest('[data-h]'); if (!t) return;
  const k = t.dataset.h;
  if (e.type === 'click' && k === 'play') { ui.play = !ui.play; if (ui.mode === 'timer') Sim.running = ui.play; hudRender(); }
  if (e.type === 'change' && k === 'speed') { ui.speed = +t.value; if (ui.mode === 'timer') Sim.speed = ui.speed; }
  if (e.type === 'change' && k === 'mode') { ui.mode = t.value; if (ui.mode === 'timer') { Sim.running = ui.play; Sim.speed = Math.max(ui.speed, 60); ui.speed = Sim.speed; } refreshSolve(true); }
  if (e.type === 'click' && k === 'dry') { for (const h of heats) h.mm.fill(0); simT = 0; for (const s of emState) s.L = 0; plantL.clear(); drawHeat(); }
  if (e.type === 'click' && k === 'view') { cam.ph = cam.ph > 1.3 ? 0.95 : 1.5; }
  if (e.type === 'click' && k === 'home') home();
  if (e.type === 'click' && /^pl-/.test(k)) { const m = k.slice(3); ui.place = ui.place === m ? '' : m; renderer.domElement.style.cursor = ui.place === 'add' ? 'copy' : ui.place === 'del' ? 'not-allowed' : ui.place === 'move' ? 'grab' : ''; hudRender(); }
  if (e.type === 'change' && k === 'plant') { ui.plant = t.value; if (!ui.place) { ui.place = 'add'; renderer.domElement.style.cursor = 'copy'; hudRender(); } }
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
  const t = cam.tgt, c = Math.cos(cam.ph), s = Math.sin(cam.ph);
  camera.position.set(t[0] + cam.r * c * Math.cos(cam.th), t[1] + cam.r * s, t[2] + cam.r * c * Math.sin(cam.th));
  camera.lookAt(t[0], t[1], t[2]);
  renderer.render(scene, camera);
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
  const el = renderer.domElement, ow = el.clientWidth || 800, oh = el.clientHeight || 500, pr = renderer.getPixelRatio(), oa = camera.aspect;
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const url = el.toDataURL('image/png');
  renderer.setPixelRatio(pr); renderer.setSize(ow, oh, false); el.style.width = ow + 'px'; el.style.height = oh + 'px'; camera.aspect = oa; camera.updateProjectionMatrix(); renderer.render(scene, camera);
  return fetch(url).then(r => r.blob());
}
window.TuoiView3D = { shot, get ready() { return !!renderer; } };
}
