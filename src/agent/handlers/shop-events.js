import { upcomingEvents } from '../catalog.js';

export async function handleShopEvents() {
  const events = await upcomingEvents(3);
  if (events.length === 0) {
    return { text: 'We have nothing scheduled this week, but keep an eye on our newsletter.' };
  }
  const list = events
    .map((e) => `${e.title} on ${e.date_human}`)
    .join(', ');
  return {
    text: `Coming up: ${list}. Would you like me to add your name to any of them?`,
  };
}
