// ============================================================
// src/context/types.ts
// Context interface and form payload types separated to keep AppContext lean
// ============================================================

import type { RankedEquipmentResult } from '@/lib/equipmentCompute';
import type { UiStrings } from '@/lib/constants';
import type {
  AbuseReport,
  BookingStatus,
  Coordinates,
  DeliveryMode,
  EquipmentAdviceResponse,
  EquipmentCondition,
  EquipmentListing,
  EquipmentReview,
  EquipmentSearchFilter,
  EquipmentType,
  LanguageCode,
  OwnerProfile,
  RentalRequest,
  TabId,
  UserRole,
} from '@/types';

export interface AlertBannerState {
  id: number;
  tone: 'success' | 'warning' | 'error';
  message: string;
}

export interface BookingFormInput {
  equipmentId: string;
  farmerName: string;
  farmerVillage: string;
  farmerPhone: string;
  startDate: string;
  endDate: string;
  intendedUse: string;
  deliveryRequested: boolean;
  notes: string;
}

export interface ListingFormInput {
  id?: string;
  title: string;
  type: EquipmentType;
  condition: EquipmentCondition;
  pricePerDay: number;
  pricePerHour: number;
  village: string;
  serviceRadiusKm: number;
  deliveryMode: DeliveryMode;
  deliveryFeePerKm: number;
  availableFrom: string;
  availableTo: string;
  blockedStart?: string;
  blockedEnd?: string;
  description: string;
}

export interface AppContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  strings: UiStrings;
  lowBandwidth: boolean;
  setLowBandwidth: (enabled: boolean) => void;
  farmerVillageId: string;
  setFarmerVillageId: (id: string) => void;
  farmerCoordinates: Coordinates;
  owners: OwnerProfile[];
  listings: EquipmentListing[];
  requests: RentalRequest[];
  reviews: EquipmentReview[];
  reports: AbuseReport[];
  filter: EquipmentSearchFilter;
  setFilter: (patch: Partial<EquipmentSearchFilter>) => void;
  rankedResults: RankedEquipmentResult[];
  compareIds: string[];
  toggleCompare: (id: string) => void;
  selectedEquipmentId: string | null;
  setSelectedEquipmentId: (id: string | null) => void;
  alertBanner: AlertBannerState | null;
  dismissAlert: () => void;
  submitBookingRequest: (input: BookingFormInput) => boolean;
  updateBookingStatus: (requestId: string, status: BookingStatus) => void;
  saveOwnerListing: (input: ListingFormInput) => void;
  submitReview: (equipmentId: string, bookingId: string, reviewerName: string, rating: number, comment: string) => void;
  reportAbuse: (targetType: 'listing' | 'review', targetId: string, reason: string) => void;
  advice: EquipmentAdviceResponse | null;
  adviceLoading: boolean;
  adviceError: string | null;
  loadAdvice: (listing: EquipmentListing, days: number, intendedUse: string) => Promise<void>;
  clearAdvice: () => void;
}
