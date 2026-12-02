import type { NextRequest } from "next/server";

import { handleAdminProxyRequest } from "@/lib/server/proxyRoute";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return handleAdminProxyRequest(request, "admin", path);
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
