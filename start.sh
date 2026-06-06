#!/usr/bin/env bash
# SP4RK startup script
# Compatible: bash 3.2+ (macOS), bash 5 (Linux), Git Bash (Windows)
# Usage:  bash start.sh          → API + frontend
#         bash start.sh --all    → API + frontend + bot

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ── Load .env if present ──────────────────────────────────────
if [ -f "$ROOT/.env" ]; then
  set -o allexport
  # shellcheck disable=SC1091
  source "$ROOT/.env"
  set +o allexport
fi

API_PORT="${API_PORT:-3001}"
CLIENT_PORT="${CLIENT_PORT:-5000}"
WITH_BOT=0
[[ "${1:-}" == "--all" ]] && WITH_BOT=1

# ── Cleanup on exit (works on bash 3.2+) ─────────────────────
PIDS=()
cleanup() {
  echo ""
  echo "[SP4RK] Shutting down all services..."
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

# ── Start API ─────────────────────────────────────────────────
echo "[SP4RK] Starting API server on port $API_PORT..."
cd "$ROOT/server" && node index.js &
API_PID=$!
PIDS+=("$API_PID")

# ── Wait for API health check ─────────────────────────────────
# Portable: 'seq' replaced with a C-style for-loop; no 'wait -n'
echo "[SP4RK] Waiting for API to be ready..."
READY=0
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -sf "http://localhost:$API_PORT/api/health" > /dev/null 2>&1; then
    echo "[SP4RK] API is ready."
    READY=1
    break
  fi
  # Bail early if the API process already died
  if ! kill -0 "$API_PID" 2>/dev/null; then
    echo "[SP4RK] ERROR: API process exited early — check your DATABASE_URL."
    exit 1
  fi
  sleep 1
done

if [ "$READY" -eq 0 ]; then
  echo "[SP4RK] WARNING: API did not respond in 10 s — starting frontend anyway."
fi

# ── Start frontend ────────────────────────────────────────────
echo "[SP4RK] Starting Vite frontend on port $CLIENT_PORT..."
cd "$ROOT/client" && npm run dev &
CLIENT_PID=$!
PIDS+=("$CLIENT_PID")

# ── Optionally start bot ──────────────────────────────────────
if [ "$WITH_BOT" -eq 1 ]; then
  echo "[SP4RK] Starting Discord bot..."
  cd "$ROOT/bot" && node index.js &
  BOT_PID=$!
  PIDS+=("$BOT_PID")
fi

echo "[SP4RK] All services running. Press Ctrl+C to stop."

# ── Portable process-watch loop (no 'wait -n', works on bash 3.2+) ──
# Exits as soon as ANY tracked process dies.
while true; do
  for pid in "${PIDS[@]}"; do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "[SP4RK] Process $pid exited — stopping all services."
      exit 0
    fi
  done
  sleep 2
done
