import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Star,
  Eye,
  EyeOff,
  Upload,
  ArrowUp,
  ArrowDown,
  X,
  FolderPlus,
} from 'lucide-react';
import { api, getApiError, uploadImageFile, uploadMultipleImageFiles } from '../../lib/api';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY_PROJECT = {
  name: '',
  slug: '',
  number: '',
  client: '',
  location: '',
  year: String(new Date().getFullYear()),
  category: 'Interiors',
  scope: ['Interiors'],
  featured: false,
  status: 'published',
  order: 0,
  has3DModel: false,
  modelConfig: null,
  img: { src: '', alt: '', publicId: '' },
  blurb: '',
  concept: '',
  specs: [
    { label: 'Client', value: '' },
    { label: 'Location', value: '' },
    { label: 'Year', value: String(new Date().getFullYear()) },
    { label: 'Project Status', value: 'Finished' },
  ],
  materials: [],
  process: [
    { phase: '01 / Project Brief', text: '' },
    { phase: '02 / Design & Execution', text: '' },
    { phase: '03 / Completion', text: 'Project status: Finished.' },
  ],
  gallery: [],
};

export default function ProjectsManager() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [editing, setEditing] = useState(null); // null | project object
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, catRes] = await Promise.all([
        api.get('/api/admin/projects', {
          params: {
            limit: 100,
            search: search || undefined,
            status: statusFilter !== 'All' ? statusFilter : undefined,
            category: categoryFilter !== 'All' ? categoryFilter : undefined,
          },
        }),
        api.get('/api/admin/project-categories'),
      ]);
      setProjects(projRes.data.items || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      setError(getApiError(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(structuredClone(EMPTY_PROJECT));
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const toggleStatus = async (p) => {
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/api/admin/projects/${p._id}`, { status: nextStatus });
      setProjects((prev) => prev.map((x) => (x._id === p._id ? { ...x, status: nextStatus } : x)));
    } catch (err) {
      alert(getApiError(err));
    }
  };

  const toggleFeatured = async (p) => {
    try {
      await api.put(`/api/admin/projects/${p._id}`, { featured: !p.featured });
      setProjects((prev) => prev.map((x) => (x._id === p._id ? { ...x, featured: !p.featured } : x)));
    } catch (err) {
      alert(getApiError(err));
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setFormError('');
    try {
      const uploaded = await uploadImageFile(file, 'projects/covers');
      setEditing((prev) => ({
        ...prev,
        img: { src: uploaded.url, alt: prev.img?.alt || prev.name || 'Project cover', publicId: uploaded.publicId },
      }));
    } catch (err) {
      setFormError(getApiError(err, 'Failed to upload cover image.'));
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadingGallery(true);
    setFormError('');
    try {
      const uploaded = await uploadMultipleImageFiles(files, 'projects/gallery');
      setEditing((prev) => {
        const start = prev.gallery?.length || 0;
        const added = uploaded.map((u, idx) => ({
          src: u.url,
          publicId: u.publicId,
          alt: `${prev.name || 'MORAIS'} project view`,
          caption: `Project view ${String(start + idx + 1).padStart(2, '0')}`,
          order: start + idx,
        }));
        const nextGallery = [...(prev.gallery || []), ...added];
        const nextImg = prev.img?.src ? prev.img : added[0] ? { src: added[0].src, alt: added[0].alt, publicId: added[0].publicId } : prev.img;
        return { ...prev, gallery: nextGallery, img: nextImg };
      });
    } catch (err) {
      setFormError(getApiError(err, 'Failed to upload gallery images.'));
    } finally {
      setUploadingGallery(false);
    }
  };

  const moveGalleryItem = (idx, dir) => {
    setEditing((prev) => {
      const arr = [...(prev.gallery || [])];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, gallery: arr.map((g, i) => ({ ...g, order: i })) };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...editing,
        scope: Array.isArray(editing.scope)
          ? editing.scope
          : String(editing.scope || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
      };
      if (editing._id) {
        await api.put(`/api/admin/projects/${editing._id}`, payload);
      } else {
        await api.post('/api/admin/projects', payload);
      }
      setEditing(null);
      await fetchData();
    } catch (err) {
      setFormError(getApiError(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/projects/${deleteTarget._id}`);
      setDeleteTarget(null);
      await fetchData();
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.post('/api/admin/project-categories', { name: newCatName.trim(), order: categories.length });
      setNewCatName('');
      const res = await api.get('/api/admin/project-categories');
      setCategories(res.data.categories || []);
    } catch (err) {
      alert(getApiError(err));
    }
  };

  const removeCategory = async (id) => {
    try {
      await api.delete(`/api/admin/project-categories/${id}`);
      setCategories((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      alert(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage architectural and construction projects, galleries, specs, and 3D model links.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FolderPlus className="h-4 w-4" /> Categories
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setEditing(structuredClone(EMPTY_PROJECT));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#101436] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B3AFF]"
          >
            <Plus className="h-4 w-4" /> Add Project
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project name, client, location, or number..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2B3AFF]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2B3AFF]"
        >
          <option value="All">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#2B3AFF]"
        >
          <option value="All">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {/* Projects Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Client &amp; Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Gallery</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Loading projects...
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No projects found.
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-slate-100">
                          {p.img?.src ? (
                            <img src={p.img.src} alt={p.name} className="h-full w-full object-cover" />
                          ) : null}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">
                            <span className="mr-1.5 text-xs text-slate-400">#{p.number}</span>
                            {p.name}
                          </div>
                          <div className="text-xs text-slate-500">/{p.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{p.client || '—'}</div>
                      <div className="text-xs text-slate-500">
                        {p.location} · {p.year}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.category}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.gallery?.length || 0} photos</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleStatus(p)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            p.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {p.status === 'published' ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                          {p.status}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFeatured(p)}
                          title={p.featured ? 'Featured' : 'Mark as featured'}
                          className={`rounded p-1 ${
                            p.featured ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'
                          }`}
                        >
                          <Star className="h-4 w-4 fill-current" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setFormError('');
                            setEditing(structuredClone(p));
                          }}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#2B3AFF]"
                          title="Edit project"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                          title="Delete project"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Project Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="my-8 w-full max-w-4xl rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editing._id ? `Edit Project: ${editing.name}` : 'Create New Project'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              {/* Core Fields */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Project Name *</label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">URL Slug</label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="auto-generated-from-name"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Number</label>
                  <input
                    type="text"
                    value={editing.number}
                    onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                    placeholder="01"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Client</label>
                  <input
                    type="text"
                    value={editing.client || ''}
                    onChange={(e) => setEditing({ ...editing, client: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Location</label>
                  <input
                    type="text"
                    value={editing.location || ''}
                    onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Year</label>
                  <input
                    type="text"
                    value={editing.year || ''}
                    onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Category</label>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Scope (comma-separated)</label>
                  <input
                    type="text"
                    value={Array.isArray(editing.scope) ? editing.scope.join(', ') : editing.scope || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        scope: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-end gap-4 pb-1">
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={editing.status === 'published'}
                      onChange={(e) =>
                        setEditing({ ...editing, status: e.target.checked ? 'published' : 'draft' })
                      }
                    />
                    Published
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.featured)}
                      onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    />
                    Featured
                  </label>
                </div>
              </div>

              {/* Descriptions */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Project Description / Blurb</label>
                  <textarea
                    rows={3}
                    value={editing.blurb || ''}
                    onChange={(e) => setEditing({ ...editing, blurb: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Design Concept ("The idea")</label>
                  <textarea
                    rows={3}
                    value={editing.concept || ''}
                    onChange={(e) => setEditing({ ...editing, concept: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Cover Image */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Cover Image</h4>
                    <p className="text-xs text-slate-500">Shown in the 3D museum gallery and project hero.</p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingCover ? 'Uploading...' : 'Upload Cover'}
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                  </label>
                </div>
                {editing.img?.src && (
                  <div className="mt-3 flex items-center gap-4">
                    <img src={editing.img.src} alt="" className="h-20 w-28 rounded-lg object-cover border" />
                    <input
                      type="text"
                      value={editing.img.alt || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, img: { ...editing.img, alt: e.target.value } })
                      }
                      placeholder="Image alt text"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Gallery */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Project Gallery ({editing.gallery?.length || 0})
                    </h4>
                    <p className="text-xs text-slate-500">Upload multiple images, reorder, or edit captions.</p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#101436] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2B3AFF]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingGallery ? 'Uploading...' : 'Upload Photos'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleGalleryUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {editing.gallery?.length > 0 && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {editing.gallery.map((g, idx) => (
                      <div key={g.src + idx} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                        <img src={g.src} alt="" className="h-14 w-20 shrink-0 rounded object-cover" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <input
                            type="text"
                            value={g.caption || ''}
                            onChange={(e) => {
                              const next = [...editing.gallery];
                              next[idx] = { ...next[idx], caption: e.target.value };
                              setEditing({ ...editing, gallery: next });
                            }}
                            placeholder="Caption"
                            className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => moveGalleryItem(idx, -1)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveGalleryItem(idx, 1)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              gallery: editing.gallery.filter((_, i) => i !== idx),
                            })
                          }
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Specs, Materials, Process */}
              <div className="grid gap-4 lg:grid-cols-3">
                {/* Specs */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Specifications</h4>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          specs: [...(editing.specs || []), { label: '', value: '' }],
                        })
                      }
                      className="text-xs font-semibold text-[#2B3AFF]"
                    >
                      + Add
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(editing.specs || []).map((s, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Label"
                          value={s.label}
                          onChange={(e) => {
                            const next = [...editing.specs];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setEditing({ ...editing, specs: next });
                          }}
                          className="w-1/2 rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Value"
                          value={s.value}
                          onChange={(e) => {
                            const next = [...editing.specs];
                            next[idx] = { ...next[idx], value: e.target.value };
                            setEditing({ ...editing, specs: next });
                          }}
                          className="w-1/2 rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({ ...editing, specs: editing.specs.filter((_, i) => i !== idx) })
                          }
                          className="text-slate-400 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Materials */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Materials</h4>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          materials: [...(editing.materials || []), { name: '', detail: '' }],
                        })
                      }
                      className="text-xs font-semibold text-[#2B3AFF]"
                    >
                      + Add
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(editing.materials || []).map((m, idx) => (
                      <div key={idx} className="space-y-1 rounded border border-slate-100 p-2">
                        <div className="flex gap-1">
                          <input
                            type="text"
                            placeholder="Material name"
                            value={m.name}
                            onChange={(e) => {
                              const next = [...editing.materials];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setEditing({ ...editing, materials: next });
                            }}
                            className="flex-1 rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                materials: editing.materials.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Detail / description"
                          value={m.detail}
                          onChange={(e) => {
                            const next = [...editing.materials];
                            next[idx] = { ...next[idx], detail: e.target.value };
                            setEditing({ ...editing, materials: next });
                          }}
                          className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Process Steps */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Process Steps</h4>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          process: [...(editing.process || []), { phase: '', text: '' }],
                        })
                      }
                      className="text-xs font-semibold text-[#2B3AFF]"
                    >
                      + Add
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(editing.process || []).map((pr, idx) => (
                      <div key={idx} className="space-y-1 rounded border border-slate-100 p-2">
                        <div className="flex gap-1">
                          <input
                            type="text"
                            placeholder="Phase"
                            value={pr.phase}
                            onChange={(e) => {
                              const next = [...editing.process];
                              next[idx] = { ...next[idx], phase: e.target.value };
                              setEditing({ ...editing, process: next });
                            }}
                            className="flex-1 rounded border border-slate-200 px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                process: editing.process.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Description"
                          value={pr.text}
                          onChange={(e) => {
                            const next = [...editing.process];
                            next[idx] = { ...next[idx], text: e.target.value };
                            setEditing({ ...editing, process: next });
                          }}
                          className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Optional 3D Model */}
              <div className="rounded-xl border border-slate-200 p-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.has3DModel)}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        has3DModel: e.target.checked,
                        modelConfig: e.target.checked
                          ? editing.modelConfig || { label: '', url: '', polyBudget: '', scaleNote: '' }
                          : null,
                      })
                    }
                  />
                  Enable 3D GLB/GLTF Model Configuration
                </label>
                {editing.has3DModel && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="GLB / GLTF URL"
                      value={editing.modelConfig?.url || ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          modelConfig: { ...(editing.modelConfig || {}), url: e.target.value },
                        })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Model Label"
                      value={editing.modelConfig?.label || ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          modelConfig: { ...(editing.modelConfig || {}), label: e.target.value },
                        })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#101436] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2B3AFF] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Project'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Categories Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b">
              <h3 className="text-base font-bold text-slate-900">Project Categories</h3>
              <button type="button" onClick={() => setCatModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={addCategory} className="mt-4 flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-lg bg-[#101436] px-4 py-2 text-xs font-semibold text-white">
                Add
              </button>
            </form>
            <ul className="mt-4 divide-y divide-slate-100">
              {categories.map((c) => (
                <li key={c._id} className="flex items-center justify-between py-2 text-sm">
                  <span>{c.name}</span>
                  <button type="button" onClick={() => removeCategory(c._id)} className="text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Associated images not used elsewhere will also be removed.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
