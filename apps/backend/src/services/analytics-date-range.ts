import { ApiError } from "../utils/api-error.js";
import type { AnalyticsFilters } from "./visitor-analytics.service.js";

export interface AnalyticsDateQuery {
  range: "today" | "yesterday" | "7d" | "30d" | "custom";
  from?: string;
  to?: string;
  countryCode?: string;
  deviceType?: AnalyticsFilters["deviceType"];
  page: number;
  limit: number;
}

function utcDay(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new ApiError(400, "Invalid analytics date", "INVALID_DATE_RANGE");
  }
  return date;
}

function addDays(date: Date, count: number): Date {
  return new Date(date.getTime() + count * 24 * 60 * 60 * 1000);
}

export function resolveAnalyticsFilters(
  query: AnalyticsDateQuery,
  now = new Date(),
): AnalyticsFilters {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  let from: Date;
  let to: Date;

  if (query.range === "custom") {
    if (!query.from || !query.to) {
      throw new ApiError(400, "Custom date ranges require from and to", "INVALID_DATE_RANGE");
    }
    from = utcDay(query.from);
    to = addDays(utcDay(query.to), 1);
    if (to <= from || to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000) {
      throw new ApiError(400, "Date range must be between 1 and 366 days", "INVALID_DATE_RANGE");
    }
  } else if (query.range === "today") {
    from = today;
    to = addDays(today, 1);
  } else if (query.range === "yesterday") {
    from = addDays(today, -1);
    to = today;
  } else {
    const days = query.range === "30d" ? 30 : 7;
    from = addDays(today, 1 - days);
    to = addDays(today, 1);
  }

  return {
    from,
    to,
    ...(query.countryCode ? { countryCode: query.countryCode } : {}),
    ...(query.deviceType ? { deviceType: query.deviceType } : {}),
    page: query.page,
    limit: query.limit,
  };
}
