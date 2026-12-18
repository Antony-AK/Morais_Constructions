import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gsap, reducedMotion } from '../lib/gsap';
import { EXTERIOR, approachPath, buildExterior, exteriorBlocked } from '../data/buildexterior';

/* ================= PLAN (metres, +x east, +z south) ================= */
// PLAN-START
const XS = [-18, -6.5, 6.5, 18];
const ZS = [-15.5, -5.5, 5.5, 15.5];
const EYE = 1.6;
const WALL_T = 0.4;
const DOOR_H = 3.2;
const RADIUS = 0.45;

// col, row in the 3x3 grid. The north-west cell is the garden court.
const ROOMS = [
  { name: 'Entrance Hall', col: 1, row: 2, h: 4.6, pos: [0, 14.2], look: [0, 0] },
  { name: 'Timber Gallery', col: 0, row: 2, h: 3.6, pos: [-10.8, 11.4], look: [-17.8, 9.4] },
  { name: 'Court Room', col: 0, row: 1, h: 4.4, pos: [-10.6, 1.5], look: [-17.8, -0.4] },
  { name: 'Model Atrium', col: 1, row: 1, h: 8, pos: [-3.6, -1.9], look: [6.3, 0.2] },
  { name: 'Material Library', col: 1, row: 0, h: 4.2, pos: [0, -8.1], look: [0, -15.3] },
  { name: 'Tall Gallery', col: 2, row: 0, h: 6, pos: [9.2, -7.5], look: [12.6, -14.6] },
  { name: 'Feature Wall', col: 2, row: 1, h: 5.2, pos: [8, 0.6], look: [17.8, 0] },
  { name: 'Final Gallery', col: 2, row: 2, h: 4.4, pos: [9.4, 8.8], look: [17.8, 10.8] },
];

// Interior walls: axis 'x' = wall at x=at running north-south.
const EDGES = [
  { axis: 'x', at: -6.5, from: -15.5, to: -5.5, glass: true },
  { axis: 'x', at: -6.5, from: -5.5, to: 5.5, door: 3.2 },
  { axis: 'x', at: -6.5, from: 5.5, to: 15.5, door: 3.2 },
  { axis: 'x', at: 6.5, from: -15.5, to: -5.5, door: 3.2 },
  { axis: 'x', at: 6.5, from: -5.5, to: 5.5 },
  { axis: 'x', at: 6.5, from: 5.5, to: 15.5, door: 3.2 },
  { axis: 'z', at: -5.5, from: -18, to: -6.5, glass: true },
  { axis: 'z', at: -5.5, from: -6.5, to: 6.5, door: 3.2 },
  { axis: 'z', at: -5.5, from: 6.5, to: 18, door: 3.2 },
  { axis: 'z', at: 5.5, from: -18, to: -6.5, door: 3.2 },
  { axis: 'z', at: 5.5, from: -6.5, to: 6.5, door: 4.8 },
  { axis: 'z', at: 5.5, from: 6.5, to: 18, door: 3.2 },
  { axis: 'z', at: -15.5, from: -18, to: 18 },
  { axis: 'z', at: 15.5, from: -18, to: 18, portal: 3.6 },
  { axis: 'x', at: -18, from: -15.5, to: 15.5 },
  { axis: 'x', at: 18, from: -15.5, to: 15.5 },
];

// Freestanding pieces: [centre x, centre z, width, depth, height, kind]
const OBJECTS = [
  [0, 0, 3.6, 2.6, 0.9, 'model'],
  [4, 4.4, 1, 1, 1.1, 'model'],
  [-3.6, -4.6, 1, 1, 1.1, 'model'],
  [-3.7, -11.6, 2.2, 0.9, 0.85, 'table'],
  [3.7, -11.6, 2.2, 0.9, 0.85, 'table'],
  [-13.7, 0, 0.6, 2.2, 0.45, 'bench'],
  [12.2, 0, 0.7, 2.6, 0.45, 'bench'],
  [12.25, 13, 2.2, 0.7, 0.45, 'bench'],
  [-3.2, 4.8, 2, 1, 0.6, 'steps'],
];

// Concrete fins on the Tall Gallery wall: z positions.
const FINS = [-15, -10.9, -10.1, -6];

// [room, wall, offset along wall, width, height, style]
const SLOTS = [
  [0, 'N', -4.5, 3.3, 2.3, 'frame'], [1, 'W', -2.4, 3.6, 2.2, 'mat'], [2, 'W', 1.2, 6, 2.8, 'hero'],
  [3, 'E', -2.8, 4.8, 4.4, 'hero'], [4, 'N', 0, 5.6, 2.6, 'triptych'], [5, 'N', -2.85, 4.4, 4.2, 'frame'],
  [6, 'E', 0, 8.4, 3.4, 'hero'], [7, 'E', -2.35, 3.6, 2.4, 'mat'],
  [0, 'N', 4.5, 3.3, 2.3, 'frame'], [1, 'S', -2.9, 5, 2.3, 'triptych'], [2, 'E', -3.55, 2.7, 2.3, 'mat'],
  [3, 'E', 2.9, 4.2, 3, 'frame'], [4, 'N', -4.6, 2.6, 2.4, 'mat'], [5, 'E', -2.45, 3.4, 3.4, 'frame'],
  [6, 'W', 0, 7.5, 3, 'triptych'], [7, 'S', 2.65, 4.4, 2.4, 'frame'],
  [0, 'S', -4.05, 3.7, 2.3, 'mat'], [1, 'W', 2.4, 4, 2.4, 'frame'], [2, 'E', 3.55, 3.2, 2.6, 'frame'],
  [3, 'W', -3.55, 2.9, 2.4, 'mat'], [4, 'N', 4.6, 2.6, 2.4, 'mat'], [5, 'N', 2.65, 4, 3.2, 'mat'],
  [7, 'E', 2.35, 4, 2.6, 'frame'],
  [0, 'S', 4.05, 3.7, 2.3, 'mat'], [1, 'S', 3, 3.6, 2.2, 'mat'], [2, 'W', -3.6, 2.4, 2.4, 'frame'],
  [3, 'W', 3.55, 2.9, 2.4, 'mat'], [5, 'E', 2.45, 3, 3, 'mat'], [7, 'S', -2.75, 4, 2.4, 'mat'],
];

// Centre height of a frame: eye level, raised only for tall works.
const frameY = (h) => (h > 2.6 ? h / 2 + 0.4 : 1.7);

