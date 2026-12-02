export const portfolioLocales = ["en", "hi", "de", "fr", "es"] as const;
export type PortfolioLocale = (typeof portfolioLocales)[number];

export const localeLabels: Record<PortfolioLocale, string> = {
  en: "English",
  hi: "Hindi",
  de: "German",
  fr: "French",
  es: "Spanish",
};

export const adminResources = [
  "about",
  "skills",
  "experiences",
  "projects",
  "messages",
  "settings",
  "media",
] as const;
export type AdminResource = (typeof adminResources)[number];

export type ContentStatus = "draft" | "published" | "archived";
export type MessageStatus = "new" | "unread" | "read" | "replied" | "archived";
export type AdminStatus = ContentStatus | MessageStatus;
export type PublishingAction =
  | "publish"
  | "republish"
  | "unpublish"
  | "archive"
  | "draft";

export interface AdminRecord {
  _id: string;
  status?: AdminStatus;
  slug?: string;
  key?: string;
  order?: number;
  filename?: string;
  url?: string;
  mimeType?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  assetId?: string;
  publicId?: string;
  format?: string;
  resourceType?: "image" | "raw";
  uploadedAt?: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  language_id?: PortfolioLocale;
  translations?: Array<Record<string, unknown> & { language_id: PortfolioLocale }>;
  altText?: Array<{ language_id: PortfolioLocale; altText?: string }>;
  pendingChanges?: Record<string, unknown>;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  archivedAt?: string;
  readAt?: string;
  repliedAt?: string;
  country?: string | null;
  countryCode?: string | null;
  region?: string | null;
  city?: string | null;
  timezone?: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface AdminListData {
  items: AdminRecord[];
  pagination: Pagination;
}

export interface AdminApiEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

export interface AdminListQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  status?: AdminStatus;
  language_id?: PortfolioLocale;
  search?: string;
  slug?: string;
  key?: string;
  resourceType?: "image" | "raw";
  from?: string;
  to?: string;
}

export type AnalyticsRange = "today" | "yesterday" | "7d" | "30d" | "custom";
export type AnalyticsDeviceType = "desktop" | "mobile" | "tablet" | "unknown";

export interface VisitorAnalyticsQuery {
  range: AnalyticsRange;
  from?: string;
  to?: string;
  countryCode?: string;
  deviceType?: AnalyticsDeviceType;
  page?: number;
  limit?: number;
}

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
  devices: Array<{ deviceType: string; count: number }>;
  browsers: Array<{ browser: string; count: number }>;
  operatingSystems: Array<{ operatingSystem: string; count: number }>;
  referrers: Array<{ referrer: string; count: number }>;
  recentVisitors: {
    items: Array<{
      country: string | null;
      countryCode: string | null;
      region: string | null;
      city: string | null;
      timezone: string | null;
      browser: string;
      operatingSystem: string;
      deviceType: string;
      pageViewCount: number;
      referrer: string | null;
      firstSeenAt: string;
      lastSeenAt: string;
      lastPath: string;
      isReturningVisitor: boolean;
    }>;
    pagination: Pagination;
  };
}
