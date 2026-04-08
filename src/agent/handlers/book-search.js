import { searchCatalog } from '../catalog.js';

export async function handleBookSearch(slots, { session }) {
  const query = [slots.title, slots.author].filter(Boolean).join(' ');
  if (!query) {
    return {
      text:
        "Sure, which book are you looking for? You can give me a title, an author, or both.",
    };
  }

  const results = await searchCatalog(query, 3);
  if (results.length === 0) {
    return {
      text: `I couldn't find anything matching ${query}. Would you like me to put a request in with the buying team?`,
    };
  }

  // Stash the top result so follow-up can reference it later.
  session.metadata = session.metadata || {};
  session.metadata.last_book = results[0];

  if (results.length === 1) {
    const book = results[0];
    return {
      text: `Yes, we have ${book.title} by ${book.author} in stock at ${formatPrice(book.price)}. Would you like me to reserve a copy?`,
    };
  }

  const list = results
    .slice(0, 3)
    .map((b) => `${b.title} by ${b.author}`)
    .join(', ');
  return {
    text: `We have a few that match: ${list}. Would you like me to tell you more about any of them?`,
  };
}

function formatPrice(cents) {
  if (cents == null) return 'the usual shop price';
  return `£${(cents / 100).toFixed(2)}`;
}
