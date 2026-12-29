#!/bin/sh
set -eu
# Railway mounts persistent volumes at runtime. Give only the mounted
# directory owner local access; then run the service as the non-root node user.
if [ "$(id -u)" = "0" ]; then
  chown node:node /data
  chmod 700 /data
  exec gosu node "$@"
fi
exec "$@"
