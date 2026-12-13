import assert from "node:assert/strict";
import test from "node:test";

import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { createPageMetadata, resolveSiteUrl, siteUrl } from "./seo";

test("production requires an explicit HTTPS site origin", () => {
  assert.throws(
    () => resolveSiteUrl(undefined, { NODE_ENV: "production" }),
    /NEXT_PUBLIC_SITE_URL must be an HTTPS origin in production/,
  );
  assert.throws(
    () => resolveSiteUrl("http://portfolio.example", { NODE_ENV: "production" }),
    /NEXT_PUBLIC_SITE_URL must be an HTTPS origin in production/,
  );
  assert.throws(
    () => resolveSiteUrl("https://example.com", { NODE_ENV: "production" }),
    /NEXT_PUBLIC_SITE_URL must be an HTTPS origin in production/,
  );
  assert.equal(
    resolveSiteUrl("https://portfolio.vercel.app", { NODE_ENV: "production" }).origin,
    "https://portfolio.vercel.app",
  );
});

test("Vercel previews use their generated host and are excluded from indexing", () => {
  assert.equal(
    resolveSiteUrl(undefined, {
      NODE_ENV: "production",
      VERCEL_ENV: "preview",
      VERCEL_URL: "portfolio-branch-preview.vercel.app",
    }).origin,
    "https://portfolio-branch-preview.vercel.app",
  );

  const originalEnvironment = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = "preview";
  try {
    assert.deepEqual(robots().rules, {
      userAgent: "*",
      disallow: "/",
    });
  } finally {
    if (originalEnvironment === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = originalEnvironment;
    }
  }
});

test("localized page metadata has canonical, Open Graph, and language alternates", () => {
  const metadata = createPageMetadata("fr", "Titre", "Description");
  const alternates = metadata.alternates;

  assert.equal(metadata.metadataBase?.toString(), siteUrl.toString());
  assert.equal(alternates?.canonical?.toString(), new URL("/fr", siteUrl).toString());
  assert.equal(alternates?.languages?.en, new URL("/en", siteUrl).toString());
  assert.equal(alternates?.languages?.hi, new URL("/hi", siteUrl).toString());
  assert.equal(alternates?.languages?.de, new URL("/de", siteUrl).toString());
  assert.equal(alternates?.languages?.fr, new URL("/fr", siteUrl).toString());
  assert.equal(alternates?.languages?.es, new URL("/es", siteUrl).toString());
  assert.equal(alternates?.languages?.["x-default"], new URL("/en", siteUrl).toString());
  assert.equal(metadata.openGraph?.title, "Titre");
  assert.equal(metadata.twitter?.title, "Titre");
});

test("sitemap contains each supported locale and complete alternate links", () => {
  const entries = sitemap();
  assert.equal(entries.length, 5);
  assert.deepEqual(
    entries.map(({ url }) => new URL(url).pathname),
    ["/en", "/hi", "/de", "/fr", "/es"],
  );
  for (const entry of entries) {
    assert.equal(Object.keys(entry.alternates?.languages ?? {}).length, 6);
  }
});
