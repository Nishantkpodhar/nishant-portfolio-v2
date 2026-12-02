import assert from "node:assert/strict";
import test from "node:test";

import { resolveAnalyticsFilters } from "./services/analytics-date-range.js";

test("custom analytics ranges include the requested end date as a whole UTC day", () => {
  const filters = resolveAnalyticsFilters({
    range: "custom",
    from: "2025-01-02",
    to: "2025-01-03",
    page: 1,
    limit: 20,
  });

  assert.equal(filters.from.toISOString(), "2025-01-02T00:00:00.000Z");
  assert.equal(filters.to.toISOString(), "2025-01-04T00:00:00.000Z");
});

test("analytics date range rejects impossible dates, reversed dates, and excess spans", () => {
  assert.throws(() => resolveAnalyticsFilters({
    range: "custom",
    from: "2025-02-31",
    to: "2025-03-01",
    page: 1,
    limit: 20,
  }), { code: "INVALID_DATE_RANGE" });

  assert.throws(() => resolveAnalyticsFilters({
    range: "custom",
    from: "2025-03-02",
    to: "2025-03-01",
    page: 1,
    limit: 20,
  }), { code: "INVALID_DATE_RANGE" });

  assert.throws(() => resolveAnalyticsFilters({
    range: "custom",
    from: "2024-01-01",
    to: "2025-01-01",
    page: 1,
    limit: 20,
  }), { code: "INVALID_DATE_RANGE" });
});
