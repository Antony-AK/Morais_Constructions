import * as THREE from 'three';

/**
 * Procedural contemporary villa: raft foundation, stepped concrete-and-travertine volumes,
 * a double-height glass atrium framed by blade walls, loggia, terrace, roof pavilion,
 * a cantilevered carport (car + motorbike + EV charger) and a fully furnished interior.
 * The landscape has a handful of soft-lit trees (blob crowns, not flat cards), a pool,
 * path lights, LED strips and warm glow pools. Everything is generated in code, merged
 * into few meshes (about 8 for the building, ~20 for the site) so it stays smooth on phones.
 * Units are metres, +z is the front.
 */

/* ------------------------------------------------------------------
   BUILDING LAYOUT — pure data. Every solid is an axis-aligned box
   [x0, y0, z0, x1, y1, z1] in metres, filed under the part it belongs to.
------------------------------------------------------------------- */
export function layoutBuilding(mobile = false) {
  const parts = { foundation: [], walls: [], floor: [], roof: [], stairs: [], glass: [], frames: [] };
  const add = (key, x0, x1, y0, y1, z0, z1) => {
    if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4 && z1 - z0 > 1e-4) parts[key].push([x0, y0, z0, x1, y1, z1]);
  };

  const G = 0.45;
  const H1 = 4.6, T1 = 5.0;
  const H2 = 8.6, T2 = 9.0;
  const H3 = 12.2, R = 12.6;
  const FZ = 7.0;
  const WT = 0.3;

  const ab = (key, axis, u0, u1, v0, v1, t0, t1) =>
    (axis === 'x' ? add(key, u0, u1, v0, v1, t0, t1) : add(key, t0, t1, v0, v1, u0, u1));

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
  add('foundation', -13, 13, -1.5, -0.5, -7.2, 8.2);
  [[-12.4, 12.4, FZ, 7.4], [-12.4, 12.4, -6.4, -6.0]].forEach(([x0, x1, z0, z1]) => add('foundation', x0, x1, -0.5, G, z0, z1));
  [[-12.4, -12.0], [12.0, 12.4]].forEach(([x0, x1]) => add('foundation', x0, x1, -0.5, G, -6.4, 7.4));
  add('foundation', -4.2, 2.8, -0.5, G, 7.4, 9.2);
  for (let x = -12; x <= 12; x += 6) [-6, 0, 6].forEach((z) => add('foundation', x - 1, x + 1, -2.1, -1.5, z - 1, z + 1));
  [4.5, 8, 11.6].forEach((x) => add('foundation', x - 0.8, x + 0.8, -1.5, -0.4, FZ - 1.2, FZ - 1.2 + 1.6));

  /* ---------------- floors ---------------- */
  add('floor', -12, 12, 0.1, G, -6, FZ);
  add('floor', -12, -6, H1, T1, -6, FZ);
  add('floor', -6, 1.5, H1, T1, -6, -1);
  add('floor', 1.5, 12, H1, T1, -6, FZ);
  add('floor', 1.3, 12, H2, T2, -6, FZ);
  add('floor', -4, 1.3, H2, T2, -6, -5);
  add('floor', -4, 1.3, H2, T2, -3, FZ);
  // carport pad
  add('floor', 12.4, 22.6, 0, 0.14, -4.8, 7.4);

  /* ---------------- ground-floor walls ---------------- */
  wall('x', FZ - WT, FZ, -12, -6, G, H1, [[-11, -7, G + 0.5, G + 3.2]]);
  wall('x', FZ - WT, FZ, 1.5, 12, G, H1, [[3, 11, G + 0.1, G + 3.6]], 2.0);
  wall('x', -6, -6 + WT, -12, 12, G, H1, [[-10, -6, G + 1.8, G + 3.3], [-3, 3, G + 1.8, G + 3.3], [6, 10, G + 1.8, G + 3.3]]);
  wall('z', -12, -12 + WT, -6, FZ, G, H1, [[-3, 4, G + 0.5, G + 3.2]]);
  wall('z', 12 - WT, 12, -6, FZ, G, H1, [[-4.5, 5.5, G, H1 - 0.2]], 2.0);
  wall('z', -6.15, -5.85, -6, FZ, G, H1, [[-3.2, 3.2, G, G + 3.0]]);

  /* ---------------- first-floor walls ---------------- */
  wall('x', FZ - WT, FZ, -12, -6, T1, H2, [[-11, -7, T1 + 0.5, T1 + 3.0]]);
  wall('x', FZ - WT, FZ, 1.5, 2, T1, H2, []);
  wall('x', -6, -6 + WT, -12, 2, T1, H2, [[-10, -6, T1 + 0.5, T1 + 2.6], [-4, 0, T1 + 0.5, T1 + 2.6]]);
  wall('z', -12, -12 + WT, -6, FZ, T1, H2, [[-4, 5, T1 + 0.4, T1 + 3.0]]);
  wall('z', 2 - WT, 2, -6, FZ, T1, H2, [[-4.8, 5.0, T1 + 0.2, H2 - 0.3]]);
  wall('z', -6.15, -5.85, -6, FZ, T1, H2, [[-4, 4, T1 + 0.6, T1 + 3.0]]);

  /* ---------------- second-floor walls ---------------- */
  wall('x', FZ - WT, FZ, -4, 12, T2, H3, [[-2.5, 4.2, T2 + 0.5, T2 + 2.9], [5.8, 11.2, T2 + 0.5, T2 + 2.9]], 2.4);
  wall('x', -6, -6 + WT, -4, 12, T2, H3, [[-3, 3, T2 + 0.7, T2 + 2.4], [5, 11, T2 + 0.7, T2 + 2.4]]);
  wall('z', -4, -4 + WT, -6, FZ, T2, H3, [[-4.5, 5.5, T2 + 0.2, H3 - 0.2]], 2.4);
  wall('z', 12 - WT, 12, -6, FZ, T2, H3, [[-4.5, 5.5, T2 + 0.5, T2 + 2.7]]);

  /* ---------------- loggia ---------------- */
  wall('x', -6, -6 + WT, 2, 12, T1, H2, [[3, 11, T1 + 0.7, T1 + 2.7]]);
  [4.5, 8, 11.6].forEach((x) => add('walls', x - 0.22, x + 0.22, T1, H2, FZ - 0.6, FZ - 0.16));
  add('walls', 11.78, 12.22, T1, H2, -5.7, -5.26);

  /* ---------------- rooftop pavilion ---------------- */
  wall('x', 2.7, 3.0, 0, 7, R, 15.1, [[1, 6, R + 0.4, 14.7]]);
  wall('x', -3.0, -2.7, 0, 7, R, 15.1, [[2, 5, R + 0.6, 14.5]]);
  wall('z', 0, 0.3, -3, 3, R, 15.1, []);
  wall('z', 6.7, 7.0, -3, 3, R, 15.1, [[-1.5, 1.5, R + 0.4, 14.7]]);

  /* ---------------- fins ---------------- */
  const stepF = mobile ? 1.8 : 0.9;
  for (let x = -11.6; x <= -6.4; x += stepF) add('walls', x - 0.07, x + 0.07, T1, H2, FZ, FZ + 0.45);
  const stepF2 = mobile ? 1.6 : 0.8;
  for (let x = -3.5; x <= 11.6; x += stepF2) add('walls', x - 0.06, x + 0.06, T2, H3, FZ, FZ + 0.38);

  /* ---------------- modern details: blade walls framing the atrium ---------------- */
  add('walls', 1.5, 1.9, 0, H2, FZ, FZ + 1.1);
  add('walls', -6.4, -6.0, 0, H2, FZ, FZ + 1.1);

  /* ---------------- atrium curtain wall + doors ---------------- */
  const ac = FZ - WT / 2;
  add('glass', -6, 1.5, G, H2, ac - 0.02, ac + 0.02);
  for (let x = -6; x <= 1.5001; x += 1.25) add('frames', x - 0.04, x + 0.04, G, H2, ac - 0.09, ac + 0.09);
  [H1 - 0.1, G + 3.0, H2 - 0.1].forEach((y) => add('frames', -6, 1.5, y, y + 0.1, ac - 0.09, ac + 0.09));
  add('frames', -2.3, -2.2, G, G + 2.9, ac - 0.12, ac + 0.12);
  add('frames', 0.3, 0.4, G, G + 2.9, ac - 0.12, ac + 0.12);
  add('frames', -2.3, 0.4, G + 2.8, G + 2.9, ac - 0.12, ac + 0.12);
  add('frames', -1.0, -0.96, G, G + 2.8, ac - 0.12, ac + 0.12);
  [[-1.2, -1.14], [-0.82, -0.76]].forEach(([a, b]) => add('frames', a, b, G + 0.9, G + 2.1, ac + 0.1, ac + 0.18));
  add('roof', -3.6, 1.8, 3.55, 3.8, FZ, 10.2);
  [-3.4, 1.6].forEach((x) => add('frames', x - 0.07, x + 0.07, G, 3.55, 9.9, 10.1));

  /* ---------------- stairs ---------------- */
  { const n = 20, rise = (T1 - G) / n, go = 6.4 / n;
    for (let i = 0; i < n; i++) add('stairs', -5.4, -3.0, G, G + (i + 1) * rise, 5.4 - (i + 1) * go, 5.4 - i * go); }
  { const n = 18, rise = (T2 - T1) / n, go = 5.2 / n;
    for (let i = 0; i < n; i++) add('stairs', -4 + i * go, -4 + (i + 1) * go, T1, T1 + (i + 1) * rise, -4.9, -3.1); }
  add('stairs', -4.2, 2.8, -0.1, 0.3, 9.2, 9.7);
  add('stairs', -4.2, 2.8, -0.1, 0.15, 9.7, 10.2);

  /* ---------------- glass balustrades ---------------- */
  add('glass', -6, 1.5, T1, T1 + 1.1, -1.03, -0.97);
  add('frames', -6, 1.5, T1 + 1.1, T1 + 1.18, -1.07, -0.93);
  for (let x = -6; x <= 1.5; x += 2.5) add('frames', x - 0.03, x + 0.03, T1, T1 + 1.1, -1.05, -0.95);
  add('glass', 2.2, 12, T1, T1 + 1.1, FZ - 0.03, FZ + 0.03);
  add('frames', 2.2, 12, T1 + 1.1, T1 + 1.18, FZ - 0.07, FZ + 0.07);
  add('glass', 11.97, 12.03, T1, T1 + 1.1, -5.3, FZ);

  /* ---------------- roof ---------------- */
  add('roof', -12, -4, H2, T2, -6, FZ);
  add('roof', -12, -4, T2, T2 + 1.1, FZ - 0.15, FZ);
  add('roof', -12, -4, T2, T2 + 1.1, -6, -5.85);
  add('roof', -12, -11.85, T2, T2 + 1.1, -6, FZ);
  add('roof', -4.8, 12.8, H3, R, -6.8, 7.8);
  [[-4.8, 12.8, 7.65, 7.8], [-4.8, 12.8, -6.8, -6.65]].forEach(([x0, x1, z0, z1]) => add('roof', x0, x1, R, R + 0.3, z0, z1));
  [[-4.8, -4.65], [12.65, 12.8]].forEach(([x0, x1]) => add('roof', x0, x1, R, R + 0.3, -6.8, 7.8));
  add('roof', -0.6, 7.6, 15.1, 15.4, -3.6, 3.6);
  add('roof', 8.6, 11.0, R, R + 0.9, -4.4, -2.6);
  add('roof', 8.6, 11.0, R, R + 0.9, 2.2, 4.0);
  for (let i = 0; i < (mobile ? 3 : 5); i++) add('roof', 8.2 + i * 0.9, 8.9 + i * 0.9, R + 0.35, R + 0.42, -0.9, 1.5);

  /* ---------------- carport (cantilevered roof, slim posts, back screen wall) ---------------- */
  add('roof', 12.0, 23.0, 3.55, 3.85, -5.0, 7.6);
  [[22.3, -4.6], [22.3, 1.2], [22.3, 7.2]].forEach(([x, z]) => add('frames', x - 0.07, x + 0.07, 0.14, 3.55, z - 0.07, z + 0.07));
  add('walls', 12.4, 22.6, 0.14, 3.55, -5.0, -4.75);

  /* ---------------- terrace pergola ---------------- */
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
function texSoftRect(frac, blur) {
  const S = 256, [c, g] = canvas(S);
  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = blur; g.shadowOffsetX = 2000;
  g.fillStyle = '#000'; g.fillRect(S * frac - 2000, S * frac, S * (1 - 2 * frac), S * (1 - 2 * frac));
  return makeTex(c, false);
}
// soft coloured light pool (drawn additively on the ground)
function texGlow(r, g2, b, peak = 0.4) {
  const [c, g] = canvas(128);
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 63);
  grad.addColorStop(0, `rgba(${r},${g2},${b},${peak})`);
  grad.addColorStop(0.55, `rgba(${r},${g2},${b},${peak * 0.35})`);
  grad.addColorStop(1, `rgba(${r},${g2},${b},0)`);
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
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
const ONE = [1, 1, 1];
// World-space UVs keep textures continuous across boxes. The vertex colour is a cheap ambient
// occlusion (darker near the ground and on undersides) multiplied by an optional tint `c`.
// `flat` skips the AO (used for glowing things).
function pushBox(buf, [x0, y0, z0, x1, y1, z1], tile, c = ONE, flat = false) {
  FACES.forEach(({ n, v }) => {
    const pts = v.map(([a, b, cc]) => [a ? x1 : x0, b ? y1 : y0, cc ? z1 : z0]);
    [0, 1, 2, 0, 2, 3].forEach((i) => {
      const p = pts[i];
      buf.p.push(p[0], p[1], p[2]); buf.n.push(n[0], n[1], n[2]);
      const uv = n[0] ? [p[2], p[1]] : n[1] ? [p[0], p[2]] : [p[0], p[1]];
      buf.u.push(uv[0] / tile, uv[1] / tile);
      const ao = flat ? 1 : n[1] < 0 ? 0.68 : 0.8 + 0.2 * clamp01((p[1] - 0.2) / 2.2);
      buf.c.push(ao * c[0], ao * c[1], ao * c[2]);
    });
  });
}
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const push3 = (buf, v, shade) => { buf.p.push(...v.p); buf.n.push(...v.n); buf.u.push(...v.uv); buf.c.push(shade, shade, shade); };
const col = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

