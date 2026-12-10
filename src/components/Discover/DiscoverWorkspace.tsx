// ============================================================
// src/components/Discover/DiscoverWorkspace.tsx
// Primary farmer discovery workspace uniting filters, area map, ranked cards, and detail booking
// ============================================================

import { memo } from 'react';
import { useAppContext } from '@/context/AppContext';
import { DiscoveryFilters } from './DiscoveryFilters';
import { EquipmentCard } from './EquipmentCard';
import { EquipmentDetailModal } from './EquipmentDetailModal';
import { LocalAreaMap } from './LocalAreaMap';

export const DiscoverWorkspace = memo(function DiscoverWorkspace() {
  const {
    filter, setFilter, farmerVillageId, setFarmerVillageId, farmerCoordinates,
    rankedResults, owners, reviews, compareIds, toggleCompare,
    setSelectedEquipmentId, lowBandwidth, strings,
  } = useAppContext();

  return (
    <div className="flex flex-col gap-5 fade-in">
      <DiscoveryFilters
        filter={filter}
        farmerVillageId={farmerVillageId}
        searchPlaceholder={strings.searchPlaceholder}
        onVillageChange={setFarmerVillageId}
        onFilterChange={setFilter}
      />

      <EquipmentDetailModal />

      <LocalAreaMap
        farmerCoords={farmerCoordinates}
        results={rankedResults}
        lowBandwidth={lowBandwidth}
        onSelect={setSelectedEquipmentId}
      />

      <section aria-label="Available farm equipment results" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Nearby Machinery ({rankedResults.length})
          </h2>
          <span className="text-xs text-slate-400">Sorted by availability, proximity & rating</span>
        </div>

        {rankedResults.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
            No equipment matches your current filters. Increase max distance or clear search terms.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rankedResults.map((res) => (
              <EquipmentCard
                key={res.listing.id}
                result={res}
                owner={owners.find((o) => o.id === res.listing.ownerId)}
                reviews={reviews}
                isCompared={compareIds.includes(res.listing.id)}
                lowBandwidth={lowBandwidth}
                onToggleCompare={toggleCompare}
                onOpenDetail={setSelectedEquipmentId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
});
