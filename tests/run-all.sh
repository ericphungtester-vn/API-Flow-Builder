#!/usr/bin/env bash
# Runs every regression suite (Chrome headless via playwright-core). Run from the repo root: npm test
# Needs: npm install · a Chromium/Chrome that playwright-core can launch (npx playwright install chromium).
# Most suites call the public demo API (jsonplaceholder.typicode.com) — internet required. Never point them at production.
set -u
cd "$(dirname "$0")/.." && mkdir -p tests/out
fails=0
for t in theme ws nopw v11 checks flow flow2 negflow setvar frruns modes part table env suite ext hdrmp undo postman hist report prod save fixes164; do
  out=$(timeout 300 node "tests/$t.js" 2>&1); last=$(echo "$out" | tail -1)
  echo "$t: $last"; echo "$out" | grep -E "^FAIL|ERR|TIMEOUT" | head -5
  case "$last" in *"ALL PASS"*|"errors 0") ;; *) fails=$((fails+1));; esac
done
echo; [ "$fails" = 0 ] && echo "All suites passed." || { echo "$fails suite(s) failed."; exit 1; }
