#!/usr/bin/env bash
DIR="$(cd "$(dirname "$0")" && pwd)"
PID_FILE="$DIR/.pid"
if [ -f "$PID_FILE" ]; then
  PID=$(cat "$PID_FILE")
  kill "$PID" 2>/dev/null && echo "stopped pid $PID" || echo "already stopped"
  rm -f "$PID_FILE"
else
  pkill -f "sim-sample-bulb/server.mjs" 2>/dev/null && echo "stopped" || echo "not running"
fi
