import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Structural frame (columns + beams) and door leaves for the villa.
 * ExplorerScene adds these parts itself when the building doesn't already provide them,
 * so house.js does not need to change. Levels and openings follow house.js (metres, +z = front).
 */
const G = 0.45, H1 = 4.6, T1 = 5.0, H2 = 8.6, T2 = 9.0, H3 = 12.2, FZ = 7.0, WT = 0.3;

const mesh = (list) => {
  const m = new THREE.Mesh(mergeGeometries(list));
  list.forEach((g) => g.dispose());
  return m;
};
const boxTo = (list) => (x0, x1, y0, y1, z0, z1) => {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  list.push(g);
};

export function buildStructure() {
  // column grid: kept clear of the atrium void (x -6..1.5, z -1..7) and both stair flights
  const XS = [-11.8, -6.2, 1.7, 6.8, 11.8], ZS = [-5.8, 0.5, 6.8];

  /* ---------------- columns ---------------- */
  const cols = [], col = boxTo(cols), C = 0.2;
  const post = (x, z, y0, y1) => col(x - C, x + C, y0, y1, z - C, z + C);
  XS.forEach((x) => ZS.forEach((z) => {
    post(x, z, -0.5, T1);                                    // raft -> first-floor slab
    post(x, z, T1, x > -4.5 ? T2 : H2);                      // first floor (terrace slab sits at H2 on the left)
  }));
  [-3.8, 1.7, 6.8, 11.8].forEach((x) => ZS.forEach((z) => post(x, z, T2, H3)));   // second floor

  /* ---------------- beams (under every slab, on the column grid) ---------------- */
  const bms = [], beam = boxTo(bms), W = 0.15, D = 0.5;
  const along = (y, x0, x1, z) => beam(x0, x1, y - D, y, z - W, z + W);
  const across = (y, x, z0, z1) => beam(x - W, x + W, y - D, y, z0, z1);
  // first-floor slab: the atrium void interrupts the middle and front beams
  ZS.forEach((z) => (z === -5.8 ? along(H1, -12, 12, z) : (along(H1, -12, -6.2, z), along(H1, 1.7, 12, z))));
  XS.forEach((x) => across(H1, x, -6, 7));
  // second-floor slab and terrace slab
  ZS.forEach((z) => along(H2, -12, 12, z));
  XS.forEach((x) => across(H2, x, -6, 7));
  // main roof slab
  ZS.forEach((z) => along(H3, -4.8, 12.8, z));
  [-3.8, 1.7, 6.8, 11.8].forEach((x) => across(H3, x, -6.8, 7.8));

  /* ---------------- doors ---------------- */
  const drs = [], door = boxTo(drs);
  // glass door leaves: slim frames (the glass part stays visible through them)
  const leaves = (axis, a, b, y0, y1, t, n, off = 0.07) => {
    const w = (b - a) / n, f = 0.09, d = 0.05;
    const at = (u0, u1, v0, v1, tz) => (axis === 'x' ? door(u0, u1, v0, v1, tz - d, tz + d) : door(tz - d, tz + d, v0, v1, u0, u1));
    for (let i = 0; i < n; i++) {
      const u0 = a + w * i, u1 = u0 + w, tz = t + (i % 2 ? off : -off);
      at(u0, u0 + f, y0, y1, tz); at(u1 - f, u1, y0, y1, tz);
      at(u0, u1, y0, y0 + f, tz); at(u0, u1, y1 - f, y1, tz);
    }
  };
  const ac = FZ - WT / 2;
  leaves('x', -2.2, 0.3, G, G + 2.8, ac, 2, 0);                 // atrium entrance, double doors
  [[-1.2, -1.1], [-0.84, -0.74]].forEach(([a, b]) => door(a, b, G + 0.9, G + 2.1, ac + 0.1, ac + 0.2)); // pull handles
  leaves('x', 3, 11, G + 0.1, G + 3.6, FZ - WT / 2, 4);          // ground floor, front sliding doors
  leaves('z', -4.5, 5.5, G, H1 - 0.2, 12 - WT / 2, 4);           // ground floor, side sliding doors to the carport
  leaves('z', -4.8, 5.0, T1 + 0.2, H2 - 0.3, 2 - WT / 2, 4);     // first floor, loggia doors
  leaves('z', -4.5, 5.5, T2 + 0.2, H3 - 0.2, -4 + WT / 2, 4);    // second floor, terrace doors

  return { columns: mesh(cols), beams: mesh(bms), doors: mesh(drs) };
}