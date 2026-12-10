// ============================================================
// src/components/shared/HeaderShell.tsx
// Sticky application header with role switcher, language/RTL, low-bandwidth mode, and tablist
// ============================================================

import { memo } from 'react';
import type { UiStrings } from '@/lib/constants';
import { LanguageCode, TabId, UserRole } from '@/types';

interface HeaderShellProps {
  role: UserRole;
  activeTab: TabId;
  language: LanguageCode;
  lowBandwidth: boolean;
  strings: UiStrings;
  pendingCount: number;
  compareCount: number;
  onRoleChange: (role: UserRole) => void;
  onTabChange: (tab: TabId) => void;
  onLanguageChange: (lang: LanguageCode) => void;
  onToggleLowBandwidth: (enabled: boolean) => void;
}

export const HeaderShell = memo(function HeaderShell({
  role, activeTab, language, lowBandwidth, strings, pendingCount, compareCount,
  onRoleChange, onTabChange, onLanguageChange, onToggleLowBandwidth,
}: HeaderShellProps) {
  const tabs = [
    { id: TabId.Discover, icon: '🚜', label: strings.tabDiscover },
    { id: TabId.Compare, icon: '⚖️', label: `${strings.tabCompare} (${compareCount})` },
    { id: TabId.Requests, icon: '📋', label: `${strings.tabRequests} (${pendingCount})` },
    { id: TabId.OwnerPortal, icon: '🛠️', label: strings.tabOwner },
  ];

  return (
    <header aria-label="Application header" className="sticky top-0 z-40 bg-[#020817]/95 backdrop-blur border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 pt-3 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="text-2xl">🌾</span>
            <div>
              <h1 className="text-base font-black text-white leading-tight">{strings.appName}</h1>
              <p className="text-xs text-slate-400">{strings.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="User role selector" className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-700/60">
              <button
                type="button"
                aria-pressed={role === UserRole.Farmer}
                onClick={() => onRoleChange(UserRole.Farmer)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  role === UserRole.Farmer ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {strings.farmerRole}
              </button>
              <button
                type="button"
                aria-pressed={role === UserRole.Owner}
                onClick={() => onRoleChange(UserRole.Owner)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  role === UserRole.Owner ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {strings.ownerRole}
              </button>
            </div>

            <button
              type="button"
              aria-pressed={lowBandwidth}
              onClick={() => onToggleLowBandwidth(!lowBandwidth)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-h-[36px] border transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                lowBandwidth
                  ? 'bg-amber-900/50 border-amber-500 text-amber-300'
                  : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              📶 {strings.lowBandwidth}
            </button>

            <label htmlFor="lang-select" className="sr-only">Select Language</label>
            <select
              id="lang-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 min-h-[36px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value={LanguageCode.En}>English (EN)</option>
              <option value={LanguageCode.Hi}>हिन्दी (HI)</option>
              <option value={LanguageCode.Es}>Español (ES)</option>
              <option value={LanguageCode.Ar}>العربية (AR / RTL)</option>
            </select>
          </div>
        </div>

        <nav aria-label="Main navigation tabs">
          <div role="tablist" aria-label="Main panels" className="flex gap-1 overflow-x-auto pb-0.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="main-content"
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg whitespace-nowrap transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                    isActive
                      ? 'text-white bg-slate-800/80 border-b-2 border-emerald-500'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <span aria-hidden="true">{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
});
