/**
 * Voice conversation routes.
 *
 * POST /voice/session/start - create a session, return a session id.
 * POST /voice/turn - handle one turn of the conversation. Called by the
 *   voice provider after each transcribed utterance.
 * POST /voice/session/end - close a session and fan out any follow-up
 *   messages.
 */

import { Router } from 'express';
import { verifyRetellSignature } from '../middleware/verify-retell.js';
import { classifyIntent } from '../agent/intent-router.js';
import { handleIntent } from '../agent/handlers/index.js';
import { sessionStore } from '../session-store.js';
import { scheduleFollowUp } from '../agent/followup.js';
import { recordTurn, recordSessionEnd } from '../analytics.js';

export const voiceRouter = Router();

voiceRouter.post('/session/start', async (req, res) => {
  const { caller_hint } = req.body || {};
  const session = await sessionStore.create({ caller_hint });
  res.json({ session_id: session.id, greeting: buildGreeting(caller_hint) });
});

voiceRouter.post('/turn', verifyRetellSignature, async (req, res) => {
  const { session_id, transcript } = req.body || {};
  if (!session_id || typeof transcript !== 'string') {
    return res.status(400).json({ error: 'missing_fields' });
  }

  const session = await sessionStore.get(session_id);
  if (!session) {
    return res.status(404).json({ error: 'unknown_session' });
  }

  const classification = await classifyIntent(transcript, session.history);
  const reply = await handleIntent(classification, { session });

  await sessionStore.appendTurn(session_id, {
    at: new Date().toISOString(),
    transcript,
    intent: classification.intent,
    slots: classification.slots,
    reply: reply.text,
  });

  recordTurn({
    session_id,
    intent: classification.intent,
    slots: classification.slots,
  });

  res.json({
    reply: reply.text,
    intent: classification.intent,
    slots: classification.slots,
    should_end: reply.should_end === true,
  });
});

voiceRouter.post('/session/end', async (req, res) => {
  const { session_id, reason } = req.body || {};
  const session = await sessionStore.get(session_id);
  if (!session) {
    return res.status(404).json({ error: 'unknown_session' });
  }

  await scheduleFollowUp(session);
  await sessionStore.close(session_id);
  recordSessionEnd({ session_id, reason: reason || 'natural' });

  res.json({ ok: true });
});

function buildGreeting(callerHint) {
  if (callerHint && callerHint.returning) {
    return "Welcome back to Tallgrass Books. What can I help you find?";
  }
  return "Hello, this is the Tallgrass Books assistant. What are you looking for today?";
}
