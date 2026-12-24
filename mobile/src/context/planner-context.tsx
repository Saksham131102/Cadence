import 'expo-sqlite/localStorage/install';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import React, { createContext, use, useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_FITNESS_CONFIG } from '@/data/fitnessPlan';
import type {
  CustomTodo,
  DailyLog,
  GymNutritionConfig,
  HLDProgress,
  ItemProgress,
  PlannerState,
} from '@/types/planner';
import { createEmptyDailyLog, getTodayKey } from '@/utils/dateAndPacing';
import {
  type AuthUser,
  consumeAuthRedirectUrl,
  deleteCloudAccount,
  fetchCloudPlannerState,
  fetchMobileAuthStatus,
  importStateCloud,
  performGoogleSignIn,
  saveDailyLogCloud,
  saveFitnessCloud,
  saveProgressCloud,
  saveSettingsCloud,
  setStoredToken,
} from '@/utils/mobile-api';
import { type ReminderSettings, syncLocalReminders } from '@/utils/reminders';

const STORAGE_KEY = 'cadence_mobile_planner_v1';
const REMINDERS_KEY = 'cadence_mobile_reminders_v1';

export type SyncStatus = 'local' | 'loading' | 'saving' | 'synced' | 'error';

export interface MobileAuthState {
  loading: boolean;
  authenticated: boolean;
  user: AuthUser | null;
  dbConnected: boolean;
  oauthConfigured: boolean;
}

function createInitialState(): PlannerState {
  return {
    version: 1,
    startDate: getTodayKey(),
    waterTargetMl: 3000,
    proteinMinGrams: 70,
    proteinTargetGrams: 90,
    theme: 'light',
    fitness: DEFAULT_FITNESS_CONFIG,
    dsaProgress: {},
    lldProgress: {},
    hldProgress: {},
    dailyLogs: {},
  };
}

function loadLocalState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    const initial = createInitialState();
    return {
      ...initial,
      ...parsed,
      fitness: {
        ...initial.fitness,
        ...(parsed.fitness ?? {}),
      },
      dsaProgress: parsed.dsaProgress ?? {},
      lldProgress: parsed.lldProgress ?? {},
      hldProgress: parsed.hldProgress ?? {},
      dailyLogs: parsed.dailyLogs ?? {},
    };
  } catch {
    return createInitialState();
  }
}

function loadReminders(): ReminderSettings {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (!raw) return { waterReminders: false, gymReminders: false };
    return JSON.parse(raw) as ReminderSettings;
  } catch {
    return { waterReminders: false, gymReminders: false };
  }
}

function hasLocalData(s: PlannerState): boolean {
  const hasLogs = Object.values(s.dailyLogs).some(
    (l) =>
      l.waterMl > 0 ||
      l.workoutCompleted ||
      Object.values(l.checkedMeals).some(Boolean) ||
      l.customTodos.length > 0
  );
  return (
    hasLogs ||
    Object.keys(s.dsaProgress).length > 0 ||
    Object.keys(s.lldProgress).length > 0 ||
    Object.keys(s.hldProgress).length > 0
  );
}

function triggerHaptic(type: 'light' | 'success' = 'light') {
  if (process.env.EXPO_OS === 'web') return;
  if (type === 'success') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } else {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
}

