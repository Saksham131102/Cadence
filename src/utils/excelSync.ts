import * as XLSX from 'xlsx';
import {
  DayOfWeek,
  ExerciseItem,
  GymNutritionConfig,
  MealFoodItem,
  PlannerState,
  WeeklyScheduleDay,
} from '../types/planner';
import {
  computeNutritionForDay,
  getDailyLog,
  getDayOfWeek,
  getScheduleForDate,
  shiftDateKey,
} from './dateAndPacing';

/**
 * Exports the user's updated Fitness, Diet, Progressive Overload & Habit Log
 * into a 4-sheet Excel workbook matching their original tracker format.
 */
export function exportFitnessWorkbook(state: PlannerState, referenceDateKey: string): void {
  const wb = XLSX.utils.book_new();
  const { fitness } = state;

  const dayOrder: DayOfWeek[] = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const refDayIdx = dayOrder.indexOf(getDayOfWeek(referenceDateKey));
  const mondayKey = shiftDateKey(referenceDateKey, -refDayIdx);
  const weekDates = dayOrder.map((day, idx) => ({
    day,
    dateKey: shiftDateKey(mondayKey, idx),
  }));

  // 1. Overview & Schedule
  const overviewRows: Array<Array<string | number>> = [
    [fitness.programTitle.toUpperCase()],
    [fitness.programSubtitle],
    [],
    ['WEEKLY SCHEDULE (UPDATED CONTINUOUS MON–THU GYM SPLIT & MEAL SHIFT)'],
    [
      'Day',
      'Work Mode',
      'Training Focus',
      'Target Window',
      'Chicken Breast Slot',
      'Key Visual Priority',
      'This Week Status',
    ],
  ];

  weekDates.forEach(({ day, dateKey }) => {
    const sched = fitness.schedule.find((s) => s.day === day);
    const log = getDailyLog(state, dateKey);
    if (!sched) return;
    overviewRows.push([
      sched.day,
      sched.workMode,
      sched.trainingFocus,
      sched.targetWindow,
      `${sched.chickenSlot} (100g)`,
      sched.keyVisualPriority,
      log.workoutCompleted ? 'Done' : 'Planned',
    ]);
  });

  const wsOverview = XLSX.utils.aoa_to_sheet(overviewRows);
  XLSX.utils.book_append_sheet(wb, wsOverview, 'Overview & Schedule');

  // 2. Gym Plan & Log
  const maxWeek = Math.max(3, fitness.currentWeekNumber);
  const weekHeaders = Array.from({ length: maxWeek }, (_, i) => `Week ${i + 1} (Wt x Reps)`);
  const gymRows: Array<Array<string | number>> = [
    ['4-DAY LEAN AESTHETIC GYM PLAN & PROGRESSIVE OVERLOAD LOG'],
    ['Workout Days: Mon (Day 1), Tue (Day 2), Wed (Day 3), Thu (Day 4) | 1–2 RIR on Compounds'],
    [],
    [
      'Training Day',
      'Exercise',
      'Target Muscle',
      'Sets',
      'Target Reps',
      'Rest (sec)',
      ...weekHeaders,
      'Form & Execution Cues',
    ],
  ];

  let totalSets = 0;
  for (const ex of fitness.exercises) {
    totalSets += ex.sets;
    const logs = Array.from(
      { length: maxWeek },
      (_, i) => fitness.progressiveOverload[ex.id]?.[i + 1] ?? ''
    );
    gymRows.push([
      ex.trainingDayLabel,
      ex.name,
      ex.targetMuscle,
      ex.sets,
      ex.targetReps,
      ex.restSeconds,
      ...logs,
      ex.cues,
    ]);
  }
  gymRows.push([
    'TOTAL WEEKLY WORKING SETS',
    '',
    '',
    totalSets,
    '',
    '',
    ...Array(maxWeek).fill(''),
    'High quality, low joint fatigue',
  ]);

  const wsGym = XLSX.utils.aoa_to_sheet(gymRows);
  XLSX.utils.book_append_sheet(wb, wsGym, 'Gym Plan & Log');

  // 3. Diet & Protein Plan
  const dietRows: Array<Array<string | number>> = [
    ['DAILY NUTRITION & PROTEIN CALCULATOR (STANDARD VS. TUE/WED OFFICE DAYS)'],
    [
      'Whole-Food PG Setup | Prep Note: Boil/soak & squeeze 20g soya chunks before mixing into cold milk + oats',
    ],
    [],
    ['Meal Slot', 'Food Item', 'Quantity', 'Unit', 'Protein (g)', 'Carbs (g)', 'Fats (g)', 'Calories (kcal)'],
  ];

  let pSum = 0;
  let cSum = 0;
  let fSum = 0;
  let calSum = 0;
  for (const item of fitness.diet) {
    pSum += item.protein;
    cSum += item.carbs;
    fSum += item.fats;
    calSum += item.calories;
    dietRows.push([
      item.mealSlot,
      item.name,
      item.quantity,
      item.unit,
      item.protein,
      item.carbs,
      item.fats,
      item.calories,
    ]);
  }
  dietRows.push([
    'DAILY TOTAL (STANDARD DAY)',
    '',
    '',
    '',
    Math.round(pSum * 10) / 10,
    Math.round(cSum * 10) / 10,
    Math.round(fSum * 10) / 10,
    Math.round(calSum),
  ]);

  const wsDiet = XLSX.utils.aoa_to_sheet(dietRows);
  XLSX.utils.book_append_sheet(wb, wsDiet, 'Diet & Protein Plan');

  // 4. Weekly Habit Log
  const habitRows: Array<Array<string | number>> = [
    ['DAILY CHECK-IN & LEAN CUT TRACKER'],
    [`Week starting ${mondayKey}`],
    [],
    [
      'Day',
      'Date',
      'Water (ml)',
      'Morning Weight (kg)',
      'Morning Waist (in)',
      'Gym / Activity Done?',
      '100g Chicken Slot',
      'Protein Hit (g)',
      'Protein >= 70g?',
      'Day Status',
    ],
  ];

  weekDates.forEach(({ day, dateKey }) => {
    const log = getDailyLog(state, dateKey);
    const sched = getScheduleForDate(fitness, dateKey);
    const nut = computeNutritionForDay(fitness, log, sched, state.proteinMinGrams);
    habitRows.push([
      nut.isOfficeDay ? `${day} (Office)` : day,
      dateKey,
      log.waterMl,
      log.morningWeightKg || '',
      log.morningWaistIn || '',
      log.workoutCompleted ? 'Yes' : 'No',
      nut.isOfficeDay ? 'Dinner' : 'Lunch',
      nut.loggedProtein,
      nut.meetsMinimum ? 'Yes' : 'Below 70g',
      log.workoutCompleted && nut.meetsMinimum ? 'Done' : 'Pending',
    ]);
  });

  const wsHabit = XLSX.utils.aoa_to_sheet(habitRows);
  XLSX.utils.book_append_sheet(wb, wsHabit, 'Weekly Habit Log');

  XLSX.writeFile(wb, `Lean_Aesthetic_Planner_${referenceDateKey}.xlsx`);
}

