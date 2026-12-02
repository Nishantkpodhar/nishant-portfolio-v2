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
export type MessageStatus = "unread" | "read" | "archived";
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
}
