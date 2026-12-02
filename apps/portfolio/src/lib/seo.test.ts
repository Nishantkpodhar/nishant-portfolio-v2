import assert from "node:assert/strict";
import test from "node:test";

import sitemap from "../app/sitemap";
import { createPageMetadata, siteUrl } from "./seo";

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
