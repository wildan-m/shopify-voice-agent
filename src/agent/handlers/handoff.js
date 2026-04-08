export async function handleHandoff(_slots, { session }) {
  session.metadata = session.metadata || {};
  session.metadata.handoff_requested = true;
  return {
    text:
      'Of course. I will transfer you to a staff member now. If nobody picks up, leave your number and we will call you back within the hour.',
    should_end: true,
  };
}
