import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/app-icon';
import { usePlanner } from '@/context/planner-context';
import { ALGOMASTER_LLD_ITEMS } from '@/data/algomasterLld';
import { HLD_ROADMAP } from '@/data/hldRoadmap';
import { NEETCODE_250 } from '@/data/neetcode250';
import { usePalette } from '@/theme/colors';
import {
  computeCurrentStreak,
  computeDayScore,
  computeNutritionForDay,
  formatDisplayDate,
  formatShortDate,
  getDailyDSAProblem,
  getDailyHLDInfo,
  getDailyLLDInfo,
  getDailyLog,
  getLLDTargetDate,
  getScheduleForDate,
  getTodayKey,
  shiftDateKey,
} from '@/utils/dateAndPacing';
import { openExternalUrl } from '@/utils/mobile-api';

export function TodayScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    state,
    selectedDate,
    setSelectedDate,
    auth,
    syncStatus,
    hydrateFromCloud,
    addWater,
    toggleMealSlotAll,
    setOfficeDayOverride,
    toggleWorkoutCompleted,
    setDSAStatus,
    setLLDStatus,
    setHLDStatus,
    setDailyOverride,
    addCustomTodo,
    toggleCustomTodo,
    deleteCustomTodo,
    updateBodyMetrics,
  } = usePlanner();

  const [refreshing, setRefreshing] = useState(false);
  const [todoText, setTodoText] = useState('');

  const todayKey = getTodayKey();
  const isToday = selectedDate === todayKey;
  const log = getDailyLog(state, selectedDate);
  const schedule = getScheduleForDate(state.fitness, selectedDate);
  const nutrition = computeNutritionForDay(state.fitness, log, schedule, state.proteinMinGrams);
  const score = computeDayScore(state, selectedDate);
  const streak = computeCurrentStreak(state, todayKey);
  const dsaToday = getDailyDSAProblem(state, selectedDate);
  const lldToday = getDailyLLDInfo(state, selectedDate);
  const hldToday = getDailyHLDInfo(state, selectedDate);

  const waterPct = Math.min(100, Math.round((log.waterMl / Math.max(1, state.waterTargetMl)) * 100));

  const todayExercises =
    schedule.isGymDay && schedule.gymDayNumber
      ? state.fitness.exercises.filter((e) => e.dayNumber === schedule.gymDayNumber)
      : [];
  const totalSets = todayExercises.reduce((acc, e) => acc + e.sets, 0);
  const doneSets = todayExercises.reduce(
    (acc, e) => acc + (log.exerciseSetsCompleted[e.id] ?? []).filter(Boolean).length,
    0
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await hydrateFromCloud();
    setRefreshing(false);
  };

  const handleAddTodo = () => {
    if (!todoText.trim()) return;
    addCustomTodo(selectedDate, todoText, 'General');
    setTodoText('');
  };

  const swapNextDSA = () => {
    const remaining = NEETCODE_250.filter(
      (item) => state.dsaProgress[item.id]?.status !== 'done' && item.id !== dsaToday.problem.id
    );
    if (remaining.length === 0) return;
    const idx = remaining.findIndex((item) => item.order > dsaToday.problem.order);
    const next = idx >= 0 ? remaining[idx] : remaining[0];
    setDailyOverride(selectedDate, 'dsa', next.id);
  };

  const swapNextLLD = () => {
    const remaining = ALGOMASTER_LLD_ITEMS.filter(
      (item) => state.lldProgress[item.id]?.status !== 'done' && item.id !== lldToday.item.id
    );
    if (remaining.length === 0) return;
    const idx = remaining.findIndex((item) => item.order > lldToday.item.order);
    const next = idx >= 0 ? remaining[idx] : remaining[0];
    setDailyOverride(selectedDate, 'lld', next.id);
  };

  const swapNextHLD = () => {
    const remaining = HLD_ROADMAP.filter(
      (item) => state.hldProgress[item.id]?.status !== 'done' && item.id !== hldToday.item.id
    );
    if (remaining.length === 0) return;
    const idx = remaining.findIndex((item) => item.order > hldToday.item.order);
    const next = idx >= 0 ? remaining[idx] : remaining[0];
    setDailyOverride(selectedDate, 'hld', next.id);
  };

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
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.fitness} />}
      contentContainerStyle={{
        paddingTop: insets.top + 14,
        paddingBottom: insets.bottom + 96,
        paddingHorizontal: 16,
        gap: 14,
      }}
    >
      {/* TOP BAR & DATE NAVIGATOR */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.rowBetween}>
          <View style={[styles.datePill, { backgroundColor: p.subtle, borderColor: p.border }]}>
            <Pressable
              onPress={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
              style={styles.iconBtn}
              hitSlop={8}
            >
              <AppIcon sf="chevron.left" md="chevron-left" size={18} color={p.secondaryText} />
            </Pressable>
            <Pressable onPress={() => setSelectedDate(todayKey)} style={{ paddingHorizontal: 10 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: p.text }}>
                {isToday ? 'Today' : 'Back to Today'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
              style={styles.iconBtn}
              hitSlop={8}
            >
              <AppIcon sf="chevron.right" md="chevron-right" size={18} color={p.secondaryText} />
            </Pressable>
          </View>

          <Pressable
            onPress={() => router.push('/profile')}
            style={[
              styles.badgePill,
              {
                backgroundColor: auth.authenticated ? p.fitnessBg : p.subtle,
                borderColor: auth.authenticated ? p.fitnessBorder : p.border,
              },
            ]}
          >
            <AppIcon
              sf={auth.authenticated ? 'checkmark.icloud.fill' : 'icloud.slash'}
              md={auth.authenticated ? 'cloud-done' : 'cloud-off'}
              size={14}
              color={auth.authenticated ? p.fitness : p.mutedText}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: auth.authenticated ? p.fitness : p.secondaryText,
              }}
            >
              {syncStatus === 'saving'
                ? 'Saving…'
                : auth.authenticated
                ? 'Synced'
                : 'Sign in'}
            </Text>
          </Pressable>
        </View>

        <Text selectable style={[styles.heroTitle, { color: p.text }]}>
          {formatDisplayDate(selectedDate)}
        </Text>

        {/* Work Mode + Streak row */}
        <View style={styles.wrapRow}>
          <Pressable
            onPress={() => setOfficeDayOverride(selectedDate, !nutrition.isOfficeDay)}
            style={[
              styles.badgePill,
              {
                backgroundColor: nutrition.isOfficeDay ? p.lldBg : p.fitnessBg,
                borderColor: nutrition.isOfficeDay ? p.lldBorder : p.fitnessBorder,
              },
            ]}
          >
            <AppIcon
              sf={nutrition.isOfficeDay ? 'briefcase.fill' : 'house.fill'}
              md={nutrition.isOfficeDay ? 'work' : 'home'}
              size={13}
              color={nutrition.isOfficeDay ? p.lld : p.fitness}
            />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: nutrition.isOfficeDay ? p.lld : p.fitness,
              }}
            >
              {nutrition.isOfficeDay
                ? 'Office Day • Chicken → Dinner'
                : `${schedule.workMode} • Chicken → Lunch`}
            </Text>
          </Pressable>

          <View style={[styles.badgePill, { backgroundColor: p.dsaBg, borderColor: p.dsaBorder }]}>
            <AppIcon sf="flame.fill" md="local-fire-department" size={13} color={p.dsa} />
            <Text style={[styles.monoNum, { fontSize: 11, fontWeight: '700', color: p.dsa }]}>
              {streak}d streak
            </Text>
          </View>
        </View>

        {/* Daily 5-Pillar Progress Bar */}
        <View style={{ marginTop: 12, gap: 8 }}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.secondaryText }}>
              Daily Score ({score.completedPillars}/{score.totalPillars} Pillars)
            </Text>
            <Text style={[styles.monoNum, { fontSize: 13, fontWeight: '800', color: p.fitness }]}>
              {score.percent}%
            </Text>
          </View>
          <View style={[styles.barTrack, { backgroundColor: p.subtle }]}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${score.percent}%`,
                  backgroundColor: score.percent === 100 ? p.success : p.fitness,
                },
              ]}
            />
          </View>
          <View style={styles.wrapRow}>
            {[
              { label: '3L Water', done: score.waterDone },
              { label: schedule.isGymDay ? `Gym D${schedule.gymDayNumber}` : 'Active', done: score.workoutDone },
              { label: `${state.proteinMinGrams}g+ P`, done: score.proteinDone },
              { label: 'DSA', done: score.dsaDone },
              { label: 'LLD/HLD', done: score.designDone },
            ].map((item) => (
              <View
                key={item.label}
                style={[
                  styles.microChip,
                  {
                    backgroundColor: item.done ? p.successBg : p.subtle,
                    borderColor: item.done ? p.success : p.border,
                  },
                ]}
              >
                <AppIcon
                  sf={item.done ? 'checkmark.circle.fill' : 'circle'}
                  md={item.done ? 'check-circle' : 'radio-button-unchecked'}
                  size={12}
                  color={item.done ? p.success : p.mutedText}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: item.done ? p.success : p.secondaryText,
                  }}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* HYDRATION CARD (3.0 L) */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.rowBetween}>
          <View style={styles.iconHeader}>
            <View style={[styles.iconBox, { backgroundColor: p.waterBg, borderColor: p.waterBorder }]}>
              <AppIcon sf="drop.fill" md="water-drop" size={18} color={p.water} />
            </View>
            <View>
              <Text style={[styles.cardTitle, { color: p.text }]}>Daily Hydration</Text>
              <Text style={{ fontSize: 11.5, color: p.secondaryText }}>
                Target: {(state.waterTargetMl / 1000).toFixed(1)} Litres / day
              </Text>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text selectable style={[styles.monoNum, { fontSize: 20, fontWeight: '800', color: p.water }]}>
              {(log.waterMl / 1000).toFixed(2)}L
            </Text>
            <Text style={[styles.monoNum, { fontSize: 11, color: p.mutedText }]}>
              {log.waterMl} / {state.waterTargetMl} ml
            </Text>
          </View>
        </View>

        <View style={[styles.waterTrack, { backgroundColor: p.waterBg, borderColor: p.waterBorder }]}>
          <View
            style={[
              styles.waterFill,
              { width: `${Math.max(waterPct, waterPct > 0 ? 6 : 0)}%`, backgroundColor: p.water },
            ]}
          />
        </View>

        <View style={styles.fourBtnRow}>
          {[
            { label: '+250ml', sub: 'Glass', delta: 250 },
            { label: '+500ml', sub: 'Bottle', delta: 500 },
            { label: '+750ml', sub: 'Shaker', delta: 750 },
            { label: '-250ml', sub: 'Undo', delta: -250 },
          ].map((btn) => {
            const isUndo = btn.delta < 0;
            return (
              <Pressable
                key={btn.label}
                onPress={() => addWater(selectedDate, btn.delta)}
                disabled={isUndo && log.waterMl === 0}
                style={({ pressed }) => [
                  styles.waterBtn,
                  {
                    backgroundColor: isUndo ? p.subtle : p.waterBg,
                    borderColor: isUndo ? p.border : p.waterBorder,
                    opacity: pressed ? 0.7 : isUndo && log.waterMl === 0 ? 0.45 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.monoNum,
                    { fontSize: 12, fontWeight: '800', color: isUndo ? p.secondaryText : p.water },
                  ]}
                >
                  {btn.label}
                </Text>
                <Text style={{ fontSize: 10, color: isUndo ? p.mutedText : p.water, opacity: 0.85 }}>
                  {btn.sub}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* TODAY'S WORKOUT & PROTEIN CARD */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.rowBetween}>
          <View style={[styles.iconHeader, { flex: 1, paddingRight: 8 }]}>
            <View style={[styles.iconBox, { backgroundColor: p.fitnessBg, borderColor: p.fitnessBorder }]}>
              <AppIcon sf="dumbbell.fill" md="fitness-center" size={18} color={p.fitness} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: p.text }]} numberOfLines={2}>
                {schedule.trainingFocus}
              </Text>
              <Text style={{ fontSize: 11.5, color: p.secondaryText, marginTop: 2 }}>
                {schedule.targetWindow}
                {schedule.isGymDay ? ` • ${doneSets}/${totalSets} sets` : ''}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => toggleWorkoutCompleted(selectedDate)}
            style={[
              styles.actionChip,
              {
                backgroundColor: log.workoutCompleted ? p.success : p.subtle,
                borderColor: log.workoutCompleted ? p.success : p.border,
              },
            ]}
          >
            <AppIcon
              sf="checkmark"
              md="check"
              size={14}
              color={log.workoutCompleted ? '#FFFFFF' : p.text}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: log.workoutCompleted ? '#FFFFFF' : p.text,
              }}
            >
              {log.workoutCompleted ? 'Done' : 'Check'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.push('/fitness')}
          style={[styles.linkStrip, { backgroundColor: p.subtle, borderColor: p.border }]}
        >
          <Text style={{ fontSize: 12, fontWeight: '600', color: p.fitness }}>
            Open Full Sets, Rest Timer & Overload Log
          </Text>
          <AppIcon sf="chevron.right" md="chevron-right" size={16} color={p.fitness} />
        </Pressable>

        {/* Quick Protein Meal Checkoffs */}
        <View style={{ gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: p.border }}>
          <View style={styles.rowBetween}>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.text }}>
              Protein Quick-Check
            </Text>
            <Text
              style={[
                styles.monoNum,
                {
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: nutrition.meetsMinimum ? p.success : p.dsa,
                },
              ]}
            >
              {nutrition.loggedProtein}g / {nutrition.plannedProtein}g
            </Text>
          </View>

          <View style={styles.twoColGrid}>
            {mealSlots.map((slot) => {
              const items = nutrition.mealsBySlot[slot];
              const stats = nutrition.slotProtein[slot];
              const allChecked = items.length > 0 && items.every((i) => log.checkedMeals[i.id]);
              const officeEmptyLunch = slot === 'Lunch' && items.length === 0;
              return (
                <Pressable
                  key={slot}
                  disabled={officeEmptyLunch}
                  onPress={() =>
                    toggleMealSlotAll(
                      selectedDate,
                      items.map((i) => i.id),
                      !allChecked
                    )
                  }
                  style={[
                    styles.mealBtn,
                    {
                      backgroundColor: allChecked ? p.fitness : p.subtle,
                      borderColor: allChecked ? p.fitness : p.border,
                      opacity: officeEmptyLunch ? 0.6 : 1,
                    },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: '700',
                        color: allChecked ? '#FFFFFF' : p.text,
                      }}
                    >
                      {slot}
                    </Text>
                    {allChecked && <AppIcon sf="checkmark" md="check" size={13} color="#FFFFFF" />}
                  </View>
                  <Text
                    style={[
                      styles.monoNum,
                      {
                        fontSize: 11,
                        marginTop: 2,
                        color: allChecked ? '#CCFBF1' : p.mutedText,
                      },
                    ]}
                  >
                    {officeEmptyLunch
                      ? 'Chicken → Dinner'
                      : `${Math.round(stats.logged * 10) / 10}/${Math.round(stats.planned * 10) / 10}g P`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* ENGINEERING MASTERY SECTION */}
      <Text style={[styles.sectionLabel, { color: p.secondaryText }]}>
        TODAY’S ENGINEERING CHECKLIST
      </Text>

      {/* 1. NEETCODE 250 DAILY DSA */}
      <View
        style={[
          styles.card,
          { backgroundColor: p.surface, borderColor: p.border, borderLeftWidth: 4, borderLeftColor: p.dsa },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: p.dsa, letterSpacing: 0.6 }}>
            NEETCODE 250 • #{dsaToday.problem.order}/250
          </Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: p.secondaryText }}>
            {dsaToday.problem.difficulty} • {dsaToday.problem.category}
          </Text>
        </View>
        <Text selectable style={[styles.itemHeading, { color: p.text }]}>
          {dsaToday.problem.title}
        </Text>
        <View style={styles.btnRow}>
          <Pressable
            onPress={() => openExternalUrl(dsaToday.problem.leetcodeUrl)}
            style={[styles.primaryBtn, { backgroundColor: p.dsa, flex: 1 }]}
          >
            <Text style={styles.primaryBtnText}>Solve on LeetCode</Text>
            <AppIcon sf="arrow.up.right" md="open-in-new" size={14} color="#FFFFFF" />
          </Pressable>
          <Pressable
            onPress={() =>
              setDSAStatus(dsaToday.problem.id, dsaToday.isCompleted ? 'todo' : 'done', selectedDate)
            }
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: dsaToday.isCompleted ? p.success : p.subtle,
                borderColor: dsaToday.isCompleted ? p.success : p.border,
              },
            ]}
          >
            <AppIcon
              sf="checkmark.circle.fill"
              md="check-circle"
              size={15}
              color={dsaToday.isCompleted ? '#FFFFFF' : p.text}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: dsaToday.isCompleted ? '#FFFFFF' : p.text,
              }}
            >
              {dsaToday.isCompleted ? 'Solved' : 'Done'}
            </Text>
          </Pressable>
          <Pressable
            onPress={swapNextDSA}
            style={[styles.squareBtn, { backgroundColor: p.subtle, borderColor: p.border }]}
          >
            <AppIcon sf="arrow.triangle.2.circlepath" md="refresh" size={16} color={p.secondaryText} />
          </Pressable>
        </View>
      </View>

      {/* 2. ALGOMASTER LLD (6-MONTH PLAN) */}
      <View
        style={[
          styles.card,
          { backgroundColor: p.surface, borderColor: p.border, borderLeftWidth: 4, borderLeftColor: p.lld },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: p.lld, letterSpacing: 0.6 }}>
            ALGOMASTER LLD • WK {lldToday.item.week}/26 ({lldToday.paceStatus})
          </Text>
          <Text style={[styles.monoNum, { fontSize: 11, color: p.mutedText }]}>
            Due {formatShortDate(getLLDTargetDate(state.startDate, lldToday.item.order))}
          </Text>
        </View>
        <Text selectable style={[styles.itemHeading, { color: p.text }]}>
          {lldToday.item.title}
        </Text>
        <Text style={{ fontSize: 12, color: p.secondaryText, lineHeight: 17 }}>
          {lldToday.item.keyFocus}
        </Text>
        <View style={styles.btnRow}>
          <Pressable
            onPress={() => openExternalUrl(lldToday.item.algomasterUrl)}
            style={[styles.primaryBtn, { backgroundColor: p.lld, flex: 1 }]}
          >
            <Text style={styles.primaryBtnText}>Open AlgoMaster</Text>
            <AppIcon sf="arrow.up.right" md="open-in-new" size={14} color="#FFFFFF" />
          </Pressable>
          <Pressable
            onPress={() =>
              setLLDStatus(lldToday.item.id, lldToday.isCompleted ? 'todo' : 'done', selectedDate)
            }
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: lldToday.isCompleted ? p.success : p.subtle,
                borderColor: lldToday.isCompleted ? p.success : p.border,
              },
            ]}
          >
            <AppIcon
              sf="checkmark.circle.fill"
              md="check-circle"
              size={15}
              color={lldToday.isCompleted ? '#FFFFFF' : p.text}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: lldToday.isCompleted ? '#FFFFFF' : p.text,
              }}
            >
              {lldToday.isCompleted ? 'Done' : 'Mark'}
            </Text>
          </Pressable>
          <Pressable
            onPress={swapNextLLD}
            style={[styles.squareBtn, { backgroundColor: p.subtle, borderColor: p.border }]}
          >
            <AppIcon sf="arrow.triangle.2.circlepath" md="refresh" size={16} color={p.secondaryText} />
          </Pressable>
        </View>
      </View>

      {/* 3. HELLO INTERVIEW HLD */}
      <View
        style={[
          styles.card,
          { backgroundColor: p.surface, borderColor: p.border, borderLeftWidth: 4, borderLeftColor: p.hld },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: p.hld, letterSpacing: 0.6 }}>
            HELLO INTERVIEW HLD • #{hldToday.item.order}/{hldToday.totalCount}
          </Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: p.secondaryText }}>
            {hldToday.item.difficulty}
          </Text>
        </View>
        <Text selectable style={[styles.itemHeading, { color: p.text }]}>
          {hldToday.item.title}
        </Text>
        <Text style={{ fontSize: 12, color: p.secondaryText, lineHeight: 17 }}>
          {hldToday.item.summary}
        </Text>
        <View style={styles.btnRow}>
          <Pressable
            onPress={() => openExternalUrl(hldToday.item.primaryUrl)}
            style={[styles.primaryBtn, { backgroundColor: p.hld, flex: 1 }]}
          >
            <Text style={styles.primaryBtnText}>Open Hello Interview</Text>
            <AppIcon sf="arrow.up.right" md="open-in-new" size={14} color="#FFFFFF" />
          </Pressable>
          <Pressable
            onPress={() =>
              setHLDStatus(hldToday.item.id, hldToday.isCompleted ? 'todo' : 'done', selectedDate)
            }
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: hldToday.isCompleted ? p.success : p.subtle,
                borderColor: hldToday.isCompleted ? p.success : p.border,
              },
            ]}
          >
            <AppIcon
              sf="checkmark.circle.fill"
              md="check-circle"
              size={15}
              color={hldToday.isCompleted ? '#FFFFFF' : p.text}
            />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: hldToday.isCompleted ? '#FFFFFF' : p.text,
              }}
            >
              {hldToday.isCompleted ? 'Done' : 'Mark'}
            </Text>
          </Pressable>
          <Pressable
            onPress={swapNextHLD}
            style={[styles.squareBtn, { backgroundColor: p.subtle, borderColor: p.border }]}
          >
            <AppIcon sf="arrow.triangle.2.circlepath" md="refresh" size={16} color={p.secondaryText} />
          </Pressable>
        </View>
      </View>

      {/* PERSONAL DAILY TO-DOS + BODY METRICS */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: p.text }]}>Personal Daily To-Dos</Text>
          <Text style={[styles.monoNum, { fontSize: 12, color: p.mutedText }]}>
            {log.customTodos.filter((t) => t.done).length}/{log.customTodos.length}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={todoText}
            onChangeText={setTodoText}
            onSubmitEditing={handleAddTodo}
            returnKeyType="done"
            placeholder="Add a daily task (e.g. Boil 20g soya)..."
            placeholderTextColor={p.mutedText}
            style={[
              styles.input,
              { flex: 1, backgroundColor: p.subtle, borderColor: p.border, color: p.text },
            ]}
          />
          <Pressable
            onPress={handleAddTodo}
            style={[styles.primaryBtn, { backgroundColor: p.brandDark, paddingHorizontal: 14 }]}
          >
            <AppIcon sf="plus" md="add" size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        {log.customTodos.length > 0 && (
          <View style={{ gap: 8 }}>
            {log.customTodos.map((todo) => (
              <View
                key={todo.id}
                style={[styles.todoRow, { backgroundColor: p.subtle, borderColor: p.border }]}
              >
                <Pressable
                  onPress={() => toggleCustomTodo(selectedDate, todo.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                >
                  <AppIcon
                    sf={todo.done ? 'checkmark.square.fill' : 'square'}
                    md={todo.done ? 'check-box' : 'check-box-outline-blank'}
                    size={20}
                    color={todo.done ? p.fitness : p.mutedText}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13.5,
                      color: todo.done ? p.mutedText : p.text,
                      textDecorationLine: todo.done ? 'line-through' : 'none',
                    }}
                  >
                    {todo.text}
                  </Text>
                </Pressable>
                <Pressable onPress={() => deleteCustomTodo(selectedDate, todo.id)} hitSlop={8}>
                  <AppIcon sf="trash" md="delete-outline" size={18} color={p.mutedText} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* Morning Weight & Waist */}
        <View style={{ flexDirection: 'row', gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: p.border }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: p.secondaryText, marginBottom: 4 }}>
              Morning Weight (kg)
            </Text>
            <TextInput
              keyboardType="decimal-pad"
              value={log.morningWeightKg}
              onChangeText={(val) => updateBodyMetrics(selectedDate, { morningWeightKg: val })}
              placeholder="e.g. 71.5"
              placeholderTextColor={p.mutedText}
              style={[styles.input, styles.monoNum, { backgroundColor: p.subtle, borderColor: p.border, color: p.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: p.secondaryText, marginBottom: 4 }}>
              Morning Waist (in)
            </Text>
            <TextInput
              keyboardType="decimal-pad"
              value={log.morningWaistIn}
              onChangeText={(val) => updateBodyMetrics(selectedDate, { morningWaistIn: val })}
              placeholder="e.g. 31.5"
              placeholderTextColor={p.mutedText}
              style={[styles.input, styles.monoNum, { backgroundColor: p.subtle, borderColor: p.border, color: p.text }]}
            />
          </View>
        </View>
      </View>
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
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 2,
  },
  iconBtn: {
    padding: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 4,
  },
  monoNum: {
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  microChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  iconHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  waterTrack: {
    height: 18,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  waterFill: {
    height: '100%',
    borderRadius: 10,
  },
  fourBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  waterBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: 1,
    gap: 2,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  linkStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  twoColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mealBtn: {
    width: '48.5%',
    padding: 10,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 4,
    marginLeft: 4,
  },
  itemHeading: {
    fontSize: 16.5,
    fontWeight: '700',
    lineHeight: 22,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  squareBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
});
