// ============================================================
// src/components/Requests/RequestCard.tsx
// Individual rental request card enforcing contact privacy gate, owner workflow, and reviews
// ============================================================

import { memo, useState, type FormEvent } from 'react';
import { canRevealOwnerContact } from '@/lib/equipmentCompute';
import { BookingStatus, UserRole, type OwnerProfile, type RentalRequest } from '@/types';

interface RequestCardProps {
  request: RentalRequest;
  owner: OwnerProfile | undefined;
  role: UserRole;
  contactUnlockedText: string;
  contactLockedText: string;
  hasReviewed: boolean;
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onSubmitReview: (equipmentId: string, bookingId: string, name: string, rating: number, comment: string) => void;
}

const STATUS_BADGE: Record<BookingStatus, { cls: string; label: string }> = {
  [BookingStatus.Pending]: { cls: 'bg-amber-900/40 text-amber-300 border-amber-500/40', label: '🟡 Pending' },
  [BookingStatus.Accepted]: { cls: 'bg-emerald-900/40 text-emerald-300 border-emerald-500/40', label: '🟢 Accepted' },
  [BookingStatus.Declined]: { cls: 'bg-red-900/40 text-red-300 border-red-500/40', label: '🔴 Declined' },
  [BookingStatus.Completed]: { cls: 'bg-sky-900/40 text-sky-300 border-sky-500/40', label: '✅ Completed' },
};

export const RequestCard = memo(function RequestCard({
  request, owner, role, contactUnlockedText, contactLockedText, hasReviewed, onUpdateStatus, onSubmitReview,
}: RequestCardProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const badge = STATUS_BADGE[request.status];
  const unlocked = canRevealOwnerContact(request.status);

  function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    onSubmitReview(request.equipmentId, request.id, request.farmerName, rating, comment);
    setComment('');
  }

  return (
    <article aria-label={`Rental request for ${request.equipmentTitle}`} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-white text-sm">{request.equipmentTitle}</h3>
          <p className="text-xs text-slate-400">
            {request.startDate} → {request.endDate} • {request.intendedUse}
          </p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${badge.cls}`}>{badge.label}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-slate-800/40 rounded-xl p-3">
        <div>
          <span className="text-slate-400 block">Farmer & Handoff</span>
          <span className="text-slate-100 font-semibold">{request.farmerName} ({request.farmerVillage})</span>
          <span className="text-slate-400 block">{request.deliveryRequested ? 'Owner Delivery' : 'Farmer Pickup'} • Est. {request.estimatedTotal} INR</span>
        </div>
        <div>
          <span className="text-slate-400 block">Trust & Contact Details</span>
          {unlocked && owner ? (
            <div className="text-emerald-300 font-semibold">
              <div>🔓 {contactUnlockedText}</div>
              <div>{owner.name}: 📞 {owner.phone}</div>
            </div>
          ) : (
            <span className="text-amber-300">🔒 {contactLockedText}</span>
          )}
        </div>
      </div>

      {role === UserRole.Owner && request.status === BookingStatus.Pending && (
        <div className="flex gap-2">
          <button type="button" onClick={() => onUpdateStatus(request.id, BookingStatus.Accepted)} className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold min-h-[40px]">
            ✓ Accept Request
          </button>
          <button type="button" onClick={() => onUpdateStatus(request.id, BookingStatus.Declined)} className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold min-h-[40px]">
            ✕ Decline
          </button>
        </div>
      )}

      {role === UserRole.Owner && request.status === BookingStatus.Accepted && (
        <div>
          <button type="button" onClick={() => onUpdateStatus(request.id, BookingStatus.Completed)} className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold min-h-[40px]">
            Mark Rental Completed
          </button>
        </div>
      )}

      {role === UserRole.Farmer && request.status === BookingStatus.Completed && !hasReviewed && (
        <form onSubmit={handleReviewSubmit} className="border-t border-slate-800 pt-2.5 flex flex-wrap items-center gap-2">
          <label htmlFor={`rate-${request.id}`} className="text-xs text-slate-300">Rate Rental:</label>
          <select id={`rate-${request.id}`} value={rating} onChange={(e) => setRating(Number(e.target.value))} className="bg-slate-800 border border-slate-600 rounded-lg px-2 py-1 text-xs text-white">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>★ {n}</option>)}
          </select>
          <input type="text" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share equipment condition & owner reliability..." required className="flex-1 min-w-[180px] bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1 text-xs text-white" />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Post Review</button>
        </form>
      )}
    </article>
  );
});
