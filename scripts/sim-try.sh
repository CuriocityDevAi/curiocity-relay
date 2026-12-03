#!/usr/bin/env bash
exec "$(dirname "$0")/sim-boot.sh" "${1:-sample-toy}" "${@:2}"
