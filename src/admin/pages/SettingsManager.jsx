import { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { api, getApiError, uploadImageFile } from '../../lib/api';

export default function SettingsManager() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [uploadingHero, setUploadingHero] = useState(false);

  useEffect(() => {
    api
      .get('/api/admin/settings')
      .then((res) => setSettings(res.data.settings))
      .catch((err) => alert(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleHeroUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const res = await uploadImageFile(file, 'site');
      setSettings((prev) => ({
        ...prev,
        hero: { ...(prev.hero || {}), image: res.url, imagePublicId: res.publicId },
      }));
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setUploadingHero(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const { data } = await api.put('/api/admin/settings', settings);
      setSettings(data.settings);
      setSavedMsg('Website settings updated successfully.');
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading website settings...</div>;
  if (!settings) return null;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Website Settings &amp; Homepage</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage company details, contact information, homepage hero content, and footer.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#101436] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2B3AFF] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {savedMsg}
        </div>
      )}

      {/* Company & Contact */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Company &amp; Contact Information</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Company Name</label>
            <input
              type="text"
              value={settings.name || ''}
              onChange={(e) => setSettings({ ...settings, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">Tagline</label>
            <input
              type="text"
              value={settings.tagline || ''}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Studio Email</label>
            <input
              type="email"
              value={settings.email || ''}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Primary Phone</label>
            <input
              type="text"
              value={settings.phone || ''}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Primary Contact Person</label>
            <input
              type="text"
              value={settings.contactPerson || ''}
              onChange={(e) => setSettings({ ...settings, contactPerson: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Secondary Contact Name</label>
            <input
              type="text"
              value={settings.secondaryContactName || ''}
              onChange={(e) => setSettings({ ...settings, secondaryContactName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Secondary Phone</label>
            <input
              type="text"
              value={settings.secondaryPhone || ''}
              onChange={(e) => setSettings({ ...settings, secondaryPhone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Year</label>
            <input
              type="text"
              value={settings.year || ''}
              onChange={(e) => setSettings({ ...settings, year: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Studio Address</label>
          <textarea
            rows={2}
            value={settings.address || ''}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </section>

      {/* Homepage Hero */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Homepage Hero</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Headline Line 1</label>
            <input
              type="text"
              value={settings.hero?.headlineLine1 || ''}
              onChange={(e) =>
                setSettings({ ...settings, hero: { ...settings.hero, headlineLine1: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Headline Line 2</label>
            <input
              type="text"
              value={settings.hero?.headlineLine2 || ''}
              onChange={(e) =>
                setSettings({ ...settings, hero: { ...settings.hero, headlineLine2: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600">Hero Tagline</label>
            <input
              type="text"
              value={settings.hero?.subtag || ''}
              onChange={(e) =>
                setSettings({ ...settings, hero: { ...settings.hero, subtag: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Hero Background Image</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              {uploadingHero ? 'Uploading...' : 'Upload Hero Image'}
              <input type="file" accept="image/*" onChange={handleHeroUpload} className="hidden" />
            </label>
          </div>
          {settings.hero?.image && (
            <img src={settings.hero.image} alt="" className="mt-3 h-40 w-full rounded-lg object-cover" />
          )}
        </div>
      </section>

      {/* Belief Statement & Footer */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Homepage Statement &amp; Footer</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Statement Line 1</label>
            <input
              type="text"
              value={settings.statement?.line1 || ''}
              onChange={(e) =>
                setSettings({ ...settings, statement: { ...settings.statement, line1: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Statement Line 2</label>
            <input
              type="text"
              value={settings.statement?.line2 || ''}
              onChange={(e) =>
                setSettings({ ...settings, statement: { ...settings.statement, line2: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Footer Headline Line 1</label>
            <input
              type="text"
              value={settings.footer?.headlineLine1 || ''}
              onChange={(e) =>
                setSettings({ ...settings, footer: { ...settings.footer, headlineLine1: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Footer Headline Line 2</label>
            <input
              type="text"
              value={settings.footer?.headlineLine2 || ''}
              onChange={(e) =>
                setSettings({ ...settings, footer: { ...settings.footer, headlineLine2: e.target.value } })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>
    </form>
  );
}
