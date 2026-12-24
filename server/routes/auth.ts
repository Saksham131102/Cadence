import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Request, Router, Response } from 'express';
import { Types } from 'mongoose';
import { getDbError, isDbConnected } from '../db.js';
import { UserModel } from '../models/User.js';
import { DailyLogModel } from '../models/DailyLog.js';
import { RoadmapProgressModel } from '../models/RoadmapProgress.js';
import { AuthTicketModel } from '../models/AuthTicket.js';
import {
  type AuthenticatedRequest,
  clearSessionCookie,
  isHttpsRequest,
  optionalAuth,
  requireAuth,
  setSessionCookie,
  signSessionToken,
} from '../middleware/auth.js';
import { DEFAULT_FITNESS_CONFIG } from '../../src/data/fitnessPlan.js';

const router = Router();
const OAUTH_STATE_COOKIE = 'cadence_oauth_state';
const TICKET_REGEX = /^[a-f0-9]{32,64}$/i;

function getStateSecret(): string {
  return process.env.JWT_SECRET?.trim() || 'cadence-dev-insecure-fallback-secret-change-in-env';
}

interface OAuthStateTokenPayload {
  nonce: string;
  mobileRedirect?: string;
  mobileTicket?: string;
}

function signOAuthState(payload: OAuthStateTokenPayload): string {
  return jwt.sign(payload, getStateSecret(), { expiresIn: '10m' });
}

function verifyOAuthState(token: string): OAuthStateTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getStateSecret()) as OAuthStateTokenPayload;
    if (decoded && typeof decoded.nonce === 'string') {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

function getAppUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedHost = req.headers['x-forwarded-host'];
  const host =
    (typeof forwardedHost === 'string' ? forwardedHost.split(',')[0].trim() : '') ||
    req.get('host') ||
    'localhost:5173';
  const proto = isHttpsRequest(req) ? 'https' : 'http';
  return `${proto}://${host}`;
}

function getRedirectUri(req: Request): string {
  return `${getAppUrl(req)}/api/auth/google/callback`;
}

function isOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

function isSafeMobileRedirect(uri: string): boolean {
  return (
    uri.startsWith('cadenceplanner://') ||
    uri.startsWith('exp://') ||
    uri.startsWith('exps://')
  );
}

