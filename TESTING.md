# Testing Standards & Verification — AgriShare Local

## 1. Multi-Tier Test Architecture
All automated tests execute via **Vitest** with **JSDOM** and **Testing Library**:

| Test File | Tier | Scope | Tests |
|---|---|---|---|
| `src/test/equipmentCompute.test.ts` | Tier 1 | Pure compute engine (`dateAvailability`, `geoDistance`, `pricingAndMatch`, `trustScore`) | 9 |
| `src/test/hooks.test.ts` | Tier 2 | Custom hook state transitions (`renderHook` + `act`), role switch, RTL, conflict blocking, moderation | 4 |
| `src/test/rendering.test.tsx` | Tier 3 | Semantic HTML5 landmarks and `.sr-only` twin representations | 3 |
| `src/test/dom.test.tsx` | Tier 4 | User DOM interactions (filtering, calendar drawer, compare/requests tabs, owner listing publish) | 3 |
| `src/test/api.test.ts` | Tier 5 | Express 5 HTTP API, Helmet headers, SHA-256 cache hit, 400 validation, SPA fallback | 4 |
| **TOTAL** | **All 5 Tiers** | **Full Verification Suite** | **23 / 23 Passing** |

## 2. Compute Coverage (`npm run test:coverage`)
V8 coverage on `src/lib/compute/`:
- **Statements:** 99.23% (`geoDistance.ts` 100%, `pricingAndMatch.ts` 100%, `trustScore.ts` 100%, `dateAvailability.ts` 97.72%)
- **Functions:** 100%
- **Branches:** 95.52%
- **Lines:** 99.23%

## 3. Running Tests
```bash
npm run test:run
npm run test:coverage
```
