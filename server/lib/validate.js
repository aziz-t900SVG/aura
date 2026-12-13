import { config } from '../config.js';
import { HttpError } from './http.js';

const ROLES = new Set(['user', 'assistant']);
const MODES = new Set(['chat', 'explain-math', 'explain-science', 'homework', 'summarize', 'questions', 'vision']);

export const MODE_LIST = [...MODES];

/**
 * Normalises a chat history coming from the browser:
 * - only user/assistant turns
 * - plain text only, trimmed, length-capped
 * - capped count, oldest turns dropped first
 * - must end with a user turn
 */
export function sanitizeMessages(raw, { maxMessages = config.maxHistoryMessages } = {}) {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new HttpError(400, 'invalid_messages', 'Send a non-empty "messages" array.');
  }

  const cleaned = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const role = String(item.role || '');
    if (!ROLES.has(role)) continue;
    if (typeof item.content !== 'string') continue;
    const content = item.content.trim();
    if (!content) continue;
    if (content.length > config.maxMessageChars) {
      throw new HttpError(
        413,
        'message_too_long',
        `Each message must be under ${config.maxMessageChars} characters.`,
      );
    }
    cleaned.push({ role, content });
  }

  if (cleaned.length === 0) {
    throw new HttpError(400, 'invalid_messages', 'No usable messages were found in the request.');
  }

  const trimmed = cleaned.slice(-maxMessages);
  if (trimmed[trimmed.length - 1].role !== 'user') {
    throw new HttpError(400, 'invalid_messages', 'The last message must come from the user.');
  }
  return trimmed;
}

export function sanitizeMode(raw) {
  const mode = String(raw || 'chat');
  return MODES.has(mode) ? mode : 'chat';
}

const IMAGE_PATTERN = /^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=\s]+)$/;

/** Accepts only an inline PNG/JPEG/WebP data URL within the configured size cap. */
export function sanitizeImage(raw) {
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'invalid_image', 'Send the captured frame as an image data URL.');
  }
  const match = raw.trim().match(IMAGE_PATTERN);
  if (!match) {
    throw new HttpError(415, 'invalid_image', 'Only PNG, JPEG or WebP images are accepted.');
  }
  const base64 = match[2].replace(/\s+/g, '');
  const bytes = Math.floor((base64.length * 3) / 4);
  if (bytes > config.maxImageBytes) {
    throw new HttpError(
      413,
      'image_too_large',
      `Images must be under ${Math.round(config.maxImageBytes / 1_000_000)} MB.`,
    );
  }
  return { dataUrl: `data:image/${match[1]};base64,${base64}`, bytes };
}
