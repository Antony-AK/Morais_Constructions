import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Edit3, Trash2, Eye, EyeOff, Upload, X } from 'lucide-react';
import { api, getApiError, uploadImageFile } from '../../lib/api';
import ConfirmModal from '../components/ConfirmModal';

const EMPTY_SERVICE = {
  num: '',
  name: '',
  category: 'Construction & Trades',
  summary: '',
  image: '',
  imagePublicId: '',
  order: 0,
  status: 'published',
};

export default function ServicesManager() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/services');
      setItems(data.items || []);
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(structuredClone(EMPTY_SERVICE));
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const toggleStatus = async (s) => {
    const next = s.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/api/admin/services/${s._id}`, { status: next });
      setItems((prev) => prev.map((x) => (x._id === s._id ? { ...x, status: next } : x)));
    } catch (err) {
      alert(getApiError(err));
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadImageFile(file, 'services');
      setEditing((prev) => ({ ...prev, image: res.url, imagePublicId: res.publicId }));
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing._id) {
        await api.put(`/api/admin/services/${editing._id}`, editing);
      } else {
        await api.post('/api/admin/services', editing);
      }
      setEditing(null);
      await fetchServices();
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/services/${deleteTarget._id}`);
      setDeleteTarget(null);
      await fetchServices();
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Services</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage MORAIS service disciplines, ordering, descriptions, and imagery.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(structuredClone(EMPTY_SERVICE))}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#101436] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B3AFF]"
        >
          <Plus className="h-4 w-4" /> Add Service
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {loading ? (
          <div className="col-span-2 rounded-xl border bg-white p-8 text-center text-sm text-slate-500">
            Loading services...
          </div>
        ) : items.length === 0 ? (
          <div className="col-span-2 rounded-xl border bg-white p-8 text-center text-sm text-slate-500">
            No services found.
          </div>
        ) : (
          items.map((s) => (
            <div key={s._id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex gap-4">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {s.image ? <img src={s.image} alt={s.name} className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-400">
                      #{s.num} · {s.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleStatus(s)}
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        s.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {s.status === 'published' ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {s.status}
                    </button>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">{s.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{s.summary}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-400">Display order: {s.order}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(structuredClone(s))}
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#2B3AFF]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
                    className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleSave} className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editing._id ? `Edit Service: ${editing.name}` : 'New Service'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Number</label>
                  <input
                    type="text"
                    value={editing.num}
                    onChange={(e) => setEditing({ ...editing, num: e.target.value })}
                    placeholder="01"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600">Service Name *</label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Category</label>
                  <input
                    type="text"
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600">Order</label>
                  <input
                    type="number"
                    value={editing.order}
                    onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">Description</label>
                <textarea
                  rows={4}
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Service Image</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
                {editing.image && <img src={editing.image} alt="" className="mt-3 h-32 w-full rounded-lg object-cover" />}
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
                <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="rounded-lg bg-[#101436] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2B3AFF]">
                  {saving ? 'Saving...' : 'Save Service'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete service"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
