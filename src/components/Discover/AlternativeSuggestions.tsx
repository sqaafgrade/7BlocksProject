// ============================================================
// src/components/Discover/AlternativeSuggestions.tsx
// Suggests nearby available machinery when requested dates conflict
// ============================================================

import { memo } from 'react';
import type { RankedEquipmentResult } from '@/lib/equipmentCompute';

interface AlternativeSuggestionsProps {
  conflictReason: string;
  alternatives: RankedEquipmentResult[];
  onSwitchEquipment: (equipmentId: string) => void;
}

export const AlternativeSuggestions = memo(function AlternativeSuggestions({
  conflictReason, alternatives, onSwitchEquipment,
}: AlternativeSuggestionsProps) {
  return (
    <div role="status" className="bg-amber-950/50 border border-amber-500/50 rounded-xl p-3 flex flex-col gap-2.5">
      <div className="text-xs text-amber-200 font-semibold">
        ⚠️ Unavailable for selected dates: {conflictReason}
      </div>
      {alternatives.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-slate-300 font-medium">Available nearby alternatives:</p>
          {alternatives.map((alt) => (
            <div
              key={alt.listing.id}
              className="flex items-center justify-between gap-2 bg-slate-900/70 border border-slate-700/60 rounded-lg px-3 py-2"
            >
              <div className="text-xs">
                <div className="font-bold text-white">{alt.listing.title}</div>
                <div className="text-slate-400">
                  {alt.listing.village} ({alt.distanceKm} km) • {alt.listing.pricePerDay} {alt.listing.currency}/day
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSwitchEquipment(alt.listing.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                Switch
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400">Try shifting your dates on the calendar above.</p>
      )}
    </div>
  );
});
