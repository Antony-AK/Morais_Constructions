import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { gsap } from './gsap';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildHouse } from './house';
import { buildStructure } from './structure';

// Client flow: full view -> exploded -> structure -> columns & beams -> walls -> floors -> doors -> elevation -> interiors
// mode: 'full' (landscape + materials) | 'exploded' (materials, parts pulled apart) | 'arch' (blueprint) | 'elevation' (blueprint, front-on)
export const STEPS = [
  { key: 'full', mode: 'full', title: 'Full View', sub: 'Complete building overview', active: 'all', cam: [32, 14, 34], target: [4, 5.5, 2] },
  { key: 'exploded', mode: 'exploded', title: 'Exploded View', sub: 'Every building system, pulled apart', active: 'all', cam: [66, 38, 92], target: [0, 26, 8] },
  { key: 'foundation', mode: 'arch', title: 'Structure', sub: 'Foundation: reinforced concrete raft & pile caps', active: ['foundation'], cam: [24, 22, 28], target: [0, -0.8, 0] },
  { key: 'columns', mode: 'arch', title: 'Columns & Beams', sub: 'Reinforced concrete frame', active: ['columns', 'beams'], cam: [26, 20, 30], target: [1, 5, 0] },
  { key: 'walls', mode: 'arch', title: 'Walls', sub: 'Reinforced concrete & stone shell', active: ['walls'], cam: [-27, 16, 30], target: [0, 6, 0] },
  { key: 'floor', mode: 'arch', title: 'Floors', sub: 'Honed marble finish', active: ['floor'], cam: [14, 38, 16], target: [4, 5, 0] },
  { key: 'doors', mode: 'arch', title: 'Doors', sub: 'Pivot entrance & sliding glass doors', active: ['doors'], cam: [22, 9, 32], target: [2, 5, 5] },
  { key: 'elevation', mode: 'elevation', title: 'Elevation View', sub: 'Front elevation', active: 'every', fov: 14, still: true, cam: [0, 6.5, 105], target: [0, 6.2, 2] },
  { key: 'interior', mode: 'arch', title: 'Interiors', sub: 'Furnished living spaces', active: ['furniture', 'floor'], cam: [18, 26, 26], target: [0, 5, 0] },
];

const LOOK = {
  foundation: { color: '#9a968e', op: 1 }, walls: { color: '#efece6', op: 1 }, floor: { color: '#e0d8c8', op: 1 },
  roof: { color: '#c58b52', op: 1 }, stairs: { color: '#b98a57', op: 1 }, glass: { color: '#a9cdee', op: 0.45 }, frames: { color: '#2b3036', op: 1 },
  furniture: { color: '#ffffff', op: 1 },
  // inner = hidden in the normal full view, shown in the exploded and blueprint steps
  columns: { color: '#b9b4aa', op: 1, inner: true }, beams: { color: '#a29d93', op: 1, inner: true },
  doors: { color: '#4a3426', op: 1 },
};
const GHOST = new THREE.Color('#9fbfe8');
const EDGE_GHOST = new THREE.Color('#d7e7ff');
const WHITE = new THREE.Color('#ffffff');
const ARCH_EDGE = new THREE.Color('#398BFF');
const ARCH_BG = new THREE.Color('#050505');

const isMobile = () => typeof window !== 'undefined' && (window.innerWidth < 800 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches));

const classify = (name = '') => {
  const n = name.toLowerCase();
  if (/found|footing|plinth/.test(n)) return 'foundation';
  if (/stair|step/.test(n)) return 'stairs';
  if (/roof|slab_top|parapet/.test(n)) return 'roof';
  if (/floor|slab/.test(n)) return 'floor';
  if (/frame|mullion|handle/.test(n)) return 'frames';
  if (/glass|glaz|window|door/.test(n)) return 'glass';
  if (/wall|column|beam/.test(n)) return 'walls';
  return 'walls';
};

