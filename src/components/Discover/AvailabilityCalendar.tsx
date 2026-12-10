// ============================================================
// src/components/Discover/AvailabilityCalendar.tsx
// 14-day equipment availability calendar with color+text+icon legend and .sr-only twin
// ============================================================

import { memo } from 'react';
import { buildCalendarDays } from '@/lib/equipmentCompute';
import type { EquipmentListing, RentalRequest } from '@/types';

interface AvailabilityCalendarProps {
  listing: EquipmentListing;
  requests: RentalRequest[];
  startIso?: string;
}

const STATUS_UI = {
  available: { cls: 'bg-emerald-900/50 border-emerald-500/40 text-emerald-300', icon: '🟢', label: 'Free' },
  booked: { cls: 'bg-red-900/50 border-red-500/40 text-red-300', icon: '🔴', label: 'Booked' },
  blocked: { cls: 'bg-amber-900/50 border-amber-500/40 text-amber-300', icon: '🟡', label: 'Held' },
} as const;

export const AvailabilityCalendar = memo(function AvailabilityCalendar({
  listing, requests, startIso = '2026-12-10',
}: AvailabilityCalendarProps) {
  const days = buildCalendarDays(listing, startIso, 14, requests);

  return (
    <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-bold text-white">14-Day Availability Calendar</h4>
        <div className="flex items-center gap-2 text-[11px] text-slate-300">
          <span>🟢 Free</span>
          <span>🔴 Booked</span>
          <span>🟡 Owner Held</span>
        </div>
      </div>

      <ul className="sr-only" aria-label={`Availability calendar for ${listing.title}`}>
        {days.map((d) => (
          <li key={d.date}>{d.date}: {d.status}</li>
        ))}
      </ul>

      <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
        {days.map((d) => {
          const ui = STATUS_UI[d.status];
          return (
            <div key={d.date} className={`rounded-lg border px-1.5 py-1.5 text-center ${ui.cls}`}>
              <div className="text-[10px] font-bold">{d.date.slice(5)}</div>
              <div className="text-[10px]">{ui.icon} {ui.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
