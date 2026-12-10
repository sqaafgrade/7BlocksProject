// ============================================================
// src/components/Discover/LocalAreaMap.tsx
// Lightweight native SVG map plotting nearby machinery with .sr-only structured twin
// Per ACCESSIBILITY.md §3 and EFFICIENCY.md §3
// ============================================================

import { memo } from 'react';
import type { RankedEquipmentResult } from '@/lib/equipmentCompute';
import type { Coordinates } from '@/types';

interface LocalAreaMapProps {
  farmerCoords: Coordinates;
  results: RankedEquipmentResult[];
  lowBandwidth: boolean;
  onSelect: (id: string) => void;
}

function projectCoord(coord: Coordinates, origin: Coordinates): { x: number; y: number } {
  const x = Math.max(24, Math.min(396, 210 + (coord.lng - origin.lng) * 1400));
  const y = Math.max(20, Math.min(180, 100 - (coord.lat - origin.lat) * 1400));
  return { x, y };
}

export const LocalAreaMap = memo(function LocalAreaMap({
  farmerCoords, results, lowBandwidth, onSelect,
}: LocalAreaMapProps) {
  return (
    <section aria-label="Local area equipment distance map" className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <span aria-hidden="true">🗺️</span> Local Area Map & Travel Distance
        </h2>
        <span className="text-xs text-slate-400">{results.length} listings within range</span>
      </div>

      {/* Screen-reader-only structured twin (WCAG SC 1.1.1) */}
      <ul className="sr-only" aria-label="Equipment locations and distances list">
        {results.map((r) => (
          <li key={r.listing.id}>
            {r.listing.title} in {r.listing.village}: {r.distanceKm} km away (~{r.travelMinutes} min travel),{' '}
            {r.available ? 'Available' : 'Unavailable'} for selected dates.
          </li>
        ))}
      </ul>

      {lowBandwidth ? (
        <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-xl px-3 py-2">
          Low-Bandwidth Mode active: SVG map paused to save mobile data. Distances remain visible on every card.
        </p>
      ) : (
        <div className="relative rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden">
          <svg viewBox="0 0 420 200" aria-hidden="true" role="presentation" className="w-full h-44">
            <circle cx="210" cy="100" r="78" fill="none" stroke="#1e293b" strokeDasharray="4 4" />
            <circle cx="210" cy="100" r="42" fill="none" stroke="#1e293b" strokeDasharray="4 4" />
            <circle cx="210" cy="100" r="7" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2" />
            <text x="210" y="118" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="bold">You</text>
            {results.map((r) => {
              const pt = projectCoord(r.listing.coordinates, farmerCoords);
              const color = r.available ? '#10b981' : '#f59e0b';
              return (
                <g key={r.listing.id} onClick={() => onSelect(r.listing.id)} style={{ cursor: 'pointer' }}>
                  <line x1="210" y1="100" x2={pt.x} y2={pt.y} stroke={color} strokeOpacity="0.35" strokeWidth="1.5" />
                  <circle cx={pt.x} cy={pt.y} r="6" fill={color} stroke="#020817" strokeWidth="1.5" />
                  <text x={pt.x} y={pt.y - 9} textAnchor="middle" fill="#e2e8f0" fontSize="8.5">
                    {r.listing.village} ({r.distanceKm}km)
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
});
