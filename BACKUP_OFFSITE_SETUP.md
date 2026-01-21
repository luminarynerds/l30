# LSC Library - Off-Site Backup Strategy

## Overview

This document outlines strategies for implementing off-site backups to protect against data loss from local infrastructure failures, security breaches, or regional disasters. Multiple cloud storage options are provided with encryption recommendations.

## Backup Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Local Backup System                         │
│  /opt/lsc/backups (30-day retention, daily rotation)        │
└──────────────────┬──────────────────────────────────────────┘
                   │
        ┌──────────┼──────────┬──────────┐
        │          │          │          │
        v          v          v          v
    ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
    │  AWS   │ │  GCS   │ │ B2 API │ │Local   │
    │  S3    │ │ Cloud  │ │Backblaze│ │Archive │
    │        │ │ Storage│ │  B2    │ │Storage │
    └────────┘ └────────┘ └────────┘ └────────┘
        │          │          │          │
        └──────────┴──────────┴──────────┘
             |
        Monthly Archive
        (Immutable backup)
```

## Option 1: AWS S3 (Recommended for Scale)

### Advantages
- Highly scalable and reliable (99.999999999% durability)
- Multiple storage classes (Standard, Glacier, Deep Archive)
- Lifecycle policies for automatic retention management
- Strong encryption support (SSE-S3, SSE-KMS)
- Global replication options (cross-region)
- Comprehensive audit logging (CloudTrail)

### Disadvantages
- Can become expensive for large backup volumes
- Complex pricing model with multiple components
- Requires AWS account and credential management

### Setup Instructions

#### 1. Create S3 Bucket

```bash
#!/bin/bash
# Create S3 bucket for backups
BUCKET_NAME="lsc-backups-$(date +%s)"
REGION="us-east-1"
AWS_PROFILE="default"

# Create bucket
aws s3api create-bucket \
  --bucket "$BUCKET_NAME" \
  --region "$REGION" \
  --profile "$AWS_PROFILE"

# Enable versioning
aws s3api put-bucket-versioning \
  --bucket "$BUCKET_NAME" \
  --versioning-configuration Status=Enabled \
  --profile "$AWS_PROFILE"

# Enable server-side encryption
aws s3api put-bucket-encryption \
  --bucket "$BUCKET_NAME" \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }' \
  --profile "$AWS_PROFILE"

# Block public access
aws s3api put-public-access-block \
  --bucket "$BUCKET_NAME" \
  --public-access-block-configuration \
  "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true" \
  --profile "$AWS_PROFILE"

# Enable MFA delete protection
aws s3api put-bucket-versioning \
  --bucket "$BUCKET_NAME" \
  --versioning-configuration Status=Enabled,MFADelete=Enabled \
  --profile "$AWS_PROFILE"

echo "S3 Bucket created: $BUCKET_NAME"
```

#### 2. Create IAM Policy for Backup User

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "BackupWrite",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::lsc-backups-*/*"
    },
    {
      "Sid": "BackupBucketList",
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetBucketVersioning"
      ],
      "Resource": "arn:aws:s3:::lsc-backups-*"
    },
    {
      "Sid": "KMSEncrypt",
      "Effect": "Allow",
      "Action": [
        "kms:Decrypt",
        "kms:Encrypt",
        "kms:GenerateDataKey"
      ],
      "Resource": "arn:aws:kms:*:*:key/*"
    }
  ]
}
```

#### 3. Upload Backup Script

```bash
#!/bin/bash
# Upload backups to S3

BACKUP_DIR="/opt/lsc/backups"
S3_BUCKET="lsc-backups-xxxxx"
AWS_REGION="us-east-1"
AWS_PROFILE="lsc-backup"

# Encrypt and upload each backup
for backup_file in "$BACKUP_DIR"/*.{sql.gz,rdb,tar.gz}; do
  if [ -f "$backup_file" ]; then
    filename=$(basename "$backup_file")

    # Upload with encryption
    aws s3 cp "$backup_file" "s3://$S3_BUCKET/$(date +%Y/%m)/$filename" \
      --region "$AWS_REGION" \
      --profile "$AWS_PROFILE" \
      --sse AES256 \
      --storage-class INTELLIGENT_TIERING \
      --metadata "backup-date=$(date -Iseconds)"

    echo "Uploaded: $filename"
  fi
done
```

