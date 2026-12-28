#!/bin/sh
# Runs inside the backup container (deploy/compose.yml).
umask 077
while true; do
  file="/backups/caissa-$(date -u +%F).dump"
  # Written under another name first, so a half-finished copy never replaces a good one.
  if pg_dump --format=custom --file="$file.part" && mv "$file.part" "$file"; then
    echo "Saved $file"
    find /backups -name 'caissa-*.dump' -mtime +7 -delete
  else
    echo "Backup failed" >&2
  fi
  sleep $((86400 - ($(date +%s) - 7200) % 86400))
done
