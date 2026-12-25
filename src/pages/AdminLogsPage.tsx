import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Eye,
  Globe2,
  Lock,
  LogIn,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  loadAdminAnalyticsData,
  type AdminAnalyticsBundle,
} from '../services/analyticsDb';
import {
  buildCsvExport,
  isWithinDateRange,
  mergeCountMaps,
  type AnalyticsAction,
} from '../utils/analyticsHelpers';

interface AdminLogsPageProps {
  isAdmin: boolean;
  userEmail?: string | null;
}

type DateRangeFilter = '7d' | '14d' | '30d' | 'all';
type EventCategoryFilter = 'all' | 'logins' | 'activity' | 'views';

const ACTION_LABELS: Record<AnalyticsAction, string> = {
  page_view: 'Page View',
  lab_entered: 'Entered 3D Lab',
  component_explored: 'Component Explored',
  topic_studied: 'Topic Studied',
  assembly_step: 'Assembly Step',
  quiz_completed: 'Quiz Completed',
  ai_tutor_prompt: 'AI Tutor Prompt',
};

function formatDateTimeParts(iso: string): { date: string; time: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return { date: '—', time: '—' };
  return {
    date: dt.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }),
    time: dt.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

function escapeShortId(value: string | null): string {
  if (!value) return 'Guest';
  return value.length > 14 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
}

