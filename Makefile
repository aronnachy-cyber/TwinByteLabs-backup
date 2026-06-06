# SP4RK — convenience targets for local development
# Requires: Node 18+, npm, PostgreSQL running (or Docker)

.PHONY: install setup seed dev dev-all build clean docker-up docker-down help

# ── Default ──────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "  SP4RK Dashboard — available targets"
	@echo ""
	@echo "  make install     Install all dependencies (root + server + client + bot)"
	@echo "  make setup       Create .env from .env.example and initialise DB schema"
	@echo "  make seed        Seed the database with sample data"
	@echo "  make dev         Start API + frontend (hot-reload)"
	@echo "  make dev-all     Start API + frontend + Discord bot"
	@echo "  make build       Build the React frontend for production"
	@echo "  make clean       Remove node_modules and dist directories"
	@echo ""
	@echo "  make docker-up   Start full stack with Docker Compose"
	@echo "  make docker-down Stop Docker Compose stack"
	@echo ""

# ── Setup ─────────────────────────────────────────────────────────────────────
install:
	npm install
	cd server && npm install
	cd client && npm install
	cd bot    && npm install

setup: install
	@if [ ! -f .env ]; then \
	  cp .env.example .env; \
	  echo ""; \
	  echo "  ✅  Created .env from .env.example"; \
	  echo "  👉  Open .env and fill in DATABASE_URL (and DISCORD_TOKEN for the bot)"; \
	  echo ""; \
	else \
	  echo "  .env already exists — skipping copy"; \
	fi
	node scripts/setup-db.js

seed:
	node scripts/seed.js

seed-clear:
	node scripts/seed.js --clear

# ── Development ───────────────────────────────────────────────────────────────
dev:
	npm run dev

dev-all:
	bash start.sh --all

# ── Build ─────────────────────────────────────────────────────────────────────
build:
	cd client && npm run build

# ── Docker ────────────────────────────────────────────────────────────────────
docker-up:
	docker compose up --build

docker-down:
	docker compose down

# ── Clean ─────────────────────────────────────────────────────────────────────
clean:
	rm -rf node_modules server/node_modules client/node_modules bot/node_modules
	rm -rf client/dist
