// ============================================================
// src/test/equipmentCompute.test.ts
// Tier 1: Pure algorithmic unit tests covering date availability, Haversine, pricing, and trust
// ============================================================

import { describe, it, expect } from 'vitest';
import { DEFAULT_LISTINGS, DEFAULT_OWNERS, DEFAULT_REQUESTS, DEFAULT_REVIEWS, VILLAGE_HUBS } from '@/lib/constants';
import {
  buildCalendarDays,
  calculateRentalEstimate,
  canRevealOwnerContact,
  computeListingTrustSummary,
  countRentalDays,
  estimateTravelMinutes,
  filterAndRankEquipment,
  haversineDistanceKm,
  isEquipmentAvailable,
  isWithinServiceRadius,
  parseIsoDate,
  rangesOverlap,
  suggestNearbyAlternatives,
} from '@/lib/equipmentCompute';
import { BookingStatus, DeliveryMode, type EquipmentSearchFilter } from '@/types';

describe('dateAvailability compute engine', () => {
  it('parses valid ISO dates and rejects invalid calendar dates', () => {
    expect(parseIsoDate('2026-12-10')).toBeGreaterThan(0);
    expect(() => parseIsoDate('2026-13-01')).toThrow(RangeError);
    expect(() => parseIsoDate('2026-02-30')).toThrow(RangeError);
    expect(() => parseIsoDate('12/10/2026')).toThrow(RangeError);
  });

  it('counts inclusive rental days and throws when end precedes start', () => {
    expect(countRentalDays('2026-12-10', '2026-12-12')).toBe(3);
    expect(() => countRentalDays('2026-12-15', '2026-12-12')).toThrow(RangeError);
  });

  it('detects overlapping ranges and throws on reversed range', () => {
    expect(rangesOverlap({ startDate: '2026-12-10', endDate: '2026-12-12' }, { startDate: '2026-12-12', endDate: '2026-12-14' })).toBe(true);
    expect(rangesOverlap({ startDate: '2026-12-10', endDate: '2026-12-11' }, { startDate: '2026-12-12', endDate: '2026-12-14' })).toBe(false);
    expect(() => rangesOverlap({ startDate: '2026-12-14', endDate: '2026-12-10' }, { startDate: '2026-12-12', endDate: '2026-12-13' })).toThrow(RangeError);
  });

  it('blocks owner-held dates, outside window dates, and accepted bookings', () => {
    const tractor = DEFAULT_LISTINGS[0];
    expect(() => isEquipmentAvailable(tractor, '2026-12-15', '2026-12-12', DEFAULT_REQUESTS)).toThrow(RangeError);
    expect(isEquipmentAvailable(tractor, '2026-12-14', '2026-12-15', DEFAULT_REQUESTS).available).toBe(false);
    expect(isEquipmentAvailable(tractor, '2026-11-01', '2026-11-02', DEFAULT_REQUESTS).available).toBe(false);
    expect(isEquipmentAvailable(DEFAULT_LISTINGS[1], '2026-12-18', '2026-12-19', DEFAULT_REQUESTS).available).toBe(false);
    expect(isEquipmentAvailable(tractor, '2026-12-25', '2026-12-26', DEFAULT_REQUESTS).available).toBe(true);
  });

  it('builds 14-day calendar statuses and validates numDays bounds', () => {
    const days = buildCalendarDays(DEFAULT_LISTINGS[1], '2026-12-10', 14, DEFAULT_REQUESTS);
    expect(days).toHaveLength(14);
    expect(days.find((d) => d.date === '2026-12-18')?.status).toBe('booked');
    expect(() => buildCalendarDays(DEFAULT_LISTINGS[0], '2026-12-10', 0, [])).toThrow(RangeError);
  });
});

