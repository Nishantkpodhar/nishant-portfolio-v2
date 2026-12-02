"use client";

import { Activity, CircleAlert, RefreshCw, Users, Eye, Clock3, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminApiError, adminApi } from "@/lib/api/adminApi";
import type {
  AnalyticsDeviceType,
  AnalyticsRange,
  VisitorAnalyticsOverview,
  VisitorAnalyticsQuery,
} from "@/lib/adminTypes";

function utcDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function durationLabel(seconds: number | null): string {
  if (seconds === null) return "—";
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

function TrendList<T extends { count: number }>({
  title,
  records,
  labelKey,
}: {
  title: string;
  records: T[];
  labelKey: keyof T;
}) {
  const max = Math.max(1, ...records.map((record) => Number(record.count)));
  return (
    <section className="table-card analytics-card">
      <h3>{title}</h3>
      {records.length === 0 ? (
        <p className="analytics-empty">No data for this period.</p>
      ) : (
        <div className="analytics-bars">
          {records.map((record, index) => (
            <div className="analytics-bar-row" key={`${String(record[labelKey])}-${index}`}>
              <span title={String(record[labelKey])}>{String(record[labelKey])}</span>
              <div className="analytics-bar-track">
                <span style={{ width: `${Math.max(3, (Number(record.count) / max) * 100)}%` }} />
              </div>
              <strong>{Number(record.count).toLocaleString()}</strong>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function VisitorAnalyticsWorkspace() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [from, setFrom] = useState(() => utcDateInput(new Date(Date.now() - 6 * 86400000)));
  const [to, setTo] = useState(() => utcDateInput(new Date()));
  const [countryCode, setCountryCode] = useState("");
  const [deviceType, setDeviceType] = useState<AnalyticsDeviceType | "">("");
  const [page, setPage] = useState(1);
  const [overview, setOverview] = useState<VisitorAnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (signal: { cancelled: boolean } = { cancelled: false }) => {
    setLoading(true);
    setError("");
    if (range === "custom" && (!from || !to || from > to)) {
      setLoading(false);
      setError("Choose a valid start and end date.");
      setOverview(null);
      return;
    }
    const query: VisitorAnalyticsQuery = {
      range,
      page,
      limit: 10,
      ...(range === "custom" ? { from, to } : {}),
      ...(countryCode.length === 2 ? { countryCode } : {}),
      ...(deviceType ? { deviceType } : {}),
    };
    try {
      const result = await adminApi.visitorAnalytics(query);
      if (!signal.cancelled) setOverview(result);
    } catch (loadError) {
      if (!signal.cancelled) {
        setError(
          loadError instanceof AdminApiError
            ? loadError.message
            : "Visitor analytics could not be loaded.",
        );
        setOverview(null);
      }
    } finally {
      if (!signal.cancelled) setLoading(false);
    }
  }, [countryCode, deviceType, from, page, range, to]);

  useEffect(() => {
    const signal = { cancelled: false };
    void Promise.resolve().then(() => {
      if (!signal.cancelled) void load(signal);
    });
    return () => {
      signal.cancelled = true;
    };
  }, [load]);

  const metrics = overview?.metrics;
  const recent = overview?.recentVisitors;
  const lastPage = Math.max(1, recent?.pagination.pages ?? 1);

  return (
    <div className="page-stack">
      <section className="module-intro">
        <div>
          <p className="eyebrow">PRIVACY-CONSCIOUS REPORTING</p>
          <h2>Website visitors</h2>
          <p>Aggregated visits from people who opted in to analytics. Raw IP addresses are not stored.</p>
        </div>
        <button className="button button-quiet" type="button" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} className={loading ? "spin" : ""} /> Refresh
        </button>
      </section>

      <section className="table-card analytics-filters" aria-label="Analytics filters">
        <label>
          <span>Date range</span>
          <select
            className="filter-select"
            value={range}
            onChange={(event) => {
              setRange(event.target.value as AnalyticsRange);
              setPage(1);
            }}
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="custom">Custom range</option>
          </select>
        </label>
        {range === "custom" && (
          <>
            <label>
              <span>From</span>
              <input className="filter-select" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
            </label>
            <label>
              <span>To</span>
              <input className="filter-select" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
            </label>
          </>
        )}
        <label>
          <span>Country code</span>
          <input
            className="filter-select"
            aria-label="Filter by country code"
            maxLength={2}
            placeholder="All"
            value={countryCode}
            onChange={(event) => {
              setCountryCode(event.target.value.toUpperCase().replace(/[^A-Z]/g, ""));
              setPage(1);
            }}
          />
        </label>
        <label>
          <span>Device</span>
          <select
            className="filter-select"
            value={deviceType}
            onChange={(event) => {
              setDeviceType(event.target.value as AnalyticsDeviceType | "");
              setPage(1);
            }}
          >
            <option value="">All devices</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
            <option value="tablet">Tablet</option>
            <option value="unknown">Unknown</option>
          </select>
        </label>
      </section>

      {range === "custom" && from && to && from > to && (
        <div className="table-error" role="alert">The start date must be on or before the end date.</div>
      )}

      {error && (
        <div className="table-error" role="alert">
          <CircleAlert size={18} />
          <div><strong>Could not load visitor analytics</strong><p>{error}</p></div>
          <button className="button button-quiet" type="button" onClick={() => void load()}>Retry</button>
        </div>
      )}

      <div className="stat-grid analytics-stat-grid">
        {[
          { label: "Visitors", value: metrics?.totalVisitors, icon: Users },
          { label: "Unique visitors", value: metrics?.uniqueVisitors, icon: Users },
          { label: "Page views", value: metrics?.totalPageViews, icon: Eye },
          { label: "Visitors today", value: metrics?.todayVisitors, icon: Activity },
          { label: "Returning visitors", value: metrics?.returningVisitors, icon: RotateCcw },
          { label: "Avg. session", value: durationLabel(metrics?.averageSessionDurationSeconds ?? null), icon: Clock3 },
        ].map(({ label, value, icon: Icon }) => (
          <div className="stat-card" key={label}>
            <span className="stat-icon stat-violet"><Icon size={18} aria-hidden="true" /></span>
            <span className="stat-label">{label}</span>
            <strong className="stat-value">
              {loading ? <span className="skeleton skeleton-number" /> : typeof value === "number" ? value.toLocaleString() : value}
            </strong>
          </div>
        ))}
      </div>

      {overview && (
        <>
          <div className="analytics-panel-grid">
            <TrendList title="Visitors over time" records={overview.visitorsOverTime} labelKey="date" />
            <TrendList title="Page views over time" records={overview.pageViewsOverTime} labelKey="date" />
            <TrendList title="Top pages" records={overview.topPages} labelKey="path" />
            <TrendList title="Countries" records={overview.countries} labelKey="country" />
            <TrendList title="Devices" records={overview.devices} labelKey="deviceType" />
            <TrendList title="Browsers" records={overview.browsers} labelKey="browser" />
            <TrendList title="Operating systems" records={overview.operatingSystems} labelKey="operatingSystem" />
            <TrendList title="Referrers" records={overview.referrers} labelKey="referrer" />
          </div>

          <section className="table-card">
            <div className="table-toolbar">
              <div>
                <strong>Recent visits</strong>
                <span className="table-count"> · {recent?.pagination.total ?? 0} sessions</span>
              </div>
              <div className="pagination">
                <span>Page {page} of {lastPage}</span>
                <button className="icon-button" type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((value) => Math.max(1, value - 1))}>‹</button>
                <button className="icon-button" type="button" aria-label="Next page" disabled={page >= lastPage || loading} onClick={() => setPage((value) => value + 1)}>›</button>
              </div>
            </div>
            {!recent?.items.length ? (
              <p className="analytics-empty">No opted-in visits found for this period.</p>
            ) : (
              <div className="table-scroll">
                <table className="content-table">
                  <thead>
                    <tr>
                      <th scope="col">Location</th>
                      <th scope="col">Device</th>
                      <th scope="col">Last page</th>
                      <th scope="col">Views</th>
                      <th scope="col">First seen</th>
                      <th scope="col">Last seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.items.map((visitor, index) => (
                      <tr key={`${visitor.firstSeenAt}-${visitor.lastPath}-${index}`}>
                        <td>{[visitor.city, visitor.region, visitor.country].filter(Boolean).join(", ") || "Unknown"}</td>
                        <td>{visitor.deviceType} · {visitor.browser}</td>
                        <td>{visitor.lastPath}</td>
                        <td>{visitor.pageViewCount}</td>
                        <td>{dateLabel(visitor.firstSeenAt)}</td>
                        <td>{dateLabel(visitor.lastSeenAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
