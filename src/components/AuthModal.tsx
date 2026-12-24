import React from 'react';
import { CheckCircle2, Cloud, Database, ShieldCheck, X, AlertCircle } from 'lucide-react';
import { AuthState } from '../hooks/usePlannerState';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  auth: AuthState;
}

export const GoogleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.32A7.2 7.2 0 0 1 4.92 12c0-.81.14-1.6.38-2.32V6.59H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.41l4-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.3 6.59l4 3.09c.94-2.83 3.58-4.93 6.7-4.93z"
    />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, auth }) => {
  if (!open) return null;

  const ready = auth.dbConnected && auth.oauthConfigured;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md card-surface rounded-2xl p-6 shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          aria-label="Close sign in dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1E2D3D] to-[#2E5A6B] text-white flex items-center justify-center">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg">Sync with Google & MongoDB</h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              Access your personal goals from any device
            </p>
          </div>
        </div>

        {/* Live Backend Connection Status */}
        <div className="space-y-2 mb-5">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] text-xs">
            <span className="flex items-center gap-2 font-medium">
              <Database className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              MongoDB Atlas
            </span>
            {auth.dbConnected ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" /> Add MONGODB_URI
              </span>
            )}
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] text-xs">
            <span className="flex items-center gap-2 font-medium">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Google OAuth 2.0
            </span>
            {auth.oauthConfigured ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" /> Add Client ID & Secret
              </span>
            )}
          </div>
        </div>

        {ready ? (
          <div className="space-y-3">
            <a
              href="/api/auth/google"
              className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold bg-white hover:bg-stone-50 text-stone-900 border border-stone-300 shadow-xs transition-colors"
            >
              <GoogleIcon className="w-5 h-5" />
              Continue with Google
            </a>
            <p className="text-[11px] text-center text-[var(--ink-muted)] leading-relaxed">
              Your workouts, protein logs, 3L hydration, NeetCode 250, LLD, and HLD progress will be saved privately under your Google account in MongoDB Atlas.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 space-y-2 leading-relaxed">
              <div className="font-bold">Quick Setup Required in `.env`</div>
              <p>
                Add your <code>MONGODB_URI</code>, <code>GOOGLE_CLIENT_ID</code>, and{' '}
                <code>GOOGLE_CLIENT_SECRET</code> to <code>.env</code> and restart the server.
              </p>
              <div className="pt-1">
                <span className="text-[11px] font-semibold block mb-0.5">
                  Authorized Redirect URI for Google Cloud Console:
                </span>
                <code className="block px-2 py-1 rounded bg-black/5 dark:bg-white/10 font-mono-num text-[11px] break-all">
                  {auth.redirectUri}
                </code>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-teal-400 cursor-pointer"
            >
              Continue in Local Browser Mode
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
