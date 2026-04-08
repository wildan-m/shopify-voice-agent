/**
 * Handler dispatcher. Each intent has a dedicated handler module so the
 * reply logic stays easy to read and test.
 */

import { handleBookSearch } from './book-search.js';
import { handleBookRecommend } from './book-recommend.js';
import { handleOrderStatus } from './order-status.js';
import { handleShopHours } from './shop-hours.js';
import { handleShopEvents } from './shop-events.js';
import { handleHandoff } from './handoff.js';

const HANDLERS = {
  'book.search': handleBookSearch,
  'book.recommend': handleBookRecommend,
  'order.status': handleOrderStatus,
  'shop.hours': handleShopHours,
  'shop.events': handleShopEvents,
  'handoff.human': handleHandoff,
};

/**
 * @param {{ intent: string, slots: object }} classification
 * @param {{ session: object }} context
 * @returns {Promise<{ text: string, should_end?: boolean }>}
 */
export async function handleIntent(classification, context) {
  const handler = HANDLERS[classification.intent];
  if (!handler) {
    return {
      text:
        "I'm not sure I caught that - you can ask about a book, an order, opening hours, or say 'speak to a person' any time.",
    };
  }
  return handler(classification.slots || {}, context);
}
