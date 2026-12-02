
import type { MetadataRoute } from "next";

import { routing } from "../i18n/routing";
import { siteUrl } from "../lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries([
    ...routing.locales.map((locale) => [
      locale,
      new URL(`/${locale}`, siteUrl).toString(),
    ]),
    ["x-default", new URL(`/${routing.defaultLocale}`, siteUrl).toString()],
  ]);

  return routing.locales.map((locale) => ({
    url: new URL(`/${locale}`, siteUrl).toString(),
    changeFrequency: "monthly",
    priority: locale === routing.defaultLocale ? 1 : 0.8,
    alternates: { languages },
  }));
}
