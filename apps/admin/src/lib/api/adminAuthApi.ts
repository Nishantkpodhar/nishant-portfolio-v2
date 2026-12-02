"use client";

export interface AdminIdentity {
  id: string;
  email: string;
  displayName: string;
}

export class AdminAuthError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = "AdminAuthError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function requestUser(
  fetcher: typeof fetch,
  path: string,
  init?: RequestInit,
): Promise<AdminIdentity> {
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
  } catch {
    throw new AdminAuthError("Authentication service is unavailable.", 0);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new AdminAuthError("Authentication service returned an invalid response.", response.status);
  }
  const envelope = isRecord(body) ? body : null;
  if (!response.ok || envelope?.success !== true || !isRecord(envelope.data)) {
    const message = typeof envelope?.message === "string"
      ? envelope.message
      : "Authentication request failed.";
    throw new AdminAuthError(message, response.status);
  }

  const user = envelope.data.user;
  if (
    !isRecord(user) ||
    typeof user.id !== "string" ||
    typeof user.email !== "string" ||
    typeof user.displayName !== "string"
  ) {
    throw new AdminAuthError("Authentication service returned an invalid session.", 502);
  }
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  };
}

export function createAdminAuthApi(fetcher: typeof fetch = fetch) {
  return {
    login(email: string, password: string): Promise<AdminIdentity> {
      return requestUser(fetcher, "/admin/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
    },

    refresh(): Promise<AdminIdentity> {
      return requestUser(fetcher, "/admin/api/v1/auth/refresh", { method: "POST" });
    },

    async logout(): Promise<void> {
      const response = await fetcher("/admin/api/v1/auth/logout", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        let message = "Could not end the admin session.";
        try {
          const body: unknown = await response.json();
          if (isRecord(body) && typeof body.message === "string") message = body.message;
        } catch {
          throw new AdminAuthError("Authentication service returned an invalid response.", response.status);
        }
        throw new AdminAuthError(message, response.status);
      }
    },
  };
}

export const adminAuthApi = createAdminAuthApi();
