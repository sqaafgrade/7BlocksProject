# Security Standards & OWASP Defenses — AgriShare Local

## 1. Zero-Trust AI Key Custody
- `GEMINI_API_KEY` is read exclusively in `server/aiService.ts` via `process.env`.
- Zero secrets are committed or prefixed with `VITE_`.

## 2. Perimeter Hardening (`server/middleware.ts`)
- **Helmet CSP:** Enforces strict `defaultSrc`, `scriptSrc`, `styleSrc`, `connectSrc`, `objectSrc: ["'none'"]`, and `referrerPolicy`.
- **Dynamic CORS Allowlist:** Validates origins dynamically against trusted localhost and deployment domains.
- **Payload Cap:** `express.json({ limit: '15kb' })` prevents oversized buffer/memory exhaustion attacks.
- **Rate Limiting:** `aiRateLimiter` caps `/api/equipment-advice` at 30 requests/minute per IP.

## 3. Input Validation & Prompt Injection Defense (`server/validators.ts`)
- Explicit type guards (`validateAdvicePayload`, `isFiniteNumber`) enforce enum allowlists (`Tractor`, `Harvester`, `Seed Drill`, `Water Pump`, `Rotavator`, `Sprayer`), allowed languages (`en`, `hi`, `es`, `ar`), integer day bounds (`1..90`), and price bounds (`>0..100000`).
- Control characters (`0..31`) are stripped via dynamic `RegExp` construction without triggering Oxlint literal warnings.

## 4. CWE-209 Safe Errors & Database Isolation
- Global `safeErrorHandler` logs error details server-side and returns generic `{ error: 'Internal Server Error' }`.
- `firestore.rules` enforces per-user `/users/{userId}/**` isolation with default deny.
- Owner phone/WhatsApp contact details remain gated behind `canRevealOwnerContact()` until booking acceptance.
