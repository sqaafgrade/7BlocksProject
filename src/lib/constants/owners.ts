// ============================================================
// src/lib/constants/owners.ts
// Sample verified equipment owners, co-ops, and agricultural service providers
// ============================================================

import { VerificationBadge, type OwnerProfile } from '@/types';

export const DEFAULT_OWNERS: OwnerProfile[] = [
  {
    id: 'own-1',
    name: 'Rajesh Verma',
    roleLabel: 'Individual Farm Owner',
    village: 'Rampur',
    district: 'Green Valley',
    phone: '+91-98100-44110',
    whatsapp: '+91-98100-44110',
    verifiedBadges: [VerificationBadge.IdentityVerified, VerificationBadge.InspectionPassed],
    trustScore: 96,
    completedRentals: 24,
  },
  {
    id: 'own-2',
    name: 'Green Valley Farmer Co-op',
    roleLabel: 'Registered Farmer Group',
    village: 'Sonpur',
    district: 'Green Valley',
    phone: '+91-98100-55221',
    whatsapp: '+91-98100-55221',
    verifiedBadges: [
      VerificationBadge.IdentityVerified,
      VerificationBadge.InspectionPassed,
      VerificationBadge.FarmerGroupMember,
    ],
    trustScore: 98,
    completedRentals: 41,
  },
  {
    id: 'own-3',
    name: 'Harpreet Agro Services',
    roleLabel: 'Local Service Provider',
    village: 'Kishanpur',
    district: 'Green Valley',
    phone: '+91-98100-66332',
    whatsapp: '+91-98100-66332',
    verifiedBadges: [VerificationBadge.IdentityVerified, VerificationBadge.InspectionPassed],
    trustScore: 92,
    completedRentals: 19,
  },
  {
    id: 'own-4',
    name: 'Meena Devi',
    roleLabel: 'Smallholder Owner',
    village: 'Devgarh',
    district: 'River Basin',
    phone: '+91-98100-77443',
    whatsapp: '+91-98100-77443',
    verifiedBadges: [VerificationBadge.IdentityVerified, VerificationBadge.FarmerGroupMember],
    trustScore: 94,
    completedRentals: 14,
  },
];
