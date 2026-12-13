import {
  adminResources,
  type AdminResource,
} from "../adminTypes";

export const accessCookieName = "portfolio_access";
export const refreshCookieName = "portfolio_refresh";

const publishableResources = new Set<AdminResource>([
  "about",
  "skills",
  "experiences",
  "projects",
  "settings",
  "media",
]);
const listQueryKeys = new Set([
  "page",
  "limit",
  "sortBy",
  "sortOrder",
  "status",
  "language_id",
  "search",
  "slug",
  "key",
  "resourceType",
  "from",
  "to",
]);
const messageStatuses = new Set(["new", "unread", "read", "replied", "archived"]);
const contentStatuses = new Set(["draft", "published", "archived"]);
const recordIdPattern = /^[a-f\d]{24}$/i;
const allowedActions = new Set(["publish", "republish", "unpublish", "archive", "draft"]);
const authActions = new Map([
  ["login", "POST"],
  ["refresh", "POST"],
  ["logout", "POST"],
  ["me", "GET"],
]);
const maxBodyBytes = 1_000_000;

export interface AdminProxyConfig {
  backendApiBaseUrl?: string;
  production?: boolean;
}

export interface AdminProxyInput {
  section: "auth" | "admin";
  method: string;
  pathSegments: string[];
  searchParams?: URLSearchParams;
  body?: string;
  origin?: string | null;
  expectedOrigin?: string;
  accessToken?: string;
  refreshToken?: string;
}

export interface AdminProxyResult {
  status: number;
  body: Record<string, unknown>;
  setCookies?: string[];
}

export type AdminFetch = typeof fetch;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function resolveBackendUrl(baseUrl: string | undefined, production: boolean): URL | undefined {
  if (!baseUrl) return production ? undefined : new URL("http://localhost:4000");

  try {
    const url = new URL(baseUrl);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (production && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.pathname !== "/" && url.pathname !== "")
    ) {
      return undefined;
    }
    return url;
  } catch {
    return undefined;
  }
}

function isValidQuery(params: URLSearchParams, resource: string): boolean {
  const from = params.get("from");
  const to = params.get("to");
  if ((from || to) && resource !== "messages") return false;
  if (Boolean(from) !== Boolean(to)) return false;
  if ([from, to].some((value) => value !== null && !/^\d{4}-\d{2}-\d{2}$/.test(value))) return false;
  if (from && to) {
    const fromDate = new Date(`${from}T00:00:00.000Z`);
    const toDate = new Date(`${to}T00:00:00.000Z`);
    if (
      !Number.isFinite(fromDate.getTime()) ||
      !Number.isFinite(toDate.getTime()) ||
      fromDate.toISOString().slice(0, 10) !== from ||
      toDate.toISOString().slice(0, 10) !== to ||
      fromDate > toDate ||
      toDate.getTime() - fromDate.getTime() > 366 * 24 * 60 * 60 * 1000
    ) return false;
  }
  for (const [key, value] of params) {
    if (!listQueryKeys.has(key) || value.length > 100) return false;
    if (key === "status" && !(resource === "messages" ? messageStatuses : contentStatuses).has(value)) {
      return false;
    }
    if (key === "language_id" && !["en", "hi", "de", "fr", "es"].includes(value)) return false;
    if (key === "resourceType" && !["image", "raw"].includes(value)) return false;
    if (key === "sortOrder" && !["asc", "desc"].includes(value)) return false;
    if (["page", "limit"].includes(key) && !/^\d+$/.test(value)) return false;
  }
  return true;
}

