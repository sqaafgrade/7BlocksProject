// ============================================================
// src/components/Compare/CompareTable.tsx
// Side-by-side comparison of price, availability, distance, condition, and trust badges
// ============================================================

import { memo } from 'react';
import { useAppContext } from '@/context/AppContext';
import { computeListingTrustSummary, isEquipmentAvailable, isWithinServiceRadius } from '@/lib/equipmentCompute';
import { TabId } from '@/types';

export const CompareTable = memo(function CompareTable() {
  const {
    listings, owners, reviews, requests, compareIds, toggleCompare,
    farmerCoordinates, filter, setSelectedEquipmentId, setActiveTab,
  } = useAppContext();

  const items = listings.filter((l) => compareIds.includes(l.id));

  if (items.length === 0) {
    return (
      <section aria-label="Equipment comparison" className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center flex flex-col gap-3 fade-in">
        <h2 className="text-lg font-bold text-white">Compare Equipment Side-by-Side</h2>
        <p className="text-sm text-slate-400">Select "+ Compare" on up to 3 listings in Discover to compare daily rates, travel distance, and availability.</p>
        <button type="button" onClick={() => setActiveTab(TabId.Discover)} className="mx-auto px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
          Browse Equipment
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Equipment side-by-side comparison" className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-5 flex flex-col gap-4 fade-in overflow-x-auto">
      <h2 className="text-lg font-bold text-white flex items-center gap-2">
        <span aria-hidden="true">⚖️</span> Side-by-Side Equipment Comparison ({items.length}/3)
      </h2>
      <table className="w-full text-left text-xs border-collapse min-w-[540px]">
        <thead>
          <tr className="border-b border-slate-700 text-slate-300">
            <th className="py-2.5 pr-4">Feature</th>
            {items.map((item) => (
              <th key={item.id} className="py-2.5 px-3 font-bold text-white">
                {item.photoIcon} {item.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800 text-slate-200">
          <tr>
            <td className="py-2.5 pr-4 text-slate-400">Daily / Hourly Price</td>
            {items.map((i) => <td key={i.id} className="py-2.5 px-3 font-bold text-emerald-300">{i.pricePerDay} {i.currency}/day ({i.pricePerHour}/hr)</td>)}
          </tr>
          <tr>
            <td className="py-2.5 pr-4 text-slate-400">Condition & Type</td>
            {items.map((i) => <td key={i.id} className="py-2.5 px-3">{i.condition} • {i.type}</td>)}
          </tr>
          <tr>
            <td className="py-2.5 pr-4 text-slate-400">Location & Travel</td>
            {items.map((i) => {
              const geo = isWithinServiceRadius(i, farmerCoordinates);
              return <td key={i.id} className="py-2.5 px-3 text-sky-300">{i.village} • {geo.distanceKm} km (~{geo.travelMinutes} min)</td>;
            })}
          </tr>
          <tr>
            <td className="py-2.5 pr-4 text-slate-400">Selected Dates ({filter.startDate})</td>
            {items.map((i) => {
              const av = isEquipmentAvailable(i, filter.startDate, filter.endDate, requests);
              return <td key={i.id} className="py-2.5 px-3">{av.available ? '🟢 Available' : '🟡 Conflict'}</td>;
            })}
          </tr>
          <tr>
            <td className="py-2.5 pr-4 text-slate-400">Delivery & Trust</td>
            {items.map((i) => {
              const tr = computeListingTrustSummary(i, owners.find((o) => o.id === i.ownerId), reviews);
              return <td key={i.id} className="py-2.5 px-3">{i.deliveryMode} • ★ {tr.averageRating} ({tr.trustTier})</td>;
            })}
          </tr>
          <tr>
            <td className="py-2.5 pr-4 text-slate-400">Actions</td>
            {items.map((i) => (
              <td key={i.id} className="py-2.5 px-3 flex gap-2">
                <button type="button" onClick={() => { setSelectedEquipmentId(i.id); setActiveTab(TabId.Discover); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">Book</button>
                <button type="button" onClick={() => toggleCompare(i.id)} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300">Remove</button>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
});
