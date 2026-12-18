import * as THREE from 'three';

/* =================================================================
   MORAIS exterior arrival: facade, sliding doors and forecourt.
   Metres. The museum's south wall is at z = 15.5; the facade sits
   just in front of it (+z), so walking in is one continuous move.
   Everything here is generated in code. No downloaded assets.
================================================================= */

// To mount your real logo above the entrance, put it in /public and
// set its path here, e.g. '/logo.png'. Left empty, none is drawn.
const LOGO_URL = '';

const FACE = 16.6;        // plane of the entrance glazing
const DOOR_W = 3.6;       // matches the opening in the museum wall
const DOOR_H = 3.2;
const BOUNDS = { x: 14, zMin: 18.5, zMax: 44 };
const RADIUS = 0.45;

// [minX, maxX, minZ, maxZ] areas a visitor cannot walk into
const BEDS = [[-17.5, -3.4, 19, 29], [3.4, 17.5, 19, 29]];
const BENCHES = [[-6.4, -4, 31.2, 31.9], [4, 6.4, 31.2, 31.9]];
const TREES = [
  [-8, 21.5, 1], [-12.5, 25.5, 1.25], [-16.5, 20, 1.1], [-15.5, 35, 1.2],
  [14.4, 20, 0.9], [16.2, 26.5, 1.15], [18.5, 31, 1.2],
];

export function exteriorBlocked(x, z) {
  if (Math.abs(x) > BOUNDS.x || z < BOUNDS.zMin || z > BOUNDS.zMax) return true;
  const solids = [...BEDS, ...BENCHES, ...TREES.map(([tx, tz]) => [tx - 0.2, tx + 0.2, tz - 0.2, tz + 0.2])];
  return solids.some((b) => Math.hypot(
    x - Math.max(b[0], Math.min(x, b[1])),
    z - Math.max(b[2], Math.min(z, b[3])),
  ) < RADIUS);
}

// Walkable route from anywhere in the forecourt to a spot on the centre line.
export function approachPath(x, z, targetZ) {
  const path = [[x, z]];
  if (Math.abs(x) >= 2.9) {
    // cross to the centre line, passing clear of the benches
    let lane = z;
    if (z > 29.4 && z < 32.6) lane = Math.abs(x) < 6.9 && z > 31.5 ? 32.7 : 29.6;
    if (lane !== z) path.push([x, lane]);
    path.push([0, lane]);
  }
  path.push([0, targetZ]);
  return path;
}

export const EXTERIOR = {
  doorZ: FACE,
  standZ: 20.4,
  // opening three-quarter views (a little closer on phones so the signage is readable)
  // starts at the far end of the road (BOUNDS.zMax is 44) so the whole facade, wings and trees fit in view
  start: (portrait) => (portrait
    ? { x: 0, z: 43.6, aim: [0, 16.6], pitch: 0.08 }
    : { x: 0, z: 43.6, aim: [0, 16.6], pitch: 0.07 }),
};

