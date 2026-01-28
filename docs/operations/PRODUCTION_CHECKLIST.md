# LSC Library - Production Deployment Checklist

## Pre-Deployment Phase (1-2 weeks before)

### Code & Testing
- [ ] All feature branches merged to main
- [ ] All tests passing: `pytest` (coverage > 70%)
- [ ] No security vulnerabilities detected
- [ ] Code review completed and approved
- [ ] Database migrations tested on staging
- [ ] API documentation updated and verified
- [ ] Frontend build produces no errors
- [ ] Performance testing completed (load test with expected traffic)

### Infrastructure & Provisioning
- [ ] Production server provisioned and hardened
- [ ] SSH key pairs generated and distributed securely
- [ ] Domain name registered and DNS configured
- [ ] SSL certificate obtained (Let's Encrypt or commercial)
- [ ] Firewall rules configured (22, 80, 443)
- [ ] Docker and Docker Compose installed (20.10+, 2.20+)
- [ ] Monitoring stack set up (if using Prometheus/Grafana)
- [ ] Log aggregation configured (if using ELK or similar)

### Documentation & Runbooks
- [ ] Deployment guide reviewed and team trained
- [ ] Runbooks created for common incidents
- [ ] Architecture documentation updated
- [ ] Database schema documented
- [ ] API endpoints documented
- [ ] Team communication channels established
- [ ] Escalation procedures defined

### Team & Permissions
- [ ] Deployment team identified and trained
- [ ] On-call rotation scheduled
- [ ] Emergency contacts collected
- [ ] IAM roles configured with least privilege
- [ ] Git SSH keys configured for CI/CD
- [ ] Database access credentials secured

---

## 48 Hours Before Deployment

### Final Code Validation
- [ ] All commits pushed to main branch
- [ ] Git tags created for release version
- [ ] No uncommitted changes on production branch
- [ ] No hardcoded secrets or passwords in code

### Environment Configuration
- [ ] `.env.production` file created with all production values
- [ ] All `CHANGE_ME` placeholders replaced
- [ ] `SECRET_KEY` generated (32+ characters): `python3 -c "import secrets; print(secrets.token_urlsafe(32))"`
- [ ] `JWT_SECRET` generated (different from SECRET_KEY)
- [ ] Database password generated (strong, 32+ characters)
- [ ] Redis password generated (strong, 32+ characters)
- [ ] SendGrid API key obtained (if using email)
- [ ] Sentry DSN obtained (if using error tracking)
- [ ] CORS_ORIGINS set to production domain
- [ ] `.env.production` permissions set: `chmod 600 .env.production`

### Secrets Management
- [ ] All secrets stored securely (not in git)
- [ ] Secrets backup location confirmed
- [ ] Access to secrets restricted to approved personnel
- [ ] Secrets rotation schedule established

### Docker Image Build
- [ ] Docker images build successfully locally
- [ ] No build errors or warnings
- [ ] Image sizes checked and optimized
- [ ] Security scan of images (if available)

### Database Preparation
- [ ] Database server ready and accessible
- [ ] Database user created with appropriate permissions
- [ ] Database backup tested successfully
- [ ] Migration scripts reviewed
- [ ] Rollback procedure tested

### SSL Certificate
- [ ] Certificate obtained and valid
- [ ] Certificate chain complete (fullchain.pem)
- [ ] Certificate expiration date noted
- [ ] Auto-renewal configured (if Let's Encrypt)
- [ ] Certificate permissions set correctly

---

## 24 Hours Before Deployment

### Staging Deployment
- [ ] Deploy to staging environment
- [ ] Run full test suite on staging
- [ ] Performance testing on staging completed
- [ ] Load test with expected traffic volume
- [ ] Database migration tested on staging
- [ ] Backup and restore tested on staging
- [ ] Health checks passing on staging
- [ ] Security headers verified on staging

### Communication
- [ ] Deployment window announced to team/stakeholders
- [ ] Maintenance window scheduled
- [ ] Status page prepared (if applicable)
- [ ] Customer notification prepared (if needed)
- [ ] On-call team notified and ready

### Backup & Rollback
- [ ] Full backup created and tested
- [ ] Rollback procedure documented and reviewed
- [ ] Previous version tagged in git
- [ ] Previous Docker images backed up
- [ ] Deployment rollback steps practiced

### Final Validation Script
- [ ] Run: `./scripts/validate-deployment.sh`
- [ ] All checks passing
- [ ] No errors or critical warnings
- [ ] Confirm all prerequisites met

---

## Day of Deployment (Deployment Window)

### Pre-Deployment (30 minutes before)
- [ ] Notify team: deployment starting
- [ ] Verify all systems online
- [ ] Verify team members available for support
- [ ] Double-check environment variables
- [ ] Verify database backups completed
- [ ] Verify SSL certificate in place
- [ ] Do final health check on staging

### Deployment Execution
- [ ] Clone/pull latest code: `git pull origin main`
- [ ] Run validation: `./scripts/validate-deployment.sh`
- [ ] Create pre-deployment backup: `./scripts/backup-restore.sh backup-all`
- [ ] Execute deployment: `./scripts/deploy.sh`
- [ ] Monitor deployment logs in real-time
- [ ] Wait for deployment to complete

### Post-Deployment Validation (30 minutes)
- [ ] Run health check: `./scripts/health-check.sh https://littleschitt.com`
- [ ] Verify all services running: `docker-compose ps`
- [ ] Check container logs for errors: `docker-compose logs`
- [ ] Test frontend: Visit https://littleschitt.com
- [ ] Test API health: `curl https://littleschitt.com/api/health`
- [ ] Test API docs: Visit https://littleschitt.com/docs
- [ ] Verify SSL certificate: `curl -I https://littleschitt.com`
- [ ] Check security headers present
- [ ] Verify database connected: Test database operations
- [ ] Verify Redis connected: Test cache operations
- [ ] Check disk space: `df -h /opt/lsc`
- [ ] Monitor resource usage: `docker stats`

### Functional Testing (1 hour)
- [ ] Login works correctly
- [ ] Create test user account
- [ ] Search/browse library catalog
- [ ] Create test event
- [ ] Generate test report
- [ ] Test file upload/download
- [ ] Test notifications (if enabled)
- [ ] Test email sending (if enabled)

### Performance Verification
- [ ] Response times acceptable
- [ ] No unusual error rates
- [ ] CPU usage normal
- [ ] Memory usage normal
- [ ] Disk usage normal
- [ ] Database queries performing well
- [ ] No slow query warnings

### Security Verification
- [ ] HTTPS working correctly
- [ ] HSTS header present
- [ ] X-Frame-Options header present
- [ ] Content-Security-Policy header correct
- [ ] Rate limiting working on auth endpoints
- [ ] No exposed secrets in logs
- [ ] No unintended access patterns

---

## Post-Deployment Phase (1 hour after)

### Final Verification
- [ ] All services healthy
- [ ] No critical errors in logs
- [ ] Response times acceptable
- [ ] Database transactions normal
- [ ] All health checks passing
- [ ] Backup created successfully
- [ ] Monitoring alerting functioning

### Documentation & Communication
- [ ] Update deployment log with details
- [ ] Document any issues encountered
- [ ] Notify team: deployment complete
- [ ] Send status notification to stakeholders
- [ ] Update status page (if applicable)
- [ ] Create retrospective notes

### Monitoring Setup
- [ ] Confirm monitoring alerts active
- [ ] Set up notification channels
- [ ] Verify log aggregation working
- [ ] Check error tracking (Sentry) receiving errors
- [ ] Monitor dashboard displaying correct data

---

## 24 Hours After Deployment

### Stability Monitoring
- [ ] Review logs for any issues
- [ ] Check error rates are normal
- [ ] Verify backup completed successfully
- [ ] Monitor database performance
- [ ] Check no unusual resource usage
- [ ] Verify no security incidents

### User Testing
- [ ] Solicit feedback from early users
- [ ] Check support/error channels for issues
- [ ] Verify no major functionality broken
- [ ] Check API response times acceptable

### Post-Deployment Review
- [ ] Deployment timeline review
- [ ] Issues encountered documented
- [ ] Lessons learned documented
- [ ] Improvements identified for next deployment
- [ ] Team debrief completed

---

## Ongoing Production Maintenance (Weekly)

### Monitoring & Alerts
- [ ] Review monitoring dashboard
- [ ] Check no active alerts
- [ ] Verify backup completed
- [ ] Check disk space (ensure > 20% free)
- [ ] Monitor error rates
- [ ] Review performance metrics

### Security & Updates
- [ ] Check for security advisories
- [ ] Update Docker base images if needed
- [ ] Review access logs for anomalies
- [ ] Verify firewall rules still correct
- [ ] Check SSL certificate expiration (> 30 days)

### Database Maintenance
- [ ] Verify database backups complete and valid
- [ ] Monitor database size
- [ ] Check for long-running queries
- [ ] Verify replication (if applicable)
- [ ] Test backup restore procedure

### Logs & Diagnostics
- [ ] Review application logs for errors
- [ ] Check database logs for warnings
- [ ] Verify log rotation working
- [ ] Confirm log aggregation receiving data
- [ ] Archive old logs appropriately

---

## Monthly Maintenance Tasks

### Full System Review
- [ ] Test disaster recovery procedure
- [ ] Run full test suite
- [ ] Update dependencies and security patches
- [ ] Review and update documentation
- [ ] Rotate credentials (if policy requires)
- [ ] Audit access logs

### Performance Optimization
- [ ] Analyze slow query logs
- [ ] Optimize database indices if needed
- [ ] Review cache hit rates
- [ ] Check for memory leaks
- [ ] Analyze API response times

### Security Audit
- [ ] Review user permissions
- [ ] Check for unused accounts
- [ ] Verify SSL/TLS configuration
- [ ] Scan for vulnerabilities
- [ ] Update security policies

---

## Quarterly Tasks

### Full Deployment Rehearsal
- [ ] Practice full deployment on staging
- [ ] Test rollback procedure
- [ ] Verify backup and restore
- [ ] Update runbooks based on experience
- [ ] Train new team members

### Architecture Review
- [ ] Review system design
- [ ] Assess scalability for projected growth
- [ ] Identify bottlenecks
- [ ] Plan optimizations
- [ ] Update capacity planning

### Compliance & Auditing
- [ ] Verify compliance with policies
- [ ] Generate audit reports
- [ ] Document any violations
- [ ] Update security procedures
- [ ] Review access controls

---

## Emergency Procedures

### If Deployment Fails
- [ ] Stop deployment process immediately
- [ ] Restore from previous backup
- [ ] Notify team of rollback
- [ ] Run health checks
- [ ] Document failure details
- [ ] Schedule post-mortem

### If Services Go Down
- [ ] Check service status: `docker-compose ps`
- [ ] Review error logs: `docker-compose logs`
- [ ] Restart failed services: `docker-compose up -d`
- [ ] If restart fails, attempt restore from backup
- [ ] Escalate if issues persist

### If Performance Degrades
- [ ] Check resource usage: `docker stats`
- [ ] Review slow queries
- [ ] Check for database locks
- [ ] Verify no runaway processes
- [ ] Consider temporary traffic throttling
- [ ] Plan optimization changes

### If Security Incident Detected
- [ ] Isolate affected systems
- [ ] Preserve logs and evidence
- [ ] Notify security team
- [ ] Follow incident response procedures
- [ ] Consider backup/restore
- [ ] Implement remediation

---

## Rollback Procedure (If Needed)

```bash
# 1. Verify current backup
./scripts/backup-restore.sh list

# 2. Document current state
docker-compose logs > rollback-logs.txt

# 3. Restore from backup
./scripts/backup-restore.sh restore-db <backup_file>

# 4. Checkout previous version
git checkout <previous_tag>

# 5. Stop current containers
docker-compose down

# 6. Rebuild with previous version
docker-compose build

# 7. Start services
docker-compose up -d

# 8. Verify health
./scripts/health-check.sh

# 9. Notify team
# Send rollback notification with details
```

---

## Sign-Off

**Deployment Date**: _______________

**Deployed By**: _______________

**Verified By**: _______________

**All checks passed?** [ ] Yes [ ] No

**Known issues**: _______________

**Notes**: _______________

---

Last Updated: 2024-01-21
Version: 1.0.0