function isValidAnalyticsQuery(params: URLSearchParams): boolean {
  const allowed = new Set(["range", "from", "to", "countryCode", "deviceType", "page", "limit"]);
  const range = params.get("range") ?? "7d";
  const from = params.get("from");
  const to = params.get("to");
  if (
    [...params.keys()].some((key) => !allowed.has(key)) ||
    !["today", "yesterday", "7d", "30d", "custom"].includes(range) ||
    (range === "custom" && (!from || !to)) ||
    (range !== "custom" && (from !== null || to !== null)) ||
    [from, to].some((value) => value !== null && !/^\d{4}-\d{2}-\d{2}$/.test(value)) ||
    (params.has("countryCode") && !/^[A-Z]{2}$/.test(params.get("countryCode") ?? "")) ||
    (params.has("deviceType") &&
      !["desktop", "mobile", "tablet", "unknown"].includes(params.get("deviceType") ?? "")) ||
    (params.has("page") && !/^\d+$/.test(params.get("page") ?? "")) ||
    (params.has("page") && Number(params.get("page")) < 1) ||
    (params.has("limit") &&
      (!/^\d+$/.test(params.get("limit") ?? "") ||
        Number(params.get("limit")) < 1 ||
        Number(params.get("limit")) > 100))
  ) {
    return false;
  }
  if (from && to) {
    const fromDate = new Date(`${from}T00:00:00.000Z`);
    const toDate = new Date(`${to}T00:00:00.000Z`);
    if (
      !Number.isFinite(fromDate.getTime()) ||
      !Number.isFinite(toDate.getTime()) ||
      fromDate.toISOString().slice(0, 10) !== from ||
      toDate.toISOString().slice(0, 10) !== to ||
      toDate < fromDate ||
      toDate.getTime() - fromDate.getTime() > 365 * 24 * 60 * 60 * 1000
    ) return false;
  }
  return true;
}

function isValidAdminRoute(method: string, segments: string[]): boolean {
  const verb = method.toUpperCase();
  const [resource, id, action] = segments;
  if (resource === "analytics") {
    return segments.length === 2 && id === "overview" && verb === "GET";
  }
  if (!adminResources.includes(resource as AdminResource)) return false;
  const typedResource = resource as AdminResource;

  if (
    typedResource === "media" &&
    segments.length === 2 &&
    verb === "POST" &&
    ["upload-signature", "confirm-upload"].includes(id ?? "")
  ) {
    return true;
  }
  if (segments.length === 1) {
    if (verb === "GET") return true;
    return verb === "POST" && typedResource !== "messages" && typedResource !== "media";
  }
  if (!id || !recordIdPattern.test(id)) return false;
  if (segments.length === 2) return ["GET", "PATCH", "DELETE"].includes(verb);
  return (
    segments.length === 3 &&
    verb === "POST" &&
    publishableResources.has(typedResource) &&
    Boolean(action && allowedActions.has(action))
  );
}

function isValidAuthRoute(method: string, segments: string[]): boolean {
  return (
    segments.length === 1 &&
    authActions.get(segments[0] ?? "") === method.toUpperCase()
  );
}

function safeBackendError(body: unknown): Record<string, unknown> {
  if (!isRecord(body) || !("success" in body)) {
    return {
      success: false,
      message: "Backend returned an invalid response.",
      code: "INVALID_BACKEND_RESPONSE",
    };
  }
  if (body.success === true) return body;

  const message =
    typeof body.message === "string" &&
    body.message.length <= 300 &&
    !/mongodb(?:\+srv)?:\/\/|password\s*=|stack| at [\w./\\-]+:\d+/i.test(body.message)
      ? body.message
      : "Backend request failed.";
  const code =
    typeof body.code === "string" && /^[A-Z0-9_]{1,60}$/.test(body.code)
      ? body.code
      : undefined;
  const errors = Array.isArray(body.errors)
    ? body.errors.filter(
        (error): error is Record<string, unknown> =>
          isRecord(error) &&
          typeof error.path === "string" &&
          typeof error.message === "string" &&
          error.path.length <= 200 &&
          error.message.length <= 300 &&
          !/mongodb(?:\+srv)?:\/\/|password\s*=|stack| at [\w./\\-]+:\d+/i.test(
            `${error.path} ${error.message}`,
          ),
      )
    : undefined;

  return {
    success: false,
    message,
    ...(code ? { code } : {}),
    ...(errors?.length ? { errors } : {}),
  };
}

