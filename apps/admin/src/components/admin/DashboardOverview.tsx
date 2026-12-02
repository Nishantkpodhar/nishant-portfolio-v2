"use client";

import {
  ArrowDownRight,
  ArrowRight,
  FolderKanban,
  Mail,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { adminApi } from "@/lib/api/adminApi";
import type { AdminListData } from "@/lib/adminTypes";

import { DashboardMetricsView } from "./DashboardMetricsView";
import { getDashboardMetrics } from "./dashboardMetrics";

type DashboardData = {
  projects: AdminListData;
  publishedProjects: AdminListData;
  draftProjects: AdminListData;
  skills: AdminListData;
  experiences: AdminListData;
  unreadMessages: AdminListData;
};

export function DashboardOverview() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projects, publishedProjects, draftProjects, skills, experiences, unreadMessages] =
        await Promise.all([
          adminApi.list("projects", { limit: 1 }),
          adminApi.list("projects", { status: "published", limit: 1 }),
          adminApi.list("projects", { status: "draft", limit: 1 }),
          adminApi.list("skills", { limit: 1 }),
          adminApi.list("experiences", { limit: 1 }),
          adminApi.list("messages", { status: "unread", limit: 1 }),
        ]);
      setData({ projects, publishedProjects, draftProjects, skills, experiences, unreadMessages });
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Dashboard data is unavailable.";
      setError(message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const metrics = data
    ? getDashboardMetrics(
        data.projects,
        data.publishedProjects,
        data.draftProjects,
        data.skills,
        data.experiences,
        data.unreadMessages,
      )
    : null;

  return (
    <div className="page-stack">
      <section className="welcome-panel">
        <div>
          <p className="eyebrow">YOUR CONTENT AT A GLANCE</p>
          <h2>Welcome to your studio</h2>
          <p>Manage your portfolio content, translations, and publishing workflow from one place.</p>
        </div>
        <button className="button button-quiet" type="button" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
        </button>
        <div className="welcome-art" aria-hidden="true"><ArrowDownRight size={114} strokeWidth={0.8} /></div>
      </section>

      {error && (
        <div className="inline-alert" role="alert">
          <span>{error}</span>
          <button type="button" className="text-button" onClick={() => void load()}>Try again</button>
        </div>
      )}

      <section aria-label="Portfolio summary">
        <div className="section-heading">
          <div><h2>Workspace overview</h2><p>Live totals from the authenticated admin API.</p></div>
        </div>
        <DashboardMetricsView metrics={metrics} loading={loading} />
      </section>

      <section className="quick-panel">
        <div className="section-heading">
          <div><h2>Continue working</h2><p>Jump into a content area to make an update.</p></div>
        </div>
        <div className="quick-links">
          <Link href="/admin/projects"><span className="quick-icon"><FolderKanban size={18} /></span><span><strong>Manage projects</strong><small>Descriptions, links, and translations</small></span><ArrowRight size={17} /></Link>
          <Link href="/admin/messages"><span className="quick-icon"><Mail size={18} /></span><span><strong>Review messages</strong><small>Read and update your inbox</small></span><ArrowRight size={17} /></Link>
          <Link href="/admin/skills"><span className="quick-icon"><Sparkles size={18} /></span><span><strong>Update skills</strong><small>Keep your expertise current</small></span><ArrowRight size={17} /></Link>
        </div>
      </section>
      <p className="footnote">Recent activity is not aggregated by the current backend API, so no activity timeline is shown.</p>
    </div>
  );
}
