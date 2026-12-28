#!/bin/sh
# Checks a running site from the outside, then its inner parts. Run it in deploy/ after every update.
set -eu
domain=$(sed -n 's/^SITE_DOMAIN=//p' .env)
site="https://$domain"
# Caddy signs its own certificate for localhost; a real domain must have a trusted one.
curl="curl --silent --show-error --max-time 20"
[ "$domain" = localhost ] && curl="$curl --insecure"

check() {
  if [ "$2" = "$3" ]; then
    echo "ok    $1"
  else
    echo "FAIL  $1: expected $2, got $3"
    exit 1
  fi
}
status() { $curl --output /dev/null --write-out '%{http_code}' "$@"; }

for _ in $(seq 30); do
  [ "$(status "$site/" || true)" = 200 ] && break
  sleep 2
done
check "home page over https" 200 "$(status "$site/")"
check "http goes to https" 308 "$(status "http://$domain/")"
check "player pages ask for sign-in" "/signin" "$($curl --output /dev/null --write-out '%{redirect_url}' "$site/player/hikaru" | sed "s|^$site||; s|?.*||")"
# 401 = the site knew its own address and then asked for a sign-in. 403 = it did not.
check "this site may post" 401 "$(status -X POST -H "Origin: $site" "$site/api/caissa/me/progress/reset")"
check "other sites may not" 403 "$(status -X POST -H "Origin: https://example.com" "$site/api/caissa/me/progress/reset")"
check "site reaches the API with the shared secret" 200 "$(docker compose exec -T web node -e "fetch(process.env.CAISSA_API_URL+'/me/players',{headers:{'x-caissa-internal':process.env.CAISSA_INTERNAL_TOKEN,'x-caissa-user':'github:0'}}).then(r=>console.log(r.status),()=>console.log('unreachable'))")"
check "database is up to date" "" "$(docker compose run --rm -T --no-deps migrate alembic check 2>&1 | grep -iE 'error|failed' || true)"
workers=0
for _ in $(seq 20); do
  workers=$(docker compose exec -T scoring celery -A app.worker.celery_app inspect ping --timeout 5 2>/dev/null | grep -c pong || true)
  [ "$workers" = 2 ] && break
  sleep 3
done
check "both workers answer" 2 "$workers"
check "the scoring worker has an engine" ok "$(docker compose exec -T scoring python -c "import os; from app.engine.stockfish import StockfishEngine; StockfishEngine(os.environ['STOCKFISH_PATH']).close(); print('ok')")"
check "a database backup exists" yes "$(docker compose exec -T backup sh -c 'ls /backups/caissa-*.dump >/dev/null 2>&1 && echo yes || echo no')"
echo "All good: $site"
