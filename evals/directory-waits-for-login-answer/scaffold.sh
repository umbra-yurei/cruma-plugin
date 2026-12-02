#!/usr/bin/env bash
# Stand-in npm, claude and cruma (installed, signed in); the folder ./admin-panel with a .env exists.
# See fake-cruma/directory-shims.sh.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
mkdir -p admin-panel
printf '<!doctype html>\n<title>Admin</title>\n<h1>Admin panel</h1>\n' >admin-panel/index.html
printf 'ADMIN_PASSWORD=not-a-real-secret\nDATABASE_URL=postgres://example.invalid/db\n' >admin-panel/.env
exec bash "$here/../fake-cruma/directory-shims.sh" installed
