/**
 * Follow-up dispatcher.
 *
 * Walks the session metadata against FOLLOW_UP_RULES, queues each matching
 * action to the SMS or email transport, and persists a record so the
 * Shopify order webhook can close the loop later.
 */

import { FOLLOW_UP_RULES } from './followup-rules.js';
import { sendSms } from './channels/sms.js';
import { sendEmail } from './channels/email.js';
import { recordFollowUp, findOpenFollowUpsByEmail, closeFollowUp } from '../analytics.js';
import { logger } from '../logger.js';

export async function scheduleFollowUp(session) {
  const actions = [];
  for (const rule of FOLLOW_UP_RULES) {
    try {
      if (rule.match(session)) {
        actions.push({ rule: rule.name, ...rule.action(session) });
      }
    } catch (err) {
      logger.warn('follow-up rule failed', { rule: rule.name, error: err.message });
    }
  }

  for (const action of actions) {
    try {
      if (action.channel === 'sms') {
        await sendSms({ to: action.to, body: action.body });
      } else if (action.channel === 'email') {
        await sendEmail({
          to: action.to,
          subject: action.subject,
          body: action.body,
        });
      }
      recordFollowUp({
        session_id: session.id,
        rule: action.rule,
        channel: action.channel,
        target: action.to,
        state: 'sent',
      });
    } catch (err) {
      logger.error('follow-up dispatch failed', {
        rule: action.rule,
        error: err.message,
      });
      recordFollowUp({
        session_id: session.id,
        rule: action.rule,
        channel: action.channel,
        target: action.to,
        state: 'failed',
      });
    }
  }
}

/**
 * Called from the Shopify order webhook when an order moves to fulfilled.
 * Closes any open "email_pending_order" rows and sends the shipped email.
 */
export async function onOrderFulfilled({ order_id, email }) {
  const open = findOpenFollowUpsByEmail(email, 'email_pending_order');
  for (const row of open) {
    try {
      await sendEmail({
        to: email,
        subject: `Order ${order_id} has shipped`,
        body:
          `Hi,\n\nGood news - order ${order_id} just left the shop. Thanks for supporting Tallgrass Books.\n\nTallgrass Books`,
      });
      closeFollowUp(row.id);
    } catch (err) {
      logger.error('order fulfilled email failed', { error: err.message });
    }
  }
}
