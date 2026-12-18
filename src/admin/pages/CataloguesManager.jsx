import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Edit3, Trash2, Eye, EyeOff, Upload, FileText, X, FolderPlus } from 'lucide-react';
import { api, getApiError, uploadImageFile, uploadPdfFile } from '../../lib/api';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY_CATALOGUE = {
  id: '',
  number: '',
  title: '',
  category: 'Architectural Monographs',
  year: String(new Date().getFullYear()),
  pages: 0,
  size: '—',
  hasPdf: false,
  pdfUrl: '',
  pdfPublicId: '',
  cover: '',
  coverPublicId: '',
  summary: '',
  specs: [],
  previewPages: [],
  status: 'published',
  order: 0,
};

export default function CataloguesManager() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, catCatRes] = await Promise.all([
        api.get('/api/admin/catalogues', {
          params: {
            limit: 100,
            search: search || undefined,
            status: statusFilter !== 'All' ? statusFilter : undefined,
          },
        }),
        api.get('/api/admin/catalogue-categories'),
      ]);
      setItems(catRes.data.items || []);
      setCategories(catCatRes.data.categories || []);
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(structuredClone(EMPTY_CATALOGUE));
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const toggleStatus = async (c) => {
    const next = c.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/api/admin/catalogues/${c._id}`, { status: next });
      setItems((prev) => prev.map((x) => (x._id === c._id ? { ...x, status: next } : x)));
    } catch (err) {
      alert(getApiError(err));
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading('cover');
    try {
      const res = await uploadImageFile(file, 'catalogues/covers');
      setEditing((prev) => ({ ...prev, cover: res.url, coverPublicId: res.publicId }));
    } catch (err) {
      setFormError(getApiError(err));
    } finally {
      setUploading('');
    }
  };

  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading('pdf');
    try {
      const res = await uploadPdfFile(file, 'catalogues/pdfs');
      setEditing((prev) => ({
        ...prev,
        pdfUrl: res.url,
        pdfPublicId: res.publicId,
        hasPdf: true,
        size: res.sizeLabel || prev.size,
      }));
    } catch (err) {
      setFormError(getApiError(err));
    } finally {
      setUploading('');
    }
  };

  const handlePreviewImageUpload = async (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(`preview-${idx}`);
    try {
      const res = await uploadImageFile(file, 'catalogues/previews');
      setEditing((prev) => {
        const next = [...(prev.previewPages || [])];
        next[idx] = { ...next[idx], image: res.url, imagePublicId: res.publicId };
        return { ...prev, previewPages: next };
      });
    } catch (err) {
      setFormError(getApiError(err));
    } finally {
      setUploading('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing._id) {
        await api.put(`/api/admin/catalogues/${editing._id}`, editing);
      } else {
        await api.post('/api/admin/catalogues', editing);
      }
      setEditing(null);
      await fetchData();
    } catch (err) {
      setFormError(getApiError(err, 'Failed to save catalogue.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/catalogues/${deleteTarget._id}`);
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
      await api.post('/api/admin/catalogue-categories', { name: newCatName.trim(), order: categories.length });
      setNewCatName('');
      const res = await api.get('/api/admin/catalogue-categories');
      setCategories(res.data.categories || []);
    } catch (err) {
      alert(getApiError(err));
    }
  };

  const removeCategory = async (id) => {
    try {
      await api.delete(`/api/admin/catalogue-categories/${id}`);
      setCategories((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      alert(getApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Catalogues</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage monographs, PDF documents, cover imagery, and preview spreads.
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
              setEditing(structuredClone(EMPTY_CATALOGUE));
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#101436] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B3AFF]"
          >
            <Plus className="h-4 w-4" /> Add Catalogue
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
            placeholder="Search catalogues..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2B3AFF]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {/* List */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Edition</th>
                <th className="px-4 py-3">Category &amp; Year</th>
                <th className="px-4 py-3">PDF / Specs</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Loading catalogues...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No catalogues found.
                  </td>
                </tr>
              ) : (
                items.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 shrink-0 overflow-hidden rounded bg-slate-100">
                          {c.cover ? <img src={c.cover} alt={c.title} className="h-full w-full object-cover" /> : null}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">
                            <span className="mr-1.5 text-xs text-slate-400">#{c.number}</span>
                            {c.title}
                          </div>
                          <div className="text-xs text-slate-500">{c.previewPages?.length || 0} preview spreads</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{c.category}</div>
                      <div className="text-xs text-slate-500">{c.year} · {c.pages} pages</div>
                    </td>
                    <td className="px-4 py-3">
                      {c.pdfUrl ? (
                        <a
                          href={c.pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#2B3AFF] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" /> Uploaded PDF ({c.size})
                        </a>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {c.hasPdf ? `Dynamic Preview (${c.size})` : 'Upcoming / No PDF'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(c)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          c.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.status === 'published' ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        {c.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setEditing(structuredClone(c));
                        }}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#2B3AFF]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
          <form onSubmit={handleSave} className="my-8 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editing._id ? `Edit Catalogue: ${editing.title}` : 'New Catalogue'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {formError && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{formError}</div>}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600">Title *</label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Edition Number</label>
                  <input
                    type="text"
                    value={editing.number}
                    onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                    placeholder="01"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Category *</label>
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
                  <label className="block text-xs font-semibold text-slate-600">Year</label>
                  <input
                    type="text"
                    value={editing.year}
                    onChange={(e) => setEditing({ ...editing, year: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Pages</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.pages}
                    onChange={(e) => setEditing({ ...editing, pages: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">Summary</label>
                <textarea
                  rows={3}
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">Specifications (comma-separated)</label>
                <input
                  type="text"
                  value={(editing.specs || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      specs: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {/* Cover & PDF Uploads */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Cover Image</span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading === 'cover' ? 'Uploading...' : 'Upload'}
                      <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                    </label>
                  </div>
                  {editing.cover && <img src={editing.cover} alt="" className="mt-3 h-28 w-full rounded object-cover" />}
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">PDF Document</span>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#101436] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#2B3AFF]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading === 'pdf' ? 'Uploading...' : editing.pdfUrl ? 'Replace PDF' : 'Upload PDF'}
                      <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                    </label>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.hasPdf)}
                        onChange={(e) => setEditing({ ...editing, hasPdf: e.target.checked })}
                      />
                      <span>PDF Available for Download</span>
                    </div>
                    {editing.pdfUrl && (
                      <a href={editing.pdfUrl} target="_blank" rel="noreferrer" className="block truncate text-xs text-[#2B3AFF] underline">
                        {editing.pdfUrl}
                      </a>
                    )}
                    <input
                      type="text"
                      placeholder="File size label (e.g. 14.2 MB)"
                      value={editing.size || ''}
                      onChange={(e) => setEditing({ ...editing, size: e.target.value })}
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Preview Pages */}
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Preview Spreads</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        previewPages: [...(editing.previewPages || []), { title: '', image: '', note: '' }],
                      })
                    }
                    className="text-xs font-semibold text-[#2B3AFF]"
                  >
                    + Add Spread
                  </button>
                </div>
                <div className="space-y-3">
                  {(editing.previewPages || []).map((pp, idx) => (
                    <div key={idx} className="grid gap-2 rounded-lg border border-slate-100 p-3 sm:grid-cols-12 sm:items-center">
                      <div className="sm:col-span-2">
                        {pp.image ? <img src={pp.image} alt="" className="h-14 w-full rounded object-cover" /> : <div className="h-14 rounded bg-slate-100" />}
                        <label className="mt-1 block cursor-pointer text-center text-[11px] font-medium text-[#2B3AFF] hover:underline">
                          {uploading === `preview-${idx}` ? '...' : 'Upload img'}
                          <input type="file" accept="image/*" onChange={(e) => handlePreviewImageUpload(idx, e)} className="hidden" />
                        </label>
                      </div>
                      <div className="space-y-1.5 sm:col-span-9">
                        <input
                          type="text"
                          placeholder="Spread title"
                          value={pp.title}
                          onChange={(e) => {
                            const next = [...editing.previewPages];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setEditing({ ...editing, previewPages: next });
                          }}
                          className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Spread note"
                          value={pp.note}
                          onChange={(e) => {
                            const next = [...editing.previewPages];
                            next[idx] = { ...next[idx], note: e.target.value };
                            setEditing({ ...editing, previewPages: next });
                          }}
                          className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="text-right sm:col-span-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              previewPages: editing.previewPages.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t px-6 py-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={editing.status === 'published'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.checked ? 'published' : 'draft' })}
                />
                Published
              </label>
              <div className="flex gap-3">
                <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#101436] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2B3AFF]">
                  {saving ? 'Saving...' : 'Save Catalogue'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Categories Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-slate-900">Catalogue Categories</h3>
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
        title="Delete catalogue"
        message={`Delete "${deleteTarget?.title}"? Associated cover and PDF files not used elsewhere will be removed.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
