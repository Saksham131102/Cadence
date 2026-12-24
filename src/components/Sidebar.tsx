import React from 'react';
import {
  BarChart3,
  Blocks,
  Cloud,
  CloudOff,
  Code2,
  Compass,
  Dumbbell,
  Flame,
  Loader2,
  LogOut,
  Moon,
  Network,
  Sun,
} from 'lucide-react';
import { ActiveTab, PlannerState } from '../types/planner';
import { AuthState, SyncStatus } from '../hooks/usePlannerState';
import { NEETCODE_250 } from '../data/neetcode250';
import { ALGOMASTER_LLD_ITEMS } from '../data/algomasterLld';
import { HLD_ROADMAP } from '../data/hldRoadmap';
import { GoogleIcon } from './AuthModal';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  state: PlannerState;
  streak: number;
  todayPercent: number;
  onToggleTheme: () => void;
  auth: AuthState;
  syncStatus: SyncStatus;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  state,
  streak,
  todayPercent,
  onToggleTheme,
  auth,
  syncStatus,
  onOpenAuthModal,
  onLogout,
}) => {
  const dsaDone = Object.values(state.dsaProgress).filter((p) => p.status === 'done').length;
  const lldDone = Object.values(state.lldProgress).filter((p) => p.status === 'done').length;
  const hldDone = Object.values(state.hldProgress).filter((p) => p.status === 'done').length;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: string;
    accentClass: string;
  }> = [
    {
      id: 'today',
      label: 'Today’s Mission',
      shortLabel: 'Today',
      icon: <Compass className="w-[18px] h-[18px]" />,
      badge: `${todayPercent}%`,
      accentClass:
        'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border-teal-200/70 dark:border-teal-800/50',
    },
    {
      id: 'fitness',
      label: 'Gym & Diet Plan',
      shortLabel: 'Fitness',
      icon: <Dumbbell className="w-[18px] h-[18px]" />,
      badge: 'Mon–Thu',
      accentClass:
        'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/70 dark:border-emerald-800/50',
    },
    {
      id: 'dsa',
      label: 'NeetCode 250',
      shortLabel: 'DSA',
      icon: <Code2 className="w-[18px] h-[18px]" />,
      badge: `${dsaDone}/${NEETCODE_250.length}`,
      accentClass:
        'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200/70 dark:border-amber-800/50',
    },
    {
      id: 'lld',
      label: 'Algomaster LLD',
      shortLabel: 'LLD',
      icon: <Blocks className="w-[18px] h-[18px]" />,
      badge: `${lldDone}/${ALGOMASTER_LLD_ITEMS.length}`,
      accentClass:
        'text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/70 dark:border-indigo-800/50',
    },
    {
      id: 'hld',
      label: 'HLD Mastery',
      shortLabel: 'HLD',
      icon: <Network className="w-[18px] h-[18px]" />,
      badge: `${hldDone}/${HLD_ROADMAP.length}`,
      accentClass:
        'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200/70 dark:border-rose-800/50',
    },
    {
      id: 'analytics',
      label: 'Progress & Sync',
      shortLabel: 'Stats',
      icon: <BarChart3 className="w-[18px] h-[18px]" />,
      accentClass:
        'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border-sky-200/70 dark:border-sky-800/50',
    },
  ];

  const renderSyncPill = () => {
    if (syncStatus === 'saving' || syncStatus === 'loading') {
      return (
        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-sky-600 dark:text-sky-400">
          <Loader2 className="w-3 h-3 animate-spin" />
          Syncing…
        </span>
      );
    }
    if (syncStatus === 'synced') {
      return (
        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
          <Cloud className="w-3 h-3" />
          MongoDB Synced
        </span>
      );
    }
    if (syncStatus === 'error') {
      return (
        <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-rose-600 dark:text-rose-400">
          <CloudOff className="w-3 h-3" />
          Sync Error
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--ink-muted)]">
        <CloudOff className="w-3 h-3" />
        Local Storage
      </span>
    );
  };

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] z-30">
        {/* Brand */}
        <div className="px-5 pt-6 pb-5 border-b border-[var(--border-hairline)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1E2D3D] to-[#2E5A6B] text-white flex items-center justify-center shadow-sm">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="font-display font-bold text-[15px] tracking-tight leading-none">
                  Cadence
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] mt-1 font-medium">
                  Daily Mastery OS
                </div>
              </div>
            </div>
            <button
              onClick={onToggleTheme}
              title="Toggle color theme"
              className="p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-[var(--ink-muted)]">
            Workspaces
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all cursor-pointer border ${
                  isActive
                    ? `${item.accentClass} shadow-xs`
                    : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded-md bg-black/5 dark:bg-white/10">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Streak + Google Account / Cloud Sync Card */}
        <div className="p-3.5 border-t border-[var(--border-hairline)] space-y-2.5">
          {/* Streak Pill */}
          <div className="rounded-xl px-3.5 py-2.5 subtle-surface border border-[var(--border-hairline)] flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              Active Streak
            </span>
            <span className="font-mono-num text-xs font-bold text-[var(--ink-primary)]">
              {streak} {streak === 1 ? 'day' : 'days'}
            </span>
          </div>

          {/* Auth / Profile Card */}
          {auth.authenticated && auth.user ? (
            <div className="rounded-xl p-3 subtle-surface border border-[var(--border-hairline)] space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {auth.user.avatar ? (
                  <img
                    src={auth.user.avatar}
                    alt={auth.user.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-[var(--border-hairline)] shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {auth.user.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate">{auth.user.name}</div>
                  <div className="text-[10.5px] text-[var(--ink-muted)] truncate">
                    {auth.user.email}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
                {renderSyncPill()}
                <button
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-rose-600 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl p-3 subtle-surface border border-[var(--border-hairline)] space-y-2">
              <button
                onClick={() => {
                  if (auth.dbConnected && auth.oauthConfigured) {
                    window.location.href = '/api/auth/google';
                  } else {
                    onOpenAuthModal();
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-white hover:bg-stone-50 text-stone-900 border border-stone-300 shadow-xs transition-colors cursor-pointer"
              >
                <GoogleIcon className="w-4 h-4" />
                Sign in with Google
              </button>
              <div className="flex items-center justify-between px-0.5">
                {renderSyncPill()}
                <button
                  onClick={onOpenAuthModal}
                  className="text-[10.5px] font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Cloud setup
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[var(--bg-surface)]/90 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1E2D3D] to-[#2E5A6B] text-white flex items-center justify-center">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="font-display font-bold text-sm block leading-none">Cadence</span>
            <span className="mt-0.5 block">{renderSyncPill()}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-mono-num font-semibold px-2 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/40">
            <Flame className="w-3.5 h-3.5" />
            {streak}d
          </span>

          {auth.authenticated && auth.user ? (
            <button
              onClick={onLogout}
              title={`Signed in as ${auth.user.email} (tap to sign out)`}
              className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full subtle-surface border border-[var(--border-hairline)] text-xs font-medium"
            >
              {auth.user.avatar ? (
                <img
                  src={auth.user.avatar}
                  alt={auth.user.name}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full"
                />
              ) : (
                <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {auth.user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <LogOut className="w-3 h-3 text-[var(--ink-muted)]" />
            </button>
          ) : (
            <button
              onClick={() => {
                if (auth.dbConnected && auth.oauthConfigured) {
                  window.location.href = '/api/auth/google';
                } else {
                  onOpenAuthModal();
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-stone-900 border border-stone-300 shadow-xs"
            >
              <GoogleIcon className="w-3.5 h-3.5" />
              Sign in
            </button>
          )}

          <button
            onClick={onToggleTheme}
            className="p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] px-1 py-1.5">
        <div className="grid grid-cols-6 gap-0.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-50/70 dark:bg-teal-950/50'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {item.icon}
                <span className="mt-0.5">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
