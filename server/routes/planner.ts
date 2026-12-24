import { Router, Response } from 'express';
import { Types } from 'mongoose';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import { UserModel } from '../models/User.js';
import { DailyLogModel } from '../models/DailyLog.js';
import { RoadmapProgressModel, type RoadmapTrack } from '../models/RoadmapProgress.js';
import { DEFAULT_FITNESS_CONFIG } from '../../src/data/fitnessPlan.js';
import type {
  DailyLog,
  GymNutritionConfig,
  HLDProgress,
  ItemProgress,
  PlannerState,
} from '../../src/types/planner.js';

const router = Router();
router.use(requireAuth);

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const VALID_TRACKS = new Set<RoadmapTrack>(['dsa', 'lld', 'hld']);

/**
 * GET /api/planner/state
 * Hydrates the authenticated user's complete PlannerState from MongoDB Atlas.
 */
router.get('/state', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = new Types.ObjectId(req.auth!.userId);

    const [user, logDocs, progressDocs] = await Promise.all([
      UserModel.findById(userId).lean(),
      DailyLogModel.find({ userId }).lean(),
      RoadmapProgressModel.find({ userId }).lean(),
    ]);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const dailyLogs: Record<string, DailyLog> = {};
    for (const doc of logDocs) {
      dailyLogs[doc.date] = {
        date: doc.date,
        waterMl: doc.waterMl ?? 0,
        waterEntries: Array.isArray(doc.waterEntries) ? doc.waterEntries : [],
        isOfficeDayOverride: doc.isOfficeDayOverride,
        checkedMeals: doc.checkedMeals ?? {},
        extraProteinGrams: doc.extraProteinGrams ?? 0,
        extraCalories: doc.extraCalories ?? 0,
        morningWeightKg: doc.morningWeightKg ?? '',
        morningWaistIn: doc.morningWaistIn ?? '',
        workoutCompleted: Boolean(doc.workoutCompleted),
        activityLabel: doc.activityLabel,
        exerciseSetsCompleted: doc.exerciseSetsCompleted ?? {},
        exerciseTodayLog: doc.exerciseTodayLog ?? {},
        dsaOverrideId: doc.dsaOverrideId,
        lldOverrideId: doc.lldOverrideId,
        hldOverrideId: doc.hldOverrideId,
        customTodos: Array.isArray(doc.customTodos) ? doc.customTodos : [],
        dailyNote: doc.dailyNote ?? '',
      };
    }

    const dsaProgress: Record<number, ItemProgress> = {};
    const lldProgress: Record<string, ItemProgress> = {};
    const hldProgress: Record<string, HLDProgress> = {};

    for (const doc of progressDocs) {
      const base: ItemProgress = {
        status: doc.status ?? 'todo',
        completedAt: doc.completedAt,
        notes: doc.notes,
        timeSpentMin: doc.timeSpentMin,
      };
      if (doc.track === 'dsa') {
        const numericId = Number(doc.itemKey);
        if (!Number.isNaN(numericId)) dsaProgress[numericId] = base;
      } else if (doc.track === 'lld') {
        lldProgress[doc.itemKey] = base;
      } else if (doc.track === 'hld') {
        hldProgress[doc.itemKey] = {
          ...base,
          checklist:
            Array.isArray(doc.checklist) && doc.checklist.length === 4
              ? [
                  Boolean(doc.checklist[0]),
                  Boolean(doc.checklist[1]),
                  Boolean(doc.checklist[2]),
                  Boolean(doc.checklist[3]),
                ]
              : undefined,
        };
      }
    }

    const state: PlannerState = {
      version: 1,
      startDate: user.settings?.startDate || new Date().toISOString().slice(0, 10),
      waterTargetMl: user.settings?.waterTargetMl ?? 3000,
      proteinMinGrams: user.settings?.proteinMinGrams ?? 70,
      proteinTargetGrams: user.settings?.proteinTargetGrams ?? 90,
      theme: user.settings?.theme === 'dark' ? 'dark' : 'light',
      fitness: {
        ...DEFAULT_FITNESS_CONFIG,
        ...(user.fitness ?? {}),
      },
      dsaProgress,
      lldProgress,
      hldProgress,
      dailyLogs,
    };

    const hasCloudData = logDocs.length > 0 || progressDocs.length > 0;
    res.json({ state, hasCloudData });
  } catch (err) {
    console.error('[Planner API] GET /state error:', err);
    res.status(500).json({ error: 'Failed to load planner state from MongoDB' });
  }
});

/**
 * PUT /api/planner/daily/:date
 * Atomically upserts a single day's log for the authenticated user.
 */
