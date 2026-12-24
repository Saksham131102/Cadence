import mongoose, { Document, Schema, Types } from 'mongoose';

export type RoadmapTrack = 'dsa' | 'lld' | 'hld';

export interface RoadmapProgressDocument extends Document {
  userId: Types.ObjectId;
  track: RoadmapTrack;
  itemKey: string; // e.g. "1" for DSA, "lld-1" for LLD, "hld-1" for HLD
  status: 'todo' | 'done' | 'revisit';
  completedAt?: string;
  notes?: string;
  timeSpentMin?: number;
  checklist?: [boolean, boolean, boolean, boolean];
  createdAt: Date;
  updatedAt: Date;
}

const RoadmapProgressSchema = new Schema<RoadmapProgressDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    track: { type: String, enum: ['dsa', 'lld', 'hld'], required: true },
    itemKey: { type: String, required: true },
    status: { type: String, enum: ['todo', 'done', 'revisit'], default: 'todo' },
    completedAt: { type: String, required: false },
    notes: { type: String, required: false },
    timeSpentMin: { type: Number, required: false },
    checklist: { type: [Boolean], required: false },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

RoadmapProgressSchema.index({ userId: 1, track: 1, itemKey: 1 }, { unique: true });

export const RoadmapProgressModel =
  (mongoose.models.RoadmapProgress as mongoose.Model<RoadmapProgressDocument>) ||
  mongoose.model<RoadmapProgressDocument>('RoadmapProgress', RoadmapProgressSchema);
