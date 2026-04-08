import { logger } from '../logger.js';

export function errorHandler(err, _req, res, _next) {
  logger.error('request failed', { error: err.message, stack: err.stack });
  if (res.headersSent) return;
  const status = err.status || 500;
  res.status(status).json({ error: err.publicMessage || 'internal_error' });
}