router.put('/daily/:date', async (req: AuthenticatedRequest, res: Response) => {
  const date = String(req.params.date || '');
  if (!DATE_KEY_REGEX.test(date)) {
    res.status(400).json({ error: 'Invalid date key format (expected YYYY-MM-DD)' });
    return;
  }

  try {
    const userId = new Types.ObjectId(req.auth!.userId);
    const body = req.body as Partial<DailyLog>;

    await DailyLogModel.findOneAndUpdate(
      { userId, date },
      {
        $set: {
          waterMl: body.waterMl ?? 0,
          waterEntries: Array.isArray(body.waterEntries) ? body.waterEntries : [],
          isOfficeDayOverride: body.isOfficeDayOverride,
          checkedMeals: body.checkedMeals ?? {},
          extraProteinGrams: body.extraProteinGrams ?? 0,
          extraCalories: body.extraCalories ?? 0,
          morningWeightKg: body.morningWeightKg ?? '',
          morningWaistIn: body.morningWaistIn ?? '',
          workoutCompleted: Boolean(body.workoutCompleted),
          activityLabel: body.activityLabel,
          exerciseSetsCompleted: body.exerciseSetsCompleted ?? {},
          exerciseTodayLog: body.exerciseTodayLog ?? {},
          dsaOverrideId: body.dsaOverrideId,
          lldOverrideId: body.lldOverrideId,
          hldOverrideId: body.hldOverrideId,
          customTodos: Array.isArray(body.customTodos) ? body.customTodos : [],
          dailyNote: body.dailyNote ?? '',
        },
        $setOnInsert: { userId, date },
      },
      { upsert: true, new: true }
    );

    res.json({ ok: true });
  } catch (err) {
    console.error('[Planner API] PUT /daily/:date error:', err);
    res.status(500).json({ error: 'Failed to save daily log' });
  }
});

/**
 * PUT /api/planner/progress/:track/:itemKey
 * Atomically upserts a single DSA, LLD, or HLD item's progress & notes.
 */
router.put('/progress/:track/:itemKey', async (req: AuthenticatedRequest, res: Response) => {
  const track = String(req.params.track || '') as RoadmapTrack;
  const itemKey = String(req.params.itemKey || '');

  if (!VALID_TRACKS.has(track) || !itemKey) {
    res.status(400).json({ error: 'Invalid roadmap track or item key' });
    return;
  }

  try {
    const userId = new Types.ObjectId(req.auth!.userId);
    const body = req.body as Partial<HLDProgress>;

    const updateDoc: Record<string, unknown> = {
      status: body.status ?? 'todo',
      completedAt: body.completedAt,
      notes: body.notes,
      timeSpentMin: body.timeSpentMin,
    };
    if (track === 'hld' && Array.isArray(body.checklist) && body.checklist.length === 4) {
      updateDoc.checklist = body.checklist.map(Boolean);
    }

    await RoadmapProgressModel.findOneAndUpdate(
      { userId, track, itemKey },
      {
        $set: updateDoc,
        $setOnInsert: { userId, track, itemKey },
      },
      { upsert: true, new: true }
    );

    res.json({ ok: true });
  } catch (err) {
    console.error('[Planner API] PUT /progress error:', err);
    res.status(500).json({ error: 'Failed to save roadmap progress' });
  }
});

/**
 * PUT /api/planner/fitness
 * Updates the user's gym/diet plan and progressive overload matrix.
 */
router.put('/fitness', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = new Types.ObjectId(req.auth!.userId);
    const fitness = req.body as GymNutritionConfig;

    await UserModel.findByIdAndUpdate(userId, { $set: { fitness } });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Planner API] PUT /fitness error:', err);
    res.status(500).json({ error: 'Failed to save fitness configuration' });
  }
});

/**
 * PUT /api/planner/settings
 * Updates global user targets & preferences.
 */
