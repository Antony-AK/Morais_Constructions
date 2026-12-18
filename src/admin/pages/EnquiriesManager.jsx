import { useCallback, useEffect, useState } from 'react';
import { Search, Trash2, Eye, X, Mail, Calendar } from 'lucide-react';
import { api, getApiError } from '../../lib/api';
import ConfirmModal from '../components/ConfirmModal';

const STATUSES = ['New', 'Contacted', 'In Progress', 'Completed'];

export default function EnquiriesManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/admin/enquiries', {
        params: {
          limit: 100,
          search: search || undefined,
          status: statusFilter !== 'All' ? statusFilter : undefined,
        },
      });
      setItems(data.items || []);
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchEnquiries();
  }, [fetchEnquiries]);

  const handleUpdateSelected = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/api/admin/enquiries/${selected._id}`, {
        status: selected.status,
        internalNotes: selected.internalNotes,
      });
      setItems((prev) => prev.map((x) => (x._id === selected._id ? data.enquiry : x)));
      setSelected(null);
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
      await api.delete(`/api/admin/enquiries/${deleteTarget._id}`);
      setDeleteTarget(null);
      if (selected?._id === deleteTarget._id) setSelected(null);
      await fetchEnquiries();
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Enquiries</h2>
        <p className="mt-1 text-sm text-slate-500">
          Review client submissions from the website contact form, track status, and record internal notes.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, email, service, or message..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2B3AFF]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Service &amp; Budget</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Loading enquiries...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No enquiries found.
                  </td>
                </tr>
              ) : (
                items.map((enq) => (
                  <tr key={enq._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{enq.name}</div>
                      <div className="text-xs text-slate-500">{enq.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{enq.service}</div>
                      <div className="text-xs text-slate-500">{enq.budget}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(enq.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          enq.status === 'New'
                            ? 'bg-blue-50 text-blue-700'
                            : enq.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : enq.status === 'Contacted'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {enq.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(structuredClone(enq))}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#2B3AFF]"
                        title="View enquiry"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(enq)}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                        title="Delete enquiry"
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

      {/* View / Update Enquiry Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleUpdateSelected} className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <p className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {selected.email}</span>
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(selected.createdAt).toLocaleString()}</span>
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-sm">
                <div>
                  <span className="block text-xs text-slate-500">Service Requested</span>
                  <span className="font-semibold text-slate-900">{selected.service}</span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Approximate Budget</span>
                  <span className="font-semibold text-slate-900">{selected.budget}</span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Client Message</span>
                <p className="mt-1.5 whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800">
                  {selected.message}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Status</label>
                <select
                  value={selected.status}
                  onChange={(e) => setSelected({ ...selected, status: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Internal Notes</label>
                <textarea
                  rows={3}
                  value={selected.internalNotes || ''}
                  onChange={(e) => setSelected({ ...selected, internalNotes: e.target.value })}
                  placeholder="Add follow-up notes, site visit dates, or quotation status..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t px-6 py-4">
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Close
              </button>
              <button type="submit" disabled={saving} className="rounded-lg bg-[#101436] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2B3AFF]">
                {saving ? 'Updating...' : 'Save Status & Notes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete enquiry"
        message={`Delete the enquiry from "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
