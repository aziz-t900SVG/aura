import app from './app.js';
import { config, isConfigured } from './config.js';

const server = app.listen(config.port, config.host, () => {
  console.log(`[aura] listening on http://${config.host}:${config.port}`);
  console.log(`[aura] provider: ${config.provider.id} — credential ${isConfigured() ? 'configured' : 'MISSING'}`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
