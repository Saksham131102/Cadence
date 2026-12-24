import {
  DailyLog,
  DayOfWeek,
  DSAProblem,
  GymNutritionConfig,
  HLDItem,
  LLDItem,
  MealFoodItem,
  PlannerState,
  WeeklyScheduleDay,
} from '../types/planner';
import { NEETCODE_250 } from '../data/neetcode250';
import { ALGOMASTER_LLD_ITEMS } from '../data/algomasterLld';
import { HLD_ROADMAP } from '../data/hldRoadmap';

const DAY_NAMES: DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function shiftDateKey(key: string, deltaDays: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + deltaDays);
  return formatDateKey(d);
}

export function getDayOfWeek(dateKey: string): DayOfWeek {
  return DAY_NAMES[parseDateKey(dateKey).getDay()];
}

export function formatDisplayDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function daysBetween(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const diffMs = end.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function createEmptyDailyLog(dateKey: string): DailyLog {
  return {
    date: dateKey,
    waterMl: 0,
    waterEntries: [],
    checkedMeals: {},
    extraProteinGrams: 0,
    extraCalories: 0,
    morningWeightKg: '',
    morningWaistIn: '',
    workoutCompleted: false,
    exerciseSetsCompleted: {},
    exerciseTodayLog: {},
    customTodos: [],
    dailyNote: '',
  };
}

export function getDailyLog(state: PlannerState, dateKey: string): DailyLog {
  return state.dailyLogs[dateKey] ?? createEmptyDailyLog(dateKey);
}

export function getScheduleForDate(
  fitness: GymNutritionConfig,
  dateKey: string
): WeeklyScheduleDay {
  const dayName = getDayOfWeek(dateKey);
  return (
    fitness.schedule.find((s) => s.day === dayName) ?? fitness.schedule[0]
  );
}

export interface ComputedNutrition {
  isOfficeDay: boolean;
  mealsBySlot: Record<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner', MealFoodItem[]>;
  loggedProtein: number;
  loggedCarbs: number;
  loggedFats: number;
  loggedCalories: number;
  plannedProtein: number;
  plannedCalories: number;
  slotProtein: Record<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner', { logged: number; planned: number }>;
  meetsMinimum: boolean;
}

export function computeNutritionForDay(
  fitness: GymNutritionConfig,
  dailyLog: DailyLog,
  scheduleDay: WeeklyScheduleDay,
  proteinMinGrams = 70
): ComputedNutrition {
  const isOfficeDay =
    dailyLog.isOfficeDayOverride !== undefined
      ? dailyLog.isOfficeDayOverride
      : scheduleDay.workMode === 'Office Day';

  const mealsBySlot: Record<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner', MealFoodItem[]> = {
    Breakfast: [],
    Lunch: [],
    Snacks: [],
    Dinner: [],
  };

  const slotProtein: ComputedNutrition['slotProtein'] = {
    Breakfast: { logged: 0, planned: 0 },
    Lunch: { logged: 0, planned: 0 },
    Snacks: { logged: 0, planned: 0 },
    Dinner: { logged: 0, planned: 0 },
  };

  let loggedProtein = dailyLog.extraProteinGrams || 0;
  let loggedCarbs = 0;
  let loggedFats = 0;
  let loggedCalories = dailyLog.extraCalories || 0;
  let plannedProtein = 0;
  let plannedCalories = 0;

  for (const item of fitness.diet) {
    const effectiveSlot =
      isOfficeDay && item.shiftsToDinnerOnOfficeDay ? 'Dinner' : item.mealSlot;
    mealsBySlot[effectiveSlot].push(item);
    plannedProtein += item.protein;
    plannedCalories += item.calories;
    slotProtein[effectiveSlot].planned += item.protein;

    if (dailyLog.checkedMeals[item.id]) {
      loggedProtein += item.protein;
      loggedCarbs += item.carbs;
      loggedFats += item.fats;
      loggedCalories += item.calories;
      slotProtein[effectiveSlot].logged += item.protein;
    }
  }

  return {
    isOfficeDay,
    mealsBySlot,
    loggedProtein: Math.round(loggedProtein * 10) / 10,
    loggedCarbs: Math.round(loggedCarbs * 10) / 10,
    loggedFats: Math.round(loggedFats * 10) / 10,
    loggedCalories: Math.round(loggedCalories),
    plannedProtein: Math.round(plannedProtein * 10) / 10,
    plannedCalories: Math.round(plannedCalories),
    slotProtein,
    meetsMinimum: loggedProtein >= proteinMinGrams,
  };
}