/**
 * Parses an uploaded Excel (.xlsx / .xls) file matching the user's Gym & Diet workbook
 * and merges updated exercises, progressive overload logs, schedule, and diet items.
 */
export async function importFitnessWorkbook(
  file: File,
  currentConfig: GymNutritionConfig
): Promise<{ updatedConfig: GymNutritionConfig; summary: string }> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });

  let updatedExercises = [...currentConfig.exercises];
  let updatedDiet = [...currentConfig.diet];
  let updatedSchedule: WeeklyScheduleDay[] = [...currentConfig.schedule];
  const updatedOverload: Record<string, Record<number, string>> = {
    ...currentConfig.progressiveOverload,
  };

  const importedParts: string[] = [];

  // Parse Gym Plan & Log
  const gymSheetName = wb.SheetNames.find((n) => n.toLowerCase().includes('gym'));
  if (gymSheetName) {
    const rows = XLSX.utils.sheet_to_json<Array<string | number>>(wb.Sheets[gymSheetName], {
      header: 1,
      defval: '',
    });
    const headerRowIdx = rows.findIndex((r) =>
      r.some((c) => String(c).toLowerCase().includes('exercise'))
    );
    if (headerRowIdx >= 0) {
      const headers = rows[headerRowIdx].map((h) => String(h).trim().toLowerCase());
      const parsed: ExerciseItem[] = [];
      const countPerDay: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };

      for (let i = headerRowIdx + 1; i < rows.length; i++) {
        const row = rows[i];
        const dayStr = String(row[0] ?? '').trim();
        const name = String(row[1] ?? '').trim();
        if (!name || dayStr.toLowerCase().includes('total')) continue;

        const matchDay = dayStr.match(/day\s*([1-4])/i);
        const dayNum = (matchDay ? Number(matchDay[1]) : 1) as 1 | 2 | 3 | 4;
        countPerDay[dayNum] = (countPerDay[dayNum] || 0) + 1;
        const id = `ex-d${dayNum}-${countPerDay[dayNum]}`;

        const cuesIdx = headers.findIndex((h) => h.includes('cue') || h.includes('form'));
        parsed.push({
          id,
          dayNumber: dayNum,
          trainingDayLabel: dayStr || `Day ${dayNum}`,
          name,
          targetMuscle: String(row[2] ?? '').trim() || 'Target',
          sets: Number(row[3]) || 3,
          targetReps: String(row[4] ?? '10–12').trim(),
          restSeconds: Number(row[5]) || 60,
          cues: cuesIdx >= 0 ? String(row[cuesIdx] ?? '').trim() : String(row[9] ?? '').trim(),
        });

        headers.forEach((h, colIdx) => {
          const wkMatch = h.match(/week\s*(\d+)/i);
          if (wkMatch) {
            const wkNum = Number(wkMatch[1]);
            const val = String(row[colIdx] ?? '').trim();
            if (val) {
              updatedOverload[id] = { ...(updatedOverload[id] || {}), [wkNum]: val };
            }
          }
        });
      }

      if (parsed.length > 0) {
        updatedExercises = parsed;
        importedParts.push(`${parsed.length} exercises`);
      }
    }
  }

  // Parse Diet & Protein Plan
  const dietSheetName = wb.SheetNames.find(
    (n) => n.toLowerCase().includes('diet') || n.toLowerCase().includes('protein')
  );
  if (dietSheetName) {
    const rows = XLSX.utils.sheet_to_json<Array<string | number>>(wb.Sheets[dietSheetName], {
      header: 1,
      defval: '',
    });
    const headerRowIdx = rows.findIndex((r) =>
      r.some((c) => String(c).toLowerCase().includes('food item'))
    );
    if (headerRowIdx >= 0) {
      const parsedDiet: MealFoodItem[] = [];
      for (let i = headerRowIdx + 1; i < rows.length; i++) {
        const row = rows[i];
        const slotRaw = String(row[0] ?? '').trim();
        const foodName = String(row[1] ?? '').trim();
        if (!foodName || slotRaw.toLowerCase().includes('total')) {
          if (slotRaw.toLowerCase().includes('total')) break;
          continue;
        }
        const normalizedSlot = (['Breakfast', 'Lunch', 'Snacks', 'Dinner'].find(
          (s) => s.toLowerCase() === slotRaw.toLowerCase()
        ) ?? 'Breakfast') as MealFoodItem['mealSlot'];

        parsedDiet.push({
          id: `food-imported-${i}`,
          mealSlot: normalizedSlot,
          name: foodName,
          quantity: Number(row[2]) || 1,
          unit: String(row[3] ?? '').trim(),
          protein: Number(row[4]) || 0,
          carbs: Number(row[5]) || 0,
          fats: Number(row[6]) || 0,
          calories: Number(row[7]) || 0,
          shiftsToDinnerOnOfficeDay:
            foodName.toLowerCase().includes('chicken') && normalizedSlot === 'Lunch',
        });
      }
      if (parsedDiet.length > 0) {
        updatedDiet = parsedDiet;
        importedParts.push(`${parsedDiet.length} meal items`);
      }
    }
  }

  // Parse Overview & Schedule
  const overviewName = wb.SheetNames.find(
    (n) => n.toLowerCase().includes('overview') || n.toLowerCase().includes('schedule')
  );
  if (overviewName) {
    const rows = XLSX.utils.sheet_to_json<Array<string | number>>(wb.Sheets[overviewName], {
      header: 1,
      defval: '',
    });
    const headerRowIdx = rows.findIndex(
      (r) =>
        String(r[0] ?? '').trim().toLowerCase() === 'day' &&
        String(r[2] ?? '').toLowerCase().includes('training')
    );
    if (headerRowIdx >= 0) {
      const validDays: DayOfWeek[] = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ];
      const parsedSched: WeeklyScheduleDay[] = [];
      for (let i = headerRowIdx + 1; i <= headerRowIdx + 7 && i < rows.length; i++) {
        const row = rows[i];
        const dayRaw = String(row[0] ?? '').trim() as DayOfWeek;
        if (!validDays.includes(dayRaw)) continue;
        const workRaw = String(row[1] ?? '').trim();
        const focusRaw = String(row[2] ?? '').trim();
        const windowRaw = String(row[3] ?? '').trim();
        const chickenRaw = String(row[4] ?? '').trim();
        const priorityRaw = String(row[5] ?? '').trim();
        const gymMatch = focusRaw.match(/day\s*([1-4])/i);
        parsedSched.push({
          day: dayRaw,
          workMode: workRaw.toLowerCase().includes('office')
            ? 'Office Day'
            : workRaw.toLowerCase().includes('weekend')
            ? 'Weekend'
            : 'Remote / Home',
          isGymDay: Boolean(gymMatch),
          gymDayNumber: gymMatch ? (Number(gymMatch[1]) as 1 | 2 | 3 | 4) : undefined,
          trainingFocus: focusRaw,
          targetWindow: windowRaw,
          chickenSlot: chickenRaw.toLowerCase().includes('dinner') ? 'Dinner' : 'Lunch',
          keyVisualPriority: priorityRaw,
        });
      }
      if (parsedSched.length === 7) {
        updatedSchedule = parsedSched;
        importedParts.push('7-day schedule');
      }
    }
  }

  return {
    updatedConfig: {
      ...currentConfig,
      schedule: updatedSchedule,
      exercises: updatedExercises,
      diet: updatedDiet,
      progressiveOverload: updatedOverload,
    },
    summary:
      importedParts.length > 0
        ? `Imported ${importedParts.join(', ')} from ${file.name}`
        : `Read ${file.name}, kept existing structure (no recognized tables found).`,
  };
}
