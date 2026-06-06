'use strict';

const { Pool } = require('pg');
const config = require('../config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.dbSsl,
  // Sensible connection pool defaults for local + production
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('connect', () => {
  if (config.nodeEnv !== 'test') {
    console.log('[DB] Connected to PostgreSQL');
  }
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected client error:', err.message);
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS guilds (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      icon         TEXT,
      owner_id     TEXT,
      member_count INTEGER DEFAULT 0,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      updated_at   TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS guild_settings (
      guild_id          TEXT PRIMARY KEY REFERENCES guilds(id) ON DELETE CASCADE,
      log_channel_id    TEXT,
      prefix            TEXT DEFAULT '!',
      welcome_channel_id TEXT,
      mute_role_id      TEXT,
      auto_mod          BOOLEAN DEFAULT false,
      anti_spam         BOOLEAN DEFAULT false,
      extra             JSONB DEFAULT '{}',
      updated_at        TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS spark_logs (
      id         SERIAL PRIMARY KEY,
      guild_id   TEXT REFERENCES guilds(id) ON DELETE CASCADE,
      level      TEXT NOT NULL DEFAULT 'info',
      message    TEXT NOT NULL,
      meta       JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS action_logs (
      id          SERIAL PRIMARY KEY,
      guild_id    TEXT REFERENCES guilds(id) ON DELETE CASCADE,
      actor_id    TEXT,
      actor_name  TEXT,
      action_type TEXT NOT NULL,
      target      TEXT,
      details     TEXT,
      source      TEXT DEFAULT 'dashboard',
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id         SERIAL PRIMARY KEY,
      guild_id   TEXT REFERENCES guilds(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      value      INTEGER DEFAULT 1,
      meta       JSONB DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_spark_logs_guild   ON spark_logs(guild_id);
    CREATE INDEX IF NOT EXISTS idx_action_logs_guild  ON action_logs(guild_id);
    CREATE INDEX IF NOT EXISTS idx_analytics_guild    ON analytics_events(guild_id);
    CREATE INDEX IF NOT EXISTS idx_analytics_type     ON analytics_events(event_type);
  `);
  console.log('[DB] Schema ready');
}

module.exports = { pool, initDb };
