# System Engineering Plan — AgriShare Local

## 1. Domain & Vertical
**AgriShare Local** connects small and medium-sized farmers with local equipment owners, farmer co-ops, and agricultural service providers to rent tractors, harvesters, seed drills, water pumps, rotavators, and sprayers on a short-term seasonal basis.

## 2. Requirements Traceability Matrix (RTM)

| Req ID | Requirement Description | Priority | Target User | Implementation File | Verification Method | Status |
|---|---|---|---|---|---|---|
| **REQ-01** | Equipment listings (type, condition, price, availability window, blocked dates, service area) | `Must` | Owners | `src/components/Owner/OwnerListingForm.tsx`, `OwnerPortalWorkspace.tsx` | `src/test/dom.test.tsx`, `hooks.test.ts` | Verified |
| **REQ-02** | Local discovery by type, village/location, distance radius, condition, and dates | `Must` | Farmers | `src/components/Discover/DiscoveryFilters.tsx`, `DiscoverWorkspace.tsx` | `src/test/dom.test.tsx`, `equipmentCompute.test.ts` | Verified |
| **REQ-03** | Availability calendar & booking conflict prevention | `Must` | Farmers / Owners | `src/components/Discover/AvailabilityCalendar.tsx`, `src/lib/compute/dateAvailability.ts` | `src/test/equipmentCompute.test.ts`, `rendering.test.tsx` | Verified |
| **REQ-04** | Rental request submission with dates, intended use, delivery preference, and status lifecycle | `Must` | Farmers / Owners | `src/components/Discover/BookingRequestForm.tsx`, `src/components/Requests/` | `src/test/hooks.test.ts`, `dom.test.tsx` | Verified |
| **REQ-05** | Trust information: contact unlock ONLY after accepted/completed status + verification badges | `Must` | Farmers / Owners | `src/lib/compute/trustScore.ts`, `RequestCard.tsx`, `EquipmentDetailModal.tsx` | `src/test/equipmentCompute.test.ts`, `dom.test.tsx` | Verified |
| **REQ-06** | Dual-role switcher (`farmer` / `owner`), sample listings, and simulated booking workflow | `Must` | Judges / Users | `src/components/shared/HeaderShell.tsx`, `src/lib/constants/` | `src/test/hooks.test.ts`, `dom.test.tsx` | Verified |
| **REQ-07** | Map-based discovery & Haversine travel distance/time | `Should` | Farmers | `src/components/Discover/LocalAreaMap.tsx`, `src/lib/compute/geoDistance.ts` | `src/test/equipmentCompute.test.ts`, `rendering.test.tsx` | Verified |
| **REQ-08** | Post-rental reviews & abuse reporting | `Should` | Farmers / Owners | `src/components/Requests/RequestCard.tsx`, `EquipmentDetailModal.tsx` | `src/test/hooks.test.ts` | Verified |
| **REQ-09** | Multilingual UI (`en`, `hi`, `es`, `ar` RTL) & low-bandwidth compact mode | `Should` | Rural Farmers | `src/lib/constants/translations.ts`, `HeaderShell.tsx`, `LocalAreaMap.tsx` | `src/test/hooks.test.ts` | Verified |
| **REQ-10** | Nearby available alternative suggestions on date conflict | `Should` | Farmers | `src/components/Discover/AlternativeSuggestions.tsx`, `pricingAndMatch.ts` | `src/test/equipmentCompute.test.ts` | Verified |
| **REQ-11** | Server-side AI cost & safety advisory with SHA-256 LRU cache | `Could` | Farmers | `server/app.ts`, `server/aiService.ts`, `server/cache.ts` | `src/test/api.test.ts` | Verified |
