#!/usr/bin/env node
/**
 * scripts/seed.js
 * Populates the database with realistic sample data so you can test the
 * full dashboard without a live Discord bot.
 *
 * Safe to run multiple times — uses INSERT … ON CONFLICT DO NOTHING.
 *
 *   node scripts/seed.js
 *   node scripts/seed.js --clear   (wipe all data first)
 */
'use strict';

require('dotenv').config();

const { Pool } = require('pg');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('\n[seed] ERROR: DATABASE_URL is not set.\n');
  process.exit(1);
}

const pool = new Pool({
  connectionString: url,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

const CLEAR = process.argv.includes('--clear');

const GUILDS = [
  { id: '111111111111111111', name: 'SP4RK Testing Server', icon: null, owner_id: '999000000000000001', member_count: 42 },
  { id: '222222222222222222', name: 'Dev Community',        icon: null, owner_id: '999000000000000002', member_count: 318 },
  { id: '333333333333333333', name: 'Gaming Lounge',        icon: null, owner_id: '999000000000000003', member_count: 1204 },
];

const LOG_MESSAGES = [
  { level: 'info',    message: 'Bot started successfully' },
  { level: 'info',    message: 'Registered 6 slash commands' },
  { level: 'info',    message: 'User joined the server' },
  { level: 'warn',    message: 'Rate limit hit on REST API' },
  { level: 'info',    message: 'Log channel updated via /set-log-channel' },
  { level: 'error',   message: 'Failed to fetch member data' },
  { level: 'info',    message: 'Prefix changed to !' },
  { level: 'info',    message: 'Auto-mod triggered on message' },
  { level: 'warn',    message: 'Anti-spam flagged repeated messages' },
  { level: 'info',    message: '/stats command used' },
];

const ACTION_TYPES = ['settings_update', 'prefix_change', 'log_channel_set', 'member_kick', 'member_ban', 'role_assign'];
const ACTORS = [
  { id: '999000000000000001', name: 'ServerAdmin' },
  { id: '999000000000000002', name: 'ModeratorBob' },
  { id: '999000000000000003', name: 'OwnerAlice' },
];

const EVENT_TYPES = ['message_sent', 'command_used', 'member_join', 'member_leave', 'voice_join', 'reaction_added'];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function hoursAgo(n) {
  return new Date(Date.now() - n * 3600 * 1000).toISOString();
}

async function run() {
  const client = await pool.connect();
  try {
    if (CLEAR) {
      console.log('[seed] Clearing existing data...');
      await client.query(`
        DELETE FROM analytics_events;
        DELETE FROM action_logs;
        DELETE FROM spark_logs;
        DELETE FROM guild_settings;
        DELETE FROM guilds;
      `);
    }

    console.log('[seed] Inserting guilds...');
    for (const g of GUILDS) {
      await client.query(
        `INSERT INTO guilds (id, name, icon, owner_id, member_count)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
        [g.id, g.name, g.icon, g.owner_id, g.member_count],
      );
      await client.query(
        `INSERT INTO guild_settings (guild_id, prefix, auto_mod, anti_spam)
         VALUES ($1,'!',false,false) ON CONFLICT (guild_id) DO NOTHING`,
        [g.id],
      );
    }

    console.log('[seed] Inserting spark logs...');
    for (const g of GUILDS) {
      for (let i = 0; i < 20; i++) {
        const log = randItem(LOG_MESSAGES);
        await client.query(
          `INSERT INTO spark_logs (guild_id, level, message, created_at)
           VALUES ($1,$2,$3,$4)`,
          [g.id, log.level, log.message, hoursAgo(randInt(0, 72))],
        );
      }
    }

    console.log('[seed] Inserting action logs...');
    for (const g of GUILDS) {
      for (let i = 0; i < 15; i++) {
        const actor = randItem(ACTORS);
        const type  = randItem(ACTION_TYPES);
        await client.query(
          `INSERT INTO action_logs (guild_id, actor_id, actor_name, action_type, target, details, source, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,'dashboard',$7)`,
          [g.id, actor.id, actor.name, type, `target_${randInt(1000, 9999)}`, `Auto-seeded: ${type}`, hoursAgo(randInt(0, 168))],
        );
      }
    }

    console.log('[seed] Inserting analytics events (30 days)...');
    for (const g of GUILDS) {
      for (let day = 0; day < 30; day++) {
        for (const type of EVENT_TYPES) {
          const ts = new Date(Date.now() - day * 86400 * 1000).toISOString();
          await client.query(
            `INSERT INTO analytics_events (guild_id, event_type, value, created_at)
             VALUES ($1,$2,$3,$4)`,
            [g.id, type, randInt(1, 50), ts],
          );
        }
      }
    }

    console.log('[seed] ✅  Seed complete.');
    console.log('       Open the dashboard and select a server to see data.');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch(err => {
  console.error('[seed] FAILED:', err.message);
  process.exit(1);
});