// append any BufferGeometry (cylinders etc.) with a matrix and a flat colour
function pushGeo(buf, geo, matrix, c) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(matrix);
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    buf.p.push(p.getX(i), p.getY(i), p.getZ(i)); buf.n.push(n.getX(i), n.getY(i), n.getZ(i));
    buf.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); buf.c.push(c[0], c[1], c[2]);
  }
  g.dispose();
}
// a flat-sided shape (side profile in z,y) extruded across the width: body panels of the car
function prism(buf, poly, hw, c, ox, oy, oz) {
  const n = poly.length; let cz = 0, cy = 0;
  poly.forEach(([z, y]) => { cz += z; cy += y; }); cz /= n; cy /= n;
  const v = (x, z, y, nr) => { buf.p.push(x + ox, y + oy, z + oz); buf.n.push(...nr); buf.u.push(0, 0); buf.c.push(c[0], c[1], c[2]); };
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    [1, -1].forEach((s) => {
      const nr = [s, 0, 0];
      v(s * hw, cz, cy, nr); v(s * hw, a[0], a[1], nr); v(s * hw, b[0], b[1], nr);
    });
    let dz = b[0] - a[0], dy = b[1] - a[1];
    let nz = dy, ny = -dz;
    if (nz * ((a[0] + b[0]) / 2 - cz) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nz = -nz; ny = -ny; }
    const nr = norm([0, ny, nz]);
    [[a, -hw], [b, -hw], [b, hw], [a, -hw], [b, hw], [a, hw]].forEach(([q, x]) => v(x, q[0], q[1], nr));
  }
}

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

