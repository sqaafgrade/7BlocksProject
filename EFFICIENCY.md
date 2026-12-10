# Efficiency & Performance — AgriShare Local

## 1. Server-Side SHA-256 LRU Response Cache (`server/cache.ts`)
- Computes a 16-char SHA-256 hash of validated advisory payloads.
- Stores up to `MAX_CACHE_ENTRIES = 100` entries in an in-memory `Map` with LRU eviction, delivering repeat advisory responses in <10ms without redundant LLM calls.

## 2. Zero Heavy Chart Libraries (Native SVGs)
- Avoids heavy charting/mapping libraries (Chart.js, Recharts, Leaflet).
- Renders the Local Area Equipment Map (`LocalAreaMap.tsx`) and Owner Daily Rate Spread sparkline (`OwnerPortalWorkspace.tsx`) as lightweight inline SVGs.

## 3. Low-Bandwidth Rural Mobile Mode
- Farmers can toggle **Low-Bandwidth Mode** in the header to collapse SVG map rendering and hide decorative icons while preserving full discovery, pricing, distance, and booking capability.

## 4. Frontend Render Optimization & Lean Bundle
- All presentation components wrapped in `React.memo`.
- Derived rankings (`filterAndRankEquipment`) memoized in `useMemo`; callbacks stabilized with `useCallback`.
- Vite production build produces a compact bundle (`291.68 kB` JS / `87.45 kB` gzip) in `<1s`.
