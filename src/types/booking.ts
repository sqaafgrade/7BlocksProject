// ============================================================
// src/types/booking.ts
// Domain types for user roles, rental requests, reviews, and discovery filters
// Per CODE_QUALITY.md §3: discriminated unions and strict enums
// ============================================================

import type { EquipmentCondition, EquipmentType } from './equipment';

export enum UserRole {
  Farmer = 'farmer',
  Owner = 'owner',
}

export enum BookingStatus {
  Pending = 'pending',
  Accepted = 'accepted',
  Declined = 'declined',
  Completed = 'completed',
}

export enum LanguageCode {
  En = 'en',
  Hi = 'hi',
  Es = 'es',
  Ar = 'ar',
}

export enum TabId {
  Discover = 'discover',
  Compare = 'compare',
  Requests = 'requests',
  OwnerPortal = 'owner',
}

export interface RentalRequest {
  id: string;
  equipmentId: string;
  equipmentTitle: string;
  farmerName: string;
  farmerVillage: string;
  farmerPhone: string;
  ownerId: string;
  startDate: string;
  endDate: string;
  intendedUse: string;
  deliveryRequested: boolean;
  estimatedTotal: number;
  notes: string;
  status: BookingStatus;
  createdAt: number;
  updatedAt: number;
}

export interface EquipmentReview {
  id: string;
  equipmentId: string;
  bookingId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: number;
  flagged: boolean;
  flagReason?: string;
}

export interface AbuseReport {
  id: string;
  targetType: 'listing' | 'review';
  targetId: string;
  reason: string;
  reportedBy: string;
  createdAt: number;
}

export interface EquipmentSearchFilter {
  query: string;
  type: EquipmentType | 'All';
  village: string;
  maxDistanceKm: number;
  maxPricePerDay: number;
  condition: EquipmentCondition | 'All';
  startDate: string;
  endDate: string;
  deliveryOnly: boolean;
}

export interface EquipmentAdviceResponse {
  summary: string;
  costTips: string[];
  safetyChecklist: string[];
  source: 'gemini' | 'heuristic';
  cached: boolean;
}
