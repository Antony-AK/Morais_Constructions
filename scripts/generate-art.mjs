// Generates on-brand architectural renderings used as stand-in photography.
// Replace any file in public/images (and update src/data/images.js) with real photos.
import fs from 'node:fs';

const OUT = 'public/images';
fs.mkdirSync(OUT, { recursive: true });

const rng = (seed) => { let x = seed; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const R = (x, y, w, h, fill, o = 1) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" opacity="${o}"/>`;
const wrap = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;
const grad = (id, a, b, vertical = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const PAL = {
  dusk: { sky: ['#cdb597', '#f0e2c9'], far: '#8d8470', ground: '#2f2a22', wall: '#e8dfce', wall2: '#c9bba3', dark: '#1f1d19', glow: '#f3c47a', wood: '#8a6a47', water: '#3c4642' },
  noon: { sky: ['#d9d3c4', '#f4efe4'], far: '#9aa08c', ground: '#bcae96', wall: '#efe8da', wall2: '#d3c6ae', dark: '#2a2823', glow: '#f1d9a6', wood: '#957350', water: '#6d7a76' },
  sea: { sky: ['#c8cbc4', '#efe9dc'], far: '#a7aaa0', ground: '#d7cbb4', wall: '#f0eadc', wall2: '#cdbfa6', dark: '#2a2924', glow: '#f2cf94', wood: '#8f6f4c', water: '#7f8e8c' },
  night: { sky: ['#2b2823', '#5a4b3a'], far: '#1e1c18', ground: '#16150f', wall: '#cbbfa8', wall2: '#9b8d76', dark: '#14130f', glow: '#f6c77d', wood: '#6e5236', water: '#1f2422' },
};

function villa(w, h, p, seed, { cantilever = 1 } = {}) {
  const r = rng(seed); let s = '';
  s += R(0, 0, w, h, 'url(#sky)');
  s += `<circle cx="${w * 0.78}" cy="${h * 0.3}" r="${h * 0.2}" fill="${p.glow}" opacity="0.25"/>`;
  for (let i = 0; i < 14; i++) { const x = r() * w, ph = h * (0.1 + r() * 0.12); s += `<ellipse cx="${x}" cy="${h * 0.66}" rx="${w * (0.03 + r() * 0.04)}" ry="${ph}" fill="${p.far}" opacity="${0.45 + r() * 0.3}"/>`; }
  const gy = h * 0.7; s += R(0, gy, w, h - gy, p.ground);
  const x0 = w * 0.12, bw = w * 0.76;
  const roofY = h * 0.3, upY = h * 0.37, lowY = h * 0.52;
  s += R(x0 - w * 0.03 * cantilever, roofY, bw * 0.78 + w * 0.05 * cantilever, h * 0.035, p.wall);
  s += R(x0 + bw * 0.1, upY, bw * 0.62, lowY - upY, p.dark);
  s += R(x0 + bw * 0.1, upY, bw * 0.62, lowY - upY, p.glow, 0.28);
  for (let i = 0; i <= 12; i++) s += R(x0 + bw * 0.1 + i * (bw * 0.62) / 12, upY, 2.5, lowY - upY, p.wall2);
  s += R(x0 + bw * 0.1, lowY, bw * 0.9, h * 0.035, p.wall);
  s += R(x0, lowY + h * 0.035, bw * 0.36, gy - lowY - h * 0.035, p.wall2);
  for (let y = lowY + h * 0.06; y < gy; y += h * 0.022) s += R(x0, y, bw * 0.36, 1.5, p.dark, 0.18);
  const gx = x0 + bw * 0.36, gw = bw * 0.64;
  s += R(gx, lowY + h * 0.035, gw, gy - lowY - h * 0.035, p.dark);
  s += R(gx, lowY + h * 0.035, gw, gy - lowY - h * 0.035, p.glow, 0.4);
  for (let i = 0; i <= 10; i++) s += R(gx + i * gw / 10, lowY + h * 0.035, 3, gy - lowY - h * 0.035, p.wall2);
  for (let i = 0; i < 18; i++) s += R(gx + bw * 0.02 + i * (gw * 0.28) / 18, lowY + h * 0.035, gw * 0.011, gy - lowY - h * 0.035, p.wood, 0.9);
  s += R(0, gy, w, h - gy, 'url(#pool)');
  s += R(x0, gy, bw * 0.36, (h - gy) * 0.5, p.wall2, 0.18);
  s += R(gx, gy, gw, (h - gy) * 0.5, p.glow, 0.22);
  for (let i = 0; i < 9; i++) s += R(0, gy + (h - gy) * (0.08 + i * 0.1), w, 1, p.wall, 0.12);
  return wrap(w, h, s, grad('sky', ...p.sky) + grad('pool', p.water, p.ground));
}

function courtyard(w, h, p, seed) {
  const r = rng(seed); let s = R(0, 0, w, h, 'url(#sky)');
  s += R(w * 0.06, h * 0.12, w * 0.88, h * 0.72, p.wall);
  s += R(w * 0.06, h * 0.12, w * 0.88, h * 0.72, p.dark, 0.04);
  const aw = w * 0.3, ax = w * 0.5 - aw / 2, ay = h * 0.3, ab = h * 0.84;
  s += `<path d="M${ax} ${ab} V${ay + aw / 2} A${aw / 2} ${aw / 2} 0 0 1 ${ax + aw} ${ay + aw / 2} V${ab} Z" fill="${p.dark}"/>`;
  s += `<path d="M${ax + 14} ${ab} V${ay + aw / 2} A${aw / 2 - 14} ${aw / 2 - 14} 0 0 1 ${ax + aw - 14} ${ay + aw / 2} V${ab} Z" fill="${p.glow}" opacity="0.35"/>`;
  s += `<polygon points="${w * 0.06},${h * 0.12} ${w * 0.5},${h * 0.12} ${w * 0.06},${h * 0.84}" fill="${p.dark}" opacity="0.1"/>`;
  s += R(w * 0.06, h * 0.84, w * 0.88, h * 0.16, p.ground);
  s += R(w * 0.06, h * 0.84, w * 0.88, h * 0.012, p.wall2);
  s += `<polygon points="${ax},${h} ${ax + aw},${h} ${ax + aw * 1.6},${h * 0.84} ${ax - aw * 0.1},${h * 0.84}" fill="${p.glow}" opacity="0.18"/>`;
  s += R(w * 0.14, h * 0.2, 3, h * 0.64, p.dark, 0.8);
  for (let i = 0; i < 16; i++) s += `<ellipse cx="${w * 0.14 + (r() - 0.5) * w * 0.18}" cy="${h * 0.2 + r() * h * 0.14}" rx="${w * 0.05}" ry="${h * 0.014}" fill="${p.far}" opacity="${0.6 + r() * 0.3}" transform="rotate(${(r() - 0.5) * 50} ${w * 0.14} ${h * 0.25})"/>`;
  for (let i = 0; i < 6; i++) s += R(w * 0.06, h * 0.84 + i * h * 0.026, w * 0.88, 1, p.dark, 0.15);
  return wrap(w, h, s, grad('sky', ...p.sky));
}

function coastal(w, h, p, seed) {
  const r = rng(seed); let s = R(0, 0, w, h, 'url(#sky)');
  const hy = h * 0.5; s += R(0, hy, w, h - hy, 'url(#sea)');
  for (let i = 0; i < 14; i++) s += R(w * r() * 0.5, hy + (h - hy) * r() * 0.5, w * (0.1 + r() * 0.4), 1.5, p.wall, 0.35);
  s += `<circle cx="${w * 0.7}" cy="${hy - h * 0.06}" r="${h * 0.09}" fill="${p.glow}" opacity="0.5"/>`;
  const ty = h * 0.6; s += R(0, ty, w, h - ty, p.ground);
  s += R(w * 0.1, h * 0.46, w * 0.62, h * 0.025, p.wall);
  s += R(w * 0.14, h * 0.485, w * 0.5, h * 0.115, p.dark); s += R(w * 0.14, h * 0.485, w * 0.5, h * 0.115, p.glow, 0.3);
  for (let i = 0; i <= 14; i++) s += R(w * 0.14 + i * (w * 0.5) / 14, h * 0.485, 2.5, h * 0.115, p.wall2);
  s += R(w * 0.58, h * 0.55, w * 0.22, h * 0.05, p.wall2);
  s += R(w * 0.06, h * 0.6, w * 0.74, h * 0.012, p.wall);
  for (const [x, hh, lean] of [[0.86, 0.34, 8], [0.92, 0.26, -6], [0.8, 0.2, 4]]) {
    const bx = w * x, by = ty + h * 0.04; s += `<path d="M${bx} ${by} Q${bx + lean * 2} ${by - h * hh * 0.6} ${bx + lean * 5} ${by - h * hh}" stroke="${p.dark}" stroke-width="5" fill="none"/>`;
    for (let k = 0; k < 7; k++) s += `<path d="M${bx + lean * 5} ${by - h * hh} q${(k - 3) * w * 0.02} ${-h * 0.03} ${(k - 3) * w * 0.045} ${h * 0.05}" stroke="${p.far}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  for (let i = 0; i < 7; i++) s += R(0, ty + (h - ty) * (0.12 + i * 0.13), w, 1, p.wall2, 0.3);
  return wrap(w, h, s, grad('sky', ...p.sky) + grad('sea', p.water, p.sky[1]));
}

function interior(w, h, p, seed) {
  let s = R(0, 0, w, h, p.wall);
  s += R(0, 0, w * 0.5, h * 0.8, p.wall2, 0.5);
  for (let y = 0; y < h * 0.8; y += h * 0.045) s += R(0, y, w * 0.5, 1.5, p.dark, 0.14);
  for (let i = 0; i < 22; i++) s += R(w * 0.5 + i * (w * 0.08), 0, w * 0.04, h * 0.8, p.wood, 0.55 + (i % 3) * 0.1);
  const wx = w * 0.14, wy = h * 0.14, ww = w * 0.28, wh = h * 0.5;
  s += R(wx, wy, ww, wh, p.glow, 0.85); s += R(wx + ww / 2 - 2, wy, 4, wh, p.dark);
  s += `<polygon points="${wx},${wy + wh} ${wx + ww},${wy + wh} ${w * 0.5},${h} ${w * 0.04},${h}" fill="${p.glow}" opacity="0.28"/>`;
  s += R(0, h * 0.8, w, h * 0.2, p.ground, 0.9);
  for (let i = 0; i < 6; i++) s += R(0, h * 0.8 + i * h * 0.034, w, 1, p.wall, 0.2);
  s += R(w * 0.58, h * 0.64, w * 0.3, h * 0.07, p.dark); s += R(w * 0.6, h * 0.71, 6, h * 0.09, p.dark); s += R(w * 0.86, h * 0.71, 6, h * 0.09, p.dark);
  s += `<circle cx="${w * 0.7}" cy="${h * 0.3}" r="${h * 0.06}" fill="${p.glow}" opacity="0.6"/>`;
  return wrap(w, h, s);
}

function detail(w, h, p, seed) {
  let s = R(0, 0, w, h, p.wall);
  const n = 9; for (let i = 0; i < n; i++) {
    const y = h * 0.1 + i * (h * 0.8 / n); s += R(w * 0.04 * i, y, w - w * 0.04 * i, h * 0.8 / n, i % 2 ? p.wall2 : p.wall);
    s += R(w * 0.04 * i, y, w - w * 0.04 * i, 3, p.dark, 0.45);
  }
  s += `<polygon points="0,0 ${w * 0.55},0 0,${h * 0.9}" fill="${p.dark}" opacity="0.2"/>`;
  s += `<polygon points="${w * 0.7},0 ${w},0 ${w},${h * 0.5}" fill="${p.glow}" opacity="0.35"/>`;
  s += R(w * 0.86, 0, w * 0.014, h, p.dark, 0.85);
  return wrap(w, h, s);
}

const jobs = [
  ['hero', villa, 2400, 1500, 'dusk', 7, { cantilever: 1.4 }],
  ['c1', villa, 1200, 1500, 'noon', 41],
  ['c2', interior, 1200, 1500, 'dusk', 42],
  ['c3', coastal, 1200, 1500, 'sea', 43],
  ['c4', courtyard, 1200, 1500, 'noon', 44],
  ['c5', detail, 1200, 1500, 'dusk', 45],
  ['c6', villa, 1200, 1500, 'sea', 46],
  ['center', villa, 2000, 1300, 'noon', 47, { cantilever: 1.2 }],
  ['center2', interior, 2000, 1300, 'noon', 48],
  ['center3', coastal, 2000, 1300, 'dusk', 49],
  ['about', interior, 1400, 1700, 'dusk', 51],
  ['thumb', villa, 600, 400, 'night', 52],
  ['arch', courtyard, 1400, 1700, 'noon', 53],
  ['build', detail, 1400, 1700, 'dusk', 54],
  ['g1', interior, 2000, 1300, 'noon', 61],
  ['g2', interior, 2000, 1300, 'dusk', 62],
  ['g3', villa, 2000, 1300, 'night', 63, { cantilever: 0.6 }],
  ['p1', villa, 1600, 1200, 'noon', 71],
  ['p2', courtyard, 1600, 1200, 'dusk', 72],
  ['p3', coastal, 1600, 1200, 'sea', 73],
  ['p4', interior, 1600, 1200, 'noon', 74],
  ['page-arch', courtyard, 2200, 1200, 'sea', 81],
  ['page-build', detail, 2200, 1200, 'dusk', 82],
];

for (const [name, fn, w, h, pal, seed, opts] of jobs) fs.writeFileSync(`${OUT}/${name}.svg`, fn(w, h, PAL[pal], seed, opts));
console.log(`Generated ${jobs.length} images in ${OUT}`);
