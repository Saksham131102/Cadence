import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Dumbbell,
  FileSpreadsheet,
  Home,
  Info,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  TrendingUp,
  Upload,
  Utensils,
} from 'lucide-react';
import { PlannerState } from '../types/planner';
import { PlannerActions } from '../hooks/usePlannerState';
import {
  computeNutritionForDay,
  formatDisplayDate,
  getDailyLog,
  getScheduleForDate,
} from '../utils/dateAndPacing';
import { exportFitnessWorkbook, importFitnessWorkbook } from '../utils/excelSync';

interface FitnessViewProps {
  state: PlannerState;
  actions: PlannerActions;
  selectedDate: string;
}

type FitnessSubTab = 'workout' | 'diet' | 'matrix';

export const FitnessView: React.FC<FitnessViewProps> = ({
  state,
  actions,
  selectedDate,
}) => {
  const schedule = getScheduleForDate(state.fitness, selectedDate);
  const log = getDailyLog(state, selectedDate);
  const nutrition = computeNutritionForDay(state.fitness, log, schedule, state.proteinMinGrams);

  const [subTab, setSubTab] = useState<FitnessSubTab>('workout');
  const [selectedGymDay, setSelectedGymDay] = useState<1 | 2 | 3 | 4>(
    schedule.gymDayNumber ?? 1
  );
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync viewed gym day when selectedDate changes to a gym day
  useEffect(() => {
    if (schedule.gymDayNumber) {
      setSelectedGymDay(schedule.gymDayNumber);
    }
  }, [schedule.gymDayNumber, selectedDate]);

  // Built-in Rest Countdown Timer
  const [restTimerSec, setRestTimerSec] = useState<number>(0);
  const [restTimerLabel, setRestTimerLabel] = useState<string>('');
  const [restTimerRunning, setRestTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!restTimerRunning) return;
    const id = window.setInterval(() => {
      setRestTimerSec((prev) => {
        if (prev <= 1) {
          setRestTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restTimerRunning]);

  const startRestTimer = (seconds: number, label: string) => {
    setRestTimerSec(seconds);
    setRestTimerLabel(label);
    setRestTimerRunning(true);
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { updatedConfig, summary } = await importFitnessWorkbook(file, state.fitness);
      actions.replaceFitnessConfig(updatedConfig);
      setImportNotice(summary);
    } catch {
      setImportNotice('Could not parse Excel file. Ensure it is a valid .xlsx workbook.');
    } finally {
      e.target.value = '';
    }
  };

  const dayExercises = state.fitness.exercises.filter((e) => e.dayNumber === selectedGymDay);
  const currentWeek = state.fitness.currentWeekNumber;
  const totalWeeklySets = state.fitness.exercises.reduce((sum, ex) => sum + ex.sets, 0);

  const gymDayMeta: Array<{ num: 1 | 2 | 3 | 4; day: string; short: string }> = [
    { num: 1, day: 'Mon', short: 'Day 1 • Shoulders & Chest' },
    { num: 2, day: 'Tue', short: 'Day 2 • Back Taper & Abs' },
    { num: 3, day: 'Wed', short: 'Day 3 • Athletic Legs & Core' },
    { num: 4, day: 'Thu', short: 'Day 4 • Delts, Chest & Arms' },
  ];

  const mealSlots: Array<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner'> = [
    'Breakfast',
    'Lunch',
    'Snacks',
    'Dinner',
  ];

  const visibleWeeks = Array.from({ length: Math.max(4, currentWeek + 1) }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      {/* HEADER + EXCEL SYNC BAR */}
      <section className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/50">
                <Dumbbell className="w-3.5 h-3.5" />
                Mon–Thu Continuous 4-Day Split
              </span>
              <span className="font-mono-num text-xs px-2.5 py-1 rounded-full subtle-surface text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                {totalWeeklySets} Working Sets / Wk
              </span>
              <span className="font-mono-num text-xs px-2.5 py-1 rounded-full subtle-surface text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                Week {currentWeek}
              </span>
            </div>
            <h1 className="text-2xl font-bold">{state.fitness.programTitle}</h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
              {formatDisplayDate(selectedDate)} • {schedule.trainingFocus}
            </p>
          </div>

          {/* Excel Import / Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleExcelUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-teal-400 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              Import Updated Excel
            </button>
            <button
              onClick={() => exportFitnessWorkbook(state, selectedDate)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1E2D3D] hover:bg-[#2E5A6B] text-white transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export .xlsx Log
            </button>
          </div>
        </div>

        {importNotice && (
          <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/60 text-xs text-teal-800 dark:text-teal-200 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              {importNotice}
            </span>
            <button
              onClick={() => setImportNotice(null)}
              className="text-[11px] font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Sub-tab Switcher */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
          <div className="inline-flex p-1 rounded-xl subtle-surface border border-[var(--border-hairline)]">
            {[
              { id: 'workout' as FitnessSubTab, label: 'Workout & Rest Timer', icon: <Dumbbell className="w-3.5 h-3.5" /> },
              { id: 'diet' as FitnessSubTab, label: 'Diet & Protein Plan', icon: <Utensils className="w-3.5 h-3.5" /> },
              { id: 'matrix' as FitnessSubTab, label: 'Weekly Schedule & Overload', icon: <TrendingUp className="w-3.5 h-3.5" /> },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  subTab === t.id
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* Active Week selector */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--ink-secondary)] font-medium">Training Week:</span>
            <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] subtle-surface">
              <button
                onClick={() => actions.setCurrentGymWeek(currentWeek - 1)}
                className="px-2.5 py-1 font-mono-num font-bold hover:bg-[var(--bg-surface)] rounded-l-lg cursor-pointer"
              >
                -
              </button>
              <span className="px-3 py-1 font-mono-num font-bold">Wk {currentWeek}</span>
              <button
                onClick={() => actions.setCurrentGymWeek(currentWeek + 1)}
                className="px-2.5 py-1 font-mono-num font-bold hover:bg-[var(--bg-surface)] rounded-r-lg cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SUB-TAB 1: WORKOUT & REST TIMER */}
      {subTab === 'workout' && (
        <div className="space-y-5">
          {/* Active Floating Rest Timer Bar (when active or recently used) */}
          {(restTimerSec > 0 || restTimerLabel) && (
            <div className="card-surface rounded-2xl p-4 bg-gradient-to-r from-[#1E2D3D] to-[#2E5A6B] text-white border-none flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <Timer className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-teal-100/80 font-semibold">
                    Rest Timer {restTimerLabel ? `• ${restTimerLabel}` : ''}
                  </div>
                  <div className="font-mono-num text-2xl font-bold leading-tight">
                    {restTimerSec === 0
                      ? 'REST COMPLETE — NEXT SET!'
                      : `${String(Math.floor(restTimerSec / 60)).padStart(2, '0')}:${String(
                          restTimerSec % 60
                        ).padStart(2, '0')}`}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRestTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
                >
                  {restTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {restTimerRunning ? 'Pause' : 'Resume'}
                </button>
                <button
                  onClick={() => {
                    setRestTimerRunning(false);
                    setRestTimerSec(0);
                    setRestTimerLabel('');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Mon–Thu Day Selector + Complete Workout Action */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
              {gymDayMeta.map((d) => {
                const isTodaySplit = schedule.gymDayNumber === d.num;
                const isSelected = selectedGymDay === d.num;
                return (
                  <button
                    key={d.num}
                    onClick={() => setSelectedGymDay(d.num)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1E2D3D] text-white border-[#1E2D3D] shadow-sm'
                        : 'card-surface hover:border-teal-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono-num text-[11px] font-bold uppercase ${
                          isSelected ? 'text-teal-300' : 'text-teal-700 dark:text-teal-400'
                        }`}
                      >
                        {d.day}
                      </span>
                      {isTodaySplit && (
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                            isSelected ? 'bg-teal-500/30 text-teal-100' : 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                          }`}
                        >
                          Today
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold mt-1 truncate">{d.short}</div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => actions.toggleWorkoutCompleted(selectedDate)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                log.workoutCompleted
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-hairline)] hover:border-emerald-500'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {log.workoutCompleted ? 'Session Completed' : 'Complete Today’s Session'}
            </button>
          </div>

          {!schedule.isGymDay && (
            <div className="card-surface rounded-2xl p-4 border-l-4 border-l-emerald-500 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Non-Gym Day ({schedule.day})
                </div>
                <div className="font-semibold text-sm mt-0.5">{schedule.trainingFocus}</div>
                <div className="text-xs text-[var(--ink-secondary)]">
                  Target Window: {schedule.targetWindow} • Focus: {schedule.keyVisualPriority}
                </div>
              </div>
              <span className="text-xs text-[var(--ink-muted)]">
                Browsing Day {selectedGymDay} below for reference or catch-up.
              </span>
            </div>
          )}

          {/* Exercise Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {dayExercises.map((ex, idx) => {
              const setsArr =
                log.exerciseSetsCompleted[ex.id] ?? Array.from({ length: ex.sets }, () => false);
              const doneSetsCount = setsArr.filter(Boolean).length;
              const prevWeekVal =
                currentWeek > 1 ? state.fitness.progressiveOverload[ex.id]?.[currentWeek - 1] : undefined;
              const currWeekVal = state.fitness.progressiveOverload[ex.id]?.[currentWeek] ?? '';

              return (
                <article
                  key={ex.id}
                  className={`card-surface rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${
                    doneSetsCount >= ex.sets ? 'ring-1 ring-emerald-500/40' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
                            0{idx + 1}
                          </span>
                          <span className="text-xs font-medium text-[var(--ink-secondary)]">
                            {ex.targetMuscle}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base mt-1.5">{ex.name}</h3>
                      </div>

                      <button
                        onClick={() => startRestTimer(ex.restSeconds, ex.name)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-mono-num font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-teal-500 text-teal-700 dark:text-teal-300 cursor-pointer shrink-0"
                        title={`Start ${ex.restSeconds}s rest countdown`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {ex.restSeconds}s Rest
                      </button>
                    </div>

                    {/* Specs row */}
                    <div className="flex flex-wrap items-center gap-3 mt-3 text-xs">
                      <span className="font-mono-num px-2.5 py-1 rounded-lg subtle-surface font-semibold">
                        {ex.sets} Sets
                      </span>
                      <span className="font-mono-num px-2.5 py-1 rounded-lg subtle-surface font-semibold">
                        {ex.targetReps} Reps
                      </span>
                      <span className="text-[var(--ink-muted)] text-[11px]">
                        1–2 RIR target
                      </span>
                    </div>

                    {/* Execution Cue */}
                    <div className="mt-3 p-3 rounded-xl subtle-surface border border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)] flex items-start gap-2 leading-relaxed">
                      <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                      <span>{ex.cues}</span>
                    </div>
                  </div>

                  {/* Interactive Set Checkboxes + Progressive Overload Input */}
                  <div className="space-y-3 pt-3 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Working Sets ({doneSetsCount}/{ex.sets})
                      </span>
                      <div className="flex items-center gap-1.5">
                        {Array.from({ length: ex.sets }).map((_, setIdx) => {
                          const checked = Boolean(setsArr[setIdx]);
                          return (
                            <button
                              key={setIdx}
                              onClick={() => {
                                actions.toggleExerciseSet(selectedDate, ex.id, setIdx, ex.sets);
                                if (!checked) startRestTimer(ex.restSeconds, `${ex.name} (Set ${setIdx + 1})`);
                              }}
                              className={`w-9 h-8 rounded-lg font-mono-num text-xs font-bold border transition-all flex items-center justify-center cursor-pointer ${
                                checked
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-teal-500'
                              }`}
                            >
                              {checked ? <Check className="w-3.5 h-3.5" /> : `S${setIdx + 1}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <label className="font-semibold text-[var(--ink-secondary)]">
                          Week {currentWeek} Log (Wt × Reps)
                        </label>
                        {prevWeekVal && (
                          <span className="font-mono-num text-teal-700 dark:text-teal-400">
                            Last wk: {prevWeekVal}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={currWeekVal}
                        onChange={(e) =>
                          actions.updateOverloadLog(ex.id, currentWeek, e.target.value, selectedDate)
                        }
                        placeholder="e.g. 17.5kg x 12, 11, 10"
                        className="w-full px-3 py-2 rounded-xl text-xs font-mono-num subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: DIET & PROTEIN PLAN */}
      {subTab === 'diet' && (
        <div className="space-y-5">
          {/* Nutrition Summary Banner + Office Day Shift Toggle */}
          <div className="card-surface rounded-2xl p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display font-bold text-lg">
                    Whole-Food Protein Calculator
                  </h2>
                  <button
                    onClick={() => actions.setOfficeDayOverride(selectedDate, !nutrition.isOfficeDay)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                      nutrition.isOfficeDay
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/50'
                        : 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/50'
                    }`}
                  >
                    {nutrition.isOfficeDay ? (
                      <>
                        <Briefcase className="w-3.5 h-3.5" />
                        Office Day Mode (Chicken → Dinner)
                      </>
                    ) : (
                      <>
                        <Home className="w-3.5 h-3.5" />
                        Standard Day Mode (Chicken → Lunch)
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  Prep Note: Boil/soak & squeeze 20g soya chunks before mixing into cold milk + oats.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)] font-semibold">
                    Protein Logged
                  </div>
                  <div
                    className={`font-mono-num text-2xl font-bold ${
                      nutrition.meetsMinimum
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {nutrition.loggedProtein}g{' '}
                    <span className="text-sm font-normal text-[var(--ink-muted)]">
                      / {nutrition.plannedProtein}g
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Macro Progress Bars */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-[var(--border-hairline)]">
              {[
                { label: 'Protein', val: `${nutrition.loggedProtein}g`, target: `>=${state.proteinMinGrams}g min`, pct: Math.min(100, (nutrition.loggedProtein / nutrition.plannedProtein) * 100), color: 'bg-teal-500' },
                { label: 'Carbs', val: `${nutrition.loggedCarbs}g`, target: '118.4g plan', pct: Math.min(100, (nutrition.loggedCarbs / 118.4) * 100), color: 'bg-sky-500' },
                { label: 'Fats', val: `${nutrition.loggedFats}g`, target: '53.5g plan', pct: Math.min(100, (nutrition.loggedFats / 53.5) * 100), color: 'bg-amber-500' },
                { label: 'Calories', val: `${nutrition.loggedCalories}`, target: `${nutrition.plannedCalories} kcal`, pct: Math.min(100, (nutrition.loggedCalories / Math.max(1, nutrition.plannedCalories)) * 100), color: 'bg-rose-500' },
              ].map((m) => (
                <div key={m.label} className="p-3 rounded-xl subtle-surface border border-[var(--border-hairline)]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-[var(--ink-secondary)]">{m.label}</span>
                    <span className="font-mono-num text-sm font-bold">{m.val}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/5 dark:bg-white/10 mt-2 overflow-hidden">
                    <div className={`h-full rounded-full ${m.color} transition-all duration-300`} style={{ width: `${m.pct}%` }} />
                  </div>
                  <div className="font-mono-num text-[10px] text-[var(--ink-muted)] mt-1">{m.target}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Meal Slot Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {mealSlots.map((slot) => {
              const items = nutrition.mealsBySlot[slot];
              const slotP = nutrition.slotProtein[slot];
              const allChecked = items.length > 0 && items.every((i) => log.checkedMeals[i.id]);

              return (
                <div key={slot} className="card-surface rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="font-display font-bold text-base">{slot}</h3>
                      <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                        {Math.round(slotP.logged * 10) / 10}g / {Math.round(slotP.planned * 10) / 10}g protein
                      </p>
                    </div>
                    {items.length > 0 && (
                      <button
                        onClick={() =>
                          actions.toggleMealSlotAll(
                            selectedDate,
                            items.map((i) => i.id),
                            !allChecked
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                          allChecked
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'subtle-surface border-[var(--border-hairline)] hover:border-teal-400'
                        }`}
                      >
                        {allChecked ? 'All Checked' : 'Check All'}
                      </button>
                    )}
                  </div>

                  {items.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/20 text-xs text-indigo-800 dark:text-indigo-200">
                      <strong>Office Day Lunch Shift:</strong> 100g Chicken Breast (+23g protein) is automatically shifted to <strong>Dinner</strong> today. Have a light office meal / daal-sabzi if needed.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {items.map((item) => {
                        const checked = Boolean(log.checkedMeals[item.id]);
                        return (
                          <li key={item.id}>
                            <button
                              onClick={() => actions.toggleMealItem(selectedDate, item.id)}
                              className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                checked
                                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
                                  : 'subtle-surface border-[var(--border-hairline)] hover:border-teal-400'
                              }`}
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <span
                                  className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                                    checked
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-[var(--bg-surface)] border-stone-300 dark:border-slate-600'
                                  }`}
                                >
                                  {checked && <Check className="w-3.5 h-3.5" />}
                                </span>
                                <div className="min-w-0">
                                  <div
                                    className={`text-sm font-medium ${
                                      checked ? 'line-through opacity-75' : ''
                                    }`}
                                  >
                                    {item.name}
                                  </div>
                                  <div className="font-mono-num text-[11px] text-[var(--ink-muted)] mt-0.5">
                                    {item.quantity} {item.unit} • {item.calories} kcal
                                    {nutrition.isOfficeDay && item.shiftsToDinnerOnOfficeDay && (
                                      <span className="ml-1.5 text-indigo-600 dark:text-indigo-400 font-sans font-semibold">
                                        (Shifted from Lunch)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="font-mono-num text-xs font-bold text-teal-700 dark:text-teal-400 shrink-0">
                                {item.protein.toFixed(1)}g P
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {/* Extra Protein / Snacks Add-on */}
          <div className="card-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-sm">Extra Protein / Office Meal Adjustment</h3>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Had an extra whey scoop, curd, paneer, or office meal? Add it directly to today’s totals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  actions.updateBodyMetrics(selectedDate, {
                    extraProteinGrams: (log.extraProteinGrams || 0) + 10,
                    extraCalories: (log.extraCalories || 0) + 80,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-mono-num font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-teal-400 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> +10g Protein
              </button>
              <button
                onClick={() =>
                  actions.updateBodyMetrics(selectedDate, {
                    extraProteinGrams: (log.extraProteinGrams || 0) + 24,
                    extraCalories: (log.extraCalories || 0) + 120,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-mono-num font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-teal-400 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> +24g Whey
              </button>
              {log.extraProteinGrams > 0 && (
                <button
                  onClick={() =>
                    actions.updateBodyMetrics(selectedDate, {
                      extraProteinGrams: 0,
                      extraCalories: 0,
                    })
                  }
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  Reset (+{log.extraProteinGrams}g)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: WEEKLY SCHEDULE & PROGRESSIVE OVERLOAD MATRIX */}
      {subTab === 'matrix' && (
        <div className="space-y-5">
          {/* 7-Day Schedule Table */}
          <div className="card-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-base flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  Updated 7-Day Split (Continuous Mon–Thu Gym + Tue/Wed Office Meal Shift)
                </h2>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#2E5A6B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Day</th>
                    <th className="px-4 py-3 font-semibold">Work Mode</th>
                    <th className="px-4 py-3 font-semibold">Training Focus</th>
                    <th className="px-4 py-3 font-semibold">Window</th>
                    <th className="px-4 py-3 font-semibold">100g Chicken Slot</th>
                    <th className="px-4 py-3 font-semibold">Key Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {state.fitness.schedule.map((row) => {
                    const isTodayRow = row.day === schedule.day;
                    return (
                      <tr
                        key={row.day}
                        className={
                          isTodayRow
                            ? 'bg-teal-50/70 dark:bg-teal-950/30 font-medium'
                            : 'hover:bg-[var(--bg-subtle)]/60'
                        }
                      >
                        <td className="px-4 py-3 font-semibold whitespace-nowrap">
                          {row.day}
                          {isTodayRow && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-teal-600 text-white">
                              Today
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                              row.workMode === 'Office Day'
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                                : 'subtle-surface text-[var(--ink-secondary)]'
                            }`}
                          >
                            {row.workMode}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium">{row.trainingFocus}</td>
                        <td className="px-4 py-3 font-mono-num text-[var(--ink-secondary)] whitespace-nowrap">
                          {row.targetWindow}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              row.chickenSlot === 'Dinner'
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-teal-700 dark:text-teal-400'
                            }`}
                          >
                            {row.chickenSlot} (100g)
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[var(--ink-secondary)]">
                          {row.keyVisualPriority}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Progressive Overload Matrix Table */}
          <div className="card-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base">
                  Progressive Overload Log (Editable Across Weeks)
                </h2>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  Type Weight × Reps directly in any week cell — exports cleanly back to your Excel sheet.
                </p>
              </div>
              <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
                Total: {totalWeeklySets} sets/wk
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#1E2D3D] text-white">
                  <tr>
                    <th className="px-3.5 py-3 font-semibold">Day</th>
                    <th className="px-3.5 py-3 font-semibold">Exercise</th>
                    <th className="px-3 py-3 font-semibold text-center">Sets × Reps</th>
                    {visibleWeeks.map((wk) => (
                      <th key={wk} className="px-3 py-3 font-semibold min-w-[130px]">
                        Week {wk}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {state.fitness.exercises.map((ex) => (
                    <tr key={ex.id} className="hover:bg-[var(--bg-subtle)]/40">
                      <td className="px-3.5 py-2.5 font-mono-num font-bold text-teal-700 dark:text-teal-400 whitespace-nowrap">
                        Day {ex.dayNumber}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold">{ex.name}</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">{ex.targetMuscle}</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono-num text-center whitespace-nowrap">
                        {ex.sets} × {ex.targetReps}
                      </td>
                      {visibleWeeks.map((wk) => (
                        <td key={wk} className="px-2 py-2">
                          <input
                            type="text"
                            value={state.fitness.progressiveOverload[ex.id]?.[wk] ?? ''}
                            onChange={(e) => actions.updateOverloadLog(ex.id, wk, e.target.value)}
                            placeholder="Wt × Reps"
                            className="w-full px-2.5 py-1.5 rounded-lg font-mono-num text-[11px] subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
