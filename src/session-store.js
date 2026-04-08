/**
 * Session storage abstraction.
 *
 * Two adapters ship: an in-memory Map for development and a Redis hash
 * adapter for production. The interface is intentionally small: create,
 * get, appendTurn, close.
 */

import crypto from 'node:crypto';

class MemorySessionStore {
  constructor() {
    this.sessions = new Map();
  }

  async create({ caller_hint } = {}) {
    const id = crypto.randomUUID();
    const session = {
      id,
      created_at: new Date().toISOString(),
      closed_at: null,
      caller_hint: caller_hint || null,
      history: [],
      metadata: {},
    };
    this.sessions.set(id, session);
    return session;
  }

  async get(id) {
    return this.sessions.get(id) || null;
  }

  async appendTurn(id, turn) {
    const session = this.sessions.get(id);
    if (!session) return;
    session.history.push(turn);
    // Keep the recent history bounded so the intent classifier payload
    // never bloats the LLM call.
    if (session.history.length > 20) {
      session.history = session.history.slice(-20);
    }
  }

  async close(id) {
    const session = this.sessions.get(id);
    if (session) {
      session.closed_at = new Date().toISOString();
    }
  }

  async setMetadata(id, patch) {
    const session = this.sessions.get(id);
    if (!session) return;
    session.metadata = { ...session.metadata, ...patch };
  }
}

/**
 * Redis adapter is implemented as a thin wrapper around a generic
 * key-value driver, but the default build ships without a redis client
 * to keep the dependency footprint small. Inject a driver by assigning
 * `sessionStore.driver = myRedisClient`.
 */
class RedisSessionStore {
  constructor(driver) {
    this.driver = driver;
  }

  _key(id) {
    return `voice:session:${id}`;
  }

  async create({ caller_hint } = {}) {
    const id = crypto.randomUUID();
    const session = {
      id,
      created_at: new Date().toISOString(),
      closed_at: null,
      caller_hint: caller_hint || null,
      history: [],
      metadata: {},
    };
    await this.driver.set(this._key(id), JSON.stringify(session), 'EX', 60 * 60);
    return session;
  }

  async get(id) {
    const raw = await this.driver.get(this._key(id));
    return raw ? JSON.parse(raw) : null;
  }

  async appendTurn(id, turn) {
    const session = await this.get(id);
    if (!session) return;
    session.history.push(turn);
    if (session.history.length > 20) {
      session.history = session.history.slice(-20);
    }
    await this.driver.set(this._key(id), JSON.stringify(session), 'EX', 60 * 60);
  }

  async close(id) {
    const session = await this.get(id);
    if (!session) return;
    session.closed_at = new Date().toISOString();
    await this.driver.set(this._key(id), JSON.stringify(session), 'EX', 60 * 5);
  }

  async setMetadata(id, patch) {
    const session = await this.get(id);
    if (!session) return;
    session.metadata = { ...session.metadata, ...patch };
    await this.driver.set(this._key(id), JSON.stringify(session), 'EX', 60 * 60);
  }
}

export const sessionStore =
  process.env.SESSION_STORE === 'redis'
    ? new RedisSessionStore(null)
    : new MemorySessionStore();
