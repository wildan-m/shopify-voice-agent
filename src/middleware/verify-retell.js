/**
 * HMAC verification for Retell voice webhooks.
 *
 * Retell signs every payload with a shared secret; rejecting unsigned
 * requests prevents anyone from calling the turn handler directly and
 * running up OpenAI bills or spoofing conversations.
 */

import crypto from 'node:crypto';

export function verifyRetellSignature(req, res, next) {
  const secret = process.env.RETELL_WEBHOOK_SECRET;
  if (!secret) {
    return res.status(500).json({ error: 'webhook_secret_missing' });
  }

  const signature = req.get('x-retell-signature') || '';
  if (!signature || !req.rawBody) {
    return res.status(401).json({ error: 'missing_signature' });
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(req.rawBody)
    .digest('hex');

  const ok = signature.length === expected.length && crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );

  if (!ok) {
    return res.status(401).json({ error: 'bad_signature' });
  }

  next();
}
