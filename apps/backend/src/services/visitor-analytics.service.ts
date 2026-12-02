import { PageViewModel } from "../models/page-view.model.js";
import type { PageView } from "../models/page-view.model.js";
import { VisitorSessionModel } from "../models/visitor-session.model.js";
import type { VisitorDeviceType, VisitorSession } from "../models/visitor-session.model.js";
import type { PortfolioLocale } from "../models/model.types.js";
import { ApiError } from "../utils/api-error.js";
import type { GeoLocation } from "./geo-location.service.js";
import { normalizePagePath, normalizeReferrer, parseVisitorAgent } from "./visitor-metadata.js";
import type { PageViewSubmission } from "../validators/public.schemas.js";

export interface AnalyticsFilters {
  from: Date;
  to: Date;
  countryCode?: string;
  deviceType?: VisitorDeviceType;
  page: number;
  limit: number;
}

interface AnalyticsBucket {
  _id: string | null;
  count: number;
  countryCode?: string | null;
  country?: string | null;
  region?: string | null;
  city?: string | null;
}

interface PageViewFacets {
  totals: Array<{ pageViews: number }>;
  visitorsOverTime: AnalyticsBucket[];
  pageViewsOverTime: AnalyticsBucket[];
  topPages: AnalyticsBucket[];
  topCountries: AnalyticsBucket[];
  topCities: AnalyticsBucket[];
  devices: AnalyticsBucket[];
  browsers: AnalyticsBucket[];
  operatingSystems: AnalyticsBucket[];
  referrers: AnalyticsBucket[];
}

interface VisitorSessionSummary {
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  browser: string;
  operatingSystem: string;
  deviceType: VisitorDeviceType;
  pageViewCount: number;
  referrer: string | null;
  firstSeenAt: Date;
  lastSeenAt: Date;
  lastPath: string;
  isReturningVisitor: boolean;
}

interface SessionFacets {
  total: Array<{ count: number }>;
  unique: Array<{ count: number }>;
  returning: Array<{ count: number }>;
  duration: Array<{ averageMilliseconds: number }>;
  recent: VisitorSessionSummary[];
}

