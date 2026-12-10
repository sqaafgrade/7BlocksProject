// ============================================================
// src/types/equipment.ts
// Core domain types and enums for agricultural equipment listings and owners
// Per CODE_QUALITY.md §3: strict TypeScript types with zero 'any'
// ============================================================

export enum EquipmentType {
  Tractor = 'Tractor',
  Harvester = 'Harvester',
  SeedDrill = 'Seed Drill',
  WaterPump = 'Water Pump',
  Rotavator = 'Rotavator',
  Sprayer = 'Sprayer',
}

export enum EquipmentCondition {
  Excellent = 'Excellent',
  Good = 'Good',
  Fair = 'Fair',
}

export enum DeliveryMode {
  PickupOnly = 'Pickup Only',
  OwnerDelivery = 'Owner Delivery',
  Both = 'Pickup or Delivery',
}

export enum VerificationBadge {
  IdentityVerified = 'Identity Verified',
  InspectionPassed = 'Safety Inspected',
  FarmerGroupMember = 'Co-op Member',
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface DateRange {
  startDate: string; // ISO YYYY-MM-DD
  endDate: string;   // ISO YYYY-MM-DD
}

export interface OwnerProfile {
  id: string;
  name: string;
  roleLabel: string;
  village: string;
  district: string;
  phone: string;
  whatsapp: string;
  verifiedBadges: VerificationBadge[];
  trustScore: number;
  completedRentals: number;
}

export interface EquipmentListing {
  id: string;
  ownerId: string;
  title: string;
  type: EquipmentType;
  condition: EquipmentCondition;
  pricePerDay: number;
  pricePerHour: number;
  currency: string;
  village: string;
  district: string;
  coordinates: Coordinates;
  serviceRadiusKm: number;
  deliveryMode: DeliveryMode;
  deliveryFeePerKm: number;
  photoIcon: string;
  photoAlt: string;
  photoUrl?: string;
  description: string;
  availableFrom: string;
  availableTo: string;
  blockedDates: DateRange[];
  rating: number;
  reviewCount: number;
  isFlagged?: boolean;
}
