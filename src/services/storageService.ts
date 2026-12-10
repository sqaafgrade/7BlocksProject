// ============================================================
// src/services/storageService.ts
// Offline-first browser persistence with defensive safeParse wrapper
// Per CODE_QUALITY.md §5: resilient against corrupted or unavailable storage
// ============================================================

import type {
  AbuseReport,
  EquipmentListing,
  EquipmentReview,
  LanguageCode,
  RentalRequest,
  UserRole,
} from '@/types';

const KEYS = {
  role: 'agrishare_role_v1',
  lang: 'agrishare_lang_v1',
  lowBandwidth: 'agrishare_low_bw_v1',
  listings: 'agrishare_listings_v1',
  requests: 'agrishare_requests_v1',
  reviews: 'agrishare_reviews_v1',
  reports: 'agrishare_reports_v1',
  farmerVillageId: 'agrishare_village_v1',
} as const;

export function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  return safeParse<T>(window.localStorage.getItem(key), fallback);
}

function writeItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in constrained mobile browsers
  }
}

export const storageService = {
  loadRole: (fb: UserRole) => readItem<UserRole>(KEYS.role, fb),
  saveRole: (v: UserRole) => writeItem(KEYS.role, v),
  loadLang: (fb: LanguageCode) => readItem<LanguageCode>(KEYS.lang, fb),
  saveLang: (v: LanguageCode) => writeItem(KEYS.lang, v),
  loadLowBandwidth: (fb: boolean) => readItem<boolean>(KEYS.lowBandwidth, fb),
  saveLowBandwidth: (v: boolean) => writeItem(KEYS.lowBandwidth, v),
  loadListings: (fb: EquipmentListing[]) => readItem<EquipmentListing[]>(KEYS.listings, fb),
  saveListings: (v: EquipmentListing[]) => writeItem(KEYS.listings, v),
  loadRequests: (fb: RentalRequest[]) => readItem<RentalRequest[]>(KEYS.requests, fb),
  saveRequests: (v: RentalRequest[]) => writeItem(KEYS.requests, v),
  loadReviews: (fb: EquipmentReview[]) => readItem<EquipmentReview[]>(KEYS.reviews, fb),
  saveReviews: (v: EquipmentReview[]) => writeItem(KEYS.reviews, v),
  loadReports: (fb: AbuseReport[]) => readItem<AbuseReport[]>(KEYS.reports, fb),
  saveReports: (v: AbuseReport[]) => writeItem(KEYS.reports, v),
  loadVillageId: (fb: string) => readItem<string>(KEYS.farmerVillageId, fb),
  saveVillageId: (v: string) => writeItem(KEYS.farmerVillageId, v),
};
