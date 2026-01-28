# LSC Library System - Production Deployment Guide

## Table of Contents
1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Infrastructure Requirements](#infrastructure-requirements)
3. [Security Setup](#security-setup)
4. [Environment Configuration](#environment-configuration)
5. [Database Setup](#database-setup)
6. [SSL Certificate Setup](#ssl-certificate-setup)
7. [Docker Deployment](#docker-deployment)
8. [Health Checks & Monitoring](#health-checks--monitoring)
9. [Backup & Disaster Recovery](#backup--disaster-recovery)
10. [Troubleshooting](#troubleshooting)
11. [Post-Deployment Verification](#post-deployment-verification)

---

## Pre-Deployment Checklist

Before deploying to production, ensure all items below are completed:

### Infrastructure & Access
- [ ] Production server provisioned (minimum 2 CPU, 4GB RAM, 20GB storage)
- [ ] Domain name registered and DNS configured
- [ ] SSH access configured on production server
- [ ] Git repository access verified
- [ ] Docker and Docker Compose installed (20.10+, 2.20+)

### Secrets & Credentials
- [ ] New `SECRET_KEY` generated (32+ characters)
- [ ] New `JWT_SECRET` generated (32+ characters, different from SECRET_KEY)
- [ ] PostgreSQL password generated (32+ characters, strong mix)
- [ ] Redis password generated (32+ characters, strong mix)
- [ ] SendGrid API key obtained (optional but recommended)
- [ ] Sentry DSN obtained (optional but recommended)
- [ ] All secrets stored securely (NOT in git)

### Code & Configuration
- [ ] All tests passing locally (`pytest`)
- [ ] All code committed to git with descriptive messages
- [ ] Production environment files created (`.env.production`, `.env.staging`)
- [ ] Docker images can be built without errors
- [ ] SSL certificates ready or certbot configured

### Team & Documentation
- [ ] Deployment team trained on runbooks
- [ ] Monitoring & alerting configured
- [ ] Database backup strategy in place
- [ ] Rollback procedure documented
- [ ] Emergency contacts defined

---

## Infrastructure Requirements

### Minimum Production Specifications

```
CPU:      2 cores (4+ recommended for high traffic)
Memory:   4GB RAM (8GB+ recommended)
Storage:  20GB (SSD strongly recommended)
          - 10GB for application containers
          - 10GB for database and backups
Network:  100 Mbps (1 Gbps recommended)
Uptime:   99.9% SLA with automatic failover
Backups:  Daily automated backups with 30-day retention
```

### Server Setup

1. **Update System**
```bash
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y curl wget git htop ufw
```

2. **Install Docker**
```bash
# Remove old Docker versions
sudo apt-get remove docker docker-engine docker.io containerd runc

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

3. **Configure Firewall**
```bash
# Enable UFW
sudo ufw enable

# Allow SSH, HTTP, HTTPS
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Verify rules
sudo ufw status
```

---

## Security Setup

### Non-Root User for Deployment

```bash
# Create deployment user
sudo useradd -m -s /bin/bash lsc-deploy
sudo usermod -aG docker lsc-deploy
sudo usermod -aG sudo lsc-deploy

# Set up SSH key for deployment user
sudo -u lsc-deploy mkdir -p /home/lsc-deploy/.ssh
sudo chmod 700 /home/lsc-deploy/.ssh
# Add your public key to authorized_keys
```

### File Permissions

```bash
# Set secure permissions on configuration files
chmod 600 /opt/lsc/.env.production
chmod 600 /opt/lsc/.env.staging

# Restrict database backup directory
chmod 700 /opt/lsc/backups

# Restrict nginx SSL directory
sudo chmod 700 /etc/letsencrypt/live
sudo chmod 700 /etc/letsencrypt/archive
```

### SSL Security

```bash
# Strong SSL configuration
sudo openssl dhparam -out /etc/letsencrypt/dhparam.pem 2048

# Restrict permissions
sudo chmod 600 /etc/letsencrypt/dhparam.pem
```

---

## Environment Configuration

### Step 1: Create Production Environment File

```bash
# Copy production template
cp /opt/lsc/.env.production /opt/lsc/.env.prod

# Edit with real values
nano /opt/lsc/.env.prod
```

### Step 2: Generate Secure Secrets

```bash
# Generate SECRET_KEY
python3 -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(32))"

# Generate JWT_SECRET
python3 -c "import secrets; print('JWT_SECRET=' + secrets.token_urlsafe(32))"

# Generate Database Password
python3 -c "import secrets; print(secrets.token_urlsafe(32))"

# Generate Redis Password
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Step 3: Configure Database URL

```bash
# Format:
# postgresql+asyncpg://username:password@host:port/database_name

# Example for production:
# DATABASE_URL=postgresql+asyncpg://lsc:YOUR_STRONG_PASSWORD@database:5432/lsc_library

# Example for remote database:
# DATABASE_URL=postgresql+asyncpg://lsc:YOUR_STRONG_PASSWORD@prod-db.example.com:5432/lsc_library
```

### Step 4: Set CORS Origins

```bash
# For single domain
CORS_ORIGINS=https://littleschitt.com,https://www.littleschitt.com

# For multiple domains
CORS_ORIGINS=https://littleschitt.com,https://www.littleschitt.com,https://api.littleschitt.com,https://staging.littleschitt.com
```

---

## Database Setup

### Step 1: Create Database User (If Using External DB)

```sql
-- Connect to PostgreSQL as superuser
psql -U postgres

-- Create database
CREATE DATABASE lsc_library OWNER lsc;

-- Set appropriate settings
ALTER DATABASE lsc_library SET timezone = 'UTC';
```

### Step 2: Initialize Database Schema

```bash
# Connect to running container
docker-compose -f docker-compose.prod.yml exec backend bash

# Run migrations
alembic upgrade head

# Verify tables
psql -U lsc -d lsc_library -c "\dt"
```

### Step 3: Seed Initial Data (Optional)

```bash
# Inside container
python /app/populate_library_content.py

# For test users (staging)
python /app/create_test_users.py
```

---

## SSL Certificate Setup

### Option 1: Let's Encrypt with Certbot (Recommended)

```bash
# Install certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot certonly --standalone -d littleschitt.com -d www.littleschitt.com

# Verify certificate location
ls -la /etc/letsencrypt/live/littleschitt.com/

# Expected files:
# - cert.pem
# - chain.pem
# - fullchain.pem
# - privkey.pem

# Set permissions
sudo chmod 755 /etc/letsencrypt/live/littleschitt.com/
sudo chmod 755 /etc/letsencrypt/archive/littleschitt.com/
sudo chmod 600 /etc/letsencrypt/archive/littleschitt.com/privkey*.pem
```

### Option 2: Auto-Renewal with Certbot

```bash
# Create renewal timer
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Check status
sudo systemctl status certbot.timer

# Test renewal (dry-run)
sudo certbot renew --dry-run

# Reload nginx after certificate renewal
echo "docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T nginx nginx -s reload" | sudo tee /etc/letsencrypt/renewal-hooks/post/reload-nginx.sh
sudo chmod +x /etc/letsencrypt/renewal-hooks/post/reload-nginx.sh
```

### Option 3: Manual Certificate

If using a certificate from another provider:

```bash
# Place files in docker volume mount location
sudo mkdir -p /etc/letsencrypt/live/littleschitt.com
sudo cp your-cert.pem /etc/letsencrypt/live/littleschitt.com/fullchain.pem
sudo cp your-key.pem /etc/letsencrypt/live/littleschitt.com/privkey.pem

# Set permissions
sudo chmod 755 /etc/letsencrypt/live/littleschitt.com
sudo chmod 600 /etc/letsencrypt/live/littleschitt.com/privkey.pem
```

---

## Docker Deployment

### Step 1: Clone Repository

```bash
# As deployment user
cd /opt
git clone https://github.com/your-org/lsc-library.git lsc
cd /opt/lsc
```

### Step 2: Build Docker Images

```bash
# Build all services
docker-compose -f docker-compose.prod.yml build

# Verify images built successfully
docker images | grep lsc

# Expected images:
# - lsc-backend:latest
# - lsc-frontend:latest
# - lsc-nginx:latest
```

### Step 3: Start Services

```bash
# Start containers in detached mode
docker-compose -f docker-compose.prod.yml up -d

# Wait for services to start
sleep 10

# Check status
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f backend
```

### Step 4: Verify Database Migration

```bash
# Run migrations
docker-compose -f docker-compose.prod.yml exec -T backend \
  alembic upgrade head

# Check migrations status
docker-compose -f docker-compose.prod.yml exec -T backend \
  alembic current
```

### Step 5: Troubleshoot Startup Issues

```bash
# View all logs
docker-compose -f docker-compose.prod.yml logs

# View specific service logs
docker-compose -f docker-compose.prod.yml logs backend
docker-compose -f docker-compose.prod.yml logs database
docker-compose -f docker-compose.prod.yml logs redis

# Check service health
docker-compose -f docker-compose.prod.yml ps
```

---

## Health Checks & Monitoring

### Health Check Endpoints

```bash
# Nginx health check
curl http://localhost/health
# Expected: 200 OK with "healthy"

# Backend API health check
curl http://localhost/api/health
# Expected: 200 OK with health status

# Full health diagnostic
curl -v http://localhost/api/health
```

### Docker Service Health

```bash
# Check all services
docker-compose -f docker-compose.prod.yml ps

# Check specific service health
docker inspect lsc-database-prod | grep -A 10 "Health"

# View service logs
docker logs lsc-backend-prod | tail -100
```

### CPU and Memory Usage

```bash
# Real-time monitoring
docker stats

# Service resource limits
docker inspect lsc-backend-prod | grep -A 10 "HostConfig"
```

### Log Aggregation

```bash
# View rotated logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log

# Export logs for analysis
docker logs lsc-backend-prod > backend-logs.txt 2>&1
```

### Monitoring Setup (Recommended)

- **Prometheus**: Metrics collection and alerting
- **Grafana**: Visualization dashboards
- **ELK Stack**: Log aggregation (Elasticsearch, Logstash, Kibana)
- **Sentry**: Error tracking and performance monitoring
- **CloudWatch**: AWS native monitoring (if using AWS)

---

## Backup & Disaster Recovery

### Automated Database Backups

```bash
# Create backup script
cat > /opt/lsc/backups/backup.sh << 'EOF'
#!/bin/bash

BACKUP_DIR=/opt/lsc/backups
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE=$BACKUP_DIR/lsc_library_$DATE.sql.gz

# Backup database
docker-compose -f /opt/lsc/docker-compose.prod.yml exec -T database \
  pg_dump -U lsc lsc_library | gzip > $BACKUP_FILE

# Verify backup
if [ -f $BACKUP_FILE ]; then
  echo "Backup successful: $BACKUP_FILE"

  # Clean up old backups (keep 30 days)
  find $BACKUP_DIR -name "lsc_library_*.sql.gz" -mtime +30 -delete
else
  echo "Backup failed!"
  exit 1
fi
EOF

chmod +x /opt/lsc/backups/backup.sh
```

### Schedule Daily Backups (Cron)

```bash
# Edit crontab
crontab -e

# Add backup job (daily at 2 AM UTC)
0 2 * * * /opt/lsc/backups/backup.sh >> /opt/lsc/backups/backup.log 2>&1

# Verify cron job
crontab -l
```

### Database Restore Procedure

```bash
# Stop services
docker-compose -f docker-compose.prod.yml down

# Restore from backup
BACKUP_FILE=/opt/lsc/backups/lsc_library_20240115_020000.sql.gz

zcat $BACKUP_FILE | docker run --rm -i \
  -e PGPASSWORD=YOUR_DB_PASSWORD \
  postgres:16 \
  psql -U lsc -d lsc_library -h database

# Restart services
docker-compose -f docker-compose.prod.yml up -d
```

### Redis Persistence

```bash
# Redis is configured with AOF (Append Only File)
# Verify persistence
docker-compose -f docker-compose.prod.yml exec redis \
  redis-cli -a YOUR_REDIS_PASSWORD CONFIG GET appendonly
# Should return: "appendonly yes"

# Backup Redis data
cp /var/lib/docker/volumes/lsc_redis_data_prod/_data/appendonly.aof \
   /opt/lsc/backups/redis_$(date +%Y%m%d).aof
```

---

## Troubleshooting

### Common Issues

#### 1. Database Connection Fails

```bash
# Check database is running
docker-compose -f docker-compose.prod.yml ps database

# Verify database health
docker-compose -f docker-compose.prod.yml exec database \
  pg_isready -U lsc -d lsc_library

# Check backend logs for connection errors
docker-compose -f docker-compose.prod.yml logs backend | grep -i "error\|connect"

# Verify DATABASE_URL format
docker-compose -f docker-compose.prod.yml exec backend env | grep DATABASE_URL
```

#### 2. Redis Connection Fails

```bash
# Check redis is running
docker-compose -f docker-compose.prod.yml ps redis

# Verify redis health
docker-compose -f docker-compose.prod.yml exec redis \
  redis-cli -a YOUR_REDIS_PASSWORD ping

# Should return: PONG
```

#### 3. SSL Certificate Issues

```bash
# Check certificate validity
openssl x509 -in /etc/letsencrypt/live/littleschitt.com/cert.pem -text -noout

# Check certificate expiration
openssl x509 -enddate -noout \
  -in /etc/letsencrypt/live/littleschitt.com/cert.pem

# Verify nginx can read certificate
sudo ls -la /etc/letsencrypt/live/littleschitt.com/
```

#### 4. Service Won't Start

```bash
# Check container logs for errors
docker logs lsc-backend-prod --tail 100

# Check resource limits
docker inspect lsc-backend-prod | grep -A 10 '"HostConfig"'

# Increase resource limits if needed and restart
docker-compose -f docker-compose.prod.yml restart backend
```

#### 5. Performance Issues

```bash
# Check database connections
docker-compose -f docker-compose.prod.yml exec database \
  psql -U lsc -d lsc_library -c "SELECT count(*) FROM pg_stat_activity;"

# Monitor container resource usage
docker stats --no-stream

# Check slow queries in logs
docker-compose -f docker-compose.prod.yml logs backend | grep "slow"
```

### Debug Mode (Temporary Only)

```bash
# Enable debug logging temporarily
docker-compose -f docker-compose.prod.yml exec backend \
  python -c "import logging; logging.basicConfig(level=logging.DEBUG)"

# Set DEBUG=true in environment temporarily (do NOT keep in production)
docker-compose -f docker-compose.prod.yml exec backend \
  env DEBUG=true python -m app.main
```

---

## Post-Deployment Verification

### Step 1: Verify All Services Running

```bash
# Check container status
docker-compose -f docker-compose.prod.yml ps

# Expected output: All services with "Up" status

# All services should have healthy status
docker-compose -f docker-compose.prod.yml ps | grep healthy
```

### Step 2: Test HTTP Endpoints

```bash
# Test frontend
curl -I https://littleschitt.com/

# Test API health
curl https://littleschitt.com/api/health

# Test API documentation
curl https://littleschitt.com/docs

# Test SSL grade
curl -I https://littleschitt.com/ | grep -E "Strict-Transport|X-Frame"
```

### Step 3: Verify Database Connectivity

```bash
# Test database from backend
docker-compose -f docker-compose.prod.yml exec backend \
  python -c "from sqlalchemy import create_engine; create_engine('${DATABASE_URL}').connect(); print('DB OK')"

# Verify tables exist
docker-compose -f docker-compose.prod.yml exec database \
  psql -U lsc -d lsc_library -c "\dt"
```

### Step 4: Verify Redis Connectivity

```bash
# Test redis from backend
docker-compose -f docker-compose.prod.yml exec backend \
  redis-cli -u ${REDIS_URL} ping
```

### Step 5: Performance Baseline

```bash
# Check response times
time curl https://littleschitt.com/api/health

# Check initial metrics
docker stats --no-stream

# Document baseline for future comparison
echo "Deployment baseline: $(date)" > /opt/lsc/deployment.baseline
```

### Step 6: Security Verification

```bash
# Check SSL certificate
echo | openssl s_client -connect littleschitt.com:443 2>/dev/null | \
  openssl x509 -noout -dates

# Check HSTS header
curl -I https://littleschitt.com | grep -i "Strict-Transport"

# Verify CSP header
curl -I https://littleschitt.com | grep -i "Content-Security"

# Test security headers
curl -I https://littleschitt.com | grep -i "X-Frame\|X-Content\|X-XSS"
```

---

## Maintenance & Operations

### Regular Tasks

#### Daily
- Monitor error rates in logs
- Check available disk space: `df -h`
- Verify backup completion: `ls -lt /opt/lsc/backups/ | head -5`

#### Weekly
- Review performance metrics
- Test database backup restore (on staging)
- Check for security updates: `sudo apt list --upgradable`

#### Monthly
- Update Docker images: `docker pull` on new versions
- Review and rotate logs
- Test failover/disaster recovery procedure
- Security audit

#### Quarterly
- Load testing
- Performance optimization review
- Dependency updates and security patches
- Disaster recovery drill

### Updating Deployment

```bash
# Pull latest code
cd /opt/lsc
git pull origin main

# Rebuild images
docker-compose -f docker-compose.prod.yml build

# Graceful restart with zero downtime
docker-compose -f docker-compose.prod.yml up -d

# Verify health
docker-compose -f docker-compose.prod.yml ps
```

### Rollback Procedure

```bash
# Revert to previous commit
git revert HEAD

# Rebuild with previous version
docker-compose -f docker-compose.prod.yml build

# Restart services
docker-compose -f docker-compose.prod.yml up -d

# Verify
docker-compose -f docker-compose.prod.yml ps
```

---

## Emergency Contacts & Escalation

Create a team runbook with:
- On-call rotation schedule
- Emergency contact information
- Critical escalation procedures
- Status page procedures
- Communication templates

---

## Additional Resources

- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [PostgreSQL Administration](https://www.postgresql.org/docs/current/admin.html)
- [Nginx Documentation](https://nginx.org/en/docs/)
- [Let's Encrypt Documentation](https://letsencrypt.org/docs/)
- [FastAPI Deployment](https://fastapi.tiangolo.com/deployment/)

---

## Support & Escalation

For deployment issues:
1. Check logs: `docker-compose logs -f [service]`
2. Review troubleshooting section above
3. Check health endpoints
4. Contact infrastructure team if issue persists

Last Updated: 2024-01-21
Deployment Version: 1.0.0
