# Cadence — Daily Goals, Fitness & Engineering Mastery Planner

**Cadence** is a full-stack personal planner (Web + Native Expo Android/iOS) built to track daily consistency across hydration, hypertrophy workouts, whole-food protein intake, and a structured 6-month software engineering interview roadmap — synced in real time with **MongoDB Atlas** and **Google OAuth 2.0**.

**Live Web App:** https://cadence-planner-teal.vercel.app

## Features

- **Today’s Mission (Daily Command Center):** 5-pillar daily completion score, active streak counter, custom daily to-dos, morning weight/waist check-in, and date navigation.
- **3.0 L Daily Hydration Tracker:** Quick-add presets (`+250ml`, `+500ml`, `+750ml`, `Undo`), milestone progress bar, and time-of-day pacing cues.
- **Gym, Protein & Excel Sync:** Continuous 4-day hypertrophy split (Mon–Thu), interactive set checkoffs, built-in rest countdown timer, week-by-week progressive overload logging, whole-food protein calculator (~90g/day) with automatic Office Day chicken shift (Lunch → Dinner on Tue/Wed), and `.xlsx` import/export.
- **NeetCode 250 Daily DSA Queue:** Complete 250-problem bank across 18 categories, 1 problem/day auto-queue, 45-minute solve timer, direct LeetCode/NeetCode links, revision bookmarks, and inline notes.
- **Algomaster.io LLD (6-Month / 26-Week Roadmap):** 86 sequenced items across OOP, SOLID, UML, all GoF Design Patterns, Concurrency, and 36 Machine Coding systems with automatic pacing (`Ahead / On Track / Catch Up`) and direct AlgoMaster + GitHub code links.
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
