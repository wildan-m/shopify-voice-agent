# Tallgrass Voice - Bookshop Voice Concierge

Tallgrass Voice is the voice concierge widget and backend used on the
Tallgrass Books website (an independent UK bookshop). It lets customers
tap a microphone button and ask questions like "do you have anything new
in by Ali Smith?" or "what's open on Sunday?" and get a spoken reply,
with a follow-up text message if the customer opts in.

The backend handles conversation state, routes caller intents through a
small intent classifier, looks up book and order data, and fans out
follow-up messages via SMS and email.

## What's in the box

- A drop-in web widget (`public/widget.js` + `public/widget.css`) that a
  Shopify theme can include with a single `<script>` tag
- An Express backend (`src/server.js`) exposing the voice and webhook routes
- An intent router (`src/agent/intent-router.js`) that maps transcribed
  voice input to one of a fixed set of intents
- Handlers for each intent (`src/agent/handlers/`)
- A follow-up dispatcher (`src/agent/followup.js`) that queues SMS and
  email messages via Twilio and Postmark
- Session storage (`src/session-store.js`) that keeps conversation turns
  keyed by session id (in-memory by default; Redis adapter included)
- A small analytics layer (`src/analytics.js`) that writes conversation
  events to a SQLite file so the shop owner can see what people are asking

## Not a demo

This is the real widget we run at `voice.tallgrassbooks.example`. The
voice provider (Retell) drives the audio leg; this service is the
business logic layer the voice provider calls via webhooks.

## Setup

```bash
npm install
cp .env.example .env
npm run migrate       # creates the analytics.sqlite file
npm run dev
```

## Environment variables

| Name                      | What it's for                                     |
| ------------------------- | ------------------------------------------------- |
| `PORT`                    | HTTP port (default 3000)                          |
| `RETELL_WEBHOOK_SECRET`   | Shared secret for Retell webhook HMAC             |
| `OPENAI_API_KEY`          | Intent classifier LLM calls                       |
| `TWILIO_ACCOUNT_SID`      | Outbound SMS follow-up                            |
| `TWILIO_AUTH_TOKEN`       | "                                                 |
| `TWILIO_FROM_NUMBER`      | "                                                 |
| `POSTMARK_SERVER_TOKEN`   | Email follow-up                                   |
| `CATALOG_API_URL`         | Storefront API endpoint used for book lookups     |
| `STOREFRONT_TOKEN`        | Storefront API access token                       |
| `SESSION_STORE`           | `memory` or `redis`                               |
| `REDIS_URL`               | Redis connection string if `SESSION_STORE=redis`  |

## Routes

| Method | Path                        | Purpose                                      |
| ------ | --------------------------- | -------------------------------------------- |
| POST   | `/voice/turn`               | Webhook called by the voice provider with a new transcribed utterance. Returns the agent's reply text plus any intent metadata. |
| POST   | `/voice/session/start`      | Creates a new session and returns a token    |
| POST   | `/voice/session/end`        | Marks a session closed, triggers follow-up   |
| GET    | `/widget/config`            | Widget pulls its config (voice name, colors) |
| GET    | `/analytics/daily`          | Daily rollup of intent counts (JSON)         |
| POST   | `/hooks/shopify/order`      | Shopify order webhook used to close the loop on "did my order ship yet" |

## Intent routing

The intent router calls an LLM with a compact prompt that lists the
supported intents and returns one plus its slots. We deliberately keep
the intent set small so behaviour stays predictable:

- `book.search` - customer asks about a title, author, or topic
- `book.recommend` - customer wants a recommendation
- `order.status` - customer asks where their order is
- `shop.hours` - customer asks about opening hours
- `shop.events` - customer asks about events or book clubs
- `handoff.human` - customer asks to speak to a person

Each handler lives in `src/agent/handlers/<intent>.js` and exports a
`handle(slots, context)` function that returns the spoken reply plus any
follow-up actions.

## Follow-up dispatcher

When a session ends, the dispatcher looks at the recorded turns and
decides whether to send a follow-up SMS or email. Rules:

1. If the customer asked about a book and left a phone number, text them
   a link to the product page.
2. If the customer asked about an order and the order is pending, send
   an email that will re-fire when the order ships.
3. Otherwise, do nothing.

Rules live in `src/agent/followup-rules.js` as a plain array so the
shop owner can edit them without rewriting the dispatcher.

## Analytics dashboard

The analytics layer writes every turn to `analytics.sqlite`. A tiny
dashboard page at `/analytics` shows:

- Calls per day
- Intent distribution
- Average session length
- Top searched titles
- Handoff rate (how often customers asked for a human)

## Testing

```bash
npm test
```

The test suite covers the intent router, each handler, the follow-up
rules, and the Retell webhook signature check.

## Deploying

The service runs on any Node 20+ host. We deploy to Fly.io with a tiny
512 MB machine and Redis for session storage. The widget is served from
the same origin behind a CDN.
