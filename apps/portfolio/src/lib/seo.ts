import type { Metadata } from "next";

import { routing } from "../i18n/routing";
import type { PortfolioLocale } from "../features/portfolio/portfolioTypes";

interface SiteUrlEnvironment {
  NODE_ENV?: string;
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
}

const placeholderHosts = new Set([
  "example.com",
  "www.example.com",
  "your-domain.com",
  "www.your-domain.com",
]);

export function resolveSiteUrl(
  value: string | undefined,
  environment: SiteUrlEnvironment = process.env,
): URL {
  const isProduction = environment.NODE_ENV === "production";
  const previewUrl = environment.VERCEL_ENV === "preview" && environment.VERCEL_URL
    ? `https://${environment.VERCEL_URL}`
    : undefined;
  const configuredUrl = value?.trim() || previewUrl ||
    (isProduction ? undefined : "https://your-domain.com");

  if (!configuredUrl) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTPS origin in production");
  }

  const url = new URL(configuredUrl);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (isProduction && placeholderHosts.has(url.hostname)) ||
    (isProduction && url.protocol !== "https:")
  ) {
    throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTPS origin in production");
  }
  return new URL(url.origin);
}

export const siteUrl = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export function createPageMetadata(
  locale: PortfolioLocale,
  title: string,
  description: string,
): Metadata {
  const canonical = new URL(`/${locale}`, siteUrl);
  const languages = Object.fromEntries([
    ...routing.locales.map((supportedLocale) => [
      supportedLocale,
      new URL(`/${supportedLocale}`, siteUrl).toString(),
    ]),
    ["x-default", new URL(`/${routing.defaultLocale}`, siteUrl).toString()],
  ]);

  return {
    metadataBase: siteUrl,
    title,
    description,
    alternates: { canonical, languages },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description,
      siteName: "Nishant Kumar Portfolio",
      locale: {
        en: "en_US",
        hi: "hi_IN",
        de: "de_DE",
        fr: "fr_FR",
        es: "es_ES",
      }[locale],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
