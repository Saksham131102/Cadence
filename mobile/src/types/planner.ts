export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type WorkMode = 'Remote / Home' | 'Office Day' | 'Weekend';

export interface WeeklyScheduleDay {
  day: DayOfWeek;
  workMode: WorkMode;
  isGymDay: boolean;
  gymDayNumber?: 1 | 2 | 3 | 4;
  trainingFocus: string;
  targetWindow: string;
  chickenSlot: 'Lunch' | 'Dinner';
  keyVisualPriority: string;
}

export interface ExerciseItem {
  id: string;
  dayNumber: 1 | 2 | 3 | 4;
  trainingDayLabel: string;
  name: string;
  targetMuscle: string;
  sets: number;
  targetReps: string;
  restSeconds: number;
  cues: string;
}

export interface MealFoodItem {
  id: string;
  mealSlot: 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner';
  name: string;
  quantity: number;
  unit: string;
  protein: number;
  carbs: number;
  fats: number;
  calories: number;
  shiftsToDinnerOnOfficeDay?: boolean;
  prepNote?: string;
}

export interface DSAProblem {
  id: number;
  order: number;
  title: string;
  slug: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  leetcodeUrl: string;
  neetcodeUrl: string;
}

export interface LLDItem {
  id: string;
  order: number;
  week: number;
  month: 1 | 2 | 3 | 4 | 5 | 6;
  module: string;
  title: string;
  type: 'Concept' | 'Principle' | 'UML' | 'Pattern' | 'Concurrency' | 'Problem';
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  algomasterUrl: string;
  practiceUrl: string;
  githubUrl?: string;
  keyFocus: string;
  estimatedMinutes: number;
}

export interface HLDItem {
  id: string;
  order: number;
  phase: 1 | 2 | 3 | 4;
  phaseLabel: string;
  title: string;
  category: string;
  difficulty: 'Core' | 'Intermediate' | 'Senior';
  primaryUrl: string;
  secondaryUrl?: string;
  sourceLabel: string;
  patterns: string[];
  summary: string;
  estimatedMinutes: number;
}

export interface CustomTodo {
  id: string;
  text: string;
  done: boolean;
  category: 'General' | 'Work' | 'Study' | 'Health';
}

export interface WaterEntry {
  id: string;
  time: string;
  amountMl: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  waterMl: number;
  waterEntries: WaterEntry[];
  isOfficeDayOverride?: boolean;
  checkedMeals: Record<string, boolean>;
  extraProteinGrams: number;
  extraCalories: number;
  morningWeightKg: string;
  morningWaistIn: string;
  workoutCompleted: boolean;
  activityLabel?: string;
  exerciseSetsCompleted: Record<string, boolean[]>;
  exerciseTodayLog: Record<string, string>;
  dsaOverrideId?: number;
  lldOverrideId?: string;
  hldOverrideId?: string;
  customTodos: CustomTodo[];
  dailyNote: string;
}

export interface ItemProgress {
  status: 'todo' | 'done' | 'revisit';
  completedAt?: string;
  notes?: string;
  timeSpentMin?: number;
}

export interface HLDProgress extends ItemProgress {
  checklist?: [boolean, boolean, boolean, boolean];
}

export interface GymNutritionConfig {
  programTitle: string;
  programSubtitle: string;
  schedule: WeeklyScheduleDay[];
  exercises: ExerciseItem[];
  diet: MealFoodItem[];
  /** exerciseId -> { weekNumber -> "Wt x Reps" string } */
  progressiveOverload: Record<string, Record<number, string>>;
  currentWeekNumber: number;
}

export interface PlannerState {
  version: number;
  startDate: string; // YYYY-MM-DD
  waterTargetMl: number;
  proteinMinGrams: number;
  proteinTargetGrams: number;
  theme: 'light' | 'dark';
  fitness: GymNutritionConfig;
  dsaProgress: Record<number, ItemProgress>;
  lldProgress: Record<string, ItemProgress>;
  hldProgress: Record<string, HLDProgress>;
  dailyLogs: Record<string, DailyLog>;
}

export type ActiveTab =
  | 'today'
  | 'fitness'
  | 'dsa'
  | 'lld'
  | 'hld'
  | 'analytics';
