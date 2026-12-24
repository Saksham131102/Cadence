import React, { useState } from 'react';
import { AlertCircle, CloudUpload, X } from 'lucide-react';
import { ActiveTab } from './types/planner';
import { usePlannerState } from './hooks/usePlannerState';
import {
  computeCurrentStreak,
  computeDayScore,
  getTodayKey,
} from './utils/dateAndPacing';
import { Sidebar } from './components/Sidebar';
import { TodayView } from './components/TodayView';
import { FitnessView } from './components/FitnessView';
import { DSAView } from './components/DSAView';
import { LLDView } from './components/LLDView';
import { HLDView } from './components/HLDView';
import { AnalyticsView } from './components/AnalyticsView';
import { AuthModal } from './components/AuthModal';

export const App: React.FC = () => {
  const actions = usePlannerState();
  const { state, auth, syncStatus, canMigrateLocal } = actions;

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const todayKey = getTodayKey();
  const streak = computeCurrentStreak(state, todayKey);
  const todayScore = computeDayScore(state, todayKey);

  const handleToggleTheme = () => {
    actions.updateSettings({ theme: state.theme === 'dark' ? 'light' : 'dark' });
  };

  const handleSelectDateFromAnalytics = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveTab('today');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-200">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        state={state}
        streak={streak}
        todayPercent={todayScore.percent}
        onToggleTheme={handleToggleTheme}
        auth={auth}
        syncStatus={syncStatus}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onLogout={actions.logout}
      />

      <main className="lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
          {/* OAuth Error Banner (if redirected back with an error) */}
          {auth.authError && (
            <div className="rounded-xl px-4 py-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {auth.authError}
              </span>
              <button
                onClick={actions.clearAuthError}
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Dismiss alert"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* One-Click Local-to-MongoDB Migration Banner */}
          {canMigrateLocal && auth.authenticated && (
            <div className="rounded-xl px-4 py-3 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/60 text-xs text-teal-900 dark:text-teal-100 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-medium">
                <CloudUpload className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                You have existing planner progress saved locally in this browser. Import it into your Google account on MongoDB Atlas?
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={actions.migrateLocalToCloud}
                  className="px-3 py-1.5 rounded-lg font-semibold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                >
                  Import to Cloud
                </button>
                <button
                  onClick={actions.dismissMigration}
                  className="px-2.5 py-1.5 rounded-lg font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  Skip
                </button>
              </div>
            </div>
          )}

          {activeTab === 'today' && (
            <TodayView
              state={state}
              actions={actions}
              selectedDate={selectedDate}
              onChangeDate={setSelectedDate}
              onNavigateTab={setActiveTab}
              streak={streak}
            />
          )}
          {activeTab === 'fitness' && (
            <FitnessView
              state={state}
              actions={actions}
              selectedDate={selectedDate}
            />
          )}
          {activeTab === 'dsa' && (
            <DSAView
              state={state}
              actions={actions}
              selectedDate={selectedDate}
            />
          )}
          {activeTab === 'lld' && (
            <LLDView
              state={state}
              actions={actions}
              selectedDate={selectedDate}
            />
          )}
          {activeTab === 'hld' && (
            <HLDView
              state={state}
              actions={actions}
              selectedDate={selectedDate}
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsView
              state={state}
              actions={actions}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDateFromAnalytics}
            />
          )}
        </div>
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        auth={auth}
      />
    </div>
  );
};

export default App;
