# HTTP 405 Monitoring - Quick Start Guide

## What Is This?

This system monitors when API clients try to use HTTP methods (GET, POST, DELETE, etc.) that aren't supported on specific endpoints, which returns HTTP 405 "Method Not Allowed" errors.

## How Do I Know If There's a Problem?

### Check the Dashboard

```bash
# Get current status (requires admin token)
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics
```

Look at `alert_status.status`:
- **ok** = Normal, no action needed
- **warning** = Elevated errors, investigate trend
- **firing** = Above threshold, needs investigation

### Check Sentry

Go to: https://sentry.io/organizations/your-org/

Filter for: `tag:http_status = 405`

## Most Common Issues

### 1. Client Can't Find an Endpoint

**Symptoms**:
- Single client IP
- Single endpoint path
- Few errors (< 5/hour)

**Fix**:
- Check client configuration
- Verify endpoint path in docs
- Check if endpoint was recently moved

### 2. Old Client Library

**Symptoms**:
- Multiple clients from same IP range
- Multiple different endpoints getting 405s
- Same user agent across errors

**Fix**:
- Check client library version
- Update to latest version
- Review breaking changes

### 3. Recent Deployment Issue

**Symptoms**:
- Spike in errors after deployment
- Multiple endpoints returning 405s
- Errors affect all clients

**Fix**:
```bash
# Check what changed
git log --oneline -5

# Analyze all routes
python analyze_routes.py

# If needed, rollback
git revert <commit-hash>
```

### 4. Bot/Scanner Activity

**Symptoms**:
- High error count (100+/hour)
- Single user agent or IP
- Many different endpoints tried
- Rapid-fire requests

**Fix**:
- Check source IP in logs
- Block if unauthorized in firewall/WAF
- Rate limit if allowed

## Emergency Response

### If 405 Errors > 100/hour

```bash
# 1. Check what changed
git log -1

# 2. Review the errors
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics

# 3. Run route analysis
python analyze_routes.py

# 4. Check main.py for recent changes
git diff HEAD^ backend/app/main.py

# 5. If serious, rollback
git revert <commit-hash>
```

### Contact Information

- **API Team Lead**: [contact info]
- **On-Call Engineer**: [PagerDuty]
- **Slack Channel**: #api-engineering

## Key Endpoints

All require admin authentication token:

| Endpoint | Purpose | Response Time |
|----------|---------|----------------|
| `/api/v1/admin/monitoring/http-405-metrics` | Get all metrics | <100ms |
| `/api/v1/admin/monitoring/http-405-trend?hours=24` | See trend over time | <100ms |
| `/api/v1/admin/monitoring/http-405-health` | System status | <50ms |
| `/api/v1/admin/monitoring/http-405-debug?method=POST&path=/api/v1/books` | Debug specific endpoint | <100ms |

## Alert Thresholds

| Level | Errors/Hour | Alert Type |
|-------|-------------|-----------|
| Low | 20 | Dashboard only |
| Medium | 50 | Slack + Email |
| High | 100 | Page on-call |
| Critical | 150 | Immediate escalation |

## Getting Your Admin Token

```bash
# Login to get token
curl -X POST https://api.littleschitt.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"..."}'

# Use token in header
curl -H "Authorization: Bearer eyJ0eXAi..." \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-metrics
```

## Pre-Commit Hook

Developers can't commit code that introduces new 405 gaps:

```bash
git commit -m "Fix endpoint"

# Pre-commit hook runs:
# 🔍 Analyzing backend routes for 405 error risks...
# 📊 Running route analysis to detect potential 405 gaps...
# ✅ Route analysis passed - no new endpoint gaps detected

# If it fails, run manually:
python analyze_routes.py --fix-gaps
```

## Health Check

System monitors itself:

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" \
  https://api.littleschitt.com/api/v1/admin/monitoring/http-405-health
```

Should return:
```json
{
  "system_status": "operational",
  "capacity_utilization_percent": 24.5,  # Should be < 80%
  "events_tracked": 2450,
  "error_rate_per_hour": 1.75
}
```

## Remember

- **405 errors are usually client-side issues**, not server problems
- Check **what method** the client is trying to use
- Check **which endpoint** is returning 405
- Most are easy to fix by updating client code
- Use the debugging endpoint to get detailed context

## Need Help?

See full documentation: `/docs/HTTP_405_MONITORING_SETUP.md`
