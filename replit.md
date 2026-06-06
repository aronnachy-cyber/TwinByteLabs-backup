# SP4RK Discord Bot Dashboard

A full-stack Discord bot management dashboard.

## Stack
- **Frontend**: React 18 + Vite (port 5000)
- **Backend**: Express + WebSocket (port 3001)
- **Bot**: discord.js v14
- **Database**: PostgreSQL (persistent)

## Start
The workflow `Start application` runs `start.sh` which launches both the API server (port 3001) and Vite frontend (port 5000).

## Environment Variables
Set these to connect your Discord bot:
- `DISCORD_TOKEN` — your bot token
- `DISCORD_CLIENT_ID` — your application client ID

## Pages
- `/dashboard` — Overview, stats, recent logs
- `/settings` — Server settings (syncs with bot commands)
- `/logs` — Spark logs (real-time)
- `/action-logs` — Action audit trail
- `/analytics` — Usage analytics
- `/owner` — Owner panel with 5 tabs

## Bot Commands
- `/set-log-channel #channel` — Sets log channel, syncs to dashboard immediately
- `/set-prefix !` — Sets command prefix
- `/stats` — Server statistics
- `/owner` — Owner panel info
- `/help` — All commands

## User Preferences
- Dark theme with Discord-inspired color palette
