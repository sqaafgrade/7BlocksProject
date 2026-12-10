// ============================================================
// src/lib/compute/trustScore.ts
// Pure trust evaluation, review aggregation, and owner-contact privacy gate
// ============================================================

import {
  BookingStatus,
  type EquipmentListing,
  type EquipmentReview,
  type OwnerProfile,
} from '@/types';

export interface TrustSummary {
  trustScore: number;
  trustTier: 'High Trust' | 'Verified' | 'Standard';
  badgeCount: number;
  averageRating: number;
  visibleReviewCount: number;
}

export function canRevealOwnerContact(status: BookingStatus | null): boolean {
  return status === BookingStatus.Accepted || status === BookingStatus.Completed;
}

export function computeListingTrustSummary(
  listing: EquipmentListing,
  owner: OwnerProfile | undefined,
  reviews: EquipmentReview[]
): TrustSummary {
  const activeReviews = reviews.filter((r) => r.equipmentId === listing.id && !r.flagged);
  const averageRating =
    activeReviews.length > 0
      ? Math.round((activeReviews.reduce((acc, r) => acc + r.rating, 0) / activeReviews.length) * 10) / 10
      : listing.rating;
  const badgeCount = owner?.verifiedBadges.length ?? 0;
  const baseScore = owner?.trustScore ?? 75;
  const reviewBonus = Math.min(5, activeReviews.length);
  const trustScore = Math.min(100, Math.round(baseScore + reviewBonus * 0.5));
  const trustTier =
    trustScore >= 92 && badgeCount >= 2
      ? 'High Trust'
      : badgeCount >= 1
        ? 'Verified'
        : 'Standard';
  return {
    trustScore,
    trustTier,
    badgeCount,
    averageRating,
    visibleReviewCount: activeReviews.length || listing.reviewCount,
  };
}
