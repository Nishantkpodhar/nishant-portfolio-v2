import type { VisitorDeviceType } from "../models/visitor-session.model.js";

export interface VisitorAgentMetadata {
  browser: string;
  operatingSystem: string;
  deviceType: VisitorDeviceType;
}

export function parseVisitorAgent(userAgent: string | undefined): VisitorAgentMetadata {
  const value = (userAgent ?? "").slice(0, 1000).toLowerCase();
  const browser = value.includes("edg/")
    ? "Edge"
    : value.includes("opr/") || value.includes("opera")
      ? "Opera"
      : value.includes("firefox/")
        ? "Firefox"
        : value.includes("chrome/") || value.includes("chromium/")
          ? "Chrome"
          : value.includes("safari/")
            ? "Safari"
            : "Other";
  const operatingSystem = /iphone|ipad|ipod/.test(value)
    ? "iOS"
    : value.includes("android")
      ? "Android"
      : value.includes("windows")
        ? "Windows"
        : value.includes("mac os") || value.includes("macintosh")
          ? "macOS"
          : value.includes("linux")
            ? "Linux"
            : "Other";
  const deviceType: VisitorDeviceType = /ipad|tablet|kindle|silk/.test(value)
    ? "tablet"
    : /mobile|iphone|ipod|android/.test(value)
      ? "mobile"
      : value
        ? "desktop"
        : "unknown";

  return { browser, operatingSystem, deviceType };
}

export function normalizePagePath(value: string): string {
  const url = new URL(value, "http://portfolio.local");
  if (url.origin !== "http://portfolio.local") {
    throw new TypeError("Page path must be a same-origin path");
  }
  return url.pathname.slice(0, 500) || "/";
}

export function normalizeReferrer(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin.slice(0, 255);
  } catch {
    return null;
  }
}
