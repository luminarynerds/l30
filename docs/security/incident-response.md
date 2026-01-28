# LSC Library - Incident Response

## Types of Incidents

### Severity Level 1 (Critical)
- Data breach confirmed
- Ransomware attack
- Complete system compromise
- Unauthorized administrative access

### Severity Level 2 (High)
- Vulnerability exploitation ongoing
- Elevated error rate (>5%)
- Service degradation
- Unauthorized user access

### Severity Level 3 (Medium)
- Minor vulnerability discovered
- Performance issues (<1000s affected)
- Database errors
- Suspicious but unconfirmed activity

### Severity Level 4 (Low)
- Non-critical errors
- Configuration issues
- Non-security warnings

---

## Incident Response Process

### Phase 1: Detection & Assessment (0-15 min)

```
1. Alert received from monitoring
2. Assess severity level
3. Notify incident response team (Slack #incidents)
4. Page on-call engineer if Level 1-2
```

**Key Questions:**
- What triggered the alert?
- What systems are affected?
- Is data at risk?
- Is the issue ongoing?

### Phase 2: Containment (15-60 min)

```
1. Isolate affected systems if needed
2. Collect evidence (logs, timestamps)
3. Document timeline of events
4. Notify affected users if data exposed
5. DO NOT delete logs or evidence
```

**Actions:**
- Take screenshots of errors
- Export relevant logs
- Document who did what and when
- Preserve system state for investigation

### Phase 3: Investigation (1 hour - days)

```
1. Root cause analysis
2. Determine scope of breach
3. Identify systems affected
4. Review for similar vulnerabilities
```

**Questions to Answer:**
- How did this happen?
- What was the attack vector?
- What data was accessed?
- Are there other vulnerable systems?

### Phase 4: Remediation (variable)

```
1. Fix vulnerability or issue
2. Deploy patch
3. Restore from backup if needed
4. Verify fix is effective
5. Monitor for recurrence
```

**Verification:**
- Test fix in staging first
- Verify issue is resolved
- Check for side effects
- Monitor for 24 hours

### Phase 5: Recovery (variable)

```
1. Restore normal operations
2. Notify users that issue is resolved
3. Document lessons learned
4. Update security procedures
```

### Phase 6: Post-Mortem (within 48 hours)

```
1. Review incident timeline
2. Document findings
3. Identify prevention measures
4. Update runbooks
5. Schedule improvements
```

**Post-Mortem Template:**
- What happened?
- Why did it happen?
- What was the impact?
- How was it resolved?
- How can we prevent it?

---

## Common Incident Scenarios

### Scenario 1: Exposed Credentials

**Detection:**
- Automated scan finds secrets in git
- External notification of exposed keys
- Suspicious database access

**Response:**
1. Identify what was exposed and when
2. Rotate all compromised credentials immediately
3. Review access logs for unauthorized use
4. Remove secrets from git history
5. Implement prevention measures

**See:** [Secrets Management](./secrets-management.md) for detailed procedures

### Scenario 2: SQL Injection Attempt

**Detection:**
- WAF alerts on suspicious queries
- Error logs show SQL syntax in inputs
- Database performance degradation

**Response:**
1. Identify affected endpoints
2. Block malicious IPs (if targeted)
3. Review query parameterization
4. Check for data exfiltration
5. Deploy fix with proper escaping

**Prevention:**
- Use ORM (SQLAlchemy) for queries
- Never concatenate user input into SQL
- Use parameterized queries

### Scenario 3: DDoS Attack

**Detection:**
- Traffic spike (10x normal)
- Services slow or unresponsive
- Rate limit violations

**Response:**
1. Enable aggressive rate limiting
2. Block attacking IPs/regions
3. Scale up infrastructure if possible
4. Contact hosting provider
5. Enable Cloudflare DDoS protection

**Mitigation:**
- Use CDN (Cloudflare)
- Implement rate limiting
- Auto-scaling for traffic spikes

### Scenario 4: Unauthorized Access

**Detection:**
- Failed login attempts from unusual location
- Account activity during off-hours
- Privilege escalation attempts

**Response:**
1. Lock affected accounts immediately
2. Review access logs
3. Check for data exfiltration
4. Reset credentials
5. Enable 2FA if not already active

**Investigation:**
- Who accessed what?
- When did access occur?
- What data was viewed/modified?
- How did they gain access?

### Scenario 5: Data Breach

**Detection:**
- Unauthorized data export
- Database dump found externally
- User reports of compromised data

**Response:**
1. Isolate affected systems immediately
2. Assess scope of breach
3. Notify affected users (legally required)
4. Contact legal/compliance team
5. File breach reports if required

**Legal Requirements:**
- GDPR: Notify within 72 hours
- State laws: Check local requirements
- Document everything

---

## Compromised Secret Procedures

### If SECRET_KEY is Compromised

