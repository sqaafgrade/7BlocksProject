// ============================================================
// src/App.tsx
// Thin AppShell pattern uniting header, alert overlay, semantic main viewport, and footer
// ============================================================

import { AlertBanner } from '@/components/shared/AlertBanner';
import { HeaderShell } from '@/components/shared/HeaderShell';
import { CompareTable } from '@/components/Compare/CompareTable';
import { DiscoverWorkspace } from '@/components/Discover/DiscoverWorkspace';
import { OwnerPortalWorkspace } from '@/components/Owner/OwnerPortalWorkspace';
import { RequestsWorkspace } from '@/components/Requests/RequestsWorkspace';
import { AppContextProvider, useAppContext } from '@/context/AppContext';
import { BookingStatus, LanguageCode, TabId } from '@/types';

function AppShell() {
  const {
    role, setRole, activeTab, setActiveTab, language, setLanguage,
    lowBandwidth, setLowBandwidth, strings, requests, compareIds,
    alertBanner, dismissAlert,
  } = useAppContext();

  const pendingCount = requests.filter((r) => r.status === BookingStatus.Pending).length;
  const rtlClass = language === LanguageCode.Ar ? 'font-arabic' : '';

  return (
    <div className={`min-h-screen flex flex-col bg-[#020817] text-slate-100 ${rtlClass}`}>
      <HeaderShell
        role={role}
        activeTab={activeTab}
        language={language}
        lowBandwidth={lowBandwidth}
        strings={strings}
        pendingCount={pendingCount}
        compareCount={compareIds.length}
        onRoleChange={setRole}
        onTabChange={setActiveTab}
        onLanguageChange={setLanguage}
        onToggleLowBandwidth={setLowBandwidth}
      />

      <AlertBanner alert={alertBanner} onDismiss={dismissAlert} />

      <main
        id="main-content"
        role="tabpanel"
        tabIndex={-1}
        className="flex-1 max-w-7xl w-full mx-auto px-4 py-6"
      >
        {activeTab === TabId.Discover && <DiscoverWorkspace />}
        {activeTab === TabId.Compare && <CompareTable />}
        {activeTab === TabId.Requests && <RequestsWorkspace />}
        {activeTab === TabId.OwnerPortal && <OwnerPortalWorkspace />}
      </main>

      <footer aria-label="Application footer" className="border-t border-slate-800/80 bg-[#020817] py-4 px-4 text-center text-xs text-slate-500">
        AgriShare Local • WCAG 2.2 AA Accessible • Offline-First Rural Equipment Sharing • Server-Side AI Gateway
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AppContextProvider>
      <AppShell />
    </AppContextProvider>
  );
}
