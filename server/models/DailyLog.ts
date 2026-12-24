import mongoose, { Document, Schema, Types } from 'mongoose';
import type { CustomTodo, WaterEntry } from '../../src/types/planner.js';

export interface DailyLogDocument extends Document {
  userId: Types.ObjectId;
  date: string; // YYYY-MM-DD
  waterMl: number;
  waterEntries: WaterEntry[];
  isOfficeDayOverride?: boolean;
  checkedMeals: Record<string, boolean>;
  extraProteinGrams: number;
  extraCalories: number;
  morningWeightKg: string;
  morningWaistIn: string;
  workoutCompleted: boolean;
  activityLabel?: string;
  exerciseSetsCompleted: Record<string, boolean[]>;
  exerciseTodayLog: Record<string, string>;
  dsaOverrideId?: number;
  lldOverrideId?: string;
  hldOverrideId?: string;
  customTodos: CustomTodo[];
  dailyNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const DailyLogSchema = new Schema<DailyLogDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    waterMl: { type: Number, default: 0 },
    waterEntries: { type: Schema.Types.Mixed, default: [] },
    isOfficeDayOverride: { type: Boolean, required: false },
    checkedMeals: { type: Schema.Types.Mixed, default: {} },
    extraProteinGrams: { type: Number, default: 0 },
    extraCalories: { type: Number, default: 0 },
    morningWeightKg: { type: String, default: '' },
    morningWaistIn: { type: String, default: '' },
    workoutCompleted: { type: Boolean, default: false },
    activityLabel: { type: String, required: false },
    exerciseSetsCompleted: { type: Schema.Types.Mixed, default: {} },
    exerciseTodayLog: { type: Schema.Types.Mixed, default: {} },
    dsaOverrideId: { type: Number, required: false },
    lldOverrideId: { type: String, required: false },
    hldOverrideId: { type: String, required: false },
    customTodos: { type: Schema.Types.Mixed, default: [] },
    dailyNote: { type: String, default: '' },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

DailyLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DailyLogModel =
  (mongoose.models.DailyLog as mongoose.Model<DailyLogDocument>) ||
  mongoose.model<DailyLogDocument>('DailyLog', DailyLogSchema);
