import { Router } from 'express';
import { config, isConfigured } from '../config.js';
import { providerInfo } from '../services/ai.js';
import { isAuthorized, accessRequired } from '../lib/access.js';
import { budgetSnapshot } from '../lib/rateLimit.js';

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
    accessRequired: accessRequired(),
    authorized: isAuthorized(req),
    budget: budgetSnapshot(),
    limits: {
      maxMessageChars: config.maxMessageChars,
      maxHistoryMessages: config.maxHistoryMessages,
      maxImageBytes: config.maxImageBytes,
    },
    time: new Date().toISOString(),
  });
});

export default router;
