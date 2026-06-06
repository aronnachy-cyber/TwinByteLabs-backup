#!/usr/bin/env node
/**
 * scripts/setup-db.js
 * Run once to initialise the database schema.
 * Works locally, in Docker, and in CI — anywhere DATABASE_URL is set.
 *
 *   node scripts/setup-db.js
 */
'use strict';

require('dotenv').config();

const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('\n[setup-db] ERROR: DATABASE_URL is not set.');
  console.error('  Copy .env.example → .env and fill in the value.\n');
  process.exit(1);
}

const pool = new Pool({
  connectionString: url,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function run() {
  console.log('[setup-db] Connecting to PostgreSQL...');
  const client = await pool.connect();
  try {
    console.log('[setup-db] Creating tables...');
    await client.query(`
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
        guild_id           TEXT PRIMARY KEY REFERENCES guilds(id) ON DELETE CASCADE,
        log_channel_id     TEXT,
        prefix             TEXT DEFAULT '!',
        welcome_channel_id TEXT,
        mute_role_id       TEXT,
        auto_mod           BOOLEAN DEFAULT false,
        anti_spam          BOOLEAN DEFAULT false,
        extra              JSONB DEFAULT '{}',
        updated_at         TIMESTAMPTZ DEFAULT NOW()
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

      CREATE INDEX IF NOT EXISTS idx_spark_logs_guild  ON spark_logs(guild_id);
      CREATE INDEX IF NOT EXISTS idx_action_logs_guild ON action_logs(guild_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_guild   ON analytics_events(guild_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_type    ON analytics_events(event_type);
    `);
    console.log('[setup-db] ✅  Schema ready.');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(err => {
  console.error('[setup-db] FAILED:', err.message);
  process.exit(1);
});
