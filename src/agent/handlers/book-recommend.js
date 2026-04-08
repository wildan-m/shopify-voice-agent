import { getRecommendations } from '../catalog.js';

export async function handleBookRecommend(slots, { session }) {
  const seed = slots.title || slots.author || slots.topic;
  const recommendations = await getRecommendations(seed, 3);

  if (recommendations.length === 0) {
    return {
      text:
        "I would love to recommend something - could you tell me a book or author you have enjoyed recently?",
    };
  }

  session.metadata = session.metadata || {};
  session.metadata.last_recommendations = recommendations;

  const list = recommendations.map((r) => `${r.title} by ${r.author}`).join(', ');
  const lead = seed ? `Based on ${seed}` : 'From our recommendation shelf this week';
  return {
    text: `${lead}, you might enjoy: ${list}. Would you like me to reserve any of these?`,
  };
}
