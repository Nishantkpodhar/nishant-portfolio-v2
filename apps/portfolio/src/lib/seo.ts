import type { Metadata } from "next";

import { routing } from "../i18n/routing";
import type { PortfolioLocale } from "../features/portfolio/portfolioTypes";

function resolveSiteUrl(value: string | undefined): URL {
  const url = new URL(value || "https://your-domain.com");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (process.env.NODE_ENV === "production" && url.protocol !== "https:")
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
