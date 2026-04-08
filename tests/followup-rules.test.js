import test from 'node:test';
import assert from 'node:assert/strict';
import { FOLLOW_UP_RULES } from '../src/agent/followup-rules.js';

function findRule(name) {
  return FOLLOW_UP_RULES.find((r) => r.name === name);
}

test('sms_book_link fires when a book was mentioned and phone is known', () => {
  const rule = findRule('sms_book_link');
  const session = {
    history: [],
    metadata: {
      last_book: { title: 'Piranesi', author: 'Susanna Clarke', url: 'https://x' },
      phone_number: '+441234567',
    },
  };
  assert.equal(rule.match(session), true);
  const action = rule.action(session);
  assert.equal(action.channel, 'sms');
  assert.match(action.body, /Piranesi/);
});

test('email_pending_order fires only for pending orders', () => {
  const rule = findRule('email_pending_order');
  const pending = {
    history: [],
    metadata: { last_order: { id: '12346', status: 'pending' }, email: 'x@y.z' },
  };
  const fulfilled = {
    history: [],
    metadata: { last_order: { id: '12345', status: 'fulfilled' }, email: 'x@y.z' },
  };
  assert.equal(rule.match(pending), true);
  assert.equal(rule.match(fulfilled), false);
});

test('email_handoff_summary fires when handoff flagged and staff email exists', () => {
  const rule = findRule('email_handoff_summary');
  const session = {
    history: [{ transcript: 'I need a person' }],
    metadata: { handoff_requested: true, email: 'customer@y.z' },
  };
  assert.equal(rule.match(session), true);
  const action = rule.action(session);
  assert.equal(action.to, 'staff@tallgrassbooks.example');
});
