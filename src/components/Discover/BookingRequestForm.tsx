// ============================================================
// src/components/Discover/BookingRequestForm.tsx
// Accessible rental request form with cost breakdown and server-side AI advice panel
// ============================================================

import { memo, useState, type FormEvent } from 'react';
import type { BookingFormInput } from '@/context/types';
import { calculateRentalEstimate, countRentalDays } from '@/lib/equipmentCompute';
import { DeliveryMode, type EquipmentAdviceResponse, type EquipmentListing } from '@/types';

interface BookingRequestFormProps {
  listing: EquipmentListing;
  distanceKm: number;
  initialStart: string;
  initialEnd: string;
  available: boolean;
  advice: EquipmentAdviceResponse | null;
  adviceLoading: boolean;
  adviceError: string | null;
  onSubmitBooking: (input: BookingFormInput) => boolean;
  onRequestAdvice: (days: number, intendedUse: string) => void;
}

export const BookingRequestForm = memo(function BookingRequestForm({
  listing, distanceKm, initialStart, initialEnd, available,
  advice, adviceLoading, adviceError, onSubmitBooking, onRequestAdvice,
}: BookingRequestFormProps) {
  const [farmerName, setFarmerName] = useState('Suresh Patel');
  const [farmerVillage, setFarmerVillage] = useState('Rampur');
  const [farmerPhone, setFarmerPhone] = useState('+91-98111-22001');
  const [startDate, setStartDate] = useState(initialStart || '2026-12-12');
  const [endDate, setEndDate] = useState(initialEnd || '2026-12-13');
  const [intendedUse, setIntendedUse] = useState('Winter wheat sowing and seedbed prep');
  const [deliveryRequested, setDeliveryRequested] = useState(listing.deliveryMode !== DeliveryMode.PickupOnly);
  const [notes, setNotes] = useState('');

  let days = 1;
  let totalCost = listing.pricePerDay;
  try {
    days = countRentalDays(startDate, endDate);
    totalCost = calculateRentalEstimate(listing, days, distanceKm, deliveryRequested).totalCost;
  } catch {
    days = 1;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmitBooking({
      equipmentId: listing.id, farmerName, farmerVillage, farmerPhone,
      startDate, endDate, intendedUse, deliveryRequested, notes,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <fieldset className="border border-slate-700/60 rounded-xl p-3 bg-slate-800/40 flex flex-col gap-2.5">
        <legend className="text-xs font-bold text-emerald-400 px-2">Send Rental Request</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor="req-start" className="text-xs text-slate-400">Start Date</label>
            <input id="req-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="req-end" className="text-xs text-slate-400">End Date</label>
            <input id="req-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="req-farmer" className="text-xs text-slate-400">Your Name</label>
            <input id="req-farmer" type="text" value={farmerName} onChange={(e) => setFarmerName(e.target.value)} required className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="req-village" className="text-xs text-slate-400">Your Village</label>
            <input id="req-village" type="text" value={farmerVillage} onChange={(e) => setFarmerVillage(e.target.value)} required className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
          </div>
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label htmlFor="req-phone" className="text-xs text-slate-400">Contact Phone</label>
            <input id="req-phone" type="tel" value={farmerPhone} onChange={(e) => setFarmerPhone(e.target.value)} required className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="req-use" className="text-xs text-slate-400">Intended Field Use</label>
          <input id="req-use" type="text" value={intendedUse} onChange={(e) => setIntendedUse(e.target.value)} required className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label htmlFor="req-delivery" className="flex items-center gap-2 text-slate-200">
            <input id="req-delivery" type="checkbox" disabled={listing.deliveryMode === DeliveryMode.PickupOnly} checked={deliveryRequested} onChange={(e) => setDeliveryRequested(e.target.checked)} className="accent-emerald-500" />
            Request owner delivery ({listing.deliveryMode})
          </label>
          <span className="font-bold text-emerald-300">Est. Total: {totalCost} {listing.currency} ({days}d)</span>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="req-notes" className="text-xs text-slate-400">Pickup / Handoff Notes (Optional)</label>
          <input id="req-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Plot landmark or morning timing" className="bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-white" />
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!available} className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-teal-600 text-white disabled:opacity-40 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-emerald-500">
          Send Rental Request
        </button>
        <button type="button" onClick={() => onRequestAdvice(days, intendedUse)} className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-sky-700 hover:bg-sky-600 text-white min-h-[44px] focus:outline-none focus:ring-2 focus:ring-sky-400">
          ✨ Cost & Safety Advice
        </button>
      </div>

      <div aria-live="polite" aria-busy={adviceLoading}>
        {adviceLoading && <p className="text-xs text-sky-300">Analyzing rental plan…</p>}
        {adviceError && <p className="text-xs text-red-300">{adviceError}</p>}
        {advice && !adviceLoading && (
          <div className="bg-sky-950/40 border border-sky-500/40 rounded-xl p-3 text-xs flex flex-col gap-1.5">
            <p className="font-semibold text-sky-200">{advice.summary}</p>
            <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
              {advice.costTips.map((t, i) => <li key={i}>{t}</li>)}
              {advice.safetyChecklist.map((s, i) => <li key={`s-${i}`}>{s}</li>)}
            </ul>
          </div>
        )}
      </div>
    </form>
  );
});
