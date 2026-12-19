/*
 * Ký hiệu quy ước cho bản vẽ in (một nét, đen trắng), theo cách thể hiện của
 * TCVN 4036:1985 (ký hiệu đường ống kỹ thuật vệ sinh), ISO 4067-1 (ký hiệu cấp thoát nước)
 * và ISO 14617-8 (van), cùng ký hiệu béc tưới thông dụng trên bản vẽ tưới (vùng phun tô theo góc).
 * Mọi hình vẽ quanh gốc tọa độ, đơn vị px (1 px = 1/96 in khi in), không theo tỉ lệ bản vẽ.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TuoiSym = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const n = v => (+v).toFixed(2);
  const ang = v => +(Math.atan2(v[1], v[0]) * 180 / Math.PI).toFixed(1);
  const K = '#000', Wt = '#fff';
  const hz = dirs => (dirs || []).filter(d => Math.hypot(d.v[0], d.v[1]) > 0.3);
  const vt = dirs => (dirs || []).filter(d => Math.hypot(d.v[0], d.v[1]) <= 0.3);
  // ống đứng: tròn có chấm (đi lên) hoặc chữ thập (đi xuống)
  const riser = (d, r) => `<circle r="${n(r)}" fill="${Wt}" stroke="${K}" stroke-width="0.9"/>${d.v[2] > 0 ? `<circle r="${n(r * 0.3)}" fill="${K}"/>` : `<path d="M${n(-r * 0.6)} ${n(-r * 0.6)}L${n(r * 0.6)} ${n(r * 0.6)}M${n(r * 0.6)} ${n(-r * 0.6)}L${n(-r * 0.6)} ${n(r * 0.6)}" stroke="${K}" stroke-width="0.9"/>`}`;
  const bowtie = (w, h) => `<path d="M${n(-w)} ${n(-h)}L${n(w)} ${n(h)}V${n(-h)}L${n(-w)} ${n(h)}Z" fill="${Wt}" stroke="${K}" stroke-width="0.9" stroke-linejoin="round"/>`;
  /* ----- phụ kiện ống ----- */
  function fit(f, z) {
    z = z || 1; const k = f.kind, H = hz(f.dirs), V = vt(f.dirs), a0 = H[0] ? ang(H[0].v) : 0;
    let g = '';
    if (f.link) { // khởi thủy / tê ren gắn béc trên thân ống: ô vuông đặc nhỏ
      if (k === 'saddle') return `<g transform="rotate(${a0})"><path d="M-3 -2.6A3 3 0 0 1 3 -2.6" fill="none" stroke="${K}" stroke-width="1"/><path d="M-3.4 0H3.4" stroke="${K}" stroke-width="1"/></g>`;
      return `<rect x="-1.6" y="-1.6" width="3.2" height="3.2" fill="${K}"/>`;
    }
    if (k === 'tee' || k === 'rtee' || k === 'cross') g += `<circle r="${n(2.3 * z)}" fill="${K}"/>`;
    else if (k === 'elbow') g += `<circle r="${n(1.25 * z)}" fill="${K}"/>`;
    else if (k === 'cap') g += `<g transform="rotate(${a0})"><path d="M${n(-0.6 * z)} ${n(-4 * z)}V${n(4 * z)}" stroke="${K}" stroke-width="${n(1.6 * z)}"/></g>`;
    else if (k === 'reducer') {
      const big = (f.dirs || []).find(d => d.t === f.pa) || H[0], dir = big && Math.hypot(big.v[0], big.v[1]) > 0.3 ? ang(big.v) : a0;
      g += `<g transform="rotate(${dir})"><path d="M${n(3 * z)} ${n(-3.4 * z)}V${n(3.4 * z)}L${n(-3 * z)} ${n(1.6 * z)}V${n(-1.6 * z)}Z" fill="${Wt}" stroke="${K}" stroke-width="0.9" stroke-linejoin="round"/></g>`;
    } else if (k === 'coupling') g += `<g transform="rotate(${a0})"><path d="M${n(-1.6 * z)} ${n(-3.2 * z)}V${n(3.2 * z)}M${n(1.6 * z)} ${n(-3.2 * z)}V${n(3.2 * z)}" stroke="${K}" stroke-width="1"/></g>`;
    else if (k === 'male' || k === 'female') g += `<g transform="rotate(${a0})"><path d="M0 ${n(-3.4 * z)}V${n(3.4 * z)}" stroke="${K}" stroke-width="1.2"/><path d="M${k === 'male' ? n(1.2 * z) : n(-1.2 * z)} ${n(-2.4 * z)}l${k === 'male' ? n(1.4 * z) : n(-1.4 * z)} ${n(1.2 * z)}l${k === 'male' ? n(-1.4 * z) : n(1.4 * z)} ${n(1.2 * z)}l${k === 'male' ? n(1.4 * z) : n(-1.4 * z)} ${n(1.2 * z)}" fill="none" stroke="${K}" stroke-width="0.8"/></g>`;
    else if (k === 'valve') g += `<g transform="rotate(${a0})">${bowtie(4.2 * z, 3 * z)}<circle r="${n(1.3 * z)}" fill="${K}"/></g>`;
    else if (k === 'start') g += `<rect x="-1.8" y="-1.8" width="3.6" height="3.6" fill="${K}"/>`;
    else g += `<circle r="${n(1.4 * z)}" fill="${K}"/>`;
    for (const d of V) g += riser(d, 3.6 * z);
    return g;
  }
  /* ----- béc tưới: vòng tròn, phần trong tô theo góc phun; nhỏ giọt tam giác; sủi gốc vuông ----- */
  function sector(r, arc, rot) {
    if (arc >= 359) return `<circle r="${n(r)}" fill="${K}"/>`;
    const a0 = (rot - arc / 2) * Math.PI / 180, a1 = (rot + arc / 2) * Math.PI / 180;
    return `<path d="M0 0L${n(r * Math.cos(a0))} ${n(r * Math.sin(a0))}A${n(r)} ${n(r)} 0 ${arc > 180 ? 1 : 0} 1 ${n(r * Math.cos(a1))} ${n(r * Math.sin(a1))}Z" fill="${K}"/>`;
  }
  function em(sp, it, z) {
    z = z || 1; sp = sp || {}; const pat = sp.pat || 'drip', arc = +(it && it.arc) || sp.arc || 360, rot = +(it && it.rot) || 0, r = 4.6 * z;
    if (sp.inline || pat === 'dripline') return `<circle r="${n(1.6 * z)}" fill="${K}"/>`;
    if (pat === 'drip') return `<path d="M0 ${n(-3.8 * z)}L${n(3.4 * z)} ${n(2.4 * z)}H${n(-3.4 * z)}Z" fill="${K}" stroke="${Wt}" stroke-width="0.6" stroke-linejoin="round"/>`;
    if (pat === 'bubbler') return `<rect x="${n(-3.2 * z)}" y="${n(-3.2 * z)}" width="${n(6.4 * z)}" height="${n(6.4 * z)}" fill="${K}" stroke="${Wt}" stroke-width="0.6"/><circle r="${n(1.1 * z)}" fill="${Wt}"/>`;
    if (pat === 'mist') return `<circle r="${n(r)}" fill="${Wt}" stroke="${K}" stroke-width="1"/><circle cx="${n(-1.8 * z)}" cy="${n(-1.2 * z)}" r="${n(0.9 * z)}" fill="${K}"/><circle cx="${n(1.8 * z)}" cy="${n(-1.2 * z)}" r="${n(0.9 * z)}" fill="${K}"/><circle cy="${n(1.8 * z)}" r="${n(0.9 * z)}" fill="${K}"/>`;
    if (pat === 'rotor' || pat === 'impact') return `<circle r="${n(r)}" fill="${Wt}" stroke="${K}" stroke-width="1"/>${sector(r * 0.72, arc, rot)}<circle r="${n(r + 1.6 * z)}" fill="none" stroke="${K}" stroke-width="0.7"/>`;
    return `<circle r="${n(r)}" fill="${Wt}" stroke="${K}" stroke-width="1"/>${sector(r * 0.78, arc, rot)}`;   // phun mưa, pop-up
  }
  /* ----- thiết bị ----- */
  function dev(kind, it, z) {
    z = z || 1; it = it || {}; const s = v => n(v * z), tx = (t, y, fs) => `<text y="${s(y || 3.2)}" text-anchor="middle" font-size="${s(fs || 8)}" font-weight="700" fill="${K}">${t}</text>`;
    const box = (w, h) => `<rect x="${s(-w)}" y="${s(-h)}" width="${s(2 * w)}" height="${s(2 * h)}" fill="${Wt}" stroke="${K}" stroke-width="1.1"/>`;
    switch (kind) {
      case 'source':
        if (it.src === 'tap' || it.src === 'floortap') return `<path d="M${s(-9)} 0H${s(-2)}M${s(-2)} ${s(-5)}V${s(5)}" stroke="${K}" stroke-width="1.4" fill="none"/><path d="M${s(-2)} 0H${s(5)}V${s(7)}" stroke="${K}" stroke-width="1.4" fill="none"/><path d="M${s(-5)} ${s(-5)}H${s(1)}" stroke="${K}" stroke-width="1.4"/>`;
        if (it.src === 'stub') return `<path d="M${s(-10)} ${s(-7)}V${s(7)}" stroke="${K}" stroke-width="2"/><rect x="${s(-10)}" y="${s(-4)}" width="${s(11)}" height="${s(8)}" fill="${Wt}" stroke="${K}" stroke-width="1.1"/><path d="M${s(2)} ${s(-5)}V${s(5)}M${s(5)} ${s(-5)}V${s(5)}M${s(8)} ${s(-5)}V${s(5)}" stroke="${K}" stroke-width="1.1"/>`;
        if (it.src === 'main') return `<circle r="${s(8)}" fill="${Wt}" stroke="${K}" stroke-width="1.1"/>${tx('TC', 3, 7.5)}`;
        if (it.src === 'well') return `<circle r="${s(9)}" fill="${Wt}" stroke="${K}" stroke-width="1.1"/><circle r="${s(5)}" fill="none" stroke="${K}" stroke-width="1"/>`;
        return box(11, 7) + tx('BỒN', 3, 7.5);
      case 'pump': return `<circle r="${s(8.5)}" fill="${Wt}" stroke="${K}" stroke-width="1.2"/><path d="M${s(-4)} ${s(-6.5)}L${s(7)} 0L${s(-4)} ${s(6.5)}" fill="none" stroke="${K}" stroke-width="1.1"/>`;
      case 'filter': return `<path d="M0 ${s(-8)}L${s(8)} 0L0 ${s(8)}L${s(-8)} 0Z" fill="${Wt}" stroke="${K}" stroke-width="1.1"/><path d="M${s(-5)} 0H${s(5)}" stroke="${K}" stroke-width="0.9" stroke-dasharray="1.6 1.2"/>`;
      case 'valve': return `${bowtie(8 * z, 5.5 * z)}<path d="M0 0V${s(-8)}" stroke="${K}" stroke-width="1"/><rect x="${s(-3.6)}" y="${s(-15)}" width="${s(7.2)}" height="${s(7)}" fill="${Wt}" stroke="${K}" stroke-width="1"/><path d="M${s(-2.2)} ${s(-12.8)}l${s(1.5)} ${s(2.6)}l${s(1.4)} ${s(-2.6)}l${s(1.4)} ${s(2.6)}" fill="none" stroke="${K}" stroke-width="0.8"/>${it.zone ? `<text x="${s(10)}" y="${s(-9)}" font-size="${s(8.5)}" font-weight="700" fill="${K}">K${it.zone}</text>` : ''}`;
      case 'ball': return `${bowtie(7 * z, 5 * z)}<circle r="${s(2.1)}" fill="${K}"/>`;
      case 'check': return `${bowtie(7 * z, 5 * z)}<path d="M${s(7)} ${s(-5)}L0 0L${s(7)} ${s(5)}Z" fill="${K}"/>`;
      case 'prv': return `${bowtie(7 * z, 5 * z)}<path d="M0 0V${s(-10)}M${s(-3)} ${s(-7)}L0 ${s(-10)}L${s(3)} ${s(-7)}" fill="none" stroke="${K}" stroke-width="1"/>`;
      case 'gauge': return `<path d="M0 0V${s(-5)}" stroke="${K}" stroke-width="1"/><circle cy="${s(-10)}" r="${s(5.5)}" fill="${Wt}" stroke="${K}" stroke-width="1"/><path d="M0 ${s(-10)}L${s(3.2)} ${s(-13)}" stroke="${K}" stroke-width="1"/>`;
      case 'meter': return box(8, 5.5) + tx('M', 3.2, 8);
      case 'venturi': return `<path d="M${s(-9)} ${s(-5)}L${s(-3)} ${s(-1.5)}H${s(3)}L${s(9)} ${s(-5)}V${s(5)}L${s(3)} ${s(1.5)}H${s(-3)}L${s(-9)} ${s(5)}Z" fill="${Wt}" stroke="${K}" stroke-width="1"/>`;
      case 'psw': return box(6.5, 6.5) + tx('P', 3.2, 8);
      case 'tankP': return `<rect x="${s(-5)}" y="${s(-9)}" width="${s(10)}" height="${s(18)}" rx="${s(5)}" fill="${Wt}" stroke="${K}" stroke-width="1.1"/><path d="M${s(-5)} 0H${s(5)}" stroke="${K}" stroke-width="0.8"/>`;
      case 'air': return `<path d="M${s(-5.5)} ${s(5)}H${s(5.5)}L0 ${s(-5)}Z" fill="${Wt}" stroke="${K}" stroke-width="1"/><path d="M0 ${s(-5)}V${s(-9)}" stroke="${K}" stroke-width="1"/>`;
      case 'float': return `<circle r="${s(5)}" fill="${Wt}" stroke="${K}" stroke-width="1"/><path d="M0 ${s(-5)}V${s(-11)}" stroke="${K}" stroke-width="1"/>`;
      case 'timer': return box(10, 7) + `<circle r="${s(4.6)}" fill="none" stroke="${K}" stroke-width="0.9"/><path d="M0 ${s(-3.2)}V0H${s(2.6)}" fill="none" stroke="${K}" stroke-width="0.9"/>`;
      case 'sensor': return it.model === 'soil' ? `<path d="M0 ${s(-9)}V${s(7)}M${s(-4)} ${s(7)}H${s(4)}" stroke="${K}" stroke-width="1.4"/><circle cy="${s(-9)}" r="${s(3)}" fill="${K}"/>` : `<path d="M${s(-9)} ${s(3)}a${s(5)} ${s(5)} 0 0 1 ${s(3)} ${s(-9)}a${s(7)} ${s(7)} 0 0 1 ${s(13)} ${s(3)}a${s(4)} ${s(4)} 0 0 1 ${s(-2)} ${s(6)}Z" fill="${Wt}" stroke="${K}" stroke-width="1"/><path d="M${s(-3)} ${s(6)}v${s(3)}M${s(2)} ${s(6)}v${s(3)}" stroke="${K}" stroke-width="1"/>`;
      default: return `<circle r="${s(5)}" fill="${Wt}" stroke="${K}" stroke-width="1"/>`;
    }
  }
  const STD = 'TCVN 4036:1985 · ISO 4067-1 · ISO 14617-8';
  return { fit, em, dev, STD };
});
