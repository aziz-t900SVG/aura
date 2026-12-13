export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (req, res) => {
  res.status(404).json({ error: { code: 'not_found', message: 'Resource not found.' } });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    try { res.end(); } catch { /* stream already closed */ }
    return;
  }
  const status = err instanceof HttpError ? err.status : 500;
  const code = err instanceof HttpError ? err.code : 'server_error';
  const message = err instanceof HttpError
    ? err.message
    : 'The server hit an unexpected problem. Please try again.';
  if (err instanceof HttpError) {
    if (status >= 500) console.warn('[aura]', code, message);
  } else {
    console.error('[aura] unexpected error', err);
  }
  res.status(status).json({ error: { code, message, details: err?.details } });
};

/** Wraps an async route so rejections reach the error handler. */
export const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
