// ============================================================
// src/hooks/marketplaceDefaults.ts
// Default filter, equipment icons, and helper factories for marketplace hook
// ============================================================

import { EquipmentType, type EquipmentSearchFilter } from '@/types';

export const DEFAULT_SEARCH_FILTER: EquipmentSearchFilter = {
  query: '',
  type: 'All',
  village: 'All',
  maxDistanceKm: 40,
  maxPricePerDay: 6000,
  condition: 'All',
  startDate: '2026-12-12',
  endDate: '2026-12-13',
  deliveryOnly: false,
};

export const ICON_BY_EQUIPMENT_TYPE: Record<EquipmentType, string> = {
  [EquipmentType.Tractor]: '🚜',
  [EquipmentType.Harvester]: '⚙️',
  [EquipmentType.SeedDrill]: '🌾',
  [EquipmentType.WaterPump]: '💧',
  [EquipmentType.Rotavator]: '🛠️',
  [EquipmentType.Sprayer]: '🚿',
};
