/**
 * Browser-side API client. Talks only to AURA's own backend; the OpenAI
 * credential never reaches this code.
 */

export class ApiError extends Error {
  constructor(code, message, status = 0) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function readError(response) {
  let payload = null;
  try { payload = await response.json(); } catch { /* empty body */ }
  const code = payload?.error?.code || 'request_failed';
  const message = payload?.error?.message || `Request failed (${response.status}).`;
  return new ApiError(code, message, response.status);
}

export async function submitAccessCode(code) {
  const response = await fetch('/api/access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  if (!response.ok) throw await readError(response);
  return response.json();
}

export async function getHealth() {
  const response = await fetch('/api/health', { headers: { Accept: 'application/json' } });
  if (!response.ok) throw await readError(response);
  return response.json();
}

/**
 * Streams an answer from the backend (SSE).
 * onDelta receives incremental text; onDone receives the final text and usage.
 */
export async function streamChat({ messages, mode = 'chat', image, signal, onDelta, onDone }) {
  const endpoint = image ? '/api/vision' : '/api/chat';
  const body = image
    ? { image, question: messages[messages.length - 1]?.content || '', messages: messages.slice(0, -1) }
    : { messages, mode };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) throw await readError(response);
  if (!response.body) throw new ApiError('stream_unsupported', 'This browser cannot stream responses.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let final = null;
  let failure = null;

  const handle = (payload) => {
    if (payload.type === 'delta') {
      text += payload.text;
      onDelta?.(payload.text, text);
    } else if (payload.type === 'done') {
      final = payload;
    } else if (payload.type === 'error') {
      failure = new ApiError(payload.code || 'openai_failed', payload.message || 'The AI request failed.');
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
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw) continue;
        try { handle(JSON.parse(raw)); } catch { /* ignore malformed frame */ }
      }
    }
  }

  if (failure) throw failure;
  onDone?.({ text: final?.text ?? text, usage: final?.usage ?? null });
  return { text: final?.text ?? text, usage: final?.usage ?? null };
}
