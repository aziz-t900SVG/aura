import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import healthRouter from './routes/health.js';
import chatRouter from './routes/chat.js';
import { checkCode, grantCookie, accessRequired } from './lib/access.js';
import { errorHandler, notFound } from './lib/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  // Camera frames arrive as base64 data URLs, so the JSON cap is the image cap.
  app.use(express.json({ limit: `${Math.ceil(config.maxImageBytes / 1_000_000) + 2}mb` }));

  app.post('/api/access', (req, res) => {
    if (!accessRequired()) return res.json({ ok: true, accessRequired: false });
    if (!checkCode(String(req.body?.code || '').trim())) {
      return res.status(403).json({
        error: { code: 'bad_code', message: 'الكود غير صحيح. / That access code is not right.' },
      });
    }
    grantCookie(res);
    return res.json({ ok: true, accessRequired: true });
  });

  app.use('/api/health', healthRouter);
  app.use('/api', chatRouter);
  app.use('/api', notFound);

  // Serverless platforms may rewrite /api/* to a function path; mounting the
  // same routers at the root keeps those deployments working unchanged.
  app.use('/health', healthRouter);
  app.use('/', chatRouter);

  if (existsSync(distDir)) {
    app.use(express.static(distDir, { index: false, maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      res.type('text/plain').send('Aura API is running. Build the frontend with "npm run build".');
    });
  }

  app.use(errorHandler);
  return app;
}

export default createApp();
