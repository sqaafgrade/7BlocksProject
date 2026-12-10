// ============================================================
// src/lib/compute/pricingAndMatch.ts
// Pure rental cost calculator, discovery ranking, and unavailable alternative recommender
// ============================================================

import {
  DeliveryMode,
  type Coordinates,
  type EquipmentListing,
  type EquipmentSearchFilter,
  type RentalRequest,
} from '@/types';
import { isEquipmentAvailable } from './dateAvailability';
import { isWithinServiceRadius } from './geoDistance';

export interface RentalCostBreakdown {
  days: number;
  baseCost: number;
  deliveryCost: number;
  totalCost: number;
}

export interface RankedEquipmentResult {
  listing: EquipmentListing;
  distanceKm: number;
  travelMinutes: number;
  withinRadius: boolean;
  available: boolean;
  conflictReason: string | null;
  matchScore: number;
}

export function calculateRentalEstimate(
  listing: EquipmentListing,
  days: number,
  distanceKm: number,
  deliveryRequested: boolean
): RentalCostBreakdown {
  if (!Number.isInteger(days) || days <= 0 || days > 90) {
    throw new RangeError('Rental days must be an integer between 1 and 90.');
  }
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new RangeError('distanceKm must be non-negative.');
  }
  const baseCost = listing.pricePerDay * days;
  const allowsDelivery = listing.deliveryMode !== DeliveryMode.PickupOnly;
  const deliveryCost =
    deliveryRequested && allowsDelivery ? Math.round(distanceKm * listing.deliveryFeePerKm * 2) : 0;
  return { days, baseCost, deliveryCost, totalCost: baseCost + deliveryCost };
}

function matchesSearchFilter(
  listing: EquipmentListing,
  filter: EquipmentSearchFilter,
  distanceKm: number
): boolean {
  const q = filter.query.trim().toLowerCase();
  const textMatch =
    !q ||
    listing.title.toLowerCase().includes(q) ||
    listing.type.toLowerCase().includes(q) ||
    listing.village.toLowerCase().includes(q) ||
    listing.description.toLowerCase().includes(q);
  if (!textMatch) return false;
  if (filter.type !== 'All' && listing.type !== filter.type) return false;
  if (filter.condition !== 'All' && listing.condition !== filter.condition) return false;
  if (filter.village !== 'All' && listing.village !== filter.village) return false;
  if (distanceKm > filter.maxDistanceKm) return false;
  if (listing.pricePerDay > filter.maxPricePerDay) return false;
  if (filter.deliveryOnly && listing.deliveryMode === DeliveryMode.PickupOnly) return false;
  return true;
}

function scoreListing(listing: EquipmentListing, distanceKm: number, available: boolean): number {
  const availabilityBonus = available ? 50 : 0;
  const proximityPoints = Math.max(0, 30 - distanceKm);
  const ratingPoints = listing.rating * 4;
  return Math.round((availabilityBonus + proximityPoints + ratingPoints) * 10) / 10;
}

export function filterAndRankEquipment(
  listings: EquipmentListing[],
  filter: EquipmentSearchFilter,
  farmerCoords: Coordinates,
  requests: RentalRequest[]
): RankedEquipmentResult[] {
  const results: RankedEquipmentResult[] = [];
  for (const listing of listings) {
    if (listing.isFlagged) continue;
    const geo = isWithinServiceRadius(listing, farmerCoords);
    if (!matchesSearchFilter(listing, filter, geo.distanceKm)) continue;
    const avail =
      filter.startDate && filter.endDate
        ? isEquipmentAvailable(listing, filter.startDate, filter.endDate, requests)
        : { available: true, conflictReason: null };
    const matchScore = scoreListing(listing, geo.distanceKm, avail.available);
    results.push({ listing, ...geo, ...avail, matchScore });
  }
  return results.sort((a, b) => b.matchScore - a.matchScore || a.distanceKm - b.distanceKm);
}

export function suggestNearbyAlternatives(
  target: EquipmentListing,
  allListings: EquipmentListing[],
  startDate: string,
  endDate: string,
  farmerCoords: Coordinates,
  requests: RentalRequest[]
): RankedEquipmentResult[] {
  const alternatives: RankedEquipmentResult[] = [];
  for (const candidate of allListings) {
    if (candidate.id === target.id || candidate.isFlagged) continue;
    const avail = isEquipmentAvailable(candidate, startDate, endDate, requests);
    if (!avail.available) continue;
    const geo = isWithinServiceRadius(candidate, farmerCoords);
    const sameTypeBonus = candidate.type === target.type ? 40 : 0;
    const priceDiff = Math.max(0, 20 - Math.abs(candidate.pricePerDay - target.pricePerDay) / 150);
    const matchScore = Math.round((sameTypeBonus + priceDiff + Math.max(0, 25 - geo.distanceKm)) * 10) / 10;
    alternatives.push({ listing: candidate, ...geo, ...avail, matchScore });
  }
  return alternatives
    .sort((a, b) => b.matchScore - a.matchScore || a.distanceKm - b.distanceKm)
    .slice(0, 3);
}
