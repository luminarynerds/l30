# LSC Ransomware Recovery Test Plan

> **Date:** February 26, 2026
> **Classification:** CONFIDENTIAL - Library Board + IT Staff Only
> **Status:** Tabletop Exercise Document
> **Scenario:** It's 6:47 AM on a Monday. Staff arrive to find every screen displaying a ransom note. PostgreSQL is encrypted. Redis is wiped. The frontend serves a defacement page. The `.env.prod` file is exfiltrated. You have 72 hours before patron data goes public.

---

## The Nine Questions

---

### 1. When Was Your Last Verified Backup?

#### What We Have

| Backup Type | Schedule | Location | Retention | Verified? |
|-------------|----------|----------|-----------|-----------|
| PostgreSQL dump (`automated-backup.sh`) | Daily at 2:00 AM UTC | `/opt/lsc/backups/daily/` on the **same server** | 30 days | Gzip integrity only |
| PostgreSQL dump (`backup.sh`) | Daily at 2:00 AM UTC | `/opt/lsc/backups/database/` on the **same server** | 7 days | Gzip integrity only |
| Redis RDB (`backup-restore.sh backup-redis`) | On-demand only | `/opt/lsc/backups/` on the **same server** | 30 days | No |
| Config tarball (`backup.sh`) | Daily | `/opt/lsc/backups/database/` | 7 days | No |
| Git repository | Every merge to `main` | GitHub (remote) | Indefinite | Yes (CI passes) |

#### What's Actually Verified

The `verify-backup-restore.sh` script exists and does the right thing: it spins up a temporary PostgreSQL container, restores the latest backup, and queries `users`, `checkouts`, and `catalog_items` to confirm data is present. **But it's scheduled monthly** (cron: `0 4 1 * *`). That means:

