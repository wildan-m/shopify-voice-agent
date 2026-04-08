/**
 * Shopify order webhook handler.
 *
 * When an order transitions to fulfilled, we look up any open follow-up
 * records for the customer's email and trigger the "your order shipped"
 * email so the voice session loop is closed automatically.
 */

import { Router } from 'express';
import { onOrderFulfilled } from '../agent/followup.js';

export const shopifyHooksRouter = Router();

shopifyHooksRouter.post('/order', async (req, res) => {
  const { order_id, email, fulfillment_status } = req.body || {};
  if (!order_id || !email) {
    return res.status(400).json({ error: 'missing_fields' });
  }
  if (fulfillment_status === 'fulfilled') {
    await onOrderFulfilled({ order_id, email });
  }
  res.json({ ok: true });
});
