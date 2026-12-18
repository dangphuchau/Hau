/* Thư viện minh họa cảnh quan: cây, sân vườn, công trình, đô thị, công viên.
   Mỗi mẫu có ký hiệu mặt bằng (nhìn từ trên), mặt đứng (nhìn ngang) và khối 3D, cùng kích thước thật (m). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiScene = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const f = v => +(+v).toFixed(3);
  const rnd = seed => { let s = 2166136261; for (const c of String(seed)) s = Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  const sw = (w, d) => f(Math.max(0.006, Math.min(0.03, Math.max(w, d) * 0.006)));

  /* ---------- hình cơ bản ---------- */
  // viền mây (mép lá) quanh elip rx, ry; n chỗ lồi
  function cloud(rx, ry, n, R, cx, cy, amp) {
    cx = cx || 0; cy = cy || 0; amp = amp == null ? 0.1 : amp;
    const P = [];
    for (let i = 0; i < n; i++) { const a = (i + (R() - 0.5) * 0.35) / n * 6.2832, r = 1 - amp * R(); P.push([cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)]); }
    let d = `M${f(P[0][0])} ${f(P[0][1])}`;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], c = Math.hypot(b[0] - a[0], b[1] - a[1]); d += `A${f(c * 0.62)} ${f(c * 0.62)} 0 0 1 ${f(b[0])} ${f(b[1])}`; }
    return d + 'Z';
  }
  function poly(P) { return 'M' + P.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z'; }
  function star(ro, ri, n, rot) { const P = []; for (let i = 0; i < 2 * n; i++) { const a = rot + i / (2 * n) * 6.2832, r = i % 2 ? ri : ro; P.push([r * Math.cos(a), r * Math.sin(a)]); } return poly(P); }
  const rr = (x, y, w, h, r, fill, st, sw0, extra) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(r || 0)}" fill="${fill}"${st ? ` stroke="${st}" stroke-width="${sw0}"` : ''}${extra || ''}/>`;
  const shadowE = (w, d, k) => `<ellipse cx="${f(w * (k || 0.12))}" cy="${f(d * (k || 0.14))}" rx="${f(w / 2)}" ry="${f(d / 2)}" fill="#1b2a14" fill-opacity="0.2"/>`;
  const shadowR = (w, d, k, r) => `<rect x="${f(-w / 2 + w * (k || 0.04) + 0.15)}" y="${f(-d / 2 + 0.2)}" width="${f(w)}" height="${f(d)}" rx="${f(r || 0)}" fill="#1b2a14" fill-opacity="0.22"/>`;

  /* ---------- bảng màu ---------- */
  const GREEN = { dark: '#2f5d23', mid: '#4f8a33', light: '#8cc152', line: '#22441a' };
  const TREES = {
    shade: { c: ['#2d5a22', '#4a8530', '#86bd50'], n: 12 },
    flower_red: { c: ['#3a5f25', '#55893a', '#8fc25a'], fl: ['#e0402b', '#f26b3a', '#c8261b'], n: 12 },
    flower_purple: { c: ['#34592a', '#4f8540', '#8bbd62'], fl: ['#9b59d0', '#b77ee0', '#7d3cb5'], n: 12 },
    flower_yellow: { c: ['#3d6327', '#5a923b', '#9bcc5a'], fl: ['#f5c518', '#ffd84d', '#e8a90c'], n: 11 },
    fruit: { c: ['#2a5421', '#447c2f', '#7fb34b'], fl: ['#f39c12', '#e67e22'], n: 13 },
    bush: { c: ['#3b6b2a', '#5b9a3c', '#9ccf63'], n: 9 },
    bush_flower: { c: ['#3b6b2a', '#5b9a3c', '#9ccf63'], fl: ['#ff5fa2', '#ff8fc0', '#ffffff'], n: 9 },
    topiary: { c: ['#2f6324', '#4f8f35', '#8dc75a'], n: 16, amp: 0.03 }
  };
  const FLOWERS = ['#e84a5f', '#ffd23f', '#f78fb3', '#ffffff', '#a55eea', '#ff9f43'];

  /* ---------- ký hiệu MẶT BẰNG (gốc tại tâm, x theo chiều dài w, y theo chiều rộng d, đơn vị m) ---------- */
  const PLAN = {
    tree(o, w, d, R, v) {
      const T = TREES[v.tone || 'shade'], [c0, c1, c2] = T.c, rx = w / 2, ry = d / 2, s = sw(w, d);
      let g = shadowE(w, d, 0.16) + `<path d="${cloud(rx, ry, T.n, R, 0, 0, T.amp)}" fill="${c0}" stroke="#1e3b15" stroke-width="${s}"/>`;
      for (let i = 0; i < 6; i++) { const a = R() * 6.28, q = R() * 0.42; g += `<path d="${cloud(rx * (0.3 + R() * 0.14), ry * (0.3 + R() * 0.14), 7, R, rx * q * Math.cos(a), ry * q * Math.sin(a), 0.12)}" fill="${c1}" fill-opacity="0.9"/>`; }
      for (let i = 0; i < 4; i++) { const a = 3.4 + R() * 1.6, q = 0.2 + R() * 0.35; g += `<circle cx="${f(rx * q * Math.cos(a))}" cy="${f(ry * q * Math.sin(a))}" r="${f(Math.min(rx, ry) * (0.1 + R() * 0.12))}" fill="${c2}" fill-opacity="0.8"/>`; }
      if (T.fl) for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 0.85; g += `<circle cx="${f(rx * q * Math.cos(a))}" cy="${f(ry * q * Math.sin(a))}" r="${f(Math.min(rx, ry) * (0.026 + R() * 0.022))}" fill="${T.fl[i % T.fl.length]}"/>`; }
      if (v.trunk !== false) g += `<circle r="${f(Math.min(rx, ry) * 0.05)}" fill="#5a3d22" fill-opacity="0.55"/>`;
      return g;
    },
    palm(o, w, d, R, v) {
      const r = Math.min(w, d) / 2, n = v.n || 11, s = sw(w, d);
      let g = shadowE(w, d, 0.18);
      for (let i = 0; i < n; i++) {
        const a = i / n * 360 + R() * 14, L = r * (0.82 + R() * 0.18), wd = r * (v.wide || 0.16);
        g += `<g transform="rotate(${f(a)})"><path d="M0 0Q${f(L * 0.45)} ${f(-wd)} ${f(L)} 0Q${f(L * 0.45)} ${f(wd)} 0 0Z" fill="${i % 2 ? '#4f8f34' : '#3f7a2b'}" stroke="#2a5520" stroke-width="${s}"/><path d="M0 0L${f(L * 0.97)} 0" stroke="#a7cf6e" stroke-width="${f(s * 0.8)}"/>`;
        for (let k = 1; k < 6; k++) { const x = L * k / 6.3; g += `<path d="M${f(x)} 0l${f(L * 0.08)} ${f(-wd * 0.9)}M${f(x)} 0l${f(L * 0.08)} ${f(wd * 0.9)}" stroke="#2a5520" stroke-width="${f(s * 0.5)}"/>`; }
        g += '</g>';
      }
      return g + `<circle r="${f(r * 0.09)}" fill="#7a5a32" stroke="#4d3820" stroke-width="${s}"/>`;
    },
    conifer(o, w, d, R) {
      const r = Math.min(w, d) / 2, s = sw(w, d);
      return shadowE(w, d, 0.16) + `<path d="${star(r, r * 0.72, 18, R())}" fill="#1f4f2f" stroke="#173b23" stroke-width="${s}"/><path d="${star(r * 0.72, r * 0.5, 14, R() + 0.3)}" fill="#2f6b40"/><path d="${star(r * 0.42, r * 0.28, 10, R())}" fill="#4d8f5a"/><circle cx="${f(-r * 0.15)}" cy="${f(-r * 0.15)}" r="${f(r * 0.12)}" fill="#7bb37f" fill-opacity="0.7"/>`;
    },
    hedge(o, w, d, R) {
      const P = [], st = Math.max(0.18, Math.min(w, d) * 0.45), s = sw(w, d), ed = [[-w / 2, -d / 2, w / 2, -d / 2], [w / 2, -d / 2, w / 2, d / 2], [w / 2, d / 2, -w / 2, d / 2], [-w / 2, d / 2, -w / 2, -d / 2]];
      for (const [x0, y0, x1, y1] of ed) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / st)); for (let i = 0; i < n; i++) { const t = i / n, j = (R() - 0.5) * st * 0.15; P.push([x0 + (x1 - x0) * t + j, y0 + (y1 - y0) * t + j]); } }
      let p = `M${f(P[0][0])} ${f(P[0][1])}`; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = Math.hypot(b[0] - a[0], b[1] - a[1]); p += `A${f(c * 0.6)} ${f(c * 0.6)} 0 0 1 ${f(b[0])} ${f(b[1])}`; }
      let g = shadowR(w, d, 0.02, d / 2) + `<path d="${p}Z" fill="#2f6326" stroke="#1f4219" stroke-width="${s}"/>`;
      const n = Math.max(2, Math.round(w / (d * 0.8)));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; g += `<path d="${cloud(w / n * 0.42, d * 0.32, 7, R, x, (R() - 0.5) * d * 0.15, 0.12)}" fill="#4c8c35" fill-opacity="0.9"/><circle cx="${f(x - w / n * 0.12)}" cy="${f(-d * 0.12)}" r="${f(d * 0.1)}" fill="#8cc45a" fill-opacity="0.75"/>`; }
      return g;
    },
    bed(o, w, d, R, v) {
      const s = sw(w, d), r = Math.min(w, d) * (v.round ? 0.5 : 0.12);
      let g = rr(-w / 2, -d / 2, w, d, r, '#c9c1b2', '#8f8778', s) + rr(-w / 2 + 0.08, -d / 2 + 0.08, w - 0.16, d - 0.16, Math.max(0, r - 0.08), '#6d4c30');
      const n = Math.max(6, Math.round(w * d / 0.035));
      for (let i = 0; i < n; i++) { const x = (R() - 0.5) * (w - 0.24), y = (R() - 0.5) * (d - 0.24); if (v.round && (x * x) / (w * w / 4) + (y * y) / (d * d / 4) > 0.8) continue; const rs = 0.035 + R() * 0.035; g += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rs * 1.6)}" fill="#4f8a33"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(rs)}" fill="${(v.cols || FLOWERS)[Math.floor(R() * (v.cols || FLOWERS).length)]}"/>`; }
      return g;
    },
    lawn(o, w, d, R) {
      let g = rr(-w / 2, -d / 2, w, d, 0, '#8cc265', '#6fa64b', sw(w, d));
      const n = Math.min(500, Math.round(w * d * 14));
      for (let i = 0; i < n; i++) g += `<circle cx="${f((R() - 0.5) * w * 0.98)}" cy="${f((R() - 0.5) * d * 0.98)}" r="${f(0.012 + R() * 0.012)}" fill="${R() < 0.5 ? '#6fa64b' : '#a8d47e'}"/>`;
      return g;
    },
    rock(o, w, d, R) {
      const P = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + R() * 0.4, r = 0.75 + R() * 0.25; P.push([w / 2 * r * Math.cos(a), d / 2 * r * Math.sin(a)]); }
      const H = P.map(p => [p[0] * 0.55 - w * 0.12, p[1] * 0.5 - d * 0.12]);
      return `<path d="${poly(P.map(p => [p[0] + w * 0.1, p[1] + d * 0.12]))}" fill="#1b2a14" fill-opacity="0.2"/><path d="${poly(P)}" fill="#8f8c85" stroke="#5f5c55" stroke-width="${sw(w, d)}"/><path d="${poly(H)}" fill="#b9b6ae"/>`;
    },
    pond(o, w, d, R) {
      const rx = w / 2, ry = d / 2, s = sw(w, d);
      let g = `<path d="${cloud(rx, ry, 16, R, 0, 0, 0.06)}" fill="#a39e92" stroke="#6f6a5f" stroke-width="${s}"/>`;
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, q = 0.93; g += `<ellipse cx="${f(rx * q * Math.cos(a))}" cy="${f(ry * q * Math.sin(a))}" rx="${f(Math.min(rx, ry) * 0.09)}" ry="${f(Math.min(rx, ry) * 0.07)}" fill="${i % 3 ? '#c4beb1' : '#9d978a'}" stroke="#6f6a5f" stroke-width="${f(s * 0.6)}"/>`; }
      g += `<path d="${cloud(rx * 0.84, ry * 0.84, 14, R, 0, 0, 0.05)}" fill="#2f78aa"/><path d="${cloud(rx * 0.66, ry * 0.62, 12, R, -rx * 0.06, -ry * 0.06, 0.06)}" fill="#4a9bcc"/>`;
      for (let i = 0; i < 3; i++) g += `<path d="M${f(-rx * (0.4 - i * 0.12))} ${f(-ry * (0.25 - i * 0.2))}q${f(rx * 0.15)} ${f(-ry * 0.06)} ${f(rx * 0.3)} 0" fill="none" stroke="#bfe3f7" stroke-width="${f(s * 0.8)}" stroke-opacity="0.8"/>`;
      for (let i = 0; i < 3; i++) { const x = (R() - 0.5) * rx * 0.9, y = (R() - 0.5) * ry * 0.8, a = R() * 360, L = Math.min(rx, ry) * 0.16; g += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><ellipse rx="${f(L)}" ry="${f(L * 0.32)}" fill="${i ? '#ff7f2a' : '#f4f1e8'}"/><path d="M${f(-L)} 0l${f(-L * 0.45)} ${f(-L * 0.3)}v${f(L * 0.6)}Z" fill="${i ? '#ff7f2a' : '#f4f1e8'}"/>${i ? '' : `<circle cx="${f(L * 0.2)}" r="${f(L * 0.18)}" fill="#e0402b"/>`}</g>`; }
      for (let i = 0; i < 4; i++) { const a = R() * 6.28, q = 0.45 + R() * 0.3, x = rx * q * Math.cos(a), y = ry * q * Math.sin(a), r = Math.min(rx, ry) * (0.08 + R() * 0.05), b = R() * 6.28; g += `<path d="M${f(x)} ${f(y)}L${f(x + r * Math.cos(b))} ${f(y + r * Math.sin(b))}A${f(r)} ${f(r)} 0 1 1 ${f(x + r * Math.cos(b + 0.6))} ${f(y + r * Math.sin(b + 0.6))}Z" fill="#5aa03c" stroke="#3a7a28" stroke-width="${f(s * 0.5)}"/>`; }
      return g;
    },
    fountain(o, w, d, R) {
      const r = Math.min(w, d) / 2, s = sw(w, d);
      let g = `<circle cx="${f(r * 0.1)}" cy="${f(r * 0.12)}" r="${f(r)}" fill="#1b2a14" fill-opacity="0.18"/><circle r="${f(r)}" fill="#d8d1c3" stroke="#8f8778" stroke-width="${s}"/><circle r="${f(r * 0.86)}" fill="#4a9bcc"/><circle r="${f(r * 0.72)}" fill="none" stroke="#bfe3f7" stroke-width="${s}" stroke-opacity="0.8"/><circle r="${f(r * 0.55)}" fill="none" stroke="#bfe3f7" stroke-width="${s}" stroke-opacity="0.6"/>`;
      g += `<circle r="${f(r * 0.34)}" fill="#d8d1c3" stroke="#8f8778" stroke-width="${s}"/><circle r="${f(r * 0.27)}" fill="#6db8e2"/><circle r="${f(r * 0.08)}" fill="#ffffff"/>`;
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g += `<path d="M${f(r * 0.1 * Math.cos(a))} ${f(r * 0.1 * Math.sin(a))}L${f(r * 0.24 * Math.cos(a))} ${f(r * 0.24 * Math.sin(a))}" stroke="#ffffff" stroke-width="${s}" stroke-opacity="0.85"/>`; }
      return g;
    },
    stones(o, w, d, R) {
      const n = Math.max(1, Math.round(w / 0.6)); let g = '';
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * w / n, y = (i % 2 ? 1 : -1) * d * 0.12, P = [];
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = 0.85 + R() * 0.15; P.push([x + Math.min(0.24, w / n * 0.42) * r * Math.cos(a), y + d * 0.3 * r * Math.sin(a)]); }
        g += `<path d="${poly(P.map(p => [p[0] + 0.03, p[1] + 0.04]))}" fill="#1b2a14" fill-opacity="0.2"/><path d="${poly(P)}" fill="${['#c7c0b2', '#b8b0a1', '#d2cbbd'][i % 3]}" stroke="#857e70" stroke-width="${sw(w, d)}"/>`;
      }
      return g;
    },
    deck(o, w, d) {
      const s = sw(w, d); let g = rr(-w / 2, -d / 2, w, d, 0, '#b47c47', '#7a4e26', s * 1.3);
      for (let y = -d / 2 + 0.14; y < d / 2 - 0.01; y += 0.14) g += `<path d="M${f(-w / 2)} ${f(y)}H${f(w / 2)}" stroke="#8a5a30" stroke-width="${s}"/>`;
      let k = 0; for (let y = -d / 2; y < d / 2 - 0.01; y += 0.14, k++) for (let x = -w / 2 + (k % 3) * 0.6 + 0.6; x < w / 2; x += 1.8) g += `<path d="M${f(x)} ${f(y)}v0.14" stroke="#8a5a30" stroke-width="${s}"/>`;
      return g;
    },
    paving(o, w, d, R, v) {
      const s = sw(w, d), t = v.tile || 0.4; let g = rr(-w / 2, -d / 2, w, d, 0, v.col || '#d9d0c1', '#a99e8b', s * 1.3), p = '';
      for (let x = -w / 2 + t; x < w / 2 - 1e-6; x += t) p += `M${f(x)} ${f(-d / 2)}V${f(d / 2)}`;
      for (let y = -d / 2 + t; y < d / 2 - 1e-6; y += t) p += `M${f(-w / 2)} ${f(y)}H${f(w / 2)}`;
      return g + `<path d="${p}" stroke="${v.joint || '#b9ae9b'}" stroke-width="${s}"/>`;
    },
    road(o, w, d) {
      const s = sw(w, d); let g = rr(-w / 2, -d / 2, w, d, 0, '#55595d');
      g += `<path d="M${f(-w / 2)} ${f(-d / 2 + 0.2)}H${f(w / 2)}M${f(-w / 2)} ${f(d / 2 - 0.2)}H${f(w / 2)}" stroke="#f2f2f2" stroke-width="${f(0.12)}"/>`;
      g += `<path d="M${f(-w / 2)} 0H${f(w / 2)}" stroke="#f2f2f2" stroke-width="0.12" stroke-dasharray="3 3"/>`;
      return g + `<path d="M${f(-w / 2)} ${f(-d / 2)}H${f(w / 2)}M${f(-w / 2)} ${f(d / 2)}H${f(w / 2)}" stroke="#2b2e31" stroke-width="${s * 2}"/>`;
    },
    car(o, w, d, R, v) {
      const c = v.col || ['#c0392b', '#f0f0f0', '#2c5d9e', '#3b3f44', '#e3b23c'][Math.floor(R() * 5)], s = sw(w, d), L = w / 2, B = d / 2;
      let g = shadowR(w, d, 0.03, d * 0.25) + rr(-L, -B, w, d, d * 0.28, c, '#1f2428', s);
      g += `<path d="M${f(L * 0.22)} ${f(-B * 0.8)}L${f(L * 0.48)} ${f(-B * 0.66)}V${f(B * 0.66)}L${f(L * 0.22)} ${f(B * 0.8)}Z" fill="#26323b"/>`;
      g += `<path d="M${f(-L * 0.58)} ${f(-B * 0.74)}L${f(-L * 0.74)} ${f(-B * 0.6)}V${f(B * 0.6)}L${f(-L * 0.58)} ${f(B * 0.74)}Z" fill="#26323b"/>`;
      g += rr(-L * 0.58, -B * 0.78, L * 0.8, d * 0.78, 0.08, c, '#00000033', s) + rr(-L * 0.5, -B * 0.62, L * 0.62, d * 0.62, 0.06, '#ffffff', null, 0, ' fill-opacity="0.18"');
      g += `<path d="M${f(L * 0.2)} ${f(-B * 1.02)}h${f(0.12)}v${f(-0.08)}h${f(-0.12)}ZM${f(L * 0.2)} ${f(B * 1.02)}h${f(0.12)}v${f(0.08)}h${f(-0.12)}Z" fill="${c}" stroke="#1f2428" stroke-width="${s}"/>`;
      g += `<ellipse cx="${f(L * 0.92)}" cy="${f(-B * 0.65)}" rx="0.06" ry="0.14" fill="#fff6c2"/><ellipse cx="${f(L * 0.92)}" cy="${f(B * 0.65)}" rx="0.06" ry="0.14" fill="#fff6c2"/><rect x="${f(-L * 0.99)}" y="${f(-B * 0.8)}" width="0.06" height="0.3" fill="#d22"/><rect x="${f(-L * 0.99)}" y="${f(B * 0.8 - 0.3)}" width="0.06" height="0.3" fill="#d22"/>`;
      return g;
    },
    moto(o, w, d, R) {
      const s = sw(w, d), L = w / 2;
      return shadowR(w, d * 0.5, 0.03, 0.1) + `<rect x="${f(-L)}" y="-0.06" width="${f(w * 0.22)}" height="0.12" rx="0.05" fill="#222"/><rect x="${f(L - w * 0.22)}" y="-0.06" width="${f(w * 0.22)}" height="0.12" rx="0.05" fill="#222"/><rect x="${f(-L * 0.6)}" y="-0.15" width="${f(w * 0.62)}" height="0.3" rx="0.12" fill="${['#c0392b', '#2c5d9e', '#e8e8e8', '#333'][Math.floor(R() * 4)]}" stroke="#111" stroke-width="${s}"/><rect x="${f(-L * 0.45)}" y="-0.1" width="${f(w * 0.25)}" height="0.2" rx="0.08" fill="#2a2a2a"/><path d="M${f(L * 0.55)} ${f(-d / 2)}V${f(d / 2)}" stroke="#333" stroke-width="0.05" stroke-linecap="round"/>`;
    },
    person(o, w, d, R) {
      const sh = ['#2c7be5', '#e74c3c', '#27ae60', '#f39c12', '#8e44ad', '#ecf0f1'][Math.floor(R() * 6)];
      return `<ellipse cx="0.06" cy="0.08" rx="${f(w / 2)}" ry="${f(d / 2)}" fill="#1b2a14" fill-opacity="0.2"/><ellipse rx="${f(w / 2)}" ry="${f(d / 2 * 0.7)}" fill="${sh}" stroke="#222" stroke-width="${sw(w, d)}"/><circle r="${f(Math.min(w, d) * 0.22)}" fill="#3a2a1f"/>`;
    },
    bench(o, w, d) {
      const s = sw(w, d); let g = shadowR(w, d, 0.03, 0.03);
      for (let i = 0; i < 4; i++) g += rr(-w / 2, -d / 2 + i * d / 4 + 0.01, w, d / 4 - 0.03, 0.02, '#a8743f', '#6b4521', s);
      return g + rr(-w / 2 + 0.08, -d / 2 - 0.02, 0.06, d + 0.04, 0, '#3b3b3b') + rr(w / 2 - 0.14, -d / 2 - 0.02, 0.06, d + 0.04, 0, '#3b3b3b');
    },
    tableset(o, w, d) {
      const r = Math.min(w, d) * 0.28, s = sw(w, d), c = Math.min(w, d) * 0.17; let g = `<circle cx="0.05" cy="0.06" r="${f(r)}" fill="#1b2a14" fill-opacity="0.2"/>`;
      for (let i = 0; i < 4; i++) { const a = i * 90 + 45; g += `<g transform="rotate(${a}) translate(${f(r + c * 0.7)} 0)">${rr(-c / 2, -c / 2, c, c, c * 0.2, '#f4f1e8', '#7d7465', s)}${rr(c / 2 - c * 0.18, -c / 2, c * 0.18, c, 0, '#c9c1b2')}</g>`; }
      return g + `<circle r="${f(r)}" fill="#b98352" stroke="#6b4521" stroke-width="${s}"/><circle r="${f(r * 0.75)}" fill="none" stroke="#d6a676" stroke-width="${s}"/>`;
    },
    picnic(o, w, d) {
      const s = sw(w, d);
      return shadowR(w, d, 0.03, 0.03) + rr(-w / 2, -d * 0.22, w, d * 0.44, 0.03, '#b07a45', '#6b4521', s) + `<path d="M${f(-w / 2)} 0H${f(w / 2)}" stroke="#6b4521" stroke-width="${s}"/>` + rr(-w / 2, -d / 2, w, d * 0.16, 0.02, '#a8743f', '#6b4521', s) + rr(-w / 2, d / 2 - d * 0.16, w, d * 0.16, 0.02, '#a8743f', '#6b4521', s);
    },
    lamp(o, w, d) {
      const r = Math.min(w, d) / 2;
      return `<circle r="${f(r * 3.2)}" fill="#ffe27a" fill-opacity="0.16"/><circle r="${f(r * 1.8)}" fill="#ffe27a" fill-opacity="0.22"/><circle r="${f(r)}" fill="#2f3438" stroke="#111" stroke-width="${sw(w, d)}"/><circle r="${f(r * 0.45)}" fill="#fff3b0"/>`;
    },
    streetlight(o, w, d) {
      return `<ellipse cx="${f(w * 0.25)}" rx="${f(w * 0.6)}" ry="${f(w * 0.45)}" fill="#ffe27a" fill-opacity="0.14"/><circle cx="${f(-w / 2 + 0.1)}" r="0.1" fill="#3a3f44"/><path d="M${f(-w / 2 + 0.1)} 0H${f(w / 2 - 0.2)}" stroke="#3a3f44" stroke-width="0.07"/><rect x="${f(w / 2 - 0.45)}" y="-0.12" width="0.45" height="0.24" rx="0.05" fill="#4a5056"/><rect x="${f(w / 2 - 0.4)}" y="-0.07" width="0.35" height="0.14" fill="#fff3b0"/>`;
    },
    bin(o, w) { const r = w / 2; return `<circle r="${f(r)}" fill="#2e7d4f" stroke="#1b4f31" stroke-width="${sw(w, w)}"/><circle r="${f(r * 0.7)}" fill="#3c9a63"/><rect x="${f(-r * 0.4)}" y="${f(-r * 0.08)}" width="${f(r * 0.8)}" height="${f(r * 0.16)}" fill="#1b4f31"/>`; },
    swing(o, w, d) {
      const s = sw(w, d);
      return shadowR(w, d * 0.4, 0.03, 0) + `<path d="M${f(-w / 2)} ${f(-d / 2)}L${f(-w / 2)} ${f(d / 2)}M${f(w / 2)} ${f(-d / 2)}L${f(w / 2)} ${f(d / 2)}" stroke="#7b4f2a" stroke-width="0.1" stroke-linecap="round"/><path d="M${f(-w / 2)} 0H${f(w / 2)}" stroke="#7b4f2a" stroke-width="0.12"/>` + rr(-w * 0.32, -0.12, w * 0.22, 0.24, 0.03, '#e74c3c', '#7a1f16', s) + rr(w * 0.1, -0.12, w * 0.22, 0.24, 0.03, '#2c7be5', '#173f73', s);
    },
    slide(o, w, d) {
      const s = sw(w, d);
      return shadowR(w, d, 0.03, 0) + rr(-w / 2, -d / 2, w * 0.38, d, 0.04, '#e0b04a', '#8a6820', s) + `<path d="M${f(-w / 2 + w * 0.38)} ${f(-d * 0.22)}H${f(w / 2)}V${f(d * 0.22)}H${f(-w / 2 + w * 0.38)}Z" fill="#e74c3c" stroke="#7a1f16" stroke-width="${s}"/><path d="M${f(-w / 2 + w * 0.38)} ${f(-d * 0.12)}H${f(w / 2)}M${f(-w / 2 + w * 0.38)} ${f(d * 0.12)}H${f(w / 2)}" stroke="#ff8a7a" stroke-width="${s}"/>` + `<path d="M${f(-w / 2 - 0.02)} ${f(-d * 0.3)}h-0.5M${f(-w / 2 - 0.02)} ${f(d * 0.3)}h-0.5M${f(-w / 2 - 0.12)} ${f(-d * 0.3)}v${f(d * 0.6)}M${f(-w / 2 - 0.3)} ${f(-d * 0.3)}v${f(d * 0.6)}" stroke="#2c7be5" stroke-width="0.05"/>`;
    },
    seesaw(o, w, d) { return shadowR(w, d * 0.5, 0.03, 0) + rr(-w / 2, -0.13, w, 0.26, 0.05, '#f1c40f', '#8a6d05', sw(w, d)) + `<rect x="-0.2" y="${f(-d / 2)}" width="0.4" height="${f(d)}" fill="#2c7be5"/>` + `<circle cx="${f(-w / 2 + 0.25)}" r="0.08" fill="#333"/><circle cx="${f(w / 2 - 0.25)}" r="0.08" fill="#333"/>`; },
    gazebo(o, w, d, R, v) {
      const r = Math.min(w, d) / 2, s = sw(w, d), n = v.sides || 8, P = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832; P.push([r * Math.cos(a), r * Math.sin(a)]); }
      let g = `<path d="${poly(P.map(p => [p[0] + r * 0.14, p[1] + r * 0.18]))}" fill="#1b2a14" fill-opacity="0.22"/>`;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; g += `<path d="M0 0L${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}Z" fill="${i % 2 ? (v.c1 || '#8a3a22') : (v.c2 || '#a84a2c')}" stroke="#5a2414" stroke-width="${s}"/>`; }
      return g + `<circle r="${f(r * 0.07)}" fill="#d4a017"/>`;
    },
    pergola(o, w, d, R) {
      const s = sw(w, d); let g = '';
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g += rr(x * (w / 2 - 0.15) - 0.08, y * (d / 2 - 0.15) - 0.08, 0.16, 0.16, 0, '#5b3b20');
      g += rr(-w / 2 - 0.2, -d / 2 + 0.07, w + 0.4, 0.14, 0, '#8a5a30', '#5b3b20', s) + rr(-w / 2 - 0.2, d / 2 - 0.21, w + 0.4, 0.14, 0, '#8a5a30', '#5b3b20', s);
      for (let x = -w / 2; x <= w / 2 + 1e-6; x += 0.45) g += rr(x - 0.03, -d / 2 - 0.25, 0.06, d + 0.5, 0, '#a06b3c', '#5b3b20', s * 0.6);
      for (let i = 0; i < 4; i++) g += `<path d="${cloud(w * (0.12 + R() * 0.08), d * (0.1 + R() * 0.08), 8, R, (R() - 0.5) * w * 0.8, (R() - 0.5) * d * 0.8, 0.15)}" fill="#4f8a33" fill-opacity="0.85"/>`;
      return g;
    },
    gable(o, w, d, R, v) {
      const s = sw(w, d), c = v.roof || ['#b5532f', '#8e3b22'];
      let g = `<rect x="${f(-w / 2 + 0.4)}" y="${f(-d / 2 + 0.5)}" width="${f(w)}" height="${f(d)}" fill="#1b2a14" fill-opacity="0.22"/>`;
      g += `<rect x="${f(-w / 2)}" y="${f(-d / 2)}" width="${f(w)}" height="${f(d / 2)}" fill="${c[0]}"/><rect x="${f(-w / 2)}" y="0" width="${f(w)}" height="${f(d / 2)}" fill="${c[1]}"/>`;
      let p = ''; for (let y = 0.3; y < d / 2; y += 0.3) p += `M${f(-w / 2)} ${f(-y)}H${f(w / 2)}M${f(-w / 2)} ${f(y)}H${f(w / 2)}`;
      g += `<path d="${p}" stroke="#00000030" stroke-width="${s}"/>`;
      return g + `<rect x="${f(-w / 2)}" y="${f(-d / 2)}" width="${f(w)}" height="${f(d)}" fill="none" stroke="#3a1a0e" stroke-width="${s * 2}"/><path d="M${f(-w / 2)} 0H${f(w / 2)}" stroke="#3a1a0e" stroke-width="${s * 2.4}"/>`;
    },
    hip(o, w, d, R, v) {
      const s = sw(w, d), h = Math.min(w, d) / 2, a = -w / 2 + h, b = w / 2 - h, c = v.roof || ['#c0603a', '#8f3f24', '#a94f2f', '#7d3520'];
      let g = `<rect x="${f(-w / 2 + 0.4)}" y="${f(-d / 2 + 0.5)}" width="${f(w)}" height="${f(d)}" fill="#1b2a14" fill-opacity="0.22"/>`;
      g += `<path d="M${f(-w / 2)} ${f(-d / 2)}H${f(w / 2)}L${f(b)} 0H${f(a)}Z" fill="${c[0]}"/><path d="M${f(-w / 2)} ${f(d / 2)}H${f(w / 2)}L${f(b)} 0H${f(a)}Z" fill="${c[1]}"/><path d="M${f(-w / 2)} ${f(-d / 2)}L${f(a)} 0L${f(-w / 2)} ${f(d / 2)}Z" fill="${c[2]}"/><path d="M${f(w / 2)} ${f(-d / 2)}L${f(b)} 0L${f(w / 2)} ${f(d / 2)}Z" fill="${c[3]}"/>`;
      return g + `<path d="M${f(-w / 2)} ${f(-d / 2)}L${f(a)} 0L${f(-w / 2)} ${f(d / 2)}M${f(w / 2)} ${f(-d / 2)}L${f(b)} 0L${f(w / 2)} ${f(d / 2)}M${f(a)} 0H${f(b)}" stroke="#3a1a0e" stroke-width="${s * 2}" fill="none"/><rect x="${f(-w / 2)}" y="${f(-d / 2)}" width="${f(w)}" height="${f(d)}" fill="none" stroke="#3a1a0e" stroke-width="${s * 2}"/>`;
    },
    shaft(o, w, d) {
      const s = sw(w, d); let p = ''; for (let k = -w - d; k < w + d; k += 0.12) p += `M${f(k)} ${f(-d / 2)}l${f(d)} ${f(d)}`;
      return `<clipPath id="shc-${o.id}"><rect x="${f(-w / 2)}" y="${f(-d / 2)}" width="${f(w)}" height="${f(d)}"/></clipPath><rect x="${f(-w / 2)}" y="${f(-d / 2)}" width="${f(w)}" height="${f(d)}" fill="#f3efe6"/><path d="${p}" stroke="#9c9486" stroke-width="${s * 0.8}" clip-path="url(#shc-${o.id})"/>` + `<path d="M${f(-w / 2)} ${f(-d / 2)}L${f(w / 2)} ${f(d / 2)}M${f(w / 2)} ${f(-d / 2)}L${f(-w / 2)} ${f(d / 2)}" stroke="#4a5660" stroke-width="${s * 1.2}"/>` + rr(-w / 2, -d / 2, w, d, 0, 'none', '#2b3a44', s * 2.4) + `<text x="0" y="${f(Math.min(w, d) * 0.12)}" font-size="${f(Math.min(w, d) * 0.3)}" text-anchor="middle" fill="#2b3a44" font-weight="700" stroke="#f3efe6" stroke-width="${f(Math.min(w, d) * 0.05)}" paint-order="stroke">HKT</text>`;
    },
    flat(o, w, d) {
      const s = sw(w, d);
      return `<rect x="${f(-w / 2 + 0.5)}" y="${f(-d / 2 + 0.6)}" width="${f(w)}" height="${f(d)}" fill="#1b2a14" fill-opacity="0.22"/>` + rr(-w / 2, -d / 2, w, d, 0, '#c9c3b6', '#6f695e', s * 2) + rr(-w / 2 + 0.2, -d / 2 + 0.2, w - 0.4, d - 0.4, 0, '#dcd6ca') + `<circle cx="${f(w / 2 - 1)}" cy="${f(-d / 2 + 1)}" r="0.55" fill="#e9eef2" stroke="#7d8a94" stroke-width="${s}"/>` + rr(-w / 4, -0.6, 1.2, 1.2, 0, '#9cc7e0', '#5d7c8f', s);
    },
    fence(o, w, d) {
      const s = sw(w, d); let g = rr(-w / 2, -d / 2, w, d, 0, '#d8cfbf', '#8f8676', s);
      const n = Math.max(1, Math.round(w / 2.5)); for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; g += rr(x - d * 0.8, -d * 0.8, d * 1.6, d * 1.6, 0, '#a99e8b', '#6f6658', s); }
      return g;
    },
    pool(o, w, d) {
      const s = sw(w, d); let g = rr(-w / 2, -d / 2, w, d, 0.3, '#ece6da', '#a59d8f', s) + rr(-w / 2 + 0.3, -d / 2 + 0.3, w - 0.6, d - 0.6, 0.2, '#2f8fcf') + rr(-w / 2 + 0.5, -d / 2 + 0.5, w - 1, d - 1, 0.2, '#56b4e6');
      for (let i = 0; i < 5; i++) { const y = -d / 2 + 0.7 + i * (d - 1.4) / 4; g += `<path d="M${f(-w / 3)} ${f(y)}q${f(w / 12)} -0.08 ${f(w / 6)} 0t${f(w / 6)} 0t${f(w / 6)} 0" fill="none" stroke="#c8ecff" stroke-width="${s}" stroke-opacity="0.8"/>`; }
      for (let i = 0; i < 3; i++) g += rr(w / 2 - 0.3 - (i + 1) * 0.3, -d / 2 + 0.3, 0.3, 1.2, 0, i % 2 ? '#e8f5fb' : '#d4edf8', '#9fc7da', s * 0.6);
      return g;
    },
    bridge(o, w, d) {
      const s = sw(w, d); let g = rr(-w / 2, -d / 2, w, d, 0, '#a8743f', '#6b4521', s);
      for (let x = -w / 2 + 0.15; x < w / 2; x += 0.15) g += `<path d="M${f(x)} ${f(-d / 2)}V${f(d / 2)}" stroke="#7d5129" stroke-width="${s}"/>`;
      return g + rr(-w / 2, -d / 2 - 0.04, w, 0.08, 0, '#5b3b20') + rr(-w / 2, d / 2 - 0.04, w, 0.08, 0, '#5b3b20');
    },
    pot(o, w, d, R) {
      const r = Math.min(w, d) / 2;
      return `<circle cx="${f(r * 0.12)}" cy="${f(r * 0.14)}" r="${f(r)}" fill="#1b2a14" fill-opacity="0.2"/><circle r="${f(r)}" fill="#b5652f" stroke="#7a3d17" stroke-width="${sw(w, d)}"/><circle r="${f(r * 0.85)}" fill="#6d4c30"/><path d="${cloud(r * 0.8, r * 0.8, 9, R, 0, 0, 0.12)}" fill="#4f8a33"/><circle cx="${f(-r * 0.2)}" cy="${f(-r * 0.2)}" r="${f(r * 0.25)}" fill="#8cc152" fill-opacity="0.8"/>`;
    },
    umbrella(o, w, d, R) {
      const r = Math.min(w, d) / 2, n = 8; let g = `<circle cx="${f(r * 0.15)}" cy="${f(r * 0.2)}" r="${f(r)}" fill="#1b2a14" fill-opacity="0.18"/>`;
      for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; g += `<path d="M0 0L${f(r * Math.cos(a))} ${f(r * Math.sin(a))}L${f(r * Math.cos(b))} ${f(r * Math.sin(b))}Z" fill="${i % 2 ? '#ffffff' : '#e74c3c'}" stroke="#8a2a20" stroke-width="${sw(w, d)}"/>`; }
      return g + '<circle r="0.05" fill="#555"/>';
    },
    playground(o, w, d) {
      const s = sw(w, d);
      return rr(-w / 2, -d / 2, w, d, 0.3, '#e9845a', '#a8502c', s) + `<path d="M${f(-w / 2 + 0.3)} 0H${f(w / 2 - 0.3)}" stroke="#f4b183" stroke-width="${s}" stroke-dasharray="0.3 0.3"/>` + rr(-w * 0.35, -d * 0.3, w * 0.25, d * 0.25, 0.05, '#2c7be5', '#173f73', s) + rr(w * 0.1, d * 0.05, w * 0.25, d * 0.25, 0.05, '#f1c40f', '#8a6d05', s) + `<circle cx="${f(w * 0.25)}" cy="${f(-d * 0.2)}" r="${f(Math.min(w, d) * 0.12)}" fill="#27ae60" stroke="#145a32" stroke-width="${s}"/>`;
    }
  };

  /* ---------- ký hiệu MẶT ĐỨNG (gốc tại chân, y âm đi lên, x từ -w/2 tới w/2) ---------- */
  const ELEV = {
    tree(o, w, h, R, v) {
      const T = TREES[v.tone || 'shade'], [c0, c1, c2] = T.c, tw = Math.max(0.05, w * 0.05), cy = -(v.crown ? h * (1 - v.crown / 2) : h * 0.66), ry = v.crown ? h * v.crown / 2 : h * 0.34, s = sw(w, h);
      let g = `<ellipse cy="0" rx="${f(w * 0.42)}" ry="${f(Math.min(0.12, h * 0.03))}" fill="#1b2a14" fill-opacity="0.22"/>`;
      if (v.trunk !== false) g += `<path d="M${f(-tw)} 0L${f(-tw * 0.6)} ${f(cy + ry * 0.2)}L${f(tw * 0.6)} ${f(cy + ry * 0.2)}L${f(tw)} 0Z" fill="#6b4a2b" stroke="#3f2a17" stroke-width="${s}"/><path d="M0 ${f(cy + ry * 0.6)}L${f(-w * 0.18)} ${f(cy + ry * 0.1)}M0 ${f(cy + ry * 0.75)}L${f(w * 0.16)} ${f(cy)}" stroke="#5a3d22" stroke-width="${f(tw * 0.6)}"/>`;
      g += `<path d="${cloud(w / 2, ry, T.n + 2, R, 0, cy, T.amp)}" fill="${c0}" stroke="#1e3b15" stroke-width="${s}"/>`;
      for (let i = 0; i < 6; i++) { const a = R() * 6.28, q = R() * 0.4; g += `<path d="${cloud(w * (0.15 + R() * 0.08), ry * (0.3 + R() * 0.12), 7, R, w / 2 * q * Math.cos(a), cy + ry * q * Math.sin(a), 0.12)}" fill="${c1}" fill-opacity="0.9"/>`; }
      for (let i = 0; i < 4; i++) g += `<circle cx="${f(-w * (0.05 + R() * 0.2))}" cy="${f(cy - ry * (0.2 + R() * 0.4))}" r="${f(Math.min(w, ry * 2) * (0.06 + R() * 0.06))}" fill="${c2}" fill-opacity="0.8"/>`;
      if (T.fl) for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 0.88; g += `<circle cx="${f(w / 2 * q * Math.cos(a))}" cy="${f(cy + ry * q * Math.sin(a))}" r="${f(Math.min(w / 2, ry) * (0.035 + R() * 0.03))}" fill="${T.fl[i % T.fl.length]}"/>`; }
      return g;
    },
    palm(o, w, h, R) {
      const s = sw(w, h), top = -h * 0.82, bx = w * 0.06; let g = `<ellipse rx="${f(w * 0.3)}" ry="0.06" fill="#1b2a14" fill-opacity="0.2"/>`;
      g += `<path d="M-0.09 0Q${f(bx * 2)} ${f(top / 2)} ${f(bx - 0.05)} ${f(top)}L${f(bx + 0.05)} ${f(top)}Q${f(bx * 2 + 0.1)} ${f(top / 2)} 0.09 0Z" fill="#8a7a5a" stroke="#5c4f36" stroke-width="${s}"/>`;
      for (let y = -0.25; y > top; y -= 0.22) g += `<path d="M${f(-0.08 + bx * (y / top) * 1.6)} ${f(y)}h0.16" stroke="#5c4f36" stroke-width="${s}"/>`;
      for (let i = 0; i < 10; i++) {
        const a = (i / 9) * Math.PI, dx = Math.cos(a) * w / 2, L = w / 2, up = Math.sin(a) * h * 0.12, ex = bx + dx, ey = top - up + (1 - Math.sin(a)) * h * 0.14;
        g += `<path d="M${f(bx)} ${f(top)}Q${f(bx + dx * 0.5)} ${f(top - up - h * 0.1)} ${f(ex)} ${f(ey)}" fill="none" stroke="${i % 2 ? '#4f8f34' : '#3a7428'}" stroke-width="${f(Math.max(0.04, L * 0.12))}" stroke-linecap="round"/>`;
      }
      return g + `<circle cx="${f(bx)}" cy="${f(top)}" r="${f(w * 0.05)}" fill="#6b5a32"/>`;
    },
    conifer(o, w, h, R) {
      const s = sw(w, h); let g = `<ellipse rx="${f(w * 0.35)}" ry="0.06" fill="#1b2a14" fill-opacity="0.2"/><rect x="${f(-w * 0.04)}" y="${f(-h * 0.18)}" width="${f(w * 0.08)}" height="${f(h * 0.18)}" fill="#5a3d22"/>`;
      const T = [[0.12, 0.62, '#1f4f2f'], [0.38, 0.82, '#2f6b40'], [0.6, 1, '#3f7f4e']];
      for (const [a, b, c] of T) { const wb = w / 2 * (1 - a * 0.7); g += `<path d="M${f(-wb)} ${f(-h * a)}L0 ${f(-h * b)}L${f(wb)} ${f(-h * a)}Q0 ${f(-h * a + h * 0.04)} ${f(-wb)} ${f(-h * a)}Z" fill="${c}" stroke="#173b23" stroke-width="${s}"/>`; }
      return g;
    },
    shrub(o, w, h, R, v) { return ELEV.tree(o, w, h, R, Object.assign({}, v, { trunk: false, crown: 1 })); },
    hedge(o, w, h, R) {
      const s = sw(w, h), n = Math.max(3, Math.round(w / 0.3)); let p = `M${f(-w / 2)} 0V${f(-h * 0.85)}`;
      for (let i = 0; i < n; i++) { const x1 = -w / 2 + (i + 1) * w / n; p += `A${f(w / n * 0.6)} ${f(w / n * 0.6)} 0 0 1 ${f(x1)} ${f(-h * (0.85 + R() * 0.05))}`; }
      let g = `<path d="${p}V0Z" fill="#2f6326" stroke="#1f4219" stroke-width="${s}"/>`;
      for (let i = 0; i < n; i++) g += `<circle cx="${f(-w / 2 + (i + 0.4) * w / n)}" cy="${f(-h * (0.6 + R() * 0.2))}" r="${f(Math.min(h * 0.18, w / n * 0.4))}" fill="#4c8c35" fill-opacity="0.85"/>`;
      return g;
    },
    bed(o, w, h, R, v) {
      const bh = Math.min(0.35, h * 0.45), s = sw(w, h); let g = rr(-w / 2, -bh, w, bh, 0, '#a59d8f', '#6f695e', s);
      const n = Math.max(5, Math.round(w / 0.12));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n + (R() - 0.5) * 0.05, t = -bh - (h - bh) * (0.5 + R() * 0.5); g += `<path d="M${f(x)} ${f(-bh)}L${f(x + (R() - 0.5) * 0.06)} ${f(t)}" stroke="#3f7a2b" stroke-width="${f(s * 1.2)}"/><circle cx="${f(x)}" cy="${f(t)}" r="${f(0.04 + R() * 0.03)}" fill="${(v.cols || FLOWERS)[Math.floor(R() * (v.cols || FLOWERS).length)]}"/>`; }
      return g;
    },
    lawn(o, w, h, R) {
      let g = rr(-w / 2, -0.03, w, 0.03, 0, '#7fb357'); const n = Math.min(200, Math.round(w / 0.05));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + R()) * w / n; g += `<path d="M${f(x)} -0.02l${f((R() - 0.5) * 0.03)} ${f(-0.04 - R() * 0.05)}" stroke="#4f8a33" stroke-width="0.008"/>`; }
      return g;
    },
    rock(o, w, h, R) { const P = [[-w / 2, 0]]; for (let i = 1; i < 8; i++) { const t = i / 8; P.push([-w / 2 + w * t, -h * Math.sin(t * Math.PI) * (0.8 + R() * 0.25)]); } P.push([w / 2, 0]); return `<path d="${poly(P)}" fill="#8f8c85" stroke="#5f5c55" stroke-width="${sw(w, h)}"/><path d="${poly(P.slice(1, 5).map(p => [p[0] + 0.02, p[1] * 0.6]).concat([[-w * 0.1, -h * 0.2]]))}" fill="#b9b6ae"/>`; },
    pond(o, w, h, R) {
      const dp = 0.45, s = sw(w, h); let g = `<path d="M${f(-w / 2)} 0Q${f(-w / 2 + 0.1)} ${f(dp)} ${f(-w / 4)} ${f(dp)}H${f(w / 4)}Q${f(w / 2 - 0.1)} ${f(dp)} ${f(w / 2)} 0Z" fill="#4a9bcc" stroke="#2f6f99" stroke-width="${s}"/><path d="M${f(-w / 2 + 0.1)} 0.03H${f(w / 2 - 0.1)}" stroke="#bfe3f7" stroke-width="${s}"/>`;
      for (const x of [-w / 2, w / 2]) for (let i = 0; i < 3; i++) g += `<ellipse cx="${f(x + (x < 0 ? 1 : -1) * i * 0.2)}" cy="${f(-0.06 - i * 0.03)}" rx="0.13" ry="${f(0.07 + R() * 0.03)}" fill="${i % 2 ? '#b8b0a1' : '#9d978a'}" stroke="#6f6a5f" stroke-width="${s}"/>`;
      return g;
    },
    fountain(o, w, h) {
      const s = sw(w, h), bh = Math.min(0.5, h * 0.3); let g = `<path d="M${f(-w / 2)} 0V${f(-bh)}H${f(w / 2)}V0Z" fill="#d8d1c3" stroke="#8f8778" stroke-width="${s}"/><path d="M${f(-w / 2 + 0.08)} ${f(-bh + 0.06)}H${f(w / 2 - 0.08)}" stroke="#4a9bcc" stroke-width="0.06"/>`;
      g += `<rect x="-0.08" y="${f(-h * 0.7)}" width="0.16" height="${f(h * 0.7 - bh)}" fill="#cfc8ba" stroke="#8f8778" stroke-width="${s}"/><path d="M${f(-w * 0.22)} ${f(-h * 0.7)}H${f(w * 0.22)}L${f(w * 0.12)} ${f(-h * 0.62)}H${f(-w * 0.12)}Z" fill="#d8d1c3" stroke="#8f8778" stroke-width="${s}"/>`;
      for (const k of [-1, 1]) g += `<path d="M0 ${f(-h)}Q${f(k * w * 0.15)} ${f(-h * 1.05)} ${f(k * w * 0.22)} ${f(-h * 0.7)}M${f(k * w * 0.22)} ${f(-h * 0.68)}Q${f(k * w * 0.36)} ${f(-h * 0.6)} ${f(k * w * 0.42)} ${f(-bh)}" fill="none" stroke="#5fb2e0" stroke-width="${f(s * 1.5)}"/>`;
      return g + `<path d="M0 ${f(-h * 0.7)}V${f(-h)}" stroke="#5fb2e0" stroke-width="${f(s * 2)}"/>`;
    },
    slab(o, w, h, R, v) { return rr(-w / 2, -Math.max(0.02, h), w, Math.max(0.02, h), 0, v.ecol || '#bdb3a2', v.eline || '#7f7666', sw(w, 0.2)); },
    car(o, w, h, R, v) {
      const c = v.col || ['#c0392b', '#f0f0f0', '#2c5d9e', '#3b3f44', '#e3b23c'][Math.floor(R() * 5)], s = sw(w, h), L = w / 2;
      let g = `<path d="M${f(-L)} ${f(-0.35)}Q${f(-L)} ${f(-h * 0.6)} ${f(-L + 0.25)} ${f(-h * 0.62)}L${f(-L * 0.55)} ${f(-h * 0.64)}L${f(-L * 0.32)} ${f(-h)}H${f(L * 0.18)}L${f(L * 0.52)} ${f(-h * 0.64)}L${f(L - 0.15)} ${f(-h * 0.58)}Q${f(L)} ${f(-h * 0.55)} ${f(L)} ${f(-0.35)}V${f(-0.2)}H${f(-L)}Z" fill="${c}" stroke="#1f2428" stroke-width="${s}"/>`;
      g += `<path d="M${f(-L * 0.5)} ${f(-h * 0.66)}L${f(-L * 0.3)} ${f(-h * 0.95)}H${f(-L * 0.05)}V${f(-h * 0.66)}ZM${f(L * 0.02)} ${f(-h * 0.66)}V${f(-h * 0.95)}H${f(L * 0.16)}L${f(L * 0.44)} ${f(-h * 0.66)}Z" fill="#26323b"/>`;
      for (const x of [-L * 0.62, L * 0.62]) g += `<circle cx="${f(x)}" cy="-0.32" r="0.32" fill="#1c1f22"/><circle cx="${f(x)}" cy="-0.32" r="0.16" fill="#aab2b8"/>`;
      return g + `<rect x="${f(L - 0.12)}" y="${f(-h * 0.52)}" width="0.12" height="0.1" fill="#fff6c2"/><rect x="${f(-L)}" y="${f(-h * 0.52)}" width="0.08" height="0.1" fill="#d22"/>`;
    },
    moto(o, w, h, R) {
      const s = sw(w, h), L = w / 2; let g = '';
      for (const x of [-L + 0.3, L - 0.3]) g += `<circle cx="${f(x)}" cy="-0.3" r="0.3" fill="none" stroke="#1c1f22" stroke-width="0.07"/><circle cx="${f(x)}" cy="-0.3" r="0.05" fill="#666"/>`;
      return g + `<path d="M${f(-L + 0.3)} -0.3L${f(-0.1)} -0.62H${f(0.35)}L${f(L - 0.3)} -0.3" fill="none" stroke="#333" stroke-width="0.05"/><path d="M${f(-0.45)} -0.62Q0 -0.8 0.35 -0.62Z" fill="#c0392b" stroke="#111" stroke-width="${s}"/><path d="M${f(L - 0.35)} -0.3L${f(L - 0.45)} ${f(-h)}h0.15" fill="none" stroke="#333" stroke-width="0.04"/>`;
    },
    person(o, w, h, R) {
      const sh = ['#2c7be5', '#e74c3c', '#27ae60', '#f39c12', '#8e44ad', '#ecf0f1'][Math.floor(R() * 6)], pa = ['#2c3e50', '#34495e', '#7f8c8d', '#4a3c2a'][Math.floor(R() * 4)], hd = h * 0.065, s = sw(w, h);
      return `<ellipse rx="0.25" ry="0.04" fill="#1b2a14" fill-opacity="0.2"/><path d="M-0.1 0L-0.08 ${f(-h * 0.47)}H0.08L0.12 0" fill="none" stroke="${pa}" stroke-width="0.1" stroke-linecap="round"/><path d="M-0.17 ${f(-h * 0.47)}L-0.19 ${f(-h * 0.8)}Q0 ${f(-h * 0.86)} 0.19 ${f(-h * 0.8)}L0.17 ${f(-h * 0.47)}Z" fill="${sh}" stroke="#222" stroke-width="${s}"/><path d="M-0.19 ${f(-h * 0.79)}L-0.24 ${f(-h * 0.52)}M0.19 ${f(-h * 0.79)}L0.25 ${f(-h * 0.52)}" stroke="${sh}" stroke-width="0.07" stroke-linecap="round"/><circle cy="${f(-h + hd)}" r="${f(hd)}" fill="#e8b98f"/><path d="M${f(-hd)} ${f(-h + hd * 0.9)}A${f(hd)} ${f(hd)} 0 0 1 ${f(hd)} ${f(-h + hd * 0.9)}Z" fill="#3a2a1f"/>`;
    },
    bench(o, w, h) {
      const s = sw(w, h);
      return rr(-w / 2, -0.47, w, 0.06, 0.01, '#a8743f', '#6b4521', s) + rr(-w / 2, -0.85, w, 0.06, 0.01, '#a8743f', '#6b4521', s) + rr(-w / 2, -0.72, w, 0.06, 0.01, '#a8743f', '#6b4521', s) + `<path d="M${f(-w / 2 + 0.1)} 0V-0.85M${f(w / 2 - 0.1)} 0V-0.85" stroke="#3b3b3b" stroke-width="0.05"/>`;
    },
    tableset(o, w, h) {
      const s = sw(w, h); let g = rr(-w * 0.25, -0.75, w * 0.5, 0.05, 0.01, '#b98352', '#6b4521', s) + `<path d="M0 -0.72V0M-0.2 0H0.2" stroke="#5b3b20" stroke-width="0.05"/>`;
      for (const k of [-1, 1]) g += `<path d="M${f(k * w * 0.36)} -0.45H${f(k * w * 0.48)}V${f(-0.95)}M${f(k * w * 0.36)} 0V-0.45M${f(k * w * 0.48)} 0V-0.45" fill="none" stroke="#7d7465" stroke-width="0.04"/>`;
      return g;
    },
    picnic(o, w, h) { const s = sw(w, h); return rr(-w / 2, -0.75, w, 0.05, 0, '#b07a45', '#6b4521', s) + rr(-w / 2 + 0.1, -0.46, w - 0.2, 0.04, 0, '#a8743f', '#6b4521', s) + `<path d="M${f(-w / 2 + 0.3)} 0L${f(-w / 2 + 0.5)} -0.72M${f(-w / 2 + 0.7)} 0L${f(-w / 2 + 0.5)} -0.72M${f(w / 2 - 0.3)} 0L${f(w / 2 - 0.5)} -0.72M${f(w / 2 - 0.7)} 0L${f(w / 2 - 0.5)} -0.72" stroke="#6b4521" stroke-width="0.05"/>`; },
    lamp(o, w, h) { return `<rect x="-0.05" y="${f(-h)}" width="0.1" height="${f(h)}" fill="#2f3438"/><path d="M-0.15 ${f(-h)}h0.3l-0.04 0.3h-0.22Z" fill="#fff3b0" stroke="#2f3438" stroke-width="0.02"/><path d="M-0.18 ${f(-h)}h0.36l-0.18 -0.12Z" fill="#2f3438"/><circle cy="${f(-h + 0.15)}" r="0.5" fill="#ffe27a" fill-opacity="0.18"/>`; },
    streetlight(o, w, h) { return `<rect x="${f(-w / 2 + 0.05)}" y="${f(-h)}" width="0.12" height="${f(h)}" fill="#3a3f44"/><path d="M${f(-w / 2 + 0.11)} ${f(-h + 0.05)}Q${f(-w / 2 + 0.6)} ${f(-h - 0.3)} ${f(w / 2 - 0.25)} ${f(-h - 0.1)}" fill="none" stroke="#3a3f44" stroke-width="0.07"/><path d="M${f(w / 2 - 0.5)} ${f(-h - 0.14)}h0.5l-0.06 0.12h-0.38Z" fill="#4a5056"/><path d="M${f(w / 2 - 0.44)} ${f(-h - 0.02)}L${f(w / 2 - 1)} 0H${f(w / 2 + 0.5)}L${f(w / 2 - 0.06)} ${f(-h - 0.02)}Z" fill="#ffe27a" fill-opacity="0.12"/>`; },
    bin(o, w, h) { return rr(-w / 2, -h, w, h, 0.05, '#2e7d4f', '#1b4f31', sw(w, h)) + rr(-w / 2 - 0.02, -h - 0.04, w + 0.04, 0.08, 0.03, '#1b4f31'); },
    swing(o, w, h) { const s = sw(w, h); return `<path d="M${f(-w / 2 - 0.3)} 0L${f(-w / 2)} ${f(-h)}L${f(-w / 2 + 0.3)} 0M${f(w / 2 - 0.3)} 0L${f(w / 2)} ${f(-h)}L${f(w / 2 + 0.3)} 0M${f(-w / 2)} ${f(-h)}H${f(w / 2)}" fill="none" stroke="#7b4f2a" stroke-width="0.08"/><path d="M${f(-w * 0.3)} ${f(-h)}V-0.45M${f(-w * 0.1)} ${f(-h)}V-0.45M${f(w * 0.1)} ${f(-h)}V-0.45M${f(w * 0.3)} ${f(-h)}V-0.45" stroke="#888" stroke-width="0.015"/>` + rr(-w * 0.32, -0.47, w * 0.24, 0.05, 0, '#e74c3c', '#7a1f16', s) + rr(w * 0.08, -0.47, w * 0.24, 0.05, 0, '#2c7be5', '#173f73', s); },
    slide(o, w, h) { const s = sw(w, h), px = -w / 2 + w * 0.38; return `<path d="M${f(-w / 2)} 0V${f(-h * 0.65)}M${f(px)} 0V${f(-h)}" stroke="#8a6820" stroke-width="0.07"/>` + rr(-w / 2, -h * 0.65, w * 0.38, 0.07, 0, '#e0b04a', '#8a6820', s) + `<path d="M${f(-w / 2)} ${f(-h * 0.98)}H${f(px)}" stroke="#2c7be5" stroke-width="0.05"/><path d="M${f(px)} ${f(-h * 0.65)}Q${f(px + (w / 2 - px) * 0.6)} ${f(-h * 0.5)} ${f(w / 2)} -0.15" fill="none" stroke="#e74c3c" stroke-width="0.12" stroke-linecap="round"/>`; },
    seesaw(o, w, h) { return `<path d="M-0.25 0L0 -0.45L0.25 0Z" fill="#2c7be5"/><path d="M${f(-w / 2)} -0.2L${f(w / 2)} -0.7" stroke="#f1c40f" stroke-width="0.08"/>`; },
    gazebo(o, w, h, R, v) {
      const s = sw(w, h), wh = h * 0.6, ov = 0.25; let g = `<path d="M${f(-w / 2 + 0.1)} 0V${f(-wh)}M${f(w / 2 - 0.1)} 0V${f(-wh)}M0 0V${f(-wh)}" stroke="#7b4f2a" stroke-width="0.12"/><path d="M${f(-w / 2)} -0.5H${f(w / 2)}M${f(-w / 2)} -0.9H${f(w / 2)}" stroke="#a06b3c" stroke-width="0.05"/>`;
      return g + `<path d="M${f(-w / 2 - ov)} ${f(-wh)}L0 ${f(-h)}L${f(w / 2 + ov)} ${f(-wh)}Z" fill="${v.c2 || '#a84a2c'}" stroke="#5a2414" stroke-width="${s}"/><path d="M0 ${f(-h)}V${f(-h - 0.25)}" stroke="#d4a017" stroke-width="0.05"/>`;
    },
    pergola(o, w, h, R) { let g = `<path d="M${f(-w / 2 + 0.1)} 0V${f(-h)}M${f(w / 2 - 0.1)} 0V${f(-h)}" stroke="#5b3b20" stroke-width="0.16"/>` + rr(-w / 2 - 0.25, -h, w + 0.5, 0.18, 0, '#8a5a30', '#5b3b20', sw(w, h)); for (let x = -w / 2; x <= w / 2 + 1e-6; x += 0.45) g += rr(x - 0.03, -h - 0.12, 0.06, 0.12, 0, '#a06b3c'); for (let i = 0; i < 3; i++) g += `<path d="${cloud(w * 0.12, 0.25, 7, R, -w / 2 + 0.1 + i * 0.12, -h + 0.25 + i * 0.5, 0.15)}" fill="#4f8a33" fill-opacity="0.85"/>`; return g; },
    roof(o, w, h, R, v) {
      const s = sw(w, h), c = (v.roof || ['#b5532f'])[0];
      if (v.roofType === 'gable') return `<path d="M${f(-w / 2 - 0.4)} 0L0 ${f(-h)}L${f(w / 2 + 0.4)} 0Z" fill="${c}" stroke="#3a1a0e" stroke-width="${s * 1.5}"/><path d="M${f(-w / 2 - 0.4)} 0H${f(w / 2 + 0.4)}" stroke="#3a1a0e" stroke-width="${s * 3}"/>`;
      const t = Math.min(w / 2, h * 1.2);
      let g = `<path d="M${f(-w / 2 - 0.4)} 0L${f(-w / 2 + t)} ${f(-h)}H${f(w / 2 - t)}L${f(w / 2 + 0.4)} 0Z" fill="${c}" stroke="#3a1a0e" stroke-width="${s * 1.5}"/>`;
      let p = ''; for (let y = 0.25; y < h; y += 0.25) { const k = y / h; p += `M${f(-w / 2 - 0.4 + (t + 0.4) * k)} ${f(-y)}H${f(w / 2 + 0.4 - (t + 0.4) * k)}`; }
      return g + `<path d="${p}" stroke="#00000033" stroke-width="${s}"/><path d="M${f(-w / 2 - 0.5)} 0H${f(w / 2 + 0.5)}" stroke="#3a1a0e" stroke-width="${s * 3}"/>`;
    },
    shaft(o, w, h) { const s = sw(w, h); return `<rect x="${f(-w / 2)}" y="${f(-h)}" width="${f(w)}" height="${f(h)}" fill="#e9e4da" fill-opacity="0.35" stroke="#4a5660" stroke-width="${s * 1.4}" stroke-dasharray="${f(s * 8)} ${f(s * 5)}"/>`; },
    house(o, w, h, R, v) {
      const s = sw(w, h), fl = Math.max(1, Math.round((v.roofType === 'flat' ? h : h * 0.72) / 3.3)), wh = v.roofType === 'flat' ? h : Math.max(2.8, h - Math.min(w * 0.35, 2.4)), wall = v.wall || '#efe6d6';
      let g = rr(-w / 2, -wh, w, wh, 0, wall, '#8f8676', s * 1.5);
      const fh = wh / fl;
      for (let k = 0; k < fl; k++) {
        const y0 = -k * fh, nw = Math.max(1, Math.floor(w / 2.2));
        for (let i = 0; i < nw; i++) { const cx = -w / 2 + (i + 0.5) * w / nw; if (k === 0 && i === Math.floor(nw / 2)) { g += rr(cx - 0.5, -2.2, 1, 2.2, 0, '#8a5a30', '#4d3218', s) + `<circle cx="${f(cx + 0.3)}" cy="-1.1" r="0.04" fill="#d4a017"/>`; continue; } g += rr(cx - 0.6, y0 - fh * 0.75, 1.2, fh * 0.5, 0, '#9cc7e0', '#5d6c78', s) + `<path d="M${f(cx)} ${f(y0 - fh * 0.75)}V${f(y0 - fh * 0.25)}" stroke="#5d6c78" stroke-width="${s}"/>`; }
        if (k) g += `<path d="M${f(-w / 2)} ${f(y0)}H${f(w / 2)}" stroke="#c9bfae" stroke-width="${f(s * 3)}"/>`;
      }
      if (v.roofType === 'gable') g += `<path d="M${f(-w / 2 - 0.4)} ${f(-wh)}L0 ${f(-h)}L${f(w / 2 + 0.4)} ${f(-wh)}Z" fill="${(v.roof || ['#b5532f'])[0]}" stroke="#3a1a0e" stroke-width="${s * 1.5}"/>`;
      else if (v.roofType === 'hip') g += `<path d="M${f(-w / 2 - 0.4)} ${f(-wh)}L${f(-w / 2 + (h - wh) * 1.2)} ${f(-h)}H${f(w / 2 - (h - wh) * 1.2)}L${f(w / 2 + 0.4)} ${f(-wh)}Z" fill="${(v.roof || ['#c0603a'])[0]}" stroke="#3a1a0e" stroke-width="${s * 1.5}"/>`;
      else g += rr(-w / 2, -h - 0.9, w, 0.9, 0, wall, '#8f8676', s * 1.5) + `<path d="M${f(w / 2 - 1.5)} ${f(-h - 0.9)}v-0.8h1v0.8" fill="#e9eef2" stroke="#7d8a94" stroke-width="${s}"/>`;
      return g;
    },
    fence(o, w, h) { let g = rr(-w / 2, -h, w, h, 0, '#d8cfbf', '#8f8676', sw(w, h)); const n = Math.max(1, Math.round(w / 2.5)); for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; g += rr(x - 0.1, -h - 0.1, 0.2, h + 0.1, 0, '#a99e8b', '#6f6658', sw(w, h)); } return g; },
    pool(o, w) { return `<path d="M${f(-w / 2)} 0V1.4H${f(w / 2)}V0Z" fill="#56b4e6" stroke="#2f6f99" stroke-width="0.03"/><path d="M${f(-w / 2)} 0.1H${f(w / 2)}" stroke="#c8ecff" stroke-width="0.03"/>` + rr(-w / 2 - 0.3, -0.05, w + 0.6, 0.05, 0, '#ece6da', '#a59d8f', 0.01); },
    bridge(o, w, h) { return `<path d="M${f(-w / 2)} 0Q0 ${f(-0.7)} ${f(w / 2)} 0" fill="none" stroke="#8a5a30" stroke-width="0.12"/><path d="M${f(-w / 2)} -0.9Q0 -1.6 ${f(w / 2)} -0.9" fill="none" stroke="#5b3b20" stroke-width="0.06"/>` + Array.from({ length: 7 }, (_, i) => { const x = -w / 2 + (i + 0.5) * w / 7, y = -0.7 * (1 - (2 * x / w) ** 2); return `<path d="M${f(x)} ${f(y)}V${f(y - 0.9)}" stroke="#5b3b20" stroke-width="0.04"/>`; }).join(''); },
    pot(o, w, h, R) { const ph = Math.min(0.6, h * 0.4), r = w / 2; return `<path d="M${f(-r)} ${f(-ph)}H${f(r)}L${f(r * 0.78)} 0H${f(-r * 0.78)}Z" fill="#b5652f" stroke="#7a3d17" stroke-width="${sw(w, h)}"/>` + ELEV.tree(o, w * 0.95, h - ph, R, { tone: 'bush', trunk: false, crown: 1 }).replace(/^/, `<g transform="translate(0 ${f(-ph)})">`) + '</g>'; },
    umbrella(o, w, h) { return `<path d="M0 0V${f(-h)}" stroke="#555" stroke-width="0.05"/><path d="M${f(-w / 2)} ${f(-h + 0.45)}Q0 ${f(-h - 0.25)} ${f(w / 2)} ${f(-h + 0.45)}Z" fill="#e74c3c" stroke="#8a2a20" stroke-width="0.02"/><path d="M${f(-w / 4)} ${f(-h + 0.28)}Q0 ${f(-h - 0.05)} ${f(w / 4)} ${f(-h + 0.28)}" fill="none" stroke="#ffffff" stroke-width="0.12"/>`; },
    playground(o, w, h) { return rr(-w / 2, -0.06, w, 0.06, 0, '#e9845a') + ELEV.slide(o, Math.min(w, 3.5), Math.min(h, 2)); }
  };
  // nhìn từ đầu xe / đầu ghế…: hình đứng phía trước
  const FRONT = {
    car(o, w, h, R, v) { const c = v.col || '#c0392b'; return `<path d="M${f(-w / 2)} -0.2V${f(-h * 0.6)}Q${f(-w / 2)} ${f(-h * 0.66)} ${f(-w / 2 + 0.15)} ${f(-h * 0.66)}L${f(-w * 0.36)} ${f(-h)}H${f(w * 0.36)}L${f(w / 2 - 0.15)} ${f(-h * 0.66)}Q${f(w / 2)} ${f(-h * 0.66)} ${f(w / 2)} ${f(-h * 0.6)}V-0.2Z" fill="${c}" stroke="#1f2428" stroke-width="0.02"/><path d="M${f(-w * 0.34)} ${f(-h * 0.7)}L${f(-w * 0.3)} ${f(-h * 0.95)}H${f(w * 0.3)}L${f(w * 0.34)} ${f(-h * 0.7)}Z" fill="#26323b"/>` + rr(-w / 2 + 0.05, -0.32, 0.25, 0.32, 0.05, '#1c1f22') + rr(w / 2 - 0.3, -0.32, 0.25, 0.32, 0.05, '#1c1f22'); },
    house(o, w, h, R, v) { if (v.roofType !== 'gable') return null; const wh = Math.max(2.8, h - Math.min(w * 0.5, 2.6)); return rr(-w / 2, -wh, w, wh, 0, v.wall || '#efe6d6', '#8f8676', 0.03) + `<path d="M${f(-w / 2 - 0.3)} ${f(-wh)}L0 ${f(-h)}L${f(w / 2 + 0.3)} ${f(-wh)}Z" fill="${(v.roof || ['#b5532f'])[1] || '#8e3b22'}" stroke="#3a1a0e" stroke-width="0.04"/>` + rr(-0.6, -wh * 0.7, 1.2, wh * 0.35, 0, '#9cc7e0', '#5d6c78', 0.02); }
  };

  /* ---------- thư viện ---------- */
  const CATS = [['tree', 'Cây xanh'], ['garden', 'Sân vườn'], ['build', 'Nhà, công trình'], ['urban', 'Đô thị, giao thông'], ['park', 'Công viên, vui chơi'], ['people', 'Người, xe']];
  // k: [tên, nhóm, ký hiệu mặt bằng, mặt đứng, w, d, h, tham số, khối 3D, mặt nền (vẽ dưới)]
  const L = {};
  const add = (k, name, cat, p, e, w, d, h, v, g3, ground) => { L[k] = { k, name, cat, p, e, w, d, h, v: v || {}, g3: g3 || p, ground: !!ground }; };
  add('treeShade', 'Cây bóng mát (sấu, bàng, xà cừ)', 'tree', 'tree', 'tree', 6, 6, 8, { tone: 'shade' }, 'tree');
  add('treeSmall', 'Cây bóng mát nhỏ (lộc vừng, osaka)', 'tree', 'tree', 'tree', 3.5, 3.5, 4.5, { tone: 'shade' }, 'tree');
  add('treeRed', 'Cây phượng vĩ, hoa đỏ', 'tree', 'tree', 'tree', 7, 7, 8, { tone: 'flower_red' }, 'tree');
  add('treePurple', 'Cây bằng lăng, hoa tím', 'tree', 'tree', 'tree', 5, 5, 7, { tone: 'flower_purple' }, 'tree');
  add('treeYellow', 'Cây hoàng yến, osaka vàng', 'tree', 'tree', 'tree', 4.5, 4.5, 6, { tone: 'flower_yellow' }, 'tree');
  add('treeFruit', 'Cây ăn trái (xoài, bưởi)', 'tree', 'tree', 'tree', 5, 5, 5.5, { tone: 'fruit' }, 'tree');
  add('palmCoco', 'Cây dừa', 'tree', 'palm', 'palm', 5, 5, 9, { n: 12 }, 'palm');
  add('palmAreca', 'Cây cau, cau vua', 'tree', 'palm', 'palm', 3, 3, 7, { n: 9, wide: 0.12 }, 'palm');
  add('palmFan', 'Cây cọ, chà là', 'tree', 'palm', 'palm', 3, 3, 4, { n: 14, wide: 0.2 }, 'palm');
  add('pine', 'Cây tùng, thông, bách', 'tree', 'conifer', 'conifer', 2.5, 2.5, 6, {}, 'conifer');
  add('shrub', 'Bụi cây xanh', 'tree', 'tree', 'shrub', 1.2, 1.2, 1, { tone: 'bush', trunk: false }, 'shrub');
  add('shrubFlower', 'Bụi hoa (giấy, trang, dâm bụt)', 'tree', 'tree', 'shrub', 1.4, 1.4, 1.3, { tone: 'bush_flower', trunk: false }, 'shrub');
  add('topiary', 'Cây cắt tỉa tròn (ắc ó, cẩm tú mai)', 'tree', 'tree', 'shrub', 0.9, 0.9, 0.9, { tone: 'topiary', trunk: false }, 'shrub');
  add('hedge', 'Hàng rào cây xanh', 'tree', 'hedge', 'hedge', 4, 0.6, 1.2, {}, 'hedge');
  add('potBig', 'Chậu cây lớn', 'tree', 'pot', 'pot', 0.8, 0.8, 1.6, {}, 'pot');

  add('bed', 'Bồn hoa chữ nhật', 'garden', 'bed', 'bed', 3, 1.2, 0.6, {}, 'bed');
  add('bedRound', 'Bồn hoa tròn', 'garden', 'bed', 'bed', 2.4, 2.4, 0.6, { round: 1 }, 'bed');
  add('lawn', 'Thảm cỏ', 'garden', 'lawn', 'lawn', 5, 4, 0.05, {}, 'lawn', true);
  add('stones', 'Lối đi đá bước', 'garden', 'stones', 'slab', 4, 0.7, 0.04, { ecol: '#c7c0b2' }, 'stones', true);
  add('deck', 'Sàn gỗ', 'garden', 'deck', 'slab', 4, 3, 0.15, { ecol: '#b47c47', eline: '#7a4e26' }, 'slab', true);
  add('paving', 'Sân lát gạch', 'garden', 'paving', 'slab', 5, 4, 0.08, { ecol: '#d9d0c1' }, 'slab', true);
  add('pond', 'Hồ cá Koi', 'garden', 'pond', 'pond', 3.5, 2.4, 0.4, {}, 'pond', true);
  add('fountain', 'Đài phun nước', 'garden', 'fountain', 'fountain', 2.4, 2.4, 1.8, {}, 'fountain');
  add('rock', 'Đá cảnh', 'garden', 'rock', 'rock', 1.2, 0.9, 0.7, {}, 'rock');
  add('lamp', 'Đèn sân vườn', 'garden', 'lamp', 'lamp', 0.3, 0.3, 0.8, {}, 'lamp');
  add('tableset', 'Bộ bàn ghế sân vườn', 'garden', 'tableset', 'tableset', 2.2, 2.2, 0.95, {}, 'tableset');
  add('umbrella', 'Dù che nắng', 'garden', 'umbrella', 'umbrella', 2.6, 2.6, 2.4, {}, 'umbrella');
  add('pergola', 'Giàn hoa (pergola)', 'garden', 'pergola', 'pergola', 4, 3, 2.6, {}, 'pergola');
  add('pool', 'Hồ bơi', 'garden', 'pool', 'pool', 8, 4, 0.05, {}, 'pool', true);

  add('townhouse', 'Nhà phố mái bằng', 'build', 'flat', 'house', 5, 15, 11, { roofType: 'flat' }, 'house');
  add('houseGable', 'Nhà mái ngói hai mái', 'build', 'gable', 'house', 10, 7, 6.5, { roofType: 'gable' }, 'house');
  add('villa', 'Biệt thự mái thái (4 mái)', 'build', 'hip', 'house', 12, 10, 8.5, { roofType: 'hip' }, 'house');
  add('roofHip', 'Mái thái 4 mái (đặt lên tường)', 'build', 'hip', 'roof', 12, 10, 2.4, { roofType: 'hip' }, 'roof');
  add('roofGable', 'Mái ngói 2 mái (đặt lên tường)', 'build', 'gable', 'roof', 10, 7, 2.2, { roofType: 'gable' }, 'roof');
  add('shaft', 'Hộp kỹ thuật (gen ống đứng)', 'build', 'shaft', 'shaft', 0.6, 0.5, 3.3, {}, 'shaft');
  add('gazebo', 'Chòi nghỉ bát giác', 'build', 'gazebo', 'gazebo', 3.5, 3.5, 3.6, {}, 'gazebo');
  add('fence', 'Tường rào', 'build', 'fence', 'fence', 10, 0.2, 1.8, {}, 'fence');
  add('bridge', 'Cầu gỗ', 'build', 'bridge', 'bridge', 4, 1.4, 1, {}, 'bridge', true);

  add('road', 'Đường nhựa 2 làn', 'urban', 'road', 'slab', 20, 7, 0.05, { ecol: '#55595d' }, 'slab', true);
  add('sidewalk', 'Vỉa hè lát gạch', 'urban', 'paving', 'slab', 20, 3, 0.15, { tile: 0.5, col: '#cfc8bc', joint: '#a8a094', ecol: '#cfc8bc' }, 'slab', true);
  add('streetlight', 'Đèn đường', 'urban', 'streetlight', 'streetlight', 1.8, 0.4, 7, {}, 'streetlight');
  add('bench', 'Ghế công viên', 'urban', 'bench', 'bench', 1.6, 0.6, 0.85, {}, 'bench');
  add('bin', 'Thùng rác', 'urban', 'bin', 'bin', 0.55, 0.55, 0.95, {}, 'bin');

  add('playground', 'Sân chơi trẻ em', 'park', 'playground', 'playground', 6, 5, 0.05, {}, 'playground', true);
  add('swing', 'Xích đu', 'park', 'swing', 'swing', 2.8, 1.6, 2.2, {}, 'swing');
  add('slide', 'Cầu trượt', 'park', 'slide', 'slide', 3.5, 1, 2, {}, 'slide');
  add('seesaw', 'Bập bênh', 'park', 'seesaw', 'seesaw', 3, 0.6, 0.7, {}, 'seesaw');
  add('picnic', 'Bàn picnic', 'park', 'picnic', 'picnic', 1.9, 1.6, 0.78, {}, 'picnic');

  add('person', 'Người đi bộ', 'people', 'person', 'person', 0.55, 0.35, 1.68, {}, 'person');
  add('child', 'Trẻ em', 'people', 'person', 'person', 0.4, 0.26, 1.15, {}, 'person');
  add('car', 'Ô tô con', 'people', 'car', 'car', 4.5, 1.8, 1.5, {}, 'car');
  add('moto', 'Xe máy', 'people', 'moto', 'moto', 1.9, 0.7, 1.1, {}, 'moto');

  const lib = k => L[k] || L.treeShade;
  const dims = o => { const L0 = lib(o.k); return { w: +o.w || L0.w, d: +o.d || L0.d, h: +o.h || L0.h }; };
  const vOf = o => Object.assign({}, lib(o.k).v, o.col ? { col: o.col } : {});

  // mặt bằng: nhóm đã đặt đúng chỗ, xoay
  function plan(o) {
    const L0 = lib(o.k), { w, d } = dims(o), fn = PLAN[L0.p] || PLAN.tree;
    return `<g transform="translate(${f(o.x)} ${f(o.y)}) rotate(${f(+o.rot || 0)})${o.flip ? ' scale(1 -1)' : ''}">${fn(o, w, d, rnd(o.id + (o.seed || '')), vOf(o))}</g>`;
  }
  // ký hiệu thu nhỏ cho thư viện
  function thumb(k, size, view) {
    const L0 = lib(k), o = { id: 'thumb' + k, k }, { w, d, h } = dims(o);
    if (view === 'elev') { const sc = size * 0.86 / Math.max(w, h); return `<svg viewBox="${-size / 2} ${-size + 4} ${size} ${size}" width="${size}" height="${size}"><g transform="scale(${sc})">${(ELEV[L0.e] || ELEV.tree)(o, w, h, rnd(o.id), vOf(o))}</g></svg>`; }
    const sc = size * 0.84 / Math.max(w, d);
    return `<svg viewBox="${-size / 2} ${-size / 2} ${size} ${size}" width="${size}" height="${size}"><g transform="scale(${sc})">${(PLAN[L0.p] || PLAN.tree)(o, w, d, rnd(o.id), vOf(o))}</g></svg>`;
  }
  // mặt đứng: du = hướng trục u trên mặt bằng; cx, cy là điểm chân (px), s px/m
  function elev(o, cx, cy, s, du) {
    const L0 = lib(o.k), { w, d, h } = dims(o), a = (+o.rot || 0) * Math.PI / 180, ca = Math.cos(a) * du[0] + Math.sin(a) * du[1], sa = -Math.sin(a) * du[0] + Math.cos(a) * du[1];
    const pw = Math.max(0.05, Math.abs(w * ca) + Math.abs(d * sa)), side = !FRONT[L0.e] || Math.abs(ca) >= Math.abs(sa);
    const R = rnd(o.id + (o.seed || '')), v = vOf(o), flip = ca < 0 || (Math.abs(ca) < 1e-6 && sa < 0);
    let body = side ? null : FRONT[L0.e](o, pw, h, R, v);
    if (!body) body = (ELEV[L0.e] || ELEV.tree)(o, pw, h, R, v);
    return `<g transform="translate(${f(cx)} ${f(cy)}) scale(${f(s)})${flip ? ' scale(-1 1)' : ''}">${body}</g>`;
  }
  // khung bao trên mặt bằng (để chọn, bắt điểm)
  function corners(o) { const { w, d } = dims(o), a = (+o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [o.x + c * i * w / 2 - s * j * d / 2, o.y + s * i * w / 2 + c * j * d / 2]); }

  /* ---------- khối 3D (three.js): trục y lên, gốc tại chân ---------- */
  function mesh(o, T, mat, cyl) {
    const L0 = lib(o.k), { w, d, h } = dims(o), v = vOf(o), g = new T.Group(), R = rnd(o.id);
    const add = (geo, c, x, y, z, rx, ry) => { const m = new T.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
    const box = (bw, bh, bd, c, x, y, z) => add(new T.BoxGeometry(Math.max(0.01, bw), Math.max(0.01, bh), Math.max(0.01, bd)), c, x, y, z);
    const hx = s => parseInt(String(s).slice(1), 16);
    const T0 = TREES[v.tone || 'shade'];
    switch (L0.g3) {
      case 'tree': { const cr = h * 0.34; g.add(cyl([0, 0, 0], [0, h - cr, 0], Math.max(0.06, w * 0.04), mat(0x6b4a2b))); for (let i = 0; i < 4; i++) { const m = add(new T.IcosahedronGeometry(1, 1), hx(T0.c[i % 2 ? 1 : 0]), (R() - 0.5) * w * 0.3, h - cr + (R() - 0.3) * cr * 0.4, (R() - 0.5) * d * 0.3); m.scale.set(w * (0.32 + R() * 0.1), cr * (0.8 + R() * 0.2), d * (0.32 + R() * 0.1)); } if (T0.fl) for (let i = 0; i < 14; i++) { const a = R() * 6.28, b = R() * 1.4; add(new T.SphereGeometry(Math.max(0.08, w * 0.03), 5, 4), hx(T0.fl[i % T0.fl.length]), Math.cos(a) * Math.cos(b) * w * 0.42, h - cr + Math.sin(b) * cr * 0.8, Math.sin(a) * Math.cos(b) * d * 0.42); } break; }
      case 'palm': { const top = h * 0.85; g.add(cyl([0, 0, 0], [w * 0.05, top, 0], Math.max(0.08, w * 0.03), mat(0x8a7a5a))); const n = v.n || 10; for (let k = 0; k < n; k++) { const a = k / n * 6.28, f0 = new T.Group(); f0.position.set(w * 0.05, top, 0); f0.rotation.y = -a; const leaf = new T.Mesh(new T.BoxGeometry(w * 0.48, 0.03, w * (v.wide || 0.16) * 0.6), mat(k % 2 ? 0x4f8f34 : 0x3a7428)); leaf.position.x = w * 0.22; leaf.rotation.z = -0.5; f0.add(leaf); g.add(f0); } break; }
      case 'conifer': { g.add(cyl([0, 0, 0], [0, h * 0.2, 0], Math.max(0.05, w * 0.04), mat(0x5a3d22))); [[0.12, 0.62, 0x1f4f2f], [0.38, 0.82, 0x2f6b40], [0.6, 1, 0x3f7f4e]].forEach(([a, b, c]) => { const m = add(new T.ConeGeometry(w / 2 * (1 - a * 0.7), h * (b - a) * 1.3, 12), c, 0, h * (a + b) / 2 - h * 0.05, 0); }); break; }
      case 'shrub': { const m = add(new T.IcosahedronGeometry(1, 2), hx(T0.c[1]), 0, h / 2, 0); m.scale.set(w / 2, h / 2, d / 2); if (T0.fl) for (let i = 0; i < 10; i++) { const a = R() * 6.28, b = R() * 1.2; add(new T.SphereGeometry(0.05, 5, 4), hx(T0.fl[i % T0.fl.length]), Math.cos(a) * Math.cos(b) * w * 0.5, h / 2 + Math.sin(b) * h * 0.5, Math.sin(a) * Math.cos(b) * d * 0.5); } break; }
      case 'hedge': box(w, h, d, 0x3a7428, 0, h / 2, 0); break;
      case 'pot': { add(new T.CylinderGeometry(w / 2, w * 0.38, Math.min(0.6, h * 0.4), 16), 0xb5652f, 0, Math.min(0.3, h * 0.2), 0); const m = add(new T.IcosahedronGeometry(1, 2), 0x4f8a33, 0, Math.min(0.6, h * 0.4) + (h - Math.min(0.6, h * 0.4)) / 2, 0); m.scale.set(w * 0.48, (h - Math.min(0.6, h * 0.4)) / 2, d * 0.48); break; }
      case 'bed': { box(w, Math.min(0.35, h * 0.5), d, 0xa59d8f, 0, Math.min(0.35, h * 0.5) / 2, 0); box(w - 0.16, 0.05, d - 0.16, 0x6d4c30, 0, Math.min(0.35, h * 0.5), 0); for (let i = 0; i < Math.min(40, Math.round(w * d * 10)); i++) add(new T.SphereGeometry(0.06, 5, 4), hx(FLOWERS[i % FLOWERS.length]), (R() - 0.5) * (w - 0.3), Math.min(0.35, h * 0.5) + 0.1 + R() * 0.15, (R() - 0.5) * (d - 0.3)); break; }
      case 'lawn': box(w, 0.03, d, 0x7fb357, 0, 0.015, 0); break;
      case 'stones': { const n = Math.max(1, Math.round(w / 0.6)); for (let i = 0; i < n; i++) { const m = add(new T.CylinderGeometry(0.25, 0.27, 0.05, 9), 0xc7c0b2, -w / 2 + (i + 0.5) * w / n, 0.025, (i % 2 ? 1 : -1) * d * 0.12); m.scale.set(Math.min(1, w / n * 1.6), 1, d * 1.2); } break; }
      case 'slab': box(w, Math.max(0.02, h), d, hx(v.ecol || '#bdb3a2'), 0, Math.max(0.02, h) / 2, 0); break;
      case 'pond': { const m = add(new T.CylinderGeometry(1, 1, 0.04, 28), 0x3f8fc2, 0, 0.02, 0); m.scale.set(w / 2, 1, d / 2); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; add(new T.DodecahedronGeometry(0.14), 0xa39e92, Math.cos(a) * w / 2 * 0.95, 0.06, Math.sin(a) * d / 2 * 0.95); } break; }
      case 'fountain': { add(new T.CylinderGeometry(w / 2, w / 2, 0.45, 24), 0xd8d1c3, 0, 0.225, 0); add(new T.CylinderGeometry(w / 2 - 0.1, w / 2 - 0.1, 0.02, 24), 0x4a9bcc, 0, 0.44, 0); add(new T.CylinderGeometry(0.1, 0.12, h * 0.7, 10), 0xcfc8ba, 0, h * 0.35, 0); add(new T.CylinderGeometry(w * 0.22, w * 0.12, 0.12, 16), 0xd8d1c3, 0, h * 0.7, 0); add(new T.ConeGeometry(0.15, h * 0.3, 10), new T.MeshStandardMaterial({ color: 0x9fd4f2, transparent: true, opacity: 0.6 }), 0, h * 0.85, 0); break; }
      case 'rock': { const m = add(new T.DodecahedronGeometry(1, 0), 0x8f8c85, 0, h * 0.35, 0); m.scale.set(w / 2, h * 0.6, d / 2); break; }
      case 'lamp': { g.add(cyl([0, 0, 0], [0, h, 0], 0.04, mat(0x2f3438))); add(new T.SphereGeometry(0.12, 10, 8), new T.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffe27a, emissiveIntensity: 0.8 }), 0, h, 0); break; }
      case 'streetlight': { g.add(cyl([-w / 2 + 0.1, 0, 0], [-w / 2 + 0.1, h, 0], 0.07, mat(0x3a3f44))); g.add(cyl([-w / 2 + 0.1, h, 0], [w / 2 - 0.25, h + 0.1, 0], 0.04, mat(0x3a3f44))); box(0.5, 0.12, 0.25, new T.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffe27a, emissiveIntensity: 0.6 }), w / 2 - 0.25, h + 0.05, 0); break; }
      case 'tableset': { add(new T.CylinderGeometry(w * 0.28, w * 0.28, 0.05, 20), 0xb98352, 0, 0.75, 0); g.add(cyl([0, 0, 0], [0, 0.75, 0], 0.04, mat(0x5b3b20))); for (let i = 0; i < 4; i++) { const a = (i * 90 + 45) * Math.PI / 180, r = w * 0.28 + w * 0.12; box(w * 0.17, 0.45, w * 0.17, 0xf4f1e8, Math.cos(a) * r, 0.225, Math.sin(a) * r); } break; }
      case 'umbrella': { g.add(cyl([0, 0, 0], [0, h, 0], 0.03, mat(0x555555))); add(new T.ConeGeometry(w / 2, 0.5, 8), 0xe74c3c, 0, h - 0.2, 0); break; }
      case 'pergola': { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(0.16, h, 0.16, 0x5b3b20, x * (w / 2 - 0.15), h / 2, z * (d / 2 - 0.15)); for (const z of [-1, 1]) box(w + 0.4, 0.18, 0.14, 0x8a5a30, 0, h, z * (d / 2 - 0.15)); for (let x = -w / 2; x <= w / 2 + 1e-6; x += 0.45) box(0.06, 0.12, d + 0.5, 0xa06b3c, x, h + 0.15, 0); break; }
      case 'pool': { box(w, 0.06, d, 0xece6da, 0, 0.03, 0); box(w - 0.6, 0.07, d - 0.6, new T.MeshStandardMaterial({ color: 0x3aa0d8, roughness: 0.15, metalness: 0.1 }), 0, 0.035, 0); break; }
      case 'house': {
        const rt = v.roofType, wh = rt === 'flat' ? h : Math.max(2.8, h - Math.min(Math.min(w, d) * 0.35, 2.4));
        box(w, wh, d, hx(v.wall || '#efe6d6'), 0, wh / 2, 0);
        const fl = Math.max(1, Math.round(wh / 3.3));
        for (let k = 0; k < fl; k++) for (const z of [-1, 1]) box(w * 0.8, 1.3, 0.05, new T.MeshStandardMaterial({ color: 0x7fa9c2, roughness: 0.2 }), 0, k * wh / fl + wh / fl * 0.5, z * (d / 2 + 0.01));
        if (rt === 'flat') { box(w, 0.9, 0.15, hx(v.wall || '#efe6d6'), 0, wh + 0.45, -d / 2 + 0.07); box(w, 0.9, 0.15, hx(v.wall || '#efe6d6'), 0, wh + 0.45, d / 2 - 0.07); box(0.15, 0.9, d, hx(v.wall || '#efe6d6'), -w / 2 + 0.07, wh + 0.45, 0); box(0.15, 0.9, d, hx(v.wall || '#efe6d6'), w / 2 - 0.07, wh + 0.45, 0); add(new T.CylinderGeometry(0.55, 0.55, 1.2, 14), 0xe9eef2, w / 2 - 1, wh + 0.6, -d / 2 + 1); }
        else if (rt === 'gable') { const sh = new T.Shape([new T.Vector2(-d / 2 - 0.4, 0), new T.Vector2(d / 2 + 0.4, 0), new T.Vector2(0, h - wh)]); const m = add(new T.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: false }), hx((v.roof || ['#b5532f'])[0]), -w / 2 - 0.2, wh, 0); m.rotation.y = Math.PI / 2; m.position.set(-w / 2 - 0.2, wh, 0); }
        else { const m = add(new T.ConeGeometry(1, 1, 4), hx((v.roof || ['#c0603a'])[0]), 0, wh + (h - wh) / 2, 0); m.rotation.y = Math.PI / 4; m.scale.set((w + 0.8) * 0.7071, h - wh, (d + 0.8) * 0.7071); }
        break;
      }
      case 'roof': {
        const c = hx((v.roof || ['#b5532f'])[0]);
        if (v.roofType === 'gable') { const sh = new T.Shape([new T.Vector2(-d / 2 - 0.4, 0), new T.Vector2(d / 2 + 0.4, 0), new T.Vector2(0, h)]); const m = add(new T.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: false }), c); m.rotation.y = Math.PI / 2; m.position.set(-w / 2 - 0.2, 0, 0); }
        else { const m = add(new T.ConeGeometry(1, 1, 4), c, 0, h / 2, 0); m.rotation.y = Math.PI / 4; m.scale.set((w + 0.8) * 0.7071, h, (d + 0.8) * 0.7071); }
        break;
      }
      case 'shaft': { box(w, h, d, new T.MeshStandardMaterial({ color: 0xd9d3c7, transparent: true, opacity: 0.32, roughness: 0.9, depthWrite: false }), 0, h / 2, 0); break; }
      case 'gazebo': { for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.28; box(0.12, h * 0.6, 0.12, 0x7b4f2a, Math.cos(a) * (w / 2 - 0.1), h * 0.3, Math.sin(a) * (d / 2 - 0.1)); } add(new T.CylinderGeometry(w / 2, w / 2, 0.1, 8), 0xa06b3c, 0, 0.05, 0); add(new T.ConeGeometry(w / 2 + 0.3, h * 0.4, 8), hx(v.c2 || '#a84a2c'), 0, h * 0.8, 0); break; }
      case 'fence': { box(w, h, d, 0xd8cfbf, 0, h / 2, 0); const n = Math.max(1, Math.round(w / 2.5)); for (let i = 0; i <= n; i++) box(0.25, h + 0.1, d + 0.1, 0xa99e8b, -w / 2 + i * w / n, (h + 0.1) / 2, 0); break; }
      case 'bridge': { box(w, 0.1, d, 0xa8743f, 0, 0.35, 0); for (const z of [-1, 1]) box(w, 0.06, 0.06, 0x5b3b20, 0, 1.2, z * (d / 2 - 0.03)); for (let i = 0; i <= 4; i++) for (const z of [-1, 1]) box(0.06, 0.85, 0.06, 0x5b3b20, -w / 2 + i * w / 4, 0.8, z * (d / 2 - 0.03)); break; }
      case 'bench': { for (let i = 0; i < 3; i++) box(w, 0.04, d / 4, 0xa8743f, 0, 0.45, -d / 2 + (i + 0.5) * d / 3.5); box(w, 0.3, 0.04, 0xa8743f, 0, 0.7, -d / 2); for (const x of [-1, 1]) box(0.05, 0.45, d, 0x3b3b3b, x * (w / 2 - 0.1), 0.225, 0); break; }
      case 'bin': add(new T.CylinderGeometry(w / 2, w * 0.45, h, 14), 0x2e7d4f, 0, h / 2, 0); break;
      case 'picnic': { box(w, 0.05, d * 0.44, 0xb07a45, 0, 0.75, 0); for (const z of [-1, 1]) box(w, 0.04, d * 0.16, 0xa8743f, 0, 0.45, z * (d / 2 - d * 0.08)); for (const x of [-1, 1]) box(0.06, 0.75, d, 0x6b4521, x * (w / 2 - 0.4), 0.37, 0); break; }
      case 'swing': { for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(cyl([x * w / 2, 0, z * d / 2], [x * w / 2, h, 0], 0.05, mat(0x7b4f2a))); g.add(cyl([-w / 2, h, 0], [w / 2, h, 0], 0.05, mat(0x7b4f2a))); box(w * 0.22, 0.04, 0.24, 0xe74c3c, -w * 0.21, 0.45, 0); box(w * 0.22, 0.04, 0.24, 0x2c7be5, w * 0.21, 0.45, 0); break; }
      case 'slide': { box(w * 0.38, 0.07, d, 0xe0b04a, -w / 2 + w * 0.19, h * 0.65, 0); for (const x of [-w / 2, -w / 2 + w * 0.38]) for (const z of [-1, 1]) box(0.07, h * 0.65, 0.07, 0x8a6820, x, h * 0.325, z * d / 2 * 0.9); const m = box(Math.hypot(w * 0.62, h * 0.6), 0.04, d * 0.44, 0xe74c3c, w * 0.19, h * 0.35, 0); m.rotation.z = -Math.atan2(h * 0.6, w * 0.62); break; }
      case 'seesaw': { const m = box(w, 0.06, 0.26, 0xf1c40f, 0, 0.45, 0); m.rotation.z = 0.15; add(new T.ConeGeometry(0.2, 0.45, 4), 0x2c7be5, 0, 0.225, 0); break; }
      case 'playground': { box(w, 0.04, d, 0xe9845a, 0, 0.02, 0); box(w * 0.25, 1.2, d * 0.25, 0x2c7be5, -w * 0.22, 0.6, -d * 0.18); box(w * 0.25, 0.6, d * 0.25, 0xf1c40f, w * 0.22, 0.3, d * 0.18); break; }
      case 'person': { g.add(cyl([-0.08, 0, 0], [-0.08, h * 0.47, 0], 0.06, mat(0x2c3e50))); g.add(cyl([0.08, 0, 0], [0.08, h * 0.47, 0], 0.06, mat(0x2c3e50))); add(new T.CylinderGeometry(w * 0.32, w * 0.28, h * 0.35, 10), [0x2c7be5, 0xe74c3c, 0x27ae60, 0xf39c12][Math.floor(R() * 4)], 0, h * 0.64, 0); add(new T.SphereGeometry(h * 0.065, 10, 8), 0xe8b98f, 0, h * 0.92, 0); break; }
      case 'car': { const c = hx(v.col || ['#c0392b', '#f0f0f0', '#2c5d9e', '#3b3f44', '#e3b23c'][Math.floor(R() * 5)]); box(w, h * 0.45, d, c, 0, 0.3 + h * 0.2, 0); box(w * 0.5, h * 0.38, d * 0.88, new T.MeshStandardMaterial({ color: 0x26323b, roughness: 0.2 }), -w * 0.05, h * 0.78, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) { const m = add(new T.CylinderGeometry(0.32, 0.32, 0.22, 14), 0x1c1f22, x * w * 0.31, 0.32, z * (d / 2 - 0.1)); m.rotation.x = Math.PI / 2; } break; }
      case 'moto': { box(w * 0.6, 0.25, 0.25, 0xc0392b, 0, 0.62, 0); for (const x of [-1, 1]) { const m = add(new T.TorusGeometry(0.27, 0.05, 6, 16), 0x1c1f22, x * (w / 2 - 0.3), 0.3, 0); } break; }
      default: box(w, h, d, 0x9aa7b2, 0, h / 2, 0);
    }
    g.position.set(o.x, +o.z || 0, o.y); g.rotation.y = -(+o.rot || 0) * Math.PI / 180;
    return g;
  }
  return { LIB: L, CATS, lib, dims, plan, elev, thumb, mesh, corners };
});
