import 'dotenv/config';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import app from './app.js';
import { connectToDatabase } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 4000;

// Serve built production frontend if running standalone Node server
const distDir = path.resolve(__dirname, '../dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

async function bootstrap() {
  await connectToDatabase();
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`[API] Cadence backend listening on http://127.0.0.1:${PORT}`);
  });
}

bootstrap();