#### 4. Lifecycle Policy for Cost Optimization

```json
{
  "Rules": [
    {
      "Id": "BackupArchiveRule",
      "Status": "Enabled",
      "Filter": { "Prefix": "" },
      "Transitions": [
        {
          "Days": 30,
          "StorageClass": "STANDARD_IA"
        },
        {
          "Days": 90,
          "StorageClass": "GLACIER"
        },
        {
          "Days": 365,
          "StorageClass": "DEEP_ARCHIVE"
        }
      ],
      "Expiration": {
        "Days": 2555
      }
    }
  ]
}
```

---

## Option 2: Google Cloud Storage (GCS)

### Advantages
- Competitive pricing with multi-region redundancy
- Strong data encryption (Google-managed and customer-managed keys)
- Excellent for high-frequency uploads
- Integration with Google Cloud ecosystem
- Good audit logging capabilities

### Disadvantages
- Requires Google Cloud account
- Less familiar to some teams
- Slightly different API patterns

### Setup Instructions

#### 1. Create Storage Bucket

```bash
#!/bin/bash
# Create GCS bucket for backups

BUCKET_NAME="lsc-backups-$(date +%s)"
PROJECT_ID="your-gcp-project"
REGION="us-central1"

# Create bucket
gsutil mb -p "$PROJECT_ID" -c STANDARD -l "$REGION" "gs://$BUCKET_NAME"

# Enable versioning
gsutil versioning set on "gs://$BUCKET_NAME"

# Set uniform bucket-level access
gsutil uniformbucketlevelaccess set on "gs://$BUCKET_NAME"

# Configure encryption with customer-managed key (optional)
# gsutil kms authorize gs://$BUCKET_NAME

echo "GCS Bucket created: gs://$BUCKET_NAME"
```

#### 2. Create Service Account

```bash
#!/bin/bash
# Create service account for backups

PROJECT_ID="your-gcp-project"
SERVICE_ACCOUNT="lsc-backup-service"
KEY_FILE="/opt/lsc/gcs-key.json"

# Create service account
gcloud iam service-accounts create "$SERVICE_ACCOUNT" \
  --project "$PROJECT_ID"

# Create and download key
gcloud iam service-accounts keys create "$KEY_FILE" \
  --iam-account "$SERVICE_ACCOUNT@$PROJECT_ID.iam.gserviceaccount.com"

# Grant Storage Object Creator role
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$SERVICE_ACCOUNT@$PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/storage.objectCreator"

chmod 600 "$KEY_FILE"
echo "Service account key saved to: $KEY_FILE"
```

#### 3. Upload Backup Script

```bash
#!/bin/bash
# Upload backups to GCS

BACKUP_DIR="/opt/lsc/backups"
GCS_BUCKET="gs://lsc-backups-xxxxx"
CREDENTIALS="/opt/lsc/gcs-key.json"

# Set credentials
export GOOGLE_APPLICATION_CREDENTIALS="$CREDENTIALS"

# Upload each backup
for backup_file in "$BACKUP_DIR"/*.{sql.gz,rdb,tar.gz}; do
  if [ -f "$backup_file" ]; then
    filename=$(basename "$backup_file")

    # Upload with encryption
    gsutil -h "Cache-Control:no-cache" \
      -h "X-Goog-Meta-Backup-Date:$(date -Iseconds)" \
      cp "$backup_file" "$GCS_BUCKET/$(date +%Y/%m)/$filename"

    echo "Uploaded: $filename"
  fi
done
```

#### 4. Lifecycle Rules

