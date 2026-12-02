import {
  adminResources,
  type AdminApiEnvelope,
  type AdminListData,
  type AdminListQuery,
  type AdminRecord,
  type AdminResource,
  type PortfolioLocale,
  type PublishingAction,
  type VisitorAnalyticsOverview,
  type VisitorAnalyticsQuery,
} from "../adminTypes";

export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code?: string,
    readonly validationErrors: Array<{ path: string; message: string }> = [],
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export interface MediaUploadSignature {
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  resourceType: "image" | "raw";
  allowedFormats: string[];
  overwrite: false;
  maxSizeBytes: number;
  uploadIntent: string;
}

function notifyUnauthorized(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("admin:unauthorized"));
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseError(response: Response, body: unknown): AdminApiError {
  const envelope = isObject(body) ? body : {};
  const message =
    typeof envelope.message === "string" ? envelope.message : "Admin request failed.";
  const code = typeof envelope.code === "string" ? envelope.code : undefined;
  const validationErrors = Array.isArray(envelope.errors)
    ? envelope.errors.flatMap((entry) => {
        if (
          isObject(entry) &&
          typeof entry.path === "string" &&
          typeof entry.message === "string"
        ) {
          return [{ path: entry.path, message: entry.message }];
        }
        return [];
      })
    : [];
  return new AdminApiError(message, response.status, code, validationErrors);
}

function parseRecord(value: unknown): AdminRecord {
  if (
    !isObject(value) ||
    typeof value._id !== "string" ||
    !/^[a-f\d]{24}$/i.test(value._id)
  ) {
    throw new AdminApiError("Admin service returned an invalid record.", 502);
  }
  return value as unknown as AdminRecord;
}

