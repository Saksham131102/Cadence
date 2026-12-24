import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Blocks,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Code2,
  Droplets,
  Dumbbell,
  ExternalLink,
  Flame,
  Home,
  Network,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { ActiveTab, CustomTodo, PlannerState } from '../types/planner';
import { PlannerActions } from '../hooks/usePlannerState';
import {
  computeDayScore,
  computeNutritionForDay,
  formatDisplayDate,
  getDailyDSAProblem,
  getDailyHLDInfo,
  getDailyLLDInfo,
  getDailyLog,
  getLLDTargetDate,
  getScheduleForDate,
  getTodayKey,
  shiftDateKey,
  formatShortDate,
} from '../utils/dateAndPacing';
import { NEETCODE_250 } from '../data/neetcode250';
import { ALGOMASTER_LLD_ITEMS } from '../data/algomasterLld';
import { HLD_ROADMAP } from '../data/hldRoadmap';
import { ProgressRing } from './ProgressRing';

interface TodayViewProps {
  state: PlannerState;
  actions: PlannerActions;
  selectedDate: string;
  onChangeDate: (dateKey: string) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  streak: number;
}

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  actions,
  selectedDate,
  onChangeDate,
  onNavigateTab,
  streak,
}) => {
  const todayKey = getTodayKey();
  const isToday = selectedDate === todayKey;

  const log = getDailyLog(state, selectedDate);
  const schedule = getScheduleForDate(state.fitness, selectedDate);
  const nutrition = computeNutritionForDay(state.fitness, log, schedule, state.proteinMinGrams);
  const score = computeDayScore(state, selectedDate);
  const dsaToday = getDailyDSAProblem(state, selectedDate);
  const lldToday = getDailyLLDInfo(state, selectedDate);
  const hldToday = getDailyHLDInfo(state, selectedDate);

  const todayExercises = schedule.isGymDay && schedule.gymDayNumber
    ? state.fitness.exercises.filter((e) => e.dayNumber === schedule.gymDayNumber)
    : [];

  const totalSetsToday = todayExercises.reduce((acc, e) => acc + e.sets, 0);
  const completedSetsToday = todayExercises.reduce((acc, e) => {
    const arr = log.exerciseSetsCompleted[e.id] ?? [];
    return acc + arr.filter(Boolean).length;
  }, 0);

  // Water progress
  const waterPct = Math.min(100, Math.round((log.waterMl / state.waterTargetMl) * 100));
  const waterRemainingMl = Math.max(0, state.waterTargetMl - log.waterMl);

  // Smart hydration pacing cue
  const currentHour = new Date().getHours();
  const hydrationCue = (() => {
    if (log.waterMl >= state.waterTargetMl) return 'Daily 3.0L hydration target smashed!';
    if (currentHour < 12 && log.waterMl < 750) return 'Morning target: reach 1.0L by noon.';
    if (currentHour < 17 && log.waterMl < 1750) return 'Afternoon pace: aim for 2.0L before 5 PM.';
    if (schedule.isGymDay && currentHour < 20) return 'Drink 500–750ml pre & intra-workout at 8 PM.';
    return `${(waterRemainingMl / 1000).toFixed(2)}L left to hit your 3.0L target today.`;
  })();

  // Built-in 45-minute DSA focus timer
  const [dsaTimerSec, setDsaTimerSec] = useState(45 * 60);
  const [dsaTimerRunning, setDsaTimerRunning] = useState(false);

  useEffect(() => {
    if (!dsaTimerRunning) return;
    const id = window.setInterval(() => {
      setDsaTimerSec((prev) => {
        if (prev <= 1) {
          setDsaTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [dsaTimerRunning]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Custom Todo state
  const [newTodoText, setNewTodoText] = useState('');
  const [newTodoCat, setNewTodoCat] = useState<CustomTodo['category']>('General');

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoText.trim()) return;
    actions.addCustomTodo(selectedDate, newTodoText, newTodoCat);
    setNewTodoText('');
  };

  // Swap handlers for DSA / LLD / HLD (pick next uncompleted item)
  const swapNextDSA = () => {
    const remaining = NEETCODE_250.filter(
      (p) => state.dsaProgress[p.id]?.status !== 'done' && p.id !== dsaToday.problem.id
    );
    if (remaining.length === 0) return;
    const idx = remaining.findIndex((p) => p.order > dsaToday.problem.order);
    const next = idx >= 0 ? remaining[idx] : remaining[0];
    actions.setDailyOverride(selectedDate, 'dsa', next.id);
  };

  const swapNextLLD = () => {
    const remaining = ALGOMASTER_LLD_ITEMS.filter(
      (i) => state.lldProgress[i.id]?.status !== 'done' && i.id !== lldToday.item.id
    );
    if (remaining.length === 0) return;
    const idx = remaining.findIndex((i) => i.order > lldToday.item.order);
    const next = idx >= 0 ? remaining[idx] : remaining[0];
    actions.setDailyOverride(selectedDate, 'lld', next.id);
  };

  const swapNextHLD = () => {
    const remaining = HLD_ROADMAP.filter(
      (i) => state.hldProgress[i.id]?.status !== 'done' && i.id !== hldToday.item.id
    );
    if (remaining.length === 0) return;
    const idx = remaining.findIndex((i) => i.order > hldToday.item.order);
    const next = idx >= 0 ? remaining[idx] : remaining[0];
    actions.setDailyOverride(selectedDate, 'hld', next.id);
  };

  const mealSlots: Array<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner'> = [
    'Breakfast',
    'Lunch',
    'Snacks',
    'Dinner',
  ];

  const difficultyBadge = (diff?: string) => {
    if (diff === 'Easy' || diff === 'Core')
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50';
    if (diff === 'Medium' || diff === 'Intermediate')
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50';
    return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/50';
  };

  return (
    <div className="space-y-6">
      {/* HERO COMMAND STRIP */}
      <section className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-2.5">
            {/* Date Navigator */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-0.5">
                <button
                  onClick={() => onChangeDate(shiftDateKey(selectedDate, -1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors cursor-pointer"
                  aria-label="Previous day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onChangeDate(todayKey)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isToday
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {isToday ? 'Today' : 'Back to Today'}
                </button>
                <button
                  onClick={() => onChangeDate(shiftDateKey(selectedDate, 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors cursor-pointer"
                  aria-label="Next day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Work Mode / Office Day Badge */}
              <button
                onClick={() => actions.setOfficeDayOverride(selectedDate, !nutrition.isOfficeDay)}
                title="Click to toggle Office Day vs Standard Day meal shift"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  nutrition.isOfficeDay
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/50'
                    : 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/50'
                }`}
              >
                {nutrition.isOfficeDay ? (
                  <>
                    <Briefcase className="w-3.5 h-3.5" />
                    Office Day • 100g Chicken at Dinner
                  </>
                ) : (
                  <>
                    <Home className="w-3.5 h-3.5" />
                    {schedule.workMode} • 100g Chicken at Lunch
                  </>
                )}
              </button>

              {streak > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50">
                  <Flame className="w-3.5 h-3.5" />
                  {streak}-day streak
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {formatDisplayDate(selectedDate)}
            </h1>

            {/* 5 Daily Pillar Micro Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[
                { label: '3L Water', done: score.waterDone, tab: 'today' as ActiveTab },
                { label: schedule.isGymDay ? `Gym Day ${schedule.gymDayNumber}` : 'Active Day', done: score.workoutDone, tab: 'fitness' as ActiveTab },
                { label: `Protein >= ${state.proteinMinGrams}g`, done: score.proteinDone, tab: 'fitness' as ActiveTab },
                { label: 'NeetCode DSA', done: score.dsaDone, tab: 'dsa' as ActiveTab },
                { label: 'LLD / HLD', done: score.designDone, tab: 'lld' as ActiveTab },
              ].map((pill) => (
                <button
                  key={pill.label}
                  onClick={() => pill.tab !== 'today' && onNavigateTab(pill.tab)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                    pill.done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/50'
                      : 'subtle-surface text-[var(--ink-secondary)] border-[var(--border-hairline)] hover:border-stone-300 dark:hover:border-slate-600'
                  }`}
                >
                  {pill.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  )}
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Score Ring */}
          <div className="flex items-center gap-4 md:pl-6 md:border-l border-[var(--border-hairline)]">
            <ProgressRing
              percent={score.percent}
              size={88}
              strokeWidth={7}
              colorClass={
                score.percent === 100
                  ? 'stroke-emerald-500'
                  : 'stroke-teal-600 dark:stroke-teal-400'
              }
              label={
                <span className="font-mono-num text-lg font-bold">
                  {score.completedPillars}/{score.totalPillars}
                </span>
              }
              sublabel="Pillars"
            />
            <div className="text-sm">
              <div className="font-semibold text-[var(--ink-primary)]">
                {score.percent === 100
                  ? 'Perfect Day!'
                  : score.completedPillars >= 3
                  ? 'Strong Momentum'
                  : 'Let’s Build Today'}
              </div>
              <div className="text-xs text-[var(--ink-secondary)] mt-0.5 max-w-[160px] leading-relaxed">
                {score.percent === 100
                  ? 'All 5 daily pillars completed.'
                  : `${score.totalPillars - score.completedPillars} core pillars remaining.`}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROW 1: HYDRATION (3L) + TODAY'S WORKOUT & NUTRITION */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Hydration Widget (5 cols) */}
        <section className="xl:col-span-5 card-surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/50 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base">Daily Hydration</h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Goal: {(state.waterTargetMl / 1000).toFixed(1)} Litres / day
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-num text-xl font-bold text-sky-600 dark:text-sky-400">
                  {(log.waterMl / 1000).toFixed(2)}L
                </div>
                <div className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {log.waterMl} / {state.waterTargetMl} ml
                </div>
              </div>
            </div>

            {/* Interactive Water Bar with 0.5L milestone ticks */}
            <div className="mt-5">
              <div className="relative h-6 rounded-xl bg-sky-100/70 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-900/60 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-cyan-500 transition-all duration-500 ease-out rounded-xl flex items-center justify-end pr-2"
                  style={{ width: `${Math.max(waterPct, waterPct > 0 ? 8 : 0)}%` }}
                >
                  {waterPct >= 18 && (
                    <span className="font-mono-num text-[11px] font-bold text-white">
                      {waterPct}%
                    </span>
                  )}
                </div>
                {/* 1L and 2L milestone dividers */}
                <div className="absolute inset-y-0 left-1/3 w-px bg-sky-900/15 dark:bg-white/15" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-sky-900/15 dark:bg-white/15" />
              </div>
              <div className="flex justify-between font-mono-num text-[10px] text-[var(--ink-muted)] mt-1.5 px-0.5">
                <span>0L</span>
                <span>1.0L</span>
                <span>2.0L</span>
                <span className="font-semibold text-sky-600 dark:text-sky-400">3.0L</span>
              </div>
            </div>

            {/* Quick Add Buttons */}
            <div className="grid grid-cols-4 gap-2 mt-4">
              {[
                { label: '+250ml', sub: 'Glass', amount: 250 },
                { label: '+500ml', sub: 'Bottle', amount: 500 },
                { label: '+750ml', sub: 'Shaker', amount: 750 },
              ].map((btn) => (
                <button
                  key={btn.amount}
                  onClick={() => actions.addWater(selectedDate, btn.amount)}
                  className="flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 hover:bg-sky-100 dark:bg-sky-950/40 dark:hover:bg-sky-900/60 text-sky-800 dark:text-sky-200 transition-colors cursor-pointer"
                >
                  <span className="font-mono-num text-xs font-bold">{btn.label}</span>
                  <span className="text-[10px] opacity-75">{btn.sub}</span>
                </button>
              ))}
              <button
                onClick={() => actions.addWater(selectedDate, -250)}
                disabled={log.waterMl === 0}
                className="flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border border-[var(--border-hairline)] subtle-surface hover:bg-stone-200/70 dark:hover:bg-slate-800 text-[var(--ink-secondary)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <span className="font-mono-num text-xs font-semibold">-250ml</span>
                <span className="text-[10px] opacity-75">Undo</span>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--ink-secondary)]">{hydrationCue}</span>
            {log.waterEntries.length > 0 && (
              <span className="font-mono-num text-[11px] text-[var(--ink-muted)] shrink-0">
                Last: {log.waterEntries[0].time}
              </span>
            )}
          </div>
        </section>

        {/* Workout & Protein Card (7 cols) */}
        <section className="xl:col-span-7 card-surface rounded-2xl p-5 flex flex-col justify-between gap-4">
          {/* Workout Top Block */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  schedule.isGymDay
                    ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-200/70 dark:border-teal-800/50 text-teal-700 dark:text-teal-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/70 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display font-bold text-base">
                    {schedule.trainingFocus}
                  </h2>
                  <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-md subtle-surface text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                    {schedule.targetWindow}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  Priority: <span className="font-medium text-[var(--ink-primary)]">{schedule.keyVisualPriority}</span>
                  {schedule.isGymDay && (
                    <span className="ml-2 font-mono-num text-teal-700 dark:text-teal-400">
                      • {completedSetsToday}/{totalSetsToday} sets checked
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => actions.toggleWorkoutCompleted(selectedDate)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                  log.workoutCompleted
                    ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-teal-400'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                {log.workoutCompleted ? 'Completed' : 'Mark Done'}
              </button>
              <button
                onClick={() => onNavigateTab('fitness')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold subtle-surface text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-[var(--border-hairline)] cursor-pointer"
              >
                Log Sets
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Exercise mini-chips on Mon–Thu */}
          {todayExercises.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {todayExercises.map((ex) => {
                const doneSets = (log.exerciseSetsCompleted[ex.id] ?? []).filter(Boolean).length;
                const allDone = doneSets >= ex.sets;
                return (
                  <button
                    key={ex.id}
                    title={ex.name}
                    onClick={() => onNavigateTab('fitness')}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-left border text-xs transition-colors cursor-pointer ${
                      allDone
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
                        : 'subtle-surface border-[var(--border-hairline)] hover:border-teal-300 dark:hover:border-teal-700'
                    }`}
                  >
                    <span className="truncate font-medium pr-2">{ex.name}</span>
                    <span className="font-mono-num text-[11px] shrink-0 text-[var(--ink-secondary)]">
                      {doneSets}/{ex.sets} × {ex.targetReps}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Protein & Meals Bar */}
          <div className="pt-3.5 border-t border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Utensils className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Whole-Food Protein Check</span>
                <span
                  className={`font-mono-num px-2 py-0.5 rounded-md text-[11px] ${
                    nutrition.meetsMinimum
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                  }`}
                >
                  {nutrition.loggedProtein}g / {nutrition.plannedProtein}g
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                {nutrition.loggedCalories} kcal logged • Min {state.proteinMinGrams}g
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {mealSlots.map((slot) => {
                const items = nutrition.mealsBySlot[slot];
                const slotStats = nutrition.slotProtein[slot];
                const allChecked =
                  items.length > 0 && items.every((i) => log.checkedMeals[i.id]);
                const emptyOfficeLunch = slot === 'Lunch' && items.length === 0;

                return (
                  <button
                    key={slot}
                    disabled={emptyOfficeLunch}
                    onClick={() =>
                      actions.toggleMealSlotAll(
                        selectedDate,
                        items.map((i) => i.id),
                        !allChecked
                      )
                    }
                    className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      emptyOfficeLunch
                        ? 'subtle-surface border-dashed border-[var(--border-hairline)] opacity-70 cursor-default'
                        : allChecked
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'subtle-surface border-[var(--border-hairline)] hover:border-teal-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">{slot}</span>
                      {!emptyOfficeLunch && allChecked && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div
                      className={`font-mono-num text-[11px] mt-0.5 ${
                        allChecked ? 'text-teal-100' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {emptyOfficeLunch
                        ? 'Chicken → Dinner'
                        : `${Math.round(slotStats.logged * 10) / 10}/${Math.round(slotStats.planned * 10) / 10}g P`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* ROW 2: ENGINEERING MASTERY TRIO (NEETCODE 250 + ALGOMASTER LLD 6-MO + HELLO INTERVIEW HLD) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            Today’s Software Engineering Checklist
          </h2>
          <span className="text-xs text-[var(--ink-muted)] hidden sm:inline">
            Auto-queued daily • Direct links to practice
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. NEETCODE 250 DAILY DSA CARD */}
          <article className="card-surface rounded-2xl p-5 flex flex-col justify-between border-t-4 border-t-amber-500">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <Code2 className="w-4 h-4" />
                  Daily DSA (1/Day)
                </span>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  #{dsaToday.problem.order} / 250
                </span>
              </div>

              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md subtle-surface text-[var(--ink-secondary)]">
                    {dsaToday.problem.category}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${difficultyBadge(
                      dsaToday.problem.difficulty
                    )}`}
                  >
                    {dsaToday.problem.difficulty}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg leading-snug">
                  {dsaToday.problem.title}
                </h3>
              </div>

              {/* 45-min Interview Timer */}
              <div className="mt-4 p-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-mono-num text-sm font-bold">
                    {formatTimer(dsaTimerSec)}
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">Timer</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDsaTimerRunning((r) => !r)}
                    className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-amber-400 cursor-pointer"
                    title={dsaTimerRunning ? 'Pause timer' : 'Start 45m timer'}
                  >
                    {dsaTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => {
                      setDsaTimerRunning(false);
                      setDsaTimerSec(45 * 60);
                    }}
                    className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-amber-400 cursor-pointer"
                    title="Reset timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <a
                  href={dsaToday.problem.leetcodeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors"
                >
                  Solve on LeetCode
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={dsaToday.problem.neetcodeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold subtle-surface hover:bg-stone-200/70 dark:hover:bg-slate-800 border border-[var(--border-hairline)]"
                  title="Open NeetCode 250 list"
                >
                  NeetCode
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    actions.setDSAStatus(
                      dsaToday.problem.id,
                      dsaToday.isCompleted ? 'todo' : 'done',
                      selectedDate
                    )
                  }
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    dsaToday.isCompleted
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-emerald-500'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {dsaToday.isCompleted ? 'Solved Today' : 'Mark Solved'}
                </button>
                <button
                  onClick={swapNextDSA}
                  title="Pick another problem for today"
                  className="p-2 rounded-xl subtle-surface border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>

          {/* 2. ALGOMASTER LLD 6-MONTH PLAN CARD */}
          <article className="card-surface rounded-2xl p-5 flex flex-col justify-between border-t-4 border-t-indigo-500">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 whitespace-nowrap">
                  <Blocks className="w-4 h-4 shrink-0" />
                  Algomaster LLD
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                    lldToday.paceStatus === 'Ahead'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50'
                      : lldToday.paceStatus === 'On Track'
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/50'
                      : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50'
                  }`}
                >
                  Wk {lldToday.item.week}/26 • {lldToday.paceStatus}
                </span>
              </div>

              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md subtle-surface text-[var(--ink-secondary)]">
                    {lldToday.item.type}
                  </span>
                  {lldToday.item.difficulty && (
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${difficultyBadge(
                        lldToday.item.difficulty
                      )}`}
                    >
                      {lldToday.item.difficulty}
                    </span>
                  )}
                  <span className="font-mono-num text-[11px] text-[var(--ink-muted)] ml-auto">
                    Due {formatShortDate(getLLDTargetDate(state.startDate, lldToday.item.order))}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg leading-snug">
                  {lldToday.item.title}
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] mt-2 leading-relaxed">
                  {lldToday.item.keyFocus}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <a
                  href={lldToday.item.algomasterUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                >
                  Open AlgoMaster
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={lldToday.item.githubUrl ?? lldToday.item.practiceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold subtle-surface hover:bg-stone-200/70 dark:hover:bg-slate-800 border border-[var(--border-hairline)]"
                  title="Open companion GitHub / practice code"
                >
                  Code
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    actions.setLLDStatus(
                      lldToday.item.id,
                      lldToday.isCompleted ? 'todo' : 'done',
                      selectedDate
                    )
                  }
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    lldToday.isCompleted
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-indigo-500'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {lldToday.isCompleted ? 'Completed' : 'Mark Done'}
                </button>
                <button
                  onClick={swapNextLLD}
                  title="Pick another LLD item for today"
                  className="p-2 rounded-xl subtle-surface border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>

          {/* 3. HELLO INTERVIEW HLD CARD */}
          <article className="card-surface rounded-2xl p-5 flex flex-col justify-between border-t-4 border-t-rose-500">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  <Network className="w-4 h-4" />
                  HLD System Design
                </span>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  #{hldToday.item.order} / {hldToday.totalCount}
                </span>
              </div>

              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md subtle-surface text-[var(--ink-secondary)]">
                    {hldToday.item.category}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${difficultyBadge(
                      hldToday.item.difficulty
                    )}`}
                  >
                    {hldToday.item.difficulty}
                  </span>
                </div>
                <h3 className="font-display font-bold text-lg leading-snug">
                  {hldToday.item.title}
                </h3>
                <p className="text-xs text-[var(--ink-secondary)] mt-2 leading-relaxed">
                  {hldToday.item.summary}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {hldToday.item.patterns.slice(0, 3).map((pat) => (
                    <span
                      key={pat}
                      className="text-[10.5px] font-medium px-2 py-0.5 rounded-md bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                    >
                      {pat}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <a
                  href={hldToday.item.primaryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                >
                  Open Hello Interview
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={() => onNavigateTab('hld')}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold subtle-surface hover:bg-stone-200/70 dark:hover:bg-slate-800 border border-[var(--border-hairline)] cursor-pointer"
                >
                  Drill
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    actions.setHLDStatus(
                      hldToday.item.id,
                      hldToday.isCompleted ? 'todo' : 'done',
                      selectedDate
                    )
                  }
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    hldToday.isCompleted
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-rose-500'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {hldToday.isCompleted ? 'Completed' : 'Mark Done'}
                </button>
                <button
                  onClick={swapNextHLD}
                  title="Pick another HLD topic for today"
                  className="p-2 rounded-xl subtle-surface border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* ROW 3: PERSONAL CUSTOM DAILY CHECKLIST + QUICK NOTES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 card-surface rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              Personal Daily To-Dos
            </h2>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              {log.customTodos.filter((t) => t.done).length}/{log.customTodos.length} done
            </span>
          </div>

          <form onSubmit={handleAddTodo} className="flex flex-col sm:flex-row gap-2 mb-4">
            <input
              type="text"
              value={newTodoText}
              onChange={(e) => setNewTodoText(e.target.value)}
              placeholder="Add an extra task for today (e.g. Boil soya chunks, review PR, stretch)..."
              className="flex-1 px-3.5 py-2.5 rounded-xl text-sm subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            />
            <div className="flex gap-2">
              <select
                value={newTodoCat}
                onChange={(e) => setNewTodoCat(e.target.value as CustomTodo['category'])}
                className="px-3 py-2.5 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)] focus:outline-none"
              >
                <option value="General">General</option>
                <option value="Study">Study</option>
                <option value="Health">Health</option>
                <option value="Work">Work</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#1E2D3D] hover:bg-[#2E5A6B] text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
          </form>

          {log.customTodos.length === 0 ? (
            <div className="text-center py-6 px-4 rounded-xl border border-dashed border-[var(--border-hairline)] text-xs text-[var(--ink-muted)]">
              No extra personal to-dos yet. Add errands, office tasks, or meal prep reminders here!
            </div>
          ) : (
            <ul className="space-y-2">
              {log.customTodos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] group"
                >
                  <button
                    onClick={() => actions.toggleCustomTodo(selectedDate, todo.id)}
                    className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                        todo.done
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'border-stone-300 dark:border-slate-600 bg-[var(--bg-surface)]'
                      }`}
                    >
                      {todo.done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`text-sm ${
                        todo.done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {todo.text}
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[var(--bg-surface)] text-[var(--ink-muted)] border border-[var(--border-hairline)]">
                      {todo.category}
                    </span>
                    <button
                      onClick={() => actions.deleteCustomTodo(selectedDate, todo.id)}
                      className="p-1 text-[var(--ink-muted)] hover:text-rose-600 transition-colors cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Daily Quick Log & Reflection */}
        <section className="lg:col-span-5 card-surface rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display font-bold text-base mb-3">
              Morning Check-In & Notes
            </h2>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
                  Morning Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 71.5"
                  value={log.morningWeightKg}
                  onChange={(e) =>
                    actions.updateBodyMetrics(selectedDate, { morningWeightKg: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm font-mono-num subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
                  Morning Waist (in)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="e.g. 31.5"
                  value={log.morningWaistIn}
                  onChange={(e) =>
                    actions.updateBodyMetrics(selectedDate, { morningWaistIn: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl text-sm font-mono-num subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>

            <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
              Daily Journal / Takeaways
            </label>
            <textarea
              rows={3}
              value={log.dailyNote}
              onChange={(e) =>
                actions.updateBodyMetrics(selectedDate, { dailyNote: e.target.value })
              }
              placeholder="Energy levels, DSA pattern insight, LLD class design note, or gym PR..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-none"
            />
          </div>
          <div className="text-[11px] text-[var(--ink-muted)] mt-2">
            Auto-saved locally in your browser.
          </div>
        </section>
      </div>
    </div>
  );
};