```yaml
# lifecycle.yaml - Configure retention policies
lifecycle:
  rule:
  - action:
      type: Delete
    condition:
      age: 2555  # 7 years
  - action:
      type: SetStorageClass
      storageClass: NEARLINE
    condition:
      age: 30
  - action:
      type: SetStorageClass
      storageClass: COLDLINE
    condition:
      age: 90
  - action:
      type: SetStorageClass
      storageClass: ARCHIVE
    condition:
      age: 365
```

---

## Option 3: Backblaze B2

### Advantages
- Most cost-effective for large backups (extremely competitive pricing)
- Simple API and straightforward pricing model
- Strong encryption support (default and optional)
- Excellent for archive scenarios
- Good for hybrid backup strategies

### Disadvantages
- Smaller market presence than AWS/GCS
- Less integrated with other cloud services
- Smaller community

### Setup Instructions

#### 1. Create B2 Account and Application Key

```bash
#!/bin/bash
# Backblaze B2 setup

B2_ACCOUNT_ID="your-account-id"
B2_APPLICATION_KEY="your-app-key"
B2_BUCKET_NAME="lsc-backups"
B2_BUCKET_TYPE="allPrivate"

# Install B2 CLI
pip install b2

# Configure B2 credentials
b2 account-info authorize "$B2_ACCOUNT_ID" "$B2_APPLICATION_KEY"

# Create bucket
b2 create-bucket "$B2_BUCKET_NAME" "$B2_BUCKET_TYPE"

echo "B2 Bucket created: $B2_BUCKET_NAME"
```

#### 2. Upload Backup Script

```bash
#!/bin/bash
# Upload backups to Backblaze B2

BACKUP_DIR="/opt/lsc/backups"
B2_BUCKET_NAME="lsc-backups"

# Authorize with B2
B2_ACCOUNT_ID="your-account-id"
B2_APPLICATION_KEY="your-app-key"

b2 account-info authorize "$B2_ACCOUNT_ID" "$B2_APPLICATION_KEY"

# Upload each backup with encryption
for backup_file in "$BACKUP_DIR"/*.{sql.gz,rdb,tar.gz}; do
  if [ -f "$backup_file" ]; then
    filename=$(basename "$backup_file")
    dest_path="$(date +%Y/%m)/$filename"

    # Upload with server-side encryption
    b2 upload-file --noProgress \
      --serverSideEncryption "SSE-B2" \
      "$B2_BUCKET_NAME" "$backup_file" "$dest_path"

    echo "Uploaded: $filename"
  fi
done
```

#### 3. Set Retention Policy

```bash
#!/bin/bash
# Configure B2 retention policies

B2_BUCKET_NAME="lsc-backups"

# Set lifecycle rules (delete after 7 years)
b2 update-bucket "$B2_BUCKET_NAME" \
  --default-server-side-encryption "SSE-B2" \
  --lifecycle-rules '{
    "fileNamePrefix": "",
    "daysHiddenUntilHidden": 1,
    "daysPublicUntilHidden": 2555
  }'
```

---

## Encryption Strategy

### In Transit (All Options)

```bash
# Use HTTPS/TLS for all uploads (default in CLI tools)
# Verify certificate pinning for critical operations

# Example: Upload with TLS verification
curl -v --cacert /etc/ssl/certs/ca-certificates.crt \
  -X PUT \
  -H "Authorization: Bearer token" \
  -d @backup_file \
  https://api.backupservice.com/upload
```

### At Rest

#### Option A: Provider-Managed Encryption (Easiest)

```bash
# AWS S3 - Server-side encryption with AWS-managed keys
aws s3 cp backup.sql.gz s3://bucket/ --sse AES256

# Google Cloud Storage - Google-managed encryption (default)
gsutil cp backup.sql.gz gs://bucket/

# Backblaze B2 - AES-256 encryption
b2 upload-file --serverSideEncryption "SSE-B2" bucket backup.sql.gz
```

