# Test Case Registry

## Reading this registry

The attached audit request enumerated 238 candidate scenarios. This registry
records their current status without treating the whole candidate list as
executed tests.

Each row contains the case ID, requested title, actual result/status, method,
and related test file (or `—` if none exists). The following shared fields
apply to every row:

- **Preconditions:** for automated PASS rows, workspace dependencies are
  installed and the corresponding test script runs with the repository's
  offline fixtures. For unexecuted rows, their runtime prerequisites were not
  established.
- **Test data:** deterministic fixtures/mocks for the related file; otherwise
  no test data was supplied or modified.
- **Execution steps:** run the workspace test command documented in
  [TESTING_STRATEGY.md](./TESTING_STRATEGY.md); cases marked BLOCKED or NOT
  IMPLEMENTED were not executed as individual scenarios.
- **Expected result:** the requested title/behavior in the second column.
- **Actual result:** stated in the status/evidence column. PASS is reserved for
  behavior exercised by an existing automated test; a build or source review
  alone is not represented as a passing behavior test.

`NOT IMPLEMENTED` means the feature or corresponding automated check is absent;
it does not assert that an existing feature is broken. `BLOCKED` means safe
execution requires an isolated database, configured external service, browser
runner, or production environment that was not used. No checklist case failed
in the executed suites; most candidate cases were not run as individual cases.

## Phase 1 — Backend foundation

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-B001 | Backend starts successfully with valid configuration | Local process start without MongoDB and liveness/version smoke tests: PASS; production/MongoDB startup not verified | Local smoke | `docs/audit/PHASE-3-BACKEND-DEPLOYMENT-REPORT.md` |
| TC-B002 | Backend handles missing optional configuration safely | Optional service configuration is partially covered; full missing-config startup scenario not run: NOT IMPLEMENTED | Automated partial | `apps/backend/src/media.test.ts` |
| TC-B003 | Health endpoint returns HTTP 200 | HTTP 200 asserted in tests and local smoke: PASS | Automated + local smoke | `apps/backend/src/health.test.ts`; `docs/audit/PHASE-3-BACKEND-DEPLOYMENT-REPORT.md` |
| TC-B004 | Version endpoint returns correct application information | HTTP 200 and complete configured response asserted; local smoke: PASS | Automated + local smoke | `apps/backend/src/api.test.ts`; `docs/audit/PHASE-3-BACKEND-DEPLOYMENT-REPORT.md` |
| TC-B005 | Unknown endpoint returns HTTP 404 | No mounted unknown-route assertion in this run: NOT IMPLEMENTED | Not run | — |
| TC-B006 | Invalid JSON returns HTTP 400 | No mounted malformed-JSON assertion in this run: NOT IMPLEMENTED | Not run | — |
| TC-B007 | Unsupported HTTP methods are handled correctly | No method-matrix test: NOT IMPLEMENTED | Not run | — |
| TC-B008 | CORS allows configured origins | Approved origin and explicit preflight method/header policy asserted: PASS | Automated | `apps/backend/src/cors.test.ts` |
| TC-B009 | CORS rejects unauthorized origins according to configuration | Unconfigured origin receives no allow-origin header: PASS | Automated | `apps/backend/src/cors.test.ts` |
| TC-B010 | Security headers are present | Headers appeared in test-server logs but were not asserted: NOT IMPLEMENTED | Not run | — |
| TC-B011 | Unexpected server errors use the standard error response | Known/unexpected error mapping and safe response asserted: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-B012 | Graceful shutdown closes the database connection | No process/database lifecycle test: BLOCKED | Not run; isolated DB needed | — |
| TC-B013 | Logs do not expose passwords, tokens or secrets | Request error logging omits messages and stack traces: PASS | Automated | `apps/backend/src/logger.test.ts` |
| TC-B014 | Backend starts and shuts down without unhandled promise rejections | No subprocess lifecycle test: NOT IMPLEMENTED | Not run | — |

