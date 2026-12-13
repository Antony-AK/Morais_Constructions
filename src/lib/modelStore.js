// Local browser preview store for uploaded GLB/GLTF architectural models.
// Clearly separated from permanent server-side publishing (which requires backend storage).

const listeners = new Set();
const localModelsBySlug = new Map();

export function getLocalModels(slug) {
  return localModelsBySlug.get(slug) || [];
}

export function addLocalModel(slug, entry) {
  const existing = localModelsBySlug.get(slug) || [];
  const next = [
    {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      source: 'local-preview',
      createdAt: new Date().toISOString(),
      ...entry,
    },
    ...existing,
  ];
  localModelsBySlug.set(slug, next);
  listeners.forEach((fn) => fn(slug, next));
  return next;
}

export function removeLocalModel(slug, id) {
  const existing = localModelsBySlug.get(slug) || [];
  const target = existing.find((m) => m.id === id);
  if (target?.url?.startsWith('blob:')) {
    URL.revokeObjectURL(target.url);
  }
  const next = existing.filter((m) => m.id !== id);
  localModelsBySlug.set(slug, next);
  listeners.forEach((fn) => fn(slug, next));
  return next;
}

export function subscribeLocalModels(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