function usePlannerStoreValue() {
  const [state, setState] = useState<PlannerState>(() => loadLocalState());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [canMigrateLocal, setCanMigrateLocal] = useState(false);
  const [reminders, setReminders] = useState<ReminderSettings>(() => loadReminders());
  const [auth, setAuth] = useState<MobileAuthState>({
    loading: true,
    authenticated: false,
    user: null,
    dbConnected: false,
    oauthConfigured: false,
  });

  const isAuthRef = useRef(false);
  const debounceRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pendingWritesRef = useRef(0);

  const scheduleCloudWrite = useCallback(
    (key: string, fn: () => Promise<boolean>, delayMs = 300) => {
      if (!isAuthRef.current) return;
      const prev = debounceRef.current.get(key);
      if (prev) clearTimeout(prev);

      setSyncStatus('saving');
      const id = setTimeout(async () => {
        debounceRef.current.delete(key);
        pendingWritesRef.current += 1;
        try {
          const ok = await fn();
          pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
          if (!ok) setSyncStatus('error');
          else if (pendingWritesRef.current === 0) setSyncStatus('synced');
        } catch {
          pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
          setSyncStatus('error');
        }
      }, delayMs);
      debounceRef.current.set(key, id);
    },
    []
  );

  const hydrateFromCloud = useCallback(async () => {
    const status = await fetchMobileAuthStatus();
    if (!status) {
      setAuth((p) => ({ ...p, loading: false }));
      setSyncStatus(isAuthRef.current ? 'error' : 'local');
      return;
    }

    isAuthRef.current = status.authenticated;
    setAuth({
      loading: false,
      authenticated: status.authenticated,
      user: status.user,
      dbConnected: status.dbConnected,
      oauthConfigured: status.oauthConfigured,
    });

    if (status.authenticated) {
      setSyncStatus('loading');
      const cloud = await fetchCloudPlannerState();
      if (cloud) {
        const localSnap = loadLocalState();
        if (!cloud.hasCloudData && hasLocalData(localSnap)) {
          setCanMigrateLocal(true);
        }
        setState(cloud.state);
        setSyncStatus('synced');
      } else {
        setSyncStatus('error');
      }
    } else {
      setSyncStatus('local');
    }
  }, []);

  useEffect(() => {
    hydrateFromCloud();
  }, [hydrateFromCloud]);

  // Capture OAuth token if Android delivers the deep link via OS Intent outside openAuthSessionAsync
  useEffect(() => {
    const handleIncomingUrl = async (url: string | null) => {
      if (!url || !url.includes('token=')) return;
      const res = await consumeAuthRedirectUrl(url);
      if (res.ok) {
        await hydrateFromCloud();
        triggerHaptic('success');
      }
    };

    Linking.getInitialURL().then(handleIncomingUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (event) => {
      handleIncomingUrl(event.url);
    });
    return () => sub.remove();
  }, [hydrateFromCloud]);

  // Save offline state locally whenever in guest mode
  useEffect(() => {
    if (auth.authenticated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state, auth.authenticated]);

  const signInWithGoogle = useCallback(async () => {
    const res = await performGoogleSignIn();
    if (res.ok) {
      await hydrateFromCloud();
      triggerHaptic('success');
    }
    return res;
  }, [hydrateFromCloud]);

  const signOut = useCallback(async () => {
    await setStoredToken(null);
    isAuthRef.current = false;
    setCanMigrateLocal(false);
    setAuth((prev) => ({ ...prev, authenticated: false, user: null }));
    setState(loadLocalState());
    setSyncStatus('local');
  }, []);

  const deleteAccount = useCallback(async () => {
    const ok = await deleteCloudAccount();
    if (ok) {
      isAuthRef.current = false;
      setCanMigrateLocal(false);
      setAuth((prev) => ({ ...prev, authenticated: false, user: null }));
      const fresh = createInitialState();
      setState(fresh);
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {}
      setSyncStatus('local');
    }
    return ok;
  }, []);

  const migrateLocalToCloud = useCallback(async () => {
    const localSnap = loadLocalState();
    setSyncStatus('saving');
    const ok = await importStateCloud(localSnap);
    if (ok) {
      setState(localSnap);
      setCanMigrateLocal(false);
      setSyncStatus('synced');
      triggerHaptic('success');
    } else {
      setSyncStatus('error');
    }
  }, []);

  const updateReminders = useCallback(async (next: ReminderSettings) => {
    setReminders(next);
    try {
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(next));
    } catch {}
    return syncLocalReminders(next);
  }, []);

  const updateDailyLog = useCallback(
    (dateKey: string, updater: (prev: DailyLog) => DailyLog, delayMs = 250) => {
      setState((prev) => {
        const existing = prev.dailyLogs[dateKey] ?? createEmptyDailyLog(dateKey);
        const updated = updater(existing);
        scheduleCloudWrite(`daily:${dateKey}`, () => saveDailyLogCloud(dateKey, updated), delayMs);
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [dateKey]: updated,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const addWater = useCallback(
    (dateKey: string, deltaMl: number) => {
      triggerHaptic('light');
      const nowTime = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
      updateDailyLog(dateKey, (log) => {
        const nextMl = Math.max(0, log.waterMl + deltaMl);
        const nextEntries =
          deltaMl > 0
            ? [{ id: `${Date.now()}`, time: nowTime, amountMl: deltaMl }, ...log.waterEntries].slice(0, 20)
            : log.waterEntries.slice(1);
        return { ...log, waterMl: nextMl, waterEntries: nextEntries };
      });
    },
    [updateDailyLog]
  );

  const toggleMealItem = useCallback(
    (dateKey: string, foodId: string) => {
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => ({
        ...log,
        checkedMeals: { ...log.checkedMeals, [foodId]: !log.checkedMeals[foodId] },
      }));
    },
    [updateDailyLog]
  );

  const toggleMealSlotAll = useCallback(
    (dateKey: string, foodIds: string[], checked: boolean) => {
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => {
        const nextMeals = { ...log.checkedMeals };
        for (const id of foodIds) nextMeals[id] = checked;
        return { ...log, checkedMeals: nextMeals };
      });
    },
    [updateDailyLog]
  );

  const setOfficeDayOverride = useCallback(
    (dateKey: string, val: boolean) => {
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => ({ ...log, isOfficeDayOverride: val }));
    },
    [updateDailyLog]
  );

  const updateBodyMetrics = useCallback(
    (
      dateKey: string,
      patch: Partial<Pick<DailyLog, 'morningWeightKg' | 'morningWaistIn' | 'extraProteinGrams' | 'extraCalories' | 'dailyNote'>>
    ) => {
      updateDailyLog(dateKey, (log) => ({ ...log, ...patch }), 500);
    },
    [updateDailyLog]
  );

  const toggleWorkoutCompleted = useCallback(
    (dateKey: string) => {
      triggerHaptic('success');
      updateDailyLog(dateKey, (log) => ({ ...log, workoutCompleted: !log.workoutCompleted }));
    },
    [updateDailyLog]
  );

  const toggleExerciseSet = useCallback(
    (dateKey: string, exerciseId: string, setIndex: number, totalSets: number) => {
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => {
        const prevArr =
          log.exerciseSetsCompleted[exerciseId] ?? Array.from({ length: totalSets }, () => false);
        const nextArr = Array.from({ length: totalSets }, (_, idx) =>
          idx === setIndex ? !prevArr[idx] : Boolean(prevArr[idx])
        );
        return {
          ...log,
          exerciseSetsCompleted: { ...log.exerciseSetsCompleted, [exerciseId]: nextArr },
        };
      });
    },
    [updateDailyLog]
  );

  const updateOverloadLog = useCallback(
    (exerciseId: string, weekNumber: number, value: string, dateKey?: string) => {
      setState((prev) => {
        const nextFitness: GymNutritionConfig = {
          ...prev.fitness,
          progressiveOverload: {
            ...prev.fitness.progressiveOverload,
            [exerciseId]: {
              ...(prev.fitness.progressiveOverload[exerciseId] ?? {}),
              [weekNumber]: value,
            },
          },
        };
        scheduleCloudWrite('fitness', () => saveFitnessCloud(nextFitness), 500);
        const nextLogs = { ...prev.dailyLogs };
        if (dateKey) {
          const existing = nextLogs[dateKey] ?? createEmptyDailyLog(dateKey);
          const updated: DailyLog = {
            ...existing,
            exerciseTodayLog: { ...existing.exerciseTodayLog, [exerciseId]: value },
          };
          nextLogs[dateKey] = updated;
          scheduleCloudWrite(`daily:${dateKey}`, () => saveDailyLogCloud(dateKey, updated), 500);
        }
        return { ...prev, fitness: nextFitness, dailyLogs: nextLogs };
      });
    },
    [scheduleCloudWrite]
  );

  const setCurrentGymWeek = useCallback(
    (weekNum: number) => {
      setState((prev) => {
        const nextFitness: GymNutritionConfig = {
          ...prev.fitness,
          currentWeekNumber: Math.max(1, Math.min(26, weekNum)),
        };
        scheduleCloudWrite('fitness', () => saveFitnessCloud(nextFitness), 300);
        return { ...prev, fitness: nextFitness };
      });
    },
    [scheduleCloudWrite]
  );

  const addCustomTodo = useCallback(
    (dateKey: string, text: string, category: CustomTodo['category'] = 'General') => {
      const trimmed = text.trim();
      if (!trimmed) return;
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => ({
        ...log,
        customTodos: [
          ...log.customTodos,
          { id: `todo-${Date.now()}-${Math.random()}`, text: trimmed, done: false, category },
        ],
      }));
    },
    [updateDailyLog]
  );

  const toggleCustomTodo = useCallback(
    (dateKey: string, todoId: string) => {
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => ({
        ...log,
        customTodos: log.customTodos.map((t) => (t.id === todoId ? { ...t, done: !t.done } : t)),
      }));
    },
    [updateDailyLog]
  );

  const deleteCustomTodo = useCallback(
    (dateKey: string, todoId: string) => {
      updateDailyLog(dateKey, (log) => ({
        ...log,
        customTodos: log.customTodos.filter((t) => t.id !== todoId),
      }));
    },
    [updateDailyLog]
  );

  const setDSAStatus = useCallback(
    (problemId: number, status: ItemProgress['status'], dateKey?: string) => {
      triggerHaptic(status === 'done' ? 'success' : 'light');
      setState((prev) => {
        const existing = prev.dsaProgress[problemId] ?? { status: 'todo' };
        const nextProg: ItemProgress = {
          ...existing,
          status,
          completedAt:
            status === 'done'
              ? dateKey ?? getTodayKey()
              : status === 'todo'
              ? undefined
              : existing.completedAt,
        };
        scheduleCloudWrite(`dsa:${problemId}`, () => saveProgressCloud('dsa', problemId, nextProg), 150);
        return { ...prev, dsaProgress: { ...prev.dsaProgress, [problemId]: nextProg } };
      });
    },
    [scheduleCloudWrite]
  );

  const setLLDStatus = useCallback(
    (itemId: string, status: ItemProgress['status'], dateKey?: string) => {
      triggerHaptic(status === 'done' ? 'success' : 'light');
      setState((prev) => {
        const existing = prev.lldProgress[itemId] ?? { status: 'todo' };
        const nextProg: ItemProgress = {
          ...existing,
          status,
          completedAt:
            status === 'done'
              ? dateKey ?? getTodayKey()
              : status === 'todo'
              ? undefined
              : existing.completedAt,
        };
        scheduleCloudWrite(`lld:${itemId}`, () => saveProgressCloud('lld', itemId, nextProg), 150);
        return { ...prev, lldProgress: { ...prev.lldProgress, [itemId]: nextProg } };
      });
    },
    [scheduleCloudWrite]
  );

  const setHLDStatus = useCallback(
    (itemId: string, status: HLDProgress['status'], dateKey?: string) => {
      triggerHaptic(status === 'done' ? 'success' : 'light');
      setState((prev) => {
        const existing = prev.hldProgress[itemId] ?? { status: 'todo' };
        const nextProg: HLDProgress = {
          ...existing,
          status,
          completedAt:
            status === 'done'
              ? dateKey ?? getTodayKey()
              : status === 'todo'
              ? undefined
              : existing.completedAt,
        };
        scheduleCloudWrite(`hld:${itemId}`, () => saveProgressCloud('hld', itemId, nextProg), 150);
        return { ...prev, hldProgress: { ...prev.hldProgress, [itemId]: nextProg } };
      });
    },
    [scheduleCloudWrite]
  );

  const toggleHLDDrillStep = useCallback(
    (itemId: string, stepIdx: number) => {
      triggerHaptic('light');
      setState((prev) => {
        const existing = prev.hldProgress[itemId] ?? { status: 'todo' };
        const curr = existing.checklist ?? [false, false, false, false];
        const nextChecklist: [boolean, boolean, boolean, boolean] = [
          curr[0],
          curr[1],
          curr[2],
          curr[3],
        ];
        nextChecklist[stepIdx] = !nextChecklist[stepIdx];
        const nextProg: HLDProgress = { ...existing, checklist: nextChecklist };
        scheduleCloudWrite(`hld:${itemId}`, () => saveProgressCloud('hld', itemId, nextProg), 300);
        return { ...prev, hldProgress: { ...prev.hldProgress, [itemId]: nextProg } };
      });
    },
    [scheduleCloudWrite]
  );

  const setDailyOverride = useCallback(
    (dateKey: string, kind: 'dsa' | 'lld' | 'hld', id: number | string | undefined) => {
      triggerHaptic('light');
      updateDailyLog(dateKey, (log) => {
        if (kind === 'dsa') return { ...log, dsaOverrideId: id as number | undefined };
        if (kind === 'lld') return { ...log, lldOverrideId: id as string | undefined };
        return { ...log, hldOverrideId: id as string | undefined };
      });
    },
    [updateDailyLog]
  );

  const updateSettings = useCallback(
    (
      patch: Partial<
        Pick<PlannerState, 'startDate' | 'waterTargetMl' | 'proteinMinGrams' | 'proteinTargetGrams'>
      >
    ) => {
      setState((prev) => ({ ...prev, ...patch }));
      scheduleCloudWrite('settings', () => saveSettingsCloud(patch), 350);
    },
    [scheduleCloudWrite]
  );

  return {
    state,
    selectedDate,
    setSelectedDate,
    auth,
    syncStatus,
    canMigrateLocal,
    reminders,
    hydrateFromCloud,
    signInWithGoogle,
    signOut,
    deleteAccount,
    migrateLocalToCloud,
    dismissMigration: () => setCanMigrateLocal(false),
    updateReminders,
    addWater,
    toggleMealItem,
    toggleMealSlotAll,
    setOfficeDayOverride,
    updateBodyMetrics,
    toggleWorkoutCompleted,
    toggleExerciseSet,
    updateOverloadLog,
    setCurrentGymWeek,
    addCustomTodo,
    toggleCustomTodo,
    deleteCustomTodo,
    setDSAStatus,
    setLLDStatus,
    setHLDStatus,
    toggleHLDDrillStep,
    setDailyOverride,
    updateSettings,
  };
}

type PlannerContextValue = ReturnType<typeof usePlannerStoreValue>;

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const value = usePlannerStoreValue();
  return <PlannerContext value={value}>{children}</PlannerContext>;
}

export function usePlanner(): PlannerContextValue {
  const ctx = use(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
