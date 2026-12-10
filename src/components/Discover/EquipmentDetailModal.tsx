// ============================================================
// src/components/Discover/EquipmentDetailModal.tsx
// Equipment inspection drawer with calendar, trust privacy gate, conflict alternatives, and reviews
// ============================================================

import { memo } from 'react';
import { useAppContext } from '@/context/AppContext';
import { canRevealOwnerContact, computeListingTrustSummary, isEquipmentAvailable, suggestNearbyAlternatives } from '@/lib/equipmentCompute';
import { AlternativeSuggestions } from './AlternativeSuggestions';
import { AvailabilityCalendar } from './AvailabilityCalendar';
import { BookingRequestForm } from './BookingRequestForm';

export const EquipmentDetailModal = memo(function EquipmentDetailModal() {
  const {
    selectedEquipmentId, setSelectedEquipmentId, listings, owners, requests, reviews,
    filter, farmerCoordinates, strings, submitBookingRequest, reportAbuse,
    advice, adviceLoading, adviceError, loadAdvice, clearAdvice,
  } = useAppContext();

  const listing = listings.find((l) => l.id === selectedEquipmentId);
  if (!listing) return null;

  const owner = owners.find((o) => o.id === listing.ownerId);
  const avail = isEquipmentAvailable(listing, filter.startDate, filter.endDate, requests);
  const alternatives = avail.available
    ? []
    : suggestNearbyAlternatives(listing, listings, filter.startDate, filter.endDate, farmerCoordinates, requests);
  const trust = computeListingTrustSummary(listing, owner, reviews);
  const acceptedBooking = requests.find((r) => r.equipmentId === listing.id && canRevealOwnerContact(r.status));
  const visibleReviews = reviews.filter((r) => r.equipmentId === listing.id && !r.flagged);

  function handleClose() {
    clearAdvice();
    setSelectedEquipmentId(null);
  }

  return (
    <section aria-label={`Details for ${listing.title}`} className="glass-card border border-emerald-500/40 p-5 flex flex-col gap-4 fade-in">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span aria-hidden="true">{listing.photoIcon}</span> {listing.title}
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">{listing.description}</p>
        </div>
        <button type="button" onClick={handleClose} aria-label="Close equipment details" className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-slate-200 hover:bg-slate-700">
          ✕ Close
        </button>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <span className="font-bold text-emerald-300">Owner: {owner?.name ?? 'Local Owner'}</span>
          <span className="text-slate-400"> ({owner?.roleLabel}) • Trust {trust.trustScore}/100</span>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {owner?.verifiedBadges.map((b) => (
              <span key={b} className="px-2 py-0.5 rounded-full bg-emerald-900/40 border border-emerald-500/40 text-emerald-300 text-[11px]">✓ {b}</span>
            ))}
          </div>
        </div>
        <div className="text-right">
          {acceptedBooking && owner ? (
            <div className="text-emerald-300 font-semibold">
              <div>🔓 {strings.contactUnlocked}</div>
              <div>📞 {owner.phone} • WhatsApp: {owner.whatsapp}</div>
            </div>
          ) : (
            <span className="text-amber-300">🔒 {strings.contactLocked}</span>
          )}
        </div>
      </div>

      <AvailabilityCalendar listing={listing} requests={requests} />

      {!avail.available && avail.conflictReason && (
        <AlternativeSuggestions
          conflictReason={avail.conflictReason}
          alternatives={alternatives}
          onSwitchEquipment={(id) => { clearAdvice(); setSelectedEquipmentId(id); }}
        />
      )}

      <BookingRequestForm
        listing={listing}
        distanceKm={5}
        initialStart={filter.startDate}
        initialEnd={filter.endDate}
        available={avail.available}
        advice={advice}
        adviceLoading={adviceLoading}
        adviceError={adviceError}
        onSubmitBooking={submitBookingRequest}
        onRequestAdvice={(days, use) => { void loadAdvice(listing, days, use); }}
      />

      <div className="border-t border-slate-800 pt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-200">Verified Farmer Reviews ({visibleReviews.length})</h4>
          <button type="button" onClick={() => reportAbuse('listing', listing.id, 'Inaccurate listing details')} className="text-[11px] text-amber-400 hover:underline">
            ⚑ Report Listing
          </button>
        </div>
        {visibleReviews.length === 0 ? (
          <p className="text-xs text-slate-400">No reviews yet for this machine.</p>
        ) : (
          visibleReviews.map((rev) => (
            <div key={rev.id} className="bg-slate-900/60 border border-slate-800 rounded-lg p-2.5 text-xs flex justify-between gap-2">
              <div>
                <span className="font-bold text-white">{rev.reviewerName}</span>
                <span className="text-amber-300"> • ★ {rev.rating}/5</span>
                <p className="text-slate-300 mt-0.5">{rev.comment}</p>
              </div>
              <button type="button" onClick={() => reportAbuse('review', rev.id, 'Abusive or spam review')} className="text-[11px] text-slate-400 hover:text-red-300 self-start">
                Report
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
});
