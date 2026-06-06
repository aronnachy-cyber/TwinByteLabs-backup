#!/bin/bash
ROOT="$(cd "$(dirname "$0")" && pwd)"

# Start API server in background
cd "$ROOT/server" && node index.js &
SERVER_PID=$!

sleep 2

# Start Vite frontend
cd "$ROOT/client" && npm run dev
