import {
  BriefcaseBusiness,
  CircleCheck,
  Clock3,
  FolderKanban,
  Mail,
  Sparkles,
} from "lucide-react";

import type { DashboardMetrics } from "./dashboardMetrics";

const cards: Array<{
  key: keyof DashboardMetrics;
  label: string;
  icon: typeof FolderKanban;
  href: string;
  tone: string;
  helper: string;
}> = [
  { key: "totalProjects", label: "Total projects", icon: FolderKanban, href: "/admin/projects", tone: "violet", helper: "In your workspace" },
  { key: "publishedProjects", label: "Published projects", icon: CircleCheck, href: "/admin/projects?status=published", tone: "green", helper: "Visible on the portfolio" },
  { key: "draftProjects", label: "Project drafts", icon: Clock3, href: "/admin/projects?status=draft", tone: "amber", helper: "Not public yet" },
  { key: "totalSkills", label: "Total skills", icon: Sparkles, href: "/admin/skills", tone: "blue", helper: "Across all statuses" },
  { key: "totalExperiences", label: "Experiences", icon: BriefcaseBusiness, href: "/admin/experiences", tone: "teal", helper: "Across all statuses" },
  { key: "unreadMessages", label: "Unread messages", icon: Mail, href: "/admin/messages?status=unread", tone: "rose", helper: "Needs your attention" },
];

export function DashboardMetricsView({
  metrics,
  loading,
}: {
  metrics: DashboardMetrics | null;
  loading: boolean;
}) {
  return (
    <div className="stat-grid">
      {cards.map(({ key, label, icon: Icon, href, tone, helper }) => (
        <a className="stat-card" href={href} key={key}>
          <span className={`stat-icon stat-${tone}`}><Icon size={19} aria-hidden="true" /></span>
          <span className="stat-label">{label}</span>
          <strong className="stat-value">
            {loading ? <span className="skeleton skeleton-number" /> : metrics?.[key] ?? 0}
          </strong>
          <span className="stat-helper">{helper}<span aria-hidden="true">→</span></span>
        </a>
      ))}
    </div>
  );
}
