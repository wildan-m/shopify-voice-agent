import test from 'node:test';
import assert from 'node:assert/strict';
import { handleIntent } from '../src/agent/handlers/index.js';

function makeSession() {
  return { id: 'test', history: [], metadata: {} };
}

test('book.search with no slots asks a clarifying question', async () => {
  const reply = await handleIntent(
    { intent: 'book.search', slots: {} },
    { session: makeSession() }
  );
  assert.match(reply.text, /which book/i);
});

test('book.search with author returns matching fixture book', async () => {
  const reply = await handleIntent(
    { intent: 'book.search', slots: { author: 'Ali Smith' } },
    { session: makeSession() }
  );
  assert.match(reply.text, /Autumn|Winter/);
});

test('order.status with no order_id asks for the number', async () => {
  const reply = await handleIntent(
    { intent: 'order.status', slots: {} },
    { session: makeSession() }
  );
  assert.match(reply.text, /order number/i);
});

test('order.status with known id returns fulfillment text', async () => {
  const reply = await handleIntent(
    { intent: 'order.status', slots: { order_id: '12345' } },
    { session: makeSession() }
  );
  assert.match(reply.text, /shipped/i);
});

test('handoff intent sets metadata flag and ends session', async () => {
  const session = makeSession();
  const reply = await handleIntent(
    { intent: 'handoff.human', slots: {} },
    { session }
  );
  assert.equal(session.metadata.handoff_requested, true);
  assert.equal(reply.should_end, true);
});

test('unknown intent falls back to fallback prompt', async () => {
  const reply = await handleIntent(
    { intent: 'something_weird', slots: {} },
    { session: makeSession() }
  );
  assert.match(reply.text, /not sure/i);
});
