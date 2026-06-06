require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const { initDb } = require('./db');

const guildsRouter = require('./routes/guilds');
const settingsRouter = require('./routes/settings');
const logsRouter = require('./routes/logs');
const analyticsRouter = require('./routes/analytics');
const actionLogsRouter = require('./routes/actionLogs');

const app = express();
const server = http.createServer(app);

// WebSocket server for real-time updates
const wss = new WebSocket.Server({ server });
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('close', () => clients.delete(ws));
});

function broadcast(data) {
  const msg = JSON.stringify(data);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

// Attach broadcast to app so routes can use it
app.set('broadcast', broadcast);

app.use(cors());
app.use(express.json());

app.use('/api/guilds', guildsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/logs', logsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/action-logs', actionLogsRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'SP4RK API', ts: Date.now() });
});

const PORT = process.env.API_PORT || 3001;

initDb().then(() => {
  server.listen(PORT, 'localhost', () => {
    console.log(`[SP4RK] API server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('[SP4RK] Failed to init DB:', err);
  process.exit(1);
});