export default class ExplorerScene {
  constructor(container, { modelUrl = null, reduced = false } = {}) {
    this.container = container; this.reduced = reduced; this.running = false; this.step = 0; this.fullMode = true;
    this.mobile = isMobile(); this.wanted = false; this.disposed = false;
    this.minDt = 0; this.lastT = 0;
    this.mode = 'full'; this.exT = { t: 0 }; this.expl = {};
    const w = container.clientWidth || 800; const h = container.clientHeight || 600;
    const dpr = window.devicePixelRatio || 1;
    this.maxPR = Math.min(dpr, this.mobile ? 1.75 : 2); this.pr = this.maxPR;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: this.mobile ? 'default' : 'high-performance' });
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setSize(w, h, false); this.bw = w; this.bh = h;
    Object.assign(this.renderer.domElement.style, { width: '100%', height: '100%', display: 'block' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.0;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, w / h, 3, 420);

    // soft image-based light + a warm sun + a cool rim light; no shadow maps (shadows are baked)
    const pm = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.envRT = pm.fromScene(room, 0.04); this.scene.environment = this.envRT.texture;
    room.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); pm.dispose();
    this.scene.add(new THREE.HemisphereLight(0xdfeaff, 0x6b7a8c, 0.4));
    const sun = new THREE.DirectionalLight(0xffe6c4, 2.3); sun.position.set(12, 22, 14); this.scene.add(sun);
    const rim = new THREE.DirectionalLight(0x8fb8ff, 0.7); rim.position.set(-18, 10, -14); this.scene.add(rim);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.06, enableZoom: false, enablePan: false, autoRotate: !reduced, autoRotateSpeed: 0.35, minPolarAngle: 0.25, maxPolarAngle: Math.PI / 2.05, rotateSpeed: 0.6 });
    this.renderer.domElement.style.touchAction = 'pan-y'; // vertical swipes still scroll the page
    this.controls.addEventListener('start', () => { this.dragged = true; this.onDrag?.(); });

    this.parts = {}; this.state = {}; this.maps = {};
    this.group = new THREE.Group(); this.scene.add(this.group);
    this.ready = this.load(modelUrl);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(container);
    this.loop = this.loop.bind(this);
    this.onVis = () => { if (document.hidden) this.pause(); else if (this.wanted) this.start(); };
    document.addEventListener('visibilitychange', this.onVis);
    this.frames = 0; this.acc = 0; this.last = 0;
  }

  async load(modelUrl) {
    let built;
    if (modelUrl) {
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const gltf = await new GLTFLoader().loadAsync(modelUrl);
        const parts = { foundation: [], walls: [], floor: [], roof: [], stairs: [], furniture: [], glass: [], frames: [] };
        const root = gltf.scene; const box = new THREE.Box3().setFromObject(root); const size = box.getSize(new THREE.Vector3());
        const s = 22 / Math.max(size.x, size.z); root.scale.setScalar(s);
        const b2 = new THREE.Box3().setFromObject(root); const c = b2.getCenter(new THREE.Vector3());
        root.position.set(-c.x, -b2.min.y, -c.z);
        root.traverse((o) => { if (o.isMesh) { o.geometry = o.geometry.clone(); parts[classify(o.name || o.parent?.name)].push(o); } });
        built = { parts, landscape: new THREE.Group(), landscapeMaterials: [], root, maps: {} };
      } catch (e) { console.warn('Model failed to load, using the built-in building.', e); }
    }
    if (!built) built = buildHouse({ mobile: this.mobile });
    if (!built.root) {
      // columns, beams and doors are built here, so the building file stays as it is
      Object.entries(buildStructure()).forEach(([k, m]) => { if (!built.parts[k]) built.parts[k] = [m]; });
    }
    if (this.disposed) return;
    this.maps = built.maps || {};
    this.landscape = built.landscape; this.landMats = built.landscapeMaterials;
    this.group.add(this.landscape);
    if (built.root) this.group.add(built.root);

    Object.entries(built.parts).forEach(([key, meshes]) => {
      const look = LOOK[key]; if (!look) return;
      const map = this.maps[key] || null;
      const fill = new THREE.MeshStandardMaterial({
        color: GHOST.clone(), transparent: true, opacity: 0.05,
        roughness: key === 'glass' ? 0.08 : key === 'floor' ? 0.45 : 0.85, metalness: key === 'frames' ? 0.8 : 0, depthWrite: false,
        envMapIntensity: key === 'glass' ? 1.2 : 0.5,
        vertexColors: !!meshes[0]?.geometry?.attributes?.color,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      });
      const edge = new THREE.LineBasicMaterial({ color: EDGE_GHOST.clone(), transparent: true, opacity: 0.8 });
      // textured parts render their texture (white base) only in full view
      this.parts[key] = { fill, edge, look, map, solid: new THREE.Color(map ? '#ffffff' : look.color), hasMap: false, meshes };
      this.state[key] = { t: 0 };
      const order = (this.order = (this.order || 0) + 1) * 2;
      meshes.forEach((m) => {
        m.material = fill; m.renderOrder = order; if (!m.parent) this.group.add(m);
        const ls = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), edge);
        ls.renderOrder = order + 1; m.add(ls);
      });
    });
    this.computeExplode(!!built.root);
    this.apply();
    this.setStep(0, true);
  }

  // where each part goes in the exploded view: a vertical stack, with the add-ons pulled out to the sides
  computeExplode(disabled) {
    Object.keys(this.parts).forEach((k) => { this.expl[k] = { x: 0, y: 0, z: 0 }; });
    if (disabled) return;
    this.group.updateMatrixWorld(true);
    const gap = this.mobile ? 1.2 : 1.6; let cursor = null;
    ['foundation', 'columns', 'beams', 'floor', 'walls', 'roof'].forEach((k) => {
      if (!this.parts[k]) return;
      const b = new THREE.Box3(); this.parts[k].meshes.forEach((m) => b.expandByObject(m));
      if (b.isEmpty()) return;
      const dy = cursor === null ? 0 : cursor + gap - b.min.y;
      this.expl[k] = { x: 0, y: dy, z: 0 }; cursor = b.max.y + dy;
    });
    const wy = this.expl.walls?.y || 0, fy = this.expl.floor?.y || 0;
    const set = (k, x, y, z) => { if (this.expl[k]) this.expl[k] = { x, y, z }; };
    set('glass', 0, wy, 13); set('frames', 0, wy, 13); set('doors', 0, wy, 24);
    set('stairs', -22, fy, 0); set('furniture', 34, fy, 0);
    // overall bounds of the pulled-apart building, used to frame the camera
    this.explBox = new THREE.Box3();
    Object.entries(this.parts).forEach(([k, p]) => {
      const b = new THREE.Box3(); p.meshes.forEach((m) => b.expandByObject(m));
      const o = this.expl[k]; if (!b.isEmpty()) this.explBox.union(b.translate(new THREE.Vector3(o.x, o.y, o.z)));
    });
  }

  applyExplode() {
    const t = this.exT.t;
    Object.entries(this.parts).forEach(([k, p]) => {
      const o = this.expl[k]; if (o) p.meshes.forEach((m) => m.position.set(o.x * t, o.y * t, o.z * t));
    });
  }

  apply() {
    const elev = this.mode === 'elevation';
    Object.entries(this.parts).forEach(([k, p]) => {
      const t = this.state[k].t;
      let solid;
      if (this.fullMode) {
        if (p.map && !p.hasMap) { p.fill.map = p.map; p.fill.needsUpdate = true; p.hasMap = true; }
        p.fill.color.copy(GHOST).lerp(p.solid, t);
        p.edge.color.copy(EDGE_GHOST);
        if (p.look.inner) {
          // hidden inside the building: fades in only for the exploded view
          p.fill.opacity = t * p.look.op; solid = t > 0.98 && p.look.op === 1; p.edge.opacity = 0.35 * t;
        } else {
          p.fill.opacity = THREE.MathUtils.lerp(0.05, p.look.op, t);
          solid = t > 0.98 && p.look.op === 1;
          p.edge.opacity = THREE.MathUtils.lerp(0.8, 0.1, t);
        }
      } else {
        // Architectural mode: selected part solid white, the rest blue outlines
        // (furniture keeps its own colours and only shows its lines in the Interiors step)
        if (p.hasMap) { p.fill.map = null; p.fill.needsUpdate = true; p.hasMap = false; }
        p.fill.color.copy(WHITE);
        const see = elev && k === 'glass';          // elevation: glass stays see-through
        p.fill.opacity = see ? t * 0.3 : t;
        solid = t > 0.98 && !see;
        p.edge.color.copy(ARCH_EDGE);
        p.edge.opacity = k === 'furniture' ? 0.35 * t : 0.95;
      }
      // a fully solid part is drawn in the opaque pass: proper depth, no flicker from transparent sorting
      p.fill.depthWrite = solid;
      if (p.fill.transparent === solid) { p.fill.transparent = !solid; p.fill.needsUpdate = true; }
      p.fill.visible = p.fill.opacity > 0.004;
      p.edge.visible = p.edge.opacity > 0.02;
    });
  }

  setStep(i, instant = false) {
    this.step = i;
    const s = STEPS[i];
    const mode = s.mode || (s.active === 'all' ? 'full' : 'arch');
    this.mode = mode; this.fullMode = mode === 'full' || mode === 'exploded';
    const land = mode === 'full';
    this.scene.background = land ? null : ARCH_BG;
    this.controls.autoRotate = !this.reduced && !s.still;   // the elevation stays square-on
    const d = instant || this.reduced ? 0 : 1.2;
    Object.keys(this.parts).forEach((k) => {
      const on = s.active === 'all' ? (mode === 'exploded' || !this.parts[k].look.inner) : s.active === 'every' || s.active.includes(k);
      gsap.to(this.state[k], { t: on ? 1 : 0, duration: d, ease: 'power2.inOut', onUpdate: () => this.apply(), onComplete: () => this.apply() });
    });
    // exploded view: parts glide apart / back together
    const exGoal = mode === 'exploded' ? 1 : 0;
    gsap.killTweensOf(this.exT);
    if (instant || this.reduced) { this.exT.t = exGoal; this.applyExplode(); }
    else gsap.to(this.exT, { t: exGoal, duration: 1.8, ease: 'power3.inOut', onUpdate: () => this.applyExplode() });
    if (this.landscape) {
      const fade = (m) => { if (m.userData?.cut) m.alphaTest = Math.max(0.01, Math.min(m.userData.cut, m.opacity * 0.9)); };
      if (land) this.landscape.visible = true;
      this.landMats.forEach((m) => {
        if (!m.transparent) { m.transparent = true; m.needsUpdate = true; }
        gsap.to(m, {
          opacity: land ? 1 : 0, duration: d, onUpdate: () => fade(m),
          onComplete: () => {
            fade(m);
            if (!land) this.landscape.visible = false;
            else if (m.userData?.rest) { m.transparent = false; m.needsUpdate = true; } // opaque at rest = no sorting, less overdraw
          },
        });
      });
      if (!land && d === 0) this.landscape.visible = false;
    }
    const aspect = this.camera.aspect; let k = aspect < 0.7 ? 2.2 : aspect < 1 ? 1.8 : aspect < 1.4 ? 1.3 : 1.1;
    if (mode === 'elevation') k = aspect < 0.7 ? 2.75 : aspect < 1 ? 2.2 : aspect < 1.4 ? 1.5 : 1.15;
    let tg = new THREE.Vector3(...s.target); let cp = new THREE.Vector3(...s.cam).sub(tg).multiplyScalar(k).add(tg);
    if (mode === 'exploded' && this.explBox && !this.explBox.isEmpty()) {
      // fit the whole stack in view on any screen shape: push the camera back until every corner of its bounds is inside the frustum
      const bx = this.explBox, c = bx.getCenter(new THREE.Vector3());
      const dir = new THREE.Vector3(...s.cam).sub(new THREE.Vector3(...s.target)).normalize();
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
      const up = new THREE.Vector3().crossVectors(dir, right);
      const tanV = Math.tan(THREE.MathUtils.degToRad(17)), tanH = tanV * aspect;
      let D = 0;
      for (let n = 0; n < 8; n++) {
        const q = new THREE.Vector3(n & 1 ? bx.max.x : bx.min.x, n & 2 ? bx.max.y : bx.min.y, n & 4 ? bx.max.z : bx.min.z).sub(c);
        const depth = q.dot(dir);
        D = Math.max(D, depth + Math.abs(q.dot(right)) / tanH, depth + Math.abs(q.dot(up)) / tanV);
      }
      tg = c; cp = c.clone().addScaledVector(dir, D * 0.9);
    }
    const dur = instant ? 0 : 1.8;
    gsap.to(this.camera.position, { x: cp.x, y: cp.y, z: cp.z, duration: dur, ease: 'power3.inOut' });
    gsap.to(this.controls.target, { x: tg.x, y: tg.y, z: tg.z, duration: dur, ease: 'power3.inOut' });
    // the elevation uses a narrow lens from far away, so the facade reads flat like a drawing
    gsap.to(this.camera, { fov: s.fov || 34, duration: dur, ease: 'power3.inOut', onUpdate: () => this.camera.updateProjectionMatrix() });
  }

  resize() {
    const w = this.container.clientWidth; const h = this.container.clientHeight; if (!w || !h) return;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    // the mobile URL bar showing/hiding changes the height while scrolling: keep the drawing buffer
    // (CSS stretches it, the camera aspect keeps proportions) and only reallocate on a real change
    if (!this.bw || Math.abs(w - this.bw) > 2 || Math.abs(h - this.bh) > Math.max(160, this.bh * 0.2)) {
      this.bw = w; this.bh = h; this.renderer.setSize(w, h, false);
    }
    if (!this.running) this.renderer.render(this.scene, this.camera);
  }

  start() { if (this.running || this.disposed) return; this.running = true; this.last = 0; this.lastT = 0; this.raf = requestAnimationFrame(this.loop); }
  pause() { this.running = false; cancelAnimationFrame(this.raf); }
  setVisible(v) { this.wanted = v; if (v && !document.hidden) this.start(); else this.pause(); }

  // lowers the pixel ratio if the device can't keep up (~30fps on desktop, ~25fps on phones)
  adapt(now) {
    if (this.last) {
      this.acc += now - this.last; this.frames++;
      if (this.frames >= 40) {
        const avg = this.acc / this.frames;
        if (avg > (this.mobile ? 24 : 22) && this.pr > 1) {
          this.pr = Math.max(1, this.pr - 0.25); this.renderer.setPixelRatio(this.pr);
        }
        this.frames = 0; this.acc = 0;
      }
    }
    this.last = now;
  }

  loop(now) {
    if (!this.running) return;
    const t = now || performance.now();
    this.raf = requestAnimationFrame(this.loop);
    if (this.minDt && this.lastT && t - this.lastT < this.minDt) return; // phones: skip frames, stay smooth
    this.lastT = t;
    this.adapt(t);
    this.controls.update(); this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true; this.running = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.controls.dispose();
    document.removeEventListener('visibilitychange', this.onVis);
    gsap.killTweensOf([this.camera, this.camera.position, this.controls.target, this.exT, ...Object.values(this.state), ...(this.landMats || [])]);
    const tex = new Set(Object.values(this.maps || {}));
    this.scene.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { ['map', 'alphaMap'].forEach((k) => x[k] && tex.add(x[k])); x.dispose(); });
    });
    tex.forEach((t) => t.dispose?.());
    this.envRT?.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.renderer.domElement.remove();
  }
}