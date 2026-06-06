'use strict';

require('dotenv').config();

const config   = require('./config');
const express  = require('express');
const cors     = require('cors');
const http     = require('http');
const WebSocket = require('ws');
const { initDb } = require('./db');

const guildsRouter     = require('./routes/guilds');
const settingsRouter   = require('./routes/settings');
const logsRouter       = require('./routes/logs');
const analyticsRouter  = require('./routes/analytics');
const actionLogsRouter = require('./routes/actionLogs');

const app    = express();
const server = http.createServer(app);

// ── WebSocket for real-time dashboard updates ─────────────────
const wss     = new WebSocket.Server({ server, path: '/ws' });
const clients = new Set();

wss.on('connection', (ws, req) => {
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
  ws.on('error', (err) => console.error('[WS] client error:', err.message));
});

function broadcast(data) {
  const msg = JSON.stringify(data);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

app.set('broadcast', broadcast);

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
  origin: config.corsOrigins,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));

// ── Routes ────────────────────────────────────────────────────
app.use('/api/guilds',       guildsRouter);
app.use('/api/settings',     settingsRouter);
app.use('/api/logs',         logsRouter);
app.use('/api/analytics',    analyticsRouter);
app.use('/api/action-logs',  actionLogsRouter);

app.get('/api/health', (_req, res) => {
  res.json({
    status:  'ok',
    service: 'SP4RK API',
    version: '1.0.0',
    ts:      Date.now(),
  });
});

// 404 handler
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// ── Startup ───────────────────────────────────────────────────
initDb()
  .then(() => {
    server.listen(config.port, '0.0.0.0', () => {
      console.log(`[SP4RK] API server listening on http://0.0.0.0:${config.port}`);
    });
  })
  .catch(err => {
    console.error('[SP4RK] Failed to initialise database:', err.message);
    console.error('        Is DATABASE_URL correct and PostgreSQL reachable?');
    process.exit(1);
  });

// Graceful shutdown
function shutdown(signal) {
  console.log(`\n[SP4RK] ${signal} received — shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000);
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
