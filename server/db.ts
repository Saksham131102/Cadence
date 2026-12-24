import mongoose from 'mongoose';

declare global {
  // eslint-disable-next-line no-var
  var __cadenceMongoosePromise: Promise<typeof mongoose> | null | undefined;
}

let lastDbError: string | null = null;

export async function ensureDbConnected(): Promise<boolean> {
  if (mongoose.connection.readyState === 1) {
    lastDbError = null;
    return true;
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    lastDbError = 'MONGODB_URI is not configured yet.';
    return false;
  }

  try {
    if (!globalThis.__cadenceMongoosePromise) {
      globalThis.__cadenceMongoosePromise = mongoose.connect(uri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      });
    }
    await globalThis.__cadenceMongoosePromise;
    lastDbError = null;
    return Number(mongoose.connection.readyState) === 1;
  } catch (err) {
    globalThis.__cadenceMongoosePromise = null;
    lastDbError = err instanceof Error ? err.message : 'Failed to connect to MongoDB Atlas';
    console.error('[DB] MongoDB Atlas connection failed:', lastDbError);
    return false;
  }
}

export async function connectToDatabase(): Promise<boolean> {
  const ok = await ensureDbConnected();
  if (ok) {
    console.log(`[DB] Connected to MongoDB Atlas (${mongoose.connection.name})`);
  } else if (!process.env.MONGODB_URI?.trim()) {
    console.warn('[DB] MONGODB_URI not configured. Running in unconfigured mode until .env is set.');
  }
  return ok;
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function getDbError(): string | null {
  return lastDbError;
}
