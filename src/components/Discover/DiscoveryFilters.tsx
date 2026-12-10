// ============================================================
// src/components/Discover/DiscoveryFilters.tsx
// Accessible search, distance, price, condition, and date-window filter bar
// ============================================================

import { memo } from 'react';
import { VILLAGE_HUBS } from '@/lib/constants';
import { EquipmentCondition, EquipmentType, type EquipmentSearchFilter } from '@/types';

interface DiscoveryFiltersProps {
  filter: EquipmentSearchFilter;
  farmerVillageId: string;
  searchPlaceholder: string;
  onVillageChange: (id: string) => void;
  onFilterChange: (patch: Partial<EquipmentSearchFilter>) => void;
}

export const DiscoveryFilters = memo(function DiscoveryFilters({
  filter, farmerVillageId, searchPlaceholder, onVillageChange, onFilterChange,
}: DiscoveryFiltersProps) {
  return (
    <fieldset className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4">
      <legend className="text-sm font-bold text-emerald-400 px-2">Find Local Farm Equipment</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-query" className="text-xs text-slate-400 font-medium">Search Machinery</label>
          <input
            id="filter-query"
            type="search"
            value={filter.query}
            placeholder={searchPlaceholder}
            onChange={(e) => onFilterChange({ query: e.target.value })}
            className="bg-slate-800/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-village" className="text-xs text-slate-400 font-medium">Your Village / Location</label>
          <select
            id="filter-village"
            value={farmerVillageId}
            onChange={(e) => onVillageChange(e.target.value)}
            className="bg-slate-800/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {VILLAGE_HUBS.map((v) => (
              <option key={v.id} value={v.id}>{v.name} ({v.district})</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-type" className="text-xs text-slate-400 font-medium">Equipment Type</label>
          <select
            id="filter-type"
            value={filter.type}
            onChange={(e) => onFilterChange({ type: e.target.value as EquipmentType | 'All' })}
            className="bg-slate-800/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Equipment Types</option>
            {Object.values(EquipmentType).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-condition" className="text-xs text-slate-400 font-medium">Condition</label>
          <select
            id="filter-condition"
            value={filter.condition}
            onChange={(e) => onFilterChange({ condition: e.target.value as EquipmentCondition | 'All' })}
            className="bg-slate-800/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">Any Condition</option>
            {Object.values(EquipmentCondition).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-distance" className="text-xs text-slate-400 font-medium">Max Distance: {filter.maxDistanceKm} km</label>
          <input
            id="filter-distance"
            type="range"
            min={5}
            max={60}
            step={5}
            value={filter.maxDistanceKm}
            onChange={(e) => onFilterChange({ maxDistanceKm: Number(e.target.value) })}
            className="accent-emerald-500 py-2"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-start" className="text-xs text-slate-400 font-medium">Needed From</label>
          <input
            id="filter-start"
            type="date"
            value={filter.startDate}
            onChange={(e) => onFilterChange({ startDate: e.target.value })}
            className="bg-slate-800/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="filter-end" className="text-xs text-slate-400 font-medium">Needed Until</label>
          <input
            id="filter-end"
            type="date"
            value={filter.endDate}
            onChange={(e) => onFilterChange({ endDate: e.target.value })}
            className="bg-slate-800/80 border border-slate-600/60 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-end pb-1">
          <label htmlFor="filter-delivery" className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer min-h-[38px]">
            <input
              id="filter-delivery"
              type="checkbox"
              checked={filter.deliveryOnly}
              onChange={(e) => onFilterChange({ deliveryOnly: e.target.checked })}
              className="w-4 h-4 accent-emerald-500 rounded"
            />
            Delivery Available Only
          </label>
        </div>
      </div>
    </fieldset>
  );
});