function appendQueryParam(url: string, key: string, value: string): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sendMobileHandoffPage(
  res: Response,
  deepLinkUrl: string | null,
  title: string,
  subtitle: string
) {
  const safeHref = deepLinkUrl ? escapeHtml(deepLinkUrl) : '';
  const safeJsUrl = deepLinkUrl ? JSON.stringify(deepLinkUrl) : '';
  res.status(200).type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0D1015; color: #F2F4F8; margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; }
      .card { width: 100%; max-width: 380px; background: #151A22; border: 1px solid #262E3C; border-radius: 20px; padding: 28px 24px; text-align: center; }
      .check { width: 52px; height: 52px; border-radius: 999px; background: rgba(16,185,129,0.16); color: #34D399; display: inline-flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 800; margin-bottom: 14px; }
      h1 { margin: 0 0 8px; font-size: 1.25rem; }
      p { margin: 0 0 18px; color: #98A3B5; font-size: 0.9rem; line-height: 1.5; }
      .hint { background: #1C222D; border: 1px solid #262E3C; border-radius: 12px; padding: 12px; color: #CBD5E1; font-size: 0.85rem; margin-bottom: 16px; }
      .btn { display: inline-block; width: 100%; box-sizing: border-box; background: #0F766E; color: #fff; text-decoration: none; font-weight: 700; font-size: 0.95rem; padding: 14px 18px; border-radius: 12px; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="check">✓</div>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle)}</p>
      <div class="hint">Using <strong>Expo Go</strong>? Tap the <strong>✕</strong> button at the top-left to return — your account is already signed in!</div>
      ${deepLinkUrl ? `<a class="btn" id="open-app" href="${safeHref}">Open Cadence App</a>` : ''}
    </div>
    ${
      deepLinkUrl
        ? `<script>setTimeout(function() { window.location.replace(${safeJsUrl}); }, 120);</script>`
        : ''
    }
  </body>
</html>`);
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * GET /api/auth/me
 */
router.get('/me', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  const dbConnected = isDbConnected();
  const oauthConfigured = isOAuthConfigured();
  const redirectUri = getRedirectUri(req);

  if (!req.auth || !dbConnected) {
    res.json({
      authenticated: false,
      user: null,
      dbConnected,
      dbError: dbConnected ? null : getDbError(),
      oauthConfigured,
      redirectUri,
    });
    return;
  }

  try {
    const user = await UserModel.findById(req.auth.userId)
      .select('_id email name avatar settings')
      .lean();

    if (!user) {
      clearSessionCookie(res);
      res.json({
        authenticated: false,
        user: null,
        dbConnected,
        dbError: null,
        oauthConfigured,
        redirectUri,
      });
      return;
    }

    res.json({
      authenticated: true,
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        avatar: user.avatar,
      },
      dbConnected,
      dbError: null,
      oauthConfigured,
      redirectUri,
    });
  } catch (err) {
    console.error('[Auth] /me lookup error:', err);
    res.status(500).json({
      authenticated: false,
      user: null,
      dbConnected,
      oauthConfigured,
      redirectUri,
      error: 'Failed to verify user session',
    });
  }
});

/**
 * GET /api/auth/mobile-poll?ticket=<hex>
 * Atomically claims and deletes a one-time signed mobile JWT once Google OAuth completes.
 */
router.get('/mobile-poll', async (req: Request, res: Response) => {
  const ticket = typeof req.query.ticket === 'string' ? req.query.ticket.trim() : '';
  if (!TICKET_REGEX.test(ticket)) {
    res.status(400).json({ ready: false, error: 'Invalid ticket' });
    return;
  }
  if (!isDbConnected()) {
    res.status(503).json({ ready: false, error: 'Database unavailable' });
    return;
  }

  try {
    const doc = await AuthTicketModel.findOneAndDelete({ ticket }).lean();
    if (!doc) {
      res.json({ ready: false });
      return;
    }
    res.json({ ready: true, token: doc.token });
  } catch (err) {
    console.error('[OAuth] mobile-poll error:', err);
    res.status(500).json({ ready: false, error: 'Poll failed' });
  }
});

/**
 * GET /api/auth/google
 */
router.get('/google', (req: Request, res: Response) => {
  const appUrl = getAppUrl(req);
  const rawMobileRedirect =
    typeof req.query.mobile_redirect === 'string' ? req.query.mobile_redirect.trim() : '';
  const mobileRedirect = isSafeMobileRedirect(rawMobileRedirect) ? rawMobileRedirect : '';

  const rawMobileTicket =
    typeof req.query.mobile_ticket === 'string' ? req.query.mobile_ticket.trim() : '';
  const mobileTicket = TICKET_REGEX.test(rawMobileTicket) ? rawMobileTicket : '';
  const isMobile = Boolean(mobileRedirect || mobileTicket);

  const failRedirect = (errCode: string) => {
    if (isMobile) {
      sendMobileHandoffPage(
        res,
        mobileRedirect ? appendQueryParam(mobileRedirect, 'auth_error', errCode) : null,
        'Sign-In Unavailable',
        `Could not start Google Sign-In (${errCode}). Tap ✕ to return to Cadence.`
      );
    } else {
      res.redirect(`${appUrl}/?auth_error=${encodeURIComponent(errCode)}`);
    }
  };

  if (!isOAuthConfigured()) {
    failRedirect('oauth_not_configured');
    return;
  }
  if (!isDbConnected()) {
    failRedirect('db_not_connected');
    return;
  }

  const nonce = crypto.randomBytes(16).toString('hex');
  const signedState = signOAuthState({
    nonce,
    ...(mobileRedirect ? { mobileRedirect } : {}),
    ...(mobileTicket ? { mobileTicket } : {}),
  });

  res.cookie(OAUTH_STATE_COOKIE, nonce, {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/',
  });

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: getRedirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state: signedState,
    prompt: 'select_account',
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

/**
 * GET /api/auth/google/callback
 */
router.get('/google/callback', async (req: Request, res: Response) => {
  const appUrl = getAppUrl(req);
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const rawState = typeof req.query.state === 'string' ? req.query.state : '';
  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';
  const cookieNonce =
    typeof req.cookies?.[OAUTH_STATE_COOKIE] === 'string' ? req.cookies[OAUTH_STATE_COOKIE] : '';

  res.clearCookie(OAUTH_STATE_COOKIE, { path: '/' });

  const decodedState = rawState ? verifyOAuthState(rawState) : null;
  const mobileRedirect =
    decodedState?.mobileRedirect && isSafeMobileRedirect(decodedState.mobileRedirect)
      ? decodedState.mobileRedirect
      : '';
  const mobileTicket =
    decodedState?.mobileTicket && TICKET_REGEX.test(decodedState.mobileTicket)
      ? decodedState.mobileTicket
      : '';
  const isMobile = Boolean(mobileRedirect || mobileTicket);

  const failRedirect = (errCode: string) => {
    if (isMobile) {
      sendMobileHandoffPage(
        res,
        mobileRedirect ? appendQueryParam(mobileRedirect, 'auth_error', errCode) : null,
        'Sign-In Failed',
        `Google sign-in returned an error (${errCode}). Tap ✕ to return to Cadence.`
      );
    } else {
      res.redirect(`${appUrl}/?auth_error=${encodeURIComponent(errCode)}`);
    }
  };

  if (oauthError) {
    failRedirect(oauthError);
    return;
  }
  if (!code || !decodedState) {
    failRedirect('invalid_oauth_state');
    return;
  }
  if (!isMobile && cookieNonce !== decodedState.nonce) {
    failRedirect('invalid_oauth_state');
    return;
  }
  if (!isOAuthConfigured() || !isDbConnected()) {
    failRedirect('server_not_configured');
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: getRedirectUri(req),
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      error?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      console.error('[OAuth] Token exchange failed:', tokenData.error || tokenRes.status);
      failRedirect('token_exchange_failed');
      return;
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profileRes.ok || !profile.sub || !profile.email) {
      console.error('[OAuth] Userinfo fetch failed:', profileRes.status);
      failRedirect('profile_fetch_failed');
      return;
    }

    const user = await UserModel.findOneAndUpdate(
      { googleId: profile.sub },
      {
        $set: {
          email: profile.email.toLowerCase(),
          name: profile.name || profile.email.split('@')[0],
          avatar: profile.picture || '',
        },
        $setOnInsert: {
          googleId: profile.sub,
          settings: {
            startDate: getTodayDateString(),
            waterTargetMl: 3000,
            proteinMinGrams: 70,
            proteinTargetGrams: 90,
            theme: 'light',
          },
          fitness: DEFAULT_FITNESS_CONFIG,
        },
      },
      { new: true, upsert: true }
    );

    const sessionToken = signSessionToken({
      userId: String(user._id),
      email: user.email,
    });

    if (isMobile) {
      if (mobileTicket) {
        await AuthTicketModel.findOneAndUpdate(
          { ticket: mobileTicket },
          { $set: { token: sessionToken, createdAt: new Date() } },
          { upsert: true }
        );
      }

      const target = mobileRedirect ? appendQueryParam(mobileRedirect, 'token', sessionToken) : null;
      sendMobileHandoffPage(
        res,
        target,
        'Signed in to Cadence!',
        `Welcome, ${user.name}! Your account is ready.`
      );
      return;
    }

    setSessionCookie(res, sessionToken, isHttpsRequest(req));
    res.redirect(`${appUrl}/`);
  } catch (err) {
    console.error('[OAuth] Callback error:', err);
    failRedirect('oauth_callback_failed');
  }
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (_req, res: Response) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

/**
 * DELETE /api/auth/account
 */
router.delete('/account', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = new Types.ObjectId(req.auth!.userId);
    await Promise.all([
      DailyLogModel.deleteMany({ userId }),
      RoadmapProgressModel.deleteMany({ userId }),
      UserModel.findByIdAndDelete(userId),
    ]);
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    console.error('[Auth] DELETE /account error:', err);
    res.status(500).json({ error: 'Failed to delete account data' });
  }
});

export default router;
