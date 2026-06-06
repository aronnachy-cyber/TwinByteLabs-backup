#!/usr/bin/env bash
# SP4RK startup script
# Loads .env, then starts the API server and Vite frontend concurrently.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load .env if present
if [ -f "$ROOT/.env" ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +o allexport
fi

API_PORT="${API_PORT:-3001}"
CLIENT_PORT="${CLIENT_PORT:-5000}"

echo "[SP4RK] Starting API server on port $API_PORT..."
cd "$ROOT/server" && node index.js &
API_PID=$!

echo "[SP4RK] Waiting for API to be ready..."
for i in $(seq 1 10); do
  if curl -sf "http://localhost:$API_PORT/api/health" > /dev/null 2>&1; then
    echo "[SP4RK] API is ready."
    break
  fi
  sleep 1
done

echo "[SP4RK] Starting Vite frontend on port $CLIENT_PORT..."
cd "$ROOT/client" && npm run dev &
CLIENT_PID=$!

# Wait for either process to exit and clean up the other
wait -n "$API_PID" "$CLIENT_PID" 2>/dev/null || true
kill "$API_PID" "$CLIENT_PID" 2>/dev/null || true
