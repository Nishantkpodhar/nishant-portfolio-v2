# Phase 7 performance testing report

**Test date:** 2026-12-14

**Production performance status:** NOT TESTED — the live public host serves a
different site and no Portfolio/Admin/Backend deployment is available.

## Evidence collected

- Backend, Admin, and Portfolio production builds completed successfully.
- Aggregate uncompressed JavaScript chunk bytes from the local build:
  - Admin: **826,588 bytes**
  - Portfolio: **856,315 bytes**
- These totals are build-artifact sizes, not compressed network transfer sizes
  or route-specific bundles.
- Local HTTP timings, Lighthouse, Core Web Vitals, database query latency,
  p95, error rates under load, and mobile performance were not measured.
- The local Portfolio rendered its backend-unavailable state; it is not a
  representative content page for performance evaluation.

## Required production measurements

After an approved deployment, record URL, commit/deployment ID, test date,
browser version, device/emulation profile, cache state, and test conditions:

1. Lighthouse Performance, Accessibility, Best Practices, and SEO for public
   pages on mobile and desktop.
2. FCP, LCP, CLS, and INP where supported; TBT if reported by the tool.
3. Route-specific compressed JS/CSS transfer sizes and image/font requests.
4. Health, readiness, and representative read API latency; report p50/p95
   and failures under a small controlled staging workload.
5. Database query latency from approved staging telemetry.

Targets are evaluation goals only: Lighthouse categories 90+; Google's good
Core Web Vitals; ordinary lightweight API p95 below 500 ms when the actual
service and workload support that target. No target is claimed as achieved.

Do not run aggressive load tests against production or generate artificial
traffic to prevent free-tier sleep.

