import { describe, expect, it } from 'vitest';
import {
  computeDashboardMetrics,
  dateAfter,
  dayNumber,
  distanceKm,
  listingRatingSummary,
  money,
  nextAvailableWindow,
  rangeHasBlockedDay,
  readableError,
  rentalDays,
  validateRental,
} from '../src/lib/domain';
import type { Booking, Review } from '../src/lib/domain';
import { buildStarterListing, SEED_OWNER_EMAIL, STARTER_CATALOG } from '../src/lib/starterCatalog';

describe('domain helpers', () => {
  it('computes consecutive rental days from 1 to 14 days', () => {
    const start = dateAfter(2);
    const end = dateAfter(4);
    expect(rentalDays(start, start)).toEqual([dayNumber(start)]);
    expect(rentalDays(start, end)).toHaveLength(3);
    expect(() => rentalDays(end, start)).toThrow('Choose a rental of 1 to 14 days.');
    expect(() => rentalDays(start, dateAfter(20))).toThrow('Choose a rental of 1 to 14 days.');
  });

  it('detects blocked day overlaps and finds next available window', () => {
    const d1 = dateAfter(1);
    const d2 = dateAfter(2);
    const d3 = dateAfter(3);
    const d5 = dateAfter(5);
    const blocked = [dayNumber(d2)];

    expect(rangeHasBlockedDay(d1, d3, blocked)).toBe(true);
    expect(rangeHasBlockedDay(d3, d5, blocked)).toBe(false);

    const window2 = nextAvailableWindow(dateAfter(0), dateAfter(10), [dayNumber(dateAfter(0)), dayNumber(d1)], 2);
    expect(window2).toEqual({ start: d2, end: d3 });

    const impossible = nextAvailableWindow(dateAfter(1), dateAfter(2), [dayNumber(d2)], 2);
    expect(impossible).toBeNull();
  });

  it('validates rental eligibility against listing and schedule', () => {
    const owner = { uid: 'owner-uid-1234', name: 'Vinay Bhadane', photo: '' };
    const tractor = buildStarterListing(STARTER_CATALOG[0], owner, 'https://example.com/tractor.jpg', 0);
    const start = dateAfter(2);
    const end = dateAfter(3);

    expect(validateRental(tractor, start, end, [])).toHaveLength(2);
    expect(() => validateRental({ ...tractor, active: false }, start, end, [])).toThrow(
      'This equipment is no longer listed.',
    );
    expect(() => validateRental(tractor, dateAfter(-1), start, [])).toThrow(
      'Please select today or a future date.',
    );
    expect(() => validateRental(tractor, start, end, [dayNumber(start)])).toThrow(
      'Some of these dates are already booked.',
    );
  });

  it('calculates haversine distance and currency formatting', () => {
    const km = distanceKm([18.5204, 73.8567], [18.5793, 73.9787]);
    expect(km).toBeGreaterThan(10);
    expect(km).toBeLessThan(20);
    expect(money(1800)).toContain('1,800');
  });

  it('translates firebase errors into readable messages', () => {
    expect(readableError(new Error('auth/popup-closed-by-user'))).toContain('Sign-in was closed');
    expect(readableError(new Error('permission-denied'))).toContain('Access was denied');
  });
});

describe('starter catalog for vinaybhadane06@gmail.com and dashboard metrics', () => {
  it('defines 6 starter equipment templates with valid metadata', () => {
    expect(SEED_OWNER_EMAIL).toBe('vinaybhadane06@gmail.com');
    expect(STARTER_CATALOG).toHaveLength(6);

    const owner = { uid: 'vinay-uid-1234', name: 'Vinay Bhadane', photo: '' };
    const built = STARTER_CATALOG.map((item, idx) =>
      buildStarterListing(item, owner, `https://cdn.example.com/${item.slug}.jpg`, idx),
    );
    expect(built.every(l => l.ownerId === owner.uid && l.active && l.images.length === 1 && l.price > 0)).toBe(true);
  });

  it('computes ratings and owner dashboard metrics accurately', () => {
    const owner = { uid: 'vinay-uid-1234', name: 'Vinay Bhadane', photo: '' };
    const listings = STARTER_CATALOG.map((item, idx) =>
      buildStarterListing(item, owner, `https://cdn.example.com/${item.slug}.jpg`, idx),
    );

    const bookings: Booking[] = [
      {
        id: 'b1',
        listingId: listings[0].id,
        listingTitle: listings[0].title,
        listingImage: listings[0].images[0],
        ownerId: owner.uid,
        farmerId: 'f1',
        farmerName: 'Aarav',
        farmerEmail: 'aarav@example.com',
        start: dateAfter(2),
        end: dateAfter(3),
        days: rentalDays(dateAfter(2), dateAfter(3)),
        use: 'Ploughing 3 acres',
        fulfillment: 'pickup',
        dailyPrice: 1800,
        total: 3600,
        status: 'pending',
        farmerContact: { name: 'Aarav', phone: '+91 90000 00001', address: 'Wagholi' },
        ownerContact: null,
        paymentStatus: 'unpaid',
        paymentMethod: 'razorpay',
        paymentId: '',
        paidAt: 0,
        createdAt: Date.now(),
      },
      {
        id: 'b2',
        listingId: listings[5].id,
        listingTitle: listings[5].title,
        listingImage: listings[5].images[0],
        ownerId: owner.uid,
        farmerId: 'f1',
        farmerName: 'Aarav',
        farmerEmail: 'aarav@example.com',
        start: dateAfter(5),
        end: dateAfter(7),
        days: rentalDays(dateAfter(5), dateAfter(7)),
        use: 'Tilling 4 acres',
        fulfillment: 'delivery',
        dailyPrice: 800,
        total: 2400,
        status: 'accepted',
        farmerContact: { name: 'Aarav', phone: '+91 90000 00001', address: 'Wagholi' },
        ownerContact: { name: owner.name, phone: '+91 90000 00002', address: 'Farm gate' },
        paymentStatus: 'paid',
        paymentMethod: 'razorpay',
        paymentId: 'pay_test_123456',
        paidAt: Date.now(),
        createdAt: Date.now(),
      },
    ];

    const reviews: Review[] = [
      {
        id: 'b2',
        bookingId: 'b2',
        listingId: listings[0].id,
        ownerId: owner.uid,
        farmerId: 'f1',
        farmerName: 'Aarav',
        rating: 5,
        comment: 'Great tractor and timely handover.',
        createdAt: Date.now(),
      },
    ];

    expect(listingRatingSummary(reviews, listings[0].id)).toEqual({ average: 5, count: 1 });

    const metrics = computeDashboardMetrics(bookings, listings);
    expect(metrics.totalRequests).toBe(2);
    expect(metrics.pendingCount).toBe(1);
    expect(metrics.acceptedCount).toBe(1);
    expect(metrics.confirmedValue).toBe(2400);
    expect(metrics.paidValue).toBe(2400);
    expect(metrics.pendingValue).toBe(3600);
    expect(metrics.bookedDaysCount).toBe(3);
    expect(metrics.activeListingsCount).toBe(6);
  });
});