// a few alpha-cut leaf cards, used only on desktop to fuzz the crown silhouette
function puffCards(buf, c, size, yaw, crown, y0, y1, tint) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  [{ r: [cs, 0, sn], u: [0, 1, 0] }, { r: [-sn, 0, cs], u: [0, 1, 0] }].forEach(({ r, u }) => {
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

/* soft foliage lumps: a low-poly icosphere, bumped by noise, with outward "crown" normals and a
   dark-underside -> sunlit-top vertex gradient. Looks like a real leafy mass, costs ~240 verts. */
const ICO = new THREE.IcosahedronGeometry(1, 1);
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function pushBlob(buf, c, sc, crown, y0, y1, tint, r) {
  const pos = ICO.attributes.position, seed = r() * 10;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i), uy = pos.getY(i), uz = pos.getZ(i);
    const d = 1 + 0.24 * (h3(ux * 2.3 + seed, uy * 2.3, uz * 2.3) - 0.5);
    const p = [c[0] + ux * d * sc[0], c[1] + uy * d * sc[1], c[2] + uz * d * sc[2]];
    const toC = norm([p[0] - crown[0], p[1] - crown[1] + 0.4, p[2] - crown[2]]);
    const nr = norm([ux * 0.6 + toC[0], uy * 0.6 + toC[1], uz * 0.6 + toC[2]]);
    const t = clamp01((p[1] - y0) / (y1 - y0));
    const shade = tint * (0.42 + 0.75 * t) * (0.86 + 0.28 * h3(ux * 5 + seed, uy * 5, uz * 5));
    buf.p.push(p[0], p[1], p[2]); buf.n.push(nr[0], nr[1], nr[2]); buf.u.push(0, 0);
    buf.c.push(0.17 * shade, 0.34 * shade, 0.07 * shade);
  }
}

