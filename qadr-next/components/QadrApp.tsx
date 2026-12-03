'use client';

import { SECTIONS_META } from '@/lib/constants';
import { QadrProvider, useQadr } from '@/lib/app-context';
import CorrectionModal from './CorrectionModal';
import { DesktopSidebar, MobileHeader } from './SidebarNav';
import ToastContainer from './ToastContainer';
import AuthSection from './sections/AuthSection';
import CalendarSection from './sections/CalendarSection';
import DashboardSection from './sections/DashboardSection';
import DuasSection from './sections/DuasSection';
import FastingSection from './sections/FastingSection';
import LearningSection from './sections/LearningSection';
import NotificationsSection from './sections/NotificationsSection';
import QadaSection from './sections/QadaSection';
import QuranParaSection from './sections/QuranParaSection';
import SettingsSection from './sections/SettingsSection';
import SurahsSection from './sections/SurahsSection';
import TasbihSection from './sections/TasbihSection';
import SplashScreen from './SplashScreen';

function QadrShell() {
  const { appState } = useQadr();
  const activeMeta =
    SECTIONS_META.find((s) => s.id === appState.activeSection) ||
    SECTIONS_META[0];

  return (
    <>
      {/* Background Layers */}
      <div className="cosmic-bg" />
      <div className="stars-layer" />
      <div className="calligraphy-stage" aria-hidden="true">
        <div className="calligraphy-ornament-frame">
          <div className="calligraphy-arabesque-crest">✦ ۞ ✦</div>
          <div
            id="calligraphyWatermark"
            className="calligraphy-watermark"
            dir="rtl"
            lang="ar"
          >
            {activeMeta.ayah}
          </div>
        </div>
      </div>

      {/* Toast Notification Banner */}
      <ToastContainer />

      {/* Password-Free Smart Unlock & Correction Modal */}
      <CorrectionModal />

      {/* Main App Shell */}
      <div className="relative z-10 flex min-h-screen w-full min-w-0 flex-col overflow-x-clip lg:flex-row max-w-360 mx-auto">
        <DesktopSidebar />
        <MobileHeader />

        {/* Main Content Viewport */}
        <main className="theme-text-primary w-full min-w-0 flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-10 max-w-5xl mx-auto">
          {appState.activeSection === 'auth' && <AuthSection />}
          {appState.activeSection === 'dashboard' && <DashboardSection />}
          {appState.activeSection === 'qada' && <QadaSection />}
          {appState.activeSection === 'learning' && <LearningSection />}
          {appState.activeSection === 'tasbih' && <TasbihSection />}
          {appState.activeSection === 'duas' && <DuasSection />}
          {appState.activeSection === 'calendar' && <CalendarSection />}
          {appState.activeSection === 'fasting' && <FastingSection />}
          {appState.activeSection === 'notifications' && (
            <NotificationsSection />
          )}
          {appState.activeSection === 'quran' && <QuranParaSection />}
          {appState.activeSection === 'surahs' && <SurahsSection />}
          {appState.activeSection === 'settings' && <SettingsSection />}
        </main>
      </div>
    </>
  );
}

export default function QadrApp() {
  return (
    <QadrProvider>
      <SplashGate />
      <QadrShell />
    </QadrProvider>
  );
}

function SplashGate() {
  const { mounted } = useQadr();
  return <SplashScreen ready={mounted} />;
}
