/**
 * Analytics rollup routes. The shop owner hits these from a simple
 * dashboard page to see what customers are asking about.
 */

import { Router } from 'express';
import { dailyRollup, topQueries } from '../analytics.js';

export const analyticsRouter = Router();

analyticsRouter.get('/daily', (_req, res) => {
  res.json({ days: dailyRollup(14) });
});

analyticsRouter.get('/top-queries', (_req, res) => {
  res.json({ queries: topQueries(20) });
});
