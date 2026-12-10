// ============================================================
// src/context/AppContext.tsx
// Global application state provider assembling marketplace and AI advisory hooks
// ============================================================

import { createContext, useContext, type ReactNode } from 'react';
import type { AppContextValue } from './types';
import { useEquipmentAdvisory } from '@/hooks/useEquipmentAdvisory';
import { useEquipmentMarketplace } from '@/hooks/useEquipmentMarketplace';

const AppContext = createContext<AppContextValue | null>(null);

export function AppContextProvider({ children }: { children: ReactNode }) {
  const marketplace = useEquipmentMarketplace();
  const advisory = useEquipmentAdvisory(marketplace.language);

  const value: AppContextValue = {
    ...marketplace,
    ...advisory,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppContextProvider.');
  }
  return ctx;
}