export const AdminLogsPage: React.FC<AdminLogsPageProps> = ({ isAdmin, userEmail }) => {
  const [data, setData] = useState<AdminAnalyticsBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateRange, setDateRange] = useState<DateRangeFilter>('30d');
  const [eventFilter, setEventFilter] = useState<EventCategoryFilter>('all');
  const [userQuery, setUserQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');

  const fetchLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const bundle = await loadAdminAnalyticsData();
      setData(bundle);
    } catch (err) {
      console.error('Failed to load admin analytics:', err);
      setError(
        'Unable to load Cloud Firestore logs. Verify that you are signed in with a verified admin account and that the latest security rules are deployed.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void fetchLogs();
  }, [fetchLogs]);

  const normalizedQuery = userQuery.trim().toLowerCase();

  // Populate dropdown filters from available data
  const { availableCountries, availableRegions } = useMemo(() => {
    const countries = new Set<string>();
    const regions = new Set<string>();
    data?.loginEvents.forEach((e) => {
      countries.add(e.country);
      regions.add(e.region);
    });
    data?.activityLogs.forEach((e) => {
      countries.add(e.country);
      regions.add(e.region);
    });
    data?.visitorSessions.forEach((e) => {
      countries.add(e.country);
      regions.add(e.region);
    });
    return {
      availableCountries: Array.from(countries).sort(),
      availableRegions: Array.from(regions).sort(),
    };
  }, [data]);

  const filteredLogins = useMemo(() => {
    if (!data) return [];
    return data.loginEvents.filter((item) => {
      if (!isWithinDateRange(item.timestamp, dateRange)) return false;
      if (countryFilter !== 'all' && item.country !== countryFilter) return false;
      if (regionFilter !== 'all' && item.region !== regionFilter) return false;
      if (normalizedQuery) {
        const match =
          item.email.toLowerCase().includes(normalizedQuery) ||
          item.uid.toLowerCase().includes(normalizedQuery);
        if (!match) return false;
      }
      return true;
    });
  }, [data, dateRange, countryFilter, regionFilter, normalizedQuery]);

  const filteredActivities = useMemo(() => {
    if (!data) return [];
    return data.activityLogs.filter((item) => {
      if (!isWithinDateRange(item.timestamp, dateRange)) return false;
      if (eventFilter === 'views' && item.action !== 'page_view' && item.action !== 'lab_entered') {
        return false;
      }
      if (countryFilter !== 'all' && item.country !== countryFilter) return false;
      if (regionFilter !== 'all' && item.region !== regionFilter) return false;
      if (normalizedQuery) {
        const uidMatch = (item.uid ?? 'guest').toLowerCase().includes(normalizedQuery);
        const sessionMatch = item.sessionId.toLowerCase().includes(normalizedQuery);
        const actionMatch = item.action.toLowerCase().includes(normalizedQuery);
        const compMatch = (item.componentId ?? '').toLowerCase().includes(normalizedQuery);
        if (!uidMatch && !sessionMatch && !actionMatch && !compMatch) return false;
      }
      return true;
    });
  }, [data, dateRange, eventFilter, countryFilter, regionFilter, normalizedQuery]);

  const filteredSessions = useMemo(() => {
    if (!data) return [];
    return data.visitorSessions.filter((item) => {
      if (!isWithinDateRange(item.lastSeenAt, dateRange)) return false;
      if (countryFilter !== 'all' && item.country !== countryFilter) return false;
      if (regionFilter !== 'all' && item.region !== regionFilter) return false;
      if (normalizedQuery) {
        const match =
          (item.uid ?? 'guest').toLowerCase().includes(normalizedQuery) ||
          item.sessionId.toLowerCase().includes(normalizedQuery);
        if (!match) return false;
      }
      return true;
    });
  }, [data, dateRange, countryFilter, regionFilter, normalizedQuery]);

  const filteredDailyStats = useMemo(() => {
    if (!data) return [];
    return data.dailyStats.filter((d) => isWithinDateRange(`${d.dateKey}T23:59:59Z`, dateRange));
  }, [data, dateRange]);

  const kpis = useMemo(() => {
    const useDaily = countryFilter === 'all' && regionFilter === 'all' && !normalizedQuery;
    if (useDaily && filteredDailyStats.length > 0) {
      return {
        totalViews: filteredDailyStats.reduce((sum, d) => sum + d.totalViews, 0),
        uniqueSessions: filteredDailyStats.reduce((sum, d) => sum + d.uniqueSessions, 0),
        loggedInViews: filteredDailyStats.reduce((sum, d) => sum + d.loggedInViews, 0),
        loginCount: filteredDailyStats.reduce((sum, d) => sum + d.loginCount, 0),
      };
    }
    return {
      totalViews: filteredSessions.reduce((sum, s) => sum + s.pageViewsCount, 0),
      uniqueSessions: filteredSessions.length,
      loggedInViews: filteredActivities.filter(
        (a) => a.isAuthenticated && (a.action === 'page_view' || a.action === 'lab_entered'),
      ).length,
      loginCount: filteredLogins.filter((l) => l.eventType === 'login' || l.eventType === 'register')
        .length,
    };
  }, [
    countryFilter,
    regionFilter,
    normalizedQuery,
    filteredDailyStats,
    filteredSessions,
    filteredActivities,
    filteredLogins,
  ]);

  const topCountries = useMemo(() => {
    const useDaily = countryFilter === 'all' && regionFilter === 'all' && !normalizedQuery;
    if (useDaily && filteredDailyStats.length > 0) {
      return mergeCountMaps(filteredDailyStats.map((d) => d.byCountry)).slice(0, 8);
    }
    const counts = new Map<string, number>();
    filteredSessions.forEach((s) => {
      counts.set(s.country, (counts.get(s.country) ?? 0) + s.pageViewsCount);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [countryFilter, regionFilter, normalizedQuery, filteredDailyStats, filteredSessions]);

  const topRegions = useMemo(() => {
    const useDaily = countryFilter === 'all' && regionFilter === 'all' && !normalizedQuery;
    if (useDaily && filteredDailyStats.length > 0) {
      return mergeCountMaps(filteredDailyStats.map((d) => d.byRegion)).slice(0, 8);
    }
    const counts = new Map<string, number>();
    filteredSessions.forEach((s) => {
      counts.set(s.region, (counts.get(s.region) ?? 0) + s.pageViewsCount);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [countryFilter, regionFilter, normalizedQuery, filteredDailyStats, filteredSessions]);

  const handleExportCsv = () => {
    const headers = [
      'Category',
      'Date',
      'Time',
      'Event',
      'User Email / UID',
      'Provider / Auth',
      'Device / Route',
      'Country',
      'Region / State',
      'Details',
    ];
    const rows: Array<Array<unknown>> = [];

    if (eventFilter === 'all' || eventFilter === 'logins') {
      filteredLogins.forEach((ev) => {
        const dt = formatDateTimeParts(ev.timestamp);
        rows.push([
          'Login History',
          dt.date,
          dt.time,
          ev.eventType,
          `${ev.email} (${ev.uid})`,
          ev.provider,
          ev.deviceType,
          ev.country,
          ev.region,
          ev.userAgent,
        ]);
      });
    }

    if (eventFilter === 'all' || eventFilter === 'activity' || eventFilter === 'views') {
      filteredActivities.forEach((ev) => {
        const dt = formatDateTimeParts(ev.timestamp);
        rows.push([
          'Activity',
          dt.date,
          dt.time,
          ev.action,
          ev.uid ?? 'Guest',
          ev.isAuthenticated ? 'Authenticated' : 'Guest',
          ev.route,
          ev.country,
          ev.region,
          [ev.componentId, ev.topicId].filter(Boolean).join(' / ') || ev.sessionId,
        ]);
      });
    }

    if (eventFilter === 'all' || eventFilter === 'views') {
      filteredSessions.forEach((s) => {
        const dt = formatDateTimeParts(s.lastSeenAt);
        rows.push([
          'Visitor Session',
          dt.date,
          dt.time,
          `Views: ${s.pageViewsCount}`,
          s.uid ?? 'Guest',
          s.uid ? 'Linked Account' : 'Guest',
          s.lastRoute,
          s.country,
          s.region,
          s.referrer || 'Direct',
        ]);
      });
    }

    const csv = buildCsvExport(headers, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `technova-logs-${dateRange}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-[#0E1525] p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-white">Admin Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-400">
            Activity logs, login history, and regional visitor analytics are restricted to verified
            TECHNOVA administrators.
          </p>
        </div>
      </div>
    );
  }

  const maxCountry = topCountries[0]?.count || 1;
  const maxRegion = topRegions[0]?.count || 1;

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            Protected Owner Analytics · {userEmail || 'Verified Admin'}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Admin Activity &amp; Login History
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Privacy-safe audit history of sign-ins, lab learning events, and country/state views (no raw IPs or passwords stored).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchLogs()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E1525] px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading || !data}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Filters */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="admin-date-range" className="mb-1 block text-[11px] font-medium text-slate-400">
              Date Range
            </label>
            <select
              id="admin-date-range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
              className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="7d">Last 7 days</option>
              <option value="14d">Last 14 days</option>
              <option value="30d">Last 30 days</option>
              <option value="all">All loaded records</option>
            </select>
          </div>

          <div>
            <label htmlFor="admin-event-type" className="mb-1 block text-[11px] font-medium text-slate-400">
              Event Type
            </label>
            <select
              id="admin-event-type"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value as EventCategoryFilter)}
              className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All (Logins + Activity + Views)</option>
              <option value="logins">Logins Only</option>
              <option value="activity">Learning Activity Only</option>
              <option value="views">Website Views &amp; Sessions</option>
            </select>
          </div>

          <div>
            <label htmlFor="admin-country" className="mb-1 block text-[11px] font-medium text-slate-400">
              Country
            </label>
            <select
              id="admin-country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Countries</option>
              {availableCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-region" className="mb-1 block text-[11px] font-medium text-slate-400">
              State / Region
            </label>
            <select
              id="admin-region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-2.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All States / Regions</option>
              {availableRegions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-user-search" className="mb-1 block text-[11px] font-medium text-slate-400">
              User Email / UID
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                id="admin-user-search"
                type="search"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Filter email or UID…"
                className="w-full rounded-lg border border-slate-700 bg-[#090E1A] py-2 pr-2.5 pl-8 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* KPI Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Views</span>
            <Eye className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{loading ? '—' : kpis.totalViews.toLocaleString()}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Aggregated across selected range</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Unique Sessions</span>
            <Users className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{loading ? '—' : kpis.uniqueSessions.toLocaleString()}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Deduplicated browser tab sessions</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Login &amp; Signup Events</span>
            <LogIn className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{loading ? '—' : kpis.loginCount.toLocaleString()}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Verified Google &amp; Email auth</p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0E1525] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Logged-In Views</span>
            <Activity className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{loading ? '—' : kpis.loggedInViews.toLocaleString()}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Views from signed-in students</p>
        </div>
      </section>

      {/* Top Countries & States/Regions */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Top Countries</h2>
          </div>
          {topCountries.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No country view records in this filter window yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topCountries.map((entry) => (
                <div key={entry.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{entry.label}</span>
                    <span className="text-slate-400">{entry.count.toLocaleString()}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all"
                      style={{ width: `${Math.max(4, Math.round((entry.count / maxCountry) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-[#0E1525] p-5">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-white">Top States / Regions</h2>
          </div>
          {topRegions.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No state/region records in this filter window yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {topRegions.map((entry) => (
                <div key={entry.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{entry.label}</span>
                    <span className="text-slate-400">{entry.count.toLocaleString()}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-cyan-500 transition-all"
                      style={{ width: `${Math.max(4, Math.round((entry.count / maxRegion) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Login History Table */}
      {(eventFilter === 'all' || eventFilter === 'logins') && (
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525]">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <h2 className="text-sm font-semibold text-white">Login History</h2>
            <span className="text-xs text-slate-400">{filteredLogins.length} event(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#090E1A] text-[11px] font-semibold text-slate-400">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Device</th>
                  <th className="px-4 py-3">Country / State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {filteredLogins.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                      {loading ? 'Loading login history…' : 'No login events match the current filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredLogins.slice(0, 100).map((ev) => {
                    const dt = formatDateTimeParts(ev.timestamp);
                    return (
                      <tr key={`${ev.uid}-${ev.id}`} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-medium text-white">{dt.date}</div>
                          <div className="text-[11px] text-slate-400">{dt.time}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-100">{ev.email}</div>
                          <div className="text-[11px] text-slate-500">{escapeShortId(ev.uid)}</div>
                        </td>
                        <td className="px-4 py-3 capitalize">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              ev.eventType === 'register'
                                ? 'bg-cyan-500/15 text-cyan-300'
                                : ev.eventType === 'logout'
                                  ? 'bg-slate-700/60 text-slate-300'
                                  : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {ev.eventType}
                          </span>
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-300">
                          {ev.provider === 'google' ? 'Google' : 'Email / Password'}
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-300">{ev.deviceType}</td>
                        <td className="px-4 py-3 text-slate-300">
                          {ev.country}
                          {ev.region && ev.region !== 'Unknown' ? ` · ${ev.region}` : ''}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Recent Activity Feed */}
      {(eventFilter === 'all' || eventFilter === 'activity' || eventFilter === 'views') && (
        <section className="rounded-2xl border border-slate-800/90 bg-[#0E1525]">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <h2 className="text-sm font-semibold text-white">Recent Activity Feed</h2>
            <span className="text-xs text-slate-400">{filteredActivities.length} record(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#090E1A] text-[11px] font-semibold text-slate-400">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Route / Target</th>
                  <th className="px-4 py-3">User / Session</th>
                  <th className="px-4 py-3">Country / State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-200">
                {filteredActivities.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      {loading ? 'Loading activity feed…' : 'No activity records match the current filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredActivities.slice(0, 100).map((ev) => {
                    const dt = formatDateTimeParts(ev.timestamp);
                    const target = [ev.route, ev.componentId, ev.topicId].filter(Boolean).join(' · ');
                    return (
                      <tr key={ev.id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-medium text-white">{dt.date}</div>
                          <div className="text-[11px] text-slate-400">{dt.time}</div>
                        </td>
                        <td className="px-4 py-3 font-medium text-blue-300">
                          {ACTION_LABELS[ev.action] || ev.action}
                        </td>
                        <td className="px-4 py-3 text-slate-300">{target}</td>
                        <td className="px-4 py-3">
                          <div className="text-slate-200">
                            {ev.isAuthenticated ? escapeShortId(ev.uid) : 'Guest'}
                          </div>
                          <div className="text-[11px] text-slate-500">{escapeShortId(ev.sessionId)}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {ev.country}
                          {ev.region && ev.region !== 'Unknown' ? ` · ${ev.region}` : ''}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
