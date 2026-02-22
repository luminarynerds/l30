# LSC Library - Production Deployment Checklist

Complete checklist for deploying to production safely and successfully.

---

## Deployment Overview

**Total Time:** Full deployment takes 4-6 hours across multiple phases

**Phases:**
1. Pre-Deployment (1-2 weeks before) - Planning & Preparation
2. 48 Hours Before - Final validation
3. 24 Hours Before - Staging verification
4. Day of Deployment - Execution (2-3 hours)
5. Post-Deployment - Monitoring & validation

---

## Phase 1 of 5: Pre-Deployment (1-2 weeks before)

**Time: 8-12 hours spread over 1-2 weeks**

### Code & Testing

**Time: ~4 hours**

- [ ] All feature branches merged to main
- [ ] All tests passing: `pytest` (coverage >70%)
      ```bash
      cd backend && pytest --cov=app --cov-report=term
      ```
      **Expected:** Coverage >70%, all tests green

- [ ] No security vulnerabilities detected
      ```bash
      # Run security scan
      pip install safety
      safety check
      ```

- [ ] Code review completed and approved
      **Verify:** All PRs have 2+ approvals

- [ ] Database migrations tested on staging
      ```bash
      # On staging environment
      alembic upgrade head
      ```

- [ ] API documentation updated and verified
      **Check:** http://staging.example.com/docs

- [ ] Frontend build produces no errors
      ```bash
      cd frontend && npm run build
      ```
      **Expected:** Build completes without errors

- [ ] Performance testing completed
      **Run load test with expected traffic volume**

---

### Infrastructure & Provisioning

**Time: ~4 hours**

- [ ] 🔴 Production server provisioned and hardened
      **Server specs:** 4+ CPU cores, 8GB+ RAM, 100GB+ SSD

- [ ] 🔴 SSH key pairs generated and distributed securely
      ```bash
      ssh-keygen -t ed25519 -C "production-deployment"
      ```

- [ ] 🔴 Domain name registered and DNS configured
      **Verify:** `nslookup yourdomain.com`