function slotTransform([room, wall, off]) {
  const r = ROOMS[room];
  const x0 = XS[r.col], x1 = XS[r.col + 1], z0 = ZS[r.row], z1 = ZS[r.row + 1];
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = WALL_T / 2 + 0.01;
  if (wall === 'N') return { x: cx + off, z: z0 + d, ry: 0, nx: 0, nz: 1 };
  if (wall === 'S') return { x: cx + off, z: z1 - d, ry: Math.PI, nx: 0, nz: -1 };
  if (wall === 'W') return { x: x0 + d, z: cz + off, ry: Math.PI / 2, nx: 1, nz: 0 };
  return { x: x1 - d, z: cz + off, ry: -Math.PI / 2, nx: -1, nz: 0 };
}

// Wall footprints [minX, maxX, minZ, maxZ], split around doorways.
function wallBoxes() {
  const out = [];
  EDGES.forEach((e) => {
    const mid = (e.from + e.to) / 2;
    const parts = e.door ? [[e.from, mid - e.door / 2], [mid + e.door / 2, e.to]] : [[e.from, e.to]];
    parts.forEach(([a, b]) => {
      const h = WALL_T / 2;
      out.push(e.axis === 'x' ? [e.at - h, e.at + h, a, b] : [a, b, e.at - h, e.at + h]);
    });
  });
  return out;
}

const SOLIDS = [
  ...wallBoxes(),
  ...OBJECTS.map(([x, z, w, d]) => [x - w / 2, x + w / 2, z - d / 2, z + d / 2]),
  ...FINS.map((z) => [17.3, 17.8, z - 0.15, z + 0.15]),
];

function blocked(x, z) {
  for (let i = 0; i < SOLIDS.length; i++) {
    const b = SOLIDS[i];
    const dx = x - Math.max(b[0], Math.min(x, b[1]));
    const dz = z - Math.max(b[2], Math.min(z, b[3]));
    if (dx * dx + dz * dz < RADIUS * RADIUS) return true;
  }
  return false;
}

function clearLine(ax, az, bx, bz) {
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.15);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (blocked(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
  }
  return true;
}

const gridCache = new Map();

// Breadth-first search on a grid, then straightened. Never crosses a wall.
function findPath(ax, az, bx, bz) {
  if (clearLine(ax, az, bx, bz)) return [[ax, az], [bx, bz]];
  const CELL = 0.4;
  const W = Math.round((XS[3] - XS[0]) / CELL) + 1;
  const H = Math.round((ZS[3] - ZS[0]) / CELL) + 1;
  const px = (i) => XS[0] + (i % W) * CELL;
  const pz = (i) => ZS[0] + Math.floor(i / W) * CELL;
  if (!gridCache.size) {
    for (let i = 0; i < W * H; i++) gridCache.set(i, !blocked(px(i), pz(i)));
  }
  const nearest = (x, z) => {
    let best = -1, bd = Infinity;
    for (let i = 0; i < W * H; i++) {
      const d = (px(i) - x) ** 2 + (pz(i) - z) ** 2;
      if (d < bd && gridCache.get(i) && clearLine(x, z, px(i), pz(i))) { bd = d; best = i; }
    }
    return best;
  };
  const start = nearest(ax, az), goal = nearest(bx, bz);
  if (start < 0 || goal < 0) return null;
  const prev = new Int32Array(W * H).fill(-1);
  prev[start] = start;
  const queue = [start];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (let q = 0; q < queue.length && prev[goal] < 0; q++) {
    const c = queue[q];
    for (const [dx, dz] of dirs) {
      const x = (c % W) + dx, z = Math.floor(c / W) + dz;
      if (x < 0 || z < 0 || x >= W || z >= H) continue;
      const n = z * W + x;
      if (prev[n] >= 0 || !gridCache.get(n)) continue;
      // no diagonal corner-cutting
      if (dx && dz && (!gridCache.get(c + dx) || !gridCache.get(c + dz * W))) continue;
      prev[n] = c;
      queue.push(n);
    }
  }
  if (prev[goal] < 0) return null;
  const raw = [[bx, bz]];
  for (let c = goal; c !== start; c = prev[c]) raw.push([px(c), pz(c)]);
  raw.push([px(start), pz(start)], [ax, az]);
  raw.reverse();
  const path = [raw[0]];
  for (let i = 0; i < raw.length - 1;) {
    let j = raw.length - 1;
    const last = path[path.length - 1];
    while (j > i + 1 && !clearLine(last[0], last[1], raw[j][0], raw[j][1])) j--;
    path.push(raw[j]);
    i = j;
  }
  return path;
}

// Where to stand to inspect a work: as far as wanted, but never past a wall.
function standPoint(t, want) {
  const walls = wallBoxes();
  const hitsWall = (x, z) => walls.some((b) => Math.hypot(
    x - Math.max(b[0], Math.min(x, b[1])), z - Math.max(b[2], Math.min(z, b[3]))) < RADIUS);
  let dist = 0.6;
  while (dist + 0.1 <= want && !hitsWall(t.x + t.nx * (dist + 0.1), t.z + t.nz * (dist + 0.1))) dist += 0.1;
  while (dist > 0.8 && blocked(t.x + t.nx * dist, t.z + t.nz * dist)) dist -= 0.1;
  return { x: t.x + t.nx * dist, z: t.z + t.nz * dist, dist };
}

// Narrow screens turn to the room's main work (its first slot).
function aimFor(i, portrait) {
  if (!portrait) return ROOMS[i].look;
  const t = slotTransform(SLOTS[i]);
  return [t.x, t.z];
}
// PLAN-END

// Three rooms still to come. They are built, but sealed behind locked doors in the garden court.
// wall 'N': door in the court's north wall at x = at. wall 'W': door in its west wall at z = at.
const UPCOMING = [
  { n: '09', wall: 'N', at: -15.125, rect: [-18, -12.25, -25.5, -15.5] },
  { n: '10', wall: 'N', at: -9.375, rect: [-12.25, -6.5, -25.5, -15.5] },
  { n: '11', wall: 'W', at: -10.5, rect: [-28, -18, -15.5, -5.5] },
];

/* ================= HELPERS ================= */
const numberOf = (p, i) => p.number ?? String(i + 1).padStart(2, '0');
const yawTo = (x, z, tx, tz) => Math.atan2(x - tx, z - tz);

