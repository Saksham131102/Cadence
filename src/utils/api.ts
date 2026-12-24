import {
  DailyLog,
  GymNutritionConfig,
  HLDProgress,
  ItemProgress,
  PlannerState,
} from '../types/planner';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar: string;
}

export interface AuthStatusResponse {
  authenticated: boolean;
  user: AuthUser | null;
  dbConnected: boolean;
  dbError?: string | null;
  oauthConfigured: boolean;
  redirectUri: string;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse | null> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    return (await res.json()) as AuthStatusResponse;
  } catch {
    return null;
  }
}

export async function logoutSession(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  });
}

export async function fetchCloudState(): Promise<{
  state: PlannerState;
  hasCloudData: boolean;
} | null> {
  const res = await fetch('/api/planner/state', { credentials: 'include' });
  if (!res.ok) return null;
  return (await res.json()) as { state: PlannerState; hasCloudData: boolean };
}

export async function saveDailyLogToCloud(dateKey: string, log: DailyLog): Promise<boolean> {
  const res = await fetch(`/api/planner/daily/${encodeURIComponent(dateKey)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(log),
  });
  return res.ok;
}

export async function saveProgressToCloud(
  track: 'dsa' | 'lld' | 'hld',
  itemKey: string | number,
  progress: ItemProgress | HLDProgress
): Promise<boolean> {
  const res = await fetch(
    `/api/planner/progress/${track}/${encodeURIComponent(String(itemKey))}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(progress),
    }
  );
  return res.ok;
}

export async function saveFitnessToCloud(fitness: GymNutritionConfig): Promise<boolean> {
  const res = await fetch('/api/planner/fitness', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(fitness),
  });
  return res.ok;
}

export async function saveSettingsToCloud(
  patch: Partial<
    Pick<
      PlannerState,
      'startDate' | 'waterTargetMl' | 'proteinMinGrams' | 'proteinTargetGrams' | 'theme'
    >
  >
): Promise<boolean> {
  const res = await fetch('/api/planner/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(patch),
  });
  return res.ok;
}

export async function importStateToCloud(state: PlannerState): Promise<boolean> {
  const res = await fetch('/api/planner/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(state),
  });
  return res.ok;
}
