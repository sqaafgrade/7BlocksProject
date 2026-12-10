// ============================================================
// src/components/shared/AlertBanner.tsx
// Assertive ARIA live notification banner for booking and moderation feedback
// ============================================================

import { memo } from 'react';
import type { AlertBannerState } from '@/context/types';

interface AlertBannerProps {
  alert: AlertBannerState | null;
  onDismiss: () => void;
}

const TONE_STYLES: Record<AlertBannerState['tone'], string> = {
  success: 'bg-emerald-950/90 border-emerald-500 text-emerald-200',
  warning: 'bg-amber-950/90 border-amber-500 text-amber-200',
  error: 'bg-red-950/90 border-red-500 text-red-200',
};

export const AlertBanner = memo(function AlertBanner({ alert, onDismiss }: AlertBannerProps) {
  if (!alert) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed bottom-4 right-4 z-50 max-w-md rounded-xl border px-4 py-3 shadow-2xl flex items-center gap-3 fade-in ${TONE_STYLES[alert.tone]}`}
    >
      <span className="text-sm font-medium">{alert.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto px-2 py-1 rounded-lg text-xs font-bold bg-slate-900/60 hover:bg-slate-900 text-white focus:outline-none focus:ring-2 focus:ring-white"
      >
        ✕
      </button>
    </div>
  );
});
