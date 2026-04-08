/**
 * Widget config endpoint. The drop-in widget pulls its runtime options
 * from here at boot so the shop owner can change the voice name or theme
 * without redeploying the storefront.
 */

import { Router } from 'express';

export const widgetRouter = Router();

widgetRouter.get('/config', (_req, res) => {
  res.json({
    shop_name: 'Tallgrass Books',
    voice: {
      provider: 'retell',
      voice_id: 'jade-warm-uk',
      display_name: 'Jade',
    },
    theme: {
      primary: '#2d4a32',
      accent: '#c98f4a',
      radius: 12,
    },
    prompts: {
      launch_button: 'Ask Jade',
      listening_hint: 'Listening... ask about books, orders, or hours.',
    },
    features: {
      sms_follow_up: true,
      email_follow_up: true,
      handoff_to_human: true,
    },
  });
});