- **Best case:** Last verified restore was ~30 days ago
- **Worst case:** It was never run because the cron was never installed on the production server (it's a script in the repo, not a deployed cron entry)

The `verify-backups.sh` script runs weekly and checks file sizes and gzip integrity, but **it does not test restorability**. A valid gzip file can contain a corrupted SQL dump.

#### The Fatal Problem

**All backups are stored on the same server as the database.** If the server is encrypted, the backups are encrypted too. The `BACKUP_S3_BUCKET` environment variable in `automated-backup.sh` supports S3 replication, but it's **gated by an optional env var** — if it was never set in `.env.prod`, off-site backups never happened.

#### Honest Assessment

| Question | Answer |
|----------|--------|
| Do we have a backup? | Probably, if the cron was running |
| Is it off-site? | **Unknown** — depends on whether `BACKUP_S3_BUCKET` was configured |
| Has it been restore-tested? | **Probably not recently** |
| How old is the newest restorable backup? | 0–24 hours if cron ran; 30+ days if the last `verify-backup-restore.sh` was the last validation |
| Can the attacker have poisoned the backups? | **Yes** — if they had access for days before detonation, recent backups may contain backdoors or corrupted data |

#### Action Item (Do This Now, Before an Incident)

```bash
# 1. Verify BACKUP_S3_BUCKET is configured in production
ssh prod-server 'grep BACKUP_S3_BUCKET /opt/lsc/.env.prod'

# 2. Run a manual restore test TODAY
ssh prod-server '/opt/lsc/scripts/verify-backup-restore.sh'

# 3. Copy the latest backup off-server RIGHT NOW
scp prod-server:/opt/lsc/backups/daily/$(ssh prod-server 'ls -t /opt/lsc/backups/daily/ | head -1') ./offline-backup/

# 4. Verify it restores locally
./scripts/verify-backup-restore.sh ./offline-backup/lsc_backup_*.sql.gz
```

---

### 2. Can You Restore to a Clean Environment?

#### What a Clean Restore Requires

The production stack is defined in `docker-compose.prod.yml` with five services:

| Service | Image | Persistent Data | Restore Source |
|---------|-------|-----------------|----------------|
| `database` (PostgreSQL 16 + pgvector) | `pgvector/pgvector:pg16` | `lsc_postgres_data_prod` volume | Backup `.sql.gz` file |
| `redis` | `redis:7-alpine` | `lsc_redis_data_prod` volume | Rebuild from scratch (session cache only) |
| `backend` (FastAPI) | Built from `backend/Dockerfile.prod` | `lsc_uploads` volume (cover images, manuscripts) | **No backup exists for uploads** |
| `frontend` (React) | Built from `frontend/Dockerfile.prod` | None (static build) | Git checkout + build |
| `nginx` | Built from `nginx/Dockerfile.prod` | `lsc_nginx_cache` volume | Rebuild from scratch |

#### Step-by-Step Clean Restore

```bash
# 1. Provision a clean server (or wipe the compromised one AFTER forensics)
# DO NOT reuse the compromised server without full wipe + reinstall

# 2. Install Docker and Docker Compose on the clean server

# 3. Clone the repository
git clone git@github.com:luminarynerds/lsc.git /opt/lsc
cd /opt/lsc
git checkout main  # Use the last known-good tag: v1.2.0

# 4. Restore .env.prod from secure backup
# WARNING: If .env.prod was exfiltrated, ALL secrets must be regenerated:
#   - DATABASE_URL (new DB_PASSWORD)
#   - SECRET_KEY (new value — invalidates all sessions)
#   - JWT_SECRET (new value — invalidates all tokens)
#   - REDIS_PASSWORD (new value)
#   - PII_ENCRYPTION_KEY (MUST use the SAME key or all PII is unreadable)
#   - SENDGRID_API_KEY (rotated via SendGrid dashboard)
#   - SENTRY_DSN (rotated via Sentry dashboard)
#   - All other API keys (Twilio, OpenAI, etc.)

# 5. Start database only
docker compose -f docker-compose.prod.yml up -d database
sleep 15  # Wait for PostgreSQL to initialize

# 6. Restore database from off-site backup
gunzip -c /path/to/offsite/lsc_backup_YYYYMMDD-HHMMSS.sql.gz \
  | docker exec -i lsc-database psql -U lsc -d lsc_library --quiet

# 7. Run migrations (in case backup predates latest schema)
docker compose -f docker-compose.prod.yml up -d backend
docker compose -f docker-compose.prod.yml exec -T backend alembic upgrade head

# 8. Start remaining services
docker compose -f docker-compose.prod.yml up -d

# 9. Verify
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml exec -T backend \
  curl -s http://localhost:8000/health
```

#### Critical Dependency: The PII Encryption Key

The `PII_ENCRYPTION_KEY` (Fernet key) encrypts patron phone numbers, addresses, and emergency contacts. As documented in `docs/FAILURE_PREMORTEM.md` Scenario 1:

- If you lose this key, **all encrypted PII is permanently unreadable**
- If you rotate this key without migration, the `decrypt_pii()` function silently returns ciphertext
- The key **must** be stored separately from the server — in a password manager, hardware security module, or secrets vault

**If the encryption key was only in `.env.prod` on the compromised server and nowhere else, that PII is gone forever even if you restore the database.**

#### What Can't Be Restored

| Data | Why | Impact |
|------|-----|--------|
| `lsc_uploads` volume (patron uploads, indie author manuscripts, board docs) | **No backup process exists for file uploads** | Cover images lost, indie author manuscripts lost, board meeting documents lost |
| Redis session data | Volatile by design | All users logged out (acceptable) |
| Any data created between last backup and incident | Backup is point-in-time | Up to 24 hours of transactions lost |
| Prometheus/Grafana metrics | No backup process | Historical monitoring data lost |
| Application logs | Written to container `json-file` driver | Forensic evidence lost if server wiped |

---

### 3. How Long Until Operational?

#### Timeline Estimate

| Phase | Duration | Bottleneck |
|-------|----------|------------|
| **Detection & Assessment** | 0–2 hours | When did staff notice? Is monitoring alerting? |
| **Incident Response Activation** | 15 minutes | Who has the incident-response.md? Who has authority? |
| **Evidence Preservation** | 1–4 hours | Forensic imaging of compromised server before wipe |
| **Secret Rotation** | 1–2 hours | Generating new keys, rotating external service credentials (SendGrid, Sentry, Twilio, OpenAI) |
| **Clean Server Provisioning** | 1–4 hours | Depends on hosting provider (cloud: minutes; bare metal: hours to days) |
| **Database Restore** | 30 min–2 hours | Depends on backup size and network transfer from off-site storage |
| **Application Deployment** | 15–30 minutes | `docker compose up` + migrations |
| **Verification & Smoke Testing** | 30 min–1 hour | Run `scripts/smoke_test.sh`, `scripts/validate-deployment.sh` |
| **DNS/Network Cutover** | 5–30 minutes | If pointing to new server IP |
| **Staff Notification & Access Restoration** | 1–2 hours | Password resets for all staff (old JWT_SECRET is compromised) |

#### Realistic Total

| Scenario | Time to Operational |
|----------|-------------------|
| **Best case** (off-site backup exists, cloud hosting, practiced team) | **4–8 hours** |
| **Likely case** (off-site backup exists but untested, some fumbling) | **12–24 hours** |
| **Worst case** (no off-site backup, bare-metal hosting, unpracticed) | **48–72 hours or longer** |
| **Catastrophic** (no backup at all, PII key lost) | **Weeks** (manual data re-entry from paper records, as described in FAILURE_PREMORTEM Scenario 6) |

#### What Keeps the Library Functioning During Outage

The library is a physical place. Patrons still walk in. Staff need to:
- Check out books (paper checkout logs — do they exist?)
- Look up patron accounts (printed patron lists from recent reports?)
- Process returns (pile them, process when system is back)
- Answer reference questions (these work without a computer)
- Run scheduled programs (calendar printout from last week?)

**Every hour of downtime costs patron trust. Every day costs community confidence in the library.**

---

### 4. What's Permanently Lost?

#### If Off-Site Backups Exist

| Data Category | Status | Notes |
|---------------|--------|-------|
| Patron records | Recoverable (up to last backup) | 0–24 hours of new registrations lost |
| Checkout history | Recoverable (up to last backup) | Recent checkouts/returns lost |
| Fine payments | Recoverable (up to last backup) | **Financial reconciliation required** for gap period |
| Catalog records | Recoverable | Catalog changes since backup lost |
| Hold queue | Recoverable | May have stale holds |
| File uploads | **PERMANENTLY LOST** | No backup process for `lsc_uploads` volume |
| Reading program progress | Recoverable (up to last backup) | Patron frustration for lost progress |
| Board meeting documents | **PERMANENTLY LOST** | If stored only in uploads |
| Indie author manuscripts | **PERMANENTLY LOST** | Authors must re-upload |
| Monitoring history | **PERMANENTLY LOST** | Prometheus/Grafana data |

#### If No Off-Site Backups Exist

Everything above, plus:

| Data Category | Status | Impact |
|---------------|--------|--------|
| **All patron records** | LOST | 12,000+ patrons must re-register |
| **All checkout history** | LOST | No way to know who has what book |
| **All financial records** | LOST | Fines, payments, refunds — audit nightmare |
| **PII encryption key** | LOST | Even if database is somehow recovered, encrypted fields are garbage |
| **Circulation statistics** | LOST | State library reporting gaps — compliance issue |

#### If PII Encryption Key Is Lost (Regardless of Backup Status)

Even with a perfect database restore, these fields are **permanently unreadable**:
- Patron phone numbers
- Patron addresses
- Emergency contact information
- Any other field processed through `encrypt_pii()` in `backend/app/core/encryption.py`

Patron names and emails (used for login) are stored in plaintext and would survive. But contact information would need to be re-collected from every patron.

---

### 5. Who Makes the Pay/Don't Pay Decision?

#### Decision Authority

This is **not** an IT decision. This is a governance decision involving:

| Role | Responsibility |
|------|---------------|
| **Library Board of Directors** | Final authority on expenditure of public funds |
| **Library Director** | Operational recommendation to the board |
| **Municipal/County Legal Counsel** | Legal implications of payment (sanctions, OFAC compliance) |
| **Cyber Insurance Provider** | Whether policy covers ransom, and conditions |
| **Law Enforcement (FBI IC3)** | Guidance on whether payment will result in decryption |
| **IT Lead / Security Lead** | Technical assessment of recovery alternatives |

#### Decision Framework

```
Can we restore from backups?
├── YES, fully → DO NOT PAY. Restore and move on.
├── YES, but with data loss → Assess what's lost vs. ransom cost.
│   └── Lost data is re-creatable (new registrations, recent checkouts)
│       → DO NOT PAY. Accept the loss. Re-enter from paper records.
│   └── Lost data is irreplaceable (years of records, PII key)
│       → Escalate to board. Consider all options.
└── NO backups exist
    └── What is the ransom amount vs. cost of rebuilding?
    └── Is there evidence the attacker can actually decrypt?
    └── Does payment violate OFAC sanctions? (Treasury Dept risk)
    └── Does our cyber insurance cover this?
    └── FBI recommendation?
```

#### Why "Don't Pay" Is Usually the Right Answer

1. **No guarantee of decryption.** ~20% of organizations that pay never get working decryption keys
2. **Paying funds future attacks.** On LSC and on other libraries
3. **OFAC risk.** If the attacker is a sanctioned entity, payment is a federal crime
4. **Double extortion.** Attacker already has the data. Payment doesn't prevent publication
5. **Public funds.** Using taxpayer money to pay criminals has political and legal consequences
6. **LSC can rebuild.** The application is fully defined in code (GitHub). The database can be restored from backup. The primary risk is the PII encryption key and the gap between last backup and incident

#### Pre-Incident Preparation (Do This Now)

- [ ] Verify cyber insurance policy exists and covers ransomware
- [ ] Establish relationship with FBI field office (IC3) before an incident
- [ ] Document the board's pre-authorized response framework
- [ ] Store the PII encryption key in a separate, offline location
- [ ] Ensure legal counsel is identified and on retainer

---

### 6. What's the Communication Plan?

#### Hour 0–1: Internal Notification

**Channel:** Phone calls (not email — email may be compromised)

| Who | Message | By Whom |
|-----|---------|---------|
| Library Director | "We have a cybersecurity incident. Systems are down. Activating incident response plan." | IT Lead |
| All Staff | "Do not turn on work computers. Do not connect personal devices to library WiFi. Use cell phones only." | Library Director |
| Board Chair | "Briefing in 2 hours. May need emergency board session." | Library Director |
| Municipal IT / County IT | "Library systems compromised. Requesting assistance." | IT Lead |
| Cyber Insurance Provider | "Potential claim. Incident in progress." | Library Director |

#### Hour 1–4: External Notification (Required)

| Who | Timeline | Legal Basis | Content |
|-----|----------|-------------|---------|
| FBI Internet Crime Complaint Center (IC3) | Immediately | Best practice + CISA recommendation | Full technical details |
| State Attorney General | Per state law (typically 30–72 hours) | State breach notification laws | Scope of breach, data affected |
| State Library Commission | Within 24 hours | Reporting obligation | Impact on library services |
| Local law enforcement | Within 24 hours | If theft/fraud involved | Incident report |

#### Hour 4–24: Patron Notification (If Data Exposed)

Per GDPR (72-hour requirement) and state breach notification laws:

**Template (adapt from `docs/security/incident-response.md`):**

```
Subject: Important Security Notice from Little Schitt Creek Library

Dear [Patron Name],

We are writing to inform you of a cybersecurity incident that affected
the Little Schitt Creek Library's computer systems on [DATE].

WHAT HAPPENED:
Our systems were targeted by a ransomware attack. We are working with
law enforcement and cybersecurity professionals to investigate.

WHAT INFORMATION MAY BE AFFECTED:
- Your name and library card number
- Your email address
- [If PII encrypted: Your phone number and address were encrypted
  and likely not accessible to the attacker]
- [If PII NOT encrypted: Your phone number and address may have
  been accessed]

WHAT WE ARE DOING:
- We have reported this to law enforcement
- We are restoring systems from secure backups
- We are implementing additional security measures
- We have engaged cybersecurity professionals

WHAT YOU SHOULD DO:
1. Change your library account password when our systems are restored
2. Be alert for phishing emails that reference the library
3. Consider placing a fraud alert with credit bureaus if your address
   was exposed
4. Contact us at [PHONE] with questions

We sincerely apologize for this incident.

Little Schitt Creek Library
```

#### Ongoing Communication

| Audience | Channel | Frequency |
|----------|---------|-----------|
| Staff | Phone tree / Signal group | Every 4 hours during active incident |
| Board | Email (personal, not work) | Daily briefing |
| Patrons | Library website (once restored), local newspaper, social media | Initial notice + restoration notice |
| Media | Prepared statement from Library Director only | As needed, reactive only |
| State regulators | Formal written reports | Per statutory deadlines |

---

### 7. What's the Legal Reporting Requirement?

#### Federal

| Requirement | Timeline | Authority | Notes |
|-------------|----------|-----------|-------|
| FBI IC3 Report | Immediately | FBI | Voluntary but strongly recommended. Required for insurance claims |
| CISA Report | 72 hours | CIRCIA (if applicable) | Required for critical infrastructure. Libraries may qualify |
| FTC Report | If COPPA data breached | FTC | Required if children's PII exposed (LSC has `CHILD` role users) |

#### State (Varies — LSC Must Know Its Jurisdiction)

Most states require notification within 30–60 days. Key examples:

| State | Notification Deadline | Authority | Threshold |
|-------|----------------------|-----------|-----------|
| CA | 30 days (individuals), 15 days (AG if 500+ affected) | Cal. Civ. Code § 1798.82 (as amended by SB 446, eff. Jan 1, 2026) | 500+ CA residents |
| NY | "Most expedient time" | NY Gen. Bus. Law § 899-aa | Any NY resident |
| TX | 60 days | Tex. Bus. & Com. Code § 521.053 | 250+ TX residents |
| FL | 30 days | Fla. Stat. § 501.171 | 500+ FL residents |
| IL | "Most expedient time" | 815 ILCS 530/10 | Any IL resident |

**Critical:** If LSC has patrons from multiple states (likely for a public library near state borders or serving remote cardholders), the **most restrictive** notification deadline applies.

#### Library-Specific

| Requirement | Timeline | Authority |
|-------------|----------|-----------|
| State Library Commission | Varies by state | State library agency |
| Patron confidentiality breach report | Per state library confidentiality law | See `docs/security/state-compliance.md` for per-state laws |
| Insurance carrier notification | Per policy terms (typically 24–48 hours) | Cyber insurance carrier |

#### GDPR (If Any EU Patrons)

| Requirement | Timeline | Notes |
|-------------|----------|-------|
| Data Protection Authority notification | 72 hours from discovery | Required if personal data breach |
| Individual notification | "Without undue delay" | Required if high risk to rights/freedoms |
| Documentation | Immediate | All breaches must be documented regardless |

#### What to Document for Legal

From the moment of discovery, maintain an **immutable incident log** (paper notebook is fine):

1. Exact time of discovery and who discovered it
2. What systems were affected (screenshot the ransom note)
3. What data was potentially exposed
4. Every action taken, by whom, and when
5. Every communication sent, to whom, and when
6. Decisions made and rationale
7. Evidence of backup verification
8. Forensic imaging timestamps
9. Law enforcement case numbers

---

### 8. How Do You Prevent Re-Infection?

#### Immediate (During Recovery)

| Action | Why |
|--------|-----|
| **Do NOT restore to the same server without full wipe** | Persistence mechanisms survive restarts |
| **Change EVERY credential** | Assume all secrets in `.env.prod` are compromised: DB password, Redis password, SECRET_KEY, JWT_SECRET, all API keys |
| **Do NOT reuse the PII_ENCRYPTION_KEY** for new data | Use it only to decrypt existing data, then re-encrypt with a new key |
| **Forensic analysis of backup before restore** | Recent backups may contain backdoors planted before encryption |
| **Scan Git history** | Verify no malicious commits were pushed |

#### Infrastructure Hardening (Post-Recovery)

| Current State | Gap | Fix |
|---------------|-----|-----|
| Database port bound to localhost (`127.0.0.1:5434`) | Good, but server access = DB access | Add `DATABASE_REQUIRE_SSL=true` enforcement, not just config |
| Redis bound to localhost (`127.0.0.1:6379`) | Password required but stored in `.env.prod` | Move to managed Redis with IAM auth |
| `no-new-privileges:true` on all containers | Good | Ensure host OS also has AppArmor/SELinux |
| `cap_drop: ALL` on backend/nginx | Good | Verify no container escape vectors |
| Server SSH access | Unknown — single point of failure | Require SSH key + 2FA, disable password auth |
| Secrets in `.env.prod` on disk | **All secrets in one plaintext file** | Migrate to Docker secrets, Vault, or AWS Secrets Manager |
| No network segmentation beyond Docker bridge | Attacker on host owns everything | Consider separate VPC/VLAN for database |
| Backups on same server | **Single point of destruction** | Mandatory off-site backup with different credentials |

#### Backup Hardening

| Current | Required |
|---------|----------|
| Backups stored locally in `/opt/lsc/backups/` | Move to S3 with **separate AWS credentials** that the production server cannot delete (use S3 Object Lock) |
| `BACKUP_S3_BUCKET` is optional | Make it **required** — fail deployment if not configured |
| No backup immutability | Enable S3 Object Lock (WORM) — even root can't delete backups for retention period |
| Monthly restore verification | **Weekly** restore verification with alerting on failure |
| No backup of file uploads | Add `lsc_uploads` volume to backup pipeline (or migrate to S3 with `STORAGE_BACKEND=s3`) |

#### Monitoring & Detection

| Current | Gap | Fix |
|---------|-----|-----|
| Sentry for errors | Doesn't detect ransomware patterns | Add file integrity monitoring (AIDE, Tripwire, or OSSEC) |
| Prometheus metrics | No security-specific alerts | Alert on: mass file modifications, unusual DB connections, failed SSH attempts |
| Application audit logs | Good, but stored on same server | Ship logs to external SIEM (even a free tier: Elastic Cloud, Grafana Cloud) |
| `docker-health-check.sh` exists | Checks service health, not security | Add canary: write a known value to DB every hour, alert if it's gone |
| No intrusion detection | Attacker operated undetected | Deploy OSSEC or CrowdStrike Falcon |

#### Access Control

| Current | Fix |
|---------|-----|
| Unknown SSH access policy | Require SSH key auth only, disable password auth, use fail2ban |
| Unknown number of people with server access | Audit and minimize. Two people maximum for production |
| `.env.prod` readable by anyone on server | `chmod 600 .env.prod`, owned by deploy user only |
| No MFA for server access | Require MFA for SSH (Google Authenticator PAM module) |
| GitHub access controls unknown | Require 2FA for all GitHub org members, branch protection on `main` |

---

### 9. What Changes After Recovery?

#### Immediate Policy Changes

1. **Off-site backups are mandatory, not optional.** Remove the `if [ -n "${BACKUP_S3_BUCKET:-}" ]` gate from `automated-backup.sh`. If S3 is not configured, the backup script should **fail loudly**, not silently skip.

2. **Weekly restore tests with alerting.** Promote `verify-backup-restore.sh` from monthly to weekly. Route results to Slack/email. If it fails, someone gets paged.

3. **Secrets out of flat files.** Migrate from `.env.prod` to a secrets manager. At minimum, use Docker secrets. The PII encryption key gets stored in a hardware security module or a geographically separate secrets vault with separate access credentials.

4. **Immutable backup storage.** S3 Object Lock with a 90-day retention. Even a compromised server cannot delete its own backups.

5. **File uploads get backed up.** Either migrate to `STORAGE_BACKEND=s3` (already supported in config) or add the `lsc_uploads` volume to the backup pipeline.

#### Infrastructure Changes

| Change | Priority | Effort |
|--------|----------|--------|
| S3 Object Lock for backups | P0 | Low — config change |
| Migrate `STORAGE_BACKEND` to S3 | P0 | Low — already supported |
| Deploy file integrity monitoring (AIDE/OSSEC) | P1 | Medium |
| External log shipping (SIEM) | P1 | Medium |
| SSH hardening (key-only + MFA + fail2ban) | P0 | Low |
| Secrets manager migration | P1 | Medium |
| Separate backup credentials (can't delete from prod server) | P0 | Low |
| Network segmentation for database | P2 | High |
| Endpoint detection (EDR) on server | P1 | Medium |
| Automated vulnerability scanning | P2 | Medium |

#### Process Changes

| Change | Owner |
|--------|-------|
| **Quarterly ransomware tabletop exercise** | Library Director + IT Lead |
| **Annual penetration test** | External security consultant |
| **Staff security awareness training** | Library Director |
| **Paper-based fallback procedures** documented and practiced | Circulation Manager |
| **Emergency contact tree** tested monthly (phone, not email) | Library Director |
| **Insurance policy review** — verify ransomware coverage and conditions | Board Treasurer |
| **Board-approved incident response authority** — pre-authorize emergency spending | Library Board |

#### Documentation Changes

| Document | Change Needed |
|----------|---------------|
| `docs/security/incident-response.md` | Add ransomware-specific playbook (not just a bullet in the quarterly drill list) |
| `docs/operations/RUNBOOKS.md` | Add "Restore from off-site backup" procedure |
| `docs/FAILURE_PREMORTEM.md` | Scenario 6 (backup failure) has come to life — update with this exercise's findings |
| `scripts/automated-backup.sh` | Remove optional S3 gating — make off-site backup mandatory |
| `docker-compose.prod.yml` | Add ClamAV as required service (Scenario 10 from premortem — attack vector) |
| `.env.example` | Add `BACKUP_S3_BUCKET` to Section 3 (Storage) as REQUIRED, not optional |

---

## Recovery Runbook: Quick Reference

For printing and keeping in a physical binder at the circulation desk.

### Phase 1: STOP (First 30 Minutes)

```
□ DO NOT turn off servers (preserve evidence)
□ DO NOT pay the ransom without board authorization
□ DO disconnect the server from the network (pull ethernet / disable NIC)
□ DO photograph/screenshot the ransom note
□ DO call the Library Director
□ DO call law enforcement (FBI IC3: ic3.gov)
□ DO switch to paper checkout procedures
□ DO notify cyber insurance carrier
```

### Phase 2: ASSESS (30 Minutes – 2 Hours)

```
□ What systems are affected? (database, backend, frontend, all?)
□ Is the ransom note from a known ransomware family? (check ID Ransomware)
□ When did the attack likely start? (check last known-good log entries)
□ Are off-site backups available? Check S3 bucket
□ Is the PII encryption key available from offline storage?
□ Are GitHub credentials compromised? Check for unauthorized commits
□ Document everything in a physical notebook with timestamps
```

### Phase 3: RESTORE (2–12 Hours)

```
□ Provision clean server (DO NOT reuse compromised hardware without wipe)
□ Clone repo from GitHub: git checkout v1.2.0 (or latest known-good tag)
□ Generate ALL new secrets (see deploy-production.sh for checklist)
□ Restore PII_ENCRYPTION_KEY from offline storage (same key, not new)
□ Restore database from off-site backup
□ Run migrations: alembic upgrade head
□ Start services: docker compose -f docker-compose.prod.yml up -d
□ Run smoke test: scripts/smoke_test.sh
□ Run deployment validation: scripts/validate-deployment.sh
□ Verify patron data is accessible and PII decrypts correctly
```

### Phase 4: NOTIFY (Concurrent with Phase 3)

```
□ State Attorney General (per breach notification law)
□ State Library Commission
□ All patrons (email template in incident-response.md)
□ Local media (prepared statement from Director only)
□ Staff (phone tree — system restoration timeline)
□ Board (emergency session if needed for funding/decisions)
```

### Phase 5: HARDEN (First Week After Recovery)

```
□ Enable S3 Object Lock on backup bucket
□ Move file uploads to S3 (STORAGE_BACKEND=s3)
□ Install file integrity monitoring
□ Ship logs to external SIEM
□ Harden SSH (key-only + MFA + fail2ban)
□ Rotate all remaining API keys (SendGrid, Sentry, Twilio, OpenAI)
□ Audit GitHub org access and enforce 2FA
□ Schedule penetration test within 30 days
□ Schedule post-mortem with full staff within 1 week
```

---

## The Uncomfortable Truths

1. **Your backups are probably on the same server that got encrypted.** The S3 replication is optional and may not be configured. Check today.

2. **Nobody has tested a full restore recently.** The `verify-backup-restore.sh` script is excellent but may never have been run in production. Run it today.

3. **If the PII encryption key is only in `.env.prod`, it's a single point of failure for all patron contact data.** Back it up to a separate, offline location today.

4. **File uploads have no backup at all.** Indie author manuscripts, cover images, and board documents vanish if the server is lost.

5. **The ransom note is the easy part.** The hard part is the 3 months of forensic investigation, regulatory reporting, patron notification, media management, board questions, and staff overtime that follow.

6. **The attacker was probably in your system for weeks before they encrypted.** The backups from the last few days may contain their backdoor. You may need to restore from an older, verified-clean backup.

7. **Paper still works.** Have checkout logs, patron lists, and a manual circulation procedure ready. The library doesn't close because the computer is down.

---

## Drill Schedule

| Exercise | Frequency | Participants | Duration |
|----------|-----------|-------------|----------|
| Backup restore test | Weekly (automated) | IT Lead (reviews results) | Automated |
| Off-site backup verification | Monthly | IT Lead | 1 hour |
| Tabletop ransomware exercise | Quarterly | All staff + Board | 2 hours |
| Full recovery drill (practice restore to clean env) | Semi-annually | IT Lead + Director | 4 hours |
| External penetration test | Annually | External consultant | 1 week |
| Insurance policy review | Annually | Board Treasurer + Director | 1 hour |

---

**This document is the nightmare you hope never happens. Read it, practice it, and make the changes listed above so that when it does happen — and statistically, it will — you recover in hours, not months.**

---

**Document Version:** 1.0
**Author:** Security tabletop exercise
**Last Updated:** February 26, 2026
**Next Review:** May 26, 2026
**Classification:** CONFIDENTIAL — Library Board + IT Staff Only
