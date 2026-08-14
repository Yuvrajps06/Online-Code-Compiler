#!/usr/bin/env bash
set -euo pipefail

curl -sS -X POST 'http://localhost:3000/submit?wait=true' \
  -H 'content-type: application/json' \
  -d '{"language":"python","source_code":"import sys\nprint(\"Hello, \" + sys.stdin.read().strip())","stdin":"world","time_limit":2000,"memory_limit":128}'
