/**
 * Follow-up dispatch rules.
 *
 * Each rule has a `match(session)` predicate and an `action(session)`
 * that returns a plain object describing what to send. The dispatcher
 * runs rules in order until one fires, or until every rule is considered
 * and the "fall_through" option lets more than one rule fire.
 */

export const FOLLOW_UP_RULES = [
  {
    name: 'sms_book_link',
    match(session) {
      if (!session.metadata?.last_book) return false;
      if (!session.metadata?.phone_number) return false;
      return true;
    },
    action(session) {
      const book = session.metadata.last_book;
      return {
        channel: 'sms',
        to: session.metadata.phone_number,
        body: `Hi from Tallgrass Books - here's the link to ${book.title} by ${book.author}: ${book.url}`,
      };
    },
  },
  {
    name: 'email_pending_order',
    match(session) {
      const order = session.metadata?.last_order;
      return Boolean(order && order.status === 'pending' && session.metadata?.email);
    },
    action(session) {
      const order = session.metadata.last_order;
      return {
        channel: 'email',
        to: session.metadata.email,
        subject: `Order ${order.id} update coming soon`,
        body:
          `Hi,\n\nThanks for asking about order ${order.id}. We will email you again the moment it ships from the shop.\n\nTallgrass Books`,
      };
    },
  },
  {
    name: 'email_handoff_summary',
    match(session) {
      return session.metadata?.handoff_requested === true && session.metadata?.email;
    },
    action(session) {
      const lastTurn = session.history.at(-1);
      return {
        channel: 'email',
        to: 'staff@tallgrassbooks.example',
        subject: 'Handoff requested from voice concierge',
        body: `The voice concierge handed off a caller. Last transcript: ${lastTurn?.transcript || ''}`,
      };
    },
  },
];
