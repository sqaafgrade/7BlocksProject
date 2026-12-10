// ============================================================
// src/components/Discover/EquipmentCard.tsx
// Memoized equipment listing card with trust badges, distance, compare, and booking trigger
// ============================================================

import { memo } from 'react';
import { computeListingTrustSummary, type RankedEquipmentResult } from '@/lib/equipmentCompute';
import type { EquipmentReview, OwnerProfile } from '@/types';

interface EquipmentCardProps {
  result: RankedEquipmentResult;
  owner: OwnerProfile | undefined;
  reviews: EquipmentReview[];
  isCompared: boolean;
  lowBandwidth: boolean;
  onToggleCompare: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

export const EquipmentCard = memo(function EquipmentCard({
  result, owner, reviews, isCompared, lowBandwidth, onToggleCompare, onOpenDetail,
}: EquipmentCardProps) {
  const { listing, distanceKm, travelMinutes, available } = result;
  const trust = computeListingTrustSummary(listing, owner, reviews);

  return (
    <article
      aria-label={`${listing.title} equipment card`}
      className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-3 transition-all hover:border-emerald-500/40"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {!lowBandwidth && (
            <span aria-hidden="true" className="text-2xl bg-slate-800 rounded-xl w-10 h-10 flex items-center justify-center">
              {listing.photoIcon}
            </span>
          )}
          <div>
            <h3 className="font-bold text-white text-sm leading-snug">{listing.title}</h3>
            <p className="text-xs text-slate-400">
              {listing.type} • {listing.condition} Condition
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
            available
              ? 'bg-emerald-900/40 text-emerald-300 border-emerald-500/40'
              : 'bg-amber-900/40 text-amber-300 border-amber-500/40'
          }`}
        >
          {available ? '🟢 Available' : '🟡 Conflict'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-800/40 rounded-xl p-2.5">
        <div>
          <span className="text-slate-400 block">Daily / Hourly</span>
          <span className="font-bold text-white">{listing.pricePerDay} {listing.currency}/day</span>
          <span className="text-slate-400"> ({listing.pricePerHour}/hr)</span>
        </div>
        <div>
          <span className="text-slate-400 block">Location & Travel</span>
          <span className="font-semibold text-sky-300">{listing.village} • {distanceKm} km</span>
          <span className="text-slate-400"> (~{travelMinutes}m)</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-emerald-300 font-semibold">
          🛡️ {trust.trustTier} ({trust.trustScore}/100) • ★ {trust.averageRating}
        </span>
        <span className="text-slate-400">{listing.deliveryMode}</span>
      </div>

      <div className="flex items-center gap-2 pt-1 mt-auto">
        <button
          type="button"
          onClick={() => onOpenDetail(listing.id)}
          className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          Calendar & Book
        </button>
        <button
          type="button"
          aria-pressed={isCompared}
          onClick={() => onToggleCompare(listing.id)}
          className={`py-2.5 px-3 rounded-xl text-xs font-semibold min-h-[44px] border focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
            isCompared
              ? 'bg-sky-600 border-sky-400 text-white'
              : 'bg-slate-800 border-slate-600 text-slate-300 hover:text-white'
          }`}
        >
          {isCompared ? '✓ Compared' : '+ Compare'}
        </button>
      </div>
    </article>
  );
});