// Flat canvas lettering, letter-spaced and fitted to the canvas width.
function letteringTexture(lines, color, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.textBaseline = 'middle';
  const row = height / lines.length;
  lines.forEach(([text, weight, spacing], i) => {
    let size = row * 0.78;
    const measure = () => {
      g.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
      return [...text].reduce((sum, c) => sum + g.measureText(c).width + size * spacing, -size * spacing);
    };
    let total = measure();
    if (total > width * 0.98) { size *= (width * 0.98) / total; total = measure(); }
    let x = (width - total) / 2;
    [...text].forEach((c) => {
      g.fillText(c, x, row * (i + 0.5));
      x += g.measureText(c).width + size * spacing;
    });
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function skyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#6f9fcf');
  grad.addColorStop(0.45, '#96C8EE');
  grad.addColorStop(0.72, '#f3dcc0');
  grad.addColorStop(1, '#d9c4a4');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A clump of thin blades, instanced for all the ornamental grass.
function tuftGeometry() {
  const points = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const lean = 0.1 + (i % 4) * 0.07;
    const h = 0.55 + (i % 3) * 0.18;
    const bx = Math.cos(a) * 0.08, bz = Math.sin(a) * 0.08;
    const px = -Math.sin(a) * 0.025, pz = Math.cos(a) * 0.025;
    points.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildExterior({ mat, tiledBox, mobile }) {
  const group = new THREE.Group();
  const owned = new Set();      // disposed once the visitor is inside
  const keep = (item) => { owned.add(item); return item; };
  const standard = (color, extra) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
  const basic = (color, extra) => keep(new THREE.MeshBasicMaterial({ color, toneMapped: false, ...extra }));
  const own = {
    paving: standard('#b9ac97'),
    slab: standard('#d6c9b2', { roughness: 0.55 }),
    soil: standard('#4d5335', { roughness: 1 }),
    grass: standard('#8f9a5c', { side: THREE.DoubleSide, roughness: 1 }),
    plume: standard('#c4b27c', { side: THREE.DoubleSide, roughness: 1 }),
    leaf: standard('#6d7f49', { roughness: 1, flatShading: true }),
    trunk: standard('#6a5440'),
    bronze: standard('#3a3028', { roughness: 0.35, metalness: 0.65 }),
    glass: standard('#a9c6da', { transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.4, depthWrite: false }),
    warm: basic('#f4cf95'),
    warmSoft: basic('#e2b97f'),
    pool: basic('#ffd9a0', { transparent: true, opacity: 0.2, depthWrite: false }),
  };

  const unit = keep(new THREE.BoxGeometry(1, 1, 1));
  const add = (mesh) => { group.add(mesh); return mesh; };
  // plain block (shared geometry), bounds given as ranges
  const block = (x0, x1, y0, y1, z0, z1, material, parent = group) => {
    const mesh = new THREE.Mesh(unit, material);
    mesh.scale.set(x1 - x0, y1 - y0, z1 - z0);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    parent.add(mesh);
    return mesh;
  };
  // block with tiling stone, concrete or timber texture
  const stone = (x0, x1, y0, y1, z0, z1, material) => {
    const mesh = new THREE.Mesh(keep(tiledBox(x1 - x0, y1 - y0, z1 - z0)), material);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(mesh);
  };
  const instances = (geometry, material, list) => {
    const mesh = keep(new THREE.InstancedMesh(geometry, material, list.length));
    const dummy = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(0, ry, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    return add(mesh);
  };

  /* ---- central double-height entrance ---- */
  // lit vestibule wall around the opening into the museum
  stone(-5, -DOOR_W / 2, 0, 7.6, 15.72, 15.9, mat.wood);
  stone(DOOR_W / 2, 5, 0, 7.6, 15.72, 15.9, mat.wood);
  stone(-DOOR_W / 2, DOOR_W / 2, DOOR_H, 7.6, 15.72, 15.9, mat.wood);
  const cover = block(-DOOR_W / 2, DOOR_W / 2, 0, DOOR_H, 15.72, 15.76, own.warmSoft);
  [-4.4, -3.2, 3.2, 4.4].forEach((x) => block(x - 0.05, x + 0.05, 0.3, 7.2, 15.9, 15.94, own.warm));
  block(-4.8, 4.8, 7.3, 7.36, 15.95, 16.45, own.warm);
  block(-4.8, 4.8, 3.3, 3.36, 15.95, 16.45, own.warm);

  // fixed glazing and mullions
  [[-5, -DOOR_W / 2, 0, 7.6], [DOOR_W / 2, 5, 0, 7.6], [-DOOR_W / 2, DOOR_W / 2, DOOR_H, 7.6]]
    .forEach(([x0, x1, y0, y1]) => block(x0, x1, y0, y1, FACE - 0.02, FACE, own.glass));
  [-5, -3.4, -DOOR_W / 2, DOOR_W / 2, 3.4, 5].forEach((x) => block(x - 0.04, x + 0.04, 0, 7.6, FACE - 0.06, FACE + 0.06, own.bronze));
  block(-5, 5, DOOR_H, DOOR_H + 0.1, FACE - 0.06, FACE + 0.12, own.bronze);

  // two sliding glass doors
  const doors = [-1, 1].map((side) => {
    const leaf = new THREE.Group();
    leaf.position.set((side * DOOR_W) / 4, 0, FACE + 0.1);
    const w = DOOR_W / 2;
    const pane = block(-w / 2, w / 2, 0.04, DOOR_H, -0.015, 0.015, own.glass, leaf);
    pane.userData.door = true;
    [[-w / 2, -w / 2 + 0.07], [w / 2 - 0.07, w / 2]].forEach(([a, b]) => block(a, b, 0, DOOR_H, -0.04, 0.04, own.bronze, leaf));
    block(-w / 2, w / 2, 0, 0.14, -0.04, 0.04, own.bronze, leaf);
    block(-w / 2, w / 2, DOOR_H - 0.09, DOOR_H, -0.04, 0.04, own.bronze, leaf);
    const hx = -side * (w / 2 - 0.2);
    block(hx - 0.025, hx + 0.025, 0.7, 2.3, 0.07, 0.12, own.bronze, leaf);
    add(leaf);
    return { leaf, pane, closedX: (side * DOOR_W) / 4, openX: side * (DOOR_W * 0.74) };
  });

  // deep stone portal and roof canopy
  stone(-5.9, -5, 0, 8, 15.7, 18, mat.travertine);
  stone(5, 5.9, 0, 8, 15.7, 18, mat.travertine);
  stone(-6.4, 6.4, 8, 8.7, 15.7, 18.8, mat.concrete);
  block(-5, 5, 7.96, 8, 17.5, 17.62, own.warm);
  stone(-5, 5, 3.7, 5.9, FACE + 0.14, FACE + 0.4, mat.travertine);
  block(-4.9, 4.9, 3.66, 3.7, FACE + 0.2, FACE + 0.34, own.warm);

  /* ---- lettering ----
     Drawn as ONE crisp blended plane (plus a soft shadow plane) on a large canvas texture.
     The old version stacked 6 alpha-cut planes on a tiny texture: on phones the thin strokes
     were chopped by the cut-off and by mip-mapping, so the small text looked broken. */
  const lettering = (lines, w, h, x, y, z, color) => {
    const geometry = keep(new THREE.PlaneGeometry(w, h));
    // ~600 texels per metre, as large as phones can safely hold
    const scale = Math.min((mobile ? 3072 : 4096) / w, 600);
    const size = [Math.round(w * scale), Math.round(h * scale)];
    const face = keep(letteringTexture(lines, color, ...size));
    // the shadow reuses the same texture, just darkened by the material colour (half the GPU memory)
    [['#4a4a58', 0.02, -0.02, 0, 0.3, 4], ['#ffffff', 0, 0, 0.01, 1, 5]].forEach(([tint, dx, dy, dz, opacity, order]) => {
      const m = basic(tint, {
        map: face, transparent: true, opacity, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(geometry, m);
      mesh.position.set(x + dx, y + dy, z + dz);
      mesh.renderOrder = order;
      add(mesh);
    });
  };
  lettering([['MORAIS', 700, 0.28]], 7.4, 1.25, 0, 5.02, FACE + 0.41, '#243E80');
  lettering([['ARCHITECTURE & CONSTRUCTION', 600, 0.2]], 9.2, 0.46, 0, 4.1, FACE + 0.41, '#243E80');
  block(-3.4, 3.4, 4.4, 4.43, FACE + 0.4, FACE + 0.43, basic('#96C8EE'));
  if (LOGO_URL) {
    new THREE.TextureLoader().load(LOGO_URL, (texture) => {
      if (!owned.size) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      keep(texture);
      const h = 0.9;
      const w = (h * texture.image.width) / texture.image.height;
      const logo = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), basic('#ffffff', { map: texture, transparent: true }));
      logo.position.set(0, 6.55, FACE + 0.1);
      add(logo);
    });
  }

  /* ---- west wing: cantilevered concrete volume over warm glazing ---- */
  stone(-19, -5.9, 0, 7.2, 15.7, 16.1, mat.travertine);
  block(-17.6, -7.4, 0.5, 3.5, 16.1, 16.14, own.warmSoft);
  block(-17.6, -7.4, 0.5, 3.5, 16.22, 16.24, own.glass);
  for (let x = -17.6; x <= -7.35; x += 1.7) block(x - 0.03, x + 0.03, 0.5, 3.5, 16.2, 16.3, own.bronze);
  stone(-19.4, -7, 4, 7.7, 15.9, 17.8, mat.concrete);
  block(-18, -8.4, 5.2, 6.1, 17.8, 17.83, own.warm);
  for (let x = -18; x <= -8.35; x += 0.8) block(x - 0.04, x + 0.04, 4.9, 6.4, 17.8, 18.05, mat.travertine);

  /* ---- east wing: travertine wall, statement and slender fins ---- */
  stone(5.9, 19, 0, 6.4, 15.7, 16.4, mat.travertine);
  stone(5.9, 19.3, 6.4, 6.75, 15.7, 16.9, mat.concrete);
  lettering(
    [['AN EXHIBITION OF SPACES,', 700, 0.12], ['IDEAS & CRAFTSMANSHIP.', 700, 0.12]],
    6.4, 1.3, 9.4, 3.1, 16.41, '#243E80',
  );
  block(6.2, 12.6, 2.4, 2.43, 16.4, 16.43, basic('#96C8EE'));
  block(12.9, 18.6, 0.4, 5.9, 16.4, 16.43, own.warmSoft);
  const fins = [];
  for (let x = 12.9; x <= 18.65; x += 0.52) fins.push([x, 3.2, 16.8, 0.13, 6.4, 0.75]);
  instances(unit, mat.travertine, fins);

  // side and roof returns so the pavilion reads as a building
  stone(-19.4, -19, 0, 7.2, -15.7, 15.7, mat.travertine);
  stone(19, 19.4, 0, 6.4, -15.7, 15.7, mat.travertine);

  /* ---- forecourt ---- */
  block(-45, 45, -0.3, -0.02, 15.5, 60, own.paving);
  const slabs = [];
  for (let z = 17.2; z < 44; z += 1.25) {
    [-1.55, 0, 1.55].forEach((x) => slabs.push([x, 0, z, 1.5, 0.03, 1.18]));
  }
  instances(unit, own.slab, slabs);

  BEDS.forEach(([x0, x1, z0, z1]) => {
    block(x0, x1, 0, 0.12, z0, z1, own.soil);
    const inner = x0 < 0 ? x1 : x0;
    stone(inner - 0.18, inner + 0.18, 0, 0.5, z0, z1, mat.travertine);
    stone(x0, x1, 0, 0.5, z1 - 0.3, z1, mat.travertine);
  });

  // ornamental grasses, in repeatable pseudo-random positions
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tufts = [], plumes = [];
  const count = mobile ? 150 : 480;
  for (let i = 0; i < count; i++) {
    const [x0, x1, z0, z1] = BEDS[i % 2];
    const s = 0.65 + rnd() * 0.6;
    (i % 5 < 2 ? plumes : tufts).push([
      x0 + 0.5 + rnd() * (x1 - x0 - 1), 0.1, z0 + 0.4 + rnd() * (z1 - z0 - 1), s, s, s, rnd() * 6.3,
    ]);
  }
  const tuft = keep(tuftGeometry());
  instances(tuft, own.grass, tufts);
  instances(tuft, own.plume, plumes);

  // trees: instanced trunks and layered crowns
  const trunkGeo = keep(new THREE.CylinderGeometry(0.09, 0.14, 1, 6));
  const crownGeo = keep(new THREE.IcosahedronGeometry(1, mobile ? 0 : 1));
  const trunks = [], crowns = [];
  TREES.forEach(([x, z, s], i) => {
    trunks.push([x, 1.4 * s, z, 1, 2.8 * s, 1]);
    [[0, 3.1, 0, 1.15], [0.65, 2.7, 0.2, 0.8], [-0.55, 2.85, -0.3, 0.85], [0.1, 3.85, 0.1, 0.7]]
      .forEach(([ox, oy, oz, r]) => crowns.push([x + ox * s, oy * s, z + oz * s, r * s, r * s * 0.78, r * s, i]));
  });
  instances(trunkGeo, own.trunk, trunks);
  instances(crownGeo, own.leaf, crowns);

  BENCHES.forEach(([x0, x1, z0, z1]) => {
    stone(x0 + 0.15, x0 + 0.45, 0, 0.4, z0, z1, mat.concrete);
    stone(x1 - 0.45, x1 - 0.15, 0, 0.4, z0, z1, mat.concrete);
    stone(x0, x1, 0.4, 0.5, z0, z1, mat.wood);
  });

  // low path lights with simulated pools of light (no real lamps)
  const posts = [], caps = [], pools = [];
  for (let z = 19.6; z <= 28.5; z += 2.2) {
    [-3.12, 3.12].forEach((x) => {
      posts.push([x, 0.28, z, 0.1, 0.56, 0.1]);
      caps.push([x, 0.6, z, 0.12, 0.08, 0.12]);
      pools.push([x * 0.9, 0.025, z, 1, 1, 1]);
    });
  }
  instances(unit, own.bronze, posts);
  instances(unit, own.warm, caps);
  const poolGeo = keep(new THREE.CircleGeometry(0.55, 20));
  poolGeo.rotateX(-Math.PI / 2);
  instances(poolGeo, own.pool, pools);

  /* ---- closed doors seen from inside, after the visitor has entered ---- */
  const closer = new THREE.Group();
  const frosted = new THREE.MeshBasicMaterial({ color: '#c9dbe8' });
  const frame = new THREE.MeshStandardMaterial({ color: '#3a3028', roughness: 0.4, metalness: 0.6 });
  const closerGeo = new THREE.BoxGeometry(1, 1, 1);
  const bar = (x, y, w, h, material, z) => {
    const mesh = new THREE.Mesh(closerGeo, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 0.04);
    closer.add(mesh);
  };
  bar(0, DOOR_H / 2, DOOR_W, DOOR_H, frosted, 15.46);
  [-DOOR_W / 2 + 0.04, 0, DOOR_W / 2 - 0.04].forEach((x) => bar(x, DOOR_H / 2, 0.09, DOOR_H, frame, 15.42));
  [0.07, DOOR_H - 0.05].forEach((y) => bar(0, y, DOOR_W, 0.12, frame, 15.42));
  closer.visible = false;

  const sky = keep(skyTexture());

  return {
    group,
    sky,
    closer,
    cover,
    doors,
    doorTargets: doors.map((d) => d.pane),
    dispose() {
      group.removeFromParent();
      owned.forEach((item) => item.dispose());
      owned.clear();
    },
  };
}