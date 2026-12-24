import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CustomTodo,
  DailyLog,
  GymNutritionConfig,
  HLDProgress,
  ItemProgress,
  PlannerState,
} from '../types/planner';
import { DEFAULT_FITNESS_CONFIG } from '../data/fitnessPlan';
import { createEmptyDailyLog, getTodayKey } from '../utils/dateAndPacing';
import {
  AuthUser,
  fetchAuthStatus,
  fetchCloudState,
  importStateToCloud,
  logoutSession,
  saveDailyLogToCloud,
  saveFitnessToCloud,
  saveProgressToCloud,
  saveSettingsToCloud,
} from '../utils/api';

const STORAGE_KEY = 'cadence_mastery_planner_v1';

export type SyncStatus = 'local' | 'loading' | 'saving' | 'synced' | 'error';

export interface AuthState {
  loading: boolean;
  authenticated: boolean;
  user: AuthUser | null;
  dbConnected: boolean;
  dbError: string | null;
  oauthConfigured: boolean;
  redirectUri: string;
  authError: string | null;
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

function hasMeaningfulLocalData(s: PlannerState): boolean {
  const hasLogs = Object.values(s.dailyLogs).some(
    (l) =>
      l.waterMl > 0 ||
      l.workoutCompleted ||
      Object.values(l.checkedMeals).some(Boolean) ||
      l.customTodos.length > 0 ||
      Boolean(l.dailyNote?.trim())
  );
  const hasProgress =
    Object.keys(s.dsaProgress).length > 0 ||
    Object.keys(s.lldProgress).length > 0 ||
    Object.keys(s.hldProgress).length > 0;
  return hasLogs || hasProgress;
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured: 'Google OAuth credentials are not configured in .env yet.',
  db_not_connected: 'MongoDB Atlas is not connected yet. Check MONGODB_URI in .env.',
  invalid_oauth_state: 'OAuth security check failed. Please try signing in again.',
  token_exchange_failed: 'Google token exchange failed. Verify Client ID, Secret & Redirect URI.',
  profile_fetch_failed: 'Could not read your Google profile. Please try again.',
  access_denied: 'Google sign-in was cancelled.',
  oauth_callback_failed: 'Something went wrong during Google sign-in. Please retry.',
};

export function usePlannerState() {
  const [state, setState] = useState<PlannerState>(() => loadLocalState());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [canMigrateLocal, setCanMigrateLocal] = useState(false);

  const [auth, setAuth] = useState<AuthState>({
    loading: true,
    authenticated: false,
    user: null,
    dbConnected: false,
    dbError: null,
    oauthConfigured: false,
    redirectUri: 'http://localhost:5173/api/auth/google/callback',
    authError: null,
  });

  const isAuthenticatedRef = useRef(false);
  const debounceTimersRef = useRef<Map<string, number>>(new Map());
  const pendingWritesRef = useRef(0);

  // Schedule debounced cloud write per logical key so rapid edits never flood MongoDB
  const scheduleCloudWrite = useCallback((writeKey: string, task: () => Promise<boolean>, delayMs = 300) => {
    if (!isAuthenticatedRef.current) return;
    const prevTimer = debounceTimersRef.current.get(writeKey);
    if (prevTimer) window.clearTimeout(prevTimer);

    setSyncStatus('saving');
    const timerId = window.setTimeout(async () => {
      debounceTimersRef.current.delete(writeKey);
      pendingWritesRef.current += 1;
      try {
        const ok = await task();
        pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
        if (!ok) {
          setSyncStatus('error');
        } else if (pendingWritesRef.current === 0) {
          setSyncStatus('synced');
        }
      } catch {
        pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
        setSyncStatus('error');
      }
    }, delayMs);

    debounceTimersRef.current.set(writeKey, timerId);
  }, []);

  // Check OAuth URL error params & hydrate auth + MongoDB state on mount
  useEffect(() => {
    let cancelled = false;

    const urlParams = new URLSearchParams(window.location.search);
    const rawError = urlParams.get('auth_error');
    if (rawError) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    const friendlyError = rawError
      ? AUTH_ERROR_MESSAGES[rawError] || `Sign-in failed (${rawError}).`
      : null;

    async function initAuthAndCloud() {
      const status = await fetchAuthStatus();
      if (cancelled) return;

      if (!status) {
        setAuth((prev) => ({
          ...prev,
          loading: false,
          authError: friendlyError,
        }));
        setSyncStatus('local');
        return;
      }

      isAuthenticatedRef.current = status.authenticated;
      setAuth({
        loading: false,
        authenticated: status.authenticated,
        user: status.user,
        dbConnected: status.dbConnected,
        dbError: status.dbError ?? null,
        oauthConfigured: status.oauthConfigured,
        redirectUri: status.redirectUri,
        authError: friendlyError,
      });

      if (status.authenticated) {
        setSyncStatus('loading');
        const cloud = await fetchCloudState();
        if (cancelled) return;
        if (cloud) {
          const localSnapshot = loadLocalState();
          if (!cloud.hasCloudData && hasMeaningfulLocalData(localSnapshot)) {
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
    }

    initAuthAndCloud();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist to localStorage only when in guest/local mode (keeps local cache clean & separate)
  useEffect(() => {
    if (auth.authenticated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, auth.authenticated]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  const clearAuthError = useCallback(() => {
    setAuth((prev) => ({ ...prev, authError: null }));
  }, []);

  const migrateLocalToCloud = useCallback(async () => {
    if (!isAuthenticatedRef.current) return;
    const localSnapshot = loadLocalState();
    setSyncStatus('saving');
    const ok = await importStateToCloud(localSnapshot);
    if (ok) {
      setState(localSnapshot);
      setCanMigrateLocal(false);
      setSyncStatus('synced');
    } else {
      setSyncStatus('error');
    }
  }, []);

  const dismissMigration = useCallback(() => {
    setCanMigrateLocal(false);
  }, []);

  const logout = useCallback(async () => {
    await logoutSession();
    isAuthenticatedRef.current = false;
    setCanMigrateLocal(false);
    setAuth((prev) => ({
      ...prev,
      authenticated: false,
      user: null,
    }));
    setState(loadLocalState());
    setSyncStatus('local');
  }, []);

  const updateDailyLog = useCallback(
    (dateKey: string, updater: (prev: DailyLog) => DailyLog, debounceMs = 250) => {
      setState((prev) => {
        const existing = prev.dailyLogs[dateKey] ?? createEmptyDailyLog(dateKey);
        const updated = updater(existing);
        scheduleCloudWrite(`daily:${dateKey}`, () => saveDailyLogToCloud(dateKey, updated), debounceMs);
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
      const nowTime = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
      updateDailyLog(dateKey, (log) => {
        const nextMl = Math.max(0, log.waterMl + deltaMl);
        const nextEntries =
          deltaMl > 0
            ? [
                { id: `${Date.now()}-${Math.random()}`, time: nowTime, amountMl: deltaMl },
                ...log.waterEntries,
              ].slice(0, 20)
            : log.waterEntries.slice(1);
        return {
          ...log,
          waterMl: nextMl,
          waterEntries: nextEntries,
        };
      });
    },
    [updateDailyLog]
  );

  const setWaterExact = useCallback(
    (dateKey: string, ml: number) => {
      updateDailyLog(dateKey, (log) => ({
        ...log,
        waterMl: Math.max(0, ml),
      }));
    },
    [updateDailyLog]
  );

  const toggleMealItem = useCallback(
    (dateKey: string, foodId: string) => {
      updateDailyLog(dateKey, (log) => ({
        ...log,
        checkedMeals: {
          ...log.checkedMeals,
          [foodId]: !log.checkedMeals[foodId],
        },
      }));
    },
    [updateDailyLog]
  );

  const toggleMealSlotAll = useCallback(
    (dateKey: string, foodIds: string[], checked: boolean) => {
      updateDailyLog(dateKey, (log) => {
        const nextMeals = { ...log.checkedMeals };
        for (const id of foodIds) nextMeals[id] = checked;
        return { ...log, checkedMeals: nextMeals };
      });
    },
    [updateDailyLog]
  );

  const setOfficeDayOverride = useCallback(
    (dateKey: string, value: boolean | undefined) => {
      updateDailyLog(dateKey, (log) => ({
        ...log,
        isOfficeDayOverride: value,
      }));
    },
    [updateDailyLog]
  );

  const updateBodyMetrics = useCallback(
    (
      dateKey: string,
      patch: Partial<
        Pick<
          DailyLog,
          'morningWeightKg' | 'morningWaistIn' | 'extraProteinGrams' | 'extraCalories' | 'dailyNote'
        >
      >
    ) => {
      updateDailyLog(dateKey, (log) => ({ ...log, ...patch }), 500);
    },
    [updateDailyLog]
  );

  const toggleWorkoutCompleted = useCallback(
    (dateKey: string, forceValue?: boolean) => {
      updateDailyLog(dateKey, (log) => ({
        ...log,
        workoutCompleted: forceValue !== undefined ? forceValue : !log.workoutCompleted,
      }));
    },
    [updateDailyLog]
  );

  const toggleExerciseSet = useCallback(
    (dateKey: string, exerciseId: string, setIndex: number, totalSets: number) => {
      updateDailyLog(dateKey, (log) => {
        const prevArr =
          log.exerciseSetsCompleted[exerciseId] ?? Array.from({ length: totalSets }, () => false);
        const nextArr = Array.from({ length: totalSets }, (_, idx) =>
          idx === setIndex ? !prevArr[idx] : Boolean(prevArr[idx])
        );
        return {
          ...log,
          exerciseSetsCompleted: {
            ...log.exerciseSetsCompleted,
            [exerciseId]: nextArr,
          },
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
        scheduleCloudWrite('fitness', () => saveFitnessToCloud(nextFitness), 500);

        const nextLogs = { ...prev.dailyLogs };
        if (dateKey) {
          const existing = nextLogs[dateKey] ?? createEmptyDailyLog(dateKey);
          const updatedLog: DailyLog = {
            ...existing,
            exerciseTodayLog: {
              ...existing.exerciseTodayLog,
              [exerciseId]: value,
            },
          };
          nextLogs[dateKey] = updatedLog;
          scheduleCloudWrite(`daily:${dateKey}`, () => saveDailyLogToCloud(dateKey, updatedLog), 500);
        }
        return {
          ...prev,
          fitness: nextFitness,
          dailyLogs: nextLogs,
        };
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
        scheduleCloudWrite('fitness', () => saveFitnessToCloud(nextFitness), 300);
        return { ...prev, fitness: nextFitness };
      });
    },
    [scheduleCloudWrite]
  );

  const replaceFitnessConfig = useCallback(
    (newConfig: GymNutritionConfig) => {
      setState((prev) => ({
        ...prev,
        fitness: newConfig,
      }));
      scheduleCloudWrite('fitness', () => saveFitnessToCloud(newConfig), 150);
    },
    [scheduleCloudWrite]
  );

  const addCustomTodo = useCallback(
    (dateKey: string, text: string, category: CustomTodo['category'] = 'General') => {
      const trimmed = text.trim();
      if (!trimmed) return;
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
        scheduleCloudWrite(`dsa:${problemId}`, () => saveProgressToCloud('dsa', problemId, nextProg), 150);
        return {
          ...prev,
          dsaProgress: {
            ...prev.dsaProgress,
            [problemId]: nextProg,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const updateDSANotes = useCallback(
    (problemId: number, notes: string) => {
      setState((prev) => {
        const nextProg: ItemProgress = {
          ...(prev.dsaProgress[problemId] ?? { status: 'todo' }),
          notes,
        };
        scheduleCloudWrite(`dsa:${problemId}`, () => saveProgressToCloud('dsa', problemId, nextProg), 500);
        return {
          ...prev,
          dsaProgress: {
            ...prev.dsaProgress,
            [problemId]: nextProg,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const setDailyOverride = useCallback(
    (dateKey: string, kind: 'dsa' | 'lld' | 'hld', id: number | string | undefined) => {
      updateDailyLog(dateKey, (log) => {
        if (kind === 'dsa') return { ...log, dsaOverrideId: id as number | undefined };
        if (kind === 'lld') return { ...log, lldOverrideId: id as string | undefined };
        return { ...log, hldOverrideId: id as string | undefined };
      });
    },
    [updateDailyLog]
  );

  const setLLDStatus = useCallback(
    (itemId: string, status: ItemProgress['status'], dateKey?: string) => {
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
        scheduleCloudWrite(`lld:${itemId}`, () => saveProgressToCloud('lld', itemId, nextProg), 150);
        return {
          ...prev,
          lldProgress: {
            ...prev.lldProgress,
            [itemId]: nextProg,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const updateLLDNotes = useCallback(
    (itemId: string, notes: string) => {
      setState((prev) => {
        const nextProg: ItemProgress = {
          ...(prev.lldProgress[itemId] ?? { status: 'todo' }),
          notes,
        };
        scheduleCloudWrite(`lld:${itemId}`, () => saveProgressToCloud('lld', itemId, nextProg), 500);
        return {
          ...prev,
          lldProgress: {
            ...prev.lldProgress,
            [itemId]: nextProg,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const setHLDStatus = useCallback(
    (itemId: string, status: HLDProgress['status'], dateKey?: string) => {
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
        scheduleCloudWrite(`hld:${itemId}`, () => saveProgressToCloud('hld', itemId, nextProg), 150);
        return {
          ...prev,
          hldProgress: {
            ...prev.hldProgress,
            [itemId]: nextProg,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const updateHLDDetails = useCallback(
    (itemId: string, patch: Partial<Pick<HLDProgress, 'notes' | 'checklist'>>) => {
      setState((prev) => {
        const nextProg: HLDProgress = {
          ...(prev.hldProgress[itemId] ?? { status: 'todo' }),
          ...patch,
        };
        scheduleCloudWrite(`hld:${itemId}`, () => saveProgressToCloud('hld', itemId, nextProg), 400);
        return {
          ...prev,
          hldProgress: {
            ...prev.hldProgress,
            [itemId]: nextProg,
          },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const updateSettings = useCallback(
    (
      patch: Partial<
        Pick<
          PlannerState,
          'startDate' | 'waterTargetMl' | 'proteinMinGrams' | 'proteinTargetGrams' | 'theme'
        >
      >
    ) => {
      setState((prev) => ({ ...prev, ...patch }));
      scheduleCloudWrite('settings', () => saveSettingsToCloud(patch), 300);
    },
    [scheduleCloudWrite]
  );

  const exportJSONBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-planner-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importJSONBackup = useCallback(async (file: File): Promise<boolean> => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PlannerState;
      if (!parsed || typeof parsed !== 'object' || !parsed.fitness) return false;
      const merged: PlannerState = {
        ...createInitialState(),
        ...parsed,
      };
      setState(merged);
      if (isAuthenticatedRef.current) {
        setSyncStatus('saving');
        const ok = await importStateToCloud(merged);
        setSyncStatus(ok ? 'synced' : 'error');
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    state,
    auth,
    syncStatus,
    canMigrateLocal,
    clearAuthError,
    migrateLocalToCloud,
    dismissMigration,
    logout,
    addWater,
    setWaterExact,
    toggleMealItem,
    toggleMealSlotAll,
    setOfficeDayOverride,
    updateBodyMetrics,
    toggleWorkoutCompleted,
    toggleExerciseSet,
    updateOverloadLog,
    setCurrentGymWeek,
    replaceFitnessConfig,
    addCustomTodo,
    toggleCustomTodo,
    deleteCustomTodo,
    setDSAStatus,
    updateDSANotes,
    setDailyOverride,
    setLLDStatus,
    updateLLDNotes,
    setHLDStatus,
    updateHLDDetails,
    updateSettings,
    exportJSONBackup,
    importJSONBackup,
  };
}

export type PlannerActions = ReturnType<typeof usePlannerState>;
