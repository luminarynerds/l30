#!/bin/sh
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
#
# Daily backstop for host nginx drift. Installed (copied) to
# /etc/cron.daily/l30-nginx-drift on the VPS; appends each run to a log.
# The primary, more-visible signal is the deploy wrappers, which run the same
# check on every deploy; this catches drift on days with no deploy.
LOG=/var/log/l30-nginx-drift.log
{
    echo "=== $(date -Is 2>/dev/null || date) ==="
    sh /opt/l30/nginx/host/check-drift.sh
    echo ""
} >> "$LOG" 2>&1