function broadleafGeo(r, mobile) {
  const trunk = new Buf(), crownB = new Buf(), leaves = new Buf(), seg = mobile ? 6 : 8;
  tube(trunk, [[0, 0, 0], [0.15, 1.6, 0.05], [-0.1, 3.1, 0.1]], [0.32, 0.22, 0.15], seg, 0.4);
  for (let k = 0; k < (mobile ? 3 : 5); k++) {
    const a = k * 1.2566 + r() * 0.4, y = 2.3 + r() * 0.8, d = [Math.cos(a), 0, Math.sin(a)];
    const s = [0, y, 0.05], m = [s[0] + d[0] * 1.2, s[1] + 0.9, s[2] + d[2] * 1.2], e = [s[0] + d[0] * 2.2, s[1] + 1.7, s[2] + d[2] * 2.2];
    tube(trunk, [s, m, e], [0.12, 0.08, 0.04], 5, 0.5);
  }
  const crown = [0, 5.2, 0];
  pushBlob(crownB, [0, 5.4, 0], [2.4, 2.0, 2.4], crown, 2.8, 7.6, 1, r);
  pushBlob(crownB, [0.2, 6.7, 0], [1.5, 1.1, 1.5], crown, 2.8, 7.6, 1.05, r);
  const n = mobile ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.5, d = 1.6 + r() * 0.9;
    pushBlob(crownB, [Math.cos(a) * d, 4.6 + r() * 1.5, Math.sin(a) * d], [1.4 + r() * 0.5, 1.15 + r() * 0.4, 1.4 + r() * 0.5], crown, 2.8, 7.6, 0.85 + r() * 0.25, r);
  }
  if (!mobile) {
    for (let i = 0; i < 16; i++) {
      const o = inEllipsoid(r, 1, 1, 1), l = Math.hypot(o[0], o[1], o[2]) || 1;
      puffCards(leaves, [o[0] / l * 3.0, crown[1] + 0.2 + o[1] / l * 2.3, o[2] / l * 3.0], 1.4 + r() * 0.7, r() * 6.28, crown, 2.8, 7.6, 0.8 + r() * 0.3);
    }
  }
  return { trunk: toGeo(trunk), crown: toGeo(crownB), leaves: mobile ? null : toGeo(leaves) };
}
function slenderGeo(r) {
  const trunk = new Buf(), crownB = new Buf(), crown = [0, 4.8, 0];
  tube(trunk, [[0, 0, 0], [0, 1.2, 0]], [0.2, 0.14], 6, 0.4);
  pushBlob(crownB, [0, 3.2, 0], [1.0, 1.7, 1.0], crown, 0.9, 8.4, 0.95, r);
  pushBlob(crownB, [0, 5.3, 0], [0.9, 1.9, 0.9], crown, 0.9, 8.4, 1, r);
  pushBlob(crownB, [0, 7.3, 0], [0.55, 1.35, 0.55], crown, 0.9, 8.4, 1.05, r);
  return { trunk: toGeo(trunk), crown: toGeo(crownB) };
}
function shrubGeo(r) {
  const b = new Buf(), crown = [0, 0.3, 0];
  pushBlob(b, [0, 0.5, 0], [0.75, 0.55, 0.75], crown, 0, 1.1, 0.95, r);
  pushBlob(b, [0.55, 0.38, 0.2], [0.5, 0.4, 0.5], crown, 0, 1.1, 0.9, r);
  pushBlob(b, [-0.5, 0.4, -0.15], [0.5, 0.42, 0.5], crown, 0, 1.1, 1.0, r);
  return toGeo(b);
}
function palmGeo(r, mobile) {
  const trunk = new Buf(), fr = new Buf(), H = 8.6, lean = (r() - 0.5) * 2.4, n = 9, pts = [], rad = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1); pts.push([lean * t * t * 1.4, H * t, lean * 0.3 * t * t]); rad.push(0.3 - 0.12 * t + (i === 0 ? 0.1 : 0)); }
  tube(trunk, pts, rad, mobile ? 6 : 8, 0.45);
  const top = pts[n - 1], count = mobile ? 10 : 15, segs = mobile ? 4 : 6;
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
   FURNITURE — low-poly boxes with vertex colours, merged into ONE mesh
   (the 'furniture' part). Pieces are defined in local space and dropped
   in with put(); rot turns them in 90 degree steps (local +z -> +z,+x,-z,-x).
================================================================== */
const PAL = {
  fabric: col('#8d9096'), fabricD: col('#5d6167'), cushion: col('#bdb7ab'),
  wood: col('#a97b4c'), woodD: col('#5f4129'), dark: col('#25282d'),
  white: col('#ede9e2'), bed1: col('#e9e5dd'), blanket: col('#6f8fa6'), throw: col('#c8663a'),
  stone: col('#3b3e44'), green: col('#4d7a36'), green2: col('#6b9a49'), pot: col('#a8633f'),
  brass: col('#c29b57'), rug: col('#d2c9b9'), rug2: col('#7f9097'),
  book1: col('#b34a3a'), book2: col('#3f6a8a'), book3: col('#d9b25a'),
};
const WARM = [1.0, 0.74, 0.4];

const xf = (lx, lz, r) => (r === 0 ? [lx, lz] : r === 1 ? [lz, -lx] : r === 2 ? [-lx, -lz] : [-lz, lx]);
function put(buf, cx, cy, cz, rot, boxes, flat = false) {
  boxes.forEach(([x0, y0, z0, x1, y1, z1, c]) => {
    const a = xf(x0, z0, rot), b = xf(x1, z1, rot);
    pushBox(buf, [cx + Math.min(a[0], b[0]), cy + y0, cz + Math.min(a[1], b[1]), cx + Math.max(a[0], b[0]), cy + y1, cz + Math.max(a[1], b[1])], 2, c, flat);
  });
}

