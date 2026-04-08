import { lookupOrder } from '../catalog.js';

export async function handleOrderStatus(slots, { session }) {
  if (!slots.order_id) {
    return {
      text:
        "Sure - what's the order number? It's usually a five or six digit number on your confirmation email.",
    };
  }

  const order = await lookupOrder(slots.order_id);
  if (!order) {
    return {
      text: `I can't find order ${slots.order_id}. Double check the number and try again, or I can hand you over to a staff member.`,
    };
  }

  session.metadata = session.metadata || {};
  session.metadata.last_order = order;

  if (order.status === 'fulfilled') {
    return {
      text: `Order ${order.id} shipped ${order.shipped_on_human}. It should be with you any day now.`,
    };
  }
  if (order.status === 'pending') {
    return {
      text: `Order ${order.id} is being packed. I will send you an email the moment it leaves the shop.`,
    };
  }
  return {
    text: `Order ${order.id} is currently ${order.status}. Would you like me to put you through to a staff member?`,
  };
}
