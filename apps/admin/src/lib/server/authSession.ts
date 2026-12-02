import "server-only";

import { cookies } from "next/headers";

import type { AdminIdentity } from "../api/adminAuthApi";
import { accessCookieName } from "./adminProxyCore";

type AdminSessionCheck =
  | { status: "authenticated"; user: AdminIdentity }
  | { status: "unauthenticated" }
  | { status: "unavailable" };

function backendEndpoint(): URL | null {
  const baseUrl = process.env.BACKEND_API_BASE_URL ?? "http://localhost:4000";
  try {
    const url = new URL(baseUrl);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      (process.env.NODE_ENV === "production" && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.pathname !== "/" && url.pathname !== "")
    ) {
      return null;
    }
    return new URL("/api/v1/auth/me", url);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function getAdminSession(): Promise<AdminSessionCheck> {
  const token = (await cookies()).get(accessCookieName)?.value;
  if (!token) return { status: "unauthenticated" };

  const endpoint = backendEndpoint();
  if (!endpoint) return { status: "unavailable" };

  try {
    const response = await fetch(endpoint, {
      headers: { Cookie: `${accessCookieName}=${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 401) return { status: "unauthenticated" };
    if (!response.ok) return { status: "unavailable" };

    const body: unknown = await response.json();
    const envelope = isRecord(body) && body.success === true && isRecord(body.data)
      ? body.data
      : null;
    const user = envelope?.user;
    if (
      !isRecord(user) ||
      typeof user.id !== "string" ||
      typeof user.email !== "string" ||
      typeof user.displayName !== "string"
    ) {
      return { status: "unavailable" };
    }
    return {
      status: "authenticated",
      user: { id: user.id, email: user.email, displayName: user.displayName },
    };
  } catch {
    return { status: "unavailable" };
  }
}
