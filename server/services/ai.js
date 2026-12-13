import { config } from '../config.js';
import { HttpError } from '../lib/http.js';

/**
 * Provider adapters.
 *
 * Two wire formats cover everything we need:
 *  - `responses`  OpenAI Responses API (/responses)
 *  - `chat`       OpenAI-compatible Chat Completions (/chat/completions), which
 *                 is how Gemini is reached at
 *                 https://generativelanguage.googleapis.com/v1beta/openai
 *
 * Switching provider is one environment variable (AI_PROVIDER); routes, prompts
 * and the frontend never change.
 */

const ADAPTERS = {
  responses: {
    endpoint: () => `${config.baseUrl}/responses`,
    body: ({ model, messages, instructions, imageDataUrl, stream }) => ({
      model,
      instructions,
      input: toResponsesInput(messages, imageDataUrl),
      max_output_tokens: config.maxOutputTokens,
      stream,
    }),
    frame: (event) => {
      switch (event.type) {
        case 'response.output_text.delta':
          return event.delta ? { type: 'delta', text: event.delta } : null;
        case 'response.completed':
          return { type: 'done', usage: event.response?.usage || null };
        case 'response.failed':
          return { type: 'error', message: event.response?.error?.message || 'The model failed to answer.' };
        case 'error':
          return { type: 'error', message: event.message || 'The model stream reported an error.' };
        default:
          return null;
      }
    },
  },

  chat: {
    endpoint: () => `${config.baseUrl}/chat/completions`,
    body: ({ model, messages, instructions, imageDataUrl, stream }) => ({
      model,
      messages: toChatMessages(messages, instructions, imageDataUrl),
      max_tokens: config.maxOutputTokens,
      stream,
    }),
    frame: (event) => {
      if (event.error) return { type: 'error', message: event.error.message || 'The model returned an error.' };
      const choice = event.choices?.[0];
      if (!choice) return event.usage ? { type: 'usage', usage: event.usage } : null;
      const delta = choice.delta?.content;
      if (delta) return { type: 'delta', text: delta };
      if (choice.finish_reason) return { type: 'done', usage: event.usage || null };
      return null;
    },
  },
};

const DONE_TOKEN = '[DONE]';
const adapter = () => ADAPTERS[config.provider.adapter] || ADAPTERS.chat;

function toResponsesInput(messages, imageDataUrl) {
  const items = messages.map((message) => ({
    role: message.role,
    content: message.role === 'user'
      ? [{ type: 'input_text', text: message.content }]
      : [{ type: 'output_text', text: message.content }],
  }));
  if (imageDataUrl) {
    items[items.length - 1].content.push({ type: 'input_image', image_url: imageDataUrl });
  }
  return items;
}

function toChatMessages(messages, instructions, imageDataUrl) {
  const list = [{ role: 'system', content: instructions }];
  messages.forEach((message, index) => {
    const isLast = index === messages.length - 1;
    if (message.role === 'user' && isLast && imageDataUrl) {
      list.push({
        role: 'user',
        content: [
          { type: 'text', text: message.content },
          { type: 'image_url', image_url: { url: imageDataUrl } },
        ],
      });
    } else {
      list.push({ role: message.role, content: message.content });
    }
  });
  return list;
}

function mapApiError(status, payload) {
  const apiMessage = payload?.error?.message || payload?.message || '';
  const statusWord = payload?.error?.status || payload?.error?.code || '';

  if (status === 401 || status === 403) {
    return new HttpError(502, 'ai_auth', `The server's ${config.provider.label} credential was rejected. Check ${config.provider.keyEnv}.`, apiMessage);
  }
  if (status === 429) {
    return new HttpError(429, 'ai_rate_limited', `${config.provider.label} is rate limiting right now (free tiers have per-minute quotas). Try again in a moment.`, apiMessage);
  }
  if (status === 503 || /UNAVAILABLE|overloaded|high demand/i.test(`${statusWord} ${apiMessage}`)) {
    return new HttpError(503, 'ai_busy', `${config.provider.label} is busy right now. Try again in a few seconds.`, apiMessage);
  }
  if (status === 404) {
    return new HttpError(502, 'ai_model', `The model is not available for this ${config.provider.label} key.`, apiMessage);
  }
  if (status >= 500) {
    return new HttpError(502, 'ai_unavailable', `${config.provider.label} is temporarily unavailable.`, apiMessage);
  }
  return new HttpError(400, 'ai_bad_request', apiMessage || 'The AI request was rejected.', apiMessage || undefined);
}

/* ------------------------------------------------------------------ *
 * Model selection
 * ------------------------------------------------------------------ */

