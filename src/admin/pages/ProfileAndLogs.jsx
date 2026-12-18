import { useEffect, useState } from 'react';
import { Save, Activity } from 'lucide-react';
import { api, getApiError } from '../../lib/api';
import { useAdmin } from '../AdminContext';

export default function ProfileAndLogs() {
  const { admin, setAdmin } = useAdmin();
  const [name, setName] = useState(admin?.name || '');
  const [email, setEmail] = useState(admin?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    api
      .get('/api/admin/activity', { params: { limit: 30 } })
      .then((res) => setLogs(res.data.items || []))
      .finally(() => setLoadingLogs(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const { data } = await api.put('/api/auth/profile', {
        name,
        email,
        ...(newPassword ? { currentPassword, newPassword } : {}),
      });
      setAdmin(data.admin);
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Profile updated successfully.');
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Profile Form */}
      <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
        <h2 className="text-lg font-bold text-slate-900">Admin Profile &amp; Security</h2>
        {msg && <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{msg}</div>}

        <div>
          <label className="block text-xs font-semibold text-slate-600">Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <hr className="border-slate-100" />
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Change Password (Optional)</p>

        <div>
          <label className="block text-xs font-semibold text-slate-600">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#101436] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2B3AFF]"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Update Profile'}
        </button>
      </form>

      {/* Activity Logs */}
      <div className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Activity className="h-4 w-4 text-[#2B3AFF]" />
          <h2 className="text-lg font-bold text-slate-900">Activity Logs</h2>
        </div>
        {loadingLogs ? (
          <div className="p-6 text-sm text-slate-500">Loading logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No activity recorded yet.</div>
        ) : (
          <ul className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {logs.map((l) => (
              <li key={l._id} className="flex items-start justify-between gap-4 px-6 py-3.5 text-sm">
                <div>
                  <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 mr-2">
                    {l.action}
                  </span>
                  <span className="font-medium text-slate-900">{l.entityType}</span>
                  {l.entityTitle && <span className="text-slate-600"> — {l.entityTitle}</span>}
                  {l.details && <p className="mt-0.5 text-xs text-slate-500">{l.details}</p>}
                </div>
                <div className="shrink-0 text-right text-[11px] text-slate-400">
                  <div>{l.adminName}</div>
                  <div>{new Date(l.createdAt).toLocaleString()}</div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
