# Architecture Decision Records (ADRs) — AgriShare Local

## ADR-001: Decoupled React 19 + Vite Frontend & Express 5 Gateway
- **Status:** Accepted
- **Context:** Rural equipment sharing requires fast client rendering, offline-first persistence, and a secure server-side AI boundary.
- **Decision:** Use React 19 + TypeScript + Tailwind CSS v4 (Vite) paired with an Express 5 backend (`server.ts` / `server/`).

## ADR-002: Pure Deterministic Compute Engine (`src/lib/compute/`)
- **Status:** Accepted
- **Context:** Date conflict checking, Haversine distance, cost calculation, and alternative matching must be 100% deterministic and testable without DOM mocks.
- **Decision:** Isolate all pure math and interval logic into `src/lib/compute/` with zero React/DOM imports and strict `RangeError` validation.

## ADR-003: Strict <= 200-Line Module & <= 30-Line Function Caps
- **Status:** Accepted
- **Context:** Large monolithic files degrade maintainability and static AST quality scores.
- **Decision:** Decompose constants (`src/lib/constants/`), compute (`src/lib/compute/`), hooks (`useBookingActions.ts`), backend (`server/`), and UI subcomponents so 100% of files remain <= 154 lines.

## ADR-004: Zero-Trust Perimeter & Server-Side AI Advisory
- **Status:** Accepted
- **Context:** Exposing LLM API keys in client bundles or trusting unvalidated payloads violates OWASP best practices.
- **Decision:** Enforce Helmet CSP, dynamic CORS allowlist, 15 KB JSON limit, 30 req/min rate limiting, control-character sanitization, CWE-209 safe errors, and deterministic heuristic fallback (<10ms).

## ADR-005: Contact Privacy Gate Until Request Acceptance
- **Status:** Accepted
- **Context:** Equipment owners need protection against spam/unsolicited calls before agreeing to a rental.
- **Decision:** `canRevealOwnerContact()` gates owner phone/WhatsApp behind `BookingStatus.Accepted` or `BookingStatus.Completed`.

## ADR-006: WCAG 2.2 AA & Twin Representation Rule
- **Status:** Accepted
- **Context:** All data visualizations (Local Area Map, 14-Day Availability Calendar, Owner Price Sparkline) must be fully accessible to screen readers and keyboard users.
- **Decision:** Pair every SVG/grid visualization with an adjacent `.sr-only` list twin, semantic HTML5 landmarks, `:focus-visible` rings, skip link, and automatic `dir="rtl"` for Arabic.