- [ ] 🔴 SSL certificate obtained (Let's Encrypt or commercial)
      **Verify:** Certificate valid for 90+ days

- [ ] 🟡 Firewall rules configured
      **Required ports:** 22 (SSH), 80 (HTTP), 443 (HTTPS)
      ```bash
      sudo ufw allow 22/tcp
      sudo ufw allow 80/tcp
      sudo ufw allow 443/tcp
      sudo ufw enable
      ```

- [ ] 🔴 Docker and Docker Compose installed
      ```bash
      docker --version  # 20.10+
      docker-compose --version  # 2.20+
      ```

- [ ] ⚪ Monitoring stack set up (if using Prometheus/Grafana)
- [ ] ⚪ Log aggregation configured (if using ELK or similar)

---

### Documentation & Runbooks

**Time: ~2 hours**

- [ ] 🟡 Deployment guide reviewed and team trained
      **Location:** `/opt/lsc/docs/operations/DEPLOYMENT.md`

- [ ] 🟡 Runbooks created for common incidents
      **Location:** `/opt/lsc/docs/operations/RUNBOOKS.md`

- [ ] ⚪ Architecture documentation updated
- [ ] ⚪ Database schema documented
- [ ] ⚪ API endpoints documented
- [ ] 🟡 Team communication channels established
      **Setup:** Slack/Discord for deployment coordination

- [ ] 🔴 Escalation procedures defined
      **Who to call if deployment fails**

---

### Team & Permissions

**Time: ~2 hours**

- [ ] 🔴 Deployment team identified and trained
      **Minimum 2 people required for deployment**

- [ ] 🟡 On-call rotation scheduled
- [ ] 🔴 Emergency contacts collected
- [ ] 🔴 IAM roles configured with least privilege
- [ ] 🔴 Git SSH keys configured for CI/CD
- [ ] 🔴 Database access credentials secured

> **What Could Go Wrong:**
>
> **Incomplete team preparation:**
> - Deployment fails due to missing access
> - No one available to handle emergencies
> - Unclear escalation path
>
> **Prevention:**
> - Verify all team members have necessary access
> - Test credentials before deployment day
> - Document emergency procedures

---

## Phase 2 of 5: 48 Hours Before Deployment

**Time: 3-4 hours**

### Final Code Validation

**Time: ~30 minutes**

- [ ] 🔴 All commits pushed to main branch
      ```bash
      git status  # Should be clean
      git push origin main
      ```

- [ ] 🔴 Git tags created for release version
      ```bash
      git tag -a v1.0.0 -m "Release 1.0.0"
      git push origin v1.0.0
      ```

- [ ] 🔴 No uncommitted changes on production branch
- [ ] 🔴 No hardcoded secrets or passwords in code
      ```bash
      # Search for common secrets
      grep -r "password\|secret\|api_key" --include="*.py" backend/
      ```

---

### Environment Configuration

**Time: ~1 hour**

- [ ] 🔴 Environment file created with all values (`.env.prod` preferred; `.env.production` accepted)
      ```bash
      cp .env.example .env.prod
      nano .env.prod
      ```

- [ ] 🔴 All `CHANGE_ME` placeholders replaced
      **Verify:** `grep -i "change_me\|todo\|fixme" .env.prod`
      Should return nothing

- [ ] 🔴 `SECRET_KEY` generated (32+ characters)
      ```bash
      python3 -c "import secrets; print(secrets.token_urlsafe(32))"
      ```

- [ ] 🔴 `JWT_SECRET` generated (different from SECRET_KEY)
      ```bash
      python3 -c "import secrets; print(secrets.token_urlsafe(32))"
      ```

- [ ] 🔴 Database password generated (strong, 32+ characters)
      ```bash
      python3 -c "import secrets; print(secrets.token_urlsafe(32))"
      ```

- [ ] 🔴 Redis password generated (strong, 32+ characters)
- [ ] 🟡 SendGrid API key obtained (if using email)
- [ ] 🟡 Sentry DSN obtained (if using error tracking)
- [ ] 🔴 CORS_ORIGINS set to production domain
      ```bash
      CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
      ```

- [ ] 🔴 Environment file permissions set
      ```bash
      chmod 600 .env.prod
      ```

---

### Secrets Management

**Time: ~30 minutes**

- [ ] 🔴 All secrets stored securely (not in git)
      ```bash
      git status  # .env.prod should NOT appear
      ```

- [ ] 🔴 Secrets backup location confirmed
      **Store encrypted backup in password manager**

- [ ] 🔴 Access to secrets restricted to approved personnel
- [ ] 🟡 Secrets rotation schedule established
      **Recommended:** Rotate every 90 days

---

### Docker Image Build

**Time: ~15 minutes**

- [ ] 🔴 Docker images build successfully locally
      ```bash
      docker-compose build
      ```
      **Expected:** No errors

- [ ] 🔴 No build errors or warnings
- [ ] 🟡 Image sizes checked and optimized
      ```bash
      docker images | grep lsc
      ```
      **Backend should be <2GB, Frontend <500MB**

- [ ] ⚪ Security scan of images (if available)
      ```bash
      docker scan lsc_backend
      ```

---

### Database Preparation

**Time: ~30 minutes**

- [ ] 🔴 Database server ready and accessible
      ```bash
      psql -h your-db-host -U postgres -c "SELECT version();"
      ```

- [ ] 🔴 Database user created with appropriate permissions
      ```sql
      CREATE USER lsc WITH PASSWORD 'strong_password';
      GRANT ALL PRIVILEGES ON DATABASE lsc_library TO lsc;
      ```

- [ ] 🔴 Database backup tested successfully
      ```bash
      pg_dump -U lsc lsc_library > test_backup.sql
      ```

- [ ] 🔴 Migration scripts reviewed
      ```bash
      alembic history
      ```

- [ ] 🔴 Rollback procedure tested
      **Test on staging environment**

---

### SSL Certificate

**Time: ~30 minutes**

- [ ] 🔴 Certificate obtained and valid
      ```bash
      openssl x509 -in cert.pem -text -noout
      ```

- [ ] 🔴 Certificate chain complete (fullchain.pem)
- [ ] 🔴 Certificate expiration date noted
      **Should be valid for 90+ days**

- [ ] 🟡 Auto-renewal configured (if Let's Encrypt)
- [ ] 🔴 Certificate permissions set correctly
      ```bash
      chmod 600 /etc/letsencrypt/live/yourdomain.com/privkey.pem
      ```

> **What Could Go Wrong:**
>
> **Missing or incorrect environment variables:**
> - Services fail to start
> - Database connections fail
> - Authentication doesn't work
>
> **Prevention:**
> - Use validation script: `./scripts/validate-deployment.sh`
> - Test on staging first
> - Keep backup of working .env file

---

## Phase 3 of 5: 24 Hours Before Deployment

**Time: 2-3 hours**

### Staging Deployment

**Time: ~1 hour**

- [ ] 🔴 Deploy to staging environment
      ```bash
      # On staging server
      git pull origin main
      docker-compose build
      docker-compose up -d
      ```

- [ ] 🔴 Run full test suite on staging
      ```bash
      docker exec lsc-backend pytest tests/ -v
      ```
      **Expected:** All tests pass

- [ ] 🟡 Performance testing on staging completed
      **Run load test for 10 minutes**

- [ ] 🟡 Load test with expected traffic volume
- [ ] 🔴 Database migration tested on staging
      ```bash
      docker exec lsc-backend alembic upgrade head
      ```

- [ ] 🔴 Backup and restore tested on staging
- [ ] 🔴 Health checks passing on staging
      ```bash
      curl https://staging.example.com/health
      ```
      **Expected:** {"status": "healthy"}

- [ ] 🔴 Security headers verified on staging
      ```bash
      curl -I https://staging.example.com | grep -i "strict-transport-security\|x-frame-options"
      ```

---

### Communication

**Time: ~30 minutes**

- [ ] 🟡 Deployment window announced to team/stakeholders
      **Email template:**
      ```
      Subject: Production Deployment - [Date] at [Time]

      We will be deploying version 1.0.0 to production on [Date] at [Time].
      Expected downtime: 15-30 minutes
      Rollback plan: Available if issues occur
      ```

- [ ] 🟡 Maintenance window scheduled
- [ ] ⚪ Status page prepared (if applicable)
- [ ] ⚪ Customer notification prepared (if needed)
- [ ] 🔴 On-call team notified and ready

---

### Backup & Rollback

**Time: ~1 hour**

- [ ] 🔴 Full backup created and tested
      ```bash
      ./scripts/backup-restore.sh backup-all
      ```

- [ ] 🔴 Rollback procedure documented and reviewed
      **Location:** `/opt/lsc/docs/operations/DEPLOYMENT.md#rollback`

- [ ] 🔴 Previous version tagged in git
      ```bash
      git tag -a v0.9.9 -m "Previous stable version"
      ```

- [ ] 🔴 Previous Docker images backed up
      ```bash
      docker save lsc_backend:latest > backend_backup.tar
      ```

- [ ] 🔴 Deployment rollback steps practiced
      **Practice on staging environment**

---

### Final Validation Script

**Time: ~15 minutes**

- [ ] 🔴 Run: `./scripts/validate-deployment.sh`
      ```bash
      ./scripts/validate-deployment.sh
      ```

- [ ] 🔴 All checks passing
      **Expected:** All validation checks green

- [ ] 🔴 No errors or critical warnings
- [ ] 🔴 Confirm all prerequisites met

> **What Could Go Wrong:**
>
> **Staging environment doesn't match production:**
> - Issues appear in production that weren't in staging
> - Different configurations
> - Different data volume
>
> **Prevention:**
> - Keep staging environment as close to production as possible
> - Test with production-like data volumes
> - Use same environment variables (with different secrets)

---

## Phase 4 of 5: Day of Deployment

**Time: 2-3 hours**

### Pre-Deployment (30 minutes before)

**Time: ~30 minutes**

- [ ] 🔴 Notify team: deployment starting
      **Post in team chat: "Production deployment starting in 30 minutes"**

- [ ] 🔴 Verify all systems online
      ```bash
      curl https://yourdomain.com/health
      ```

- [ ] 🔴 Verify team members available for support
      **Minimum 2 people on standby**

- [ ] 🔴 Double-check environment variables
      ```bash
      grep -E "SECRET_KEY|DATABASE_URL" .env.prod | wc -l
      ```
      **Should return 2 (both variables present)**

- [ ] 🔴 Verify database backups completed
      ```bash
      ls -lh backups/ | tail -5
      ```

- [ ] 🔴 Verify SSL certificate in place
      ```bash
      ls -l /etc/letsencrypt/live/yourdomain.com/
      ```

- [ ] 🔴 Do final health check on staging
      ```bash
      curl https://staging.example.com/health
      ```

---

### Deployment Execution

**Time: ~45 minutes**

**Progress: Starting deployment (Step 1 of 4)**

- [ ] 🔴 Clone/pull latest code
      ```bash
      cd /opt/lsc
      git pull origin main
      ```
      **Expected:** Already up to date OR Fast-forward merge

**Progress: Validating deployment (Step 2 of 4)**

- [ ] 🔴 Run validation
      ```bash
      ./scripts/validate-deployment.sh
      ```
      **Expected:** All checks pass

**Progress: Creating backup (Step 3 of 4)**

- [ ] 🔴 Create pre-deployment backup
      ```bash
      ./scripts/backup-restore.sh backup-all
      ```
      **Wait:** 2-5 minutes for backup completion

**Progress: Executing deployment (Step 4 of 4)**

- [ ] 🔴 Execute deployment
      ```bash
      ./deploy.sh
      ```

- [ ] 🔴 Monitor deployment logs in real-time
      ```bash
      docker-compose logs -f
      ```
      **Watch for:** "Application startup complete"

- [ ] 🔴 Wait for deployment to complete
      **Typical time:** 10-15 minutes

---

### Post-Deployment Validation (30 minutes)

**Time: ~30 minutes**

**Progress: Validation checks (1 of 8)**

- [ ] 🔴 Run health check
      ```bash
      ./scripts/health-check.sh https://yourdomain.com
      ```
      **Expected:** All checks pass

**Progress: Service status check (2 of 8)**

- [ ] 🔴 Verify all services running
      ```bash
      docker-compose ps
      ```
      **Expected:** All services show "Up" or "Up (healthy)"

**Progress: Log check (3 of 8)**

- [ ] 🔴 Check container logs for errors
      ```bash
      docker-compose logs --tail=100 | grep -i error
      ```
      **Expected:** No critical errors

**Progress: Frontend check (4 of 8)**

- [ ] 🔴 Test frontend: Visit https://yourdomain.com
      **Expected:** Page loads successfully

**Progress: API health check (5 of 8)**

- [ ] 🔴 Test API health
      ```bash
      curl https://yourdomain.com/api/health
      ```
      **Expected:** {"status": "ok", "version": "1.0.0"}

**Progress: API docs check (6 of 8)**

- [ ] 🔴 Test API docs: Visit https://yourdomain.com/docs
      **Expected:** Swagger UI loads

**Progress: SSL check (7 of 8)**

- [ ] 🔴 Verify SSL certificate
      ```bash
      curl -I https://yourdomain.com | grep "HTTP/2 200"
      ```
      **Expected:** HTTP/2 200 response

**Progress: Security headers check (8 of 8)**

- [ ] 🔴 Check security headers present
      ```bash
      curl -I https://yourdomain.com | grep -E "Strict-Transport|X-Frame|X-Content"
      ```

- [ ] 🔴 Verify database connected
      ```bash
      docker exec lsc-backend python -c "from app.core.database import engine; print('DB OK')"
      ```

- [ ] 🔴 Verify Redis connected
      ```bash
      docker exec lsc-redis redis-cli PING
      ```
      **Expected:** PONG

- [ ] 🔴 Check disk space
      ```bash
      df -h /opt/lsc
      ```
      **Expected:** <80% used

- [ ] 🔴 Monitor resource usage
      ```bash
      docker stats --no-stream
      ```
      **Expected:** CPU <50%, Memory reasonable

---

### Functional Testing (1 hour)

**Time: ~1 hour**

- [ ] 🔴 Login works correctly
      1. Go to https://yourdomain.com
      2. Click "Login"
      3. Enter test credentials
      4. Verify successful login

- [ ] 🔴 Create test user account
      ```bash
      curl -X POST https://yourdomain.com/api/v1/auth/register \
        -H "Content-Type: application/json" \
        -d '{"email":"test@example.com","password":"Test123!","username":"testuser"}'
      ```

- [ ] 🟡 Search/browse library catalog
- [ ] 🟡 Create test event
- [ ] 🟡 Generate test report
- [ ] 🟡 Test file upload/download
- [ ] ⚪ Test notifications (if enabled)
- [ ] ⚪ Test email sending (if enabled)

---

### Performance Verification

**Time: ~15 minutes**

- [ ] 🔴 Response times acceptable
      ```bash
      for i in {1..10}; do time curl -s https://yourdomain.com/health > /dev/null; done
      ```
      **Expected:** <200ms average

- [ ] 🔴 No unusual error rates
- [ ] 🔴 CPU usage normal (<50%)
- [ ] 🔴 Memory usage normal
- [ ] 🔴 Disk usage normal (<80%)
- [ ] 🟡 Database queries performing well
- [ ] 🟡 No slow query warnings

---

### Security Verification

**Time: ~15 minutes**

- [ ] 🔴 HTTPS working correctly
- [ ] 🔴 HSTS header present
      ```bash
      curl -I https://yourdomain.com | grep -i "strict-transport-security"
      ```

- [ ] 🔴 X-Frame-Options header present
- [ ] 🔴 Content-Security-Policy header correct
- [ ] 🟡 Rate limiting working on auth endpoints
- [ ] 🔴 No exposed secrets in logs
      ```bash
      docker-compose logs | grep -i "password\|secret\|key" | head -20
      ```
      **Expected:** No actual secret values shown

- [ ] 🔴 No unintended access patterns

> **What Could Go Wrong:**
>
> **Service starts but doesn't work correctly:**
> - Configuration errors
> - Database migration issues
> - Missing environment variables
>
> **What to do:**
> 1. Check logs immediately: `docker-compose logs`
> 2. Verify health endpoints
> 3. If critical: Execute rollback procedure
> 4. If minor: Document and schedule fix

---

## Phase 5 of 5: Post-Deployment (1 hour after)

**Time: ~1 hour**

### Final Verification

**Time: ~20 minutes**

- [ ] 🔴 All services healthy
      ```bash
      docker-compose ps
      watch 'docker stats --no-stream | head -6'
      ```

- [ ] 🔴 No critical errors in logs
      ```bash
      docker-compose logs --since=1h | grep -i "error\|critical" | wc -l
      ```
      **Expected:** <5 errors

- [ ] 🔴 Response times acceptable
- [ ] 🔴 Database transactions normal
- [ ] 🔴 All health checks passing
- [ ] 🔴 Backup created successfully
      ```bash
      ls -lh backups/ | tail -1
      ```

- [ ] 🟡 Monitoring alerting functioning

---

### Documentation & Communication

**Time: ~20 minutes**

- [ ] 🟡 Update deployment log with details
      **Document:**
      - Deployment time
      - Version deployed
      - Issues encountered
      - Time to resolve

- [ ] 🟡 Document any issues encountered
- [ ] 🔴 Notify team: deployment complete
      **Post:** "Production deployment v1.0.0 complete. All systems operational."

- [ ] 🟡 Send status notification to stakeholders
- [ ] ⚪ Update status page (if applicable)
- [ ] 🟡 Create retrospective notes

---

### Monitoring Setup

**Time: ~20 minutes**

- [ ] 🔴 Confirm monitoring alerts active
      **Test:** Trigger test alert

- [ ] 🔴 Set up notification channels
      **Configure:** Slack/email/PagerDuty

- [ ] 🟡 Verify log aggregation working
- [ ] 🟡 Check error tracking (Sentry) receiving errors
      **Visit:** https://sentry.io → Your Project

- [ ] 🟡 Monitor dashboard displaying correct data

---

## 24 Hours After Deployment

**Time: ~30 minutes**

### Stability Monitoring

- [ ] 🔴 Review logs for any issues
      ```bash
      docker-compose logs --since=24h | grep -i "error\|warning" > 24h-issues.log
      ```

- [ ] 🔴 Check error rates are normal
      **Target:** <0.1% error rate

- [ ] 🔴 Verify backup completed successfully
      ```bash
      ls -lh backups/ | grep $(date +%Y%m%d)
      ```

- [ ] 🟡 Monitor database performance
- [ ] 🔴 Check no unusual resource usage
- [ ] 🔴 Verify no security incidents

---

### User Testing

- [ ] 🟡 Solicit feedback from early users
- [ ] 🟡 Check support/error channels for issues
- [ ] 🔴 Verify no major functionality broken
- [ ] 🟡 Check API response times acceptable

---

### Post-Deployment Review

- [ ] 🟡 Deployment timeline review
      **Questions:**
      - What went well?
      - What could be improved?
      - Any unexpected issues?

- [ ] 🟡 Issues encountered documented
- [ ] 🟡 Lessons learned documented
- [ ] 🟡 Improvements identified for next deployment
- [ ] 🟡 Team debrief completed

---

## Ongoing Maintenance Tasks

### Weekly Tasks

**Time: ~30 minutes/week**

- [ ] 🟡 Review monitoring dashboard
- [ ] 🟡 Check no active alerts
- [ ] 🔴 Verify backup completed
      ```bash
      ls -lh backups/ | tail -7
      ```

- [ ] 🔴 Check disk space (ensure >20% free)
      ```bash
      df -h / | grep -v tmpfs
      ```

- [ ] 🟡 Monitor error rates
- [ ] 🟡 Review performance metrics

---

### Monthly Tasks

**Time: ~2 hours/month**

- [ ] 🟡 Check for security advisories
- [ ] 🟡 Update Docker base images if needed
- [ ] 🟡 Review access logs for anomalies
- [ ] 🟡 Verify firewall rules still correct
- [ ] 🔴 Check SSL certificate expiration (>30 days)
      ```bash
      echo | openssl s_client -connect yourdomain.com:443 2>/dev/null | openssl x509 -noout -dates
      ```

---

### Quarterly Tasks

**Time: ~4 hours/quarter**

- [ ] 🟡 Test disaster recovery procedure
- [ ] 🟡 Run full test suite
- [ ] 🟡 Update dependencies and security patches
- [ ] 🟡 Review and update documentation
- [ ] 🟡 Rotate credentials (if policy requires)
- [ ] 🟡 Audit access logs

---

## Emergency Procedures

### If Deployment Fails

**Time to execute: ~15 minutes**

- [ ] 🔴 Stop deployment process immediately
      ```bash
      docker-compose down
      ```

- [ ] 🔴 Restore from previous backup
      ```bash
      ./scripts/backup-restore.sh restore-db <backup_file>
      ```

- [ ] 🔴 Notify team of rollback
      **Post:** "Deployment failed. Executing rollback procedure."

- [ ] 🔴 Run health checks
      ```bash
      ./scripts/health-check.sh https://yourdomain.com
      ```

- [ ] 🔴 Document failure details
- [ ] 🟡 Schedule post-mortem

---

### If Services Go Down

- [ ] 🔴 Check service status
      ```bash
      docker-compose ps
      ```

- [ ] 🔴 Review error logs
      ```bash
      docker-compose logs --tail=100
      ```

- [ ] 🔴 Restart failed services
      ```bash
      docker-compose up -d
      ```

- [ ] 🔴 If restart fails, attempt restore from backup
- [ ] 🔴 Escalate if issues persist

---

### If Performance Degrades

- [ ] 🔴 Check resource usage
      ```bash
      docker stats
      ```

- [ ] 🟡 Review slow queries
- [ ] 🟡 Check for database locks
- [ ] 🟡 Verify no runaway processes
- [ ] 🟡 Consider temporary traffic throttling
- [ ] 🟡 Plan optimization changes

---

### If Security Incident Detected

- [ ] 🔴 Isolate affected systems
      ```bash
      docker-compose stop <affected_service>
      ```

- [ ] 🔴 Preserve logs and evidence
      ```bash
      docker-compose logs > security-incident-$(date +%Y%m%d_%H%M%S).log
      ```

- [ ] 🔴 Notify security team
- [ ] 🔴 Follow incident response procedures
- [ ] 🟡 Consider backup/restore
- [ ] 🔴 Implement remediation

---

## Rollback Procedure

**Time: ~20 minutes**

> **Critical Box:**
>
> 🔴 **Only execute rollback if deployment has critical issues**
>
> Signs that rollback is needed:
> - Multiple services failing
> - Data corruption
> - Security breach
> - Complete service unavailability

### Rollback Steps

```bash
# Step 1: Verify current backup exists
./scripts/backup-restore.sh list
# Expected: Recent backup file listed

# Step 2: Document current state
docker-compose logs > rollback-logs-$(date +%Y%m%d_%H%M%S).txt

# Step 3: Restore from backup
./scripts/backup-restore.sh restore-db <backup_file>
# Wait: 2-10 minutes depending on database size

# Step 4: Checkout previous version
git checkout <previous_tag>
# Example: git checkout v0.9.9

# Step 5: Stop current containers
docker-compose down

# Step 6: Rebuild with previous version
docker-compose build
# Wait: 5-10 minutes

# Step 7: Start services
docker-compose up -d

# Step 8: Verify health
./scripts/health-check.sh https://yourdomain.com
# Expected: All checks pass

# Step 9: Notify team
# Post: "Rollback to v0.9.9 complete. Investigating deployment failure."
```

---

## Sign-Off

**Deployment completed and verified:**

**Deployment Date**: _______________

**Version Deployed**: _______________

**Deployed By**: _______________

**Verified By**: _______________

**All checks passed?** [ ] Yes [ ] No

**Known issues**: _______________

**Rollback performed?** [ ] Yes [ ] No

**Notes**: _______________

---

**Last Updated:** January 28, 2026
**Version:** 1.0.0
