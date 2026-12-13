import * as THREE from 'three';

/**
 * Procedural contemporary building: raft foundation, stepped concrete-and-travertine
 * volumes, a double-height glass atrium, loggia, terrace, roof pavilion and two stairs,
 * set in a landscape of instanced broadleaf trees, palms, cypress, hedges and a pool.
 * Everything is generated in code (no model or image downloads) and merged into one
 * mesh per structural part, so the whole building is 7 draw calls.
 * Units are metres, +z is the front. buildHouse({ mobile }) halves the plant counts
 * and texture sizes on phones.
 */
/* ------------------------------------------------------------------
   BUILDING LAYOUT — pure data. Every solid is an axis-aligned box
   [x0, y0, z0, x1, y1, z1] in metres, filed under the part it belongs to.
   +z is the front (entrance side), +y is up. About 26 m x 13 m x 15 m.
------------------------------------------------------------------- */
export function layoutBuilding(mobile = false) {
  const parts = { foundation: [], walls: [], floor: [], roof: [], stairs: [], glass: [], frames: [] };
  const add = (key, x0, x1, y0, y1, z0, z1) => {
    if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4 && z1 - z0 > 1e-4) parts[key].push([x0, y0, z0, x1, y1, z1]);
  };

  // levels (top of floor / underside of slab)
  const G = 0.45;            // ground floor
  const H1 = 4.6, T1 = 5.0;  // first-floor slab
  const H2 = 8.6, T2 = 9.0;  // second-floor slab
  const H3 = 12.2, R = 12.6; // main roof slab
  const FZ = 7.0;            // front plane
  const WT = 0.3;            // wall thickness

  // box in wall coordinates: u runs along the wall, t is across it
  const ab = (key, axis, u0, u1, v0, v1, t0, t1) =>
    (axis === 'x' ? add(key, u0, u1, v0, v1, t0, t1) : add(key, t0, t1, v0, v1, u0, u1));

  // a wall with real openings, glass and slim frames
  function wall(axis, t0, t1, u0, u1, y0, y1, openings, mull = 2.2) {
    const ops = [...openings].sort((p, q) => p[0] - q[0]);
    const tm = (t0 + t1) / 2;
    let cur = u0;
    ops.forEach(([a, b, v0, v1]) => {
      if (a > cur) ab('walls', axis, cur, a, y0, y1, t0, t1);
      ab('walls', axis, a, b, y0, v0, t0, t1);
      ab('walls', axis, a, b, v1, y1, t0, t1);
      cur = b;
      ab('glass', axis, a, b, v0, v1, tm - 0.02, tm + 0.02);
      const f = 0.07, d = 0.09;
      ab('frames', axis, a, b, v0, v0 + f, tm - d, tm + d);
      ab('frames', axis, a, b, v1 - f, v1, tm - d, tm + d);
      ab('frames', axis, a, a + f, v0, v1, tm - d, tm + d);
      ab('frames', axis, b - f, b, v0, v1, tm - d, tm + d);
      const n = Math.max(0, Math.round((b - a) / (mobile ? mull * 1.5 : mull)) - 1);
      for (let k = 1; k <= n; k++) {
        const m = a + ((b - a) * k) / (n + 1);
        ab('frames', axis, m - 0.03, m + 0.03, v0, v1, tm - d, tm + d);
      }
    });
    if (u1 > cur) ab('walls', axis, cur, u1, y0, y1, t0, t1);
  }

  /* ---------------- foundation ---------------- */
  add('foundation', -13, 13, -1.5, -0.5, -7.2, 8.2);                 // raft slab
  [[-12.4, 12.4, FZ, 7.4], [-12.4, 12.4, -6.4, -6.0]].forEach(([x0, x1, z0, z1]) => add('foundation', x0, x1, -0.5, G, z0, z1));
  [[-12.4, -12.0], [12.0, 12.4]].forEach(([x0, x1]) => add('foundation', x0, x1, -0.5, G, -6.4, 7.4)); // plinth ring
  add('foundation', -4.2, 2.8, -0.5, G, 7.4, 9.2);                    // entrance platform
  for (let x = -12; x <= 12; x += 6) [-6, 0, 6].forEach((z) => add('foundation', x - 1, x + 1, -2.1, -1.5, z - 1, z + 1)); // pile caps
  [4.5, 8, 11.6].forEach((x) => add('foundation', x - 0.8, x + 0.8, -1.5, -0.4, FZ - 1.2, FZ - 1.2 + 1.6)); // loggia footings

  /* ---------------- floors ---------------- */
  add('floor', -12, 12, 0.1, G, -6, FZ);                              // ground slab
  // first-floor slab: atrium void in the front centre, leaving a mezzanine at the back
  add('floor', -12, -6, H1, T1, -6, FZ);
  add('floor', -6, 1.5, H1, T1, -6, -1);
  add('floor', 1.5, 12, H1, T1, -6, FZ);
  // second-floor slab: stair opening at the back
  add('floor', 1.3, 12, H2, T2, -6, FZ);
  add('floor', -4, 1.3, H2, T2, -6, -5);
  add('floor', -4, 1.3, H2, T2, -3, FZ);

  /* ---------------- ground-floor walls ---------------- */
  wall('x', FZ - WT, FZ, -12, -6, G, H1, [[-11, -7, G + 0.5, G + 3.2]]);
  wall('x', FZ - WT, FZ, 1.5, 12, G, H1, [[3, 11, G + 0.1, G + 3.6]], 2.0);
  wall('x', -6, -6 + WT, -12, 12, G, H1, [[-10, -6, G + 1.8, G + 3.3], [-3, 3, G + 1.8, G + 3.3], [6, 10, G + 1.8, G + 3.3]]);
  wall('z', -12, -12 + WT, -6, FZ, G, H1, [[-3, 4, G + 0.5, G + 3.2]]);
  wall('z', 12 - WT, 12, -6, FZ, G, H1, [[-4.5, 5.5, G, H1 - 0.2]], 2.0);
  wall('z', -6.15, -5.85, -6, FZ, G, H1, [[-3.2, 3.2, G, G + 3.0]]);   // atrium partition

  /* ---------------- first-floor walls (x -12..2) ---------------- */
  wall('x', FZ - WT, FZ, -12, -6, T1, H2, [[-11, -7, T1 + 0.5, T1 + 3.0]]);
  wall('x', FZ - WT, FZ, 1.5, 2, T1, H2, []);
  wall('x', -6, -6 + WT, -12, 2, T1, H2, [[-10, -6, T1 + 0.5, T1 + 2.6], [-4, 0, T1 + 0.5, T1 + 2.6]]);
  wall('z', -12, -12 + WT, -6, FZ, T1, H2, [[-4, 5, T1 + 0.4, T1 + 3.0]]);
  wall('z', 2 - WT, 2, -6, FZ, T1, H2, [[-4.8, 5.0, T1 + 0.2, H2 - 0.3]]);
  wall('z', -6.15, -5.85, -6, FZ, T1, H2, [[-4, 4, T1 + 0.6, T1 + 3.0]]);

  /* ---------------- second-floor walls (x -4..12) ---------------- */
  wall('x', FZ - WT, FZ, -4, 12, T2, H3, [[-2.5, 4.2, T2 + 0.5, T2 + 2.9], [5.8, 11.2, T2 + 0.5, T2 + 2.9]], 2.4);
  wall('x', -6, -6 + WT, -4, 12, T2, H3, [[-3, 3, T2 + 0.7, T2 + 2.4], [5, 11, T2 + 0.7, T2 + 2.4]]);
  wall('z', -4, -4 + WT, -6, FZ, T2, H3, [[-4.5, 5.5, T2 + 0.2, H3 - 0.2]], 2.4);
  wall('z', 12 - WT, 12, -6, FZ, T2, H3, [[-4.5, 5.5, T2 + 0.5, T2 + 2.7]]);

  /* ---------------- loggia (x 2..12, first floor level) ---------------- */
  wall('x', -6, -6 + WT, 2, 12, T1, H2, [[3, 11, T1 + 0.7, T1 + 2.7]]);
  [4.5, 8, 11.6].forEach((x) => add('walls', x - 0.22, x + 0.22, T1, H2, FZ - 0.6, FZ - 0.16));
  add('walls', 11.78, 12.22, T1, H2, -5.7, -5.26);

  /* ---------------- rooftop pavilion ---------------- */
  wall('x', 2.7, 3.0, 0, 7, R, 15.1, [[1, 6, R + 0.4, 14.7]]);
  wall('x', -3.0, -2.7, 0, 7, R, 15.1, [[2, 5, R + 0.6, 14.5]]);
  wall('z', 0, 0.3, -3, 3, R, 15.1, []);
  wall('z', 6.7, 7.0, -3, 3, R, 15.1, [[-1.5, 1.5, R + 0.4, 14.7]]);

  /* ---------------- fins: light and shadow on the facade ---------------- */
  const stepF = mobile ? 1.8 : 0.9;
  for (let x = -11.6; x <= -6.4; x += stepF) add('walls', x - 0.07, x + 0.07, T1, H2, FZ, FZ + 0.45);
  const stepF2 = mobile ? 1.6 : 0.8;
  for (let x = -3.5; x <= 11.6; x += stepF2) add('walls', x - 0.06, x + 0.06, T2, H3, FZ, FZ + 0.38);

  /* ---------------- atrium: double-height curtain wall + doors ---------------- */
  const ac = FZ - WT / 2;
  add('glass', -6, 1.5, G, H2, ac - 0.02, ac + 0.02);
  for (let x = -6; x <= 1.5001; x += 1.25) add('frames', x - 0.04, x + 0.04, G, H2, ac - 0.09, ac + 0.09);
  [H1 - 0.1, G + 3.0, H2 - 0.1].forEach((y) => add('frames', -6, 1.5, y, y + 0.1, ac - 0.09, ac + 0.09));
  add('frames', -2.3, -2.2, G, G + 2.9, ac - 0.12, ac + 0.12);          // door frame
  add('frames', 0.3, 0.4, G, G + 2.9, ac - 0.12, ac + 0.12);
  add('frames', -2.3, 0.4, G + 2.8, G + 2.9, ac - 0.12, ac + 0.12);
  add('frames', -1.0, -0.96, G, G + 2.8, ac - 0.12, ac + 0.12);         // meeting stile
  [[-1.2, -1.14], [-0.82, -0.76]].forEach(([a, b]) => add('frames', a, b, G + 0.9, G + 2.1, ac + 0.1, ac + 0.18)); // handles
  // entrance canopy on two slim posts
  add('roof', -3.6, 1.8, 3.55, 3.8, FZ, 10.2);
  [-3.4, 1.6].forEach((x) => add('frames', x - 0.07, x + 0.07, G, 3.55, 9.9, 10.1));

  /* ---------------- stairs ---------------- */
  // grand stair in the atrium, ground -> mezzanine
  { const n = 20, rise = (T1 - G) / n, go = 6.4 / n;
    for (let i = 0; i < n; i++) add('stairs', -5.4, -3.0, G, G + (i + 1) * rise, 5.4 - (i + 1) * go, 5.4 - i * go); }
  // second flight, mezzanine -> second floor, along the back
  { const n = 18, rise = (T2 - T1) / n, go = 5.2 / n;
    for (let i = 0; i < n; i++) add('stairs', -4 + i * go, -4 + (i + 1) * go, T1, T1 + (i + 1) * rise, -4.9, -3.1); }
  // entrance steps
  add('stairs', -4.2, 2.8, -0.1, 0.3, 9.2, 9.7);
  add('stairs', -4.2, 2.8, -0.1, 0.15, 9.7, 10.2);

  /* ---------------- glass balustrades (mezzanine + loggia edge) ---------------- */
  add('glass', -6, 1.5, T1, T1 + 1.1, -1.03, -0.97);
  add('frames', -6, 1.5, T1 + 1.1, T1 + 1.18, -1.07, -0.93);
  for (let x = -6; x <= 1.5; x += 2.5) add('frames', x - 0.03, x + 0.03, T1, T1 + 1.1, -1.05, -0.95);
  add('glass', 2.2, 12, T1, T1 + 1.1, FZ - 0.03, FZ + 0.03);
  add('frames', 2.2, 12, T1 + 1.1, T1 + 1.18, FZ - 0.07, FZ + 0.07);
  add('glass', 11.97, 12.03, T1, T1 + 1.1, -5.3, FZ);

  /* ---------------- roof: terrace, parapets, main slab, pavilion ---------------- */
  add('roof', -12, -4, H2, T2, -6, FZ);
  add('roof', -12, -4, T2, T2 + 1.1, FZ - 0.15, FZ);
  add('roof', -12, -4, T2, T2 + 1.1, -6, -5.85);
  add('roof', -12, -11.85, T2, T2 + 1.1, -6, FZ);
  add('roof', -4.8, 12.8, H3, R, -6.8, 7.8);                          // main slab with overhang
  [[-4.8, 12.8, 7.65, 7.8], [-4.8, 12.8, -6.8, -6.65]].forEach(([x0, x1, z0, z1]) => add('roof', x0, x1, R, R + 0.3, z0, z1));
  [[-4.8, -4.65], [12.65, 12.8]].forEach(([x0, x1]) => add('roof', x0, x1, R, R + 0.3, -6.8, 7.8));
  add('roof', -0.6, 7.6, 15.1, 15.4, -3.6, 3.6);                      // pavilion roof
  add('roof', 8.6, 11.0, R, R + 0.9, -4.4, -2.6);                     // plant enclosures
  add('roof', 8.6, 11.0, R, R + 0.9, 2.2, 4.0);
  // solar array
  for (let i = 0; i < (mobile ? 3 : 5); i++) add('roof', 8.2 + i * 0.9, 8.9 + i * 0.9, R + 0.35, R + 0.42, -0.9, 1.5);

  /* ---------------- terrace pergola (steel) ---------------- */
  [[-11.4, 5.6], [-7.2, 5.6], [-11.4, 0.4], [-7.2, 0.4]].forEach(([x, z]) => add('frames', x - 0.07, x + 0.07, T2, T2 + 2.6, z - 0.07, z + 0.07));
  [[-11.6, -7.0, 5.5, 5.7], [-11.6, -7.0, 0.3, 0.5]].forEach(([x0, x1, z0, z1]) => add('frames', x0, x1, T2 + 2.6, T2 + 2.75, z0, z1));
  for (let z = 0.3; z <= 5.7; z += 0.55) add('frames', -11.6, -7.0, T2 + 2.75, T2 + 2.82, z, z + 0.08);

  return parts;
}

