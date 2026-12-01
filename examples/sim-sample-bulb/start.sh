#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
SIM_CLOCK_MODE="${SIM_CLOCK_MODE:-tick}" node "$DIR/server.mjs" &
echo $! > "$DIR/.pid"
echo "bulb server started (pid $!)"