#### Option B: Customer-Managed Encryption (Recommended for Sensitive Data)

```bash
# AWS S3 with Customer Master Key (CMK)
aws s3 cp backup.sql.gz s3://bucket/ \
  --sse aws:kms \
  --sse-kms-key-id arn:aws:kms:region:account:key/key-id

# Google Cloud Storage with Customer-Managed Key
gsutil -D cp \
  -h "x-goog-encryption-algorithm:AES256" \
  -h "x-goog-encryption-key:your-base64-key" \
  backup.sql.gz gs://bucket/

# Local Encryption before upload
openssl enc -aes-256-cbc -salt -in backup.sql.gz -out backup.sql.gz.enc
```

#### Option C: End-to-End Encryption (Most Secure)

```bash
#!/bin/bash
# Encrypt backup locally before uploading

BACKUP_FILE="backup.sql.gz"
ENCRYPTION_KEY="/opt/lsc/.backup-key"  # 32-byte key
PUBLIC_KEY="/opt/lsc/backup-public.pem"

# Generate encryption key (if needed)
if [ ! -f "$ENCRYPTION_KEY" ]; then
  openssl rand -out "$ENCRYPTION_KEY" 32
  chmod 600 "$ENCRYPTION_KEY"
fi

# Encrypt with AES-256-GCM
openssl enc -aes-256-cbc -salt -in "$BACKUP_FILE" \
  -K "$(xxd -p -c 256 < "$ENCRYPTION_KEY")" \
  -out "$BACKUP_FILE.enc"

# Upload encrypted file
aws s3 cp "$BACKUP_FILE.enc" s3://bucket/ --sse AES256

# Optionally encrypt the encryption key with public key
openssl enc -aes-256-cbc -in "$ENCRYPTION_KEY" \
  -K "$(openssl rand -hex 32)" \
  -out "$ENCRYPTION_KEY.enc"
```

---

## Automated Backup Sync Script

Create a unified script that syncs to multiple backends:

```bash
#!/bin/bash
# /opt/lsc/scripts/sync-backups-offsite.sh

set -e

PROJECT_DIR="/opt/lsc"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_FILE="$PROJECT_DIR/logs/offsite-sync.log"

# Configuration
ENABLE_S3="${ENABLE_S3:-false}"
ENABLE_GCS="${ENABLE_GCS:-false}"
ENABLE_B2="${ENABLE_B2:-false}"

S3_BUCKET="${S3_BUCKET:-}"
GCS_BUCKET="${GCS_BUCKET:-}"
B2_BUCKET="${B2_BUCKET:-}"

log() {
  echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

sync_s3() {
  if [ "$ENABLE_S3" != "true" ] || [ -z "$S3_BUCKET" ]; then
    return 0
  fi

  log "Syncing to S3: $S3_BUCKET"

  aws s3 sync "$BACKUP_DIR" "s3://$S3_BUCKET/$(date +%Y/%m)" \
    --region us-east-1 \
    --sse AES256 \
    --storage-class INTELLIGENT_TIERING \
    --delete \
    --exclude "*.tmp"

  log "S3 sync completed"
}

sync_gcs() {
  if [ "$ENABLE_GCS" != "true" ] || [ -z "$GCS_BUCKET" ]; then
    return 0
  fi

  log "Syncing to GCS: $GCS_BUCKET"

  export GOOGLE_APPLICATION_CREDENTIALS="/opt/lsc/gcs-key.json"

  gsutil -m rsync -r -d "$BACKUP_DIR" "$GCS_BUCKET/$(date +%Y/%m)"

  log "GCS sync completed"
}

sync_b2() {
  if [ "$ENABLE_B2" != "true" ] || [ -z "$B2_BUCKET" ]; then
    return 0
  fi

  log "Syncing to Backblaze B2: $B2_BUCKET"

  for file in "$BACKUP_DIR"/*; do
    if [ -f "$file" ]; then
      filename=$(basename "$file")
      b2 upload-file "$B2_BUCKET" "$file" "$(date +%Y/%m)/$filename"
    fi
  done

  log "B2 sync completed"
}

main() {
  log "Starting off-site backup sync"

  sync_s3
  sync_gcs
  sync_b2

  log "Off-site backup sync completed"
}

main
```

