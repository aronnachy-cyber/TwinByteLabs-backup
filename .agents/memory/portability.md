---
name: Portability refactor
description: How the project was made portable — env var strategy, config validation, Docker setup.
---

All config lives in environment variables. `server/config.js` is the single place that reads and validates them — it calls `process.exit(1)` with a clear message if required vars are missing. `server/index.js` loads dotenv first, then requires config.

**API_BASE_URL** env var overrides the bot's API target — required for Docker (use `http://api:3001/api`) and remote deployments. Defaults to `http://localhost:{API_PORT}/api`.

**Why:** Prevents silent fallbacks hiding misconfiguration; makes Docker and GitHub Actions trivial to set up.

**How to apply:** Any new env var must be: (1) added to `server/config.js`, (2) added to `.env.example` with a comment, (3) documented in the README table.