/* ==================================================================
   PROCEDURAL TEXTURES (drawn on a canvas; nothing is downloaded)
================================================================== */
const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const makeTex = (c, repeat = true) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
};
const speckle = (g, r, S, n, dark, light) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? dark : light;
    g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 1.5);
  }
};

function texTravertine(S) {
  const [c, g] = canvas(S); const r = rng(3);
  g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(${185 + r() * 35 | 0},${165 + r() * 30 | 0},${130 + r() * 30 | 0},0.07)`;
    g.beginPath(); g.ellipse(r() * S, r() * S, S * (0.08 + r() * 0.2), S * (0.01 + r() * 0.04), 0, 0, 6.283); g.fill();
  }
  speckle(g, r, S, S * 3, 'rgba(120,98,72,0.2)', 'rgba(255,255,255,0.22)');
  g.strokeStyle = 'rgba(95,78,58,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2);
  g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
  return makeTex(c);
}
function texConcrete(S) {
  const [c, g] = canvas(S); const r = rng(5);
  g.fillStyle = '#a9a59d'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const v = 150 + r() * 40 | 0;
    g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.1)`;
    g.beginPath(); g.ellipse(r() * S, r() * S, S * (0.05 + r() * 0.2), S * (0.05 + r() * 0.2), r() * 3, 0, 6.283); g.fill();
  }
  speckle(g, r, S, S * 4, 'rgba(60,58,54,0.22)', 'rgba(255,255,255,0.12)');
  g.fillStyle = 'rgba(55,52,48,0.35)';
  for (let x = 0.25; x < 1; x += 0.5) for (let y = 0.25; y < 1; y += 0.5) { g.beginPath(); g.arc(x * S, y * S, S * 0.012, 0, 6.283); g.fill(); }
  g.strokeStyle = 'rgba(60,58,54,0.4)'; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2);
  return makeTex(c);
}
function texMarble(S) {
  const [c, g] = canvas(S); const r = rng(9);
  g.fillStyle = '#e9e3d6'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 16; k++) {
    g.strokeStyle = `rgba(110,95,80,${0.1 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 2;
    let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += (r() - 0.4) * S * 0.4; y += (r() - 0.5) * S * 0.4; g.quadraticCurveTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60, x, y); }
    g.stroke();
  }
  g.strokeStyle = 'rgba(120,105,90,0.45)'; g.lineWidth = 2;
  [0, S / 2].forEach((v) => { g.beginPath(); g.moveTo(0, v + 1); g.lineTo(S, v + 1); g.stroke(); g.beginPath(); g.moveTo(v + 1, 0); g.lineTo(v + 1, S); g.stroke(); });
  return makeTex(c);
}
function texPavers(S) {
  const [c, g] = canvas(S); const r = rng(13);
  g.fillStyle = '#b8b2a7'; g.fillRect(0, 0, S, S);
  const n = 4, s = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 170 + r() * 25 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); }
  speckle(g, r, S, S * 3, 'rgba(70,66,60,0.25)', 'rgba(255,255,255,0.18)');
  return makeTex(c);
}
function texOak(S) {
  const [c, g] = canvas(S); const r = rng(17);
  g.fillStyle = '#b78a56'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < S / 2; i++) {
    g.strokeStyle = `rgba(${r() > 0.5 ? '95,58,26' : '230,190,130'},${0.12 + r() * 0.2})`; g.lineWidth = 0.5 + r() * 1.4;
    const y = r() * S, x = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + S * (0.2 + r() * 0.6), y + (r() - 0.5) * 3); g.stroke();
  }
  g.strokeStyle = 'rgba(50,30,10,0.5)'; g.lineWidth = 2;
  for (let y = 0; y < S; y += S / 4) { g.beginPath(); g.moveTo(0, y + 1); g.lineTo(S, y + 1); g.stroke(); }
  return makeTex(c);
}
function texGrass(S) {
  const [c, g] = canvas(S); const r = rng(23);
  g.fillStyle = '#5e7c39'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${90 + r() * 40 | 0},${120 + r() * 40 | 0},${50 + r() * 30 | 0},0.12)`; g.beginPath(); g.ellipse(r() * S, r() * S, S * (0.05 + r() * 0.15), S * (0.05 + r() * 0.12), 0, 0, 6.283); g.fill(); }
  for (let i = 0; i < S * 14; i++) {
    const h = 80 + r() * 35, l = 22 + r() * 26;
    g.strokeStyle = `hsla(${h},45%,${l}%,0.55)`; g.lineWidth = 1;
    const x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 5); g.stroke();
  }
  return makeTex(c);
}
function texPaving(S) {
  const [c, g] = canvas(S); const r = rng(29);
  g.fillStyle = '#b9ad98'; g.fillRect(0, 0, S, S);
  const n = 4, s = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 195 + r() * 22 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 22})`; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); }
  speckle(g, r, S, S * 3, 'rgba(90,76,58,0.25)', 'rgba(255,255,255,0.2)');
  return makeTex(c);
}
function texLeaves(S) {
  const [c, g] = canvas(S); const r = rng(21);
  g.fillStyle = '#2b4a21';
  for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(S / 2 + (r() - 0.5) * S * 0.5, S / 2 + (r() - 0.5) * S * 0.5, S * (0.08 + r() * 0.05), 0, 6.283); g.fill(); }
  for (let i = 0; i < 120; i++) {
    const a = r() * 6.283, d = Math.pow(r(), 0.6) * S * 0.42;
    const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.9;
    const len = S * (0.08 + r() * 0.07), wid = len * 0.42, light = 1 - y / S;
    const h = 88 + r() * 26, sat = 38 + r() * 18, l = 24 + light * 22 + r() * 8;
    g.save(); g.translate(x, y); g.rotate(r() * 6.283);
    g.fillStyle = `hsl(${h},${sat}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, len, wid, 0, 0, 6.283); g.fill();
    g.strokeStyle = `hsla(${h},${sat}%,${l - 10}%,0.7)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-len * 0.9, 0); g.lineTo(len * 0.9, 0); g.stroke();
    g.restore();
  }
  return makeTex(c, false);
}
function texFrond() {
  const [c, g] = canvas(256, 128); const r = rng(8);
  g.lineCap = 'round';
  g.strokeStyle = '#4c6f2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 64); g.lineTo(252, 64); g.stroke();
  for (let x = 6; x < 248; x += 4.5) {
    const t = x / 256, len = 56 * (1 - t * 0.72);
    [-1, 1].forEach((s) => {
      g.strokeStyle = `hsl(${88 + r() * 18},${40 + r() * 15}%,${26 + r() * 20}%)`; g.lineWidth = 3.4 * (1 - t * 0.5);
      g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + len * 0.15, 64 + s * len * 0.6, x + len * 0.55, 64 + s * len * 0.85); g.stroke();
    });
  }
  return makeTex(c, false);
}
function texBark(S, rings) {
  const [c, g] = canvas(S); const r = rng(rings ? 31 : 37);
  g.fillStyle = rings ? '#8a7a65' : '#6a5644'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? '35,25,15' : '170,150,120'},${0.1 + r() * 0.2})`; g.lineWidth = 1; const x = r() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 6, S); g.stroke(); }
  if (rings) { g.strokeStyle = 'rgba(40,30,20,0.5)'; g.lineWidth = 3; for (let y = 4; y < S; y += S / 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); } }
  return makeTex(c);
}
function texBlob() {
  const [c, g] = canvas(128);
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.6)'); grad.addColorStop(0.6, 'rgba(0,0,0,0.3)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return makeTex(c, false);
}
// soft rectangular shadow (shadowBlur trick works on every browser, unlike ctx.filter)
function texSoftRect(frac, blur) {
  const S = 256, [c, g] = canvas(S);
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = blur; g.shadowOffsetX = 2000;
  g.fillStyle = '#000'; g.fillRect(S * frac - 2000, S * frac, S * (1 - 2 * frac), S * (1 - 2 * frac));
  return makeTex(c, false);
}

