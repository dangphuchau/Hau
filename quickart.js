/* Diễn họa các mẫu lắp hệ thống tưới tự động (ban công, sân vườn): SVG 320×200 có hoạt ảnh nước. */
(function (root) {
'use strict';
const C = { navy: '#10243e', teal: '#0fa3b1', leaf: '#6bbf59', leaf2: '#3f8f3a', sun: '#f7b32b', coral: '#f26b5b', lilac: '#8e7cc3', sand: '#f6f1e6', pipe: '#1b2a36', water: '#3cc7e6' };
let uid = 0;
const r = v => +v.toFixed(1);

// ---------- chi tiết dùng chung ----------
function sky(id, top, bot) { return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`; }
const sun = (x, y, rr) => `<circle cx="${x}" cy="${y}" r="${rr + 7}" fill="${C.sun}" opacity=".25"/><circle cx="${x}" cy="${y}" r="${rr}" fill="${C.sun}"/>`;
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".9"><ellipse cx="0" cy="0" rx="18" ry="8"/><ellipse cx="12" cy="-6" rx="12" ry="9"/><ellipse cx="-10" cy="-4" rx="9" ry="7"/></g>`;
// cây trong chậu: kiểu lá, hoa
function potPlant(x, y, w, h, kind, flower) {
  const pw = w, ph = Math.min(h * 0.42, 22);
  let g = `<path d="M${r(x - pw / 2)} ${r(y - ph)}H${r(x + pw / 2)}L${r(x + pw * 0.38)} ${y}H${r(x - pw * 0.38)}Z" fill="#c9653a"/><rect x="${r(x - pw / 2 - 1.5)}" y="${r(y - ph - 3)}" width="${r(pw + 3)}" height="4" rx="1.5" fill="#a94f2b"/>`;
  const top = y - ph - 2, fh = h - ph;
  if (kind === 'fern') for (let i = -3; i <= 3; i++) g += `<path d="M${x} ${top}Q${r(x + i * pw * 0.12)} ${r(top - fh * 0.8)} ${r(x + i * pw * 0.32)} ${r(top - fh * (0.55 + Math.abs(i) * 0.05))}" stroke="${i % 2 ? C.leaf : C.leaf2}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  else if (kind === 'veg') for (let i = -2; i <= 2; i++) g += `<ellipse cx="${r(x + i * pw * 0.16)}" cy="${r(top - fh * 0.35)}" rx="${r(pw * 0.11)}" ry="${r(fh * 0.38)}" fill="${i % 2 ? '#7ccf5f' : C.leaf2}" transform="rotate(${i * 14} ${r(x + i * pw * 0.16)} ${top})"/>`;
  else { g += `<circle cx="${x}" cy="${r(top - fh * 0.5)}" r="${r(Math.min(pw * 0.62, fh * 0.55))}" fill="${C.leaf2}"/><circle cx="${r(x - pw * 0.2)}" cy="${r(top - fh * 0.62)}" r="${r(Math.min(pw * 0.38, fh * 0.36))}" fill="${C.leaf}"/>`; }
  if (flower) for (let i = 0; i < 4; i++) g += `<circle cx="${r(x + (i - 1.5) * pw * 0.22)}" cy="${r(top - fh * (0.55 + (i % 2) * 0.2))}" r="2.6" fill="${flower}"/>`;
  return g;
}
// giọt nước rơi (hoạt ảnh)
const drip = (x, y, d) => `<g class="qa-drip" style="animation-delay:${d || 0}s"><path d="M${x} ${y}c1.6 2.6 2.4 4 2.4 5.2a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.6 2.4-5.2z" fill="${C.water}"/></g>`;
// phun mưa: vòng tia
function spray(x, y, rr, arc, d) {
  let g = `<g class="qa-spray" style="animation-delay:${d || 0}s;transform-origin:${x}px ${y}px">`;
  const a0 = arc === 180 ? -170 : -175, a1 = arc === 180 ? -10 : -5;
  for (let a = a0; a <= a1; a += arc === 180 ? 20 : 17) { const t = a * Math.PI / 180; g += `<path d="M${x} ${y}Q${r(x + Math.cos(t) * rr * 0.55)} ${r(y + Math.sin(t) * rr * 0.95 - rr * 0.2)} ${r(x + Math.cos(t) * rr)} ${r(y + Math.sin(t) * rr * 0.35 + rr * 0.2)}" stroke="${C.water}" stroke-width="1.6" fill="none" stroke-dasharray="2 3" opacity=".9"/>`; }
  return g + `</g><circle cx="${x}" cy="${y}" r="2.6" fill="${C.pipe}"/>`;
}
// phun sương
const mist = (x, y, d) => `<g class="qa-mist" style="animation-delay:${d || 0}s"><circle cx="${x}" cy="${y + 6}" r="9" fill="#e7f8fc" opacity=".75"/><circle cx="${x - 7}" cy="${y + 11}" r="6" fill="#e7f8fc" opacity=".6"/><circle cx="${x + 7}" cy="${y + 11}" r="6" fill="#e7f8fc" opacity=".6"/></g><circle cx="${x}" cy="${y}" r="2.2" fill="${C.pipe}"/>`;
const tube = d => `<path d="${d}" stroke="${C.pipe}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" class="qa-flow" stroke="${C.water}" stroke-width="1.4" fill="none" stroke-dasharray="3 7" stroke-linecap="round"/>`;
const micro = d => `<path d="${d}" stroke="#2c3d4a" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
// thiết bị
const timerBox = (x, y, col, lbl) => `<g transform="translate(${x} ${y})"><rect x="-13" y="-16" width="26" height="30" rx="6" fill="${col}" stroke="${C.navy}" stroke-width="1.4"/><rect x="-8" y="-11" width="16" height="9" rx="2" fill="#dff7ea"/><text x="0" y="-4.2" font-size="6.6" font-weight="800" text-anchor="middle" fill="${C.navy}" font-family="system-ui">${lbl || '06:00'}</text><circle cx="-4" cy="6" r="2.4" fill="#fff"/><circle cx="4" cy="6" r="2.4" fill="#fff"/></g>`;
const pumpBox = (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-16" y="-12" width="30" height="20" rx="5" fill="${col || C.teal}" stroke="${C.navy}" stroke-width="1.4"/><circle cx="-4" cy="-2" r="6" fill="#fff" opacity=".9"/><path d="M-4 -6v8M-8 -2h8" stroke="${C.navy}" stroke-width="1.6"/><rect x="14" y="-6" width="6" height="6" fill="${C.pipe}"/><rect x="-14" y="8" width="26" height="3" rx="1" fill="${C.navy}"/></g>`;
const bucket = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-17 -26H17L13 0H-13Z" fill="#4aa3df" stroke="${C.navy}" stroke-width="1.4"/><path d="M-15 -17H15" stroke="#fff" stroke-width="1.2" opacity=".7"/><path d="M-16 -26Q0 -42 16 -26" stroke="${C.navy}" stroke-width="1.3" fill="none"/><rect x="-14" y="-16" width="28" height="14" fill="#7fd3f2" opacity=".6"/></g>`;
const faucet = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-4" y="-6" width="12" height="7" rx="2" fill="#c7ced4" stroke="${C.navy}" stroke-width="1.2"/><path d="M6 -3h6v8" stroke="#c7ced4" stroke-width="5" fill="none"/><path d="M6 -3h6v8" stroke="${C.navy}" stroke-width="1" fill="none"/><rect x="-2" y="-12" width="8" height="5" rx="1" fill="${C.coral}"/></g>`;
const valve = (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-8" y="-7" width="16" height="12" rx="3" fill="${col || C.lilac}" stroke="${C.navy}" stroke-width="1.2"/><rect x="-4" y="-14" width="8" height="8" rx="2" fill="${C.navy}"/></g>`;
const tag = (x, y, t, col) => `<g transform="translate(${x} ${y})"><rect x="0" y="-9" width="${t.length * 5.4 + 12}" height="15" rx="7.5" fill="${col}" opacity=".95"/><text x="6" y="2" font-size="8.6" font-weight="800" fill="#fff" font-family="system-ui">${t}</text></g>`;
const tree = (x, y, s, fruit) => { let g = `<rect x="${r(x - 3 * s)}" y="${r(y - 28 * s)}" width="${r(6 * s)}" height="${r(28 * s)}" rx="2" fill="#7a5232"/><circle cx="${x}" cy="${r(y - 40 * s)}" r="${r(22 * s)}" fill="${C.leaf2}"/><circle cx="${r(x - 9 * s)}" cy="${r(y - 46 * s)}" r="${r(13 * s)}" fill="${C.leaf}"/><circle cx="${r(x + 11 * s)}" cy="${r(y - 36 * s)}" r="${r(12 * s)}" fill="#58a845"/>`; if (fruit) for (let i = 0; i < 6; i++) g += `<circle cx="${r(x + Math.cos(i * 1.1) * 14 * s)}" cy="${r(y - 40 * s + Math.sin(i * 1.7) * 12 * s)}" r="${r(2.8 * s)}" fill="${fruit}"/>`; return g; };
const house = (x, y, w, h, col) => `<g transform="translate(${x} ${y})"><rect x="0" y="${-h}" width="${w}" height="${h}" fill="${col}"/><path d="M-6 ${-h}L${w / 2} ${-h - 26}L${w + 6} ${-h}Z" fill="${C.coral}"/><rect x="${w * 0.14}" y="${-h * 0.72}" width="${w * 0.22}" height="${h * 0.32}" rx="2" fill="#bfe6f5" stroke="#fff" stroke-width="2"/><rect x="${w * 0.6}" y="${-h * 0.62}" width="${w * 0.24}" height="${h * 0.62}" rx="2" fill="#8c5a33"/></g>`;

// ---------- cảnh ban công ----------
function balcony(o, id) {
  let g = `<defs>${sky(id + 's', o.sky || '#bfe9f5', '#fff6e4')}<pattern id="${id}t" width="22" height="12" patternUnits="userSpaceOnUse"><rect width="22" height="12" fill="${o.wall || '#efe3d0'}"/><path d="M0 12H22M11 0V6M0 6H22M5.5 6V12M16.5 6V12" stroke="#00000014" stroke-width="1"/></pattern></defs>`;
  g += `<rect width="320" height="200" fill="url(#${id}s)"/>${sun(278, 34, 13)}${cloud(60, 30, 1)}${cloud(190, 22, .7)}`;
  // tường + cửa kính
  g += `<rect x="0" y="52" width="320" height="110" fill="url(#${id}t)"/><rect x="96" y="66" width="86" height="96" rx="3" fill="#a9dcef" stroke="#fff" stroke-width="4"/><path d="M139 66V162" stroke="#fff" stroke-width="3"/><path d="M104 78l18 -10M110 92l24 -14" stroke="#fff" stroke-width="3" opacity=".6"/>`;
  // sàn ban công
  g += `<rect x="0" y="160" width="320" height="10" fill="#c9bfae"/><rect x="0" y="170" width="320" height="30" fill="${o.slab || '#9fb2bf'}"/>`;
  g += o.extra || '';
  // lan can
  g += `<rect x="0" y="112" width="320" height="5" rx="2" fill="${C.navy}"/>`;
  for (let x = 8; x < 320; x += 16) g += `<rect x="${x}" y="117" width="2.4" height="43" fill="${C.navy}" opacity=".75"/>`;
  return g;
}
// ---------- cảnh sân vườn ----------
function garden(o, id) {
  let g = `<defs>${sky(id + 's', o.sky || '#a8e1f2', '#eefbf2')}<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd66f"/><stop offset="1" stop-color="#4f9e3a"/></linearGradient></defs>`;
  g += `<rect width="320" height="200" fill="url(#${id}s)"/>${sun(40, 32, 12)}${cloud(140, 26, .9)}${cloud(250, 40, .7)}`;
  if (o.house !== false) g += house(o.hx || 200, 122, o.hw || 96, 60, o.wall || '#f3e6cf');
  g += `<path d="M0 118Q80 108 160 116T320 112V200H0Z" fill="url(#${id}g)"/>`;
  return g;
}

const SCENES = {
  // ban công: chậu sàn + chậu treo lan can, bơm 12V từ xô
  balRail(id) {
    let x = '';
    x += bucket(30, 168) + pumpBox(62, 160, C.teal) + timerBox(24, 92, C.sun, '06:30');
    x += tube('M78 158H300') + tube('M78 158H86V108H300');
    for (const [px, k, f] of [[118, 'bush', C.coral], [158, 'fern'], [198, 'bush', C.lilac], [238, 'fern'], [278, 'bush', C.sun]]) { x += potPlant(px, 168, 26, 46, k, f); x += micro(`M${px} 158V${132}`) + drip(px + 2, 134, (px % 5) * 0.2); }
    for (const px of [140, 200, 260]) { x += `<rect x="${px - 13}" y="96" width="26" height="12" rx="3" fill="#c9653a"/>` + potPlant(px, 98, 22, 30, 'bush', px === 200 ? C.coral : C.lilac).replace(/<path d="M[^"]*Z" fill="#c9653a"\/>/, '') + drip(px, 91, 0.5); }
    return balcony({ extra: x }, id);
  },
  // ban công nước máy: timer gắn vòi + béc nhỏ giọt + phun sương lan
  balTap(id) {
    let x = faucet(26, 82) + timerBox(48, 98, C.leaf, '17:30') + tube('M48 114V150H300');
    for (const [px, f] of [[110, C.coral], [160, null], [210, C.sun], [260, C.lilac]]) { x += potPlant(px, 168, 30, 50, f ? 'bush' : 'fern', f); x += micro(`M${px} 150V${140}`) + drip(px + 2, 140, px / 400); }
    x += tube('M48 114V60H300');
    for (const px of [150, 210, 270]) { x += `<path d="M${px} 60v10" stroke="${C.navy}" stroke-width="1.4"/><rect x="${px - 9}" y="70" width="18" height="10" rx="2" fill="#7a5232"/>` + potPlant(px, 82, 14, 24, 'fern') + mist(px - 12, 64, px / 300); }
    return balcony({ extra: x, wall: '#e8f1ea' }, id);
  },
  // ban công chung cư cao tầng: van giảm áp + bộ điều khiển wifi + dây nhỏ giọt bồn dài
  balHigh(id) {
    let x = faucet(22, 82) + valve(44, 100, C.lilac) + timerBox(72, 96, C.teal, 'WiFi') + tube('M50 104H60V150H300');
    x += `<rect x="96" y="132" width="196" height="30" rx="4" fill="#d9c7a8" stroke="#9c8562" stroke-width="1.4"/>`;
    for (let i = 0; i < 7; i++) { const px = 110 + i * 28; x += potPlant(px, 134, 18, 30, i % 2 ? 'fern' : 'bush', i % 3 === 0 ? C.coral : i % 3 === 1 ? C.sun : null).replace(/<path d="M[^"]*Z" fill="#c9653a"\/><rect[^>]*\/>/, ''); x += drip(px, 124, i * 0.18); }
    x += `<g opacity=".9"><rect x="4" y="10" width="40" height="40" rx="4" fill="#d3dde6"/><rect x="10" y="16" width="10" height="10" fill="#a9dcef"/><rect x="26" y="16" width="10" height="10" fill="#a9dcef"/><rect x="10" y="32" width="10" height="10" fill="#a9dcef"/><rect x="26" y="32" width="10" height="10" fill="#a9dcef"/></g>`;
    return balcony({ extra: x, sky: '#c7e3ff', wall: '#e6e3f2', slab: '#a7a3c2' }, id);
  },
  // ban công rau sạch: thùng xốp + dây nhỏ giọt
  balVeg(id) {
    let x = bucket(30, 168) + pumpBox(62, 160, C.sun) + timerBox(26, 92, C.coral, '2 lần') + tube('M78 158H96V140H300');
    for (let i = 0; i < 4; i++) { const px = 104 + i * 50; x += `<rect x="${px}" y="140" width="44" height="26" rx="3" fill="#f7f7f2" stroke="#b9b6aa" stroke-width="1.4"/>` + potPlant(px + 22, 142, 40, 34, 'veg', null).replace(/<path d="M[^"]*Z" fill="#c9653a"\/><rect[^>]*\/>/, ''); for (let k = 0; k < 3; k++) x += drip(px + 8 + k * 14, 141, (i + k) * 0.15); }
    return balcony({ extra: x, wall: '#f1ead9' }, id);
  },
  // sân vườn: bãi cỏ, béc pop-up, 2 khu van điện
  gLawn(id) {
    let x = '';
    x += tube('M28 168H300') + pumpBox(26, 156, C.teal) + valve(70, 162, C.lilac) + valve(90, 162, C.lilac) + timerBox(300, 96, C.sun, 'KHU 1·2').replace('translate(300', 'translate(298');
    for (const [px, py, d] of [[130, 150, 0], [200, 142, .4], [270, 152, .8], [165, 182, .2], [240, 184, .6]]) x += spray(px, py, 34, 360, d);
    return garden({ hx: 214, hw: 90, extra: '' }, id) + x;
  },
  // vườn hoa: phun mưa mini + nhỏ giọt gốc bụi
  gFlower(id) {
    let x = `<path d="M10 150Q60 132 140 146T300 150V176Q200 186 100 178T10 176Z" fill="#7a5232" opacity=".85"/>`;
    for (let i = 0; i < 14; i++) { const px = 22 + i * 20, py = 156 + (i % 2) * 8; x += `<circle cx="${px}" cy="${py - 8}" r="8" fill="${C.leaf2}"/><circle cx="${px - 3}" cy="${py - 11}" r="3" fill="${[C.coral, C.sun, C.lilac, '#ff9ec1'][i % 4]}"/><circle cx="${px + 4}" cy="${py - 7}" r="2.6" fill="${[C.sun, C.lilac, C.coral, '#fff'][i % 4]}"/>`; }
    x += faucet(18, 120) + timerBox(40, 128, C.leaf, 'Khu 2') + tube('M40 144V186H300');
    for (const [px, d] of [[90, 0], [170, .5], [250, .25]]) x += spray(px, 146, 30, 360, d);
    for (const px of [120, 200, 280]) x += drip(px, 168, px / 500);
    return garden({ hx: 196, hw: 100, wall: '#f6e2d8' }, id) + x;
  },
  // vườn cây ăn trái: bơm giếng, béc sủi gốc
  gFruit(id) {
    let x = `<rect x="14" y="128" width="26" height="42" rx="3" fill="#b9c4cc" stroke="${C.navy}" stroke-width="1.4"/><path d="M10 128h34l-6 -10h-22z" fill="${C.coral}"/><rect x="24" y="170" width="6" height="26" fill="#6b7a86"/>` + tube('M40 160H300');
    for (const [px, f] of [[96, C.sun], [168, C.coral], [240, '#f7d046'], [300, C.coral]]) { x += tree(px, 160, 1.05, f); x += `<ellipse cx="${px}" cy="163" rx="16" ry="4" fill="#3cc7e6" opacity=".45" class="qa-pool"/>` + drip(px - 5, 152, px / 600) + drip(px + 5, 152, px / 400); }
    x += timerBox(60, 112, C.teal, '5:30');
    return garden({ house: false, sky: '#bde8ef' }, id) + x;
  },
  // sân thượng: bơm dưới nhà đẩy lên luống rau, chậu lớn
  gRoof(id) {
    let g = `<defs>${sky(id + 's', '#b4e2f5', '#fff3df')}</defs><rect width="320" height="200" fill="url(#${id}s)"/>${sun(272, 30, 12)}${cloud(70, 28, .9)}`;
    g += `<rect x="40" y="86" width="250" height="114" fill="#efe6d6"/><path d="M40 86H290" stroke="${C.navy}" stroke-width="3"/>`;
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) g += `<rect x="${62 + i * 58}" y="${112 + k * 30}" width="26" height="18" rx="2" fill="#a9dcef" stroke="#fff" stroke-width="2"/>`;
    g += `<rect x="40" y="70" width="250" height="16" fill="#cfc3ad"/>` + pumpBox(22, 186, C.teal) + tube('M38 184H12V78H300'.replace('M38 184H12', 'M8 184V78')) ;
    g += tube('M8 78H284');
    for (let i = 0; i < 3; i++) { const px = 60 + i * 62; g += `<rect x="${px}" y="58" width="52" height="16" rx="3" fill="#8c5a33"/>` + potPlant(px + 26, 60, 46, 26, 'veg').replace(/<path d="M[^"]*Z" fill="#c9653a"\/><rect[^>]*\/>/, ''); for (let k = 0; k < 3; k++) g += drip(px + 10 + k * 16, 60, (i + k) * 0.2); }
    g += potPlant(262, 74, 26, 50, 'bush', C.coral) + drip(262, 34, .3);
    g += `<path d="M4 120l8 -8 8 8" stroke="${C.coral}" stroke-width="2.5" fill="none"/><text x="22" y="142" font-size="8" font-weight="800" fill="${C.navy}" transform="rotate(-90 22 142)" font-family="system-ui">ĐẨY LÊN 9 m</text>`;
    return g;
  },
  // bắt đầu trống
  blank(id) {
    return `<defs>${sky(id + 's', '#eaf6fb', '#fdf8ee')}</defs><rect width="320" height="200" fill="url(#${id}s)"/><g opacity=".9"><circle cx="160" cy="96" r="44" fill="#fff" stroke="${C.teal}" stroke-width="3" stroke-dasharray="6 7"/><path d="M160 74v44M138 96h44" stroke="${C.teal}" stroke-width="6" stroke-linecap="round"/></g>` + drip(118, 46, 0) + drip(204, 52, .5) + drip(160, 30, .9);
  }
};
function scene(k) {
  const f = SCENES[k] || SCENES.blank, id = 'qa' + (uid++);
  return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" class="qart">${f(id)}</svg>`;
}
root.TuoiArt = { scene, C };
})(typeof self !== 'undefined' ? self : this);