function safeAuthSuccess(
  action: string,
  body: unknown,
): Record<string, unknown> | null {
  if (!isRecord(body) || body.success !== true) return null;
  if (action === "logout" && body.data === null) {
    return {
      success: true,
      message: "Logged out",
      data: null,
    };
  }
  if (!isRecord(body.data)) return null;
  const user = body.data.user;
  if (
    !isRecord(user) ||
    typeof user.id !== "string" ||
    typeof user.email !== "string" ||
    typeof user.displayName !== "string"
  ) {
    return null;
  }
  return {
    success: true,
    message: {
      login: "Authenticated",
      refresh: "Session refreshed",
      me: "Current admin retrieved",
    }[action] ?? "Request succeeded",
    data: {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
    },
  };
}

function errorResult(status: number, message: string, code: string): AdminProxyResult {
  return { status, body: { success: false, message, code } };
}

function isSameOrigin(origin: string | null | undefined, expectedOrigin: string | undefined): boolean {
  if (!origin || !expectedOrigin) return false;
  try {
    return new URL(origin).origin === new URL(expectedOrigin).origin;
  } catch {
    return false;
  }
}

function safeCookieValue(value: string | undefined): string | undefined {
  return value && /^[A-Za-z0-9._~-]{1,4096}$/.test(value) ? value : undefined;
}

function validateBody(
  section: "auth" | "admin",
  action: string,
  bodyText: string | undefined,
): { body?: string; parsedBody?: Record<string, unknown> } | AdminProxyResult {
  if (bodyText === undefined || bodyText === "") {
    if (section === "auth" && action === "login") {
      return errorResult(400, "Invalid login request.", "INVALID_REQUEST");
    }
    if (section === "admin" && ["upload-signature", "confirm-upload"].includes(action)) {
      return errorResult(400, "Invalid media request.", "INVALID_REQUEST");
    }
    return {};
  }
  if (new TextEncoder().encode(bodyText).byteLength > maxBodyBytes) {
    return errorResult(413, "Request body too large.", "REQUEST_TOO_LARGE");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    return errorResult(400, "Invalid JSON payload.", "INVALID_JSON");
  }
  if (!isRecord(parsed)) {
    return errorResult(400, "Request body must be a JSON object.", "INVALID_JSON");
  }
  if (section === "admin" && action === "upload-signature") {
    const keys = Object.keys(parsed);
    if (
      keys.some((key) => !["filename", "mimeType", "sizeBytes"].includes(key)) ||
      typeof parsed.filename !== "string" ||
      parsed.filename.length > 255 ||
      !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(String(parsed.mimeType)) ||
      typeof parsed.sizeBytes !== "number" ||
      !Number.isInteger(parsed.sizeBytes) ||
      parsed.sizeBytes < 1 ||
      parsed.sizeBytes > 20 * 1024 * 1024
    ) {
      return errorResult(400, "Invalid media upload request.", "INVALID_REQUEST");
    }
  }
  if (section === "admin" && action === "confirm-upload") {
    const languageIds = ["en", "hi", "de", "fr", "es"];
    const altText = parsed.altText;
    if (
      Object.keys(parsed).some((key) => !["uploadIntent", "altText"].includes(key)) ||
      typeof parsed.uploadIntent !== "string" ||
      parsed.uploadIntent.length < 100 ||
      parsed.uploadIntent.length > 4096 ||
      !Array.isArray(altText) ||
      altText.length !== languageIds.length ||
      altText.some((translation) =>
        !isRecord(translation) ||
        Object.keys(translation).some((key) => !["language_id", "altText"].includes(key)) ||
        typeof translation.language_id !== "string" ||
        typeof translation.altText !== "string" ||
        translation.altText.trim().length < 1 ||
        translation.altText.length > 300
      ) ||
      new Set(
        altText.flatMap((translation) =>
          isRecord(translation) && typeof translation.language_id === "string"
            ? [translation.language_id]
            : [],
        ),
      ).size !== languageIds.length ||
      languageIds.some((language_id) =>
        !altText.some(
          (translation) => isRecord(translation) && translation.language_id === language_id,
        ),
      )
    ) {
      return errorResult(400, "Invalid media confirmation request.", "INVALID_REQUEST");
    }
  }
  if (
    section === "auth" &&
    action === "login" &&
    (
      Object.keys(parsed).some((key) => key !== "email" && key !== "password") ||
      typeof parsed.email !== "string" ||
      typeof parsed.password !== "string"
    )
  ) {
    return errorResult(400, "Invalid login request.", "INVALID_REQUEST");
  }
  if (
    section === "auth" &&
    action !== "login" &&
    Object.keys(parsed).length > 0
  ) {
    return errorResult(400, "Unexpected authentication request data.", "INVALID_REQUEST");
  }
  return { body: bodyText, parsedBody: parsed };
}

