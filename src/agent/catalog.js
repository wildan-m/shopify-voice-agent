/**
 * Catalog and order lookup client.
 *
 * In production this hits the Shopify Storefront GraphQL API for book
 * searches and the Admin REST API for orders. For local development and
 * tests we ship an in-memory fixture so the rest of the app can be
 * exercised without credentials.
 */

const FIXTURE_BOOKS = [
  {
    id: 'bk_001',
    title: 'Autumn',
    author: 'Ali Smith',
    price: 1299,
    url: 'https://tallgrassbooks.example/books/autumn',
    tags: ['seasonal quartet', 'literary fiction'],
  },
  {
    id: 'bk_002',
    title: 'Winter',
    author: 'Ali Smith',
    price: 1299,
    url: 'https://tallgrassbooks.example/books/winter',
    tags: ['seasonal quartet', 'literary fiction'],
  },
  {
    id: 'bk_003',
    title: 'The Overstory',
    author: 'Richard Powers',
    price: 1499,
    url: 'https://tallgrassbooks.example/books/the-overstory',
    tags: ['literary fiction', 'nature'],
  },
  {
    id: 'bk_004',
    title: 'Piranesi',
    author: 'Susanna Clarke',
    price: 1099,
    url: 'https://tallgrassbooks.example/books/piranesi',
    tags: ['literary fiction', 'speculative'],
  },
];

const FIXTURE_EVENTS = [
  {
    id: 'ev_001',
    title: 'Poetry Open Mic',
    date: '2026-04-15T19:00:00Z',
    date_human: 'Wednesday evening',
  },
  {
    id: 'ev_002',
    title: 'Book club: The Overstory',
    date: '2026-04-20T19:30:00Z',
    date_human: 'next Monday',
  },
];

const FIXTURE_ORDERS = new Map([
  ['12345', { id: '12345', status: 'fulfilled', shipped_on_human: 'yesterday' }],
  ['12346', { id: '12346', status: 'pending' }],
]);

export async function searchCatalog(query, limit = 5) {
  if (!query) return [];
  const lower = query.toLowerCase();
  return FIXTURE_BOOKS
    .filter(
      (b) =>
        b.title.toLowerCase().includes(lower) ||
        b.author.toLowerCase().includes(lower)
    )
    .slice(0, limit);
}

export async function getRecommendations(seed, limit = 3) {
  if (!seed) {
    return FIXTURE_BOOKS.slice(0, limit);
  }
  const lower = seed.toLowerCase();
  const matched = FIXTURE_BOOKS.find(
    (b) =>
      b.title.toLowerCase().includes(lower) ||
      b.author.toLowerCase().includes(lower)
  );
  if (!matched) {
    return FIXTURE_BOOKS.slice(0, limit);
  }
  const targetTags = new Set(matched.tags);
  return FIXTURE_BOOKS
    .filter((b) => b.id !== matched.id && b.tags.some((t) => targetTags.has(t)))
    .slice(0, limit);
}

export async function lookupOrder(orderId) {
  return FIXTURE_ORDERS.get(String(orderId)) || null;
}

export async function upcomingEvents(limit = 3) {
  return FIXTURE_EVENTS.slice(0, limit);
}
