/**
 * Tiny structured logger. Intentionally avoids pulling in pino/winston for
 * a widget service this small. Swap this for a real logger if the app
 * ever needs structured sinks or log shipping.
 */

function emit(level, message, context = {}) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    message,
    ...context,
  });
  if (level === 'error') {
    process.stderr.write(line + '\n');
  } else {
    process.stdout.write(line + '\n');
  }
}

export const logger = {
  info: (message, context) => emit('info', message, context),
  warn: (message, context) => emit('warn', message, context),
  error: (message, context) => emit('error', message, context),
};
