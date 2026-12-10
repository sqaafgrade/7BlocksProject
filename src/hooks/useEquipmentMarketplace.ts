// ============================================================
// src/hooks/useEquipmentMarketplace.ts
// Orchestrates role, language, discovery filters, owner listings, and booking actions
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AlertBannerState, ListingFormInput } from '@/context/types';
import {
  DEFAULT_FARMER_VILLAGE, DEFAULT_LISTINGS, DEFAULT_OWNERS,
  DEFAULT_REQUESTS, DEFAULT_REVIEWS, TRANSLATIONS, VILLAGE_HUBS,
} from '@/lib/constants';
import { filterAndRankEquipment } from '@/lib/equipmentCompute';
import { storageService } from '@/services/storageService';
import {
  LanguageCode, TabId, UserRole,
  type AbuseReport, type EquipmentListing, type EquipmentReview,
  type EquipmentSearchFilter, type RentalRequest,
} from '@/types';
import { DEFAULT_SEARCH_FILTER, ICON_BY_EQUIPMENT_TYPE } from './marketplaceDefaults';
import { useBookingActions } from './useBookingActions';

export function useEquipmentMarketplace() {
  const [role, setRoleState] = useState<UserRole>(() => storageService.loadRole(UserRole.Farmer));
  const [activeTab, setActiveTab] = useState<TabId>(TabId.Discover);
  const [language, setLanguageState] = useState<LanguageCode>(() => storageService.loadLang(LanguageCode.En));
  const [lowBandwidth, setLowBandwidthState] = useState<boolean>(() => storageService.loadLowBandwidth(false));
  const [farmerVillageId, setFarmerVillageState] = useState<string>(() => storageService.loadVillageId(DEFAULT_FARMER_VILLAGE.id));
  const [listings, setListings] = useState<EquipmentListing[]>(() => storageService.loadListings(DEFAULT_LISTINGS));
  const [requests, setRequests] = useState<RentalRequest[]>(() => storageService.loadRequests(DEFAULT_REQUESTS));
  const [reviews, setReviews] = useState<EquipmentReview[]>(() => storageService.loadReviews(DEFAULT_REVIEWS));
  const [reports, setReports] = useState<AbuseReport[]>(() => storageService.loadReports([]));
  const [filter, setFilterState] = useState<EquipmentSearchFilter>(DEFAULT_SEARCH_FILTER);
  const [compareIds, setCompareIds] = useState<string[]>(['eq-1', 'eq-5']);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [alertBanner, setAlertBanner] = useState<AlertBannerState | null>(null);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = language === LanguageCode.Ar ? 'rtl' : 'ltr';
    }
  }, [language]);

  const notify = useCallback((tone: AlertBannerState['tone'], message: string) => {
    setAlertBanner({ id: Date.now(), tone, message });
  }, []);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    storageService.saveRole(next);
    setActiveTab(next === UserRole.Owner ? TabId.OwnerPortal : TabId.Discover);
  }, []);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    storageService.saveLang(next);
  }, []);

  const setLowBandwidth = useCallback((next: boolean) => {
    setLowBandwidthState(next);
    storageService.saveLowBandwidth(next);
  }, []);

  const setFarmerVillageId = useCallback((id: string) => {
    setFarmerVillageState(id);
    storageService.saveVillageId(id);
  }, []);

  const setFilter = useCallback((patch: Partial<EquipmentSearchFilter>) => {
    setFilterState((prev) => ({ ...prev, ...patch }));
  }, []);

  const farmerHub = useMemo(
    () => VILLAGE_HUBS.find((v) => v.id === farmerVillageId) ?? DEFAULT_FARMER_VILLAGE,
    [farmerVillageId]
  );

  const rankedResults = useMemo(
    () => filterAndRankEquipment(listings, filter, farmerHub.coordinates, requests),
    [listings, filter, farmerHub.coordinates, requests]
  );

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id]));
  }, []);

  const saveOwnerListing = useCallback((input: ListingFormInput) => {
    const hub = VILLAGE_HUBS.find((v) => v.name === input.village) ?? DEFAULT_FARMER_VILLAGE;
    const blockedDates = input.blockedStart && input.blockedEnd ? [{ startDate: input.blockedStart, endDate: input.blockedEnd }] : [];
    setListings((prev) => {
      const existing = input.id ? prev.find((l) => l.id === input.id) : undefined;
      const item: EquipmentListing = existing
        ? { ...existing, ...input, district: hub.district, coordinates: hub.coordinates, photoIcon: ICON_BY_EQUIPMENT_TYPE[input.type], blockedDates }
        : { ...input, id: `eq-${Date.now()}`, ownerId: DEFAULT_OWNERS[0].id, currency: 'INR', district: hub.district, coordinates: hub.coordinates, photoIcon: ICON_BY_EQUIPMENT_TYPE[input.type], photoAlt: `${input.title} machinery`, blockedDates, rating: 5.0, reviewCount: 0 };
      const next = existing ? prev.map((l) => (l.id === existing.id ? item : l)) : [item, ...prev];
      storageService.saveListings(next);
      return next;
    });
    notify('success', `${input.title} saved to local marketplace.`);
  }, [notify]);

  const bookingActions = useBookingActions({
    role, listings, requests, farmerCoords: farmerHub.coordinates,
    setRequests, setReviews, setReports, notify,
  });

  return {
    role, setRole, activeTab, setActiveTab, language, setLanguage,
    strings: TRANSLATIONS[language], lowBandwidth, setLowBandwidth,
    farmerVillageId, setFarmerVillageId, farmerCoordinates: farmerHub.coordinates,
    owners: DEFAULT_OWNERS, listings, requests, reviews, reports,
    filter, setFilter, rankedResults, compareIds, toggleCompare,
    selectedEquipmentId, setSelectedEquipmentId, alertBanner,
    dismissAlert: useCallback(() => setAlertBanner(null), []),
    saveOwnerListing, ...bookingActions,
  };
}
