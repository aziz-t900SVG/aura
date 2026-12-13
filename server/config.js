import 'dotenv/config';

const num = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

/**
 * Provider catalogue. Switching provider is a single environment change:
 *   AI_PROVIDER=gemini   (default, free tier, no card)
 *   AI_PROVIDER=openai   (paid, Responses API)
 *
 * Both speak the same internal adapter contract, so routes never change.
 */
export const PROVIDERS = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    adapter: 'chat',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyEnv: 'GEMINI_API_KEY',
    docs: 'https://aistudio.google.com/apikey',
    defaultModel: 'gemini-3.6-flash',
    // Tried in order until one answers; free tiers return 503 on busy models.
    preference: [
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-3.1-flash-lite',
      'gemini-2.5-flash-lite',
    ],
    // Models that cannot answer a chat completion (audio, image, embeddings...).
    exclude: ['tts', 'image', 'embedding', 'live', 'transcribe', 'omni', 'lyria', 'banana', 'veo', 'imagen', 'genie', 'robotics', 'computer-use', 'deep-research', 'decision', 'antigravity', 'gemma'],
  },
  openai: {
    id: 'openai',
    label: 'OpenAI',
    adapter: 'responses',
    baseUrl: 'https://api.openai.com/v1',
    keyEnv: 'OPENAI_API_KEY',
    docs: 'https://platform.openai.com/api-keys',
    defaultModel: 'gpt-4.1-mini',
    preference: ['gpt-4.1-mini', 'gpt-4o-mini', 'gpt-4.1'],
  },
};

const providerId = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
const provider = PROVIDERS[providerId] || PROVIDERS.gemini;

const firstKey = (...names) => {
  for (const name of names) {
    const value = (process.env[name] || '').trim();
    if (value) return value;
  }
  return '';
};

export const config = {
  port: num(process.env.PORT, 3000),
  host: process.env.HOST || '0.0.0.0',
  provider,
  apiKey: firstKey('AI_API_KEY', provider.keyEnv, 'GEMINI_API_KEY', 'OPENAI_API_KEY'),
  baseUrl: (process.env.AI_BASE_URL || provider.baseUrl).replace(/\/+$/, ''),
  modelOverride: (process.env.AI_MODEL || '').trim(),
  visionModelOverride: (process.env.AI_VISION_MODEL || '').trim(),
  maxMessageChars: num(process.env.MAX_MESSAGE_CHARS, 4000),
  maxHistoryMessages: num(process.env.MAX_HISTORY_MESSAGES, 24),
  maxImageBytes: num(process.env.MAX_IMAGE_BYTES, 6_000_000),
  rateLimitWindowMs: num(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
  rateLimitMax: num(process.env.RATE_LIMIT_MAX, 12),
  dailyLimit: num(process.env.DAILY_LIMIT, 600),
  accessCode: (process.env.ACCESS_CODE || '').trim(),
  maxOutputTokens: num(process.env.MAX_OUTPUT_TOKENS, 1600),
  firstTokenTimeoutMs: num(process.env.FIRST_TOKEN_TIMEOUT_MS, 20000),
};

/** True when a server-side credential is present. The value is never exposed. */
export const isConfigured = () => Boolean(config.apiKey);
