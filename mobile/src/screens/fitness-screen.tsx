import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/app-icon';
import { usePlanner } from '@/context/planner-context';
import { usePalette } from '@/theme/colors';
import {
  computeNutritionForDay,
  getDailyLog,
  getScheduleForDate,
} from '@/utils/dateAndPacing';

export function FitnessScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const {
    state,
    selectedDate,
    toggleWorkoutCompleted,
    toggleExerciseSet,
    updateOverloadLog,
    setCurrentGymWeek,
    toggleMealItem,
    toggleMealSlotAll,
    setOfficeDayOverride,
    updateBodyMetrics,
  } = usePlanner();

  const log = getDailyLog(state, selectedDate);
  const schedule = getScheduleForDate(state.fitness, selectedDate);
  const nutrition = computeNutritionForDay(state.fitness, log, schedule, state.proteinMinGrams);

  const [tab, setTab] = useState<'workout' | 'diet'>('workout');
  const [selectedGymDay, setSelectedGymDay] = useState<1 | 2 | 3 | 4>(schedule.gymDayNumber ?? 1);

  const [restSec, setRestSec] = useState(0);
  const [restLabel, setRestLabel] = useState('');
  const [restRunning, setRestRunning] = useState(false);

  useEffect(() => {
    if (schedule.gymDayNumber) setSelectedGymDay(schedule.gymDayNumber);
  }, [schedule.gymDayNumber, selectedDate]);

  useEffect(() => {
    if (!restRunning) return;
    const id = setInterval(() => {
      setRestSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          if (process.env.EXPO_OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning]);

  const startRest = (seconds: number, label: string) => {
    setRestSec(seconds);
    setRestLabel(label);
    setRestRunning(true);
  };

  const currentWeek = state.fitness.currentWeekNumber;
  const exercises = state.fitness.exercises.filter((e) => e.dayNumber === selectedGymDay);

  const dayTabs: Array<{ num: 1 | 2 | 3 | 4; day: string; title: string }> = [
    { num: 1, day: 'Mon', title: 'Shoulders & Chest' },
    { num: 2, day: 'Tue', title: 'Back & Abs' },
    { num: 3, day: 'Wed', title: 'Legs & Core' },
    { num: 4, day: 'Thu', title: 'Delts & Arms' },
  ];

  const mealSlots: Array<'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner'> = [
    'Breakfast',
    'Lunch',
    'Snacks',
    'Dinner',
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.canvas }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingTop: insets.top + 14,
        paddingBottom: insets.bottom + 96,
        paddingHorizontal: 16,
        gap: 14,
      }}
    >
      {/* HEADER + SUB-TAB SWITCHER */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: p.fitness, letterSpacing: 0.6 }}>
              MON–THU CONTINUOUS SPLIT
            </Text>
            <Text style={[styles.screenTitle, { color: p.text }]}>Gym & Protein Plan</Text>
          </View>
          <View style={[styles.weekStepper, { backgroundColor: p.subtle, borderColor: p.border }]}>
            <Pressable onPress={() => setCurrentGymWeek(currentWeek - 1)} style={styles.stepBtn}>
              <Text style={{ fontWeight: '800', color: p.text }}>-</Text>
            </Pressable>
            <Text style={[styles.monoNum, { fontSize: 12, fontWeight: '800', color: p.text, paddingHorizontal: 8 }]}>
              Wk {currentWeek}
            </Text>
            <Pressable onPress={() => setCurrentGymWeek(currentWeek + 1)} style={styles.stepBtn}>
              <Text style={{ fontWeight: '800', color: p.text }}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.segmented, { backgroundColor: p.subtle, borderColor: p.border }]}>
          {(
            [
              { id: 'workout', label: 'Workout & Rest Timer' },
              { id: 'diet', label: 'Diet & Protein (90g)' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: p.surface, boxShadow: '0 1px 2px rgba(0,0,0,0.08)' },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: active ? p.text : p.secondaryText,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ACTIVE REST COUNTDOWN BANNER */}
      {(restSec > 0 || Boolean(restLabel)) && (
        <View style={[styles.timerBanner, { backgroundColor: p.brandDark }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#99F6E4', letterSpacing: 0.6 }}>
              REST TIMER {restLabel ? `• ${restLabel.toUpperCase()}` : ''}
            </Text>
            <Text style={[styles.monoNum, { fontSize: 26, fontWeight: '800', color: '#FFFFFF', marginTop: 2 }]}>
              {restSec === 0
                ? 'GO NEXT SET!'
                : `${String(Math.floor(restSec / 60)).padStart(2, '0')}:${String(restSec % 60).padStart(2, '0')}`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => setRestRunning((r) => !r)}
              style={styles.timerBtn}
            >
              <AppIcon sf={restRunning ? 'pause.fill' : 'play.fill'} md={restRunning ? 'pause' : 'play-arrow'} size={18} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={() => {
                setRestRunning(false);
                setRestSec(0);
                setRestLabel('');
              }}
              style={styles.timerBtn}
            >
              <AppIcon sf="xmark" md="close" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      )}

      {tab === 'workout' ? (
        <>
          {/* MON–THU SELECTOR */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {dayTabs.map((d) => {
              const active = selectedGymDay === d.num;
              return (
                <Pressable
                  key={d.num}
                  onPress={() => setSelectedGymDay(d.num)}
                  style={[
                    styles.dayTab,
                    {
                      backgroundColor: active ? p.brandDark : p.surface,
                      borderColor: active ? p.brandDark : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: active ? '#2DD4BF' : p.fitness }}>
                    {d.day}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 10.5, fontWeight: '600', color: active ? '#FFFFFF' : p.secondaryText, marginTop: 2 }}
                  >
                    Day {d.num}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => toggleWorkoutCompleted(selectedDate)}
            style={[
              styles.completeBanner,
              {
                backgroundColor: log.workoutCompleted ? p.success : p.surface,
                borderColor: log.workoutCompleted ? p.success : p.border,
              },
            ]}
          >
            <AppIcon
              sf="checkmark.circle.fill"
              md="check-circle"
              size={18}
              color={log.workoutCompleted ? '#FFFFFF' : p.fitness}
            />
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: log.workoutCompleted ? '#FFFFFF' : p.text }}>
              {log.workoutCompleted ? 'Today’s Session Completed!' : 'Mark Today’s Workout Complete'}
            </Text>
          </Pressable>

          {/* EXERCISE CARDS */}
          {exercises.map((ex, idx) => {
            const setsArr =
              log.exerciseSetsCompleted[ex.id] ?? Array.from({ length: ex.sets }, () => false);
            const prevVal =
              currentWeek > 1 ? state.fitness.progressiveOverload[ex.id]?.[currentWeek - 1] : undefined;
            const currVal = state.fitness.progressiveOverload[ex.id]?.[currentWeek] ?? '';

            return (
              <View key={ex.id} style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: p.fitness }}>
                      0{idx + 1} • {ex.targetMuscle}
                    </Text>
                    <Text style={{ fontSize: 15.5, fontWeight: '700', color: p.text, marginTop: 2 }}>
                      {ex.name}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => startRest(ex.restSeconds, ex.name)}
                    style={[styles.restChip, { backgroundColor: p.fitnessBg, borderColor: p.fitnessBorder }]}
                  >
                    <AppIcon sf="timer" md="timer" size={14} color={p.fitness} />
                    <Text style={[styles.monoNum, { fontSize: 11.5, fontWeight: '800', color: p.fitness }]}>
                      {ex.restSeconds}s
                    </Text>
                  </Pressable>
                </View>

                <Text style={{ fontSize: 12, color: p.secondaryText, lineHeight: 17 }}>
                  {ex.sets} sets × {ex.targetReps} reps — {ex.cues}
                </Text>

                {/* Interactive Set Buttons */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {Array.from({ length: ex.sets }).map((_, setIdx) => {
                    const checked = Boolean(setsArr[setIdx]);
                    return (
                      <Pressable
                        key={setIdx}
                        onPress={() => {
                          toggleExerciseSet(selectedDate, ex.id, setIdx, ex.sets);
                          if (!checked) startRest(ex.restSeconds, `${ex.name} S${setIdx + 1}`);
                        }}
                        style={[
                          styles.setBtn,
                          {
                            backgroundColor: checked ? p.success : p.subtle,
                            borderColor: checked ? p.success : p.border,
                          },
                        ]}
                      >
                        <Text style={[styles.monoNum, { fontSize: 12.5, fontWeight: '800', color: checked ? '#FFFFFF' : p.text }]}>
                          {checked ? '✓' : `S${setIdx + 1}`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Progressive Overload Input */}
                <View>
                  <View style={styles.rowBetween}>
                    <Text style={{ fontSize: 11, fontWeight: '600', color: p.secondaryText }}>
                      Week {currentWeek} Log (Wt × Reps)
                    </Text>
                    {prevVal ? (
                      <Text style={[styles.monoNum, { fontSize: 11, fontWeight: '700', color: p.fitness }]}>
                        Prev: {prevVal}
                      </Text>
                    ) : null}
                  </View>
                  <TextInput
                    value={currVal}
                    onChangeText={(val) => updateOverloadLog(ex.id, currentWeek, val, selectedDate)}
                    placeholder="e.g. 17.5kg x 12, 11, 10"
                    placeholderTextColor={p.mutedText}
                    style={[
                      styles.input,
                      styles.monoNum,
                      { marginTop: 4, backgroundColor: p.subtle, borderColor: p.border, color: p.text },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </>
      ) : (
        <>
          {/* DIET & PROTEIN SUMMARY */}
          <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: p.secondaryText }}>
                  PROTEIN LOGGED
                </Text>
                <Text
                  selectable
                  style={[
                    styles.monoNum,
                    { fontSize: 24, fontWeight: '800', color: nutrition.meetsMinimum ? p.success : p.dsa },
                  ]}
                >
                  {nutrition.loggedProtein}g{' '}
                  <Text style={{ fontSize: 14, fontWeight: '500', color: p.mutedText }}>
                    / {nutrition.plannedProtein}g
                  </Text>
                </Text>
              </View>
              <Pressable
                onPress={() => setOfficeDayOverride(selectedDate, !nutrition.isOfficeDay)}
                style={[
                  styles.restChip,
                  {
                    backgroundColor: nutrition.isOfficeDay ? p.lldBg : p.fitnessBg,
                    borderColor: nutrition.isOfficeDay ? p.lldBorder : p.fitnessBorder,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: nutrition.isOfficeDay ? p.lld : p.fitness }}>
                  {nutrition.isOfficeDay ? 'Office Day (Dinner)' : 'Home Day (Lunch)'}
                </Text>
              </Pressable>
            </View>
            <Text style={{ fontSize: 11.5, color: p.secondaryText }}>
              {nutrition.loggedCalories} / {nutrition.plannedCalories} kcal • Min {state.proteinMinGrams}g/day • Boil & squeeze 20g soya before milk + oats.
            </Text>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() =>
                  updateBodyMetrics(selectedDate, {
                    extraProteinGrams: (log.extraProteinGrams || 0) + 10,
                    extraCalories: (log.extraCalories || 0) + 80,
                  })
                }
                style={[styles.extraBtn, { backgroundColor: p.subtle, borderColor: p.border }]}
              >
                <Text style={[styles.monoNum, { fontSize: 12, fontWeight: '700', color: p.text }]}>
                  +10g Extra
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  updateBodyMetrics(selectedDate, {
                    extraProteinGrams: (log.extraProteinGrams || 0) + 24,
                    extraCalories: (log.extraCalories || 0) + 120,
                  })
                }
                style={[styles.extraBtn, { backgroundColor: p.subtle, borderColor: p.border }]}
              >
                <Text style={[styles.monoNum, { fontSize: 12, fontWeight: '700', color: p.text }]}>
                  +24g Whey
                </Text>
              </Pressable>
              {log.extraProteinGrams > 0 && (
                <Pressable
                  onPress={() =>
                    updateBodyMetrics(selectedDate, { extraProteinGrams: 0, extraCalories: 0 })
                  }
                  style={[styles.extraBtn, { backgroundColor: p.dangerBg, borderColor: p.danger }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: p.danger }}>Reset</Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* MEAL SLOTS */}
          {mealSlots.map((slot) => {
            const items = nutrition.mealsBySlot[slot];
            const slotStats = nutrition.slotProtein[slot];
            const allChecked = items.length > 0 && items.every((i) => log.checkedMeals[i.id]);

            return (
              <View key={slot} style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={{ fontSize: 15.5, fontWeight: '700', color: p.text }}>{slot}</Text>
                    <Text style={[styles.monoNum, { fontSize: 11.5, color: p.mutedText }]}>
                      {Math.round(slotStats.logged * 10) / 10}g / {Math.round(slotStats.planned * 10) / 10}g P
                    </Text>
                  </View>
                  {items.length > 0 && (
                    <Pressable
                      onPress={() =>
                        toggleMealSlotAll(
                          selectedDate,
                          items.map((i) => i.id),
                          !allChecked
                        )
                      }
                      style={[
                        styles.restChip,
                        {
                          backgroundColor: allChecked ? p.fitness : p.subtle,
                          borderColor: allChecked ? p.fitness : p.border,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: allChecked ? '#FFFFFF' : p.text }}>
                        {allChecked ? 'All Done' : 'Check All'}
                      </Text>
                    </Pressable>
                  )}
                </View>

                {items.length === 0 ? (
                  <Text style={{ fontSize: 12, color: p.lld, lineHeight: 18 }}>
                    Office Day Shift: 100g Chicken Breast (+23g protein) is shifted to Dinner today.
                  </Text>
                ) : (
                  <View style={{ gap: 8 }}>
                    {items.map((item) => {
                      const checked = Boolean(log.checkedMeals[item.id]);
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => toggleMealItem(selectedDate, item.id)}
                          style={[
                            styles.foodRow,
                            {
                              backgroundColor: checked ? p.successBg : p.subtle,
                              borderColor: checked ? p.success : p.border,
                            },
                          ]}
                        >
                          <AppIcon
                            sf={checked ? 'checkmark.square.fill' : 'square'}
                            md={checked ? 'check-box' : 'check-box-outline-blank'}
                            size={20}
                            color={checked ? p.success : p.mutedText}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                fontSize: 13.5,
                                fontWeight: '600',
                                color: p.text,
                                textDecorationLine: checked ? 'line-through' : 'none',
                              }}
                            >
                              {item.name}
                            </Text>
                            <Text style={[styles.monoNum, { fontSize: 11, color: p.mutedText }]}>
                              {item.quantity} {item.unit} • {item.calories} kcal
                            </Text>
                          </View>
                          <Text style={[styles.monoNum, { fontSize: 12.5, fontWeight: '800', color: p.fitness }]}>
                            {item.protein.toFixed(1)}g
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  monoNum: {
    fontVariant: ['tabular-nums'],
  },
  weekStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
  },
  stepBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  timerBanner: {
    borderRadius: 16,
    borderCurve: 'continuous',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  timerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTab: {
    flex: 1,
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  completeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  restChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  setBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  extraBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
});
