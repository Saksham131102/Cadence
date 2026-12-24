import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  FileJson,
  FileSpreadsheet,
  Flame,
  Scale,
  Settings2,
  Upload,
} from 'lucide-react';
import { DayOfWeek, PlannerState } from '../types/planner';
import { PlannerActions } from '../hooks/usePlannerState';
import {
  computeCurrentStreak,
  computeDayScore,
  computeNutritionForDay,
  formatShortDate,
  getDailyLLDInfo,
  getDailyLog,
  getDayOfWeek,
  getLastNDates,
  getScheduleForDate,
  shiftDateKey,
} from '../utils/dateAndPacing';
import { NEETCODE_250 } from '../data/neetcode250';
import { ALGOMASTER_LLD_ITEMS } from '../data/algomasterLld';
import { HLD_ROADMAP } from '../data/hldRoadmap';
import { exportFitnessWorkbook } from '../utils/excelSync';

interface AnalyticsViewProps {
  state: PlannerState;
  actions: PlannerActions;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  state,
  actions,
  selectedDate,
  onSelectDate,
}) => {
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const streak = computeCurrentStreak(state, selectedDate);
  const lldInfo = getDailyLLDInfo(state, selectedDate);

  const dsaDone = Object.values(state.dsaProgress).filter((p) => p.status === 'done').length;
  const lldDone = Object.values(state.lldProgress).filter((p) => p.status === 'done').length;
  const hldDone = Object.values(state.hldProgress).filter((p) => p.status === 'done').length;

  // 35-day heatmap (5 weeks)
  const last35Days = useMemo(() => getLastNDates(selectedDate, 35), [selectedDate]);

  // Weekly Habit Log (Mon–Sun containing selectedDate) — matches Excel Sheet 4!
  const currentWeekRows = useMemo(() => {
    const dayOrder: DayOfWeek[] = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    const idx = dayOrder.indexOf(getDayOfWeek(selectedDate));
    const mondayKey = shiftDateKey(selectedDate, -idx);
    return dayOrder.map((day, offset) => {
      const dateKey = shiftDateKey(mondayKey, offset);
      const log = getDailyLog(state, dateKey);
      const sched = getScheduleForDate(state.fitness, dateKey);
      const nut = computeNutritionForDay(state.fitness, log, sched, state.proteinMinGrams);
      const score = computeDayScore(state, dateKey);
      return { day, dateKey, log, sched, nut, score };
    });
  }, [state, selectedDate]);

  const weeklyAdherencePct = useMemo(() => {
    const doneDays = currentWeekRows.filter(
      (r) => r.log.workoutCompleted && r.nut.meetsMinimum
    ).length;
    return Math.round((doneDays / 7) * 100);
  }, [currentWeekRows]);

  const avgWeeklyProtein = useMemo(() => {
    const loggedDays = currentWeekRows.filter((r) => r.nut.loggedProtein > 0);
    if (loggedDays.length === 0) return 0;
    const sum = loggedDays.reduce((acc, r) => acc + r.nut.loggedProtein, 0);
    return Math.round((sum / loggedDays.length) * 10) / 10;
  }, [currentWeekRows]);

  const avgWeeklyWater = useMemo(() => {
    const loggedDays = currentWeekRows.filter((r) => r.log.waterMl > 0);
    if (loggedDays.length === 0) return 0;
    const sum = loggedDays.reduce((acc, r) => acc + r.log.waterMl, 0);
    return Math.round((sum / loggedDays.length) / 10) / 100;
  }, [currentWeekRows]);

  // Recent body weight entries
  const weightEntries = useMemo(() => {
    return Object.values(state.dailyLogs)
      .filter((l) => l.morningWeightKg && !Number.isNaN(Number(l.morningWeightKg)))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
  }, [state.dailyLogs]);

  const handleJSONRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await actions.importJSONBackup(file);
    setBackupMsg(
      ok
        ? `Successfully restored planner backup from ${file.name}.`
        : 'Invalid backup JSON file.'
    );
    e.target.value = '';
  };

  const heatColor = (pillars: number) => {
    if (pillars === 0) return 'bg-stone-200/70 dark:bg-slate-800';
    if (pillars === 1) return 'bg-teal-200 dark:bg-teal-950';
    if (pillars === 2) return 'bg-teal-300 dark:bg-teal-900';
    if (pillars === 3) return 'bg-teal-500 dark:bg-teal-700';
    if (pillars === 4) return 'bg-emerald-500 dark:bg-emerald-600';
    return 'bg-emerald-600 dark:bg-emerald-400';
  };

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <section className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/50 mb-2">
              <BarChart3 className="w-3.5 h-3.5" />
              Analytics, Habit Log & Data Sync
            </div>
            <h1 className="text-2xl font-bold">6-Month Trajectory & Weekly KPIs</h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
              Track consistency across hydration, gym/protein adherence, NeetCode 250, Algomaster LLD, and Hello Interview HLD.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => exportFitnessWorkbook(state, selectedDate)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1E2D3D] hover:bg-[#2E5A6B] text-white cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              onClick={actions.exportJSONBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-sky-400 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              onChange={handleJSONRestore}
              className="hidden"
            />
            <button
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-sky-400 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Restore JSON
            </button>
          </div>
        </div>

        {backupMsg && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-200 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <FileJson className="w-4 h-4" />
              {backupMsg}
            </span>
            <button onClick={() => setBackupMsg(null)} className="underline font-semibold cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* TOP KPI STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs font-semibold text-[var(--ink-secondary)] flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-500" /> Active Streak
          </div>
          <div className="font-mono-num text-2xl font-bold mt-2">{streak} days</div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">3+ daily pillars hit</div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs font-semibold text-[var(--ink-secondary)]">Weekly Adherence</div>
          <div className="font-mono-num text-2xl font-bold mt-2 text-teal-600 dark:text-teal-400">
            {weeklyAdherencePct}%
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">Gym/Activity + ≥{state.proteinMinGrams}g P</div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs font-semibold text-[var(--ink-secondary)]">Avg Weekly Protein</div>
          <div className="font-mono-num text-2xl font-bold mt-2">{avgWeeklyProtein} g</div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">Target: {state.proteinTargetGrams}g (min {state.proteinMinGrams}g)</div>
        </div>
        <div className="card-surface rounded-2xl p-4">
          <div className="text-xs font-semibold text-[var(--ink-secondary)]">Avg Weekly Water</div>
          <div className="font-mono-num text-2xl font-bold mt-2 text-sky-600 dark:text-sky-400">
            {avgWeeklyWater} L
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-1">Target: {(state.waterTargetMl / 1000).toFixed(1)} L / day</div>
        </div>
      </div>

      {/* 35-DAY CONSISTENCY HEATMAP + 6-MONTH ENGINEERING PROGRESS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Heatmap (6 cols) */}
        <section className="lg:col-span-6 card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base">35-Day Pillar Consistency</h2>
              <p className="text-xs text-[var(--ink-secondary)]">Click any day square to inspect or edit that day.</p>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[var(--ink-muted)]">
              <span>0</span>
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={`w-3 h-3 rounded-xs ${heatColor(n)}`} />
              ))}
              <span>5</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {last35Days.map((dateKey) => {
              const sc = computeDayScore(state, dateKey);
              const isSelected = dateKey === selectedDate;
              return (
                <button
                  key={dateKey}
                  onClick={() => onSelectDate(dateKey)}
                  title={`${dateKey}: ${sc.completedPillars}/5 pillars (${sc.percent}%)`}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer ${heatColor(
                    sc.completedPillars
                  )} ${isSelected ? 'ring-2 ring-offset-2 ring-[#1E2D3D] dark:ring-white dark:ring-offset-slate-900' : 'hover:scale-105'}`}
                >
                  <span
                    className={`font-mono-num text-[10px] font-bold ${
                      sc.completedPillars >= 3 ? 'text-white' : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {dateKey.slice(8)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Engineering Mastery Progress Bars (6 cols) */}
        <section className="lg:col-span-6 card-surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display font-bold text-base mb-1">Engineering Roadmaps Status</h2>
            <p className="text-xs text-[var(--ink-secondary)] mb-4">
              6-Month target end date: <span className="font-mono-num font-semibold">{lldInfo.targetEndDate}</span>
            </p>

            <div className="space-y-4">
              {[
                {
                  label: 'NeetCode 250 (DSA — 1/day)',
                  done: dsaDone,
                  total: NEETCODE_250.length,
                  bar: 'bg-amber-500',
                  sub: `${NEETCODE_250.length - dsaDone} problems left`,
                },
                {
                  label: 'Algomaster.io LLD (6-Month Course)',
                  done: lldDone,
                  total: ALGOMASTER_LLD_ITEMS.length,
                  bar: 'bg-indigo-500',
                  sub: `Week ${lldInfo.currentWeek}/26 • ${lldInfo.paceStatus}`,
                },
                {
                  label: 'Hello Interview HLD (System Design)',
                  done: hldDone,
                  total: HLD_ROADMAP.length,
                  bar: 'bg-rose-500',
                  sub: `${HLD_ROADMAP.length - hldDone} topics/problems left`,
                },
              ].map((track) => {
                const pct = Math.round((track.done / track.total) * 100);
                return (
                  <div key={track.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold">{track.label}</span>
                      <span className="font-mono-num font-bold">
                        {track.done}/{track.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full subtle-surface overflow-hidden border border-[var(--border-hairline)]">
                      <div className={`h-full ${track.bar} transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-1">{track.sub}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Body Weight Mini Log */}
          <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-[var(--ink-secondary)]">
              <Scale className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Latest Morning Check-In
            </span>
            {weightEntries.length > 0 ? (
              <span className="font-mono-num font-bold">
                {weightEntries[weightEntries.length - 1].morningWeightKg} kg
                {weightEntries[weightEntries.length - 1].morningWaistIn
                  ? ` • ${weightEntries[weightEntries.length - 1].morningWaistIn}" waist`
                  : ''}
                <span className="font-normal text-[var(--ink-muted)] ml-1.5">
                  ({formatShortDate(weightEntries[weightEntries.length - 1].date)})
                </span>
              </span>
            ) : (
              <span className="text-[var(--ink-muted)]">Log weight on Today’s tab</span>
            )}
          </div>
        </section>
      </div>

      {/* WEEKLY HABIT LOG TABLE (Matching Excel Sheet 4) */}
      <section className="card-surface rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Weekly Habit Log (Auto-Calculated)
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Mirrors your Excel “Weekly Habit Log” sheet with water, macros, gym, and body metrics.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#2E5A6B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Day</th>
                <th className="px-4 py-3 font-semibold">Water</th>
                <th className="px-4 py-3 font-semibold">Weight / Waist</th>
                <th className="px-4 py-3 font-semibold">Gym / Activity</th>
                <th className="px-4 py-3 font-semibold">Chicken Slot</th>
                <th className="px-4 py-3 font-semibold">Protein Hit</th>
                <th className="px-4 py-3 font-semibold">Pillars</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {currentWeekRows.map(({ day, dateKey, log, nut, score }) => (
                <tr
                  key={dateKey}
                  onClick={() => onSelectDate(dateKey)}
                  className={`cursor-pointer transition-colors ${
                    dateKey === selectedDate
                      ? 'bg-teal-50/70 dark:bg-teal-950/30 font-medium'
                      : 'hover:bg-[var(--bg-subtle)]/50'
                  }`}
                >
                  <td className="px-4 py-3 whitespace-nowrap font-semibold">
                    {day}
                    <span className="ml-1.5 font-mono-num text-[11px] font-normal text-[var(--ink-muted)]">
                      {formatShortDate(dateKey)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-num">
                    <span className={log.waterMl >= state.waterTargetMl ? 'text-sky-600 dark:text-sky-400 font-bold' : ''}>
                      {(log.waterMl / 1000).toFixed(2)}L
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-num text-[var(--ink-secondary)]">
                    {log.morningWeightKg ? `${log.morningWeightKg}kg` : '—'}
                    {log.morningWaistIn ? ` / ${log.morningWaistIn}"` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        log.workoutCompleted
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'subtle-surface text-[var(--ink-muted)]'
                      }`}
                    >
                      {log.workoutCompleted ? 'Done' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{nut.isOfficeDay ? 'Dinner' : 'Lunch'}</td>
                  <td className="px-4 py-3 font-mono-num">
                    <span className={nut.meetsMinimum ? 'text-emerald-600 dark:text-emerald-400 font-bold' : ''}>
                      {nut.loggedProtein}g
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono-num font-semibold">
                    {score.completedPillars}/5
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* GOALS & PLANNER SETTINGS */}
      <section className="card-surface rounded-2xl p-5">
        <h2 className="font-display font-bold text-base flex items-center gap-2 mb-4">
          <Settings2 className="w-4 h-4 text-[var(--ink-secondary)]" />
          Personal Goal Targets & 6-Month Start Date
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              6-Month Plan Start Date
            </label>
            <input
              type="date"
              value={state.startDate}
              onChange={(e) => e.target.value && actions.updateSettings({ startDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl text-sm font-mono-num subtle-surface border border-[var(--border-hairline)]"
            />
            <p className="text-[11px] text-[var(--ink-muted)] mt-1">
              Anchors your 26-week Algomaster LLD deadlines.
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              Daily Water Target (ml)
            </label>
            <input
              type="number"
              step={250}
              min={1000}
              max={6000}
              value={state.waterTargetMl}
              onChange={(e) =>
                actions.updateSettings({ waterTargetMl: Math.max(1000, Number(e.target.value) || 3000) })
              }
              className="w-full px-3 py-2 rounded-xl text-sm font-mono-num subtle-surface border border-[var(--border-hairline)]"
            />
            <p className="text-[11px] text-[var(--ink-muted)] mt-1">Default: 3000 ml (3.0 Litres)</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              Minimum Daily Protein (g)
            </label>
            <input
              type="number"
              step={5}
              min={40}
              max={250}
              value={state.proteinMinGrams}
              onChange={(e) =>
                actions.updateSettings({ proteinMinGrams: Math.max(40, Number(e.target.value) || 70) })
              }
              className="w-full px-3 py-2 rounded-xl text-sm font-mono-num subtle-surface border border-[var(--border-hairline)]"
            />
            <p className="text-[11px] text-[var(--ink-muted)] mt-1">Excel minimum: 70g (Menu ~90g)</p>
          </div>
        </div>
      </section>
    </div>
  );
};