## Phase 2 — MongoDB and Mongoose

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-DB001 | MongoDB connection succeeds | Not run against isolated test DB: BLOCKED | Not run | — |
| TC-DB002 | Invalid MongoDB URI returns a useful error | No connection-level invalid-URI test: NOT IMPLEMENTED | Not run | — |
| TC-DB003 | MongoDB unavailable state is handled correctly | Mounted public API safely returns database-unavailable response: PASS | Automated mock/runtime boundary | `apps/backend/src/api.test.ts` |
| TC-DB004 | Correct database name is selected | No isolated connection test: BLOCKED | Not run | — |
| TC-DB005 | Required fields are validated | Required model fields validated: PASS | Automated | `apps/backend/src/models.test.ts` |
| TC-DB006 | Invalid enum values are rejected | Model/schema validation exercised: PASS | Automated | `apps/backend/src/models.test.ts` |
| TC-DB007 | Default values are applied correctly | Draft/publication defaults exercised: PASS | Automated | `apps/backend/src/models.test.ts` |
| TC-DB008 | Timestamps are generated correctly | Timestamp-enabled schema declarations are checked; generated DB timestamps are not: NOT IMPLEMENTED | Automated partial | `apps/backend/src/models.test.ts` |
| TC-DB009 | Unique indexes prevent duplicates where required | Index declarations checked, duplicate writes not executed: NOT IMPLEMENTED | Automated partial | `apps/backend/src/models.test.ts` |
| TC-DB010 | Required indexes exist | Declared index definitions checked; live collection indexes not inspected: PASS (schema declaration only) | Automated | `apps/backend/src/models.test.ts` |
| TC-DB011 | Localized content schema validates all five languages | Five required translations are validated: PASS | Automated | `apps/backend/src/models.test.ts` |
| TC-DB012 | `language_id` values are validated as en, hi, de, fr, es where applicable | Supported-language validation exercised: PASS | Automated | `apps/backend/src/models.test.ts` |
| TC-DB013 | Invalid language identifiers are rejected | Invalid/missing translation cases exercised: PASS | Automated | `apps/backend/src/models.test.ts` |
| TC-DB014 | Database disconnection is handled safely | No isolated connection lifecycle run: BLOCKED | Not run | — |
| TC-DB015 | Database reconnection behavior is verified | No isolated connection lifecycle run: BLOCKED | Not run | — |
| TC-DB016 | Published-only queries exclude drafts and archived content | Public query selects published records only: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-DB017 | Pending changes do not appear publicly | Public projections omit staged fields: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-DB018 | Seed dry-run does not write to the database | Dry-run was not executed against an isolated DB: BLOCKED | Not run | — |
| TC-DB019 | Seed operation is idempotent | Live repeated seed not run; insert-only operator behavior is tested: NOT IMPLEMENTED | Automated partial | `apps/backend/src/seed.test.ts` |
| TC-DB020 | Seed does not overwrite existing user edits | Insert-only seed upserts are asserted: PASS | Automated | `apps/backend/src/seed.test.ts` |

## Phase 3 — Admin CRUD and publishing

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-API001 | List records | List/filter service behavior exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-API002 | Create a record | Draft creation exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-API003 | Read a record by ID | Missing-ID response is covered; successful read not established: NOT IMPLEMENTED | Automated partial | `apps/backend/src/api.test.ts` |
| TC-API004 | Update a draft | Staged published update is covered; draft update path not established: NOT IMPLEMENTED | Automated partial | `apps/backend/src/api.test.ts` |
| TC-API005 | Delete or archive a record | Archive/restore lifecycle is exercised; delete is not: PASS (archive path) | Automated | `apps/backend/src/api.test.ts` |
| TC-API006 | Pagination | List query parsing and pagination behavior are exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-API007 | Sorting | No explicit sort-result assertion: NOT IMPLEMENTED | Not run | — |
| TC-API008 | Search | No explicit search-result assertion: NOT IMPLEMENTED | Not run | — |
| TC-API009 | Status filtering | Resource/message status filtering exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-API010 | Invalid MongoDB IDs | No invalid-ID HTTP request assertion: NOT IMPLEMENTED | Not run | — |
| TC-API011 | Invalid payload validation | Schema rejection and lifecycle field injection are exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-API012 | Duplicate data handling | No duplicate database write test: BLOCKED | Not run; isolated DB needed | — |
| TC-PUB001 | New records default to draft | Draft creation/default exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB002 | Draft records are hidden from public APIs | Published-only public query tested: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB003 | Publishing makes content publicly available | Lifecycle transitions are tested; live public visibility after publish not: NOT IMPLEMENTED | Automated partial | `apps/backend/src/api.test.ts` |
| TC-PUB004 | Editing published content stages pending changes | Staged edit behavior asserted: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB005 | Pending changes remain invisible publicly | Public projection excludes pending changes: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB006 | Republish applies pending changes | Explicit republish transition exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB007 | Unpublish hides published content | Unpublish transition exercised; public re-query not: PASS (transition only) | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB008 | Archived content remains hidden | Archived state/publication filtering exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB009 | Restore behavior is correct | Restore-to-draft transition exercised: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB010 | Public API never exposes internal pending changes | Public field projection asserted: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-PUB011 | One resource's publish action does not alter another resource | Cross-resource isolation not asserted: NOT IMPLEMENTED | Not run | — |
| TC-PUB012 | Failed publishing does not corrupt the previous published version | Failed-publish rollback not asserted: NOT IMPLEMENTED | Not run | — |

