// ============================================================
// src/hooks/useBookingActions.ts
// Encapsulated booking, review, and moderation callbacks with storage sync
// ============================================================

import { useCallback, type Dispatch, type SetStateAction } from 'react';
import type { AlertBannerState, BookingFormInput } from '@/context/types';
import { calculateRentalEstimate, countRentalDays, haversineDistanceKm, isEquipmentAvailable } from '@/lib/equipmentCompute';
import { storageService } from '@/services/storageService';
import { BookingStatus, UserRole, type AbuseReport, type Coordinates, type EquipmentListing, type EquipmentReview, type RentalRequest } from '@/types';

interface UseBookingActionsParams {
  role: UserRole;
  listings: EquipmentListing[];
  requests: RentalRequest[];
  farmerCoords: Coordinates;
  setRequests: Dispatch<SetStateAction<RentalRequest[]>>;
  setReviews: Dispatch<SetStateAction<EquipmentReview[]>>;
  setReports: Dispatch<SetStateAction<AbuseReport[]>>;
  notify: (tone: AlertBannerState['tone'], message: string) => void;
}

export function useBookingActions({
  role, listings, requests, farmerCoords, setRequests, setReviews, setReports, notify,
}: UseBookingActionsParams) {
  const submitBookingRequest = useCallback(
    (input: BookingFormInput): boolean => {
      const target = listings.find((l) => l.id === input.equipmentId);
      if (!target) return false;
      const check = isEquipmentAvailable(target, input.startDate, input.endDate, requests);
      if (!check.available) {
        notify('warning', check.conflictReason ?? 'Selected dates are unavailable.');
        return false;
      }
      const days = countRentalDays(input.startDate, input.endDate);
      const dist = haversineDistanceKm(farmerCoords, target.coordinates);
      const est = calculateRentalEstimate(target, days, dist, input.deliveryRequested);
      const nextReq: RentalRequest = {
        id: `req-${Date.now()}`, equipmentId: target.id, equipmentTitle: target.title,
        farmerName: input.farmerName.trim(), farmerVillage: input.farmerVillage.trim(),
        farmerPhone: input.farmerPhone.trim(), ownerId: target.ownerId,
        startDate: input.startDate, endDate: input.endDate, intendedUse: input.intendedUse.trim(),
        deliveryRequested: input.deliveryRequested, estimatedTotal: est.totalCost,
        notes: input.notes.trim(), status: BookingStatus.Pending, createdAt: Date.now(), updatedAt: Date.now(),
      };
      setRequests((prev) => { const next = [nextReq, ...prev]; storageService.saveRequests(next); return next; });
      notify('success', `Rental request sent for ${target.title} (${days} days).`);
      return true;
    },
    [listings, requests, farmerCoords, setRequests, notify]
  );

  const updateBookingStatus = useCallback(
    (requestId: string, status: BookingStatus) => {
      setRequests((prev) => {
        const next = prev.map((r) => (r.id === requestId ? { ...r, status, updatedAt: Date.now() } : r));
        storageService.saveRequests(next);
        return next;
      });
      notify('success', `Booking ${requestId} marked as ${status}.`);
    },
    [setRequests, notify]
  );

  const submitReview = useCallback(
    (equipmentId: string, bookingId: string, reviewerName: string, rating: number, comment: string) => {
      const nextRev: EquipmentReview = {
        id: `rev-${Date.now()}`, equipmentId, bookingId,
        reviewerName: reviewerName.trim() || 'Local Farmer',
        rating: Math.min(5, Math.max(1, rating)), comment: comment.trim(),
        createdAt: Date.now(), flagged: false,
      };
      setReviews((prev) => { const next = [nextRev, ...prev]; storageService.saveReviews(next); return next; });
      notify('success', 'Thank you! Your post-rental review was published.');
    },
    [setReviews, notify]
  );

  const reportAbuse = useCallback(
    (targetType: 'listing' | 'review', targetId: string, reason: string) => {
      const rep: AbuseReport = { id: `rep-${Date.now()}`, targetType, targetId, reason, reportedBy: role, createdAt: Date.now() };
      setReports((prev) => { const next = [rep, ...prev]; storageService.saveReports(next); return next; });
      if (targetType === 'review') {
        setReviews((prev) => {
          const next = prev.map((r) => (r.id === targetId ? { ...r, flagged: true, flagReason: reason } : r));
          storageService.saveReviews(next);
          return next;
        });
      }
      notify('warning', 'Report logged for community moderation.');
    },
    [role, setReports, setReviews, notify]
  );

  return { submitBookingRequest, updateBookingStatus, submitReview, reportAbuse };
}