router.put('/settings', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = new Types.ObjectId(req.auth!.userId);
    const body = req.body as Partial<{
      startDate: string;
      waterTargetMl: number;
      proteinMinGrams: number;
      proteinTargetGrams: number;
      theme: 'light' | 'dark';
    }>;

    const patch: Record<string, unknown> = {};
    if (typeof body.startDate === 'string') patch['settings.startDate'] = body.startDate;
    if (typeof body.waterTargetMl === 'number') patch['settings.waterTargetMl'] = body.waterTargetMl;
    if (typeof body.proteinMinGrams === 'number') patch['settings.proteinMinGrams'] = body.proteinMinGrams;
    if (typeof body.proteinTargetGrams === 'number') patch['settings.proteinTargetGrams'] = body.proteinTargetGrams;
    if (body.theme === 'light' || body.theme === 'dark') patch['settings.theme'] = body.theme;

    if (Object.keys(patch).length > 0) {
      await UserModel.findByIdAndUpdate(userId, { $set: patch });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[Planner API] PUT /settings error:', err);
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

/**
 * POST /api/planner/import
 * Bulk-imports a full PlannerState (from localStorage migration or JSON backup) into MongoDB Atlas.
 */
router.post('/import', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = new Types.ObjectId(req.auth!.userId);
    const incoming = req.body as Partial<PlannerState>;

    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid planner state payload' });
      return;
    }

    // 1. Update User settings & fitness
    const userPatch: Record<string, unknown> = {};
    if (incoming.startDate) userPatch['settings.startDate'] = incoming.startDate;
    if (typeof incoming.waterTargetMl === 'number') userPatch['settings.waterTargetMl'] = incoming.waterTargetMl;
    if (typeof incoming.proteinMinGrams === 'number') userPatch['settings.proteinMinGrams'] = incoming.proteinMinGrams;
    if (typeof incoming.proteinTargetGrams === 'number') userPatch['settings.proteinTargetGrams'] = incoming.proteinTargetGrams;
    if (incoming.theme === 'light' || incoming.theme === 'dark') userPatch['settings.theme'] = incoming.theme;
    if (incoming.fitness) userPatch.fitness = incoming.fitness;

    if (Object.keys(userPatch).length > 0) {
      await UserModel.findByIdAndUpdate(userId, { $set: userPatch });
    }

    // 2. Bulk upsert daily logs
    if (incoming.dailyLogs && typeof incoming.dailyLogs === 'object') {
      const logOps = Object.entries(incoming.dailyLogs)
        .filter(([dateKey]) => DATE_KEY_REGEX.test(dateKey))
        .map(([dateKey, log]) => ({
          updateOne: {
            filter: { userId, date: dateKey },
            update: {
              $set: {
                waterMl: log.waterMl ?? 0,
                waterEntries: Array.isArray(log.waterEntries) ? log.waterEntries : [],
                isOfficeDayOverride: log.isOfficeDayOverride,
                checkedMeals: log.checkedMeals ?? {},
                extraProteinGrams: log.extraProteinGrams ?? 0,
                extraCalories: log.extraCalories ?? 0,
                morningWeightKg: log.morningWeightKg ?? '',
                morningWaistIn: log.morningWaistIn ?? '',
                workoutCompleted: Boolean(log.workoutCompleted),
                activityLabel: log.activityLabel,
                exerciseSetsCompleted: log.exerciseSetsCompleted ?? {},
                exerciseTodayLog: log.exerciseTodayLog ?? {},
                dsaOverrideId: log.dsaOverrideId,
                lldOverrideId: log.lldOverrideId,
                hldOverrideId: log.hldOverrideId,
                customTodos: Array.isArray(log.customTodos) ? log.customTodos : [],
                dailyNote: log.dailyNote ?? '',
              },
              $setOnInsert: { userId, date: dateKey },
            },
            upsert: true,
          },
        }));

      if (logOps.length > 0) {
        await DailyLogModel.bulkWrite(logOps);
      }
    }

    // 3. Bulk upsert roadmap progress across DSA, LLD, HLD
    const progressOps: Array<{
      updateOne: {
        filter: { userId: Types.ObjectId; track: RoadmapTrack; itemKey: string };
        update: Record<string, unknown>;
        upsert: boolean;
      };
    }> = [];

    const collectTrack = (
      track: RoadmapTrack,
      record?: Record<string | number, ItemProgress | HLDProgress>
    ) => {
      if (!record || typeof record !== 'object') return;
      for (const [key, prog] of Object.entries(record)) {
        if (!prog) continue;
        const setDoc: Record<string, unknown> = {
          status: prog.status ?? 'todo',
          completedAt: prog.completedAt,
          notes: prog.notes,
          timeSpentMin: prog.timeSpentMin,
        };
        if (track === 'hld' && 'checklist' in prog && Array.isArray(prog.checklist)) {
          setDoc.checklist = prog.checklist.map(Boolean);
        }
        progressOps.push({
          updateOne: {
            filter: { userId, track, itemKey: String(key) },
            update: { $set: setDoc, $setOnInsert: { userId, track, itemKey: String(key) } },
            upsert: true,
          },
        });
      }
    };

    collectTrack('dsa', incoming.dsaProgress);
    collectTrack('lld', incoming.lldProgress);
    collectTrack('hld', incoming.hldProgress);

    if (progressOps.length > 0) {
      await RoadmapProgressModel.bulkWrite(progressOps);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('[Planner API] POST /import error:', err);
    res.status(500).json({ error: 'Failed to import data into MongoDB Atlas' });
  }
});

export default router;
