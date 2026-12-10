// ============================================================
// src/components/Owner/OwnerPortalWorkspace.tsx
// Owner equipment fleet management, native SVG price-sparkline twin, and listing editor
// ============================================================

import { memo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import type { EquipmentListing } from '@/types';
import { OwnerListingForm } from './OwnerListingForm';

export const OwnerPortalWorkspace = memo(function OwnerPortalWorkspace() {
  const { listings, requests, saveOwnerListing } = useAppContext();
  const [editing, setEditing] = useState<EquipmentListing | null>(null);
  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const maxPrice = Math.max(...listings.map((l) => l.pricePerDay), 1);

  return (
    <section aria-label="Equipment owner portal" className="flex flex-col gap-5 fade-in">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Active Fleet Listings</div>
          <div className="text-2xl font-black text-white mt-1">{listings.length}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Pending Booking Requests</div>
          <div className="text-2xl font-black text-amber-300 mt-1">{pendingCount}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-1">
          <div className="text-xs text-slate-400">Daily Rate Spread (INR)</div>
          <ul className="sr-only" aria-label="Fleet daily rates">
            {listings.map((l) => <li key={l.id}>{l.title}: {l.pricePerDay} INR/day</li>)}
          </ul>
          <svg viewBox="0 0 180 40" aria-hidden="true" className="w-full h-10">
            {listings.slice(0, 8).map((l, idx) => {
              const h = Math.max(6, Math.round((l.pricePerDay / maxPrice) * 34));
              return (
                <rect key={l.id} x={idx * 22 + 2} y={38 - h} width={16} height={h} rx={3} fill="#10b981" fillOpacity="0.85" />
              );
            })}
          </svg>
        </div>
      </div>

      <OwnerListingForm
        editingListing={editing}
        onSave={saveOwnerListing}
        onCancelEdit={() => setEditing(null)}
      />

      <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-white">Published Machinery ({listings.length})</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {listings.map((item) => (
            <div key={item.id} className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-white">{item.photoIcon} {item.title}</div>
                <div className="text-slate-400">
                  {item.village} • {item.pricePerDay} {item.currency}/day • {item.condition}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(item)}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold"
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