/* ==================================================================
   GEOMETRY HELPERS (raw arrays -> one BufferGeometry)
================================================================== */
class Buf {
  constructor(colorSize = 3) { this.p = []; this.n = []; this.u = []; this.c = []; this.cs = colorSize; }
}
const toGeo = (b) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
  if (b.c.length) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, b.cs));
  return g;
};
const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
// World-space UVs keep textures continuous across neighbouring boxes; the vertex
// colour is a cheap ambient-occlusion: darker near the ground and on undersides.
function pushBox(buf, [x0, y0, z0, x1, y1, z1], tile) {
  FACES.forEach(({ n, v }) => {
    const pts = v.map(([a, b, c]) => [a ? x1 : x0, b ? y1 : y0, c ? z1 : z0]);
    [0, 1, 2, 0, 2, 3].forEach((i) => {
      const p = pts[i];
      buf.p.push(p[0], p[1], p[2]); buf.n.push(n[0], n[1], n[2]);
      const uv = n[0] ? [p[2], p[1]] : n[1] ? [p[0], p[2]] : [p[0], p[1]];
      buf.u.push(uv[0] / tile, uv[1] / tile);
      const ao = n[1] < 0 ? 0.68 : 0.8 + 0.2 * clamp01((p[1] - 0.2) / 2.2);
      buf.c.push(ao, ao, ao);
    });
  });
}
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const push3 = (buf, v, shade) => { buf.p.push(...v.p); buf.n.push(...v.n); buf.u.push(...v.uv); buf.c.push(shade, shade, shade); };

