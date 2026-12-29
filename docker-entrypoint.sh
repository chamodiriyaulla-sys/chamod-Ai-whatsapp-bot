#!/bin/sh
set -eu

PROFILE="/data/auth/session-chamod-ai"

if [ "${RAILWAY_VOLUME_MOUNT_PATH:-}" = "/data" ] &&
   [ -L "$PROFILE/SingletonLock" ]; then
  LOCK="$(readlink "$PROFILE/SingletonLock")"
  OLD_HOST="${LOCK%-*}"

  if [ "$OLD_HOST" != "$(hostname)" ]; then
    rm -f "$PROFILE/SingletonLock"
    rm -f "$PROFILE/SingletonCookie"
    rm -f "$PROFILE/SingletonSocket"
  fi
fi

if [ "$(id -u)" = "0" ]; then
  chown node:node /data
  chmod 700 /data
  exec gosu node "$@"
fi

exec "$@"
