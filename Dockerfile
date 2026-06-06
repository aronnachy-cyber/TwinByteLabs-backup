# ── Stage 1: Build the React frontend ───────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY client/package*.json ./client/
RUN cd client && npm ci

COPY client/ ./client/
# Copy env example so Vite can read API_PORT during build
COPY .env.example .env
RUN cd client && npm run build

# ── Stage 2: Production image ────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Install server dependencies
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

# Install bot dependencies
COPY bot/package*.json ./bot/
RUN cd bot && npm ci --omit=dev

# Copy source
COPY server/ ./server/
COPY bot/    ./bot/

# Copy built frontend into server's public dir for static serving
COPY --from=builder /app/client/dist ./server/public

# Add static file serving to the server at this path if desired,
# or serve with nginx — see docker-compose.yml.

EXPOSE 3001

ENV NODE_ENV=production

CMD ["node", "server/index.js"]