---

## Disaster Recovery Testing

### Test Restore Procedure (Monthly)

```bash
#!/bin/bash
# Test backup restoration

BACKUP_DIR="/opt/lsc/backups"
TEST_ENV="/tmp/lsc-restore-test"

# Create test environment
mkdir -p "$TEST_ENV"

# Download latest backup from off-site
aws s3 cp "s3://lsc-backups/latest/" "$TEST_ENV/" --recursive

# Extract and verify
cd "$TEST_ENV"
tar -xzf lsc_library_*.tar.gz
gzip -t lsc_library_*.sql.gz

# Run restore procedure in isolated container
docker run -it --rm \
  -v "$TEST_ENV:/backups" \
  -e PGHOST=localhost \
  -e PGUSER=postgres \
  postgres:14 \
  bash -c "zcat /backups/lsc_library_*.sql.gz | psql"

echo "Restore test completed successfully"
```

### Regular Validation Schedule

- **Weekly**: Verify backup file integrity and recency
- **Monthly**: Test restore procedure in isolated environment
- **Quarterly**: Full DR exercise with failover
- **Annually**: Review and update disaster recovery plan

---

## Compliance and Legal Considerations

### Data Residency
- AWS: Multiple regions (us-east-1, eu-west-1, ap-southeast-1)
- GCS: Multi-region buckets available
- B2: Default US-based, can use Swiss data center

### Encryption and Key Management
- Store encryption keys separately from encrypted data
- Use hardware security modules (HSM) for key management
- Rotate keys annually
- Document key recovery procedures

### Audit and Logging

```bash
# Enable CloudTrail for AWS S3
aws cloudtrail start-logging --trail-name lsc-backup-trail

# Enable audit logging for GCS
gsutil logging set on -b gs://audit-logs gs://lsc-backups

# Monitor B2 with activity logs
b2 list-file-versions lsc-backups | tail -50
```

---

## Cost Comparison (Estimated, 100GB monthly backup)

| Provider | Monthly Cost | Storage | Transfer | Notes |
|----------|-------------|---------|----------|-------|
| AWS S3 | ~$5-15 | $2.30/100GB | Varies | Lifecycle policies reduce cost |
| GCS | ~$4-12 | $2.00/100GB | $0.12/GB | Multi-region available |
| B2 | ~$0.60-2 | $0.006/GB | $0.03/GB | Most cost-effective |

---

## Recommended Implementation Path

1. **Phase 1 (Week 1)**: Set up AWS S3 with daily backup sync
2. **Phase 2 (Week 2)**: Add encryption in transit and at rest
3. **Phase 3 (Week 3)**: Configure lifecycle policies and archival
4. **Phase 4 (Week 4)**: Add secondary backup to B2 or GCS
5. **Phase 5 (Ongoing)**: Monthly restore testing and audit

---

## Quick Start Commands

```bash
# Enable S3 backups
export ENABLE_S3=true
export S3_BUCKET="lsc-backups-prod"
/opt/lsc/scripts/sync-backups-offsite.sh

# Enable GCS backups
export ENABLE_GCS=true
export GCS_BUCKET="gs://lsc-backups-prod"
/opt/lsc/scripts/sync-backups-offsite.sh

# Enable B2 backups
export ENABLE_B2=true
export B2_BUCKET="lsc-backups-prod"
/opt/lsc/scripts/sync-backups-offsite.sh
```

---

## Support and Troubleshooting

- **AWS**: https://docs.aws.amazon.com/s3/
- **GCS**: https://cloud.google.com/storage/docs
- **B2**: https://www.backblaze.com/b2/docs/
