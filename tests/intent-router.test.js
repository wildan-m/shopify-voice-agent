import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyIntent } from '../src/agent/intent-router.js';

test('classifies opening hours by keyword', async () => {
  const result = await classifyIntent('What time are you open today?');
  assert.equal(result.intent, 'shop.hours');
});

test('classifies order status and extracts order id', async () => {
  const result = await classifyIntent('Where is my order #12345?');
  assert.equal(result.intent, 'order.status');
  assert.equal(result.slots.order_id, '12345');
});

test('classifies book search and extracts author', async () => {
  const result = await classifyIntent('Do you have anything new in by Ali Smith?');
  assert.equal(result.intent, 'book.search');
  assert.equal(result.slots.author, 'Ali Smith');
});

test('classifies handoff requests', async () => {
  const result = await classifyIntent('I want to talk to a real person.');
  assert.equal(result.intent, 'handoff.human');
});

test('returns unknown for off-topic utterances', async () => {
  const result = await classifyIntent('Hello how are you today');
  assert.equal(result.intent, 'unknown');
});
