/**
 * Express entry point for the Tallgrass Voice backend.
 *
 * Keep this file small - it only wires routers together and sets up
 * middleware. Business logic lives under src/agent/.
 */

import 'dotenv/config';
import express from 'express';
import { voiceRouter } from './routes/voice.js';
import { widgetRouter } from './routes/widget.js';
import { analyticsRouter } from './routes/analytics.js';
import { shopifyHooksRouter } from './routes/shopify-hooks.js';
import { errorHandler } from './middleware/error-handler.js';
import { logger } from './logger.js';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Store the raw body on requests that will be HMAC-verified. Every other
// route gets normal JSON parsing.
app.use(
  express.json({
    limit: '128kb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.use(express.static('public'));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/voice', voiceRouter);
app.use('/widget', widgetRouter);
app.use('/analytics', analyticsRouter);
app.use('/hooks/shopify', shopifyHooksRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`Tallgrass Voice listening on :${PORT}`);
});
