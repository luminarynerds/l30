<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Off-Site Backup Setup

## What is Already Done

The automated backup script (`/opt/l30/scripts/automated-backup.sh`) has two off-site
replication paths built in, each gated by its own env var (both can be configured
for redundant replication):

- **S3** via `aws s3 cp` — gated by `BACKUP_S3_BUCKET`. AWS CLI v2 is installed
  (`/usr/local/bin/aws`).
- **rclone** for B2 / R2 / Hetzner Storage Box / SFTP / etc — gated by
  `BACKUP_RCLONE_REMOTE` (with optional `BACKUP_RCLONE_PATH`, default
  `l30-backups/daily`). rclone is installed via apt.

Weekly verification (`scripts/verify-backups.sh`) confirms the most recent local
backup also exists on the rclone remote with matching size, when configured.

- The backup script sources `/opt/l30/.env.prod` for config
- `BACKUP_S3_BUCKET` is in `.env.prod` (commented out)

## Option A: AWS S3

### 1. Create an S3 Bucket

```bash
aws s3 mb s3://l30-backups --region us-east-1
```

Enable versioning (protects against accidental overwrites):
```bash
aws s3api put-bucket-versioning --bucket l30-backups \
  --versioning-configuration Status=Enabled
```

Set lifecycle rule to move to Glacier after 30 days, delete after 365:
```bash
aws s3api put-bucket-lifecycle-configuration --bucket l30-backups \
  --lifecycle-configuration '{"Rules":[{"ID":"backup-lifecycle","Status":"Enabled","Transitions":[{"Days":30,"StorageClass":"GLACIER"}],"Expiration":{"Days":365},"Filter":{"Prefix":"daily/"}}]}'
```

### 2. Create an IAM User

Create a dedicated IAM user with minimal permissions. Policy:
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:PutObject", "s3:GetObject", "s3:ListBucket"],
    "Resource": [
      "arn:aws:s3:::l30-backups",
      "arn:aws:s3:::l30-backups/*"
    ]
  }]
}
```

### 3. Configure Credentials on Server

Since the cron runs as root, configure credentials for root:
```bash
sudo aws configure
# Access Key ID: <from IAM>
# Secret Access Key: <from IAM>
# Region: us-east-1
# Output: json
```

### 4. Enable in .env.prod

Edit `/opt/l30/.env.prod` and uncomment:
```
BACKUP_S3_BUCKET=l30-backups
```

### 5. Test

```bash
# Manual trigger
sudo /opt/l30/scripts/automated-backup.sh

# Check log
tail -20 /opt/l30/backups/backup.log

# Verify upload
aws s3 ls s3://l30-backups/daily/ --human-readable
```

### Cost Estimate

~50MB daily backup = ~1.5GB/month in S3 Standard = ~$0.03/month.
With Glacier lifecycle: even less.

---

## Option B: Backblaze B2 with rclone (Cheaper Alternative)

Backblaze B2 is ~1/4 the price of S3. rclone is simpler than the AWS CLI for
single-purpose backup uploads.

### 1. Install rclone

```bash
curl https://rclone.org/install.sh | sudo bash
```

### 2. Create a B2 Bucket

Sign up at backblaze.com, create a bucket named `l30-backups`, create an application
key scoped to that bucket.

### 3. Configure rclone

```bash
sudo rclone config
# n (new remote)
# name: b2backup
# Storage: b2
# account: <application key ID>
# key: <application key>
```

### 4. Enable in .env.prod

The rclone block is already wired into `automated-backup.sh`. Just turn it on:

```
BACKUP_RCLONE_REMOTE=b2backup
# Optional, defaults to l30-backups/daily:
# BACKUP_RCLONE_PATH=l30-backups/daily
```

Note: cron runs as root, so the `rclone config` from step 3 must be done under
sudo (writes to `/root/.config/rclone/rclone.conf`). Confirm with
`sudo rclone listremotes`.

### 5. Test

```bash
sudo rclone copy /opt/l30/backups/daily/<latest>.sql.gz b2backup:l30-backups/test/
rclone ls b2backup:l30-backups/test/
```

### Cost Estimate

B2: 10GB free, then $0.006/GB/month. A year of daily 50MB backups: ~$0.10/month.

---

## Verification Checklist

For S3 (Option A):
- [ ] AWS credentials configured for root (cron runs as root)
- [ ] `BACKUP_S3_BUCKET` uncommented in `/opt/l30/.env.prod`
- [ ] Manual test succeeded: `sudo /opt/l30/scripts/automated-backup.sh`
- [ ] Upload visible in bucket: `aws s3 ls s3://l30-backups/daily/`

For B2 / rclone (Option B):
- [ ] B2 application key created with bucket-scoped permissions
- [ ] `sudo rclone config` ran and `sudo rclone listremotes` shows the remote
- [ ] `BACKUP_RCLONE_REMOTE=<name>` set in `/opt/l30/.env.prod`
- [ ] Manual smoke test: `sudo rclone copy /opt/l30/backups/daily/<latest> <name>:l30-backups/test/`
- [ ] Manual backup test: `sudo /opt/l30/scripts/automated-backup.sh` — log shows `Off-site backup uploaded to <name>:l30-backups/daily/`
- [ ] Weekly verify next Sunday includes `Off-site replication verified: …` line in `/opt/l30/logs/backup-verify.log`

Both:
- [ ] Wait for next nightly run (2:00 AM UTC) and check `/opt/l30/backups/backup.log`
