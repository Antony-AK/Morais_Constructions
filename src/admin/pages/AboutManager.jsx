import { useEffect, useState } from 'react';
import { Save, Upload, Plus, Trash2 } from 'lucide-react';
import { api, getApiError, uploadImageFile } from '../../lib/api';

export default function AboutManager() {
  const [about, setAbout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [uploading, setUploading] = useState('');

  useEffect(() => {
    api
      .get('/api/admin/about')
      .then((res) => setAbout(res.data.about))
      .catch((err) => alert(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const uploadFieldImage = async (field, publicIdField, folder, file) => {
    if (!file) return;
    setUploading(field);
    try {
      const res = await uploadImageFile(file, folder);
      setAbout((prev) => ({ ...prev, [field]: res.url, [publicIdField]: res.publicId }));
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setUploading('');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const { data } = await api.put('/api/admin/about', about);
      setAbout(data.about);
      setSavedMsg('About page content saved successfully.');
    } catch (err) {
      alert(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading About content...</div>;
  if (!about) return null;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">About Page Content</h2>
          <p className="mt-1 text-sm text-slate-500">
            Edit studio introduction, owner profile, vision &amp; mission, values, and timeline milestones.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#101436] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2B3AFF] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {savedMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {savedMsg}
        </div>
      )}

      {/* Hero & Intro */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Hero &amp; Introduction</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Hero Headline Lines (comma-separated)</label>
            <input
              type="text"
              value={(about.heroTitleLines || []).join(', ')}
              onChange={(e) =>
                setAbout({ ...about, heroTitleLines: e.target.value.split(',').map((s) => s.trim()) })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Hero Tags (comma-separated)</label>
            <input
              type="text"
              value={(about.heroTags || []).join(', ')}
              onChange={(e) =>
                setAbout({
                  ...about,
                  heroTags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600">Introduction Paragraph</label>
          <textarea
            rows={3}
            value={about.heroIntro || ''}
            onChange={(e) => setAbout({ ...about, heroIntro: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Hero Main Image</span>
              <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#2B3AFF]">
                <Upload className="h-3.5 w-3.5" />
                {uploading === 'heroMainImage' ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    uploadFieldImage('heroMainImage', 'heroMainImagePublicId', 'about', e.target.files?.[0])
                  }
                  className="hidden"
                />
              </label>
            </div>
            {about.heroMainImage && (
              <img src={about.heroMainImage} alt="" className="mt-2 h-28 w-full rounded object-cover" />
            )}
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Hero Secondary Image</span>
              <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#2B3AFF]">
                <Upload className="h-3.5 w-3.5" />
                {uploading === 'heroSecondaryImage' ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    uploadFieldImage('heroSecondaryImage', 'heroSecondaryImagePublicId', 'about', e.target.files?.[0])
                  }
                  className="hidden"
                />
              </label>
            </div>
            {about.heroSecondaryImage && (
              <img src={about.heroSecondaryImage} alt="" className="mt-2 h-28 w-full rounded object-cover" />
            )}
          </div>
        </div>
      </section>

      {/* Owner & Company Story */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Company &amp; Leadership</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Owner / Principal Name</label>
            <input
              type="text"
              value={about.ownerName || ''}
              onChange={(e) => setAbout({ ...about, ownerName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Role / Title</label>
            <input
              type="text"
              value={about.ownerRole || ''}
              onChange={(e) => setAbout({ ...about, ownerRole: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            {about.ownerImage && (
              <img src={about.ownerImage} alt="" className="h-14 w-14 rounded-lg object-cover border" />
            )}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              {uploading === 'ownerImage' ? 'Uploading...' : 'Portrait'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  uploadFieldImage('ownerImage', 'ownerImagePublicId', 'about', e.target.files?.[0])
                }
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Lead Statement</label>
            <textarea
              rows={3}
              value={about.aboutLead || ''}
              onChange={(e) => setAbout({ ...about, aboutLead: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Company Description</label>
            <textarea
              rows={3}
              value={about.aboutBody || ''}
              onChange={(e) => setAbout({ ...about, aboutBody: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Vision</label>
            <textarea
              rows={2}
              value={about.vision || ''}
              onChange={(e) => setAbout({ ...about, vision: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Mission</label>
            <textarea
              rows={2}
              value={about.mission || ''}
              onChange={(e) => setAbout({ ...about, mission: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Values / Reasons */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Company Values ("Why choose us")</h3>
          <button
            type="button"
            onClick={() =>
              setAbout({
                ...about,
                reasons: [...(about.reasons || []), { title: '', text: '', image: '', imagePublicId: '' }],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2B3AFF]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Value
          </button>
        </div>
        <div className="space-y-3">
          {(about.reasons || []).map((r, idx) => (
            <div key={idx} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-12 sm:items-center">
              <div className="sm:col-span-3">
                <input
                  type="text"
                  placeholder="Title"
                  value={r.title}
                  onChange={(e) => {
                    const next = [...about.reasons];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setAbout({ ...about, reasons: next });
                  }}
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm font-medium"
                />
              </div>
              <div className="sm:col-span-6">
                <input
                  type="text"
                  placeholder="Description"
                  value={r.text}
                  onChange={(e) => {
                    const next = [...about.reasons];
                    next[idx] = { ...next[idx], text: e.target.value };
                    setAbout({ ...about, reasons: next });
                  }}
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-2 sm:col-span-3">
                {r.image && <img src={r.image} alt="" className="h-9 w-12 rounded object-cover" />}
                <label className="cursor-pointer rounded border px-2 py-1 text-xs font-medium hover:bg-slate-50">
                  Img
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const res = await uploadImageFile(file, 'about/reasons');
                      const next = [...about.reasons];
                      next[idx] = { ...next[idx], image: res.url, imagePublicId: res.publicId };
                      setAbout({ ...about, reasons: next });
                    }}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setAbout({ ...about, reasons: about.reasons.filter((_, i) => i !== idx) })}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
