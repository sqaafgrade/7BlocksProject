// ============================================================
// src/test/hooks.test.ts
// Tier 2: Custom React hook state transition tests via renderHook + act
// ============================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useEquipmentMarketplace } from '@/hooks/useEquipmentMarketplace';
import { BookingStatus, DeliveryMode, EquipmentCondition, EquipmentType, LanguageCode, TabId, UserRole } from '@/types';

describe('useEquipmentMarketplace hook', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('switches user roles and updates active tab', () => {
    const { result } = renderHook(() => useEquipmentMarketplace());
    expect(result.current.role).toBe(UserRole.Farmer);
    act(() => {
      result.current.setRole(UserRole.Owner);
    });
    expect(result.current.role).toBe(UserRole.Owner);
    expect(result.current.activeTab).toBe(TabId.OwnerPortal);
  });

  it('sets RTL document direction when Arabic language is selected', () => {
    const { result } = renderHook(() => useEquipmentMarketplace());
    act(() => {
      result.current.setLanguage(LanguageCode.Ar);
    });
    expect(document.documentElement.dir).toBe('rtl');
    expect(result.current.strings.appName).toBe('أغري شير المحلي');
  });

  it('prevents conflicting booking and creates valid pending booking', () => {
    const { result } = renderHook(() => useEquipmentMarketplace());
    let ok = true;
    act(() => {
      ok = result.current.submitBookingRequest({
        equipmentId: 'eq-1', farmerName: 'Ram Singh', farmerVillage: 'Rampur',
        farmerPhone: '+91-90000-11111', startDate: '2026-12-14', endDate: '2026-12-15',
        intendedUse: 'Plowing', deliveryRequested: false, notes: '',
      });
    });
    expect(ok).toBe(false);
    act(() => {
      ok = result.current.submitBookingRequest({
        equipmentId: 'eq-1', farmerName: 'Ram Singh', farmerVillage: 'Rampur',
        farmerPhone: '+91-90000-11111', startDate: '2026-12-27', endDate: '2026-12-28',
        intendedUse: 'Plowing', deliveryRequested: true, notes: 'Morning',
      });
    });
    expect(ok).toBe(true);
    expect(result.current.requests[0].status).toBe(BookingStatus.Pending);
  });

  it('supports owner listing creation, booking acceptance, and abuse reporting', () => {
    const { result } = renderHook(() => useEquipmentMarketplace());
    const initialListings = result.current.listings.length;
    act(() => {
      result.current.saveOwnerListing({
        title: 'Power Sprayer 200L', type: EquipmentType.Sprayer, condition: EquipmentCondition.Good,
        pricePerDay: 650, pricePerHour: 120, village: 'Rampur', serviceRadiusKm: 15,
        deliveryMode: DeliveryMode.PickupOnly, deliveryFeePerKm: 0,
        availableFrom: '2026-12-10', availableTo: '2027-01-31', description: 'Clean tank',
      });
      result.current.updateBookingStatus('req-102', BookingStatus.Accepted);
      result.current.reportAbuse('review', 'rev-1', 'Test flag');
    });
    expect(result.current.listings.length).toBe(initialListings + 1);
    expect(result.current.requests.find((r) => r.id === 'req-102')?.status).toBe(BookingStatus.Accepted);
    expect(result.current.reviews.find((rv) => rv.id === 'rev-1')?.flagged).toBe(true);
  });
});