interface VisitorAnalyticsRepository {
  findSession(sessionId: string): Promise<Pick<VisitorSession, "visitorId"> | null>;
  hasVisitor(visitorId: string): Promise<boolean>;
  ensureSession(value: Record<string, unknown>): Promise<void>;
  findPageView(eventId: string): Promise<Pick<PageView, "visitorId" | "sessionId"> | null>;
  createPageView(value: Record<string, unknown>): Promise<void>;
  countSessionPageViews(sessionId: string): Promise<number>;
  updateSessionViewCount(
    sessionId: string,
    visitorId: string,
    count: number,
    lastSeenAt: Date,
    lastPath: string,
  ): Promise<void>;
  getOverview(filters: AnalyticsFilters, today: { from: Date; to: Date }): Promise<{
    pageViews: PageViewFacets;
    sessions: SessionFacets;
    todayVisitors: number;
    totalVisitors: number;
    uniqueVisitors: number;
  }>;
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

function getCount(value: Array<{ count: number }> | undefined): number {
  return value?.[0]?.count ?? 0;
}

function getPageViewMatch(filters: AnalyticsFilters): Record<string, unknown> {
  return {
    createdAt: { $gte: filters.from, $lt: filters.to },
    ...(filters.countryCode ? { countryCode: filters.countryCode } : {}),
    ...(filters.deviceType ? { deviceType: filters.deviceType } : {}),
  };
}

function getSessionMatch(
  filters: AnalyticsFilters,
  timeRange: { from: Date; to: Date },
): Record<string, unknown> {
  return {
    firstSeenAt: { $gte: timeRange.from, $lt: timeRange.to },
    ...(filters.countryCode ? { countryCode: filters.countryCode } : {}),
    ...(filters.deviceType ? { deviceType: filters.deviceType } : {}),
  };
}

const visitorAnalyticsRepository: VisitorAnalyticsRepository = {
  async findSession(sessionId) {
    const record = await VisitorSessionModel.findOne({ sessionId }).select("visitorId").lean().exec();
    return record ? { visitorId: record.visitorId } : null;
  },
  async hasVisitor(visitorId) {
    return Boolean(await VisitorSessionModel.exists({ visitorId }).exec());
  },
  async ensureSession(value) {
    const sessionId = String(value.sessionId);
    const visitorId = String(value.visitorId);
    try {
      await VisitorSessionModel.updateOne(
        { sessionId, visitorId },
        { $setOnInsert: value },
        { upsert: true },
      ).exec();
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      const existing = await VisitorSessionModel.findOne({ sessionId }).select("visitorId").lean().exec();
      if (existing?.visitorId !== visitorId) {
        throw new ApiError(409, "Visitor session is invalid", "SESSION_CONFLICT");
      }
    }
  },
  async findPageView(eventId) {
    const record = await PageViewModel.findOne({ eventId })
      .select("visitorId sessionId")
      .lean()
      .exec();
    return record ? { visitorId: record.visitorId, sessionId: record.sessionId } : null;
  },
  async createPageView(value) {
    await PageViewModel.create(value as Partial<PageView>);
  },
  countSessionPageViews: (sessionId) => PageViewModel.countDocuments({ sessionId }).exec(),
  async updateSessionViewCount(sessionId, visitorId, count, lastSeenAt, lastPath) {
    await VisitorSessionModel.updateOne(
      { sessionId, visitorId },
      {
        $max: { pageViewCount: count },
        $set: { lastSeenAt, lastPath },
      },
    ).exec();
  },
  async getOverview(filters, today) {
    const pageViewMatch = getPageViewMatch(filters);
    const dateForTrend = {
      $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" },
    };
    const [pageViewResults, sessionResults, todayResults] = await Promise.all([
      PageViewModel.aggregate<PageViewFacets>([
        { $match: pageViewMatch },
        {
          $facet: {
            totals: [{ $count: "pageViews" }],
            visitorsOverTime: [
              { $group: { _id: { day: dateForTrend, visitorId: "$visitorId" } } },
              { $group: { _id: "$_id.day", count: { $sum: 1 } } },
              { $sort: { _id: 1 } },
            ],
            pageViewsOverTime: [
              { $group: { _id: dateForTrend, count: { $sum: 1 } } },
              { $sort: { _id: 1 } },
            ],
            topPages: [
              { $group: { _id: "$path", count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 10 },
            ],
            topCountries: [
              {
                $group: {
                  _id: "$countryCode",
                  country: { $first: "$country" },
                  count: { $sum: 1 },
                },
              },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 10 },
            ],
            topCities: [
              {
                $group: {
                  _id: { city: "$city", countryCode: "$countryCode", region: "$region" },
                  count: { $sum: 1 },
                },
              },
              { $sort: { count: -1, "_id.city": 1 } },
              { $limit: 10 },
            ],
            devices: [
              { $group: { _id: "$deviceType", count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
            ],
            browsers: [
              { $group: { _id: "$browser", count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 10 },
            ],
            operatingSystems: [
              { $group: { _id: "$operatingSystem", count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 10 },
            ],
            referrers: [
              { $group: { _id: "$referrer", count: { $sum: 1 } } },
              { $sort: { count: -1, _id: 1 } },
              { $limit: 10 },
            ],
          },
        },
      ]).exec(),
      VisitorSessionModel.aggregate<SessionFacets>([
        { $match: getSessionMatch(filters, filters) },
        {
          $facet: {
            total: [{ $count: "count" }],
            unique: [{ $group: { _id: "$visitorId" } }, { $count: "count" }],
            returning: [
              { $match: { isReturningVisitor: true } },
              { $group: { _id: "$visitorId" } },
              { $count: "count" },
            ],
            duration: [
              { $match: { pageViewCount: { $gte: 2 } } },
              {
                $group: {
                  _id: null,
                  averageMilliseconds: {
                    $avg: { $subtract: ["$lastSeenAt", "$firstSeenAt"] },
                  },
                },
              },
            ],
            recent: [
              { $sort: { lastSeenAt: -1 } },
              { $skip: (filters.page - 1) * filters.limit },
              { $limit: filters.limit },
              {
                $project: {
                  _id: 0,
                  country: 1,
                  countryCode: 1,
                  region: 1,
                  city: 1,
                  timezone: 1,
                  browser: 1,
                  operatingSystem: 1,
                  deviceType: 1,
                  pageViewCount: 1,
                  referrer: 1,
                  firstSeenAt: 1,
                  lastSeenAt: 1,
                  lastPath: 1,
                  isReturningVisitor: 1,
                },
              },
            ],
          },
        },
      ]).exec(),
      PageViewModel.aggregate<{ count: number }>([
        {
          $match: getPageViewMatch({
            ...filters,
            from: today.from,
            to: today.to,
          }),
        },
        { $group: { _id: "$visitorId" } },
        { $count: "count" },
      ]).exec(),
    ]);

    const pageViews = pageViewResults[0] ?? {
      totals: [],
      visitorsOverTime: [],
      pageViewsOverTime: [],
      topPages: [],
      topCountries: [],
      topCities: [],
      devices: [],
      browsers: [],
      operatingSystems: [],
      referrers: [],
    };
    const sessions = sessionResults[0] ?? {
      total: [],
      unique: [],
      returning: [],
      duration: [],
      recent: [],
    };

    return {
      pageViews,
      sessions,
      todayVisitors: getCount(todayResults),
      totalVisitors: getCount(sessions.total),
      uniqueVisitors: getCount(sessions.unique),
    };
  },
};

export interface VisitorAnalyticsOverview {
  range: { from: string; to: string };
  metrics: {
    totalVisitors: number;
    uniqueVisitors: number;
    totalPageViews: number;
    todayVisitors: number;
    returningVisitors: number;
    averageSessionDurationSeconds: number | null;
  };
  visitorsOverTime: Array<{ date: string; count: number }>;
  pageViewsOverTime: Array<{ date: string; count: number }>;
  topPages: Array<{ path: string; count: number }>;
  countries: Array<{ country: string; countryCode: string | null; count: number }>;
  cities: Array<{ city: string; countryCode: string | null; region: string | null; count: number }>;
  devices: Array<{ deviceType: VisitorDeviceType | string; count: number }>;
  browsers: Array<{ browser: string; count: number }>;
  operatingSystems: Array<{ operatingSystem: string; count: number }>;
  referrers: Array<{ referrer: string; count: number }>;
  recentVisitors: {
    items: VisitorSessionSummary[];
    pagination: { page: number; limit: number; total: number; pages: number };
  };
}

function dateBucket(records: AnalyticsBucket[] | undefined) {
  return (records ?? []).flatMap((record) =>
    typeof record._id === "string" ? [{ date: record._id, count: record.count }] : [],
  );
}

function stringBuckets(records: AnalyticsBucket[] | undefined) {
  return (records ?? []).flatMap((record) =>
    typeof record._id === "string" ? [{ label: record._id, count: record.count }] : [],
  );
}

function pageViewBuckets(records: AnalyticsBucket[] | undefined) {
  return (records ?? []).flatMap((record) =>
    typeof record._id === "string"
      ? [{ path: record._id, count: record.count }]
      : [],
  );
}

function countryBuckets(records: AnalyticsBucket[] | undefined) {
  return (records ?? []).map((record) => ({
    country: record.country ?? (typeof record._id === "string" ? record._id : "Unknown"),
    countryCode: typeof record._id === "string" ? record._id : null,
    count: record.count,
  }));
}

function cityBuckets(records: AnalyticsBucket[] | undefined) {
  return (records ?? []).map((record) => ({
    city: record.city ?? "Unknown",
    countryCode: record.countryCode ?? null,
    region: record.region ?? null,
    count: record.count,
  }));
}

function labelBuckets(records: AnalyticsBucket[] | undefined) {
  return stringBuckets(records).map(({ label, count }) => ({ label, count }));
}

function referrerBuckets(records: AnalyticsBucket[] | undefined) {
  return (records ?? []).map(({ _id, count }) => ({
    referrer: typeof _id === "string" ? _id : "Direct / none",
    count,
  }));
}

export function createVisitorAnalyticsService(
  repository: VisitorAnalyticsRepository = visitorAnalyticsRepository,
) {
  return {
    async recordPageView(
      input: PageViewSubmission,
      context: { userAgent?: string; ip?: string; location: GeoLocation; now?: Date },
    ): Promise<{ duplicate: boolean }> {
      const now = context.now ?? new Date();
      let path: string;
      try {
        path = normalizePagePath(input.path);
      } catch {
        throw new ApiError(400, "Invalid page path", "INVALID_PAGE_PATH");
      }
      const referrer = normalizeReferrer(input.referrer);
      const agent = parseVisitorAgent(context.userAgent);
      const existingSession = await repository.findSession(input.sessionId);
      if (existingSession && existingSession.visitorId !== input.visitorId) {
        throw new ApiError(409, "Visitor session is invalid", "SESSION_CONFLICT");
      }
      const isReturningVisitor = existingSession
        ? false
        : await repository.hasVisitor(input.visitorId);
      const sharedMetadata = {
        visitorId: input.visitorId,
        sessionId: input.sessionId,
        referrer,
        country: context.location.country,
        countryCode: context.location.countryCode,
        region: context.location.region,
        city: context.location.city,
        timezone: context.location.timezone,
        locationSource: context.location.locationSource,
        browser: agent.browser,
        operatingSystem: agent.operatingSystem,
        deviceType: agent.deviceType,
      };

      await repository.ensureSession({
        ...sharedMetadata,
        firstSeenAt: now,
        lastSeenAt: now,
        isReturningVisitor,
        pageViewCount: 0,
        lastPath: path,
      });

      const previousEvent = await repository.findPageView(input.eventId);
      if (
        previousEvent &&
        (previousEvent.sessionId !== input.sessionId || previousEvent.visitorId !== input.visitorId)
      ) {
        throw new ApiError(409, "Page-view event is invalid", "EVENT_CONFLICT");
      }
      let duplicate = Boolean(previousEvent);
      if (!previousEvent) {
        try {
          await repository.createPageView({
            ...sharedMetadata,
            eventId: input.eventId,
            path,
            pageTitle: input.pageTitle.slice(0, 200),
            language_id: input.language_id as PortfolioLocale,
            createdAt: now,
            updatedAt: now,
          });
        } catch (error) {
          if (!isDuplicateKey(error)) throw error;
          duplicate = true;
          const eventAfterRace = await repository.findPageView(input.eventId);
          if (
            !eventAfterRace ||
            eventAfterRace.sessionId !== input.sessionId ||
            eventAfterRace.visitorId !== input.visitorId
          ) {
            throw new ApiError(409, "Page-view event is invalid", "EVENT_CONFLICT");
          }
        }
      }

      if (!duplicate) {
        const pageViewCount = await repository.countSessionPageViews(input.sessionId);
        await repository.updateSessionViewCount(
          input.sessionId,
          input.visitorId,
          pageViewCount,
          now,
          path,
        );
      }
      return { duplicate };
    },

    async getOverview(
      filters: AnalyticsFilters,
      now = new Date(),
    ): Promise<VisitorAnalyticsOverview> {
      if (filters.to <= filters.from) {
        throw new ApiError(400, "Invalid analytics date range", "INVALID_DATE_RANGE");
      }
      const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      const todayEnd = new Date(today.getTime() + 24 * 60 * 60 * 1000);
      const result = await repository.getOverview(filters, { from: today, to: todayEnd });
      const pageViews = result.pageViews;
      const sessions = result.sessions;
      const average = sessions.duration[0]?.averageMilliseconds;
      const recentVisitors = sessions.recent ?? [];

      return {
        range: { from: filters.from.toISOString(), to: filters.to.toISOString() },
        metrics: {
          totalVisitors: result.totalVisitors,
          uniqueVisitors: result.uniqueVisitors,
          totalPageViews: pageViews.totals[0]?.pageViews ?? 0,
          todayVisitors: result.todayVisitors,
          returningVisitors: getCount(sessions.returning),
          averageSessionDurationSeconds:
            typeof average === "number" && Number.isFinite(average)
              ? Math.round(average / 1000)
              : null,
        },
        visitorsOverTime: dateBucket(pageViews.visitorsOverTime),
        pageViewsOverTime: dateBucket(pageViews.pageViewsOverTime),
        topPages: pageViewBuckets(pageViews.topPages),
        countries: countryBuckets(pageViews.topCountries),
        cities: cityBuckets(pageViews.topCities),
        devices: labelBuckets(pageViews.devices).map(({ label, count }) => ({
          deviceType: label,
          count,
        })),
        browsers: labelBuckets(pageViews.browsers).map(({ label, count }) => ({
          browser: label,
          count,
        })),
        operatingSystems: labelBuckets(pageViews.operatingSystems).map(({ label, count }) => ({
          operatingSystem: label,
          count,
        })),
        referrers: referrerBuckets(pageViews.referrers),
        recentVisitors: {
          items: recentVisitors,
          pagination: {
            page: filters.page,
            limit: filters.limit,
            total: result.totalVisitors,
            pages: Math.ceil(result.totalVisitors / filters.limit),
          },
        },
      };
    },
  };
}