export function getDailyDSAProblem(
  state: PlannerState,
  dateKey: string
): { problem: DSAProblem; isCompleted: boolean; completedTodayCount: number } {
  const log = getDailyLog(state, dateKey);

  const completedToday = NEETCODE_250.filter(
    (p) =>
      state.dsaProgress[p.id]?.status === 'done' &&
      state.dsaProgress[p.id]?.completedAt === dateKey
  );

  let chosen: DSAProblem | undefined;
  if (log.dsaOverrideId) {
    chosen = NEETCODE_250.find((p) => p.id === log.dsaOverrideId);
  }
  if (!chosen && completedToday.length > 0) {
    chosen = completedToday[completedToday.length - 1];
  }
  if (!chosen) {
    chosen =
      NEETCODE_250.find((p) => state.dsaProgress[p.id]?.status !== 'done') ??
      NEETCODE_250[NEETCODE_250.length - 1];
  }

  const isCompleted = state.dsaProgress[chosen.id]?.status === 'done';
  return {
    problem: chosen,
    isCompleted,
    completedTodayCount: completedToday.length,
  };
}

export interface LLDPacingInfo {
  item: LLDItem;
  isCompleted: boolean;
  completedCount: number;
  totalCount: number;
  currentWeek: number;
  expectedByNow: number;
  deltaItems: number;
  paceStatus: 'Ahead' | 'On Track' | 'Catch Up';
  daysRemaining: number;
  targetEndDate: string;
}

export function getLLDTargetDate(startDate: string, itemOrder: number): string {
  const total = ALGOMASTER_LLD_ITEMS.length;
  const dayOffset = Math.round(((itemOrder - 1) / Math.max(total - 1, 1)) * 180);
  return shiftDateKey(startDate, dayOffset);
}

export function getDailyLLDInfo(
  state: PlannerState,
  dateKey: string
): LLDPacingInfo {
  const log = getDailyLog(state, dateKey);
  const totalCount = ALGOMASTER_LLD_ITEMS.length;
  const completedCount = ALGOMASTER_LLD_ITEMS.filter(
    (i) => state.lldProgress[i.id]?.status === 'done'
  ).length;

  const elapsedDays = Math.max(0, daysBetween(state.startDate, dateKey));
  const currentWeek = Math.min(26, Math.max(1, Math.floor(elapsedDays / 7) + 1));
  const expectedByNow = Math.min(
    totalCount,
    Math.max(1, Math.floor(((elapsedDays + 1) / 182) * totalCount))
  );
  const deltaItems = completedCount - expectedByNow;
  const paceStatus: LLDPacingInfo['paceStatus'] =
    deltaItems >= 2 ? 'Ahead' : deltaItems >= -1 ? 'On Track' : 'Catch Up';

  const completedToday = ALGOMASTER_LLD_ITEMS.filter(
    (i) =>
      state.lldProgress[i.id]?.status === 'done' &&
      state.lldProgress[i.id]?.completedAt === dateKey
  );

  let chosen: LLDItem | undefined;
  if (log.lldOverrideId) {
    chosen = ALGOMASTER_LLD_ITEMS.find((i) => i.id === log.lldOverrideId);
  }
  if (!chosen && completedToday.length > 0) {
    chosen = completedToday[completedToday.length - 1];
  }
  if (!chosen) {
    chosen =
      ALGOMASTER_LLD_ITEMS.find((i) => state.lldProgress[i.id]?.status !== 'done') ??
      ALGOMASTER_LLD_ITEMS[totalCount - 1];
  }

  return {
    item: chosen,
    isCompleted: state.lldProgress[chosen.id]?.status === 'done',
    completedCount,
    totalCount,
    currentWeek,
    expectedByNow,
    deltaItems,
    paceStatus,
    daysRemaining: Math.max(0, 182 - elapsedDays),
    targetEndDate: shiftDateKey(state.startDate, 182),
  };
}

