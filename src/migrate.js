/**
 * Bootstraps the analytics SQLite file. Running this is optional; the
 * analytics module also creates tables lazily on first write.
 */

import 'dotenv/config';
import { recordTurn } from './analytics.js';

// Force a no-op write so the lazy initializer creates the schema.
recordTurn({ session_id: '__bootstrap__', intent: 'noop', slots: {} });
process.stdout.write('Analytics schema ready.\n');
