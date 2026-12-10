// ============================================================
// src/components/Requests/RequestsWorkspace.tsx
// Displays rental booking lifecycle across Pending, Accepted, Declined, and Completed states
// ============================================================

import { memo } from 'react';
import { useAppContext } from '@/context/AppContext';
import { RequestCard } from './RequestCard';

export const RequestsWorkspace = memo(function RequestsWorkspace() {
  const {
    requests, owners, reviews, role, strings, updateBookingStatus, submitReview,
  } = useAppContext();

  return (
    <section aria-label="Rental requests and booking status" className="flex flex-col gap-4 fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span aria-hidden="true">📋</span> Rental Requests & Coordination
          </h2>
          <p className="text-xs text-slate-400">
            Switch between Farmer & Owner roles in the header to test approving requests, unlocking contacts, and posting reviews.
          </p>
        </div>
        <span className="text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-full">
          {requests.length} total requests
        </span>
      </div>

      {requests.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
          No rental requests yet. Discover nearby equipment to send your first request.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {requests.map((req) => (
            <RequestCard
              key={req.id}
              request={req}
              owner={owners.find((o) => o.id === req.ownerId)}
              role={role}
              contactUnlockedText={strings.contactUnlocked}
              contactLockedText={strings.contactLocked}
              hasReviewed={reviews.some((rv) => rv.bookingId === req.id)}
              onUpdateStatus={updateBookingStatus}
              onSubmitReview={submitReview}
            />
          ))}
        </div>
      )}
    </section>
  );
});
