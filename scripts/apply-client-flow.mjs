// Run from the project root:  node apply-client-flow.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const find = (name, dir = 'src') => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { const f = find(name, p); if (f) return f; }
    else if (e.name === name) return p;
  }
};
const files = {};
const open = (n) => {
  const path = find(n);
  if (!path) throw new Error('Not found: ' + n);
  const raw = readFileSync(path, 'utf8');
  return (files[n] = { path, raw, text: raw.replace(/\r\n/g, '\n') });
};
const sub = (f, from, to) => {
  const ok = typeof from === 'string' ? f.text.includes(from) : from.test(f.text);
  if (!ok) throw new Error(`Could not match in ${f.path}: ${from}`);
  f.text = typeof from === 'string' ? f.text.split(from).join(to) : f.text.replace(from, () => to);
};

/* ---------- house.js: columns, beams, doors, storey split ---------- */
const h = open('house.js');
sub(h, 'glass: [], frames: [] };', 'glass: [], frames: [], columns: [], doors: [] };');
sub(h, "ab('frames', axis", 'ab(fk, axis');
sub(h, "      ab('glass', axis, a, b, v0, v1, tm - 0.02, tm + 0.02);\n",
  "      ab('glass', axis, a, b, v0, v1, tm - 0.02, tm + 0.02);\n      const fk = v0 - y0 <= 0.15 ? 'doors' : 'frames';\n");
["add('frames', -2.3", "add('frames', 0.3, 0.4", "add('frames', -1.0", "add('frames', a, b, G + 0.9"]
  .forEach((s) => sub(h, s, s.replace('frames', 'doors')));
sub(h, '  return parts;\n}', `  /* ---------------- structural columns & beams ---------------- */
  const CXS = [-11.85, -6.15, -4, 1.75, 7, 11.85], CZS = [-5.85, 0.5, 6.85];
  [[G, H1, -12], [T1, H2, -12], [T2, H3, -4]].forEach(([y0, y1, minX]) => {
    const xs = CXS.filter((x) => x >= minX);
    const x0 = xs[0], x1 = xs[xs.length - 1];
    xs.forEach((x) => CZS.forEach((z) => add('columns', x - 0.15, x + 0.15, y0, y1, z - 0.15, z + 0.15)));
    CZS.forEach((z) => add('columns', x0, x1, y1 - 0.35, y1, z - 0.125, z + 0.125));
    xs.forEach((x) => add('columns', x - 0.125, x + 0.125, y1 - 0.35, y1, CZS[0], CZS[2]));
  });

  return parts;
}`);
sub(h, 'export function buildHouse(', `// one mesh per storey so the exploded view can lift them apart (every box is 36 vertices)
function splitLevels(b, key) {
  const out = new Map();
  for (let i = 0; i < b.p.length / 3; i += 36) {
    let y = Infinity;
    for (let v = i; v < i + 36; v++) y = Math.min(y, b.p[v * 3 + 1]);
    const level = key === 'foundation' ? -1 : y < 4.5 ? 0 : y < 8.5 ? 1 : y < 12.1 ? 2 : 3;
    if (!out.has(level)) out.set(level, new Buf());
    const t = out.get(level);
    [['p', 3], ['n', 3], ['u', 2], ['c', 3]].forEach(([a, s]) => {
      for (let j = i * s; j < (i + 36) * s; j++) t[a].push(b[a][j]);
    });
  }
  return [...out];
}

export function buildHouse(`);
sub(h, 'stairs: 1.2, glass: 3, frames: 3 };', 'stairs: 1.2, glass: 3, frames: 3, columns: 2, doors: 3 };');
sub(h, "'furniture', 'glass', 'frames'].forEach", "'furniture', 'glass', 'frames', 'columns', 'doors'].forEach");
sub(h, 'parts[key] = [new THREE.Mesh(toGeo(b), new THREE.MeshStandardMaterial())];', `parts[key] = splitLevels(b, key).map(([level, lb]) => {
      const m = new THREE.Mesh(toGeo(lb), new THREE.MeshStandardMaterial());
      m.userData.level = level;
      return m;
    });`);
sub(h, 'walls: texTravertine(S),', 'walls: texTravertine(S), columns: texConcrete(S),');

