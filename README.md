# ⚡ SP4RK — Discord Bot Dashboard

A full-stack dashboard for managing your Discord bot. Real-time settings sync, spark logs, action audit trail, analytics, and an owner control panel — all wired directly to slash commands.

---

## Features

| Feature | Details |
|---|---|
| **Server Selection** | Pick any Discord server the bot is in; all data loads per-server |
| **Settings Sync** | `/set-log-channel`, `/set-prefix` → instant dashboard update via WebSocket |
| **Spark Logs** | Real-time bot activity log with level filters |
| **Action Logs** | Audit trail for every command and dashboard change |
| **Analytics** | Daily activity charts, top commands, member join/leave tracking |
| **Owner Panel** | 5-tab admin panel (Overview, Guilds, Audit, Config, Danger Zone) |
| **Persistent DB** | PostgreSQL — survives restarts and redeployments |

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite (port `5000`) |
| Backend | Express + WebSocket (`ws`) (port `3001`) |
| Bot | discord.js v14 |
| Database | PostgreSQL 16 |

---

## External Services Required

| Service | Purpose | Required? |
|---|---|---|
| **PostgreSQL** | Persistent storage for all data | ✅ Yes |
| **Discord Application** | Bot token + slash command registration | For bot only |

No other cloud services, paid APIs, or Replit infrastructure are needed.

---

## Quick Start (Local)

### Prerequisites

- **Node.js ≥ 18** — [nodejs.org](https://nodejs.org)
- **PostgreSQL 14+** — [postgresql.org](https://www.postgresql.org/download/) or via Docker
- **npm ≥ 9**

### 1 — Clone and install

```bash
git clone https://github.com/your-org/sp4rk.git
cd sp4rk
npm run install:all
```

### 2 — Configure environment

```bash
cp .env.example .env
```

Open `.env` and set:

```dotenv
DATABASE_URL=postgresql://postgres:password@localhost:5432/sp4rk
DISCORD_TOKEN=your-bot-token          # optional — dashboard works without it
DISCORD_CLIENT_ID=your-client-id      # optional
```

### 3 — Create the database

```sql
-- In psql or pgAdmin:
CREATE DATABASE sp4rk;
```

The schema is applied automatically on first startup.

### 4 — Start

```bash
# API + Dashboard (no bot)
npm run dev

# API + Dashboard + Bot
npm run dev:all
```

Open **http://localhost:5000**.

---

## Quick Start (Docker)

Docker Compose spins up PostgreSQL, the API, and the frontend in one command.

```bash
cp .env.example .env
# Fill in DISCORD_TOKEN etc. in .env

# Dashboard + API only:
docker compose up --build

# Include the bot:
docker compose --profile bot up --build
```

Open **http://localhost:5000**.

The database is persisted in a named Docker volume (`postgres_data`).

---

## Project Structure

```
sp4rk/
├── bot/                 # Discord bot (discord.js)
│   ├── index.js         # Slash commands, event tracking
│   └── package.json
├── client/              # React + Vite frontend
│   ├── src/
│   │   ├── components/  # Sidebar, GuildSelector
│   │   ├── pages/       # Dashboard, Settings, Logs, Analytics, OwnerPanel
│   │   ├── App.jsx      # Router + global context
│   │   └── index.css
│   └── vite.config.js
├── server/              # Express API + WebSocket
│   ├── config.js        # Centralised env var validation
│   ├── db/index.js      # PostgreSQL pool + schema init
│   ├── routes/          # guilds, settings, logs, actionLogs, analytics
│   └── index.js
├── .env.example         # All required variables documented
├── docker-compose.yml   # Local full-stack setup
├── Dockerfile
├── start.sh             # Single-command startup (loads .env)
└── README.md
```

---

## Environment Variables

All configuration is done through environment variables. See [`.env.example`](.env.example) for the full reference.

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | — | PostgreSQL connection string **(required)** |
| `DISCORD_TOKEN` | — | Discord bot token (required for bot features) |
| `DISCORD_CLIENT_ID` | — | Discord application ID (for slash command registration) |
| `API_PORT` | `3001` | Port for the Express API server |
| `CLIENT_PORT` | `5000` | Port for the Vite dev server |
| `NODE_ENV` | `development` | `development` or `production` |
| `CORS_ORIGINS` | `*` | Comma-separated allowed CORS origins (set in production) |
| `API_BASE_URL` | `http://localhost:{API_PORT}/api` | Override API base URL for Docker / remote deployments |

---

## Bot Setup

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications)
2. Create a new application → Bot → copy the **Token** → set as `DISCORD_TOKEN`
3. Copy the **Application ID** → set as `DISCORD_CLIENT_ID`
4. Enable **Privileged Gateway Intents**: Server Members, Message Content
5. Invite the bot with scopes: `bot`, `applications.commands`
6. Start the bot — slash commands register automatically on startup

---

## Available Scripts

```bash
npm run install:all    # Install all dependencies (root + server + client + bot)
npm run dev            # Start API + dashboard (development)
npm run dev:all        # Start API + dashboard + bot (development)
npm run dev:server     # Start API server only
npm run dev:client     # Start Vite frontend only
npm run dev:bot        # Start bot only
npm run build          # Build the React frontend for production
```

---

## API Endpoints

All endpoints are prefixed with `/api`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/guilds` | List all registered guilds |
| `POST` | `/api/guilds/upsert` | Register / update a guild (called by bot) |
| `GET` | `/api/settings/:guildId` | Get settings for a guild |
| `PATCH` | `/api/settings/:guildId` | Update settings (syncs to bot via WS) |
| `GET` | `/api/logs/:guildId` | Get spark logs |
| `POST` | `/api/logs/:guildId` | Add a spark log |
| `DELETE` | `/api/logs/:guildId` | Clear spark logs |
| `GET` | `/api/action-logs/:guildId` | Get action audit logs |
| `POST` | `/api/action-logs/:guildId` | Add an action log |
| `GET` | `/api/analytics/:guildId` | Get analytics summary |
| `POST` | `/api/analytics/:guildId` | Track an analytics event |

---

## Slash Commands

| Command | Description |
|---|---|
| `/set-log-channel #channel` | Set log channel — syncs to dashboard immediately |
| `/set-prefix !` | Set command prefix |
| `/stats` | Show server statistics |
| `/owner` | Owner panel info |
| `/help` | All available commands |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make changes and test locally with `npm run dev`
4. Commit: `git commit -m "feat: my feature"`
5. Push and open a pull request

The CI pipeline (GitHub Actions) will automatically:
- Install all dependencies
- Build the React frontend
- Start the API against a real PostgreSQL instance
- Verify the health endpoint

---

## License

MIT
