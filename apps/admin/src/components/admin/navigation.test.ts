import assert from "node:assert/strict";
import { test } from "node:test";

import { adminNavigation } from "./navigation";

test("admin navigation includes the dashboard and all requested CMS modules", () => {
  assert.deepEqual(
    adminNavigation.map((item) => item.href),
    ["/admin", "/admin/analytics", "/admin/about", "/admin/skills", "/admin/experiences", "/admin/projects", "/admin/messages", "/admin/settings", "/admin/media"],
  );
});
