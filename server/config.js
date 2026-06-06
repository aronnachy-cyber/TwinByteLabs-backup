'use strict';

/**
 * Central configuration with validation.
 * All runtime values come from environment variables.
 * Hard failures on missing required vars so errors are obvious.
 */

const REQUIRED_VARS = ['DATABASE_URL'];

const missing = REQUIRED_VARS.filter(k => !process.env[k]);
if (missing.length > 0) {
  console.error('\n[SP4RK] ❌  Missing required environment variables:');
  missing.forEach(k => console.error(`         ${k}`));
  console.error('\n  Copy .env.example → .env and fill in the values.\n');
  process.exit(1);
}

const config = {
  nodeEnv:    process.env.NODE_ENV || 'development',
  port:       parseInt(process.env.API_PORT || '3001', 10),
  databaseUrl: process.env.DATABASE_URL,

  // SSL for Postgres: off in dev, on in production
  dbSsl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,

  // CORS: allow everything in dev, explicit list in prod
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map(s => s.trim())
    : '*',

  discord: {
    token:    process.env.DISCORD_TOKEN    || null,
    clientId: process.env.DISCORD_CLIENT_ID || null,
  },

  // The bot needs to reach the API. Override with API_BASE_URL in Docker/prod.
  apiBaseUrl: process.env.API_BASE_URL ||
    `http://localhost:${process.env.API_PORT || 3001}/api`,
};

module.exports = config;
