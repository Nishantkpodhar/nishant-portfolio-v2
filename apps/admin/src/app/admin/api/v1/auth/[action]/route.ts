import type { NextRequest } from "next/server";

import { handleAdminProxyRequest } from "@/lib/server/proxyRoute";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ action: string }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { action } = await context.params;
  return handleAdminProxyRequest(request, "auth", [action]);
}

export const GET = handle;
export const POST = handle;
