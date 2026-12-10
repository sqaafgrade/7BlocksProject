// ============================================================
// src/hooks/useEquipmentAdvisory.ts
// Custom hook managing server-side AI equipment advisory state
// ============================================================

import { useCallback, useState } from 'react';
import { fetchEquipmentAdvice } from '@/services/apiService';
import type { EquipmentAdviceResponse, EquipmentListing, LanguageCode } from '@/types';

export function useEquipmentAdvisory(language: LanguageCode) {
  const [advice, setAdvice] = useState<EquipmentAdviceResponse | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);

  const loadAdvice = useCallback(
    async (listing: EquipmentListing, days: number, intendedUse: string) => {
      setAdviceLoading(true);
      setAdviceError(null);
      try {
        const result = await fetchEquipmentAdvice(listing, days, intendedUse, language);
        setAdvice(result);
      } catch {
        setAdviceError('Unable to load advisory. Please check connection and retry.');
      } finally {
        setAdviceLoading(false);
      }
    },
    [language]
  );

  const clearAdvice = useCallback(() => {
    setAdvice(null);
    setAdviceError(null);
  }, []);

  return { advice, adviceLoading, adviceError, loadAdvice, clearAdvice };
}
