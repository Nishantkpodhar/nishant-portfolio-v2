import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import {
  accessCookieName,
  forwardAdminRequest,
  refreshCookieName,
  type AdminProxyInput,
} from "./adminProxyCore";
import { getAdminProxyConfig } from "./adminRuntime";

const maxBodyBytes = 1_000_000;

async function readBoundedBody(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBodyBytes) {
      await reader.cancel();
      throw new RangeError("Request body too large");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function proxyError(status: number, message: string, code: string): NextResponse {
  return NextResponse.json(
    { success: false, message, code },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function handleAdminProxyRequest(
  request: NextRequest,
  section: AdminProxyInput["section"],
  pathSegments: string[],
): Promise<NextResponse> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBodyBytes) {
    return proxyError(413, "Request body too large.", "REQUEST_TOO_LARGE");
  }

  let body: string | undefined;
  try {
    body = request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await readBoundedBody(request);
  } catch (error) {
    return error instanceof RangeError
      ? proxyError(413, "Request body too large.", "REQUEST_TOO_LARGE")
      : proxyError(400, "Invalid request body.", "INVALID_BODY");
  }

  const result = await forwardAdminRequest(
    getAdminProxyConfig(),
    {
      section,
      method: request.method,
      pathSegments,
      searchParams: request.nextUrl.searchParams,
      origin: request.headers.get("origin"),
      expectedOrigin: request.nextUrl.origin,
      accessToken: request.cookies.get(accessCookieName)?.value,
      refreshToken: request.cookies.get(refreshCookieName)?.value,
      ...(body ? { body } : {}),
    },
  );
  const response = NextResponse.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
  for (const cookie of result.setCookies ?? []) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
}