```bash
# 1. Generate new key
NEW_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")

# 2. Invalidate all sessions
# Update .env.production with new key

# 3. Restart services
docker-compose restart backend

# 4. All users must re-authenticate
# Log confirms "token validation failed"

# 5. Monitor for unauthorized access
# Review logs for suspicious tokens
```

### If Database Password is Compromised

```bash
# 1. Change database password immediately
ALTER USER lsc WITH PASSWORD 'new_strong_password';

# 2. Update APPLICATION DATABASE_URL
# Edit .env.production

# 3. Restart backend
docker-compose restart backend

# 4. Verify new connections work
docker-compose logs backend | grep "database"

# 5. Audit database access logs
# Check for unauthorized queries
```

### If API Key is Compromised

```bash
# 1. Rotate API key in respective service
# https://app.sendgrid.com -> Settings -> API Keys
# https://sentry.io -> Settings -> API Keys

# 2. Update .env.production

# 3. Restart services
docker-compose restart

# 4. Monitor for abuse
# Check service dashboards for suspicious activity

# 5. Review access logs
```

---

## Communication Templates

### For Development Team

```
Subject: URGENT - Security Incident Response Required

All:

We have identified a security incident that requires immediate action.

INCIDENT: [Brief description]
SEVERITY: [Critical/High/Medium/Low]
IMPACT: [What systems/data are affected]

REQUIRED ACTION FOR YOU:
[Specific actions team members need to take]

TIMELINE:
- Now: [Immediate actions]
- Next 2 hours: [Short-term actions]
- Next 24 hours: [Follow-up actions]

If you have questions, contact [incident lead] immediately.

Thank you for your quick action.
```

### For Management

```
Subject: Security Incident Report - [Brief Title]

Summary:
A security incident was identified and [resolved/is being addressed].

Timeline:
- Incident: [Date/time when it occurred]
- Discovery: [Date/time when discovered]
- Resolution: [Date/time when resolved or ETA]

Actions Taken:
- [List of mitigation steps]
- [List of remediation steps]
- [List of prevention measures]

Current Status:
- [Current state of systems]
- [Any ongoing monitoring]
- [Next steps]

Impact:
- [User impact]
- [Data impact]
- [Business impact]
```

### For Affected Users

```
Subject: Important Security Notice

Dear [User/Patron],

We are writing to inform you of a security incident that may have affected
your account.

What Happened:
[Brief, non-technical explanation]

What Information Was Affected:
[Specific data that was exposed]

What We're Doing:
[Steps we've taken to secure systems]

What You Should Do:
1. [Change your password]
2. [Review account activity]
3. [Monitor for suspicious activity]

We take your security seriously and apologize for any inconvenience.

If you have questions, please contact: [support email]

Sincerely,
LSC Library Security Team
```

---

## Contact Information

### Internal Escalation

**On-call Engineer:** Slack #incidents
**Security Lead:** security@littleschitt.com
**Executive:** ops-lead@littleschitt.com

### External Notifications

**Law Enforcement:** Local police (if theft/fraud involved)
**Regulators:** Relevant state library commission (if required)
**Customers:** Via email + website notification
**Press:** Director to handle (if major breach)

---

## Incident Documentation

### Required Information

- Incident ID and timestamp
- Severity level
- Systems affected
- Data at risk
- Timeline of events
- Actions taken
- Evidence collected
- Resolution status

### Incident Log Template

```markdown
# Incident #[ID] - [Brief Title]

**Date/Time:** [ISO 8601 format]
**Severity:** [Critical/High/Medium/Low]
**Status:** [Active/Contained/Resolved]

## Summary
[One paragraph description]

## Timeline
- [HH:MM] - [Event description]
- [HH:MM] - [Event description]

## Impact
- Systems: [List]
- Users: [Count/description]
- Data: [What was affected]

## Actions Taken
1. [Action with timestamp]
2. [Action with timestamp]

## Root Cause
[Technical explanation]

## Prevention Measures
1. [Measure 1]
2. [Measure 2]

## Lessons Learned
[What we learned and what we'll change]
```

---

## Testing & Drills

### Quarterly Incident Response Drill

**Scenario Examples:**
1. Simulated data breach
2. Credentials exposed in git
3. DDoS attack simulation
4. Ransomware scenario

**Goals:**
- Test communication procedures
- Verify backup restoration
- Practice incident documentation
- Train team on response procedures

### Annual Tabletop Exercise

**Participants:**
- Engineering team
- Management
- Legal (if applicable)
- External security consultant

**Outcomes:**
- Updated runbooks
- Improved procedures
- Team training
- Gap identification

---

**Last Updated:** January 28, 2026
**Maintained by:** LSC Security Team
**Next Review:** April 28, 2026

**See Also:**
- [Security Overview](./overview.md)
- [Secrets Management](./secrets-management.md)
- [Security Practices](./practices.md)