// tapered tube along a polyline (trunks and limbs)
function tube(buf, pts, radii, seg, vScale) {
  const rings = []; let len = 0;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const s = norm(cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t)), u = cross(t, s);
    if (i) len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
    const ring = [];
    for (let k = 0; k <= seg; k++) {
      const an = (k / seg) * 6.2832, c = Math.cos(an), sn = Math.sin(an);
      const n = [s[0] * c + u[0] * sn, s[1] * c + u[1] * sn, s[2] * c + u[2] * sn];
      ring.push({ p: [p[0] + n[0] * radii[i], p[1] + n[1] * radii[i], p[2] + n[2] * radii[i]], n, uv: [k / seg, len * vScale] });
    }
    rings.push(ring);
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      [a, b, c, a, c, d].forEach((v) => push3(buf, v, 1));
    }
  }
}

// a leaf card: 2-3 crossed alpha-cut quads. Normals point away from the crown centre
// so a few flat cards light like one soft, round mass of leaves.
function puffCards(buf, c, size, yaw, three, crown, y0, y1, tint) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const defs = [{ r: [cs, 0, sn], u: [0, 1, 0] }, { r: [-sn, 0, cs], u: [0, 1, 0] }];
  if (three) defs.push({ r: [cs, 0, sn], u: [-sn, 0, cs] });
  defs.forEach(({ r, u }) => {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
      const p = [c[0] + (r[0] * sx + u[0] * sy) * size / 2, c[1] + (r[1] * sx + u[1] * sy) * size / 2, c[2] + (r[2] * sx + u[2] * sy) * size / 2];
      return { p, n: norm([p[0] - crown[0], p[1] - crown[1] + 0.4, p[2] - crown[2]]), uv: [(sx + 1) / 2, (sy + 1) / 2], shade: tint * (0.55 + 0.5 * clamp01((p[1] - y0) / (y1 - y0))) };
    });
    [0, 1, 2, 0, 2, 3].forEach((i) => push3(buf, corners[i], corners[i].shade));
  });
}
const inEllipsoid = (r, rx, ry, rz) => {
  for (;;) { const x = r() * 2 - 1, y = r() * 2 - 1, z = r() * 2 - 1; if (x * x + y * y + z * z <= 1) return [x * rx, y * ry, z * rz]; }
};