const sofa = (w = 2.4) => {
  const h = w / 2, out = [
    [-h, 0, -0.35, h, 0.06, 0.35, PAL.dark],
    [-h, 0.06, -0.45, h, 0.42, 0.45, PAL.fabric],
    [-h, 0.42, -0.45, h, 0.95, -0.2, PAL.fabric],
    [-h, 0.42, -0.2, -h + 0.2, 0.72, 0.45, PAL.fabricD],
    [h - 0.2, 0.42, -0.2, h, 0.72, 0.45, PAL.fabricD],
    [-h + 0.2, 0.42, -0.2, 0, 0.56, 0.45, PAL.cushion],
    [0, 0.42, -0.2, h - 0.2, 0.56, 0.45, PAL.cushion],
  ];
  if (w > 1.5) out.push([-h + 0.25, 0.56, -0.2, -h + 0.65, 0.88, -0.02, PAL.blanket], [h - 0.65, 0.56, -0.2, h - 0.25, 0.88, -0.02, PAL.throw]);
  return out;
};
const coffee = () => [[-0.5, 0.05, -0.28, 0.5, 0.36, 0.28, PAL.dark], [-0.65, 0.36, -0.38, 0.65, 0.42, 0.38, PAL.wood], [-0.2, 0.42, -0.1, 0.1, 0.5, 0.12, PAL.green2]];
const rug = (hw, hd, c) => [[-hw, 0, -hd, hw, 0.02, hd, c]];
const bed = (w = 2.0) => [
  [-w / 2, 0.08, -1.1, w / 2, 0.38, 1.1, PAL.wood],
  [-w / 2 + 0.04, 0.38, -1.05, w / 2 - 0.04, 0.68, 1.05, PAL.bed1],
  [-w / 2 - 0.05, 0.08, -1.2, w / 2 + 0.05, 1.15, -1.1, PAL.fabricD],
  [-w / 2 + 0.12, 0.68, -0.95, -0.08, 0.8, -0.5, PAL.white],
  [0.08, 0.68, -0.95, w / 2 - 0.12, 0.8, -0.5, PAL.white],
  [-w / 2 + 0.04, 0.68, 0.0, w / 2 - 0.04, 0.74, 1.06, PAL.blanket],
  [-w / 2 + 0.04, 0.74, 0.55, w / 2 - 0.04, 0.76, 0.85, PAL.throw],
];
const nightstand = () => [[-0.25, 0, -0.2, 0.25, 0.5, 0.2, PAL.wood], [-0.05, 0.5, -0.05, 0.05, 0.6, 0.05, PAL.brass], [-0.12, 0.6, -0.12, 0.12, 0.78, 0.12, PAL.bed1]];
const wardrobe = (w = 2.0) => [[-w / 2, 0, -0.3, w / 2, 2.35, 0.3, PAL.woodD], [-0.08, 1.0, 0.3, -0.04, 1.3, 0.33, PAL.brass], [0.04, 1.0, 0.3, 0.08, 1.3, 0.33, PAL.brass]];
const desk = () => [
  [-0.7, 0.72, -0.35, 0.7, 0.76, 0.35, PAL.wood], [-0.68, 0, -0.33, -0.62, 0.72, 0.33, PAL.dark], [0.62, 0, -0.33, 0.68, 0.72, 0.33, PAL.dark],
  [-0.03, 0.76, -0.2, 0.03, 0.95, -0.14, PAL.dark], [-0.38, 0.95, -0.2, 0.38, 1.3, -0.15, PAL.dark],
];
const chair = () => [
  [-0.2, 0, -0.2, 0.2, 0.04, 0.2, PAL.dark], [-0.04, 0.04, -0.04, 0.04, 0.42, 0.04, PAL.dark],
  [-0.21, 0.42, -0.21, 0.21, 0.48, 0.21, PAL.fabric], [-0.21, 0.48, -0.23, 0.21, 0.95, -0.17, PAL.fabric],
];
const dining = () => [[-1.1, 0.72, -0.45, 1.1, 0.77, 0.45, PAL.wood], [-0.95, 0, -0.35, -0.85, 0.72, 0.35, PAL.dark], [0.85, 0, -0.35, 0.95, 0.72, 0.35, PAL.dark], [-0.15, 0.77, -0.08, 0.15, 0.95, 0.08, PAL.green]];
const island = () => [[-1.4, 0, -0.4, 1.4, 0.92, 0.4, PAL.white], [-1.46, 0.92, -0.46, 1.46, 0.97, 0.46, PAL.stone]];
const stool = () => [[-0.17, 0, -0.17, 0.17, 0.03, 0.17, PAL.dark], [-0.03, 0.03, -0.03, 0.03, 0.6, 0.03, PAL.dark], [-0.18, 0.6, -0.18, 0.18, 0.66, 0.18, PAL.wood]];
const plant = () => [[-0.2, 0, -0.2, 0.2, 0.4, 0.2, PAL.pot], [-0.3, 0.4, -0.3, 0.3, 1.0, 0.3, PAL.green], [-0.2, 1.0, -0.2, 0.2, 1.35, 0.2, PAL.green2]];
const shelf = (w = 1.8) => {
  const h = w / 2, out = [[-h, 0, -0.17, h, 2.0, -0.12, PAL.woodD], [-h, 0, -0.17, -h + 0.04, 2.0, 0.17, PAL.woodD], [h - 0.04, 0, -0.17, h, 2.0, 0.17, PAL.woodD]];
  [0, 0.5, 1.0, 1.5, 1.96].forEach((y) => out.push([-h, y, -0.17, h, y + 0.04, 0.17, PAL.woodD]));
  [[-h + 0.2, 0.54, PAL.book1], [-h + 0.55, 1.04, PAL.book2], [h - 0.6, 1.54, PAL.book3], [h - 0.35, 0.54, PAL.book2]].forEach(([x, y, c]) => out.push([x, y, -0.1, x + 0.3, y + 0.36, 0.1, c]));
  return out;
};
const lounger = () => [[-0.35, 0.1, -0.95, 0.35, 0.3, 0.8, PAL.white], [-0.35, 0.3, -0.95, 0.35, 0.72, -0.72, PAL.white], [-0.32, 0, -0.9, -0.26, 0.1, -0.84, PAL.dark], [0.26, 0, 0.74, 0.32, 0.1, 0.8, PAL.dark]];
const sideTable = () => [[-0.28, 0, -0.28, 0.28, 0.48, 0.28, PAL.wood]];
const lampBase = () => [[-0.15, 0, -0.15, 0.15, 0.03, 0.15, PAL.dark], [-0.02, 0.03, -0.02, 0.02, 1.5, 0.02, PAL.dark]];
const lampShade = () => [[-0.2, 1.5, -0.2, 0.2, 1.8, 0.2, WARM]];
const pendantBody = (top, y) => [[-0.01, y, -0.01, 0.01, top, 0.01, PAL.dark], [-0.3, y - 0.28, -0.3, 0.3, y, 0.3, PAL.brass]];
const pendantGlow = (y) => [[-0.26, y - 0.31, -0.26, 0.26, y - 0.28, 0.26, WARM]];