function surfaceTexture(base, kind, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < size * 6; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(60,45,30,0.07)';
    const long = kind === 'travertine' || kind === 'wood';
    g.fillRect(rnd() * size, rnd() * size, long ? 6 + rnd() * size * 0.15 : 2, long ? 1 : 2);
  }
  g.strokeStyle = 'rgba(70,55,40,0.28)';
  g.lineWidth = 1;
  const lines = kind === 'wood' ? 8 : kind === 'concrete' ? 1 : 2;
  for (let i = 0; i < lines; i++) {
    const v = (i * size) / lines + 0.5;
    g.beginPath(); g.moveTo(0, v); g.lineTo(size, v); g.stroke();
    if (kind !== 'wood') { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, size); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function labelTexture(top, bottom) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#243E80';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#96C8EE';
  g.lineWidth = 3;
  g.strokeRect(6, 6, 500, 116);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#96C8EE';
  g.font = '600 36px "Helvetica Neue", Arial, sans-serif';
  g.fillText(top, 256, 48);
  g.fillStyle = '#ffffff';
  g.font = '500 24px "Helvetica Neue", Arial, sans-serif';
  g.fillText(bottom, 256, 92);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Box whose texture repeats every 2.4 m, whatever its size.
function tiledBox(w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let face = 0; face < 6; face++) {
    for (let v = face * 4; v < face * 4 + 4; v++) {
      uv.setXY(v, (uv.getX(v) * dims[face][0]) / 2.4, (uv.getY(v) * dims[face][1]) / 2.4);
    }
  }
  return geo;
}

// Collects static pieces per material and merges them into ONE mesh per material.
// (Hundreds of separate meshes = hundreds of draw calls = the CPU stalls you feel on a phone.)
function batcher() {
  const byMat = new Map();
  return {
    add(geometry, material) {
      if (!byMat.has(material)) byMat.set(material, []);
      byMat.get(material).push(geometry);
    },
    flush(parent) {
      const out = [];
      byMat.forEach((geos, material) => {
        const merged = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!merged) return;
        const mesh = new THREE.Mesh(merged, material);
        parent.add(mesh);
        out.push(mesh);
      });
      byMat.clear();
      return out;
    },
  };
}

