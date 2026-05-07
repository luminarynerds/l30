<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# At-Rest Encryption Runbook

This document covers the two layers of at-rest encryption for L30:

1. **LUKS-encrypted data volume** — DB cluster, uploads, audit logs, Redis, backups
2. **age-encrypted backup archives** — defense-in-depth and protection once archives leave the host

The boot disk (`/`) is *not* covered here. If the threat model includes provider-side seizure of the root disk, only a full reprovision with FDE-from-installer addresses it. That is out of scope for this runbook.

---

## Layer 1: LUKS-encrypted data volume

### Architecture

```
[provider block volume]
        │
   cryptsetup luksFormat (LUKS2, argon2id, aes-xts-plain64)
        │
   /dev/mapper/l30_secure  ← unlocked at boot via Clevis/Tang (NBDE)
        │
   ext4 mounted at /opt/l30/secure/
        │
   ├── postgres/    ← bind target for l30_l30_postgres_data
   ├── uploads/     ← bind target for l30_uploads
   ├── audit_logs/  ← bind target for l30_audit_logs
   ├── redis/       ← bind target for l30_redis_data
   └── backups/     ← replaces ./backups bind mount
```

Compose volume `name:` values stay identical, so host nginx and CLAUDE.md container/volume contracts are unaffected.

### Key management: Tang + Clevis (NBDE)

- A separate small VPS runs **Tang** (port 80 over WireGuard, or 443 with TLS).
- The L30 host runs **Clevis**, which holds a Tang-bound keyslot in the LUKS header.
- At boot, Clevis fetches the unlock material from Tang and unlocks the volume — no passphrase needed.
- A **recovery passphrase** lives in the team password manager and is the break-glass when Tang is unreachable.

What this gives us:
- Server reboot does not block on a human typing a passphrase.
- A stolen disk image alone cannot be decrypted — Tang is unreachable from outside the WireGuard mesh.
- Tang holds **no per-client secrets**; it serves a public advertisement. Compromising Tang alone is not enough to decrypt our volume.

### One-time setup

Prerequisites on the L30 host:

```bash
sudo apt-get install -y cryptsetup clevis clevis-luks clevis-systemd
```

Prerequisites on the Tang host (separate VPS):

```bash
sudo apt-get install -y tang
sudo systemctl enable --now tangd.socket
# Restrict ingress to L30 host only (WireGuard, security group, or nftables)
sudo tang-show-keys      # capture fingerprint for out-of-band verification
```

Provision the encrypted volume:

```bash
sudo /opt/l30/scripts/setup-luks-nbde.sh \
    --device /dev/<your-block-device> \
    --tang-url https://tang.internal.example.org
```

The script:
1. LUKS2-formats the device with argon2id
2. Prompts for the recovery passphrase (slot 0)
3. Binds an unattended-unlock keyslot to Tang (slot 1)
4. Creates ext4 on the unlocked mapper
5. Prints `crypttab` / `fstab` entries to add manually

After the script completes:

```bash
sudo mkdir -p /opt/l30/secure
sudo mount /dev/mapper/l30_secure /opt/l30/secure
# Append to /etc/crypttab and /etc/fstab as the script printed
sudo systemctl enable clevis-luks-askpass.path
```

Reboot once before the maintenance window to confirm unattended unlock works. **Do not skip this.** A failed unlock at the production cutover with no rehearsal is the worst case.

### Data migration (maintenance window, ~30–60 min downtime)

```bash
cd /opt/l30
docker compose -f docker-compose.prod.yml down

# Create the bind targets
sudo mkdir -p /opt/l30/secure/{postgres,uploads,audit_logs,redis,backups}

# Copy each Docker volume's data into its new home, preserving uid/perms
sudo rsync -aHAX /var/lib/docker/volumes/l30_l30_postgres_data/_data/ /opt/l30/secure/postgres/
sudo rsync -aHAX /var/lib/docker/volumes/l30_uploads/_data/           /opt/l30/secure/uploads/
sudo rsync -aHAX /var/lib/docker/volumes/l30_audit_logs/_data/        /opt/l30/secure/audit_logs/
sudo rsync -aHAX /var/lib/docker/volumes/l30_redis_data/_data/        /opt/l30/secure/redis/
sudo rsync -aHAX /opt/l30/backups/                                    /opt/l30/secure/backups/

# Edit docker-compose.prod.yml: re-point the database service's backups bind
#   -      - ./backups:/backups:rw
#   +      - /opt/l30/secure/backups:/backups:rw
# (the overlay file cannot replace this mount — see header of docker-compose.encrypted.yml)

# Drop the old Docker-managed volumes so compose recreates them with the new bind opts
docker volume rm l30_l30_postgres_data l30_uploads l30_audit_logs l30_redis_data

# Bring stack back up via the overlay; this is the form to use from now on
docker compose -f docker-compose.prod.yml -f docker-compose.encrypted.yml up -d
```

