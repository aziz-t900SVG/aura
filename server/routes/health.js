import { Router } from 'express';
import { config, isConfigured } from '../config.js';
import { providerInfo } from '../services/ai.js';

const router = Router();

router.get('/', async (req, res) => {
  const info = isConfigured() ? await providerInfo().catch(() => null) : null;
  res.json({
    status: 'ok',
    aiConfigured: isConfigured(),
    provider: info?.provider || config.provider.id,
    providerLabel: info?.providerLabel || config.provider.label,
    model: info?.model || null,
    visionModel: info?.visionModel || null,
    keyEnv: config.provider.keyEnv,
    docsUrl: config.provider.docs,
    limits: {
      maxMessageChars: config.maxMessageChars,
      maxHistoryMessages: config.maxHistoryMessages,
      maxImageBytes: config.maxImageBytes,
    },
    time: new Date().toISOString(),
  });
});

export default router;
