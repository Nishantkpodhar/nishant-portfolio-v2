import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";

import type { AdminListData } from "@/lib/adminTypes";

import { DashboardMetricsView } from "./DashboardMetricsView";
import { getDashboardMetrics } from "./dashboardMetrics";

function list(total: number): AdminListData {
  return { items: [], pagination: { page: 1, limit: 1, total, pages: total ? 1 : 0 } };
}

test("dashboard computes requested totals from backend pagination counts", () => {
  assert.deepEqual(
    getDashboardMetrics(list(8), list(3), list(5), list(12), list(4), list(2)),
    {
      totalProjects: 8,
      publishedProjects: 3,
      draftProjects: 5,
      totalSkills: 12,
      totalExperiences: 4,
      unreadMessages: 2,
    },
  );
});

test("dashboard summary renders all metric labels, values, and module links", () => {
  const metrics = getDashboardMetrics(list(8), list(3), list(5), list(12), list(4), list(2));
  const markup = renderToStaticMarkup(createElement(DashboardMetricsView, { metrics, loading: false }));

  for (const label of ["Total projects", "Published projects", "Project drafts", "Total skills", "Experiences", "Unread messages"]) {
    assert.ok(markup.includes(label));
  }
  for (const total of [8, 3, 5, 12, 4, 2]) assert.ok(markup.includes(`>${total}<`));
  assert.ok(markup.includes('href="/admin/projects?status=published"'));
  assert.ok(markup.includes('href="/admin/messages?status=unread"'));
});
