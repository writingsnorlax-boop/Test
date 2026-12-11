/**
 * ============================================================================
 * FEATURE: Full-Stack Express & Vite Application Server (`server.ts`)
 * ============================================================================
 * What this feature is about:
 * Serves as the unified HTTP entrypoint on port 3000 for both development and
 * production builds. Mounts JSON body parsing, `/api/*` REST endpoints backed by
 * SQLite, and either Vite's development middleware (in dev) or the compiled
 * static bundle in `dist/` (in production).
 *
 * Different Use Cases:
 * 1. Local & Cloud Run Development (`npm run dev`): Runs via `tsx server.ts`
 *    with instant Vite module serving while persisting time logs in SQLite.
 * 2. Production Deployment (`npm run build && npm start`): Runs via
 *    `node server.ts`, serving static assets from `dist/` and handling SPA
 *    fallback routes cleanly.
 * 3. Health Monitoring: Exposes `GET /api/health` for server readiness checks.
 * ============================================================================
 */

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_CONFIG, getServerRuntimeConfig } from './config.ts';
import { createCategoriesRouter } from './server/routes/categoriesRoutes.ts';
import { createTimeEntriesRouter } from './server/routes/timeEntriesRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const runtimeConfig = getServerRuntimeConfig();

  app.use(express.json({ limit: '1mb' }));

  app.get(`${APP_CONFIG.apiBasePath}/health`, (_req, res) => {
    res.json({ ok: true, app: APP_CONFIG.appName });
  });

  app.use(APP_CONFIG.apiBasePath, createTimeEntriesRouter());
  app.use(APP_CONFIG.apiBasePath, createCategoriesRouter());

  if (runtimeConfig.nodeEnv !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build.');
      }
    });
  }

  app.listen(runtimeConfig.port, '0.0.0.0', () => {
    console.log(`${APP_CONFIG.appName} listening on http://0.0.0.0:${runtimeConfig.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
