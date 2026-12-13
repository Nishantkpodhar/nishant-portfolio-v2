# Phase 1G — Performance and SEO Audit

## Performance observations

- Portfolio locales are defined with static params; the production build
  prerenders static locale routes and uses partial prerendering for dynamic
  page data. API route handlers are dynamic and public content fetches use
  `no-store`.
- Admin protected routes are force-dynamic, appropriate for session-dependent
  responses. API requests stay behind the Admin BFF.
- `next/font` bundles Inter; production builds completed without a font
  download failure.
- Content collections use paginated Backend queries and bounded list limits.
  Analytics aggregation and Mongo query plans were not measured against real
  data.
- The current source fixture has no active external image references; Media
  Library images use signed Cloudinary workflows. No bundle analyzer,
  Lighthouse run, field data, CPU/memory benchmark, or request-load test was
  configured.
- The backend uses Mongoose defaults for connection pooling. Tune only after
  observing Atlas connection counts, latency, and deployment replica count.
- Process-local rate limiting may not scale across multiple Backend replicas.

## SEO observations

- `apps/portfolio/src/lib/seo.ts` constructs locale-specific canonical URLs,
  language alternates, Open Graph values, Twitter cards, and metadata base.
- The localized page sets title/description and uses the HTML `lang` attribute.
- `src/app/sitemap.ts` emits each supported locale with reciprocal alternates
  and an `x-default` URL.
- `src/app/robots.ts` allows public routes, disallows `/api/`, and references
  the sitemap.
- An Open Graph image route exists at
  `src/app/[locale]/opengraph-image.tsx`.
- SEO contract tests cover canonical, Open Graph, language alternates, and
  sitemap locale entries. No live domain/indexability check or structured
  data implementation was verified.

**Status:** implementation and local build evidence are positive; real-world
performance, deployment caching, and search-engine indexing remain unverified.