const normaliseId = (id) => String(id || '').replace(/^models\//, '');

const isChatModel = (id) => {
  const lower = id.toLowerCase();
  return !(config.provider.exclude || []).some((blocked) => lower.includes(blocked));
};

let catalogue = null;
let catalogueAt = 0;
const CATALOGUE_TTL = 10 * 60 * 1000;
let lastGoodModel = null;

/**
 * Ordered list of models to try. The provider's own catalogue is consulted so a
 * deprecated or unavailable model never breaks the app; an explicit AI_MODEL
 * pins one model and disables the fallback list.
 */
export async function modelCandidates({ refresh = false } = {}) {
  if (config.modelOverride) return [config.modelOverride];
  if (!refresh && catalogue && Date.now() - catalogueAt < CATALOGUE_TTL) return catalogue;

  let ids = [];
  try {
    const response = await fetch(`${config.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${config.apiKey}` },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const payload = await response.json();
      ids = (payload.data || []).map((model) => normaliseId(model.id)).filter(Boolean).filter(isChatModel);
    }
  } catch {
    /* offline listing: fall back to the configured default */
  }

  const preference = config.provider.preference || [];
  const ordered = [
    ...preference.filter((id) => ids.includes(id)),
    ...ids.filter((id) => !preference.includes(id)),
  ];

  catalogue = ordered.length ? ordered : [config.provider.defaultModel];
  catalogueAt = Date.now();
  return catalogue;
}

export async function providerInfo() {
  if (!config.apiKey) {
    return { provider: config.provider.id, providerLabel: config.provider.label, adapter: config.provider.adapter, model: null, visionModel: null };
  }
  const [first] = await modelCandidates().catch(() => [config.provider.defaultModel]);
  const model = lastGoodModel || first;
  return {
    provider: config.provider.id,
    providerLabel: config.provider.label,
    adapter: config.provider.adapter,
    model,
    visionModel: config.visionModelOverride || model,
  };
}

/* ------------------------------------------------------------------ *
 * Streaming with fallback
 * ------------------------------------------------------------------ */

/**
 * Streams a completion, invoking onDelta(text) per chunk.
 *
 * Free tiers answer 503 for busy models, so each request walks an ordered list
 * of models until one starts answering. Retries only happen before the first
 * token reaches the browser, so the client never sees duplicated text.
 * A watchdog abandons a model that never starts (free tiers can stall).
 */
export async function streamCompletion({ messages, instructions, imageDataUrl, signal, onDelta }) {
  const wire = adapter();
  const candidates = (await modelCandidates()).slice(0, 3);
  let lastError = null;

  for (const model of candidates) {
    if (signal?.aborted) break;

    const controller = new AbortController();
    const relay = () => controller.abort();
    signal?.addEventListener('abort', relay);

    let text = '';
    let usage = null;
    let watchdog = setTimeout(() => {
      if (!text) controller.abort();
    }, config.firstTokenTimeoutMs);

    try {
      const response = await fetch(wire.endpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
        body: JSON.stringify(wire.body({ model, messages, instructions, imageDataUrl, stream: true })),
        signal: controller.signal,
      });

      if (!response.ok) {
        let payload = null;
        try { payload = await response.json(); } catch { /* non-JSON error body */ }
        if (response.status === 404) {
          catalogue = null;
        }
        throw mapApiError(response.status, payload);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const consume = (raw) => {
        if (!raw || raw === DONE_TOKEN) return;
        let event;
        try { event = JSON.parse(raw); } catch { return; }
        const parsed = wire.frame(event);
        if (!parsed) return;
        if (parsed.type === 'delta') {
          if (!text) clearTimeout(watchdog);
          text += parsed.text;
          onDelta(parsed.text);
        } else if (parsed.type === 'usage' || parsed.type === 'done') {
          usage = parsed.usage || usage;
        } else if (parsed.type === 'error') {
          throw new HttpError(502, 'ai_failed', parsed.message);
        }
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let boundary;
        while ((boundary = buffer.indexOf('\n\n')) !== -1) {
          const chunk = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          for (const line of chunk.split('\n')) {
            if (line.startsWith('data:')) consume(line.slice(5).trim());
          }
        }
      }

      if (text) {
        lastGoodModel = model;
        return { text: text.trim(), usage, model };
      }
      lastError = new HttpError(502, 'ai_empty', 'The model returned an empty answer.');
    } catch (error) {
      if (signal?.aborted) throw error;
      if (text) throw error;
      lastError = error instanceof HttpError
        ? error
        : new HttpError(502, 'ai_unavailable', 'The AI service could not be reached.');
      if (controller.signal.aborted) {
        lastError = new HttpError(504, 'ai_timeout', 'The model took too long to start answering.');
      }
    } finally {
      clearTimeout(watchdog);
      watchdog = null;
      signal?.removeEventListener('abort', relay);
    }
  }

  if (signal?.aborted) throw new HttpError(499, 'aborted', 'The request was cancelled.');
  throw lastError || new HttpError(502, 'ai_unavailable', 'No model was available to answer.');
}