function broadleafGeo(r, mobile) {
  const trunk = new Buf(), leaves = new Buf(), seg = mobile ? 6 : 8;
  tube(trunk, [[0, 0, 0], [0.15, 1.6, 0.05], [-0.1, 3.1, 0.1]], [0.32, 0.22, 0.15], seg, 0.4);
  const centers = [];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.2566 + r() * 0.4, y = 2.3 + r() * 0.8, d = [Math.cos(a), 0, Math.sin(a)];
    const s = [0, y, 0.05], m = [s[0] + d[0] * 1.2, s[1] + 0.9, s[2] + d[2] * 1.2], e = [s[0] + d[0] * 2.4, s[1] + 1.9, s[2] + d[2] * 2.4];
    tube(trunk, [s, m, e], [0.12, 0.08, 0.04], 5, 0.5);
    centers.push(m, e);
  }
  const crown = [0, 5.2, 0], n = mobile ? 34 : 64;
  for (let i = 0; i < n; i++) { const o = inEllipsoid(r, 2.9, 2.3, 2.9); centers.push([o[0], crown[1] + o[1], o[2]]); }
  centers.forEach((c) => puffCards(leaves, c, 2.1 + r() * 1.0, r() * 6.28, !mobile, crown, 2.8, 7.6, 0.8 + r() * 0.3));
  return { trunk: toGeo(trunk), leaves: toGeo(leaves) };
}
function slenderGeo(r, mobile) {
  const trunk = new Buf(), leaves = new Buf();
  tube(trunk, [[0, 0, 0], [0, 1.2, 0]], [0.2, 0.14], 6, 0.4);
  const crown = [0, 4.6, 0], n = mobile ? 30 : 46;
  for (let i = 0; i < n; i++) { const o = inEllipsoid(r, 0.95, 3.7, 0.95); puffCards(leaves, [o[0], crown[1] + o[1], o[2]], 1.5 + r() * 0.6, r() * 6.28, false, crown, 0.9, 8.3, 0.65 + r() * 0.2); }
  return { trunk: toGeo(trunk), leaves: toGeo(leaves) };
}
function shrubGeo(r, mobile) {
  const leaves = new Buf(), crown = [0, 0.35, 0];
  for (let i = 0; i < (mobile ? 7 : 11); i++) { const o = inEllipsoid(r, 0.8, 0.45, 0.8); puffCards(leaves, [o[0], 0.45 + Math.abs(o[1]), o[2]], 0.9 + r() * 0.5, r() * 6.28, false, crown, 0, 1.1, 0.75 + r() * 0.3); }
  return toGeo(leaves);
}
function palmGeo(r, mobile) {
  const trunk = new Buf(), fr = new Buf(), H = 8.6, lean = (r() - 0.5) * 2.4, n = 9, pts = [], rad = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push([lean * t * t * 1.4, H * t, lean * 0.3 * t * t]); rad.push(0.3 - 0.12 * t + (i === 0 ? 0.1 : 0)); }
  tube(trunk, pts, rad, mobile ? 6 : 8, 0.45);
  const top = pts[n - 1], count = mobile ? 11 : 16, segs = mobile ? 4 : 6;
  for (let f = 0; f < count; f++) {
    const yaw = f * 2.39996 + r() * 0.3, ang = 0.95 + r() * 0.35 - (f % 2 ? 0.25 : 0), L = 3.3 + r() * 0.8, wid = 0.55 + r() * 0.15;
    const across = [-Math.sin(yaw), 0, Math.cos(yaw)];
    let p = [top[0], top[1] + 0.1, top[2]];
    const spine = [p];
    for (let s = 1; s <= segs; s++) {
      const a = ang - (1.9 * s) / segs;
      p = [p[0] + Math.cos(a) * Math.cos(yaw) * L / segs, p[1] + Math.sin(a) * L / segs, p[2] + Math.cos(a) * Math.sin(yaw) * L / segs];
      spine.push(p);
    }
    const rows = spine.map((q, s) => {
      const t = s / segs, w = wid * (1 - 0.55 * t) * (s === 0 ? 0.3 : 1);
      return { t, l: [q[0] - across[0] * w, q[1] - 0.12 * w, q[2] - across[2] * w], c: q, r: [q[0] + across[0] * w, q[1] - 0.12 * w, q[2] + across[2] * w] };
    });
    for (let s = 0; s < segs; s++) {
      const a = rows[s], b = rows[s + 1];
      let nn = norm(cross(across, [b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]]));
      if (nn[1] < 0) nn = [-nn[0], -nn[1], -nn[2]];
      const shade = 0.8 + 0.3 * a.t;
      [[a.l, b.l, b.c, a.c, [a.t, 0], [b.t, 0], [b.t, 0.5], [a.t, 0.5]], [a.c, b.c, b.r, a.r, [a.t, 0.5], [b.t, 0.5], [b.t, 1], [a.t, 1]]].forEach(([p0, p1, p2, p3, u0, u1, u2, u3]) => {
        const vs = [{ p: p0, n: nn, uv: u0 }, { p: p1, n: nn, uv: u1 }, { p: p2, n: nn, uv: u2 }, { p: p3, n: nn, uv: u3 }];
        [0, 1, 2, 0, 2, 3].forEach((i) => push3(fr, vs[i], shade));
      });
    }
  }
  return { trunk: toGeo(trunk), leaves: toGeo(fr) };
}
function tuftGeo(r) {
  const b = new Buf();
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + r(), lean = 0.15 + r() * 0.25, h = 0.5 + r() * 0.5;
    const bx = Math.cos(a) * 0.07, bz = Math.sin(a) * 0.07, px = -Math.sin(a) * 0.025, pz = Math.cos(a) * 0.025;
    [[bx - px, 0, bz - pz], [bx + px, 0, bz + pz], [bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean]].forEach((p, k) => {
      b.p.push(...p); b.n.push(0, 1, 0); b.u.push(0, 0);
      const g = k === 2 ? 1 : 0.55;
      b.c.push(0.3 * g + 0.1 * r(), 0.5 * g + 0.1 * r(), 0.18 * g);
    });
  }
  return toGeo(b);
}