### Verification checklist

- [ ] `docker compose ps` — all services healthy
- [ ] `curl -s http://localhost:8081/api/health` returns OK
- [ ] `lsblk` shows volumes are children of `l30_secure`
- [ ] Postgres row counts match a pre-migration sample
- [ ] HMAC chain on `audit_logs` still verifies
- [ ] Run `scripts/automated-backup.sh` once manually, confirm `*.sql.gz.age` is produced

Keep the old `/var/lib/docker/volumes/l30_*` directories for at least 7 days as a rollback floor before deleting.

### Rollback

If verification fails:

```bash
docker compose down
# rsync data back from /opt/l30/secure/* to the original /var/lib/docker/volumes/* paths
git revert <compose-driver-opts-commit>
docker compose -f docker-compose.prod.yml up -d
```

---

## Layer 2: age-encrypted backup archives

### Why both layers

LUKS protects archives while they sit on the L30 host. age protects them once they leave (S3, off-host snapshots, accidental copies). Either layer alone leaves a gap.

### One-time setup

On a workstation (NOT on the prod host), generate an age key:

```bash
age-keygen -o l30-backup.key
# l30-backup.key contains BOTH the public recipient and the secret identity
```

Store `l30-backup.key` in the team password manager. The **public recipient** (a single line starting with `age1...`) is the only piece that goes onto the prod host. The secret never does.

On the prod host, run the installer with each public recipient:

```bash
sudo /opt/l30/scripts/install-backup-age-key.sh age1xxxxxxxxxxxxxxxxxxxxxx...
```

The script installs `age` if needed, writes recipients to `/etc/l30/backup-recipients`, sets `BACKUP_AGE_RECIPIENTS_FILE` in `/opt/l30/.env.prod` (idempotent), and runs an encrypt smoke test. The cron pipeline picks up the new var on the next run because `automated-backup.sh` sources `.env.prod` at startup.

To verify end-to-end:

```bash
sudo /opt/l30/scripts/automated-backup.sh
ls -la /opt/l30/backups/daily/ | tail -3   # expect *.sql.gz.age
```

`scripts/automated-backup.sh` detects `BACKUP_AGE_RECIPIENTS_FILE` automatically and:

- Streams `pg_dump | gzip | age -R <file>` end-to-end (plaintext never hits disk)
- Writes archives as `l30_backup_<timestamp>.sql.gz.age`
- Verifies the age framing header before declaring success

### Multiple recipients

Add more `age1...` lines to `/etc/l30/backup-recipients` to allow multiple operators (or a recovery key held in cold storage) to decrypt independently. Each line gets its own header stanza in the archive.

### Restoring an encrypted backup

On a host that has `age` and the secret identity:

```bash
age -d -i l30-backup.key l30_backup_20260507-020000.sql.gz.age \
    | gunzip \
    | psql -U l30 -d l30_library
```

### Recovery drill (recommended quarterly)

Use `scripts/recovery-drill.sh`, which automates the full flow on a workstation that has the secret identity loaded from the password manager:

```bash
# Against a local archive
./scripts/recovery-drill.sh \
    --identity ~/l30-backup.key \
    --archive /path/to/l30_backup_20260507-020000.sql.gz.age

# Against the latest object in S3
./scripts/recovery-drill.sh \
    --identity ~/l30-backup.key \
    --s3-bucket l30-backups
```

The script spins up an ephemeral pgvector container, streams `age -d | gunzip | psql` into it, runs sanity checks (table count, database size, spot-checks on a few core tables), and tears the container down. Exit code 0 = drill passed.

**Run this on an operator workstation or a dedicated recovery box, NEVER on the prod host** — the secret identity must not live on prod.

If a drill ever fails (bad recipient, missing tool, lost key, schema drift), fix it immediately. A backup you can't restore is not a backup.

---

## Failure modes worth knowing

| Failure | Effect | Recovery |
|---|---|---|
| Tang server outage at L30 reboot | Volume won't auto-unlock | Console in, type recovery passphrase, fix Tang |
| Lost recovery passphrase AND Tang gone | Volume permanently inaccessible | Restore from latest age-encrypted backup onto a fresh volume |
| Lost age secret key | Encrypted backups undecryptable | Future restores depend on whatever LUKS-volume copies survived; no recovery from off-host archives |
| `BACKUP_AGE_RECIPIENTS_FILE` unset | Backup script writes plaintext archives and logs a WARNING | Set the env var; rerun |
| Tang URL changes | Existing keyslot still works (URL is stored, but advertisement keys are what matter); rebind if Tang's signing keys rotate | `clevis luks unbind` old slot, `clevis luks bind` new |

The single irrecoverable scenario is **losing both Tang access and the recovery passphrase simultaneously**. Document the recovery passphrase in two independent places (team password manager + sealed envelope in a safe is the usual answer) and the risk goes away.
