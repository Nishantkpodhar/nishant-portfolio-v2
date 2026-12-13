
import type { MetadataRoute } from "next";

import { siteUrl } from "../lib/seo";

export default function robots(): MetadataRoute.Robots {
  const isPreview = process.env.VERCEL_ENV === "preview";

  return {
    rules: {
      userAgent: "*",
      ...(isPreview
        ? { disallow: "/" }
        : { allow: "/", disallow: ["/api/"] }),
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