async function request<T>(
  fetcher: typeof fetch,
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetcher(path, {
      ...init,
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
    if (response.status === 401 && path.startsWith("/admin/api/v1/admin/")) {
      try {
        const refresh = await fetcher("/admin/api/v1/auth/refresh", {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
        });
        if (refresh.ok) {
          response = await fetcher(path, {
            ...init,
            cache: "no-store",
            credentials: "same-origin",
            headers: {
              ...(init?.body ? { "Content-Type": "application/json" } : {}),
              ...init?.headers,
            },
          });
          if (response.status === 401) notifyUnauthorized();
        } else if (refresh.status === 401) {
          notifyUnauthorized();
        }
      } catch {
        throw new AdminApiError("Authentication service is unavailable.", 0, "SERVICE_UNAVAILABLE");
      }
    }
  } catch {
    throw new AdminApiError("Admin service is unavailable.", 0, "SERVICE_UNAVAILABLE");
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new AdminApiError("Admin service returned an invalid response.", response.status);
  }

  if (!response.ok || !isObject(body) || body.success !== true || !("data" in body)) {
    throw parseError(response, body);
  }

  return (body as unknown as AdminApiEnvelope<T>).data;
}

function resourcePath(resource: AdminResource, id?: string, action?: string): string {
  if (!adminResources.includes(resource)) throw new Error("Unsupported admin resource.");
  const segments = [resource, ...(id ? [encodeURIComponent(id)] : []), ...(action ? [action] : [])];
  return `/admin/api/v1/admin/${segments.join("/")}`;
}

function parseUploadSignature(value: unknown): MediaUploadSignature {
  if (
    !isObject(value) ||
    typeof value.uploadUrl !== "string" ||
    typeof value.cloudName !== "string" ||
    typeof value.apiKey !== "string" ||
    typeof value.signature !== "string" ||
    typeof value.timestamp !== "number" ||
    typeof value.folder !== "string" ||
    typeof value.publicId !== "string" ||
    !["image", "raw"].includes(String(value.resourceType)) ||
    !Array.isArray(value.allowedFormats) ||
    !value.allowedFormats.every((format) => typeof format === "string") ||
    value.overwrite !== false ||
    typeof value.maxSizeBytes !== "number" ||
    typeof value.uploadIntent !== "string"
  ) {
    throw new AdminApiError("Admin service returned an invalid upload signature.", 502);
  }
  let validUploadUrl = false;
  try {
    const parsedUrl = new URL(value.uploadUrl);
    validUploadUrl =
      /^[A-Za-z0-9_-]+$/.test(value.cloudName) &&
      parsedUrl.protocol === "https:" &&
      parsedUrl.hostname === "api.cloudinary.com" &&
      parsedUrl.pathname === `/v1_1/${value.cloudName}/${value.resourceType}/upload`;
  } catch {
    validUploadUrl = false;
  }
  if (!validUploadUrl) {
    throw new AdminApiError("Admin service returned an invalid upload URL.", 502);
  }
  return value as unknown as MediaUploadSignature;
}

function queryString(query: AdminListQuery | VisitorAnalyticsQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

function parseVisitorAnalytics(value: unknown): VisitorAnalyticsOverview {
  const metrics = isObject(value) ? value.metrics : undefined;
  const recentVisitors = isObject(value) ? value.recentVisitors : undefined;
  const recentPagination = isObject(recentVisitors)
    ? recentVisitors.pagination
    : undefined;
  if (
    !isObject(value) ||
    !isObject(value.range) ||
    typeof value.range.from !== "string" ||
    typeof value.range.to !== "string" ||
    !isObject(metrics) ||
    ![
      "totalVisitors",
      "uniqueVisitors",
      "totalPageViews",
      "todayVisitors",
      "returningVisitors",
    ].every((key) => typeof metrics[key] === "number") ||
    (metrics.averageSessionDurationSeconds !== null &&
      typeof metrics.averageSessionDurationSeconds !== "number") ||
    ![
      "visitorsOverTime",
      "pageViewsOverTime",
      "topPages",
      "countries",
      "cities",
      "devices",
      "browsers",
      "operatingSystems",
      "referrers",
    ].every((key) => Array.isArray(value[key])) ||
    !isObject(recentVisitors) ||
    !Array.isArray(recentVisitors.items) ||
    !isObject(recentPagination) ||
    !["page", "limit", "total", "pages"].every(
      (key) => typeof recentPagination[key] === "number",
    )
  ) {
    throw new AdminApiError("Admin service returned invalid visitor analytics.", 502);
  }
  return value as unknown as VisitorAnalyticsOverview;
}

export function createAdminApi(fetcher: typeof fetch = fetch) {
  return {
    async list(
      resource: AdminResource,
      query: AdminListQuery = {},
    ): Promise<AdminListData> {
      const data = await request<unknown>(
        fetcher,
        `${resourcePath(resource)}${queryString(query)}`,
      );
      const pagination = isObject(data) && isObject(data.pagination) ? data.pagination : null;
      if (
        !isObject(data) ||
        !Array.isArray(data.items) ||
        !data.items.every(
          (item) =>
            isObject(item) &&
            typeof item._id === "string" &&
            /^[a-f\d]{24}$/i.test(item._id),
        ) ||
        !pagination ||
        !["page", "limit", "total", "pages"].every((field) => typeof pagination[field] === "number")
      ) {
        throw new AdminApiError("Admin service returned an invalid list.", 502);
      }
      return data as unknown as AdminListData;
    },

    async visitorAnalytics(
      query: VisitorAnalyticsQuery,
    ): Promise<VisitorAnalyticsOverview> {
      const data = await request<unknown>(
        fetcher,
        `/admin/api/v1/admin/analytics/overview${queryString(query)}`,
      );
      return parseVisitorAnalytics(data);
    },

    get(resource: AdminResource, id: string): Promise<AdminRecord> {
      return request<unknown>(fetcher, resourcePath(resource, id)).then(parseRecord);
    },

    async create(resource: AdminResource, payload: Record<string, unknown>): Promise<AdminRecord> {
      return parseRecord(await request<unknown>(fetcher, resourcePath(resource), {
        method: "POST",
        body: JSON.stringify(payload),
      }));
    },

    async update(
      resource: AdminResource,
      id: string,
      payload: Record<string, unknown>,
    ): Promise<AdminRecord> {
      return parseRecord(await request<unknown>(fetcher, resourcePath(resource, id), {
        method: "PATCH",
        body: JSON.stringify(payload),
      }));
    },

    remove(resource: AdminResource, id: string): Promise<unknown> {
      return request<unknown>(fetcher, resourcePath(resource, id), { method: "DELETE" });
    },

    async transition(
      resource: AdminResource,
      id: string,
      action: PublishingAction,
    ): Promise<AdminRecord> {
      return parseRecord(await request<unknown>(
        fetcher,
        resourcePath(resource, id, action),
        { method: "POST" },
      ));
    },

    async createMediaUploadSignature(payload: {
      filename: string;
      mimeType: string;
      sizeBytes: number;
    }): Promise<MediaUploadSignature> {
      const result = await request<unknown>(
        fetcher,
        `${resourcePath("media")}/upload-signature`,
        { method: "POST", body: JSON.stringify(payload) },
      );
      return parseUploadSignature(result);
    },

    confirmMediaUpload(payload: {
      uploadIntent: string;
      altText: Array<{ language_id: PortfolioLocale; altText: string }>;
    }): Promise<AdminRecord> {
      return request<unknown>(
        fetcher,
        `${resourcePath("media")}/confirm-upload`,
        { method: "POST", body: JSON.stringify(payload) },
      ).then(parseRecord);
    },
  };
}

export const adminApi = createAdminApi();