function normalizeBackendResponse(status: number, body: unknown): Record<string, unknown> {
  const normalized = safeBackendError(body);
  if (status >= 400 && normalized.success === true) {
    return {
      success: false,
      message: "Backend request failed.",
      code: "BACKEND_REQUEST_FAILED",
    };
  }
  return normalized;
}

export async function forwardAdminRequest(
  config: AdminProxyConfig,
  input: AdminProxyInput,
  fetcher: AdminFetch = fetch,
): Promise<AdminProxyResult> {
  const method = input.method.toUpperCase();
  const action = input.section === "admin" && input.pathSegments[0] === "media"
    ? input.pathSegments[1]
    : input.pathSegments[0];
  const validRoute = input.section === "auth"
    ? isValidAuthRoute(method, input.pathSegments)
    : isValidAdminRoute(method, input.pathSegments);
  if (!validRoute) {
    return errorResult(404, "Admin endpoint not found.", "ADMIN_ENDPOINT_NOT_FOUND");
  }
  if (method !== "GET" && !isSameOrigin(input.origin, input.expectedOrigin)) {
    return errorResult(403, "Request origin is not allowed.", "ORIGIN_NOT_ALLOWED");
  }

  const searchParams = input.searchParams ?? new URLSearchParams();
  if (input.section === "admin") {
    const isAnalyticsOverview =
      input.pathSegments[0] === "analytics" && input.pathSegments[1] === "overview";
    if (
      (isAnalyticsOverview && !isValidAnalyticsQuery(searchParams)) ||
      (!isAnalyticsOverview &&
        input.pathSegments.length === 1 &&
        !isValidQuery(searchParams, input.pathSegments[0] ?? "")) ||
      (!isAnalyticsOverview && input.pathSegments.length !== 1 && searchParams.size > 0)
    ) {
      return errorResult(400, "Invalid admin query parameters.", "INVALID_QUERY");
    }
  }
  if (input.section === "auth" && searchParams.size > 0) {
    return errorResult(400, "Unexpected authentication query parameters.", "INVALID_QUERY");
  }

  const validatedBody = validateBody(input.section, action ?? "", input.body);
  if ("status" in validatedBody) return validatedBody;

  const baseUrl = resolveBackendUrl(config.backendApiBaseUrl, config.production === true);
  if (!baseUrl) return errorResult(503, "Backend is unavailable.", "BACKEND_UNAVAILABLE");

  const accessToken = safeCookieValue(input.accessToken);
  const refreshToken = safeCookieValue(input.refreshToken);
  if (input.section === "admin" && !accessToken) {
    return errorResult(401, "Authentication required.", "UNAUTHENTICATED");
  }
  if (input.section === "auth" && action === "me" && !accessToken) {
    return errorResult(401, "Authentication required.", "UNAUTHENTICATED");
  }

  if (input.section === "admin" && input.pathSegments[0] === "settings") {
    if (
      input.pathSegments.length === 1 &&
      ((method === "GET" && searchParams.get("key") !== "portfolio-ui") ||
        (method === "POST" && validatedBody.parsedBody?.key !== "portfolio-ui"))
    ) {
      return errorResult(400, "Only the public portfolio-ui setting is available.", "SETTING_NOT_ALLOWED");
    }
  }

  const path = input.pathSegments.map(encodeURIComponent).join("/");
  const backendPath = input.section === "auth" ? "auth" : "admin";
  const query = input.section === "admin" &&
    (input.pathSegments.length === 1 ||
      (input.pathSegments[0] === "analytics" && input.pathSegments[1] === "overview"))
    ? searchParams.toString()
    : "";
  const url = new URL(`/api/v1/${backendPath}/${path}${query ? `?${query}` : ""}`, baseUrl);
  const headers = new Headers({ Accept: "application/json" });
  if (validatedBody.body !== undefined) headers.set("Content-Type", "application/json");
  if (input.origin) headers.set("Origin", input.origin);
  if (input.section === "auth") {
    const cookies = action === "me"
      ? [accessToken ? `${accessCookieName}=${accessToken}` : ""]
      : ["refresh", "logout"].includes(action ?? "")
        ? [refreshToken ? `${refreshCookieName}=${refreshToken}` : ""]
        : [];
    const forwardedCookies = cookies.filter(Boolean);
    if (forwardedCookies.length) headers.set("Cookie", forwardedCookies.join("; "));
  } else {
    headers.set("Cookie", `${accessCookieName}=${accessToken}`);
  }

  const requestOptions: RequestInit = {
    method,
    headers,
    ...(validatedBody.body !== undefined ? { body: validatedBody.body } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  };

  try {
    if (
      input.section === "admin" &&
      input.pathSegments[0] === "settings" &&
      input.pathSegments.length === 2
    ) {
      const settingResponse = await fetcher(
        new URL(`/api/v1/admin/settings/${encodeURIComponent(input.pathSegments[1]!)}`, baseUrl),
        { ...requestOptions, method: "GET", body: undefined },
      );
      const settingBody: unknown = await settingResponse.json();
      if (!settingResponse.ok) {
        return {
          status: settingResponse.status,
          body: normalizeBackendResponse(settingResponse.status, settingBody),
        };
      }
      const settingEnvelope = isRecord(settingBody) ? settingBody : null;
      const settingData =
        settingEnvelope && isRecord(settingEnvelope.data) ? settingEnvelope.data : null;
      if (settingEnvelope?.success !== true || settingData?.key !== "portfolio-ui") {
        return errorResult(404, "Settings record not found.", "NOT_FOUND");
      }
    }

    const response = await fetcher(url, requestOptions);
    const responseText = await response.text();
    if (new TextEncoder().encode(responseText).byteLength > maxBodyBytes) {
      return errorResult(502, "Backend returned an invalid response.", "INVALID_BACKEND_RESPONSE");
    }

    let responseBody: unknown;
    try {
      responseBody = JSON.parse(responseText);
    } catch {
      return errorResult(502, "Backend returned an invalid response.", "INVALID_BACKEND_RESPONSE");
    }

    const normalizedBody = input.section === "auth" && response.ok
      ? safeAuthSuccess(action ?? "", responseBody)
      : normalizeBackendResponse(response.status, responseBody);
    if (!normalizedBody || (response.ok && normalizedBody.success !== true)) {
      return errorResult(502, "Backend returned an invalid response.", "INVALID_BACKEND_RESPONSE");
    }
    return {
      status: response.status,
      body: normalizedBody,
      ...(input.section === "auth" ? { setCookies: response.headers.getSetCookie() } : {}),
    };
  } catch {
    return errorResult(503, "Backend is unavailable.", "BACKEND_UNAVAILABLE");
  }
}
