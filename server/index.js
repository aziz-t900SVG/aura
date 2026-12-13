import express from 'express';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config, isConfigured } from './config.js';
import healthRouter from './routes/health.js';
import chatRouter from './routes/chat.js';
import { errorHandler, notFound } from './lib/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Camera frames are posted as base64 data URLs, so the JSON cap is the image cap.
app.use(express.json({ limit: `${Math.ceil(config.maxImageBytes / 1_000_000) + 2}mb` }));

app.use('/api/health', healthRouter);
app.use('/api', chatRouter);
app.use('/api', notFound);

if (existsSync(distDir)) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.type('text/plain').send('AURA API is running. Build the frontend with "npm run build".');
  });
}

app.use(errorHandler);

const server = app.listen(config.port, config.host, () => {
  console.log(`[aura] listening on http://${config.host}:${config.port}`);
  console.log(`[aura] AI credential: ${isConfigured() ? 'configured' : 'MISSING (setup screen will show)'}`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
