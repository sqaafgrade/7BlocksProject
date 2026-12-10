// ============================================================
// server/app.ts
// Express 5 application factory mounting security perimeter, API routes, and SPA fallback
// ============================================================

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Express, type Request, type Response } from 'express';
import { getCached, hashPayload, setCached } from './cache';
import { aiRateLimiter, applySecurityMiddleware, safeErrorHandler } from './middleware';
import { validateAdvicePayload } from './validators';
import { getEquipmentAdvice, type AdviceResult } from './aiService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(): Express {
  const app = express();
  applySecurityMiddleware(app);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', service: 'agrishare-local', timestamp: Date.now() });
  });

  app.post('/api/equipment-advice', aiRateLimiter, async (req: Request, res: Response) => {
    const validated = validateAdvicePayload(req.body);
    if (!validated) {
      res.status(400).json({ error: 'Invalid equipment advisory request parameters.' });
      return;
    }
    const cacheKey = hashPayload(validated);
    const hit = getCached<AdviceResult>(cacheKey);
    if (hit) {
      res.status(200).json({ ...hit, cached: true });
      return;
    }
    const result = await getEquipmentAdvice(validated);
    setCached(cacheKey, result);
    res.status(200).json(result);
  });

  const distPath = path.resolve(__dirname, '..', 'dist');
  app.use(express.static(distPath));

  app.get('*splat', (_req: Request, res: Response) => {
    res.sendFile(path.join(distPath, 'index.html'), (err) => {
      if (err) {
        res.status(200).send('AgriShare Local backend running. Run npm run build for SPA.');
      }
    });
  });

  app.use(safeErrorHandler);
  return app;
}
