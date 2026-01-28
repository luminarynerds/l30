# LSC Library - Production Monitoring Dashboard

## Overview

This document outlines the monitoring infrastructure, key metrics, alert thresholds, escalation procedures, and SLA targets for the LSC Library production environment.

## Table of Contents

1. [Monitoring Architecture](#monitoring-architecture)
2. [Key Metrics](#key-metrics)
3. [Alert Thresholds](#alert-thresholds)
4. [Escalation Procedures](#escalation-procedures)
5. [SLA Targets](#sla-targets)
6. [Dashboard Views](#dashboard-views)
7. [Incident Response](#incident-response)
8. [On-Call Responsibilities](#on-call-responsibilities)

---

## Monitoring Architecture

### Components

```
┌─────────────────────────────────────────────────────────────┐
│                   LSC Library Services                      │
│  ┌──────────┐  ┌────────┐  ┌──────────┐  ┌─────────────┐   │
│  │ Backend  │  │Database│  │  Redis   │  │   Nginx     │   │
│  │  (Port   │  │(Port   │  │ (Port    │  │  (Port      │   │
│  │  8000)   │  │5432)   │  │  6379)   │  │  80/443)    │   │
│  └────┬─────┘  └───┬────┘  └────┬─────┘  └─────┬───────┘   │
│       │            │             │              │           │
│       └────────────┼─────────────┼──────────────┘           │
│                    │             │                          │
│              Metrics Exporters                              │
│              ┌─────v─────┐  ┌───v────┐                     │
│              │  Backend  │  │  Node  │                     │
│              │ Exporter  │  │Explorer│                     │
│              └─────┬─────┘  └───┬────┘                     │
└───────────────────┼────────────┼─────────────────────────────┘
                    │            │
           ┌────────v────────────v────────┐
           │    Prometheus (Port 9090)    │
           │  • Metrics collection        │
           │  • 15-day retention          │
           │  • Alert evaluation          │
           └────────┬─────────────────────┘
                    │
        ┌───────────┼───────────┐
        │           │           │
        v           v           v
    ┌──────────┐ ┌─────────┐ ┌─────────┐
    │Alertmanager│ Grafana  │  ELK    │
    │(Port 9093) │(Port    │(Port    │
    │• Alerts   │3000)    │9200)    │
    │• Routing  │• Visual │• Logs   │
    │• Silence  │• Panels │• Analysis
    └─────┬──────┘ └────────┘ └────────┘
          │
    ┌─────v────────────┐
    │Notification      │
    │• Slack           │
    │• Email           │
    │• PagerDuty       │
    │• SMS             │
    └──────────────────┘
```

### Monitoring Stack

| Component | Purpose | Port | Retention |
|-----------|---------|------|-----------|
| Prometheus | Metrics collection & storage | 9090 | 15 days |
| Alertmanager | Alert routing & notifications | 9093 | N/A |
| Grafana | Visualization & dashboards | 3000 | N/A |
| Elasticsearch | Centralized logging | 9200 | 30 days |
| Logstash | Log aggregation | 5000 | N/A |
| Kibana | Log visualization | 5601 | N/A |

---

## Key Metrics

### System Metrics

| Metric | Description | Unit | Normal Range |
|--------|-------------|------|--------------|
| `system_cpu_usage` | CPU utilization | % | 0-70% |
| `system_memory_usage` | Memory consumption | bytes | < 80% |
| `system_disk_usage` | Disk space used | bytes | < 85% |
| `node_network_transmit_bytes_total` | Network throughput out | bytes/sec | Variable |
| `node_network_receive_bytes_total` | Network throughput in | bytes/sec | Variable |
| `node_context_switches_total` | Context switches | switches/sec | < 10000 |

### Container Metrics

| Metric | Description | Unit | Normal Range |
|--------|-------------|------|--------------|
| `docker_container_status` | Service status (0=down, 1=up) | binary | 1 |
| `docker_container_memory_bytes` | Container memory usage | bytes | < 80% limit |
| `docker_container_cpu_usage_seconds_total` | Container CPU time | seconds | Variable |
| `docker_container_restarts_total` | Container restart count | count | 0-1 |

### Database Metrics

| Metric | Description | Unit | Normal Range |
|--------|-------------|------|--------------|
| `pg_up` | Database availability | binary | 1 |
| `pg_stat_activity_count` | Active connections | count | < 80 |
| `pg_stat_activity_max_duration_seconds` | Longest running query | seconds | < 300 |
| `pg_database_size_bytes` | Database size | bytes | Variable |
| `pg_table_size_bytes` | Table size | bytes | Variable |
| `pg_index_size_bytes` | Index size | bytes | Variable |
| `pg_stat_user_tables_seq_scan` | Sequential scans | count | < indexed scans |
| `pg_stat_user_tables_n_tup_ins` | Rows inserted | count | Variable |
| `pg_stat_user_tables_n_tup_upd` | Rows updated | count | Variable |
| `pg_stat_user_tables_n_tup_del` | Rows deleted | count | Variable |

### Cache Metrics

| Metric | Description | Unit | Normal Range |
|--------|-------------|------|--------------|
| `redis_up` | Redis availability | binary | 1 |
| `redis_connected_clients` | Connected clients | count | < 10000 |
| `redis_memory_used_bytes` | Memory used | bytes | < 80% |
| `redis_keys_total` | Total keys | count | Variable |
| `redis_operations_per_second` | Ops throughput | ops/sec | Variable |
| `redis_evicted_keys_total` | Keys evicted | count | 0 |

### API Metrics

| Metric | Description | Unit | Normal Range |
|--------|-------------|------|--------------|
| `http_requests_total` | Total HTTP requests | count | Variable |
| `http_request_duration_seconds` | Request latency | seconds | < 5 |
| `http_requests_in_progress` | In-flight requests | count | < 100 |
| `http_response_size_bytes` | Response body size | bytes | < 10MB |
| `api_errors_total` | Total errors | count | 0 (ideally) |
| `api_health_status` | API health check | binary | 1 |

### Business Metrics

| Metric | Description | Unit | Normal Range |
|--------|-------------|------|--------------|
| `books_total` | Total books in library | count | Variable |
| `users_total` | Total registered users | count | Variable |
| `loans_active` | Active book loans | count | Variable |
| `reservations_pending` | Pending reservations | count | Variable |

---

## Alert Thresholds

### Critical Alerts (Immediate Action Required)

| Alert | Condition | Action | Severity |
|-------|-----------|--------|----------|
| `ServiceDown` | Service unavailable for > 2 min | Page on-call | CRITICAL |
| `DatabaseDown` | Database unreachable | Page ops team | CRITICAL |
| `RedisDown` | Cache unavailable | Page ops team | CRITICAL |
| `HighMemoryUsage` | Memory > 90% for 5 min | Kill non-essential processes | CRITICAL |
| `CriticalDiskSpace` | Disk > 95% | Archive/delete logs | CRITICAL |
| `HighAPIErrorRate` | Errors > 10% for 2 min | Roll back deployment | CRITICAL |
| `DatabaseConnectionPoolExhausted` | Connections > 95% | Kill idle connections | CRITICAL |
| `MultipleServicesDown` | > 2 services down | Initiate incident response | CRITICAL |
| `BackupFailed` | Backup job failed | Immediate investigation | CRITICAL |

### Warning Alerts (Investigation Required)

| Alert | Condition | Action | Severity |
|-------|-----------|--------|----------|
| `HighCPUUsage` | CPU > 80% for 5 min | Investigate processes | WARNING |
| `HighMemoryUsage` | Memory > 85% for 5 min | Monitor & prepare | WARNING |
| `HighDiskUsage` | Disk > 85% for 10 min | Archive logs | WARNING |
| `HighDatabaseConnections` | Connections > 80% | Review queries | WARNING |
| `LongRunningQueries` | Query > 5 min for 10 min | Kill/optimize query | WARNING |
| `HighAPIResponseTime` | Response time > 5s for 2 min | Check database | WARNING |
| `HighAPIErrorRate` | Errors > 5% for 5 min | Check logs | WARNING |
| `ContainerHighMemoryUsage` | Memory > 85% for 5 min | Monitor | WARNING |
| `ServiceRestartingFrequently` | > 0.1 restarts/min | Investigate crashes | WARNING |
| `HighNginxErrorRate` | Errors > 5% for 5 min | Check backend | WARNING |
| `NoRecentBackup` | No backup in 24 hours | Check backup job | WARNING |

### Info Alerts (Awareness)

| Alert | Condition | Action | Severity |
|-------|-----------|--------|----------|
| `HighRedisEvictionRate` | > 100 evictions/sec | Monitor memory | INFO |
| `HighRedisExpiringKeys` | > 50% keys expiring | Review TTL settings | INFO |
| `SSLCertificateExpiring` | Cert expires in < 30 days | Renew certificate | INFO |

---

## Alert Thresholds Configuration

```yaml
# Prometheus alert rules (/opt/lsc/monitoring/alerts.yaml)
Alert: HighCPUUsage
Condition: (100 - avg CPU idle %) > 80
Duration: 5 minutes
Action: WARNING
Escalation: After 30 min: CRITICAL

Alert: HighMemoryUsage
Condition: (Used Memory / Total Memory) > 90%
Duration: 5 minutes
Action: CRITICAL
Escalation: Immediate page

Alert: HighDiskUsage
Condition: (Used Disk / Total Disk) > 85%
Duration: 10 minutes
Action: WARNING
Escalation: After 30 min: CRITICAL if > 95%

Alert: ServiceDown
Condition: docker_container_status == 0
Duration: 2 minutes
Action: CRITICAL
Escalation: Immediate page

Alert: DatabaseConnections
Condition: active_connections > 80
Duration: 5 minutes
Action: WARNING
Escalation: After 10 min: CRITICAL if > 95%

Alert: APIResponseTime
Condition: avg_response_time > 5 seconds
Duration: 2 minutes
Action: WARNING
Escalation: After 5 min: CRITICAL if > 10 seconds

Alert: APIErrorRate
Condition: (5xx errors / total requests) > 5%
Duration: 5 minutes
Action: WARNING
Escalation: After 2 min: CRITICAL if > 10%

Alert: BackupFailed
Condition: backup_status == 0
Duration: 5 minutes
Action: CRITICAL
Escalation: Immediate page
```

---

## Escalation Procedures

### Level 1: Automated Response (0-5 minutes)

1. Alert fires in Prometheus
2. Alertmanager receives alert
3. Auto-notifications:
   - Slack #alerts channel
   - Email to ops team
   - Incident ticket created

**Actions**:
- Check service status dashboard
- Review recent logs
- Check for known issues

### Level 2: On-Call Response (5-15 minutes)

1. On-call engineer notified via:
   - Slack mention
   - Email
   - Phone call (if critical)
2. On-call joins war room channel
3. Begins investigation:
   - Review logs
   - Check metrics
   - Verify backup systems

**Escalation trigger**: Alert not acknowledged in 5 minutes

### Level 3: Incident Command (15-30 minutes)

1. Incident commander assigned
2. War room established
3. Communication plan activated:
   - Slack updates every 15 minutes
   - Email to stakeholders
   - Executive summary if applicable

**Escalation trigger**: Issue not resolved in 15 minutes

### Level 4: Full Team Activation (30+ minutes)

1. Declare Severity 1 incident
2. All teams mobilized
3. Executive notification
4. Customer communication initiated

**Escalation trigger**: Issue impacts > 10% of users or > 30 minutes

### On-Call Escalation Chain

```
Primary On-Call
    ↓ (5 min no response)
Secondary On-Call
    ↓ (5 min no response)
Team Lead
    ↓ (5 min no response)
Engineering Manager
    ↓ (5 min no response)
Director of Engineering
```

### Incident Severity Levels

| Level | Impact | Response Time | Escalation |
|-------|--------|---------------|------------|
| P1 (Critical) | Service down, data loss | < 5 min | Immediate |
| P2 (High) | Significant degradation | < 15 min | 5 min |
| P3 (Medium) | Minor impact | < 1 hour | 15 min |
| P4 (Low) | Cosmetic issues | < 4 hours | None |

---

## SLA Targets

### Service Availability

```
Monthly Uptime Target: 99.9% (43.2 minutes downtime allowed)
Quarterly Uptime Target: 99.95% (3.6 hours downtime allowed)
Annual Uptime Target: 99.99% (52.6 minutes downtime allowed)
```

### Performance Targets

| Metric | Target | Measured By |
|--------|--------|------------|
| API Response Time (95th percentile) | < 500 ms | Prometheus |
| API Response Time (99th percentile) | < 2000 ms | Prometheus |
| Error Rate (4xx+5xx) | < 0.1% | Nginx logs |
| Database Query Time (95th percentile) | < 100 ms | Prometheus |
| Cache Hit Ratio | > 95% | Redis metrics |

### Backup Objectives

| Metric | Target | Strategy |
|--------|--------|----------|
| Recovery Time Objective (RTO) | < 1 hour | Hot standby ready |
| Recovery Point Objective (RPO) | < 15 minutes | Hourly snapshots |
| Backup Success Rate | 99.9% | Daily automated + weekly verification |

### Support Response Times

| Priority | Initial Response | Resolution Target |
|----------|-----------------|------------------|
| Critical | 5 minutes | 1 hour |
| High | 15 minutes | 4 hours |
| Medium | 1 hour | 24 hours |
| Low | 4 hours | 7 days |

---

## Dashboard Views

### 1. Executive Dashboard

**Purpose**: High-level system health for stakeholders

**Key Panels**:
- Overall uptime percentage
- Error rate (last 24h)
- Number of active users
- Revenue impact (if applicable)

**Refresh Rate**: 5 minutes

### 2. Operations Dashboard

**Purpose**: Detailed monitoring for ops team

**Key Panels**:
- Service status grid
- System resources (CPU, Memory, Disk)
- Database performance
- Cache hit ratio
- Network I/O
- Top errors (last hour)

**Refresh Rate**: 1 minute

### 3. Developer Dashboard

**Purpose**: Application-level metrics for developers

**Key Panels**:
- API error rate by endpoint
- Response time distribution
- Database query performance
- Cache hit/miss ratio
- Request volume by endpoint
- Recent deployments

**Refresh Rate**: 30 seconds

### 4. Database Dashboard

**Purpose**: Deep database monitoring

**Key Panels**:
- Connection pool status
- Query performance
- Slow query log
- Table size trends
- Index usage
- Replication lag
- Transaction rate

**Refresh Rate**: 30 seconds

### 5. Security Dashboard

**Purpose**: Security and compliance monitoring

**Key Panels**:
- Failed login attempts
- Unauthorized access attempts
- SSL certificate expiration
- Database access logs
- Firewall alerts
- Data access patterns

**Refresh Rate**: 1 minute

### 6. Business Metrics Dashboard

**Purpose**: Business KPIs

**Key Panels**:
- Books in library (trend)
- Active users (current)
- Loans per day
- Reservation queue size
- Popular books
- Revenue per transaction

**Refresh Rate**: 5 minutes

---

## Incident Response

### Quick Reference

```bash
# Check service status
docker-compose -f docker-compose.prod.yml ps

# View health status
curl http://localhost/api/health

# Check logs (last 100 lines)
/opt/lsc/scripts/log-analysis.sh 1 all

# Check metrics
/opt/lsc/scripts/metrics-exporter.sh

# Verify backups
/opt/lsc/scripts/verify-backups.sh

# Restart services
docker-compose -f docker-compose.prod.yml restart

# Access Prometheus
http://localhost:9090

# Access Grafana
http://localhost:3000

# Access Kibana
http://localhost:5601
```

### Common Issues and Solutions

#### Issue: Service Down

```bash
# 1. Check container status
docker-compose -f docker-compose.prod.yml ps service_name

# 2. View container logs
docker-compose -f docker-compose.prod.yml logs service_name --tail 50

# 3. Restart service
docker-compose -f docker-compose.prod.yml restart service_name

# 4. If restart fails, check resource usage
docker stats

# 5. Check disk space
df -h

# 6. Restart all services
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d
```

#### Issue: High Memory Usage

```bash
# 1. Check memory status
free -h

# 2. Find high memory processes
ps aux | sort -nrk 4,4 | head -10

# 3. Check container memory limits
docker stats

# 4. Kill specific container (if needed)
docker kill container_name

# 5. Restart service
docker-compose -f docker-compose.prod.yml restart service_name
```

#### Issue: Database Slow

```bash
# 1. Check active queries
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pid, query, query_start FROM pg_stat_activity WHERE state = 'active';"

# 2. Kill long-running query
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE pid <> pg_backend_pid();"

# 3. Check connection count
docker-compose -f docker-compose.prod.yml exec -T database psql -U lsc -d lsc_library \
  -c "SELECT count(*) FROM pg_stat_activity;"

# 4. Check slow logs
docker-compose -f docker-compose.prod.yml logs database --tail 100 | grep slow
```

#### Issue: API Returning Errors

```bash
# 1. Check API health
curl http://localhost/api/health

# 2. View API logs
docker-compose -f docker-compose.prod.yml logs backend --tail 50

# 3. Check database connectivity
docker-compose -f docker-compose.prod.yml exec -T backend \
  curl -s http://database:5432 2>&1

# 4. Check Redis connectivity
docker-compose -f docker-compose.prod.yml exec -T backend \
  redis-cli -h redis ping

# 5. Restart backend
docker-compose -f docker-compose.prod.yml restart backend
```

---

## On-Call Responsibilities

### Before Shift

- [ ] Review current alerts and ongoing incidents
- [ ] Verify paging is configured correctly
- [ ] Test notification channels (Slack, email, phone)
- [ ] Ensure access to all monitoring tools
- [ ] Review recent incident reports

### During Shift

- [ ] Monitor dashboard continuously
- [ ] Respond to alerts within SLA
- [ ] Update incident status in Slack
- [ ] Keep log of all activities
- [ ] Escalate if needed
- [ ] Communicate with team

### After Shift

- [ ] Handoff to next on-call engineer
- [ ] Document any issues encountered
- [ ] Create incident reports if applicable
- [ ] Update runbooks if needed
- [ ] Share lessons learned

### On-Call Support Resources

**Documentation**:
- `/opt/lsc/DEPLOYMENT_GUIDE.md`
- `/opt/lsc/MONITORING_DASHBOARD.md`
- `/opt/lsc/BACKUP_OFFSITE_SETUP.md`

**Contact Information**:
- Slack: #lsc-incidents
- War Room: [war-room-url]
- PagerDuty: [pagerduty-url]

**Emergency Contacts**:
- On-Call Lead: @on-call-lead
- Team Lead: @team-lead
- Manager: @engineering-manager

---

## Dashboard Access

### Prometheus
- URL: `http://localhost:9090`
- Default user: admin
- Query language: PromQL

### Grafana
- URL: `http://localhost:3000`
- Default user: admin
- Default password: admin (change on first login)

### Kibana (if using ELK)
- URL: `http://localhost:5601`
- Default user: elastic
- Default password: changeme

### Alertmanager
- URL: `http://localhost:9093`
- No authentication by default

---

## Monitoring Best Practices

1. **Alert Fatigue Prevention**
   - Avoid too many non-critical alerts
   - Use alert aggregation and deduplication
   - Set appropriate thresholds based on historical data

2. **Metric Naming**
   - Follow Prometheus naming conventions
   - Use consistent labels across metrics
   - Document metric meanings

3. **Dashboard Design**
   - Keep dashboards focused and clean
   - Use color coding for severity
   - Include historical context

4. **Log Management**
   - Centralize all logs
   - Use structured logging (JSON)
   - Implement proper retention policies

5. **Regular Reviews**
   - Weekly alert review
   - Monthly SLA review
   - Quarterly monitoring infrastructure review

---

## Additional Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Dashboards](https://grafana.com/grafana/dashboards)
- [Alertmanager Guide](https://prometheus.io/docs/alerting/latest/overview/)
- [ELK Stack Documentation](https://www.elastic.co/guide/index.html)