/* ---------- ExplorerScene.js: new flow, exploded + elevation ---------- */
const s = open('ExplorerScene.js');
sub(s, /export const STEPS = \[[\s\S]*?\n\];/, `export const STEPS = [
  { key: 'full', title: 'Full View', sub: 'Complete building overview', active: 'all', cam: [32, 14, 34], target: [4, 5.5, 2] },
  { key: 'exploded', title: 'Exploded View', sub: 'Storey by storey breakdown', active: 'all', cam: [40, 30, 48], target: [4, 11, 0] },
  { key: 'foundation', title: 'Structure', sub: 'Reinforced concrete raft & plinth', active: ['foundation'], cam: [24, 22, 28], target: [0, -0.8, 0] },
  { key: 'columns', title: 'Columns & Beams', sub: 'Reinforced concrete frame', active: ['columns'], cam: [28, 18, 34], target: [2, 6, 0] },
  { key: 'walls', title: 'Walls', sub: 'Reinforced concrete & stone shell', active: ['walls'], cam: [-27, 16, 30], target: [0, 6, 0] },
  { key: 'floor', title: 'Floors', sub: 'Honed marble finish', active: ['floor'], cam: [14, 38, 16], target: [4, 5, 0] },
  { key: 'doors', title: 'Doors', sub: 'Entrance & sliding doors', active: ['doors'], cam: [18, 8, 34], target: [2, 3, 4] },
  { key: 'elevation', title: 'Elevation View', sub: 'Front elevation', active: ['foundation', 'walls', 'floor', 'roof', 'stairs', 'glass', 'frames', 'doors'], cam: [5, 6, 48], target: [5, 6, 0] },
  { key: 'interior', title: 'Interiors', sub: 'Furnished living spaces', active: ['furniture', 'floor'], cam: [18, 26, 26], target: [0, 5, 0] },
];`);
sub(s, "furniture: { color: '#ffffff', op: 1 },", "furniture: { color: '#ffffff', op: 1 },\n  columns: { color: '#b9b5ad', op: 1 }, doors: { color: '#2b3036', op: 1 },");
sub(s, "if (/wall|column|beam/.test(n)) return 'walls';", "if (/column|beam/.test(n)) return 'columns';\n  if (/wall/.test(n)) return 'walls';");
sub(s, 'furniture: [], glass: [], frames: [] };', 'furniture: [], glass: [], frames: [], columns: [], doors: [] };');
sub(s, 'this.fullMode = true;', 'this.fullMode = true; this.textured = true; this.lift = { v: 0 };');
sub(s, 'PerspectiveCamera(34, w / h, 3, 300)', 'PerspectiveCamera(34, w / h, 3, 600)');
sub(s, "metalness: key === 'frames' ? 0.8 : 0,", "metalness: key === 'frames' || key === 'doors' ? 0.8 : 0,");
sub(s, 'if (this.fullMode) {\n        if (p.map', 'if (this.textured) {\n        if (p.map');
sub(s, '      // a fully solid part', "      if (k === 'columns') { p.fill.opacity = t; p.edge.opacity = 0.95 * t; } // only in its own step\n      // a fully solid part");
sub(s, "this.fullMode = s.active === 'all';", "this.fullMode = s.key === 'full';\n    this.textured = this.fullMode || s.key === 'exploded';");
sub(s, "const on = s.active === 'all' || s.active.includes(k);", "const on = s.active === 'all' ? k !== 'columns' : s.active.includes(k);");
sub(s, 'const aspect = this.camera.aspect; const k = aspect < 0.7 ? 2.2 : aspect < 1 ? 1.8 : aspect < 1.4 ? 1.3 : 1.1;', `gsap.to(this.lift, {
      v: s.key === 'exploded' ? 1 : 0, duration: instant ? 0 : 1.6, ease: 'power3.inOut',
      onUpdate: () => this.group.traverse((o) => { if (o.userData.level !== undefined) o.position.y = o.userData.level * 4.5 * this.lift.v; }),
    });
    // elevation: long lens from the front, so it reads as a flat drawing
    const elev = s.key === 'elevation', fov = elev ? 14 : 34;
    this.controls.autoRotate = !this.reduced && !elev;
    gsap.to(this.camera, { fov, duration: instant ? 0 : 1.8, ease: 'power3.inOut', onUpdate: () => this.camera.updateProjectionMatrix() });
    const aspect = this.camera.aspect;
    const fit = aspect < 0.7 ? (elev ? 2.8 : 2.2) : aspect < 1 ? 1.8 : aspect < 1.4 ? 1.3 : 1.1;
    const k = fit * Math.tan(THREE.MathUtils.degToRad(17)) / Math.tan(THREE.MathUtils.degToRad(fov / 2));`);
sub(s, 'gsap.killTweensOf([this.camera.position,', 'gsap.killTweensOf([this.camera, this.lift, this.camera.position,');

/* ---------- Explorer.jsx: longer scroll for 9 steps ---------- */
const x = open('Explorer.jsx');
sub(x, "end: '+=850%'", "end: '+=950%'");
sub(x, 'window.innerHeight * 10.6', 'window.innerHeight * 11.6');

// write only if every edit matched; originals are kept as .bak
for (const f of Object.values(files)) {
  writeFileSync(f.path + '.bak', f.raw);
  writeFileSync(f.path, f.text);
  console.log('Updated', f.path);
}