// ============================================================
// src/services/apiService.ts
// Client HTTP wrapper for Express 5 AI Equipment Advisory and Health endpoints
// Per SECURITY.md §1: zero API keys on client; server-side gateway only
// ============================================================

import type { EquipmentAdviceResponse, EquipmentListing, LanguageCode } from '@/types';

export interface AdviceRequestPayload {
  equipmentId: string;
  equipmentTitle: string;
  equipmentType: string;
  pricePerDay: number;
  days: number;
  intendedUse: string;
  village: string;
  lang: LanguageCode;
}

export async function fetchEquipmentAdvice(
  listing: EquipmentListing,
  days: number,
  intendedUse: string,
  lang: LanguageCode
): Promise<EquipmentAdviceResponse> {
  const payload: AdviceRequestPayload = {
    equipmentId: listing.id,
    equipmentTitle: listing.title,
    equipmentType: listing.type,
    pricePerDay: listing.pricePerDay,
    days,
    intendedUse: intendedUse.trim() || 'General seasonal field work',
    village: listing.village,
    lang,
  };
  const res = await fetch('/api/equipment-advice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Unable to load advisory right now.');
  }
  return (await res.json()) as EquipmentAdviceResponse;
}
