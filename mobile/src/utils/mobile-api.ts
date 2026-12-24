import * as Linking from 'expo-linking';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import type {
  DailyLog,
  GymNutritionConfig,
  HLDProgress,
  ItemProgress,
  PlannerState,
} from '@/types/planner';

WebBrowser.maybeCompleteAuthSession();

export const API_BASE_URL = 'https://cadence-planner-teal.vercel.app';
export const PRIVACY_POLICY_URL = `${API_BASE_URL}/privacy`;

const TOKEN_STORE_KEY = 'cadence_auth_jwt_v1';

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
}

export async function getStoredToken(): Promise<string | null> {
  try {
    if (process.env.EXPO_OS === 'web') {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORE_KEY) : null;
    }
    return await SecureStore.getItemAsync(TOKEN_STORE_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string | null): Promise<void> {
  try {
    if (process.env.EXPO_OS === 'web') {
      if (typeof localStorage !== 'undefined') {
        if (token) localStorage.setItem(TOKEN_STORE_KEY, token);
        else localStorage.removeItem(TOKEN_STORE_KEY);
      }
      return;
    }
    if (token) {
      await SecureStore.setItemAsync(TOKEN_STORE_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_STORE_KEY);
    }
  } catch {
    // Ignore secure store errors on unsupported environments
  }
}

async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await getStoredToken();
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });
}

export async function fetchMobileAuthStatus(): Promise<AuthStatusResponse | null> {
  try {
    const res = await authFetch('/api/auth/me');
    if (!res.ok) return null;
    return (await res.json()) as AuthStatusResponse;
  } catch {
    return null;
  }
}

function generateRandomTicket(): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 48; i++) {
    out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}

async function pollMobileAuthTicket(ticket: string): Promise<string | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/auth/mobile-poll?ticket=${encodeURIComponent(ticket)}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { ready?: boolean; token?: string };
    if (data.ready && typeof data.token === 'string' && data.token.length > 10) {
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Launches system Chrome Custom Tab / ASWebAuthenticationSession for Google OAuth.
 * Uses BOTH:
 * 1) One-time secure ticket polling (works 100% reliably inside Expo Go on Android even when custom schemes aren't registered)
 * 2) Direct deep-link callback (instant handoff in standalone APK & Play Store builds)
 */
export async function performGoogleSignIn(): Promise<{ ok: boolean; error?: string }> {
  const ticket = generateRandomTicket();
  let claimedToken: string | null = null;
  let stopped = false;

  const pollTimer = setInterval(async () => {
    if (stopped || claimedToken) return;
    const token = await pollMobileAuthTicket(ticket);
    if (token) {
      claimedToken = token;
      await setStoredToken(token);
      WebBrowser.dismissBrowser().catch(() => {});
    }
  }, 1500);

  try {
    const returnUrl = Linking.createURL('/');
    const authUrl = `${API_BASE_URL}/api/auth/google?mobile_ticket=${encodeURIComponent(
      ticket
    )}&mobile_redirect=${encodeURIComponent(returnUrl)}`;

    const result = await WebBrowser.openAuthSessionAsync(authUrl, returnUrl);
    stopped = true;
    clearInterval(pollTimer);

    if (claimedToken) {
      return { ok: true };
    }

    if (result.type === 'success' && result.url) {
      const consumed = await consumeAuthRedirectUrl(result.url);
      if (consumed.ok) return consumed;
    }

    // User tapped ✕ after seeing "Signed in to Cadence!" — claim the one-time ticket right away!
    const finalPollToken = await pollMobileAuthTicket(ticket);
    if (finalPollToken) {
      await setStoredToken(finalPollToken);
      return { ok: true };
    }

    const existingToken = await getStoredToken();
    if (existingToken) {
      return { ok: true };
    }

    return { ok: false, error: 'Sign-in was cancelled.' };
  } catch (err) {
    stopped = true;
    clearInterval(pollTimer);
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to launch Google Sign-In.',
    };
  }
}

export async function consumeAuthRedirectUrl(
  url: string
): Promise<{ ok: boolean; error?: string }> {
  const parsed = Linking.parse(url);
  const rawToken = parsed.queryParams?.token;
  const rawError = parsed.queryParams?.auth_error;

  if (typeof rawError === 'string' && rawError) {
    return { ok: false, error: `Google sign-in failed (${rawError}).` };
  }
  if (typeof rawToken === 'string' && rawToken.length > 10) {
    await setStoredToken(rawToken);
    return { ok: true };
  }
  return { ok: false, error: 'No session token returned by server.' };
}

export async function fetchCloudPlannerState(): Promise<{
  state: PlannerState;
  hasCloudData: boolean;
} | null> {
  try {
    const res = await authFetch('/api/planner/state');
    if (!res.ok) return null;
    return (await res.json()) as { state: PlannerState; hasCloudData: boolean };
  } catch {
    return null;
  }
}

export async function saveDailyLogCloud(dateKey: string, log: DailyLog): Promise<boolean> {
  try {
    const res = await authFetch(`/api/planner/daily/${encodeURIComponent(dateKey)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(log),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveProgressCloud(
  track: 'dsa' | 'lld' | 'hld',
  itemKey: string | number,
  progress: ItemProgress | HLDProgress
): Promise<boolean> {
  try {
    const res = await authFetch(
      `/api/planner/progress/${track}/${encodeURIComponent(String(itemKey))}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(progress),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveFitnessCloud(fitness: GymNutritionConfig): Promise<boolean> {
  try {
    const res = await authFetch('/api/planner/fitness', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fitness),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveSettingsCloud(
  patch: Partial<
    Pick<
      PlannerState,
      'startDate' | 'waterTargetMl' | 'proteinMinGrams' | 'proteinTargetGrams' | 'theme'
    >
  >
): Promise<boolean> {
  try {
    const res = await authFetch('/api/planner/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function importStateCloud(state: PlannerState): Promise<boolean> {
  try {
    const res = await authFetch('/api/planner/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteCloudAccount(): Promise<boolean> {
  try {
    const res = await authFetch('/api/auth/account', { method: 'DELETE' });
    if (res.ok) {
      await setStoredToken(null);
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    await Linking.openURL(url);
  }
}