function buildMuseum(scene, mobile) {
  const size = 512; // mipmapped, so it stays sharp and cheap on phones too
  const std = (color, kind, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({ map: surfaceTexture(color, kind, size), roughness, metalness });
  const flat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const mat = {
    travertine: std('#d9cab0', 'travertine', 0.8),
    concrete: std('#b8b1a5', 'concrete', 0.9),
    floor: std('#c3b6a0', 'stone', 0.18, 0.1),
    wood: std('#a97f55', 'wood', 0.6),
    navy: flat('#243E80'),
    dark: flat('#2b2925'),
    white: flat('#f1ede4'),
    blue: flat('#96C8EE'),
    green: flat('#5d6e45', { roughness: 1 }),
    brass: flat('#b08d57', { roughness: 0.35, metalness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({ color: '#cfe6f6', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }),
    sky: glow('#e9f4fd'),
    lamp: glow('#fff1d6'),
  };
  const walls = [];
  const batch = batcher();
  const box = (w, h, d, x, y, z, m) => {
    const geometry = tiledBox(w, h, d);
    geometry.translate(x, y, z);
    batch.add(geometry, m);
  };
  const roomHeight = (x, z) => {
    const r = ROOMS.find((q) => x > XS[q.col] && x < XS[q.col + 1] && z > ZS[q.row] && z < ZS[q.row + 1]);
    return r ? r.h : 0;
  };

  box(XS[3] - XS[0], 0.2, ZS[3] - ZS[0], 0, -0.1, 0, mat.floor);

  EDGES.forEach((e) => {
    const mid = (e.from + e.to) / 2;
    const isX = e.axis === 'x';
    const height = Math.max(
      isX ? roomHeight(e.at - 1, mid) : roomHeight(mid, e.at - 1),
      isX ? roomHeight(e.at + 1, mid) : roomHeight(mid, e.at + 1),
      // outer walls span several rooms
      Math.abs(e.to - e.from) > 20 ? 6 : 0,
    );
    const seg = (a, b, y0, y1, m, t = WALL_T) => {
      const len = b - a, c = (a + b) / 2;
      box(isX ? t : len, y1 - y0, isX ? len : t, isX ? e.at : c, (y0 + y1) / 2, isX ? c : e.at, m);
    };
    const material = Math.abs(e.at) === 6.5 ? mat.concrete : mat.travertine;
    if (e.glass) {
      seg(e.from, e.to, 0, 3.4, mat.glass, 0.06);
      seg(e.from, e.to, 3.4, height, material);
      for (let a = e.from; a <= e.to; a += 2) seg(a - 0.04, a + 0.04, 0, 3.4, mat.dark, 0.12);
    } else if (e.door || e.portal) {
      const gap = e.door || e.portal;
      const l = mid - gap / 2, r = mid + gap / 2;
      seg(e.from, l, 0, height, material);
      seg(r, e.to, 0, height, material);
      seg(l, r, DOOR_H, height, material);
      seg(l - 0.12, l, 0, DOOR_H, mat.dark, WALL_T + 0.08);
      seg(r, r + 0.12, 0, DOOR_H, mat.dark, WALL_T + 0.08);
    } else {
      seg(e.from, e.to, 0, height, material);
    }
  });

  // Ceilings: coffered beams, recessed light lines and skylights.
  const beams = [];
  ROOMS.forEach((r, i) => {
    const x0 = XS[r.col], x1 = XS[r.col + 1], z0 = ZS[r.row], z1 = ZS[r.row + 1];
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const ceil = i === 1 ? mat.wood : mat.white;
    const hole = i === 3 || i === 0 || i === 5;
    if (hole) {
      const hw = w * 0.45, hd = d * 0.45;
      box((w - hw) / 2, 0.2, d, x0 + (w - hw) / 4, r.h + 0.1, cz, ceil);
      box((w - hw) / 2, 0.2, d, x1 - (w - hw) / 4, r.h + 0.1, cz, ceil);
      box(hw, 0.2, (d - hd) / 2, cx, r.h + 0.1, z0 + (d - hd) / 4, ceil);
      box(hw, 0.2, (d - hd) / 2, cx, r.h + 0.1, z1 - (d - hd) / 4, ceil);
      box(hw, 0.05, hd, cx, r.h + 0.7, cz, mat.sky);
      for (let k = 0; k <= 4; k++) beams.push([cx - hw / 2 + (k * hw) / 4, r.h + 0.25, cz, 0.12, 0.5, hd]);
    } else {
      box(w, 0.2, d, cx, r.h + 0.1, cz, ceil);
      const step = i === 1 ? 0.9 : 2.8;
      for (let z = z0 + step; z < z1 - 0.5; z += step) beams.push([cx, r.h - 0.14, z, w, 0.28, i === 1 ? 0.14 : 0.3]);
    }
    [x0 + 1.1, x1 - 1.1].forEach((x) => box(0.1, 0.04, d - 2, x, r.h - 0.02, cz, mat.lamp));
  });
  const beamMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat.concrete, beams.length);
  const dummy = new THREE.Object3D();
  beams.forEach(([x, y, z, w, h, d], i) => {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    beamMesh.setMatrixAt(i, dummy.matrix);
  });
  scene.add(beamMesh);

  // Garden court: planting bed, stone blocks, a slender tree, open sky.
  box(9, 0.08, 7.4, -12.25, 0.04, -10.5, mat.green);
  box(1.6, 0.7, 1, -14, 0.4, -11.8, mat.travertine);
  box(0.9, 1.3, 0.9, -10.2, 0.65, -9.3, mat.concrete);
  box(0.2, 2.6, 0.2, -11.8, 1.3, -10.9, mat.wood);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), mat.green);
  crown.position.set(-11.8, 3.3, -10.9);
  scene.add(crown);
  box(11.5, 0.05, 10, -12.25, 8.4, -10.5, mat.sky);

  // Sculptural concrete fins.
  FINS.forEach((z) => box(0.5, 6, 0.3, 17.55, 3, z, mat.concrete));

  // Models, drafting tables and benches.
  OBJECTS.forEach(([x, z, w, d, h, kind]) => {
    if (kind === 'steps') {
      for (let k = 0; k < 3; k++) box(w - k * 0.7, h / 3, d - k * 0.5, x, (k + 0.5) * (h / 3), z + k * 0.25, mat.travertine);
      return;
    }
    if (kind === 'bench') {
      box(w, 0.1, d, x, h, z, mat.wood);
      box(w * 0.7, h, d * 0.7, x, h / 2, z, mat.dark);
      return;
    }
    box(w, h, d, x, h / 2, z, kind === 'table' ? mat.dark : mat.travertine);
    if (kind === 'table') {
      box(w * 0.4, 0.02, d * 0.7, x - w * 0.22, h + 0.01, z, mat.white);
      [mat.travertine, mat.concrete, mat.wood, mat.navy].forEach((m, k) => box(0.25, 0.1, 0.4, x + 0.2 + k * 0.3, h + 0.05, z, m));
      return;
    }
    // abstract massing study (decorative, not a specific project)
    box(w * 0.9, 0.04, d * 0.9, x, h + 0.02, z, mat.white);
    [[-0.22, -0.1, 0.25, 0.5], [0.08, 0.15, 0.3, 0.3], [0.27, -0.18, 0.16, 0.9]].forEach(([ox, oz, s, tall]) => {
      box(w * s, tall, d * s, x + ox * w, h + 0.04 + tall / 2, z + oz * d, mat.white);
      box(w * s * 1.15, 0.03, d * s * 1.15, x + ox * w, h + 0.06 + tall, z + oz * d, mat.blue);
    });
  });

  // Upcoming rooms: sealed shells behind locked doors on the garden court.
  const locks = [];
  UPCOMING.forEach((u, i) => {
    const [x0, x1, z0, z1] = u.rect;
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = 4.5;
    box(w, 0.2, d, cx, -0.1, cz, mat.floor);
    box(w, 0.2, d, cx, H + 0.1, cz, mat.white);
    box(w, H, WALL_T, cx, H / 2, z0 - WALL_T / 2, mat.travertine);
    box(WALL_T, H, d, x0 - WALL_T / 2, H / 2, cz, mat.travertine);
    box(WALL_T, H, d, x1 + WALL_T / 2, H / 2, cz, mat.travertine);

    const g = new THREE.Group();
    const north = u.wall === 'N';
    g.position.set(north ? u.at : -18 + WALL_T / 2 + 0.02, 0, north ? -15.5 + WALL_T / 2 + 0.02 : u.at);
    g.rotation.y = north ? 0 : Math.PI / 2;
    const part = (pw, ph, pd, x, y, z, m) => {
      const mesh = new THREE.Mesh(tiledBox(pw, ph, pd), m);
      mesh.position.set(x, y, z);
      g.add(mesh);
      return mesh;
    };
    part(2.9, 3.5, 0.1, 0, 1.75, 0.05, mat.dark);
    const leaf = part(2.5, 3.2, 0.08, 0, 1.65, 0.1, mat.wood);
    leaf.userData.locked = i;
    part(0.05, 0.55, 0.06, 0.95, 1.1, 0.17, mat.brass);
    part(0.26, 0.2, 0.07, 0.55, 1.05, 0.17, mat.brass);
    const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 16, Math.PI), mat.brass);
    shackle.position.set(0.55, 1.15, 0.17);
    g.add(shackle);
    part(2.3, 0.02, 0.2, 0, 0.02, 0.1, mat.lamp); // light leaking under the door
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.6),
      new THREE.MeshBasicMaterial({ map: labelTexture(`${u.n} · UPCOMING`, 'OPENING SOON'), toneMapped: false }),
    );
    sign.position.set(0, 3.95, 0.04);
    sign.userData.locked = i;
    g.add(sign);
    locks.push(leaf, sign);
    scene.add(g);
  });

  // one merged mesh per material; the solid ones also block taps (so you can't tap through walls)
  batch.flush(scene).forEach((mesh) => { if (!mesh.material.transparent) walls.push(mesh); });

  return { walls, mat, locks };
}

