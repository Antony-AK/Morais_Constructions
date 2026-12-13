import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildHouse } from '../lib/house';
import { addLocalModel, getLocalModels, removeLocalModel, subscribeLocalModels } from '../lib/modelStore';

/**
 * Interactive 3D Architectural Model Viewer (dynamically imported on demand).
 * Supports GLB/GLTF with Draco decompression, orbit/zoom/pan, fullscreen,
 * wireframe blueprint mode, loading progress, fallback gallery, and
 * authorised admin drag-and-drop local browser preview.
 */
export default function ModelViewer3D({
  projectSlug,
  projectName,
  modelConfig,
  fallbackGallery = [],
  allowAdminUpload = true,
}) {
  const hostRef = useRef(null);
  const stageRef = useRef(null);
  const threeRef = useRef(null);

  const [localModels, setLocalModels] = useState(() => getLocalModels(projectSlug));
  const [activeModelIdx, setActiveModelIdx] = useState(0);
  const [viewMode, setViewMode] = useState(modelConfig || localModels.length > 0 ? '3d' : 'gallery');
  const [galleryIdx, setGalleryIdx] = useState(0);

  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [polyCount, setPolyCount] = useState(modelConfig?.polyBudget || 'Procedural Massing');

  // Admin local preview state
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [publishNotice, setPublishNotice] = useState('');

  useEffect(() => {
    setLocalModels(getLocalModels(projectSlug));
    return subscribeLocalModels((slug, list) => {
      if (slug === projectSlug) setLocalModels(list);
    });
  }, [projectSlug]);

  const modelList = useMemo(() => {
    const list = [...localModels];
    if (modelConfig) {
      list.push({
        id: 'built-in-study',
        title: modelConfig.label || `${projectName} — Architectural Study`,
        description: modelConfig.scaleNote || 'Interactive structural massing study.',
        url: modelConfig.url || null,
        source: modelConfig.url ? 'published' : 'procedural',
        polyBudget: modelConfig.polyBudget || 'Procedural',
      });
    }
    return list;
  }, [localModels, modelConfig, projectName]);

  const activeModel = modelList[activeModelIdx] || modelList[0] || null;

  // Switch to 3D automatically when an admin uploads a local model
  useEffect(() => {
    if (localModels.length > 0) {
      setActiveModelIdx(0);
      setViewMode('3d');
    }
  }, [localModels.length]);

  // WebGL initialisation & cleanup
  useEffect(() => {
    if (viewMode !== '3d' || !activeModel || !hostRef.current) return undefined;

    const container = hostRef.current;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 520;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1525');

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 500);
    camera.position.set(16, 10, 18);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const hemi = new THREE.HemisphereLight(0xfbfaf7, 0x263248, 0.9);
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
    sun.position.set(14, 24, 16);
    const fill = new THREE.DirectionalLight(0x8bb4e8, 0.7);
    fill.position.set(-14, 8, -12);
    scene.add(ambient, hemi, sun, fill);

    const grid = new THREE.GridHelper(32, 32, 0x3b4d6b, 0x1d283d);
    grid.position.y = -0.01;
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.55;
    controls.minDistance = 4;
    controls.maxDistance = 65;
    controls.maxPolarAngle = Math.PI / 1.95;

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    threeRef.current = { renderer, scene, camera, controls, modelGroup, initialCam: [16, 10, 18], initialTarget: [0, 2, 0] };

    let cancelled = false;
    let dracoLoader = null;

    const fitCameraToObject = (obj) => {
      const box = new THREE.Box3().setFromObject(obj);
      if (box.isEmpty()) return;
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 12 / maxDim;
      obj.scale.multiplyScalar(scale);

      const box2 = new THREE.Box3().setFromObject(obj);
      const center = box2.getCenter(new THREE.Vector3());
      obj.position.sub(new THREE.Vector3(center.x, box2.min.y, center.z));

      const size2 = box2.getSize(new THREE.Vector3());
      const targetY = size2.y * 0.42;
      const dist = Math.max(size2.x, size2.z, size2.y) * 1.55;
      camera.position.set(dist * 0.9, dist * 0.65, dist * 1.05);
      controls.target.set(0, targetY, 0);
      controls.update();
      threeRef.current.initialCam = [camera.position.x, camera.position.y, camera.position.z];
      threeRef.current.initialTarget = [0, targetY, 0];
    };

    const countTriangles = (obj) => {
      let tris = 0;
      obj.traverse((child) => {
        if (child.isMesh && child.geometry) {
          const g = child.geometry;
          tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
        }
      });
      return Math.round(tris);
    };

    const applyWireframe = (obj, enabled) => {
      obj.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            m.wireframe = enabled;
          });
        }
      });
    };

    const loadModel = async () => {
      setError('');
      if (activeModel.url) {
        setLoading(true);
        setProgress(5);
        try {
          const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
            import('three/examples/jsm/loaders/GLTFLoader.js'),
            import('three/examples/jsm/loaders/DRACOLoader.js'),
          ]);
          if (cancelled) return;
          const loader = new GLTFLoader();
          dracoLoader = new DRACOLoader();
          dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
          loader.setDRACOLoader(dracoLoader);

          const gltf = await new Promise((resolve, reject) => {
            loader.load(
              activeModel.url,
              resolve,
              (xhr) => {
                if (xhr.total > 0) {
                  setProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
                } else {
                  setProgress((p) => (p < 85 ? p + 12 : p));
                }
              },
              reject
            );
          });

          if (cancelled) return;
          modelGroup.add(gltf.scene);
          fitCameraToObject(gltf.scene);
          applyWireframe(gltf.scene, wireframe);
          const tris = countTriangles(gltf.scene);
          setPolyCount(`${tris.toLocaleString()} triangles`);
          setProgress(100);
          setLoading(false);
        } catch (err) {
          if (!cancelled) {
            console.warn('3D model load failed:', err);
            setError('Could not parse this GLB/GLTF file. Showing fallback architectural massing.');
            setLoading(false);
            const built = buildHouse();
            modelGroup.add(built.landscape);
            Object.values(built.parts).flat().forEach((m) => modelGroup.add(m));
            fitCameraToObject(modelGroup);
          }
        }
      } else {
        // Procedural architectural massing study
        setLoading(false);
        setProgress(100);
        const built = buildHouse();
        modelGroup.add(built.landscape);
        Object.entries(built.parts).forEach(([key, meshes]) => {
          meshes.forEach((m) => {
            m.material = new THREE.MeshStandardMaterial({
              color: key === 'glass' ? '#8fbce6' : key === 'roof' ? '#B8803F' : '#EAE4D7',
              transparent: key === 'glass',
              opacity: key === 'glass' ? 0.5 : 1,
              roughness: key === 'glass' ? 0.15 : 0.78,
              metalness: key === 'frames' ? 0.65 : 0.08,
            });
            modelGroup.add(m);
          });
        });
        fitCameraToObject(modelGroup);
        applyWireframe(modelGroup, wireframe);
        setPolyCount(activeModel.polyBudget || 'Procedural Massing');
      }
    };

    loadModel();

    const ro = new ResizeObserver(() => {
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (!nw || !nh) return;
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      if (cancelled) return;
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dracoLoader?.dispose();
      controls.dispose();
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        const mat = obj.material;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => m.dispose());
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      threeRef.current = null;
    };
  }, [viewMode, activeModel?.id, activeModel?.url]);

  // Sync live toggles without re-initializing WebGL
  useEffect(() => {
    const t = threeRef.current;
    if (!t) return;
    t.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const t = threeRef.current;
    if (!t) return;
    t.modelGroup.traverse((child) => {
      if (child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          m.wireframe = wireframe;
        });
      }
    });
  }, [wireframe]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const resetCamera = () => {
    const t = threeRef.current;
    if (!t) return;
    t.camera.position.set(...t.initialCam);
    t.controls.target.set(...t.initialTarget);
    t.controls.update();
  };

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (!document.fullscreenElement) el.requestFullscreen?.();
    else document.exitFullscreen?.();
  };

  const handleFile = useCallback(
    (file) => {
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
        setError('Please upload a valid .glb or .gltf architectural model file.');
        return;
      }
      setError('');
      const objectUrl = URL.createObjectURL(file);
      addLocalModel(projectSlug, {
        title: draftTitle.trim() || file.name.replace(/\.(glb|gltf)$/i, ''),
        description: draftNotes.trim() || `Local browser preview (${(file.size / (1024 * 1024)).toFixed(2)} MB). Not yet published to server.`,
        url: objectUrl,
        fileName: file.name,
        fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        polyBudget: 'Inspecting...',
      });
      setDraftTitle('');
      setDraftNotes('');
      setPublishNotice('');
    },
    [projectSlug, draftTitle, draftNotes]
  );

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (!adminUnlocked) return;
    const file = e.dataTransfer?.files?.[0];
    handleFile(file);
  };

  const unlockAdmin = (e) => {
    e.preventDefault();
    if (passInput.trim().toLowerCase() === 'morais-admin' || passInput.trim() === '2026') {
      setAdminUnlocked(true);
      setError('');
    } else {
      setError('Invalid studio passcode. Demo passcode: morais-admin');
    }
  };

  return (
    <div ref={stageRef} className="overflow-hidden rounded-[28px] border border-[var(--line)] bg-[#0E1525] text-[var(--paper)] shadow-2xl">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
        <div className="flex flex-wrap items-center gap-3">
          <span className="eyebrow text-[var(--accent)]">Interactive 3D</span>
          <span className="text-xs text-white/40">/</span>
          <span className="text-sm font-medium text-white/90">
            {activeModel ? activeModel.title : `${projectName} — Photography Fallback`}
          </span>
          {activeModel?.source === 'local-preview' && (
            <span className="rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/15 px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-[var(--accent)]">
              Local Browser Preview
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {modelList.length > 0 && (
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-widest transition ${
                viewMode === '3d' ? 'bg-[var(--paper)] text-[var(--ink)]' : 'border border-white/15 text-white/75 hover:border-white/40'
              }`}
            >
              3D Model
            </button>
          )}
          {fallbackGallery.length > 0 && (
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-widest transition ${
                viewMode === 'gallery' ? 'bg-[var(--paper)] text-[var(--ink)]' : 'border border-white/15 text-white/75 hover:border-white/40'
              }`}
            >
              Photo Fallback ({fallbackGallery.length})
            </button>
          )}
          {allowAdminUpload && (
            <button
              type="button"
              onClick={() => setAdminOpen((o) => !o)}
              className={`rounded-full border px-3.5 py-1.5 text-[11px] uppercase tracking-widest transition ${
                adminOpen ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--ink)]' : 'border-white/20 text-white/80 hover:border-[var(--accent)]'
              }`}
            >
              {adminOpen ? 'Close Studio Upload' : 'Admin GLB Upload'}
            </button>
          )}
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative h-[420px] w-full sm:h-[540px] lg:h-[600px]">
        {viewMode === '3d' && activeModel ? (
          <>
            <div ref={hostRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

            {/* Loading Progress Overlay */}
            {loading && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0E1525]/85 backdrop-blur-sm">
                <p className="eyebrow mb-3 text-[var(--accent)]">Loading Architectural Model</p>
                <div className="h-1 w-56 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-white/60">{progress}%</p>
              </div>
            )}

            {/* Viewer Controls HUD */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex flex-wrap items-end justify-between gap-3 sm:inset-x-6 sm:bottom-5">
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-[#0B1220]/80 px-3 py-1.5 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest transition ${
                    autoRotate ? 'bg-white text-[var(--ink)]' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {autoRotate ? 'Orbiting' : 'Auto-Orbit'}
                </button>
                <button
                  type="button"
                  onClick={() => setWireframe((w) => !w)}
                  className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest transition ${
                    wireframe ? 'bg-[var(--accent)] text-[var(--ink)]' : 'text-white/70 hover:text-white'
                  }`}
                >
                  Blueprint
                </button>
                <button
                  type="button"
                  onClick={resetCamera}
                  className="rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest text-white/70 transition hover:text-white"
                >
                  Reset View
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="rounded-full px-2.5 py-1 text-[10px] uppercase tracking-widest text-white/70 transition hover:text-white"
                >
                  {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                </button>
              </div>

              <div className="pointer-events-auto hidden items-center gap-4 rounded-full border border-white/10 bg-[#0B1220]/75 px-4 py-1.5 text-[11px] text-white/65 backdrop-blur-md sm:flex">
                <span>Drag to orbit · Scroll to zoom</span>
                <span className="text-white/30">|</span>
                <span>{polyCount}</span>
              </div>
            </div>
          </>
        ) : (
          /* Fallback Image Gallery when no 3D model is available */
          <div className="relative flex h-full w-full flex-col justify-between bg-[#141821]">
            {fallbackGallery.length > 0 ? (
              <>
                <img
                  src={fallbackGallery[galleryIdx]?.src}
                  alt={fallbackGallery[galleryIdx]?.alt || projectName}
                  className="h-full w-full object-cover opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
                <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4 sm:inset-x-7">
                  <div>
                    <p className="eyebrow text-[var(--accent)]">Photography Fallback</p>
                    <p className="mt-1 text-sm text-white/90">
                      {fallbackGallery[galleryIdx]?.caption || 'No 3D GLB model published yet for this commission.'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {fallbackGallery.map((g, idx) => (
                      <button
                        key={g.src + idx}
                        type="button"
                        onClick={() => setGalleryIdx(idx)}
                        className={`h-11 w-14 overflow-hidden rounded-lg border transition ${
                          galleryIdx === idx ? 'border-[var(--accent)] scale-105' : 'border-white/25 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={g.src} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <p className="eyebrow text-[var(--accent)]">3D Model Unavailable</p>
                <p className="mt-2 max-w-md text-sm text-white/70">
                  No GLB model or fallback photographs are attached yet. Authorised administrators can upload a local GLB preview above.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Multi-model switcher & description bar */}
      {modelList.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#0B1220] px-5 py-4 sm:px-7">
          <p className="max-w-2xl text-xs leading-relaxed text-white/70">
            {activeModel?.description || 'Interactive architectural study.'}
          </p>
          {modelList.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {modelList.map((m, idx) => (
                <div key={m.id} className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1">
                  <button
                    type="button"
                    onClick={() => { setActiveModelIdx(idx); setViewMode('3d'); }}
                    className={`text-[11px] uppercase tracking-wider ${
                      idx === activeModelIdx ? 'text-[var(--accent)] font-medium' : 'text-white/75'
                    }`}
                  >
                    {m.title}
                  </button>
                  {m.source === 'local-preview' && (
                    <button
                      type="button"
                      aria-label={`Remove ${m.title}`}
                      onClick={() => removeLocalModel(projectSlug, m.id)}
                      className="ml-1 text-xs text-white/40 hover:text-red-400"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="border-t border-red-400/30 bg-red-950/60 px-6 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* Authorised Admin GLB/GLTF Drag-and-Drop Panel */}
      {adminOpen && (
        <div className="border-t border-white/15 bg-[#121A2E] p-5 sm:p-7">
          {!adminUnlocked ? (
            <form onSubmit={unlockAdmin} className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-[var(--accent)]">Authorised Studio Access</p>
                <p className="mt-1 text-sm text-white/75">
                  Enter studio passcode to upload and preview GLB/GLTF models in the browser. (Demo passcode: <code className="text-[var(--accent)]">morais-admin</code>)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Studio passcode"
                  className="rounded-full border border-white/25 bg-black/30 px-4 py-2 text-sm text-white outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-medium uppercase tracking-widest text-[var(--ink)]"
                >
                  Unlock
                </button>
              </div>
            </form>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              {/* Drag and Drop Zone */}
              <label
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  dragOver ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-white/20 hover:border-white/40'
                }`}
              >
                <input
                  type="file"
                  accept=".glb,.gltf"
                  className="sr-only"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
                <p className="eyebrow text-[var(--accent)]">Drag & Drop GLB / GLTF</p>
                <p className="mt-2 text-sm text-white/80">
                  Drop an architectural <code>.glb</code> or <code>.gltf</code> file here, or click to browse.
                </p>
                <p className="mt-1 text-xs text-white/50">
                  Supports Draco-compressed meshes. Recommended polygon budget: &lt; 150k triangles.
                </p>
              </label>

              {/* Metadata + Local vs Server Separation */}
              <div className="flex flex-col justify-between gap-3">
                <div className="grid gap-3">
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Model label (e.g. Structural Frame v2)"
                    className="w-full rounded-xl border border-white/20 bg-black/25 px-3.5 py-2 text-sm text-white outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="text"
                    value={draftNotes}
                    onChange={(e) => setDraftNotes(e.target.value)}
                    placeholder="Short architectural notes for this model"
                    className="w-full rounded-xl border border-white/20 bg-black/25 px-3.5 py-2 text-sm text-white outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[11px] text-white/55">
                    Mode: <strong className="text-white/85">Local Browser Preview</strong> (session only)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPublishNotice(
                        'Server-side publishing requires connecting an object storage bucket (e.g. S3 / R2) and model registry API. Local browser preview is active and ready.'
                      )
                    }
                    className="rounded-full border border-white/25 px-4 py-1.5 text-[11px] uppercase tracking-widest text-white/80 transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Publish to Server →
                  </button>
                </div>
                {publishNotice && (
                  <p className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3 text-xs text-[var(--cream)]">
                    {publishNotice}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
