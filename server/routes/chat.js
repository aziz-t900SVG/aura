import { Router } from 'express';
import { config, isConfigured } from '../config.js';
import { HttpError, asyncRoute } from '../lib/http.js';
import { sanitizeImage, sanitizeMessages, sanitizeMode } from '../lib/validate.js';
import { rateLimit } from '../lib/rateLimit.js';
import { requireAccess } from '../lib/access.js';
import { systemPromptFor } from '../lib/prompts.js';
import { streamCompletion } from '../services/ai.js';

const router = Router();
const limiter = rateLimit();

const NOT_CONFIGURED = {
  code: 'not_configured',
  message:
    `Aura is online, but no AI credential is set yet. Add ${config.provider.keyEnv} to the server environment and reload this page.`,
};

function requireConfig() {
  if (!isConfigured()) throw new HttpError(503, NOT_CONFIGURED.code, NOT_CONFIGURED.message);
}

function openStream(res) {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();
}

const send = (res, payload) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

async function runCompletion({ req, res, messages, mode, imageDataUrl }) {
  const controller = new AbortController();
  // The response closing means the browser went away. (Listening on `req`
  // would abort as soon as the request body finished arriving.)
  const onClose = () => { if (!res.writableEnded) controller.abort(); };
  res.on('close', onClose);

  openStream(res);
  send(res, { type: 'start', mode });

  try {
    const { text, usage, model } = await streamCompletion({
      messages,
      instructions: systemPromptFor(mode),
      imageDataUrl,
      signal: controller.signal,
      onDelta: (delta) => send(res, { type: 'delta', text: delta }),
    });
    send(res, { type: 'done', text, usage, model });
  } catch (error) {
    if (controller.signal.aborted) return;
    const message = error instanceof HttpError ? error.message : 'The AI request failed.';
    const code = error instanceof HttpError ? error.code : 'openai_failed';
    console.error('[aura] chat error:', code, message);
    send(res, { type: 'error', code, message });
  } finally {
    res.off('close', onClose);
    res.end();
  }
}

router.post('/chat', requireAccess, limiter, asyncRoute(async (req, res) => {
  requireConfig();
  const messages = sanitizeMessages(req.body?.messages);
  const mode = sanitizeMode(req.body?.mode);
  await runCompletion({ req, res, messages, mode });
}));

router.post('/vision', requireAccess, limiter, asyncRoute(async (req, res) => {
  requireConfig();
  const question = String(req.body?.question || '').trim() || 'Describe what you see in this image.';
  const messages = sanitizeMessages([
    ...(Array.isArray(req.body?.messages) ? req.body.messages : []),
    { role: 'user', content: question.slice(0, config.maxMessageChars) },
  ]);
  const image = sanitizeImage(req.body?.image);
  await runCompletion({ req, res, messages, mode: 'vision', imageDataUrl: image.dataUrl });
}));

export default router;
