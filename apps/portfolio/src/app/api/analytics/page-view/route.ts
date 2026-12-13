import { normalizeBackendBaseUrl } from "@/lib/api/backendPortfolioCore";

const locales = new Set(["en", "hi", "de", "fr", "es"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedFields = new Set([
  "eventId",
  "visitorId",
  "sessionId",
  "path",
  "pageTitle",
  "referrer",
  "language_id",
]);

function isPageView(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const data = value as Record<string, unknown>;
  return (
    Object.keys(data).every((key) => allowedFields.has(key)) &&
    typeof data.eventId === "string" &&
    uuidPattern.test(data.eventId) &&
    typeof data.visitorId === "string" &&
    uuidPattern.test(data.visitorId) &&
    typeof data.sessionId === "string" &&
    uuidPattern.test(data.sessionId) &&
    typeof data.path === "string" &&
    data.path.startsWith("/") &&
    data.path.length <= 500 &&
    !/[?#\u0000-\u001f\u007f]/.test(data.path) &&
    typeof data.pageTitle === "string" &&
    data.pageTitle.length <= 200 &&
    (data.referrer === undefined ||
      (typeof data.referrer === "string" && data.referrer.length <= 2048)) &&
    typeof data.language_id === "string" &&
    locales.has(data.language_id)
  );
}

interface PageViewRouteDependencies {
  backendUrl?: () => string;
  fetchBackend?: typeof fetch;
}

export function createPageViewPostHandler(dependencies: PageViewRouteDependencies = {}) {
  const backendUrl = dependencies.backendUrl ?? (() =>
    normalizeBackendBaseUrl(
      process.env.BACKEND_API_BASE_URL,
      process.env.NODE_ENV === "production",
    ));
  const fetchBackend = dependencies.fetchBackend ?? fetch;

  return async function POST(request: Request): Promise<Response> {
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return Response.json({ success: false }, { status: 400 });
    }
    if (!isPageView(payload)) {
      return Response.json({ success: false }, { status: 400 });
    }

    let baseUrl: string;
    try {
      baseUrl = backendUrl();
    } catch {
      return Response.json({ success: false }, { status: 503 });
    }

    let response: Response;
    try {
      response = await fetchBackend(new URL("/api/v1/public/analytics/page-view", baseUrl), {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-Analytics-User-Agent": request.headers.get("x-analytics-user-agent") ?? "",
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      return Response.json({ success: false }, { status: 503 });
    }

    if (!response.ok) {
      const retryAfter = response.headers.get("Retry-After");
      const headers = response.status === 429 && retryAfter && /^\d+$/.test(retryAfter)
        ? { "Retry-After": retryAfter }
        : undefined;
      return Response.json(
        { success: false },
        {
          status: response.status === 429 ? 429 : response.status === 400 ? 400 : 503,
          headers,
        },
      );
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      return Response.json({ success: false }, { status: 502 });
    }
    if (
      !result ||
      typeof result !== "object" ||
      !("success" in result) ||
      result.success !== true
    ) {
      return Response.json({ success: false }, { status: 502 });
    }
    return Response.json({ success: true });
  };
}

export const POST = createPageViewPostHandler();
