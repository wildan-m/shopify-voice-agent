/**
 * Postmark email transport.
 */

export async function sendEmail({ to, subject, body }) {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  if (!token) {
    return { delivered: false, reason: 'postmark_not_configured' };
  }

  const response = await fetch('https://api.postmarkapp.com/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Postmark-Server-Token': token,
      Accept: 'application/json',
    },
    body: JSON.stringify({
      From: 'hello@tallgrassbooks.example',
      To: to,
      Subject: subject,
      TextBody: body,
      MessageStream: 'outbound',
    }),
  });

  if (!response.ok) {
    throw new Error(`postmark ${response.status}`);
  }
  return { delivered: true };
}
