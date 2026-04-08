/**
 * Intent router.
 *
 * We intentionally use a tiny LLM prompt with a fixed intent list rather
 * than a generalist tool-calling loop. That gives us predictable behaviour
 * and lets every handler be a normal JavaScript function.
 *
 * If the LLM returns something we don't recognise, we fall back to a
 * keyword classifier so the widget never goes silent.
 */

const INTENTS = [
  'book.search',
  'book.recommend',
  'order.status',
  'shop.hours',
  'shop.events',
  'handoff.human',
  'small_talk',
  'unknown',
];

const KEYWORD_RULES = [
  { intent: 'shop.hours', keywords: ['open', 'opening', 'close', 'closing', 'hours'] },
  { intent: 'order.status', keywords: ['order', 'track', 'parcel', 'shipped', 'delivery'] },
  { intent: 'shop.events', keywords: ['event', 'book club', 'reading', 'signing'] },
  { intent: 'handoff.human', keywords: ['human', 'real person', 'someone', 'staff'] },
  { intent: 'book.recommend', keywords: ['recommend', 'suggest', 'similar to', 'like'] },
  { intent: 'book.search', keywords: ['do you have', 'looking for', 'book by', 'new in', 'stock'] },
];

/**
 * @param {string} utterance
 * @param {Array} history
 * @returns {Promise<{intent: string, slots: object, confidence: number}>}
 */
export async function classifyIntent(utterance, history = []) {
  const keywordHit = classifyByKeywords(utterance);
  if (keywordHit.confidence >= 0.6) {
    return keywordHit;
  }

  // Fall through to the LLM classifier. In production this calls the
  // OpenAI chat completions endpoint with a short prompt; here we stub it
  // so tests don't need network access.
  try {
    const llmResult = await callLlmClassifier(utterance, history);
    if (llmResult && INTENTS.includes(llmResult.intent)) {
      return { ...llmResult, confidence: llmResult.confidence ?? 0.7 };
    }
  } catch {
    /* fall through to keyword result */
  }

  return keywordHit;
}

function classifyByKeywords(utterance) {
  const lower = utterance.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    for (const keyword of rule.keywords) {
      if (lower.includes(keyword)) {
        return {
          intent: rule.intent,
          slots: extractSlots(rule.intent, utterance),
          confidence: 0.75,
        };
      }
    }
  }
  return { intent: 'unknown', slots: {}, confidence: 0.2 };
}

function extractSlots(intent, utterance) {
  if (intent === 'book.search') {
    const byMatch = utterance.match(/by\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
    const titleMatch = utterance.match(/called\s+"?([^"?.]+)"?/i);
    return {
      title: titleMatch ? titleMatch[1].trim() : null,
      author: byMatch ? byMatch[1].trim() : null,
    };
  }
  if (intent === 'order.status') {
    const orderMatch = utterance.match(/#?(\d{4,})/);
    return { order_id: orderMatch ? orderMatch[1] : null };
  }
  return {};
}

async function callLlmClassifier(utterance, history) {
  // Real implementation calls OpenAI with a system prompt that lists
  // INTENTS and asks for strict JSON. Stubbed for offline tests.
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }
  const body = {
    model: 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `Classify the user utterance into exactly one of: ${INTENTS.join(
          ', '
        )}. Return JSON with fields intent, slots, confidence.`,
      },
      ...history.slice(-6).map((turn) => ({
        role: 'user',
        content: turn.transcript,
      })),
      { role: 'user', content: utterance },
    ],
  };
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  const data = await response.json();
  try {
    return JSON.parse(data.choices?.[0]?.message?.content || '');
  } catch {
    return null;
  }
}
