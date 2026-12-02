import assert from "node:assert/strict";
import test from "node:test";

import { createVisitorAnalyticsService } from "./services/visitor-analytics.service.js";

const visitorId = "123e4567-e89b-42d3-a456-426614174000";
const sessionId = "123e4567-e89b-42d3-a456-426614174001";
const eventId = "123e4567-e89b-42d3-a456-426614174002";

function createRepository() {
  const sessions = new Map<string, Record<string, unknown>>();
  const events = new Map<string, Record<string, unknown>>();
  const writes: Array<Record<string, unknown>> = [];
  const sessionUpdates: Array<{ lastSeenAt: Date; lastPath: string }> = [];
  return {
    sessions,
    events,
    writes,
    sessionUpdates,
    findSession: async (id: string) => {
      const session = sessions.get(id);
      return session ? { visitorId: String(session.visitorId) } : null;
    },
    hasVisitor: async (id: string) =>
      [...sessions.values()].some((session) => session.visitorId === id),
    ensureSession: async (value: Record<string, unknown>) => {
      if (!sessions.has(String(value.sessionId))) sessions.set(String(value.sessionId), value);
    },
    findPageView: async (id: string) => {
      const event = events.get(id);
      return event
        ? { visitorId: String(event.visitorId), sessionId: String(event.sessionId) }
        : null;
    },
    createPageView: async (value: Record<string, unknown>) => {
      writes.push(value);
      events.set(String(value.eventId), value);
    },
    countSessionPageViews: async (id: string) =>
      [...events.values()].filter((event) => event.sessionId === id).length,
    updateSessionViewCount: async (
      _id: string,
      _visitorId: string,
      count: number,
      lastSeenAt: Date,
      lastPath: string,
    ) => {
      sessionUpdates.push({ lastSeenAt, lastPath });
      const session = sessions.get(sessionId);
      if (session) Object.assign(session, { pageViewCount: count, lastSeenAt, lastPath });
    },
    getOverview: async () => ({
      pageViews: {
        totals: [{ pageViews: 2 }],
        visitorsOverTime: [],
        pageViewsOverTime: [],
        topPages: [],
        topCountries: [],
        topCities: [],
        devices: [],
        browsers: [],
        operatingSystems: [],
        referrers: [{ _id: null, count: 2 }],
      },
      sessions: {
        total: [{ count: 1 }],
        unique: [{ count: 1 }],
        returning: [],
        duration: [],
        recent: [],
      },
      todayVisitors: 1,
      totalVisitors: 1,
      uniqueVisitors: 1,
    }),
  };
}

test("page-view recording is idempotent and stores no raw IP address", async () => {
  const repository = createRepository();
  const service = createVisitorAnalyticsService(repository);
  const input = {
    eventId,
    visitorId,
    sessionId,
    path: "/en/projects/example",
    pageTitle: "Example",
    referrer: "https://referrer.example/path?private=value",
    language_id: "en" as const,
  };
  const now = new Date("2025-01-02T03:04:05.000Z");
  const context = {
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0",
    ip: "203.0.113.12",
    location: {
      country: null,
      countryCode: null,
      region: null,
      city: null,
      timezone: null,
      locationSource: null,
    },
    now,
  };

  assert.deepEqual(await service.recordPageView(input, context), { duplicate: false });
  assert.deepEqual(await service.recordPageView(input, {
    ...context,
    now: new Date("2025-01-02T04:04:05.000Z"),
  }), { duplicate: true });

  assert.equal(repository.writes.length, 1);
  assert.equal("ip" in repository.writes[0]!, false);
  assert.equal(repository.writes[0]?.referrer, "https://referrer.example");
  assert.equal(repository.sessionUpdates.length, 1);
  assert.equal(repository.sessionUpdates[0]?.lastSeenAt, now);
});

test("visitor overview retains direct traffic in referrer summaries", async () => {
  const service = createVisitorAnalyticsService(createRepository());
  const result = await service.getOverview({
    from: new Date("2025-01-01T00:00:00.000Z"),
    to: new Date("2025-01-08T00:00:00.000Z"),
    page: 1,
    limit: 20,
  }, new Date("2025-01-04T00:00:00.000Z"));

  assert.deepEqual(result.referrers, [{ referrer: "Direct / none", count: 2 }]);
  assert.equal(result.metrics.totalPageViews, 2);
});
