import "server-only";

import type { AdminProxyConfig } from "./adminProxyCore";

export function getAdminProxyConfig(): AdminProxyConfig {
  return {
    backendApiBaseUrl: process.env.BACKEND_API_BASE_URL,
    production: process.env.NODE_ENV === "production",
  };
}