/* ==================================================================
   LANDSCAPE: lawn, paving, hedges, pool, instanced trees, shadows
================================================================== */
function buildLandscape(mobile) {
  const group = new THREE.Group(), mats = [], r = rng(77);
  const mk = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, transparent: true, envMapIntensity: 0.35, ...o }); mats.push(m); return m; };
  const cut = (m, v) => { m.alphaTest = v; m.userData.cut = v; return m; };
  const LS = mobile ? 192 : 256;

  // lawn: big disc that fades to nothing at the edge (alpha in the vertex colours)
  { const N = 40, SIZE = 240, half = SIZE / 2, b = new Buf(4);
    const vert = (i, j) => {
      const x = -half + (i * SIZE) / N, z = -half + (j * SIZE) / N;
      const tone = 0.9 + 0.12 * Math.sin(x * 0.13) * Math.cos(z * 0.11) + 0.05 * Math.sin(x * 0.5 + z * 0.3);
      return { x, z, a: 1 - smooth(55, 108, Math.hypot(x, z)), tone };
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const q = [vert(i, j), vert(i + 1, j), vert(i + 1, j + 1), vert(i, j + 1)];
      if (q.every((v) => v.a <= 0)) continue;
      [0, 2, 1, 0, 3, 2].forEach((k) => { const v = q[k]; b.p.push(v.x, 0, v.z); b.n.push(0, 1, 0); b.u.push(v.x / 7, v.z / 7); b.c.push(v.tone, v.tone, v.tone * 0.92, v.a); });
    }
    group.add(new THREE.Mesh(toGeo(b), mk({ map: texGrass(mobile ? 256 : 512), vertexColors: true, roughness: 1, envMapIntensity: 0.15 })));
  }

  // hard landscape: merged boxes per material
  const hard = (boxes, tile, material) => { const b = new Buf(); boxes.forEach((bx) => pushBox(b, bx, tile)); group.add(new THREE.Mesh(toGeo(b), material)); };
  const paving = [[-6.5, 0, 10.2, 4.5, 0.08, 13.5]];
  for (let z = 13.7; z < 58; z += mobile ? 2.4 : 1.3) paving.push([-2.2, 0, z, 0.4, 0.06, z + (mobile ? 2.2 : 1.15)]);
  hard(paving, 2.4, mk({ map: texPaving(256), roughness: 0.8 }));
  const stone = [
    [-3.1, 0, 13.5, -2.8, 0.45, 30], [0.9, 0, 17, 1.2, 0.45, 30],
    [3.0, 0, 10.8, 11.2, 0.14, 11.0], [3.0, 0, 16.0, 11.2, 0.14, 16.2], [3.0, 0, 10.8, 3.2, 0.14, 16.2], [11.0, 0, 10.8, 11.2, 0.14, 16.2], // pool coping
    [4, 0, 16.8, 7.2, 0.45, 17.3], [-6.2, 0, 11.4, -4.4, 0.45, 11.9],                                                                          // benches
  ];
  hard(stone, 2.4, mk({ map: texTravertine(256), roughness: 0.75 }));
  hard([[-7, 0, 13.5, -3.1, 0.9, 30], [1.2, 0, 17.4, 4.4, 0.9, 30]], 1.4, mk({ map: texGrass(256), color: '#8aa56a', roughness: 1 }));
  hard([[3.2, 0, 11, 11, 0.04, 16]], 4, mk({ color: '#3f6d80', roughness: 0.04, metalness: 0.55, envMapIntensity: 1.3 }));

  // plants
  const grassTex = texLeaves(LS);
  const leafMat = cut(mk({ map: grassTex, vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), 0.45);
  const frondMat = cut(mk({ map: texFrond(), vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), 0.4);
  const barkMat = mk({ map: texBark(128, false), vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  const palmBarkMat = mk({ map: texBark(128, true), vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  const bladeMat = mk({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });

  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const instanced = (geo, material, list, tint) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach(([x, z, s, y = 0], i) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, r() * 6.283, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (tint) m.setColorAt(i, col.setHSL(tint[0] + r() * 0.06, tint[1], tint[2] + r() * 0.2));
    });
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const half = (a) => (mobile ? a.filter((_, i) => i % 2 === 0) : a);
  const B = half([[-19, 8, 1.1], [-23, -3, 1.25], [-17, -13, 1.0], [19, -12, 1.15], [24, 0, 1.3], [22, 12, 1.0], [-9, -17, 1.2], [2, -18, 1.1], [14, -17, 0.95], [-26, 18, 1.2], [27, 22, 1.1], [-6, -26, 1.3], [17, -24, 1.2]]);
  const P = half([[-15, 15, 1.0], [16, 13, 1.1], [-20, -7, 1.0], [20, 5, 0.95], [9, -14, 1.15], [-12, -15, 1.05], [-14, 27, 1.1]]);
  const C = half([[-8.5, 19, 1.0], [-8.5, 24, 1.1], [5.8, 22, 1.0], [5.8, 27, 1.05], [-17, 22, 0.9], [21, 20, 1.0], [-21, 10, 1.0], [25, -10, 0.9]]);

  const bg = broadleafGeo(r, mobile), sg = slenderGeo(r, mobile), pg = palmGeo(r, mobile);
  instanced(bg.trunk, barkMat, B); instanced(bg.leaves, leafMat, B, [0.22, 0.2, 0.7]);
  instanced(sg.trunk, barkMat, C); instanced(sg.leaves, leafMat, C, [0.25, 0.2, 0.62]);
  instanced(pg.trunk, palmBarkMat, P); instanced(pg.leaves, frondMat, P, [0.2, 0.12, 0.78]);

  const shrubs = [];
  for (let i = 0; i < (mobile ? 14 : 30); i++) {
    const zone = r();
    if (zone < 0.5) { const x = r() < 0.5 ? -12.5 + r() * 8 : 3.4 + r() * 9; shrubs.push([x, 8 + r() * 1.2, 0.8 + r() * 0.6]); }
    else if (zone < 0.75) shrubs.push([(r() < 0.5 ? -1 : 1) * (13 + r() * 1.2), -5 + r() * 12, 0.8 + r() * 0.6]);
    else shrubs.push([r() < 0.5 ? -8.2 + r() : 4.8 + r(), 14 + r() * 15, 0.8 + r() * 0.6]);
  }
  instanced(shrubGeo(r, mobile), leafMat, shrubs, [0.24, 0.2, 0.65]);

  const tufts = [];
  for (let i = 0; i < (mobile ? 70 : 170); i++) {
    const side = r() < 0.5 ? -1 : 1;
    tufts.push([side * (3.4 + r() * 1.2) - (side < 0 ? 0 : -0.1), 13.8 + r() * 28, 0.8 + r() * 0.7]);
  }
  instanced(tuftGeo(r), bladeMat, tufts);

  // fake soft shadows: blobs under trees, a long cast shadow and a dark ring at the building base
  const flat = new Buf();
  [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(() => {});
  const q = [[-0.5, 0.5, 0, 0], [0.5, 0.5, 1, 0], [0.5, -0.5, 1, 1], [-0.5, -0.5, 0, 1]];
  [0, 1, 2, 0, 2, 3].forEach((i) => { flat.p.push(q[i][0], 0, q[i][1]); flat.n.push(0, 1, 0); flat.u.push(q[i][2], q[i][3]); });
  const flatGeo = toGeo(flat);
  const shade = (tex, opacity) => { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -2 }); mats.push(m); return m; };
  const blobMat = shade(texBlob(), 0.7);
  const blobs = new THREE.InstancedMesh(flatGeo, blobMat, B.length + P.length + C.length);
  [...B.map((t) => [...t, 7.5]), ...P.map((t) => [...t, 6]), ...C.map((t) => [...t, 4.2])].forEach(([x, z, s, d], i) => {
    dummy.position.set(x - 1.2 * s, 0.012, z - 1.3 * s); dummy.rotation.set(0, 0, 0); dummy.scale.set(d * s, 1, d * s); dummy.updateMatrix(); blobs.setMatrixAt(i, dummy.matrix);
  });
  blobs.frustumCulled = false; group.add(blobs);
  const plane = (tex, opacity, x0, x1, z0, z1, y) => {
    const m = new THREE.Mesh(flatGeo, shade(tex, opacity));
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.scale.set(x1 - x0, 1, z1 - z0); group.add(m);
  };
  plane(texSoftRect(0.2, 22), 0.55, -22, 6, -16, 0, 0.013);
  plane(texSoftRect(0.18, 16), 0.4, -17, 17, -10, 12, 0.014);

  return { landscape: group, materials: mats };
}

/* ==================================================================
   PUBLIC: the same shape ExplorerScene already expects
   { parts, landscape, landscapeMaterials } + textures for the parts
================================================================== */
export function buildHouse({ mobile = false } = {}) {
  const S = mobile ? 256 : 512;
  const tiles = { foundation: 2.5, walls: 3, floor: 2.4, roof: 2, stairs: 1.2, glass: 3, frames: 3 };
  const parts = {};
  Object.entries(layoutBuilding(mobile)).forEach(([key, boxes]) => {
    const b = new Buf();
    boxes.forEach((bx) => pushBox(b, bx, tiles[key]));
    parts[key] = [new THREE.Mesh(toGeo(b), new THREE.MeshStandardMaterial())];
  });
  const maps = { foundation: texConcrete(S), walls: texTravertine(S), floor: texMarble(S), roof: texPavers(S), stairs: texOak(S) };
  const { landscape, materials } = buildLandscape(mobile);
  return { parts, landscape, landscapeMaterials: materials, maps };
}