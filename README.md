<div align="center">
  <img src="mobile/assets/store/play-store-icon-512.png" alt="Cadence App Icon" width="92" height="92" />
  <h1>Cadence — Daily Mastery Planner</h1>
  <p>
    <strong>Full-stack personal daily planner (Web + Expo Android/iOS)</strong> tracking 3L hydration, 4-day hypertrophy &amp; whole-food protein goals, NeetCode 250 DSA, 6-month Algomaster LLD, and Hello Interview HLD — synced in real time with <strong>MongoDB Atlas</strong> &amp; <strong>Google OAuth 2.0</strong>.
  </p>
  <p>
    <a href="https://cadence-planner-teal.vercel.app"><strong>Live Web App → cadence-planner-teal.vercel.app</strong></a>
  </p>
</div>

---

## Screenshots

### Today’s Mission (Daily Command Center)
Track your 5 core daily pillars (3L Water, Gym/Active Day, `>= 70g` Protein, NeetCode DSA, LLD/HLD), streak, office-day chicken meal shift, and custom daily to-dos from one view.

![Cadence Today's Mission Dashboard](docs/screenshots/today-dashboard.png)

### Gym, Rest Timer & Excel Sync (Mon–Thu Continuous Split)
Log working sets with an auto-triggered rest countdown timer, week-over-week progressive overload (`Wt × Reps`), office-day protein shifting, and `.xlsx` workbook import/export.

![Cadence Gym and Rest Timer Tracker](docs/screenshots/fitness-tracker.png)

### Algomaster.io LLD — 6-Month (26-Week) Mastery Plan
86 sequenced topics across Months 1–6 (OOP, SOLID, UML, all GoF Design Patterns, Concurrency, and 36 Machine Coding systems) with live pacing status (`Ahead / On Track / Catch Up`) and direct AlgoMaster + GitHub code links.

![Cadence Algomaster 6-Month LLD Roadmap](docs/screenshots/lld-roadmap.png)

### High-Level Design (HLD) Roadmap — Dark Mode
56 curated topics & FAANG-level system design breakdowns powered by Hello Interview across 4 phases, complete with interactive 4-step whiteboard self-drill checklists and full Obsidian Dark Mode.

![Cadence HLD Mastery Roadmap in Dark Mode](docs/screenshots/hld-dark-mode.png)

---

## Features

- **Today’s Mission (Daily Command Center):** 5-pillar daily score ring, active streak counter, custom daily to-dos, morning weight/waist check-in, and date navigation.
- **3.0 L Daily Hydration Tracker:** Quick-add presets (`+250ml`, `+500ml`, `+750ml`, `Undo`), milestone progress bar, and time-of-day pacing cues.
- **Gym, Protein & Excel Sync:** Continuous 4-day hypertrophy split (Mon–Thu), interactive set checkoffs, built-in rest countdown timer, week-by-week progressive overload logging, whole-food protein calculator (~90g/day) with automatic Office Day chicken shift (Lunch → Dinner on Tue/Wed), and `.xlsx` import/export.
- **NeetCode 250 Daily DSA Queue:** Complete 250-problem bank across 18 categories, 1 problem/day auto-queue, 45-minute solve timer, direct LeetCode/NeetCode links, revision bookmarks, and inline notes.
- **Algomaster.io LLD (6-Month / 26-Week Roadmap):** 86 sequenced items across OOP, SOLID, UML, all GoF Design Patterns, Concurrency, and 36 Machine Coding systems with automatic pacing and direct links.
- **High-Level Design (HLD) Roadmap:** 56 items powered by Hello Interview (Core Concepts, 8 Patterns, Tech Deep Dives, and 32 real-world system breakdowns) with an interactive 4-step whiteboard self-drill checklist.
- **Native Mobile App (`mobile/`):** Expo SDK 58 + Expo Router app sharing the same live Vercel + MongoDB Atlas backend, Google OAuth via Chrome Custom Tabs + `expo-secure-store`, haptics, and local daily hydration & gym notifications.

## Tech Stack

- **Web Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, SheetJS (`xlsx`)
- **Backend API:** Node.js, Express, Mongoose (deployed as Vercel Serverless Function on Fluid Compute)
- **Database & Auth:** MongoDB Atlas + Google OAuth 2.0 (`httpOnly` JWT cookie on web, Bearer JWT in `expo-secure-store` on mobile)
- **Mobile App:** Expo SDK 58, React Native, Expo Router Native Tabs, `expo-secure-store`, `expo-sqlite`, `expo-notifications`, EAS Build

## Local Development

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```
Required variables: `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `APP_URL`.

### 2. Run Web + API Locally
```bash
npm install
npm run dev
```

### 3. Run Mobile App (Expo Go)
```bash
cd mobile
npm install
npx expo start
```