## Phase 4 — Public Portfolio

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-FE001 | Portfolio loads successfully | Build passes; browser/runtime with configured backend not run: BLOCKED | Not run | — |
| TC-FE002 | Published About content appears | About resource composition is tested with fixtures, not a live site: PASS (composition) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE003 | Published Skills appear | Skills composition is tested with fixtures: PASS (composition) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE004 | Published Experience appears | Experience composition is tested with fixtures: PASS (composition) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE005 | Published Projects appear | Projects composition is tested with fixtures: PASS (composition) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE006 | Draft content never appears | Public-only resource paths/projections are tested: PASS (contract) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE007 | Unpublished content never appears | Public-only resource paths/projections are tested: PASS (contract) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE008 | Pending changes never appear before republishing | Lifecycle metadata is rejected and backend projection tested: PASS (contract) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE009 | Backend unavailable state is handled gracefully | Safe error state/no mock fallback tested: PASS | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE010 | Invalid locale returns appropriate error or fallback behavior | Locale contract validation tested, route/browser behavior not: NOT IMPLEMENTED | Automated partial | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE011 | All five locales render correctly | All locale request values/metadata are tested; browser rendering not: PASS (data/SEO contract) | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts`, `apps/portfolio/src/lib/seo.test.ts` |
| TC-FE012 | Language switching works | Browser navigation not tested: BLOCKED | Not run; no E2E runner | — |
| TC-FE013 | No unintended English fallback for required localized content | Strict missing-translation behavior is tested: PASS | Automated | `apps/portfolio/src/lib/api/backendPortfolioCore.test.ts` |
| TC-FE014 | SEO metadata is correct for each locale | Canonical, Open Graph, alternate links, and sitemap are tested: PASS | Automated | `apps/portfolio/src/lib/seo.test.ts` |
| TC-FE015 | No hydration errors | No browser run: BLOCKED | Not run; no E2E runner | — |
| TC-FE016 | No console errors | No browser run: BLOCKED | Not run; no E2E runner | — |
| TC-FE017 | No unnecessary duplicate API requests | Browser/network request count not tested: NOT IMPLEMENTED | Not run | — |
| TC-FE018 | Mobile and desktop layouts work | Responsive browser checks not run: BLOCKED | Not run; no E2E runner | — |

## Phase 5 — Admin Dashboard

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-ADM001 | Admin login page loads | Build route exists; browser request not run: BLOCKED | Not run | — |
| TC-ADM002 | Dashboard requires authentication | Authenticated BFF protections tested; browser page redirect not: PASS (BFF/API) | Automated | `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-ADM003 | Sidebar navigation works | Navigation items verified; browser transitions not: PASS (navigation model) | Automated | `apps/admin/src/components/admin/navigation.test.ts` |
| TC-ADM004 | Every module loads | Route builds; each module not opened in a browser: BLOCKED | Not run | — |
| TC-ADM005 | List views show correct database data | No live Admin/database session: BLOCKED | Not run | — |
| TC-ADM006 | Create forms work | Form validation exists; submit workflow not tested: NOT IMPLEMENTED | Automated partial | `apps/admin/src/lib/forms/contentValidation.test.ts` |
| TC-ADM007 | Edit forms work | Full edit interaction not tested: NOT IMPLEMENTED | Not run | — |
| TC-ADM008 | Delete confirmation works | Media confirmed-delete view is inspected; generic workflow not: NOT IMPLEMENTED | Automated partial | `apps/admin/src/components/admin/MediaLibrary.test.ts` |
| TC-ADM009 | Pagination works | API pagination response parsing is tested; UI interaction is not: PASS (API client) | Automated | `apps/admin/src/lib/api/adminApi.test.ts` |
| TC-ADM010 | Search works | Query encoding is tested; live search result behavior is not: PASS (API client) | Automated | `apps/admin/src/lib/api/adminApi.test.ts` |
| TC-ADM011 | Filters work | Supported filter encoding/validation tested; full UI behavior not: PASS (API/BFF) | Automated | `apps/admin/src/lib/api/adminApi.test.ts`, `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-ADM012 | Loading states work | Media loading-state view is tested; all modules are not: PASS (Media Library) | Automated | `apps/admin/src/components/admin/MediaLibrary.test.ts` |
| TC-ADM013 | Error states work | Safe API/BFF error paths tested; module-wide UI states not: PASS (API/BFF) | Automated | `apps/admin/src/lib/api/adminApi.test.ts`, `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-ADM014 | Empty states work | Media empty-state view tested; all modules are not: PASS (Media Library) | Automated | `apps/admin/src/components/admin/MediaLibrary.test.ts` |
| TC-ADM015 | Notifications appear correctly | Browser notification interaction not tested: NOT IMPLEMENTED | Not run | — |
| TC-ADM016 | Form validation works | Login, localized content, media, message, About, and Settings schemas tested: PASS | Automated | `apps/admin/src/lib/forms/` |
| TC-ADM017 | Five-language editor works | Five locale tabs and editor behavior inspected: PASS (component model) | Automated | `apps/admin/src/components/admin/ContentEditor.test.ts` |
| TC-ADM018 | Localized fields save independently | Independent image selection covered; complete save flow not: NOT IMPLEMENTED | Automated partial | `apps/admin/src/components/admin/ContentEditor.test.ts` |
| TC-ADM019 | Admin UI reflects backend updates | Live backend/UI synchronization not tested: BLOCKED | Not run | — |
| TC-ADM020 | Unauthorized users cannot access Admin pages or APIs | Missing-cookie/mutation-origin and backend auth tests pass; browser page flow not: PASS (API/BFF) | Automated | `apps/admin/src/lib/server/adminProxyCore.test.ts`, `apps/backend/src/auth.test.ts` |
| TC-ADM021 | Responsive layout works | Browser viewport tests not run: BLOCKED | Not run; no E2E runner | — |
| TC-ADM022 | Admin does not expose backend secrets | BFF token/error redaction tests pass; built-bundle scan not run: PASS (BFF only) | Automated | `apps/admin/src/lib/server/adminProxyCore.test.ts` |

