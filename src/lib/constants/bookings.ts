// ============================================================
// src/lib/constants/bookings.ts
// Initial simulated booking requests and completed rental reviews
// ============================================================

import { BookingStatus, type EquipmentReview, type RentalRequest } from '@/types';

export const DEFAULT_REQUESTS: RentalRequest[] = [
  {
    id: 'req-101',
    equipmentId: 'eq-2',
    equipmentTitle: 'Zero-Till 9-Row Seed Drill',
    farmerName: 'Suresh Patel',
    farmerVillage: 'Rampur',
    farmerPhone: '+91-98111-22001',
    ownerId: 'own-2',
    startDate: '2026-12-18',
    endDate: '2026-12-20',
    intendedUse: 'Wheat sowing on 4-acre plot',
    deliveryRequested: true,
    estimatedTotal: 2970,
    notes: 'Need delivery before 7 AM if possible.',
    status: BookingStatus.Accepted,
    createdAt: 1765200000000,
    updatedAt: 1765250000000,
  },
  {
    id: 'req-102',
    equipmentId: 'eq-1',
    equipmentTitle: 'Mahindra 575 DI 45HP Tractor',
    farmerName: 'Anita Kumari',
    farmerVillage: 'Kishanpur',
    farmerPhone: '+91-98111-22002',
    ownerId: 'own-1',
    startDate: '2026-12-14',
    endDate: '2026-12-16',
    intendedUse: 'Land leveling and bund prep',
    deliveryRequested: false,
    estimatedTotal: 5400,
    notes: 'Will pick up from Rampur depot.',
    status: BookingStatus.Pending,
    createdAt: 1765280000000,
    updatedAt: 1765280000000,
  },
  {
    id: 'req-103',
    equipmentId: 'eq-4',
    equipmentTitle: 'Solar-Hybrid 5HP Water Pump',
    farmerName: 'Suresh Patel',
    farmerVillage: 'Rampur',
    farmerPhone: '+91-98111-22001',
    ownerId: 'own-4',
    startDate: '2026-12-05',
    endDate: '2026-12-06',
    intendedUse: 'Mustard field first irrigation',
    deliveryRequested: false,
    estimatedTotal: 1100,
    notes: 'Returned clean with hose coiled.',
    status: BookingStatus.Completed,
    createdAt: 1764800000000,
    updatedAt: 1765000000000,
  },
];

export const DEFAULT_REVIEWS: EquipmentReview[] = [
  {
    id: 'rev-1',
    equipmentId: 'eq-4',
    bookingId: 'req-103',
    reviewerName: 'Suresh Patel',
    rating: 5,
    comment: 'Started on first crank, saved half our diesel cost during irrigation.',
    createdAt: 1765010000000,
    flagged: false,
  },
  {
    id: 'rev-2',
    equipmentId: 'eq-1',
    bookingId: 'req-099',
    reviewerName: 'Mohan Lal',
    rating: 5,
    comment: 'Well maintained tractor, owner showed up on time with full tank.',
    createdAt: 1764500000000,
    flagged: false,
  },
];