export function getDailyHLDInfo(
  state: PlannerState,
  dateKey: string
): { item: HLDItem; isCompleted: boolean; completedCount: number; totalCount: number } {
  const log = getDailyLog(state, dateKey);
  const totalCount = HLD_ROADMAP.length;
  const completedCount = HLD_ROADMAP.filter(
    (i) => state.hldProgress[i.id]?.status === 'done'
  ).length;

  const completedToday = HLD_ROADMAP.filter(
    (i) =>
      state.hldProgress[i.id]?.status === 'done' &&
      state.hldProgress[i.id]?.completedAt === dateKey
  );

  let chosen: HLDItem | undefined;
  if (log.hldOverrideId) {
    chosen = HLD_ROADMAP.find((i) => i.id === log.hldOverrideId);
  }
  if (!chosen && completedToday.length > 0) {
    chosen = completedToday[completedToday.length - 1];
  }
  if (!chosen) {
    chosen =
      HLD_ROADMAP.find((i) => state.hldProgress[i.id]?.status !== 'done') ??
      HLD_ROADMAP[totalCount - 1];
  }

  return {
    item: chosen,
    isCompleted: state.hldProgress[chosen.id]?.status === 'done',
    completedCount,
    totalCount,
  };
}

export interface DayPillarScore {
  waterDone: boolean;
  workoutDone: boolean;
  proteinDone: boolean;
  dsaDone: boolean;
  designDone: boolean;
  completedPillars: number;
  totalPillars: number;
  percent: number;
}

export function computeDayScore(state: PlannerState, dateKey: string): DayPillarScore {
  const log = getDailyLog(state, dateKey);
  const sched = getScheduleForDate(state.fitness, dateKey);
  const nutrition = computeNutritionForDay(state.fitness, log, sched, state.proteinMinGrams);

  const waterDone = log.waterMl >= state.waterTargetMl;
  const workoutDone = log.workoutCompleted;
  const proteinDone = nutrition.meetsMinimum;

  const dsaDone = Object.values(state.dsaProgress).some(
    (p) => p.status === 'done' && p.completedAt === dateKey
  );
  const lldDone = Object.values(state.lldProgress).some(
    (p) => p.status === 'done' && p.completedAt === dateKey
  );
  const hldDone = Object.values(state.hldProgress).some(
    (p) => p.status === 'done' && p.completedAt === dateKey
  );
  const designDone = lldDone || hldDone;

  const flags = [waterDone, workoutDone, proteinDone, dsaDone, designDone];
  const completedPillars = flags.filter(Boolean).length;
  return {
    waterDone,
    workoutDone,
    proteinDone,
    dsaDone,
    designDone,
    completedPillars,
    totalPillars: 5,
    percent: Math.round((completedPillars / 5) * 100),
  };
}

export function computeCurrentStreak(state: PlannerState, todayKey: string): number {
  let streak = 0;
  let cursor = todayKey;
  const todayScore = computeDayScore(state, todayKey);
  if (todayScore.completedPillars >= 3) {
    streak = 1;
    cursor = shiftDateKey(todayKey, -1);
  } else {
    cursor = shiftDateKey(todayKey, -1);
  }

  for (let i = 0; i < 365; i++) {
    const score = computeDayScore(state, cursor);
    if (score.completedPillars >= 3) {
      streak++;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function getLastNDates(endKey: string, count: number): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(shiftDateKey(endKey, -i));
  }
  return out;
}