## Phase 6 — Authentication and authorization

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-AUTH001 | Bootstrap command runs | Bootstrap flow tested with injected dependencies; live command/database not run: PASS (flow) | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH002 | Incorrect CREATE confirmation cancels setup | Exact confirmation/cancellation tested: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH003 | Correct CREATE confirmation continues setup | Confirmation flow tested: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH004 | Email validation works | Bootstrap email validation tested: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH005 | Display name validation works | Bootstrap display-name validation tested: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH006 | Password input is hidden | Raw terminal mode/no echo asserted: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH007 | Password confirmation mismatch is rejected | Mismatch asserted: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH008 | Minimum password length is enforced | Length validation asserted: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH009 | Password exceeding bcrypt's 72-byte limit is rejected | UTF-8 byte limit asserted: PASS | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH010 | Password is hashed before storage | Salted bcrypt hash and verification asserted: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH011 | Duplicate initial Admin creation is prevented | Single-account bootstrap behavior tested with fakes: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH012 | Successful creation persists the Admin account | Persistence verification flow tested with fake repository; live persistence not: PASS (mocked) | Automated | `apps/backend/src/admin-create.test.ts` |
| TC-AUTH013 | Valid login succeeds | Auth route/service happy-path behavior exercised: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH014 | Incorrect password fails | Generic login failure behavior tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH015 | Unknown email returns a generic authentication error | Generic authentication failure tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH016 | Disabled Admin cannot log in | Disabled-account rejection tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH017 | Access token expiration is handled | Expiry behavior tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH018 | Refresh token rotation works | Rotation tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH019 | Refresh token reuse is rejected | Reuse detection/revocation tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH020 | Logout invalidates session | Logout/session revocation tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH021 | Expired refresh token is rejected | Expired-session behavior tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH022 | Session expiration works | Session expiration tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH023 | Protected Admin APIs reject unauthenticated requests | Middleware and mounted API protection tested: PASS | Automated | `apps/backend/src/auth.test.ts`, `apps/backend/src/api.test.ts` |
| TC-AUTH024 | Protected APIs reject invalid tokens | Auth middleware rejects invalid sessions/tokens: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH025 | Cookie flags are correct | HttpOnly, SameSite, production Secure behavior asserted: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH026 | Origin and CSRF protections work | Mutation-origin protections tested: PASS | Automated | `apps/backend/src/auth.test.ts`, `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-AUTH027 | Login enforces five attempts per IP per 15 minutes | Fifth attempt succeeds through auth and sixth is 429 with `Retry-After`: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH028 | Tokens and credentials are never logged | Error logger omits request messages/stack; token-specific log scan not run: PASS (logger behavior) | Automated | `apps/backend/src/logger.test.ts` |
| TC-AUTH029 | Authenticated Admin API enforces 120 requests per user per minute | 120 requests succeed and the next is 429 with `Retry-After`: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-AUTH030 | Rate-limit middleware fails closed when the store is unavailable | Store outage returns safe 503 before the protected handler: PASS | Automated | `apps/backend/src/rate-limit.test.ts` |

## Phase 7 — Cloudinary media

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-MEDIA001 | Valid image upload intent is created | Signature/intent validation behavior tested with mocks: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA002 | Unsupported file type is rejected | MIME/extension pair validation tested: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA003 | File exceeding size limit is rejected | Per-type byte limits tested: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA004 | Expired signed intent is rejected | Expiry branch not explicitly exercised: NOT IMPLEMENTED | Not run | — |
| TC-MEDIA005 | Invalid Cloudinary asset is rejected | Authoritative metadata mismatch rejected: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA006 | Upload confirmation persists metadata | Persistence boundary tested with mocks; no live DB write: PASS (mocked) | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA007 | Repeated confirmation is idempotent | Idempotent confirmation tested: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA008 | Search and filters work | Resource-type filter propagation covered; media search not: PASS (filter only) | Automated | `apps/backend/src/api.test.ts` |
| TC-MEDIA009 | Localized alt text saves correctly | Localized media schema/form validation tested: PASS | Automated | `apps/backend/src/models.test.ts`, `apps/admin/src/lib/forms/contentValidation.test.ts` |
| TC-MEDIA010 | Referenced media cannot be deleted | Reference-protected deletion tested: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA011 | Unreferenced media deletion works | Full successful live deletion not run: BLOCKED | Not run; provider/database needed | — |
| TC-MEDIA012 | Cloudinary failure does not silently delete metadata | Failure and partial-delete retry paths tested with mocks: PASS | Automated | `apps/backend/src/media.test.ts` |
| TC-MEDIA013 | Unauthorized media operations are rejected | Shared admin auth path tested; media-specific live auth not: PASS (shared middleware) | Automated | `apps/backend/src/auth.test.ts` |
| TC-MEDIA014 | Cloudinary secrets never reach browser code | Source boundary documented; client bundle scan not run: NOT IMPLEMENTED | Not run | — |

## Phase 8 — Deployment readiness

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-DEP001 | Backend production build succeeds | Build command passed: PASS | Automated build | — |
| TC-DEP002 | Admin production build succeeds | Build command passed: PASS | Automated build | — |
| TC-DEP003 | Portfolio production build succeeds | Build command passed: PASS | Automated build | — |
| TC-DEP004 | Production Admin requires authentication | Session and production BFF protections tested offline: PASS (control path) | Automated | `apps/admin/src/lib/server/adminProxyCore.test.ts`, `apps/backend/src/auth.test.ts` |
| TC-DEP005 | Production Admin API rejects unauthorized requests | Protected API/BFF behavior tested offline: PASS (control path) | Automated | `apps/backend/src/auth.test.ts`, `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-DEP006 | Missing required production configuration fails safely | Production environment schema requirements tested: PASS | Automated | `apps/backend/src/auth.test.ts` |
| TC-DEP007 | Development credentials cannot bypass production security | Production insecure backend URL refusal tested; credential-bypass matrix not: PASS (BFF URL check only) | Automated | `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-DEP008 | All health checks behave correctly | Backend health endpoint asserted; deployed health checks not: PASS (local endpoint) | Automated | `apps/backend/src/api.test.ts` |
| TC-DEP009 | Application can start with documented production configuration | No production-configured startup: BLOCKED | Not run | — |
| TC-DEP010 | No secrets are present in tracked files or client bundles | No fresh tracked/client-bundle scan run: NOT IMPLEMENTED | Not run | — |
| TC-DEP011 | Readiness distinguishes MongoDB connectivity from liveness | `/health` remains UP and `/health/ready` returns 503 when DB unavailable: PASS | Automated | `apps/backend/src/health.test.ts` |
| TC-DEP012 | Trusted proxy count cannot be bypassed with arbitrary XFF | Trusted hop selects the closest forwarded IP; disabled trust ignores XFF: PASS | Automated | `apps/backend/src/rate-limit.test.ts` |

## Phase 9 — Contact and messages

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-CONTACT001 | Valid contact form submission succeeds | Valid route persists through mocked backend before success: PASS (mocked) | Automated | `apps/portfolio/src/app/api/contact/route.test.ts`, `apps/backend/src/public-routes.test.ts` |
| TC-CONTACT002 | Missing name is rejected | Invalid contact payload rejection tested: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT003 | Invalid email is rejected | Invalid contact payload rejection tested: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT004 | Missing subject is rejected | Invalid contact payload rejection tested: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT005 | Missing message is rejected | Invalid contact payload rejection tested: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT006 | Message is persisted in MongoDB | Persistence ordering is tested through mocks; MongoDB not used: PASS (mocked boundary) | Automated | `apps/portfolio/src/app/api/contact/route.test.ts`, `apps/backend/src/public-routes.test.ts` |
| TC-CONTACT007 | Success response occurs only after persistence | Persistence-before-success behavior asserted: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT008 | MongoDB failure returns a safe error | Backend failure does not report success: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT025 | Contact quota is five requests per observed IP per hour | Five submissions persist; sixth is 429; persistence is not called again: PASS | Automated | `apps/backend/src/public-routes.test.ts` |
| TC-CONTACT026 | Contact rate limit preserves `Retry-After` through the BFF | Valid upstream retry header is forwarded with the safe 429 response: PASS | Automated | `apps/portfolio/src/app/api/contact/route.test.ts` |
| TC-CONTACT009 | Duplicate submission handling works | Repeated same-key contact request not asserted: NOT IMPLEMENTED | Not run | — |
| TC-CONTACT010 | Loading state works | Browser form interaction not tested: BLOCKED | Not run; no E2E runner | — |
| TC-CONTACT011 | Success message appears after persistence | Browser form interaction not tested: BLOCKED | Not run; no E2E runner | — |
| TC-CONTACT012 | Failed submission does not clear the form | Browser form interaction not tested: BLOCKED | Not run; no E2E runner | — |
| TC-CONTACT013 | Admin can list contact messages | Backend list service/filter behavior tested; live Admin inbox not: PASS (service) | Automated | `apps/backend/src/api.test.ts` |
| TC-CONTACT014 | Admin can open message details | Live Admin detail interaction not tested: NOT IMPLEMENTED | Not run | — |
| TC-CONTACT015 | Admin can mark messages as read | Status timestamp/service path tested: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-CONTACT016 | Admin can mark messages as replied | Status timestamp/service path tested: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-CONTACT017 | Admin can archive messages | Archive status path tested: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-CONTACT018 | Admin can search messages | Message search result behavior not asserted: NOT IMPLEMENTED | Not run | — |
| TC-CONTACT019 | Admin can filter messages | Inclusive date/status filters tested at service level: PASS | Automated | `apps/backend/src/api.test.ts` |
| TC-CONTACT020 | Admin message deletion requires confirmation | Admin browser confirmation flow not tested: NOT IMPLEMENTED | Not run | — |
| TC-CONTACT021 | Public APIs cannot read private messages | Public projections exclude private/internal data; public message route absent: PASS (projection/control) | Automated | `apps/backend/src/api.test.ts` |
| TC-CONTACT022 | IP geolocation failure does not block message submission | Geolocation failure branch not exercised: NOT IMPLEMENTED | Not run | — |
| TC-CONTACT023 | Location metadata is clearly identified as approximate IP-derived data | No UI label test: NOT IMPLEMENTED | Not run | — |
| TC-CONTACT024 | UTC timestamps display correctly in the configured timezone | Admin display/timezone behavior not tested: NOT IMPLEMENTED | Not run | — |

## Phase 10 — Visitor analytics

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-VIS001 | New visitor session is created | Session lifecycle not directly asserted: NOT IMPLEMENTED | Not run | — |
| TC-VIS002 | Existing session is reused | Session reuse not directly asserted: NOT IMPLEMENTED | Not run | — |
| TC-VIS003 | Page view is persisted | Idempotent page-view service persistence boundary tested with fakes: PASS (mocked) | Automated | `apps/backend/src/visitor-analytics.test.ts` |
| TC-VIS004 | Route transitions are tracked | Browser route transitions not tested: BLOCKED | Not run; no E2E runner | — |
| TC-VIS005 | React rerenders do not create duplicate page views | Browser rerender behavior not tested: BLOCKED | Not run; no E2E runner | — |
| TC-VIS006 | Visitor ID is pseudonymous | UUID/schema and absence of raw IP fields asserted: PASS | Automated | `apps/backend/src/models.test.ts`, `apps/backend/src/visitor-analytics.test.ts` |
| TC-VIS007 | Country metadata is stored correctly when available | Live/location-enrichment behavior not exercised: NOT IMPLEMENTED | Not run | — |
| TC-VIS008 | Missing location does not break tracking | Missing-location service branch not directly tested: NOT IMPLEMENTED | Not run | — |
| TC-VIS009 | Device detection works | Full device classification matrix not tested: NOT IMPLEMENTED | Not run | — |
| TC-VIS010 | Browser detection works | Full browser classification matrix not tested: NOT IMPLEMENTED | Not run | — |
| TC-VIS011 | Referrer is handled correctly | Direct traffic referrer summary behavior tested: PASS | Automated | `apps/backend/src/visitor-analytics.test.ts` |
| TC-VIS012 | UTC timestamps are correct | Analytics timestamp persistence not tested against a DB: BLOCKED | Not run | — |
| TC-VIS013 | Session duration is calculated only when enough data exists | Duration branch not asserted: NOT IMPLEMENTED | Not run | — |
| TC-VIS014 | Admin overview aggregates real MongoDB data | No live analytics database: BLOCKED | Not run | — |
| TC-VIS015 | Date filters work | Inclusive UTC analytics range and invalid ranges tested: PASS | Automated | `apps/backend/src/analytics-date-range.test.ts` |
| TC-VIS016 | Country filters work | Analytics country filter results not asserted: NOT IMPLEMENTED | Not run | — |
| TC-VIS017 | Device filters work | Analytics device filter results not asserted: NOT IMPLEMENTED | Not run | — |
| TC-VIS018 | Top pages are correct | Aggregation result not asserted: NOT IMPLEMENTED | Not run | — |
| TC-VIS019 | Unauthorized analytics access is rejected | Shared authenticated admin protections exercised; analytics endpoint-specific denial not: PASS (shared auth) | Automated | `apps/backend/src/auth.test.ts`, `apps/admin/src/lib/server/adminProxyCore.test.ts` |
| TC-VIS020 | Analytics failures do not break portfolio navigation | Analytics proxy fails closed; browser navigation not run: PASS (route boundary) | Automated | `apps/portfolio/src/app/api/analytics/page-view/route.test.ts` |
| TC-VIS021 | Analytics opt-out is respected | Consent component/browser storage behavior not tested: BLOCKED | Not run; no E2E runner | — |
| TC-VIS022 | Retention policy is tested without deleting real data | PageView and VisitorSession have 90-day TTL indexes; Message/CMS schemas have no TTL index: PASS (schema-level; live expiry not verified) | Automated | `apps/backend/src/models.test.ts` |
| TC-VIS023 | Public API quota covers 100 requests per observed IP per minute | First 100 requests are admitted and the 101st is 429: PASS | Automated | `apps/backend/src/public-routes.test.ts` |
| TC-VIS024 | Page-view BFF preserves rate-limit retry timing | Valid upstream `Retry-After` is returned with HTTP 429: PASS | Automated | `apps/portfolio/src/app/api/analytics/page-view/route.test.ts` |

## Phase 11 — AI chatbot

No chatbot widget, API, provider integration, or chatbot setting was found in
the inspected workspaces. Each requested chatbot behavior is therefore
**NOT IMPLEMENTED**, not a failed test.

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| TC-AI001 | Chatbot widget opens and closes | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI002 | Suggested questions work | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI003 | Valid visitor question is accepted | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI004 | Empty messages are rejected | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI005 | Input length limits work | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI006 | OpenAI API success is handled | Chatbot/provider absent: NOT IMPLEMENTED | Not run | — |
| TC-AI007 | OpenAI API failure is handled | Chatbot/provider absent: NOT IMPLEMENTED | Not run | — |
| TC-AI008 | Missing API key returns a safe configuration error | Chatbot/provider absent: NOT IMPLEMENTED | Not run | — |
| TC-AI009 | Streaming responses display correctly | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI010 | Interrupted streaming is handled | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI011 | Retry works | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI012 | Conversation history is bounded | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI013 | Only published content is retrieved | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI014 | Draft content is excluded | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI015 | Pending changes are excluded | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI016 | Archived content is excluded | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI017 | Admin data is never exposed | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI018 | Contact messages are never exposed | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI019 | Chatbot cannot mutate MongoDB | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI020 | Prompt injection attempts are handled safely | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI021 | Unsafe HTML is not executed | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI022 | Rate limits work | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI023 | Usage limits work | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI024 | All five locales work | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI025 | Admin chatbot settings are protected | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI026 | Disabled chatbot does not accept new requests | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI027 | AI failure does not break the portfolio | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| TC-AI028 | API keys are never exposed to frontend code | Chatbot/provider absent: NOT IMPLEMENTED | Not run | — |

## E2E scenarios

No browser E2E test framework/script is configured, and the scenarios require
isolated account/database setup. No browser scenario was attempted. They are
**BLOCKED** rather than treated as passing because workspace builds and unit
tests pass.

| ID | Test title | Actual result / status | Method | Related test file |
|---|---|---|---|---|
| E2E-001 | Admin bootstrap and authentication | No isolated DB or browser runner: BLOCKED | Not run | — |
| E2E-002 | Admin login and dashboard access | No isolated account or browser runner: BLOCKED | Not run | — |
| E2E-003 | Create About content, save draft and verify it is hidden publicly | No isolated DB/browser runner: BLOCKED | Not run | — |
| E2E-004 | Publish About content and verify it appears publicly | No isolated DB/browser runner: BLOCKED | Not run | — |
| E2E-005 | Edit published content and verify changes remain staged | No isolated DB/browser runner: BLOCKED | Not run | — |
| E2E-006 | Republish and verify updated content appears | No isolated DB/browser runner: BLOCKED | Not run | — |
| E2E-007 | Unpublish and verify content disappears | No isolated DB/browser runner: BLOCKED | Not run | — |
| E2E-008 | Create and publish a project with media | No isolated DB, Cloudinary, or browser runner: BLOCKED | Not run | — |
| E2E-009 | Verify all five localized portfolio routes | Build/SEO contract tested; browser E2E not: BLOCKED | Not run | — |
| E2E-010 | Submit contact form and verify Admin receives the message | No isolated DB/account/browser runner: BLOCKED | Not run | — |
| E2E-011 | Visit portfolio pages and verify analytics if implemented | Browser consent/session scenario not run: BLOCKED | Not run | — |
| E2E-012 | Verify chatbot answers from published content if implemented | Chatbot absent: NOT IMPLEMENTED | Not run | — |
| E2E-013 | Verify Admin logout and protected route rejection | Unit auth tests pass; browser E2E not run: BLOCKED | Not run | — |
| E2E-014 | Verify portfolio still works when backend or optional external services are unavailable | Unit failure-boundary tests pass; browser E2E not run: BLOCKED | Not run | — |

## Status totals

Status totals in this registry describe 238 requested scenarios. `PASS`
includes focused offline behavior/contract tests and does not imply live
integration or browser validation. The tests executed summary in
[TEST_EXECUTION_REPORT.md](./TEST_EXECUTION_REPORT.md) is the authoritative
count of actual test-runner functions (109 passed, 0 failed).

| Checklist status | Count |
|---|---:|
| PASS (automated offline evidence; may cover only the stated contract) | 120 |
| FAIL | 0 |
| BLOCKED (requires unconfigured/isolated runtime or browser environment) | 40 |
| NOT IMPLEMENTED (feature or case-specific automation absent) | 78 |
| **Total candidate scenarios** | **238** |
