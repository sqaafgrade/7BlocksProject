# Code Quality Standards — AgriShare Local

## Layer Segregation
- `src/types/` — Centralized domain enums & strict interfaces (`equipment.ts`, `booking.ts`), zero `any`.
- `src/lib/compute/` — Pure deterministic algorithms (`dateAvailability.ts`, `geoDistance.ts`, `pricingAndMatch.ts`, `trustScore.ts`) re-exported via `src/lib/equipmentCompute.ts`.
- `src/lib/constants/` — Modular baseline datasets (`villages.ts`, `owners.ts`, `listings.ts`, `bookings.ts`, `translations.ts`) re-exported via `src/lib/constants.ts`.
- `src/services/` — Offline-first `storageService.ts` (`safeParse`) and `apiService.ts`.
- `src/hooks/` & `src/context/` — Encapsulated state hooks (`useEquipmentMarketplace.ts`, `useBookingActions.ts`, `useEquipmentAdvisory.ts`) and typed context provider.
- `src/components/` — Memoized React presentation components split into `Discover/`, `Compare/`, `Requests/`, `Owner/`, and `shared/`.
- `server/` & `server.ts` — Modular Express 5 gateway (`cache.ts`, `validators.ts`, `middleware.ts`, `aiService.ts`, `app.ts`).

## Governance & Automation
- Automated CI pipeline in `.github/workflows/ci.yml` (Oxlint, `tsc -b`, Vitest, Vite build).
- Consistent formatting via `.editorconfig` and `.pre-commit-config.yaml`.
- Build compilers (`typescript`, `vite`, `tailwindcss`, `@types/node`, `tsx`) placed in `dependencies` for cloud build reliability.
