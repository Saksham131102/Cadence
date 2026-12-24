import express from 'express';
import cookieParser from 'cookie-parser';
import { ensureDbConnected, getDbError, isDbConnected } from './db.js';
import authRoutes from './routes/auth.js';
import plannerRoutes from './routes/planner.js';

const app = express();

app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));

// Play Store compliant Privacy Policy & Data Deletion page
app.get('/privacy', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Cadence Planner — Privacy Policy</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.65; color: #141619; background: #F7F6F2; }
      .card { background: #fff; border: 1px solid #E6E3DB; border-radius: 16px; padding: 28px; }
      h1 { margin-top: 0; font-size: 1.6rem; color: #1E2D3D; }
      h2 { font-size: 1.1rem; margin-top: 24px; color: #2E5A6B; }
      p, li { color: #3D4550; font-size: 0.95rem; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Cadence Planner — Privacy Policy</h1>
      <p><strong>Effective Date:</strong> December 24, 2026</p>
      <p>Cadence Planner ("the App") is a personal daily goals, fitness, hydration, and software engineering study tracker available on web and Android.</p>

      <h2>1. Data We Collect</h2>
      <ul>
        <li><strong>Google Account Info:</strong> When you sign in with Google, we store your Google user ID, email address, display name, and profile photo solely to identify your personal planner workspace.</li>
        <li><strong>User-Entered Goal &amp; Wellness Logs:</strong> Water intake, workout sets/weights, meal &amp; protein check-ins, optional morning weight/waist entries, custom to-dos, and DSA/LLD/HLD study progress.</li>
      </ul>

      <h2>2. How Data Is Stored &amp; Used</h2>
      <p>Your data is stored privately in MongoDB Atlas strictly scoped to your account to sync your progress across your devices. We never sell, rent, or share your personal data with third parties or advertisers.</p>

      <h2>3. Account &amp; Data Deletion</h2>
      <p>You can permanently delete your account and all stored logs at any time inside the Cadence mobile app under <strong>Profile &amp; Sync → Delete Account &amp; Cloud Data</strong>, which immediately removes your profile, daily logs, and study progress from MongoDB Atlas.</p>

      <h2>4. Contact</h2>
      <p>For privacy inquiries or manual deletion requests, contact <a href="mailto:saksham44444@gmail.com">saksham44444@gmail.com</a>.</p>
    </div>
  </body>
</html>`);
});

// Ensure cached MongoDB Atlas connection is active on serverless cold starts
app.use('/api', async (_req, _res, next) => {
  await ensureDbConnected();
  next();
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    dbConnected: isDbConnected(),
    dbError: isDbConnected() ? null : getDbError(),
    oauthConfigured: Boolean(
      process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
    ),
  });
});

// Mount Auth & Planner REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/planner', plannerRoutes);

export default app;