function buildInterior() {
  const furn = new Buf(), glow = new Buf();
  const g = 0.47, f1 = 5.02, f2 = 9.02, rf = 12.62;
  const P = (x, y, z, rot, boxes) => put(furn, x, y, z, rot, boxes);
  const lamp = (x, y, z) => { P(x, y, z, 0, lampBase()); put(glow, x, y, z, 0, lampShade(), true); };
  const pend = (x, z, top, y) => { P(x, 0, z, 0, pendantBody(top, y)); put(glow, x, 0, z, 0, pendantGlow(y), true); };

  /* ground floor: bedroom + study (left wing) */
  P(-9, g, -4.0, 0, bed(1.8)); P(-10.35, g, -4.95, 0, nightstand()); P(-7.65, g, -4.95, 0, nightstand());
  P(-9, g, -3.3, 0, rug(1.6, 1.3, PAL.rug2));
  P(-11.4, g, 5.4, 1, wardrobe(2.0));
  P(-8.6, g, 5.8, 2, desk()); P(-8.6, g, 4.95, 0, chair());
  lamp(-6.7, g, 5.9); P(-6.8, g, -5.2, 0, plant());

  /* ground floor: atrium lounge */
  P(-0.7, g, -3.4, 0, rug(1.7, 1.3, PAL.rug)); P(-0.7, g, -4.9, 0, sofa(2.4)); P(-0.7, g, -3.2, 0, coffee());
  P(-2.3, g, -3.2, 1, sofa(1.0)); P(1.1, g, 6.1, 0, plant()); P(-2.8, g, 6.1, 0, plant());
  pend(-0.9, 2.4, 8.6, 6.4); pend(-0.2, 3.7, 8.6, 5.4); pend(-1.6, 4.9, 8.6, 7.0);

  /* ground floor: living, dining, kitchen (right wing) */
  P(6.8, g, -2.6, 0, rug(2.2, 1.6, PAL.rug)); P(6.8, g, -4.9, 0, sofa(2.8)); P(6.8, g, -2.9, 0, coffee());
  P(4.1, g, -2.8, 1, sofa(1.0)); P(9.5, g, -2.8, 3, sofa(1.0)); P(4.4, g, -5.45, 0, shelf(1.8)); lamp(2.4, g, -5.2);
  P(6.8, g, 2.7, 0, dining());
  [6.3, 7.3].forEach((x) => { P(x, g, 1.95, 0, chair()); P(x, g, 3.45, 2, chair()); });
  pend(6.8, 2.7, 4.6, 3.2);
  P(10.4, g, 1.2, 1, island()); P(9.4, g, 0.4, 0, stool()); P(9.4, g, 1.9, 0, stool()); pend(10.4, 1.2, 4.6, 3.3);
  P(11.2, g, 5.9, 0, plant()); P(3.0, g, 5.9, 0, plant());

  /* first floor: master bedroom, mezzanine, loggia lounge */
  P(-9, f1, -3.9, 0, bed(2.0)); P(-10.55, f1, -4.9, 0, nightstand()); P(-7.45, f1, -4.9, 0, nightstand());
  P(-9, f1, -3.3, 0, rug(1.7, 1.3, PAL.rug2)); P(-6.45, f1, 5.3, 3, wardrobe(2.0));
  P(-9.8, f1, 5.5, 2, sofa(1.0)); lamp(-7.2, f1, 5.9); P(-11.2, f1, -5.2, 0, plant());
  P(-4.8, f1, -2.1, 0, sofa(1.0)); P(-5.5, f1, -5.3, 0, plant()); P(0.7, f1, -1.7, 0, plant());
  P(7.0, f1, -2.9, 0, rug(2.2, 1.5, PAL.rug2)); P(7.0, f1, -4.9, 0, sofa(3.0)); P(7.0, f1, -2.9, 0, coffee());
  P(4.4, f1, -2.8, 1, sofa(1.0)); P(9.6, f1, -2.8, 3, sofa(1.0));
  P(3.2, f1, 6.2, 0, plant()); P(11.3, f1, 6.2, 0, plant()); lamp(2.6, f1, -5.2); pend(7.0, -2.9, 8.6, 6.6);

  /* second floor: study landing + suite + sitting corner, terrace sunbeds */
  P(-1.5, f2, 5.8, 2, desk()); P(-1.5, f2, 4.95, 0, chair()); P(-3.3, f2, 5.9, 0, plant());
  P(8.0, f2, -4.0, 0, bed(2.2)); P(6.5, f2, -4.95, 0, nightstand()); P(9.5, f2, -4.95, 0, nightstand());
  P(8.0, f2, -3.2, 0, rug(2.0, 1.4, PAL.rug));
  P(7.2, f2, 4.5, 0, rug(1.5, 1.2, PAL.rug2)); P(7.2, f2, 4.5, 0, coffee());
  P(7.2, f2, 5.6, 2, sofa(1.0)); P(7.2, f2, 3.4, 0, sofa(1.0));
  P(11.2, f2, 5.9, 0, plant()); P(2.5, f2, -5.2, 0, plant()); pend(8.0, -3.0, 12.2, 10.6);
  P(-10.2, f2, 2.6, 0, lounger()); P(-8.8, f2, 2.6, 0, lounger()); P(-9.5, f2, 1.0, 0, sideTable()); P(-11.3, f2, 5.2, 0, plant());

  /* roof pavilion lounge */
  P(3.5, rf, -2.0, 0, sofa(2.4)); P(3.5, rf, 0.1, 0, coffee()); P(6.0, rf, -2.2, 0, plant());

  return { furn, glow };
}

/* ==================================================================
   LANDSCAPE: lawn, driveway, paving, pool, trees, vehicles, lighting
================================================================== */
function buildVehicles(veh, glow) {
  const CX = 15.6, CZ = 0.9, Y = 0.14;
  const BODY = col('#2f5ea8'), GLASS = col('#10161d'), TIRE = col('#121314'), RIM = col('#b9bdc3');
  const RED = [1.0, 0.1, 0.08], HEAD = [1.0, 0.95, 0.85];
  // car body panels (side profile in z,y), nose pointing out to +z
  prism(veh, [[2.36, 0.3], [2.38, 0.55], [2.28, 0.76], [1.35, 0.94], [-1.85, 0.94], [-2.33, 0.9], [-2.38, 0.55], [-2.32, 0.3]], 0.95, BODY, CX, Y, CZ);
  prism(veh, [[1.35, 0.94], [0.55, 1.42], [-0.95, 1.42], [-1.85, 0.94]], 0.86, GLASS, CX, Y, CZ);
  pushBox(veh, [CX - 0.84, Y + 1.4, CZ - 0.95, CX + 0.84, Y + 1.45, CZ + 0.55], 1, BODY, true);
  [-1, 1].forEach((s) => pushBox(veh, [CX + (s > 0 ? 0.93 : -1.08), Y + 0.98, CZ + 0.85, CX + (s > 0 ? 1.08 : -0.93), Y + 1.08, CZ + 1.05], 1, BODY, true));
  const tire = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14), rim = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
  const rotX = new THREE.Matrix4().makeRotationZ(Math.PI / 2);
  [-1, 1].forEach((sx) => [1.42, -1.42].forEach((z) => {
    const m = new THREE.Matrix4().makeTranslation(CX + sx * 0.86, Y + 0.34, CZ + z).multiply(rotX);
    pushGeo(veh, tire, m, TIRE); pushGeo(veh, rim, m, RIM);
  }));
  // lights
  [-1, 1].forEach((s) => pushBox(glow, [CX + (s > 0 ? 0.3 : -0.78), Y + 0.62, CZ + 2.3, CX + (s > 0 ? 0.78 : -0.3), Y + 0.7, CZ + 2.42], 1, HEAD, true));
  pushBox(glow, [CX - 0.88, Y + 0.7, CZ - 2.42, CX + 0.88, Y + 0.76, CZ - 2.34], 1, RED, true);

  // motorbike, parked beside the car
  const bx = 20.2, bz = 1.0, DARK = col('#1b1d20'), TANK = col('#c23a2b'), METAL = col('#8d9299');
  const wheel = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 14), hub = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10);
  [0.7, -0.7].forEach((z) => {
    const m = new THREE.Matrix4().makeTranslation(bx, Y + 0.31, bz + z).multiply(rotX);
    pushGeo(veh, wheel, m, TIRE); pushGeo(veh, hub, m, RIM);
  });
  [
    [-0.09, 0.4, -0.55, 0.09, 0.58, 0.55, DARK], [-0.17, 0.3, -0.25, 0.17, 0.58, 0.25, METAL],
    [-0.19, 0.62, -0.15, 0.19, 0.95, 0.42, TANK], [-0.14, 0.72, -0.7, 0.14, 0.82, -0.12, DARK],
    [-0.11, 0.8, -0.88, 0.11, 0.92, -0.5, TANK], [-0.03, 0.3, 0.6, 0.03, 1.02, 0.7, METAL],
    [-0.4, 1.0, 0.62, 0.4, 1.05, 0.68, DARK], [-0.03, 0.3, -0.78, 0.03, 0.55, -0.62, METAL],
  ].forEach(([x0, y0, z0, x1, y1, z1, c]) => pushBox(veh, [bx + x0, Y + y0, bz + z0, bx + x1, Y + y1, bz + z1], 1, c, true));
  pushBox(glow, [bx - 0.1, Y + 0.88, bz + 0.7, bx + 0.1, Y + 0.98, bz + 0.76], 1, HEAD, true);
  pushBox(glow, [bx - 0.08, Y + 0.84, bz - 0.92, bx + 0.08, Y + 0.88, bz - 0.88], 1, RED, true);
}