describe('geoDistance, pricing, matching, and trust', () => {
  it('computes Haversine distance, travel minutes, and rejects invalid inputs', () => {
    const dist = haversineDistanceKm(VILLAGE_HUBS[0].coordinates, VILLAGE_HUBS[1].coordinates);
    expect(dist).toBeGreaterThan(2);
    expect(estimateTravelMinutes(0)).toBe(0);
    expect(estimateTravelMinutes(10)).toBeGreaterThan(20);
    expect(() => haversineDistanceKm({ lat: 95, lng: 0 }, VILLAGE_HUBS[0].coordinates)).toThrow(RangeError);
    expect(() => haversineDistanceKm({ lat: Number.NaN, lng: 0 }, VILLAGE_HUBS[0].coordinates)).toThrow(RangeError);
    expect(() => estimateTravelMinutes(-5)).toThrow(RangeError);
    expect(() => estimateTravelMinutes(10, 0)).toThrow(RangeError);
  });

  it('calculates rental estimate with and without delivery', () => {
    const pump = DEFAULT_LISTINGS[3];
    expect(pump.deliveryMode).toBe(DeliveryMode.PickupOnly);
    expect(calculateRentalEstimate(pump, 2, 10, true).deliveryCost).toBe(0);
    const tractor = DEFAULT_LISTINGS[0];
    const est = calculateRentalEstimate(tractor, 3, 5, true);
    expect(est.baseCost).toBe(5400);
    expect(est.deliveryCost).toBe(250);
    expect(() => calculateRentalEstimate(tractor, 0, 5, false)).toThrow(RangeError);
    expect(() => calculateRentalEstimate(tractor, 2, -1, false)).toThrow(RangeError);
  });

  it('filters listings across all criteria and suggests nearby alternatives', () => {
    const baseFilter: EquipmentSearchFilter = {
      query: '', type: 'All', village: 'All', maxDistanceKm: 40,
      maxPricePerDay: 5000, condition: 'All', startDate: '2026-12-14', endDate: '2026-12-15', deliveryOnly: false,
    };
    const ranked = filterAndRankEquipment(DEFAULT_LISTINGS, baseFilter, VILLAGE_HUBS[0].coordinates, DEFAULT_REQUESTS);
    expect(ranked.length).toBe(DEFAULT_LISTINGS.length);
    const narrow = filterAndRankEquipment(
      [{ ...DEFAULT_LISTINGS[0], isFlagged: true }, ...DEFAULT_LISTINGS.slice(1)],
      { ...baseFilter, query: 'pump', village: 'Devgarh', maxDistanceKm: 15, maxPricePerDay: 1000, startDate: '', endDate: '' },
      VILLAGE_HUBS[0].coordinates,
      DEFAULT_REQUESTS
    );
    expect(narrow).toHaveLength(1);
    const deliveryFiltered = filterAndRankEquipment(DEFAULT_LISTINGS, { ...baseFilter, deliveryOnly: true, condition: DEFAULT_LISTINGS[0].condition }, VILLAGE_HUBS[0].coordinates, DEFAULT_REQUESTS);
    expect(deliveryFiltered.every((r) => r.listing.deliveryMode !== DeliveryMode.PickupOnly)).toBe(true);
    const alts = suggestNearbyAlternatives(DEFAULT_LISTINGS[0], DEFAULT_LISTINGS, '2026-12-14', '2026-12-15', VILLAGE_HUBS[0].coordinates, DEFAULT_REQUESTS);
    expect(alts.length).toBeGreaterThan(0);
    expect(alts[0].listing.id).toBe('eq-5');
    expect(isWithinServiceRadius(DEFAULT_LISTINGS[0], VILLAGE_HUBS[0].coordinates).withinRadius).toBe(true);
  });

  it('enforces contact reveal privacy gate and aggregates trust summary', () => {
    expect(canRevealOwnerContact(BookingStatus.Pending)).toBe(false);
    expect(canRevealOwnerContact(BookingStatus.Declined)).toBe(false);
    expect(canRevealOwnerContact(BookingStatus.Accepted)).toBe(true);
    expect(canRevealOwnerContact(BookingStatus.Completed)).toBe(true);
    const trust = computeListingTrustSummary(DEFAULT_LISTINGS[0], DEFAULT_OWNERS[0], DEFAULT_REVIEWS);
    expect(trust.trustTier).toBe('High Trust');
    expect(computeListingTrustSummary(DEFAULT_LISTINGS[5], undefined, []).trustTier).toBe('Standard');
    expect(computeListingTrustSummary(DEFAULT_LISTINGS[5], { ...DEFAULT_OWNERS[0], trustScore: 80, verifiedBadges: [DEFAULT_OWNERS[0].verifiedBadges[0]] }, []).trustTier).toBe('Verified');
  });
});
