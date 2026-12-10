// ============================================================
// src/lib/constants/villages.ts
// Local farming villages and district hubs with coordinates for distance discovery
// ============================================================

import type { Coordinates } from '@/types';

export interface VillageHub {
  id: string;
  name: string;
  district: string;
  coordinates: Coordinates;
}

export const VILLAGE_HUBS: VillageHub[] = [
  { id: 'v1', name: 'Rampur', district: 'Green Valley', coordinates: { lat: 28.6139, lng: 77.209 } },
  { id: 'v2', name: 'Sonpur', district: 'Green Valley', coordinates: { lat: 28.6512, lng: 77.2485 } },
  { id: 'v3', name: 'Kishanpur', district: 'Green Valley', coordinates: { lat: 28.5784, lng: 77.1722 } },
  { id: 'v4', name: 'Devgarh', district: 'River Basin', coordinates: { lat: 28.698, lng: 77.152 } },
  { id: 'v5', name: 'Nandgaon', district: 'River Basin', coordinates: { lat: 28.541, lng: 77.291 } },
];

export const DEFAULT_FARMER_VILLAGE = VILLAGE_HUBS[0];