function buildExhibits(scene, items, mat) {
  const exhibits = [];
  const hitList = [];
  const batch = batcher(); // frames' backs and spot lamps never change, so they are merged
  const highlightMat = new THREE.MeshBasicMaterial({
    color: '#96C8EE', toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const plane = (w, h, m, z, parent, x = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, 0, z);
    parent.add(mesh);
    return mesh;
  };
  items.slice(0, SLOTS.length).forEach((project, i) => {
    const slot = SLOTS[i];
    const [, , , w, h, style] = slot;
    const t = slotTransform(slot);
    const y = frameY(h);
    const group = new THREE.Group();
    group.position.set(t.x, y, t.z);
    group.rotation.y = t.ry;
    group.updateMatrix();
    const bake = (geometry, material, x, yy, z) => {
      geometry.translate(x, yy, z);
      geometry.applyMatrix4(group.matrix);
      batch.add(geometry, material);
    };

    const highlight = plane(w + 0.42, h + 0.42, highlightMat, 0.004, group);
    highlight.visible = false;
    const border = style === 'mat' ? 0.22 : style === 'hero' ? 0.06 : 0.1;
    if (style !== 'triptych') bake(new THREE.BoxGeometry(w + border * 2, h + border * 2, 0.08), style === 'mat' ? mat.white : mat.dark, 0, 0, 0.045);

    // the photo sits a hair in front of its backing; the polygon offset keeps it from shimmering against it
    const imgMat = new THREE.MeshBasicMaterial({
      color: '#8d877c', toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const parts = style === 'triptych' ? 3 : 1;
    const gap = 0.14;
    const pw = (w - gap * (parts - 1)) / parts;
    const panels = [];
    for (let k = 0; k < parts; k++) {
      const panel = plane(pw, h, imgMat, 0.092, group, -w / 2 + pw / 2 + k * (pw + gap));
      panel.userData.exhibit = i;
      panels.push(panel);
      hitList.push(panel);
    }
    bake(new THREE.BoxGeometry(Math.min(w, 2.4), 0.05, 0.1), mat.lamp, 0, h / 2 + 0.42, 0.18);
    scene.add(group);
    exhibits.push({ project, t, w, h, y, highlight, imgMat, panels, gap, loading: false });
  });
  batch.flush(scene);
  return { exhibits, hitList };
}

// Crop the photo to fill the panel(s) without stretching.
function applyPhoto(ex, tex) {
  const img = tex.image;
  const ia = img.width / img.height, fa = ex.w / ex.h;
  const su = ia > fa ? fa / ia : 1, sv = ia > fa ? 1 : ia / fa;
  ex.panels.forEach((panel) => {
    const left = (panel.position.x - panel.geometry.parameters.width / 2 + ex.w / 2) / ex.w;
    const span = panel.geometry.parameters.width / ex.w;
    const u0 = (1 - su) / 2 + left * su, u1 = u0 + span * su;
    const v0 = (1 - sv) / 2, v1 = v0 + sv;
    const uv = panel.geometry.attributes.uv;
    uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
    uv.needsUpdate = true;
  });
  ex.imgMat.map = tex;
  ex.imgMat.color.set('#ffffff');
  ex.imgMat.needsUpdate = true;
}

/* ================= FALLBACK (no WebGL) ================= */
function Fallback({ items, onOpen }) {
  return (
    <div className="bg-[var(--cream)] text-[var(--ink)]">
      <section className="shell py-20" data-nav="dark">
        <p className="eyebrow text-[var(--accent)]">Projects</p>
        <h1 className="h-xl mt-3 mb-10">Every commission.</h1>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => (
            <button key={p.slug} type="button" onClick={() => onOpen(p.slug)}
              className="block overflow-hidden rounded-[14px] border border-[var(--line)] text-left">
              <img src={p.img.src} alt={p.img.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="p-4">
                <span className="eyebrow text-[var(--muted)]">{numberOf(p, i)}</span>
                <h3 className="h-sm mt-1">{p.name}</h3>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

const BTN = {
  minWidth: 44, minHeight: 44, padding: '0 14px', borderRadius: 999, border: '1px solid rgba(36,62,128,.25)',
  background: 'rgba(250,247,240,.9)', color: '#243E80', fontSize: 13, fontWeight: 600, cursor: 'pointer',
  userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none',
};

/* ================= COMPONENT ================= */
export default function RoomGallery({ items }) {
  const navigate = useNavigate();
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [stop, setStop] = useState(0);
  const [selected, setSelected] = useState(null);
  const [explore, setExplore] = useState(false);
  const [phase, setPhase] = useState('outside'); // outside -> entering -> inside
  const [near, setNear] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;
    const mobile = window.matchMedia('(pointer: coarse)').matches;
    const still = reducedMotion();

    let renderer;
    try {
      // MSAA stays ON for phones too: it is cheap on mobile GPUs and removes the jagged, crawling edges
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch (err) {
      console.error('RoomGallery: WebGL unavailable', err);
      setFailed(true);
      return undefined;
    }
    // start sharp; the adaptive loop below only ever steps it down if the device struggles
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor('#dfe9f1');
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const canvas = renderer.domElement;
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;cursor:grab';
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    pmrem.dispose();
    scene.add(new THREE.HemisphereLight('#fff8ea', '#8a7a62', 0.75));
    const sun = new THREE.DirectionalLight('#ffe6bd', 1.1);
    sun.position.set(-9, 14, 6);
    scene.add(sun);

    // near 0.3 (was 0.1): depth precision is spent where you look, which stops surfaces fizzing against each other
    const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 80);
    camera.rotation.order = 'YXZ';

    // two environments, one renderer: the museum stays hidden until the doors open
    const interior = new THREE.Group();
    interior.visible = false;
    scene.add(interior);
    const { walls, mat, locks } = buildMuseum(interior, mobile);
    const { exhibits, hitList } = buildExhibits(interior, items, mat);
    const exterior = buildExterior({ mat, tiledBox, mobile });
    interior.add(exterior.closer);
    scene.add(exterior.group);
    scene.background = exterior.sky;
    let mode = 'outside';
    let wasNear = false;
    setPhase('outside');
    setNear(false);
    if (items.length > SLOTS.length) console.warn(`RoomGallery: only ${SLOTS.length} of ${items.length} projects have a wall slot.`);

    const markerGeo = new THREE.RingGeometry(0.28, 0.42, 32);
    const discGeo = new THREE.CircleGeometry(0.42, 32);
    const markerMat = new THREE.MeshBasicMaterial({ color: '#243E80', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const discMat = new THREE.MeshBasicMaterial({ color: '#96C8EE', transparent: true, opacity: 0.35, depthWrite: false });
    const markers = ROOMS.map((r, i) => {
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.set(r.pos[0], 0.1, r.pos[1]);
      disc.userData.stop = i;
      const ring = new THREE.Mesh(markerGeo, markerMat);
      ring.position.z = 0.002;
      disc.add(ring);
      interior.add(disc);
      return disc;
    });
    const targets = [...hitList, ...markers, ...locks, ...walls];

    const [sx, sz] = ROOMS[0].pos;
    const [ax, az] = aimFor(0, mount.clientWidth < mount.clientHeight);
    const arrival = { x: sx, z: sz, yaw: yawTo(sx, sz, ax, az), pitch: 0.02 };
    const first = EXTERIOR.start(mount.clientWidth < mount.clientHeight);
    const view = { x: first.x, z: first.z, yaw: yawTo(first.x, first.z, ...first.aim), pitch: first.pitch };
    const keys = new Set();
    const velocity = { f: 0, s: 0 };
    let tween = null;
    let highlighted = null;
    let currentStop = 0;

    // Nothing is drawn while nothing changes (idle = cool phone, no thermal throttling).
    // wake() asks for a few more frames after anything that changes the picture.
    let dirty = 4;
    const wake = () => { dirty = 4; };
    const lastView = { x: NaN, z: NaN, yaw: NaN, pitch: NaN };

    const stopTween = () => { tween?.kill(); tween = null; };

    const travel = (x, z, yaw, pitch) => {
      stopTween();
      // turn the short way round
      const turn = Math.atan2(Math.sin(yaw - view.yaw), Math.cos(yaw - view.yaw));
      const endYaw = view.yaw + turn;
      const path = findPath(view.x, view.z, x, z);
      if (still || !path) { Object.assign(view, { x, z, yaw: endYaw, pitch }); return; }
      const lengths = [0];
      for (let i = 1; i < path.length; i++) {
        lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
      }
      const total = lengths[lengths.length - 1];
      const from = { yaw: view.yaw, pitch: view.pitch };
      const progress = { t: 0 };
      const at = (d) => {
        let i = 1;
        while (i < path.length - 1 && lengths[i] < d) i++;
        const seg = lengths[i] - lengths[i - 1] || 1;
        const k = THREE.MathUtils.clamp((d - lengths[i - 1]) / seg, 0, 1);
        return [
          path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k,
          path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k,
        ];
      };
      // equivalent angle closest to ref, so the camera never spins the long way
      const near = (ref, a) => ref + Math.atan2(Math.sin(a - ref), Math.cos(a - ref));
      let heading = from.yaw;
      let settle = null;
      tween = gsap.to(progress, {
        t: 1,
        duration: THREE.MathUtils.clamp(total / 4.5, 1.2, 4.5),
        ease: 'sine.inOut',
        onUpdate: () => {
          const t = progress.t;
          const d = t * total;
          [view.x, view.z] = at(d);
          let yaw = from.yaw;
          if (total > 5) {
            const [fx, fz] = at(Math.min(total, d + 1.8));
            if (Math.hypot(fx - view.x, fz - view.z) > 0.3) heading = near(heading, yawTo(view.x, view.z, fx, fz));
            yaw += (heading - from.yaw) * THREE.MathUtils.smoothstep(t, 0, 0.3);
          }
          const k = THREE.MathUtils.smoothstep(t, total > 5 ? 0.55 : 0, 1);
          if (k > 0 && settle === null) settle = near(yaw, endYaw);
          view.yaw = k > 0 ? yaw + (settle - yaw) * k : yaw;
          view.pitch = from.pitch + (pitch - from.pitch) * THREE.MathUtils.smoothstep(t, 0.3, 1);
        },
        onComplete: () => { tween = null; },
      });
    };

    let noticeTimer;
    const flash = (text) => {
      setNotice(text);
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => setNotice(''), 3200);
    };

    const clearSelection = () => {
      if (highlighted) highlighted.highlight.visible = false;
      highlighted = null;
      setSelected(null);
      wake();
    };

    const goStop = (i) => {
      const n = (i + ROOMS.length) % ROOMS.length;
      const r = ROOMS[n];
      clearSelection();
      currentStop = n;
      setStop(n);
      const [lx, lz] = aimFor(n, camera.aspect < 1);
      travel(r.pos[0], r.pos[1], yawTo(r.pos[0], r.pos[1], lx, lz), 0.02);
    };

    const select = (i) => {
      clearSelection();
      const ex = exhibits[i];
      highlighted = ex;
      ex.highlight.visible = true;
      setSelected(i);
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const want = THREE.MathUtils.clamp(Math.max((ex.h * 0.8) / half, (ex.w * 0.65) / (half * camera.aspect)), 2, 10);
      const { x, z, dist } = standPoint(ex.t, want);
      travel(x, z, yawTo(x, z, ex.t.x, ex.t.z), Math.atan2(ex.y - EYE, dist));
    };

    /* ---- arrival: walk up, open the doors, step inside ---- */
    // glide along a list of [x, z] points while turning to face north
    const glide = (timeline, path, seconds) => {
      const from = { yaw: 0, pitch: 0 };
      const progress = { t: 0 };
      const lengths = [0];
      for (let i = 1; i < path.length; i++) {
        lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
      }
      const total = lengths[lengths.length - 1];
      let turn = 0;
      timeline.to(progress, {
        t: 1,
        duration: seconds ?? THREE.MathUtils.clamp(total / 5, 1, 4),
        ease: 'sine.inOut',
        onStart: () => {
          from.yaw = view.yaw;
          from.pitch = view.pitch;
          turn = Math.atan2(Math.sin(-view.yaw), Math.cos(-view.yaw));
        },
        onUpdate: () => {
          const d = progress.t * total;
          let i = 1;
          while (i < path.length - 1 && lengths[i] < d) i++;
          const k = THREE.MathUtils.clamp((d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1), 0, 1);
          view.x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k;
          view.z = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k;
          const settle = THREE.MathUtils.smoothstep(progress.t, 0, 0.8);
          view.yaw = from.yaw + turn * settle;
          view.pitch = from.pitch + (0.05 - from.pitch) * settle;
        },
      });
    };

    const finishArrival = () => {
      mode = 'inside';
      tween = null;
      interior.visible = true;
      exterior.closer.visible = true;
      scene.background = null;
      exterior.dispose();
      Object.assign(view, arrival);
      const [lx, lz] = aimFor(0, camera.aspect < 1);
      view.yaw = yawTo(view.x, view.z, lx, lz);
      currentStop = 0;
      setStop(0);
      setPhase('inside');
      wake();
    };

    const revealMuseum = () => {
      interior.visible = true;
      exterior.cover.visible = false;
      wake();
    };

    const enter = () => {
      if (mode !== 'outside') return;
      mode = 'entering';
      setPhase('entering');
      keys.clear();
      velocity.f = 0;
      velocity.s = 0;
      stopTween();
      if (still) { finishArrival(); return; }
      const timeline = gsap.timeline({ onComplete: finishArrival });
      glide(timeline, approachPath(view.x, view.z, EXTERIOR.standZ));
      timeline.call(revealMuseum);
      exterior.doors.forEach((door, i) => {
        timeline.to(door.leaf.position, { x: door.openX, duration: 1.5, ease: 'power2.inOut' }, i === 0 ? '>' : '<');
      });
      // through the doorway and on to the existing Entrance Hall viewpoint
      glide(timeline, [[0, EXTERIOR.standZ], [arrival.x, arrival.z]], 3.2);
      const end = { yaw: 0 };
      const [lx, lz] = aimFor(0, camera.aspect < 1);
      end.yaw = Math.atan2(Math.sin(yawTo(arrival.x, arrival.z, lx, lz)), Math.cos(yawTo(arrival.x, arrival.z, lx, lz)));
      if (Math.abs(end.yaw) > 0.01) {
        timeline.to(view, { yaw: () => view.yaw + end.yaw, duration: 0.9, ease: 'sine.inOut' });
      }
      tween = timeline;
    };

    const approach = () => {
      if (mode !== 'outside') return;
      stopTween();
      const path = approachPath(view.x, view.z, EXTERIOR.standZ);
      if (still) { [view.x, view.z] = path[path.length - 1]; view.yaw = 0; view.pitch = 0.05; return; }
      tween = gsap.timeline({ onComplete: () => { tween = null; } });
      glide(tween, path);
    };

    apiRef.current = {
      enter,
      approach,
      skip: () => { if (mode === 'outside') { stopTween(); finishArrival(); } },
      goStop,
      next: () => goStop(currentStop + 1),
      prev: () => goStop(currentStop - 1),
      close: clearSelection,
      hold: (key, on) => {
        if (mode === 'entering') return;
        if (on) { stopTween(); keys.add(key); } else keys.delete(key);
      },
    };

    /* ---- input ---- */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let drag = null;
    const onDown = (e) => {
      if (drag || mode === 'entering') return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved < 8 || mode === 'entering') return;
      stopTween();
      view.yaw += dx * 0.004;
      view.pitch = THREE.MathUtils.clamp(view.pitch + dy * 0.003, -0.6, 0.8);
    };
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const tap = drag.moved < 8 && e.type === 'pointerup';
      drag = null;
      if (!tap) return;
      const rect = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      if (mode !== 'inside') {
        if (mode === 'outside' && raycaster.intersectObjects(exterior.doorTargets, false).length) enter();
        return;
      }
      const hit = raycaster.intersectObjects(targets, false)[0];
      const data = hit?.object.userData;
      if (data?.exhibit !== undefined) select(data.exhibit);
      else if (data?.stop !== undefined) goStop(data.stop);
      else if (data?.locked !== undefined) { clearSelection(); flash(`Room ${UPCOMING[data.locked].n} is locked · upcoming project, opening soon`); }
      else clearSelection();
    };
    const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
    const onKeyDown = (e) => {
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (e.code === 'Escape') clearSelection();
      const k = MOVE[e.code];
      if (!k || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      apiRef.current.hold(k, true);
    };
    const onKeyUp = (e) => keys.delete(MOVE[e.code]);
    const onBlur = () => keys.clear();
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    const onLost = (e) => { e.preventDefault(); setFailed(true); };
    canvas.addEventListener('webglcontextlost', onLost);

    const resize = () => {
      const w = Math.max(mount.clientWidth, 1), h = Math.max(mount.clientHeight, 1);
      camera.aspect = w / h;
      camera.fov = w < h ? 76 : 58;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      wake();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    /* ---- lazy photos: only load what is nearby ---- */
    let destroyed = false;
    const loader = new THREE.TextureLoader();
    const range = mobile ? 14 : 24;
    const loadNearby = () => {
      if (mode === 'outside') return; // no project photos until the doors open
      exhibits.forEach((ex) => {
        if (ex.loading || Math.hypot(ex.t.x - view.x, ex.t.z - view.z) > range) return;
        ex.loading = true;
        loader.load(ex.project.img.src, (tex) => {
          if (destroyed) { tex.dispose(); return; }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = mobile ? 4 : 8;
          applyPhoto(ex, tex);
          wake();
        }, undefined, () => console.warn('RoomGallery: image failed', ex.project.img.src));
      });
    };

    /* ---- loop ---- */
    let frame = 0, last = performance.now(), loadClock = 1, slow = 0, count = 0;
    const loop = (now) => {
      const raw = (now - last) / 1000;
      const dt = Math.min(raw, 0.05);
      last = now;

      const wantF = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0);
      const wantS = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
      const ease = 1 - Math.exp(-9 * dt);
      velocity.f += (wantF * 3 - velocity.f) * ease;
      velocity.s += (wantS * 2.7 - velocity.s) * ease;
      if (!tween) {
        const sin = Math.sin(view.yaw), cos = Math.cos(view.yaw);
        const nx = view.x + (-sin * velocity.f + cos * velocity.s) * dt;
        const nz = view.z + (-cos * velocity.f - sin * velocity.s) * dt;
        // test each axis alone so you slide along walls
        const solid = mode === 'outside' ? exteriorBlocked : blocked;
        if (!solid(nx, view.z)) view.x = nx;
        if (!solid(view.x, nz)) view.z = nz;
      }
      camera.position.set(view.x, EYE, view.z);
      camera.rotation.set(view.pitch, view.yaw, 0);

      const atDoor = mode === 'outside' && view.z < 25 && Math.abs(view.x) < 6;
      if (atDoor !== wasNear) { wasNear = atDoor; setNear(atDoor); }

      loadClock += dt;
      if (loadClock > 0.5) { loadClock = 0; loadNearby(); }

      // idle: same picture as last frame, so don't redraw it
      const moved = view.x !== lastView.x || view.z !== lastView.z || view.yaw !== lastView.yaw || view.pitch !== lastView.pitch;
      if (!moved && !tween && dirty <= 0 && mode !== 'entering') { frame = requestAnimationFrame(loop); return; }
      if (moved) { lastView.x = view.x; lastView.z = view.z; lastView.yaw = view.yaw; lastView.pitch = view.pitch; }
      if (dirty > 0) dirty--;

      // adaptive quality: lower resolution if frames stay slow (only counts frames we actually drew)
      slow += raw; count++;
      if (count === 90) {
        if (slow / count > 0.028 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); }
        slow = 0; count = 0;
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(loop);
    };
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) { last = performance.now(); wake(); frame = requestAnimationFrame(loop); }
    };
    document.addEventListener('visibilitychange', onVisibility);
    camera.position.set(view.x, EYE, view.z);
    frame = requestAnimationFrame(loop);
    const readyTimer = setTimeout(() => setReady(true), 700);

    return () => {
      destroyed = true;
      clearTimeout(readyTimer);
      clearTimeout(noticeTimer);
      cancelAnimationFrame(frame);
      stopTween();
      exterior.dispose();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      const used = new Set();
      [scene, room].forEach((root) => root.traverse((o) => {
        if (o.geometry) used.add(o.geometry);
        [].concat(o.material || []).forEach((m) => { used.add(m); if (m.map) used.add(m.map); });
        if (o.isInstancedMesh) used.add(o);
      }));
      Object.values(mat).forEach((m) => { used.add(m); if (m.map) used.add(m.map); });
      used.forEach((d) => d.dispose());
      env.dispose();
      renderer.dispose();
      canvas.remove();
      apiRef.current = null;
    };
  }, [items, failed]);

  const open = useCallback((slug) => navigate(`/projects/${slug}`), [navigate]);
  if (failed) return <Fallback items={items} onOpen={open} />;

  const project = selected === null ? null : items[selected];
  const holdProps = (key) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); apiRef.current?.hold(key, true); },
    onPointerUp: () => apiRef.current?.hold(key, false),
    onPointerCancel: () => apiRef.current?.hold(key, false),
    onLostPointerCapture: () => apiRef.current?.hold(key, false),
    onContextMenu: (e) => e.preventDefault(),
  });

  return (
    <div data-nav="dark" style={{ position: 'relative', width: '100%', height: '100svh', overflow: 'hidden', background: '#d9cab0' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />

      <div aria-hidden={ready} style={{
        position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center', zIndex: 20,
        background: '#243E80', color: '#96C8EE', opacity: ready ? 0 : 1, pointerEvents: ready ? 'none' : 'auto',
        transition: 'opacity .9s ease',
      }}>
        <div style={{ fontSize: 34, letterSpacing: '0.5em', paddingLeft: '0.5em' }}>MORAIS</div>
        <div style={{ marginTop: 12, fontSize: 12, color: '#fff' }}>Opening the museum</div>
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, padding: '12px 12px max(12px, env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 10, pointerEvents: 'none' }}>
        {explore && phase !== 'entering' && (
          <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto', alignSelf: 'flex-start' }}>
            {[['l', '←', 'Step left'], ['f', '↑', 'Walk forward'], ['b', '↓', 'Walk back'], ['r', '→', 'Step right']].map(([k, icon, label]) => (
              <button key={k} type="button" aria-label={label} style={{ ...BTN, width: 56, height: 56, fontSize: 20 }} {...holdProps(k)}>{icon}</button>
            ))}
          </div>
        )}
        {phase !== 'inside' && (
          <>
            {phase === 'outside' && (
              <button type="button" onClick={() => apiRef.current?.enter()}
                style={{ ...BTN, pointerEvents: 'auto', minHeight: 56, padding: '0 32px', fontSize: 15, letterSpacing: '0.18em', background: '#243E80', color: '#fff', border: '2px solid #96C8EE' }}>
                {near ? 'OPEN THE DOORS' : 'ENTER THE MUSEUM'}
              </button>
            )}
            <p aria-live="polite" style={{ margin: 0, padding: '4px 12px', borderRadius: 999, background: 'rgba(36,62,128,.85)', color: '#fff', fontSize: 12, textAlign: 'center' }}>
              {phase === 'entering' ? 'Welcome to MORAIS' : near ? 'Tap the glass doors to enter' : 'Drag to look around · walk up to the entrance'}
            </p>
            {phase === 'outside' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, pointerEvents: 'auto' }}>
                <button type="button" style={BTN} onClick={() => apiRef.current?.approach()}>Walk to entrance</button>
                <button type="button" style={BTN} aria-pressed={explore} onClick={() => setExplore((v) => !v)}>
                  {explore ? 'Hide walk controls' : 'Explore'}
                </button>
                <button type="button" style={BTN} onClick={() => apiRef.current?.skip()}>Skip to museum</button>
              </div>
            )}
          </>
        )}
        {phase === 'inside' && (
        <>
        <p aria-live="polite" style={{ margin: 0, padding: '4px 12px', borderRadius: 999, background: 'rgba(36,62,128,.85)', color: '#fff', fontSize: 12 }}>
          {notice || `${String(stop + 1).padStart(2, '0')} / ${ROOMS[stop].name}${explore ? ' · drag to look, WASD or arrows to walk' : ' · drag to look, tap a work'}`}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, pointerEvents: 'auto' }}>
          <button type="button" style={BTN} onClick={() => apiRef.current?.prev()}>Previous</button>
          <button type="button" style={BTN} onClick={() => apiRef.current?.next()}>Next</button>
          <button type="button" style={BTN} onClick={() => apiRef.current?.goStop(0)}>Entrance</button>
          <button type="button" style={BTN} aria-pressed={explore} onClick={() => setExplore((v) => !v)}>
            {explore ? 'Hide walk controls' : 'Explore'}
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', pointerEvents: 'auto' }}>
          {ROOMS.map((r, i) => (
            <button key={r.name} type="button" aria-label={`Go to ${r.name}`} aria-current={stop === i}
              onClick={() => apiRef.current?.goStop(i)}
              style={{ ...BTN, minWidth: 40, minHeight: 40, padding: 0, margin: 2, background: stop === i ? '#243E80' : BTN.background, color: stop === i ? '#fff' : '#243E80' }}>
              {i + 1}
            </button>
          ))}
        </div>
        </>
        )}
      </div>

      {project && (
        <aside role="dialog" aria-label={project.name} style={{
          position: 'absolute', right: 12, top: 88, zIndex: 15, width: 'min(320px, calc(100% - 24px))',
          maxHeight: 'calc(100% - 300px)', minHeight: 180, overflowY: 'auto', borderRadius: 14, padding: 14,
          background: 'rgba(250,247,240,.96)', color: '#1c1a16', boxShadow: '0 18px 50px rgba(20,25,45,.3)',
        }}>
          <button type="button" aria-label="Close" onClick={() => apiRef.current?.close()} style={{ ...BTN, float: 'right', marginLeft: 8 }}>×</button>
          <div style={{ fontSize: 12, color: '#243E80' }}>{numberOf(project, selected)}{project.category ? ` · ${project.category}` : ''}</div>
          <h2 style={{ margin: '4px 0 10px', fontSize: 20 }}>{project.name}</h2>
          <img src={project.img.src} alt={project.img.alt} style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 8 }} />
          {project.description && <p style={{ fontSize: 14, lineHeight: 1.5 }}>{project.description}</p>}
          <button type="button" onClick={() => open(project.slug)} style={{ ...BTN, width: '100%', marginTop: 10, background: '#243E80', color: '#fff' }}>
            VIEW PROJECT
          </button>
        </aside>
      )}
    </div>
  );
}