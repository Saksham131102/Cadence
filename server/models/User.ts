import mongoose, { Document, Schema } from 'mongoose';
import type { GymNutritionConfig } from '../../src/types/planner.js';
import { DEFAULT_FITNESS_CONFIG } from '../../src/data/fitnessPlan.js';

export interface UserSettings {
  startDate: string;
  waterTargetMl: number;
  proteinMinGrams: number;
  proteinTargetGrams: number;
  theme: 'light' | 'dark';
}

export interface UserDocument extends Document {
  googleId: string;
  email: string;
  name: string;
  avatar: string;
  settings: UserSettings;
  fitness: GymNutritionConfig;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserDocument>(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    avatar: { type: String, default: '' },
    settings: {
      startDate: { type: String, required: true },
      waterTargetMl: { type: Number, default: 3000 },
      proteinMinGrams: { type: Number, default: 70 },
      proteinTargetGrams: { type: Number, default: 90 },
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    },
    fitness: {
      type: Schema.Types.Mixed,
      default: () => DEFAULT_FITNESS_CONFIG,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

export const UserModel =
  (mongoose.models.User as mongoose.Model<UserDocument>) ||
  mongoose.model<UserDocument>('User', UserSchema);
