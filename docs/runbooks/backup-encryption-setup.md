# Backup Encryption Setup (age)

Operator runbook for wiring L30 daily database backups to be encrypted at
rest with [age](https://github.com/FiloSottile/age).

## Why this exists

**Incident summary:** between **2026-05-17 and 2026-05-20** (and earlier, but
the log only reads back this far), every daily backup under
`/opt/l30/backups/daily/` was written **unencrypted**. Patron PII —
card barcodes, contact info, hashed credentials, minor data from
parent-onboarding — sits in plaintext on the VPS disk.

Evidence (one line per affected day in `/opt/l30/backups/backup.log`):

```
[Sun May 17 02:00:01 UTC 2026] WARNING: BACKUP_AGE_RECIPIENTS_FILE not set — backup will be written unencrypted
[Sun May 17 02:00:14 UTC 2026] Backup completed: /opt/l30/backups/daily/l30_backup_20260517-020001.sql.gz (3.0M, encrypted=0)
```

**Why no encryption happened:** `automated-backup.sh` already self-sources
`/opt/l30/.env.prod` (lines 31–35), and the encryption branch is gated on
`BACKUP_AGE_RECIPIENTS_FILE`. That variable was never added to `.env.prod`
when the encryption feature shipped in commit `cc0170dc1`
(`feat(backups): age-encrypt backup archives`). The cron line itself is fine.

**What this PR ships (code only, no live config changes):**

1. A hard-fail guard in `automated-backup.sh` so that, going forward, the
   script **exits non-zero** if encryption is not configured. The unencrypted
   path is now opt-in via `ALLOW_UNENCRYPTED_BACKUP=1` (intended for one-off
   bootstrap, not steady-state).
2. This runbook.

**What this PR does NOT do** (gated on the operator's decision):

- Does not generate an age keypair.
- Does not install a recipients file.
- Does not modify the live crontab.
- Does not touch the existing plaintext dumps.

---

## Step 1 — Decide where the private key lives (KEY CUSTODY)

The age **public** key (recipient) goes on the VPS. The matching **private**
key (identity) **MUST NEVER live on the VPS.** If the VPS is compromised, the
attacker gets the dumps; without the private key, they cannot read them.

Pick at least two of the following for the **private key** (`l30-backup.key`):

- **1Password** (or equivalent team password manager) — preferred primary.
  Store the full identity string (`AGE-SECRET-KEY-1...`) in a secure note
  named "L30 backup decryption key".
- **The operator's laptop** — `~/.config/age/l30-backup.key`, chmod 600, included in
  the encrypted user backup. Good as the operational-restore copy.
- **Paper / cold storage** — printed and locked physically. Insurance against
  losing both digital copies.

Do **not** store the private key only on `/opt/l30/` or any path on the VPS.

## Step 2 — Generate the keypair (off-box, on the operator's laptop)

On the **laptop** (not the VPS):

```bash
# Install age if needed (macOS):
brew install age

# Generate the keypair:
age-keygen -o ~/l30-backup.key

# Output looks like:
#   Public key: age1xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
# The file ~/l30-backup.key contains the PRIVATE key (AGE-SECRET-KEY-1...).

# Note the public key — you'll paste it into the installer in Step 3.
chmod 600 ~/l30-backup.key
```

**Immediately** after generation:

1. Paste the **private** key (`AGE-SECRET-KEY-1...` line from
   `~/l30-backup.key`) into the chosen password manager.
2. Copy `~/l30-backup.key` to wherever the second custody copy lives
   (separate machine, paper, etc.).
3. The **public** key is safe to share; keep it noted somewhere convenient.

## Step 3 — Install the public key on the VPS

The installer script already exists at `/opt/l30/scripts/install-backup-age-key.sh`.
It does five things atomically:

1. Validates the recipient format.
2. Installs `age` via `apt-get` if missing.
3. Writes the public key to `/etc/l30/backup-recipients` (mode 0644).
4. Appends `BACKUP_AGE_RECIPIENTS_FILE=/etc/l30/backup-recipients` to
   `/opt/l30/.env.prod` (idempotent).
5. Runs a smoke-test encrypt.

Run it (substitute the real public key from Step 2):

```bash
ssh <your-server>
sudo /opt/l30/scripts/install-backup-age-key.sh age1xxxxxxxxxxxxxxxxxxxx...
```

Expected tail of output:

```
==> Smoke test: encrypting a test payload
    OK (139 bytes, age framing verified)
=========================================================================
DONE. age recipients wired into the backup pipeline.
```

## Step 4 — Verify the next-day backup is encrypted

Two options.

### Option A — Wait for the next 02:00 UTC cron run

```bash
ssh <your-server>
ls -la /opt/l30/backups/daily/ | tail -3
# Expect a fresh l30_backup_YYYYMMDD-HHMMSS.sql.gz.age (note .age suffix).

tail -20 /opt/l30/backups/backup.log
# Expect: "Backup completed: ... .sql.gz.age (X.XM, encrypted=1)"
# Expect: "Backup integrity verified (age header check passed)"

# Confirm the age framing:
file /opt/l30/backups/daily/l30_backup_*.sql.gz.age | tail -1
head -c 21 /opt/l30/backups/daily/l30_backup_*.sql.gz.age | tail -1
# Should print: age-encryption.org/v1
```

### Option B — Trigger a backup immediately

```bash
ssh <your-server>
sudo /opt/l30/scripts/automated-backup.sh
# Watch for "encrypted=1" in output and a .sql.gz.age file appearing.
```

### Option C — Decrypt-and-spot-check from the laptop

```bash
# On the laptop, with the private key:
scp <your-server>:/opt/l30/backups/daily/l30_backup_<latest>.sql.gz.age /tmp/
age -d -i ~/l30-backup.key /tmp/l30_backup_<latest>.sql.gz.age \
  | gunzip \
  | head -c 200
# Expect SQL dump preamble:
#   --
#   -- PostgreSQL database dump
#   --
#   ...
```

## Step 5 — Deal with the existing plaintext dumps

Pre-encryption dumps in `/opt/l30/backups/daily/` are plaintext patron data
on disk. The operator picks ONE option below (this runbook does NOT decide):

- **(A) Encrypt-in-place, then shred originals.**
  ```bash
  cd /opt/l30/backups/daily
  for f in l30_backup_*.sql.gz; do
      age -R /etc/l30/backup-recipients < "$f" > "${f}.age" \
        && shred -u "$f"
  done
  ```
  Pros: preserves 30-day history, encrypted, no off-box transfer needed.
  Cons: `shred` on copy-on-write / SSD filesystems is best-effort, not a
  guarantee of cryptographic erasure.

- **(B) Move off-box, then delete.** scp the plaintext archives to a
  trusted laptop / encrypted external drive, then `shred -u` the originals.
  Pros: history kept on a trusted device. Cons: another copy to track.

- **(C) Delete outright and accept the gap.** `shred -u` all plaintext
  dumps. Backup history starts fresh from the first encrypted dump.
  Pros: simplest. Cons: loses ~30 days of dumps.

- **(D) Do nothing yet.** Leave them and decide later. Acceptable only if
  the disk is not at additional compromise risk.

Whichever is chosen, **record the decision in this runbook** with date and
reasoning.

## Step 6 — Confirm cron line works (no change required)

The daily backup cron line is:

```
0 2 * * * /opt/l30/scripts/automated-backup.sh >> /opt/l30/backups/backup.log 2>&1
```

`automated-backup.sh` lines 31–35 already self-source `/opt/l30/.env.prod`,
so no inline `. /opt/l30/.env.prod` is needed in the cron line. This is
different from `verify-backup-restore.sh`, which is sourced inline by the
monthly cron entry because that script does not self-source.

Once the recipients file is installed, the existing cron line will pick up
the new env var automatically on the next run. **No `crontab -e` required.**

## Step 7 — Restore drill (annual)

Once a year, prove the private-key custody is real by running a full
restore from an encrypted dump onto a throwaway environment. Add this to
the calendar as a recurring task — a backup that has never been restored
is not a backup.

---

## Hard-fail guard reference

This PR adds a guard near the top of `automated-backup.sh`:

- **Default behavior (new):** if `BACKUP_AGE_RECIPIENTS_FILE` is unset, the
  script logs an error and exits 1. **Encryption is the default invariant.**
- **Opt-in plaintext (new):** set `ALLOW_UNENCRYPTED_BACKUP=1` to permit a
  plaintext backup. Intended for one-off bootstrap before the age
  recipients file is in place. Do not put this in `.env.prod`.

This means that if `.env.prod` ever loses the variable again (recovery,
re-deploy, env-file regeneration), the failure is loud — backups will stop
rather than silently regress to plaintext.

## Decision log

| Date | Decision | By |
|------|----------|----|
| 2026-05-20 | Runbook + guard merged | (this PR) |
| _TBD_      | Key custody chosen: ____ | Operator |
| _TBD_      | Recipients file installed | Operator |
| _TBD_      | Existing-dump option chosen: __ | Operator |
| _TBD_      | First encrypted backup verified | Operator |