function buildLandscape(mobile, interiorGlow) {
  const group = new THREE.Group(), mats = [], r = rng(77);
  const mk = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, transparent: true, envMapIntensity: 0.35, ...o }); m.userData.rest = true; mats.push(m); return m; };
  const cut = (m, v) => { m.alphaTest = v; m.userData.cut = v; return m; };
  const LS = mobile ? 192 : 256;

  // lawn: big disc that fades to nothing at the edge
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
    const lawn = mk({ map: texGrass(512), vertexColors: true, roughness: 1, envMapIntensity: 0.15 });
    lawn.userData.rest = false; // its edge fades out through vertex alpha, so it stays transparent
    group.add(new THREE.Mesh(toGeo(b), lawn));
  }

  // hard landscape: merged boxes per material
  const hard = (boxes, tile, material) => { const b = new Buf(); boxes.forEach((bx) => pushBox(b, bx, tile)); group.add(new THREE.Mesh(toGeo(b), material)); };
  const paving = [[-6.5, 0, 10.2, 4.5, 0.08, 13.5], [13.4, 0, 7.4, 21.8, 0.05, 34]]; // entrance landing + driveway
  for (let z = 13.7; z < 58; z += mobile ? 2.4 : 1.3) paving.push([-2.2, 0, z, 0.4, 0.06, z + (mobile ? 2.2 : 1.15)]);
  hard(paving, 2.4, mk({ map: texPaving(256), roughness: 0.8 }));
  hard([
    [-3.1, 0, 13.5, -2.8, 0.45, 30], [0.9, 0, 17, 1.2, 0.45, 30],
    [3.0, 0, 10.8, 11.2, 0.14, 11.0], [3.0, 0, 16.0, 11.2, 0.14, 16.2], [3.0, 0, 10.8, 3.2, 0.14, 16.2], [11.0, 0, 10.8, 11.2, 0.14, 16.2],
    [4, 0, 16.8, 7.2, 0.45, 17.3], [-6.2, 0, 11.4, -4.4, 0.45, 11.9],
  ], 2.4, mk({ map: texTravertine(256), roughness: 0.75 }));
  hard([[-7, 0, 13.5, -3.1, 0.9, 30], [1.2, 0, 17.4, 4.4, 0.9, 30]], 1.4, mk({ map: texGrass(256), color: '#8aa56a', roughness: 1 }));
  hard([[3.2, 0, 11, 11, 0.04, 16]], 4, mk({ color: '#3f6d80', roughness: 0.04, metalness: 0.55, envMapIntensity: 1.3 }));

  // matte props: parking lines, charger, bollards, pool loungers (one mesh)
  const props = new Buf(), glow = new Buf();
  Object.keys(interiorGlow).forEach((k) => { if (Array.isArray(interiorGlow[k])) interiorGlow[k].forEach((v, i) => glow[k].push(v)); });
  const LINE = col('#ecece6');
  [[14.2, -2.4, 14.26, 4.0], [17.0, -2.4, 17.06, 4.0], [14.2, -2.4, 17.06, -2.34], [19.3, -1.6, 19.36, 3.4], [21.1, -1.6, 21.16, 3.4], [19.3, -1.6, 21.16, -1.54]]
    .forEach(([x0, z0, x1, z1]) => pushBox(props, [x0, 0.14, z0, x1, 0.152, z1], 2, LINE, true));
  pushBox(props, [15.45, 1.0, -4.75, 15.75, 1.6, -4.62], 1, col('#f1f1ee'));
  pushBox(glow, [15.55, 1.35, -4.62, 15.65, 1.45, -4.6], 1, [0.2, 1.0, 0.5], true);
  [15, 19, 23, 27].forEach((z) => [-2.5, 0.65].forEach((x) => {
    pushBox(props, [x - 0.08, 0, z - 0.08, x + 0.08, 0.5, z + 0.08], 1, col('#2b2e33'));
    pushBox(glow, [x - 0.1, 0.5, z - 0.1, x + 0.1, 0.58, z + 0.1], 1, WARM, true);
  }));
  put(props, 8.4, 0.14, 17.9, 0, lounger()); put(props, 9.6, 0.14, 17.9, 0, lounger());
  group.add(new THREE.Mesh(toGeo(props), mk({ vertexColors: true, roughness: 0.8 })));

  // vehicles (glossy)
  const veh = new Buf();
  buildVehicles(veh, glow);
  group.add(new THREE.Mesh(toGeo(veh), mk({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.28, metalness: 0.5, envMapIntensity: 1.4 })));

  // LED strips (unlit, always bright): carport, canopy, roof edge, blade walls
  [
    [12.2, 3.48, 7.3, 22.8, 3.55, 7.4], [12.2, 3.48, -4.7, 22.6, 3.55, -4.62], [-3.5, 3.5, 10.05, 1.7, 3.55, 10.15],
    [-4.6, 12.16, 7.55, 12.7, 12.2, 7.65], [12.55, 12.16, -6.6, 12.65, 12.2, 7.6],
    [1.46, 0.6, 7.1, 1.5, 8.4, 8.0], [-6.0, 0.6, 7.1, -5.96, 8.4, 8.0],
  ].forEach((b) => pushBox(glow, b, 1, WARM, true));
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false });
  mats.push(glowMat); // (unlit glow: not 'rest', stays transparent)
  group.add(new THREE.Mesh(toGeo(glow), glowMat));

  // plants
  const leafMat = cut(mk({ map: texLeaves(LS), vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), 0.45);
  const frondMat = cut(mk({ map: texFrond(), vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), 0.4);
  const barkMat = mk({ map: texBark(128, false), vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  const palmBarkMat = mk({ map: texBark(128, true), vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  const bladeMat = mk({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  const crownMat = mk({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 });

  const dummy = new THREE.Object3D(), col2 = new THREE.Color();
  const instanced = (geo, material, list, tint) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach(([x, z, s, y = 0], i) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, r() * 6.283, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      if (tint) m.setColorAt(i, col2.setHSL(tint[0] + r() * 0.05, tint[1], tint[2] + r() * 0.18));
    });
    m.frustumCulled = false;
    group.add(m);
    return m;
  };
  const half = (a) => (mobile ? a.filter((_, i) => i % 2 === 0) : a);
  // few trees, kept well clear of the house, carport and driveway
  const B = half([[-21, -6, 1.25], [-18, -17, 1.05], [-8, -21, 1.2], [6, -22, 1.15], [20, -17, 1.2], [28, -6, 1.2], [-25, 12, 1.1], [27, 26, 1.05]]);
  const P = half([[-15.5, 13, 1.0], [26, 12, 1.0], [-14, 26, 1.05]]);
  const C = [[-8.5, 19, 1.0], [-8.5, 24, 1.1], [5.8, 22, 1.0], [5.8, 27, 1.05]];

  const bg = broadleafGeo(r, mobile), sg = slenderGeo(r), pg = palmGeo(r, mobile);
  instanced(bg.trunk, barkMat, B); instanced(bg.crown, crownMat, B, [0.24, 0.25, 0.7]);
  if (bg.leaves) instanced(bg.leaves, leafMat, B, [0.22, 0.2, 0.7]);
  instanced(sg.trunk, barkMat, C); instanced(sg.crown, crownMat, C, [0.26, 0.25, 0.66]);
  instanced(pg.trunk, palmBarkMat, P); instanced(pg.leaves, frondMat, P, [0.2, 0.12, 0.78]);

  instanced(shrubGeo(r), crownMat, [[-11.2, 8.1, 1], [-9.4, 8.3, 1.2], [-7.6, 8.1, 1], [4.2, 8.1, 1], [5.9, 8.3, 1.2], [7.8, 8.1, 1], [9.6, 8.3, 1.1], [11.2, 8.1, 1]], [0.25, 0.25, 0.68]);

  const tufts = [];
  for (let i = 0; i < (mobile ? 40 : 100); i++) {
    const side = r() < 0.5 ? -1 : 1;
    tufts.push([side * (3.4 + r() * 1.2) - (side < 0 ? 0 : -0.1), 13.8 + r() * 28, 0.8 + r() * 0.7]);
  }
  instanced(tuftGeo(r), bladeMat, tufts);

  // soft fake shadows + light pools
  const flat = new Buf();
  const q = [[-0.5, 0.5, 0, 0], [0.5, 0.5, 1, 0], [0.5, -0.5, 1, 1], [-0.5, -0.5, 0, 1]];
  [0, 1, 2, 0, 2, 3].forEach((i) => { flat.p.push(q[i][0], 0, q[i][1]); flat.n.push(0, 1, 0); flat.u.push(q[i][2], q[i][3]); });
  const flatGeo = toGeo(flat);
  const shade = (tex, opacity) => { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -2 }); mats.push(m); return m; };
  const blobs = new THREE.InstancedMesh(flatGeo, shade(texBlob(), 0.7), B.length + P.length + C.length);
  [...B.map((t) => [...t, 7.5]), ...P.map((t) => [...t, 6]), ...C.map((t) => [...t, 4.2])].forEach(([x, z, s, d], i) => {
    dummy.position.set(x - 1.2 * s, 0.012, z - 1.3 * s); dummy.rotation.set(0, 0, 0); dummy.scale.set(d * s, 1, d * s); dummy.updateMatrix(); blobs.setMatrixAt(i, dummy.matrix);
  });
  blobs.frustumCulled = false; group.add(blobs);
  const plane = (mat, x0, x1, z0, z1, y) => {
    const m = new THREE.Mesh(flatGeo, mat);
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.scale.set(x1 - x0, 1, z1 - z0); group.add(m);
  };
  plane(shade(texSoftRect(0.2, 22), 0.55), -22, 6, -16, 0, 0.013);
  plane(shade(texSoftRect(0.18, 16), 0.4), -17, 17, -10, 12, 0.014);
  // glowing light pools (additive): in front of the atrium, under the car, over the pool
  const glowPlane = (tex, x0, x1, z0, z1, y) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.push(m); plane(m, x0, x1, z0, z1, y);
  };
  const warm = texGlow(255, 190, 110, 0.5), cyan = texGlow(70, 200, 230, 0.55), cool = texGlow(160, 190, 255, 0.35);
  glowPlane(warm, -7.6, 3.6, 6.2, 11.4, 0.48);
  glowPlane(texGlow(255, 190, 110, 0.3), -8, 4, 9.5, 16, 0.03);
  glowPlane(cool, 12.2, 23, -4.5, 7.6, 0.16);
  glowPlane(cyan, 2.6, 11.6, 10.6, 16.4, 0.07);

  return { landscape: group, materials: mats };
}

/* ==================================================================
   PUBLIC: the same shape ExplorerScene already expects
   { parts, landscape, landscapeMaterials, maps }
================================================================== */
export function buildHouse({ mobile = false } = {}) {
  const S = 512; // sharp surfaces on phones too (mipmapped, only ~1MB each)
  const tiles = { foundation: 2.5, walls: 3, floor: 2.4, roof: 2, stairs: 1.2, glass: 3, frames: 3 };
  const lay = layoutBuilding(mobile);
  const { furn, glow } = buildInterior();
  const parts = {};
  // furniture sits before the glass so the glass tints it when seen from outside
  ['foundation', 'walls', 'floor', 'roof', 'stairs', 'furniture', 'glass', 'frames'].forEach((key) => {
    let b;
    if (key === 'furniture') b = furn;
    else { b = new Buf(); lay[key].forEach((bx) => pushBox(b, bx, tiles[key])); }
    parts[key] = [new THREE.Mesh(toGeo(b), new THREE.MeshStandardMaterial())];
  });
  const maps = { foundation: texConcrete(S), walls: texTravertine(S), floor: texMarble(S), roof: texPavers(S), stairs: texOak(S) };
  const { landscape, materials } = buildLandscape(mobile, glow);
  return { parts, landscape, landscapeMaterials: materials, maps };
}