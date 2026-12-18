import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  BookOpen,
  MessageSquare,
  Wrench,
  Plus,
  Clock,
  ArrowRight,
  CheckCircle2,
  FileEdit,
} from 'lucide-react';
import { api, getApiError } from '../../lib/api';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/api/admin/dashboard')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Failed to load dashboard data.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const { stats, recentEnquiries = [], recentlyUpdated = [] } = data || {};

  const cards = [
    {
      label: 'Total Projects',
      value: stats?.projects?.total ?? 0,
      sub: `${stats?.projects?.published ?? 0} published · ${stats?.projects?.draft ?? 0} draft`,
      icon: Building2,
      to: '/admin/projects',
      accent: 'bg-blue-50 text-[#2B3AFF]',
    },
    {
      label: 'Published / Draft',
      value: `${stats?.projects?.published ?? 0} / ${stats?.projects?.draft ?? 0}`,
      sub: `${stats?.projects?.featured ?? 0} featured on site`,
      icon: CheckCircle2,
      to: '/admin/projects',
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Total Catalogues',
      value: stats?.catalogues?.total ?? 0,
      sub: `${stats?.catalogues?.published ?? 0} published · ${stats?.services?.total ?? 0} services`,
      icon: BookOpen,
      to: '/admin/catalogues',
      accent: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Total Enquiries',
      value: stats?.enquiries?.total ?? 0,
      sub: `${stats?.enquiries?.new ?? 0} new · ${stats?.enquiries?.inProgress ?? 0} in progress`,
      icon: MessageSquare,
      to: '/admin/enquiries',
      accent: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            Live database summary across projects, catalogues, services, and client enquiries.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/projects?new=1"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#101436] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#2B3AFF]"
          >
            <Plus className="h-3.5 w-3.5" /> New Project
          </Link>
          <Link
            to="/admin/catalogues?new=1"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> New Catalogue
          </Link>
          <Link
            to="/admin/services?new=1"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Wrench className="h-3.5 w-3.5" /> New Service
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              to={c.to}
              className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {c.label}
                </span>
                <div className={`rounded-lg p-2 ${c.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{c.value}</p>
              <p className="mt-1 text-xs text-slate-500">{c.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Two-Column Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Enquiries */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-900">Recent Enquiries</h3>
            <Link
              to="/admin/enquiries"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2B3AFF] hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No enquiries submitted yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentEnquiries.map((enq) => (
                <li key={enq._id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{enq.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {enq.service} · {enq.budget}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        enq.status === 'New'
                          ? 'bg-blue-50 text-blue-700'
                          : enq.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {enq.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recently Updated Content */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-900">Recently Updated Content</h3>
            <Link
              to="/admin/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2B3AFF] hover:underline"
            >
              Activity log <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {recentlyUpdated.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No content updates recorded yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentlyUpdated.map((item) => (
                <li key={`${item.type}-${item.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      <FileEdit className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {item.type} · {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
