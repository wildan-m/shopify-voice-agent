/**
 * Analytics layer backed by SQLite.
 *
 * This module isolates the schema so the rest of the app never talks to
 * better-sqlite3 directly. We only import better-sqlite3 lazily so the
 * tests that don't touch analytics can run without native bindings.
 */

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

let db;

function getDb() {
  if (db) return db;
  const Database = require('better-sqlite3');
  const path = process.env.ANALYTICS_DB || './analytics.sqlite';
  db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS turns (
      id INTEGER PRIMARY KEY,
      session_id TEXT NOT NULL,
      at TEXT NOT NULL DEFAULT (datetime('now')),
      intent TEXT NOT NULL,
      slots_json TEXT
    );
    CREATE INDEX IF NOT EXISTS turns_day ON turns(substr(at, 1, 10));
    CREATE INDEX IF NOT EXISTS turns_intent ON turns(intent);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      ended_at TEXT NOT NULL DEFAULT (datetime('now')),
      reason TEXT
    );

    CREATE TABLE IF NOT EXISTS follow_ups (
      id INTEGER PRIMARY KEY,
      session_id TEXT NOT NULL,
      rule TEXT NOT NULL,
      channel TEXT NOT NULL,
      target TEXT NOT NULL,
      state TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      closed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS follow_ups_target ON follow_ups(target, rule, state);
  `);
  return db;
}

export function recordTurn({ session_id, intent, slots }) {
  try {
    getDb()
      .prepare(
        'INSERT INTO turns (session_id, intent, slots_json) VALUES (?, ?, ?)'
      )
      .run(session_id, intent, JSON.stringify(slots || {}));
  } catch {
    /* analytics must never break the main request */
  }
}

export function recordSessionEnd({ session_id, reason }) {
  try {
    getDb()
      .prepare('INSERT OR REPLACE INTO sessions (id, reason) VALUES (?, ?)')
      .run(session_id, reason || 'natural');
  } catch {
    /* ignore */
  }
}

export function recordFollowUp({ session_id, rule, channel, target, state }) {
  try {
    getDb()
      .prepare(
        'INSERT INTO follow_ups (session_id, rule, channel, target, state) VALUES (?, ?, ?, ?, ?)'
      )
      .run(session_id, rule, channel, target, state);
  } catch {
    /* ignore */
  }
}

export function findOpenFollowUpsByEmail(email, rule) {
  try {
    return getDb()
      .prepare(
        "SELECT * FROM follow_ups WHERE target = ? AND rule = ? AND state = 'sent' AND closed_at IS NULL"
      )
      .all(email, rule);
  } catch {
    return [];
  }
}

export function closeFollowUp(id) {
  try {
    getDb()
      .prepare("UPDATE follow_ups SET closed_at = datetime('now') WHERE id = ?")
      .run(id);
  } catch {
    /* ignore */
  }
}

export function dailyRollup(days = 14) {
  try {
    return getDb()
      .prepare(
        `SELECT substr(at, 1, 10) AS day, intent, COUNT(*) AS n
         FROM turns
         WHERE at >= datetime('now', ?)
         GROUP BY day, intent
         ORDER BY day DESC, n DESC`
      )
      .all(`-${days} days`);
  } catch {
    return [];
  }
}

export function topQueries(limit = 20) {
  try {
    return getDb()
      .prepare(
        "SELECT slots_json, COUNT(*) AS n FROM turns WHERE intent = 'book.search' GROUP BY slots_json ORDER BY n DESC LIMIT ?"
      )
      .all(limit);
  } catch {
    return [];
  }
}
