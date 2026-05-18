#!/bin/bash
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later

# L30 Library Monitoring Setup Script
# Configures Prometheus metrics exporters and monitoring infrastructure
# Run once: bash /opt/l30/scripts/monitoring-setup.sh

set -e

PROJECT_DIR="/opt/l30"
MONITORING_DIR="$PROJECT_DIR/monitoring"
SCRIPTS_DIR="$PROJECT_DIR/scripts"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

error() {
  echo -e "${RED}[ERROR]${NC} $1" >&2
}

warning() {
  echo -e "${YELLOW}[WARNING]${NC} $1"
}

success() {
  echo -e "${GREEN}[OK]${NC} $1"
}

info() {
  echo -e "${BLUE}[INFO]${NC} $1"
}

info "Setting up L30 Library monitoring infrastructure..."

# Create monitoring metrics exporter script
info "Creating monitoring metrics exporter..."

cat > "$SCRIPTS_DIR/metrics-exporter.sh" << 'EOF'
#!/bin/bash

# L30 Library Metrics Exporter
# Exposes Prometheus metrics on port 9090
# Usage: ./metrics-exporter.sh

set -e

PROJECT_DIR="${PROJECT_DIR:-/opt/l30}"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
METRICS_PORT="${METRICS_PORT:-9090}"

cd "$PROJECT_DIR"

# Function to get system metrics
get_system_metrics() {
  echo "# HELP system_cpu_usage CPU usage percentage"
  echo "# TYPE system_cpu_usage gauge"
  echo "system_cpu_usage $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)"

  echo "# HELP system_memory_usage Memory usage in bytes"
  echo "# TYPE system_memory_usage gauge"
  TOTAL_MEM=$(free -b | grep Mem | awk '{print $2}')
  USED_MEM=$(free -b | grep Mem | awk '{print $3}')
  echo "system_memory_usage{type=\"used\"} $USED_MEM"
  echo "system_memory_usage{type=\"total\"} $TOTAL_MEM"

  echo "# HELP system_disk_usage Disk usage in bytes"
  echo "# TYPE system_disk_usage gauge"
  DISK_TOTAL=$(df -B1 "$PROJECT_DIR" | tail -1 | awk '{print $2}')
  DISK_USED=$(df -B1 "$PROJECT_DIR" | tail -1 | awk '{print $3}')
  echo "system_disk_usage{type=\"used\",path=\"$PROJECT_DIR\"} $DISK_USED"
  echo "system_disk_usage{type=\"total\",path=\"$PROJECT_DIR\"} $DISK_TOTAL"
}

# Function to get Docker metrics
get_docker_metrics() {
  echo "# HELP docker_container_status Container status (0=stopped, 1=running)"
  echo "# TYPE docker_container_status gauge"

  for service in database redis l30-backend frontend nginx; do
    STATUS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" ps --filter "service=$service" --format "{{.State}}" 2>/dev/null || echo "unknown")
    if [ "$STATUS" = "running" ]; then
      echo "docker_container_status{service=\"$service\"} 1"
    else
      echo "docker_container_status{service=\"$service\"} 0"
    fi
  done

  # Container memory and CPU
  echo "# HELP docker_container_memory Container memory usage in bytes"
  echo "# TYPE docker_container_memory gauge"
  docker stats --no-stream --format "{{.Container}}\t{{.MemUsage}}" 2>/dev/null | while read -r container mem; do
    if [[ $container == lsc-* ]]; then
      # Parse memory usage (e.g., "256MiB / 2GiB")
      mem_val=$(echo "$mem" | awk '{print $1}')
      if [[ $mem_val == *"GiB" ]]; then
        mem_val=$(echo "$mem_val" | sed 's/GiB//;s/,//' | awk '{print $1 * 1024 * 1024 * 1024}')
      elif [[ $mem_val == *"MiB" ]]; then
        mem_val=$(echo "$mem_val" | sed 's/MiB//;s/,//' | awk '{print $1 * 1024 * 1024}')
      fi
      echo "docker_container_memory{container=\"$container\"} ${mem_val%.*}"
    fi
  done
}

# Function to get database metrics
get_database_metrics() {
  echo "# HELP database_connections Active database connections"
  echo "# TYPE database_connections gauge"

  CONNECTION_COUNT=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_activity" 2>/dev/null || echo "0")
  echo "database_connections $CONNECTION_COUNT"

  echo "# HELP database_size Database size in bytes"
  echo "# TYPE database_size gauge"

  DB_SIZE=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT pg_database_size('lsc_library')" 2>/dev/null || echo "0")
  echo "database_size{database=\"lsc_library\"} $DB_SIZE"

  echo "# HELP database_table_count Number of tables"
  echo "# TYPE database_table_count gauge"

  TABLE_COUNT=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null || echo "0")
  echo "database_table_count $TABLE_COUNT"

  echo "# HELP database_slow_queries Slow queries in last hour"
  echo "# TYPE database_slow_queries gauge"

  SLOW_QUERIES=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_statements WHERE mean_exec_time > 1000" 2>/dev/null || echo "0")
  echo "database_slow_queries $SLOW_QUERIES"
}

# Function to get Redis metrics
get_redis_metrics() {
  REDIS_PASSWORD=$(grep "REDIS_PASSWORD" "$PROJECT_DIR/.env.production" 2>/dev/null | cut -d= -f2 || echo "")

  echo "# HELP redis_connected_clients Connected Redis clients"
  echo "# TYPE redis_connected_clients gauge"

  CLIENTS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO clients 2>/dev/null | grep "connected_clients" | cut -d: -f2 || echo "0")
  echo "redis_connected_clients ${CLIENTS//$'\r'/}"

  echo "# HELP redis_memory_used Memory used in bytes"
  echo "# TYPE redis_memory_used gauge"

  MEMORY=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO memory 2>/dev/null | grep "used_memory:" | cut -d: -f2 || echo "0")
  echo "redis_memory_used ${MEMORY//$'\r'/}"

  echo "# HELP redis_keys_total Total keys in database"
  echo "# TYPE redis_keys_total gauge"

  KEYS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" DBSIZE 2>/dev/null | grep "keys" | awk '{print $2}' || echo "0")
  echo "redis_keys_total ${KEYS//$'\r'/}"

  echo "# HELP redis_ops_per_second Operations per second"
  echo "# TYPE redis_ops_per_second gauge"

  OPS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO stats 2>/dev/null | grep "instantaneous_ops_per_sec" | cut -d: -f2 || echo "0")
  echo "redis_ops_per_second ${OPS//$'\r'/}"
}

# Function to get API metrics
get_api_metrics() {
  echo "# HELP api_health_status API health status (0=down, 1=up)"
  echo "# TYPE api_health_status gauge"

  if curl -sf http://localhost/api/health > /dev/null 2>&1; then
    echo "api_health_status 1"
  else
    echo "api_health_status 0"
  fi

  echo "# HELP api_response_time API response time in milliseconds"
  echo "# TYPE api_response_time gauge"

  RESPONSE_TIME=$(curl -sf -w '%{time_total}' http://localhost/api/health -o /dev/null 2>/dev/null | awk '{print $1 * 1000}' || echo "0")
  echo "api_response_time ${RESPONSE_TIME%.*}"
}

# Main handler
info() {
  echo "[INFO] $1"
}

echo "# L30 Library Prometheus Metrics"
echo "# Generated: $(date -Iseconds)"
echo "# HELP up Service is up and running"
echo "# TYPE up gauge"
echo "up 1"
echo ""

get_system_metrics
echo ""
get_docker_metrics
echo ""
get_database_metrics
echo ""
get_redis_metrics
echo ""
get_api_metrics
EOF

chmod +x "$SCRIPTS_DIR/metrics-exporter.sh"
success "Metrics exporter created"

# Create health check API endpoint
info "Creating health check endpoints..."

cat > "$SCRIPTS_DIR/health-check-api.sh" << 'EOF'
#!/bin/bash

# L30 Library Health Check API Server
# Serves health status on port 8080
# Usage: ./health-check-api.sh

PORT="${HEALTH_CHECK_PORT:-8080}"
PROJECT_DIR="${PROJECT_DIR:-/opt/l30}"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"

check_health() {
  local checks_passed=0
  local checks_total=0

  # Check Docker services
  for service in database redis l30-backend frontend nginx; do
    ((checks_total++))
    STATUS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" ps --filter "service=$service" --format "{{.State}}" 2>/dev/null || echo "unknown")
    if [ "$STATUS" = "running" ]; then
      ((checks_passed++))
    fi
  done

  # Check database
  ((checks_total++))
  if docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database pg_isready -U lsc -d lsc_library &> /dev/null; then
    ((checks_passed++))
  fi

  # Check Redis
  ((checks_total++))
  REDIS_PASSWORD=$(grep "REDIS_PASSWORD" "$PROJECT_DIR/.env.production" 2>/dev/null | cut -d= -f2 || echo "")
  if docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" ping &> /dev/null; then
    ((checks_passed++))
  fi

  # Check API
  ((checks_total++))
  if curl -sf http://localhost/api/health > /dev/null 2>&1; then
    ((checks_passed++))
  fi

  echo "$checks_passed $checks_total"
}

# Simple HTTP server
handle_request() {
  read -r method path protocol

  if [[ "$path" == "/health" || "$path" == "/" ]]; then
    read -t 1 -r line
    while [[ -n "$line" ]]; do
      read -t 1 -r line
    done

    HEALTH=$(check_health)
    PASSED=$(echo "$HEALTH" | awk '{print $1}')
    TOTAL=$(echo "$HEALTH" | awk '{print $2}')
    PERCENTAGE=$((PASSED * 100 / TOTAL))

    if [ "$PASSED" -eq "$TOTAL" ]; then
      STATUS="UP"
      CODE=200
    else
      STATUS="DEGRADED"
      CODE=503
    fi

    RESPONSE=$(cat <<RESPONSE
{
  "status": "$STATUS",
  "checks": {
    "passed": $PASSED,
    "total": $TOTAL,
    "percentage": $PERCENTAGE
  },
  "timestamp": "$(date -Iseconds)"
}
RESPONSE
)

    echo -e "HTTP/1.1 $CODE OK\r"
    echo -e "Content-Type: application/json\r"
    echo -e "Content-Length: ${#RESPONSE}\r"
    echo -e "\r"
    echo "$RESPONSE"
  else
    echo -e "HTTP/1.1 404 Not Found\r"
    echo -e "\r"
  fi
}

# Start server
exec 3<>/dev/tcp/0.0.0.0/$PORT || { echo "Failed to open socket on port $PORT"; exit 1; }

echo "Health check API listening on port $PORT"

while true; do
  handle_request <&3 >&3 2>&1
done
EOF

chmod +x "$SCRIPTS_DIR/health-check-api.sh"
success "Health check API created"

# Create service monitoring script
info "Creating service monitoring script..."

cat > "$SCRIPTS_DIR/monitor-services.sh" << 'EOF'
#!/bin/bash

# L30 Library Service Monitoring
# Monitors service status and restarts failed services
# Run continuously: ./monitor-services.sh

PROJECT_DIR="${PROJECT_DIR:-/opt/l30}"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
LOG_DIR="$PROJECT_DIR/logs"
LOG_FILE="$LOG_DIR/service-monitor.log"
CHECK_INTERVAL=30

mkdir -p "$LOG_DIR"

log() {
  echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

check_and_restart_services() {
  cd "$PROJECT_DIR"

  for service in database redis l30-backend frontend nginx; do
    STATUS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" ps --filter "service=$service" --format "{{.State}}" 2>/dev/null || echo "unknown")

    if [ "$STATUS" != "running" ]; then
      log "WARNING: Service $service is not running (status: $STATUS)"

      # Try to restart
      log "Attempting to restart $service..."
      if docker-compose -f "$DOCKER_COMPOSE_FILE" restart "$service"; then
        log "Successfully restarted $service"
      else
        log "ERROR: Failed to restart $service"
      fi
    fi
  done
}

log "Service monitor started"

while true; do
  check_and_restart_services
  sleep "$CHECK_INTERVAL"
done
EOF

chmod +x "$SCRIPTS_DIR/monitor-services.sh"
success "Service monitoring script created"

# Create disk space monitoring script
info "Creating disk space monitoring..."

cat > "$SCRIPTS_DIR/monitor-disk-space.sh" << 'EOF'
#!/bin/bash

# L30 Library Disk Space Monitoring
# Alerts when disk usage exceeds thresholds
# Run: 0 * * * * /opt/l30/scripts/monitor-disk-space.sh

PROJECT_DIR="${PROJECT_DIR:-/opt/l30}"
LOG_DIR="$PROJECT_DIR/logs"
LOG_FILE="$LOG_DIR/disk-monitor.log"
BACKUP_DIR="$PROJECT_DIR/backups"
ALERT_THRESHOLD=85
WARNING_THRESHOLD=75

mkdir -p "$LOG_DIR"

log() {
  echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

send_alert() {
  local level=$1
  local message=$2

  log "$level: $message"

  # You can add email/Slack alerts here
  if command -v mail &> /dev/null; then
    echo "$message" | mail -s "L30 Disk Alert - $level" admin@l30.local
  fi
}

check_disk_usage() {
  local path=$1
  local usage=$(df -h "$path" | tail -1 | awk '{print $5}' | sed 's/%//')

  echo "$usage"
}

# Check project directory
PROJECT_USAGE=$(check_disk_usage "$PROJECT_DIR")
log "Project directory usage: $PROJECT_USAGE%"

if [ "$PROJECT_USAGE" -gt "$ALERT_THRESHOLD" ]; then
  send_alert "CRITICAL" "Disk usage in $PROJECT_DIR is $PROJECT_USAGE% (threshold: $ALERT_THRESHOLD%)"
elif [ "$PROJECT_USAGE" -gt "$WARNING_THRESHOLD" ]; then
  send_alert "WARNING" "Disk usage in $PROJECT_DIR is $PROJECT_USAGE% (threshold: $WARNING_THRESHOLD%)"
fi

# Check backup directory
if [ -d "$BACKUP_DIR" ]; then
  BACKUP_SIZE=$(du -sh "$BACKUP_DIR" | awk '{print $1}')
  BACKUP_COUNT=$(find "$BACKUP_DIR" -type f | wc -l)
  log "Backup directory: $BACKUP_SIZE ($BACKUP_COUNT files)"
fi
EOF

chmod +x "$SCRIPTS_DIR/monitor-disk-space.sh"
success "Disk space monitoring created"

# Create connection pool monitoring
info "Creating connection pool monitoring..."

cat > "$SCRIPTS_DIR/monitor-connection-pools.sh" << 'EOF'
#!/bin/bash

# L30 Library Connection Pool Monitoring
# Monitors database and Redis connection pools
# Run: */5 * * * * /opt/l30/scripts/monitor-connection-pools.sh

PROJECT_DIR="${PROJECT_DIR:-/opt/l30}"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
LOG_DIR="$PROJECT_DIR/logs"
LOG_FILE="$LOG_DIR/connection-pool-monitor.log"

mkdir -p "$LOG_DIR"

log() {
  echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

check_database_connections() {
  cd "$PROJECT_DIR"

  log "=== Database Connection Pool Status ==="

  # Active connections
  ACTIVE=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'active'" 2>/dev/null || echo "0")
  log "Active connections: $ACTIVE"

  # Idle connections
  IDLE=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'idle'" 2>/dev/null || echo "0")
  log "Idle connections: $IDLE"

  # Total connections
  TOTAL=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_activity" 2>/dev/null || echo "0")
  log "Total connections: $TOTAL"

  # Long-running queries
  LONG_RUNNING=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T database psql -U lsc -d lsc_library -t -c "SELECT count(*) FROM pg_stat_activity WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes'" 2>/dev/null || echo "0")
  if [ "$LONG_RUNNING" -gt 0 ]; then
    log "WARNING: $LONG_RUNNING long-running queries detected (> 5 min)"
  fi
}

check_redis_connections() {
  REDIS_PASSWORD=$(grep "REDIS_PASSWORD" "$PROJECT_DIR/.env.production" 2>/dev/null | cut -d= -f2 || echo "")

  log "=== Redis Connection Pool Status ==="

  # Connected clients
  CLIENTS=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO clients 2>/dev/null | grep "connected_clients:" | cut -d: -f2 | tr -d '\r' || echo "0")
  log "Connected clients: $CLIENTS"

  # Blocked clients
  BLOCKED=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO clients 2>/dev/null | grep "blocked_clients:" | cut -d: -f2 | tr -d '\r' || echo "0")
  log "Blocked clients: $BLOCKED"

  # Memory usage
  MEMORY=$(docker-compose -f "$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" INFO memory 2>/dev/null | grep "used_memory_human:" | cut -d: -f2 | tr -d '\r' || echo "unknown")
  log "Memory usage: $MEMORY"
}

log "Connection pool monitoring started"
check_database_connections
check_redis_connections
log "Connection pool monitoring completed"
EOF

chmod +x "$SCRIPTS_DIR/monitor-connection-pools.sh"
success "Connection pool monitoring created"

# Create CPU/Memory monitoring
info "Creating CPU and memory monitoring..."

cat > "$SCRIPTS_DIR/monitor-resources.sh" << 'EOF'
#!/bin/bash

# L30 Library Resource Monitoring
# Monitors CPU and memory usage
# Run: */10 * * * * /opt/l30/scripts/monitor-resources.sh

LOG_DIR="/opt/l30/logs"
LOG_FILE="$LOG_DIR/resource-monitor.log"
CPU_THRESHOLD=80
MEMORY_THRESHOLD=90

mkdir -p "$LOG_DIR"

log() {
  echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

check_cpu() {
  log "=== System CPU Usage ==="

  # Get CPU usage
  CPU=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1 | cut -d'.' -f1)

  log "CPU Usage: $CPU%"

  if [ "$CPU" -gt "$CPU_THRESHOLD" ]; then
    log "WARNING: CPU usage high ($CPU% > $CPU_THRESHOLD%)"
    log "Top CPU processes:"
    ps aux | sort -nrk 3,3 | head -5 | tail -4 | while read line; do
      log "  $line"
    done
  fi
}

check_memory() {
  log "=== System Memory Usage ==="

  # Get memory stats
  TOTAL=$(free -b | grep Mem | awk '{print $2}')
  USED=$(free -b | grep Mem | awk '{print $3}')
  PERCENT=$((USED * 100 / TOTAL))

  log "Memory Usage: $PERCENT% ($((USED / 1024 / 1024))MB / $((TOTAL / 1024 / 1024))MB)"

  if [ "$PERCENT" -gt "$MEMORY_THRESHOLD" ]; then
    log "WARNING: Memory usage high ($PERCENT% > $MEMORY_THRESHOLD%)"
    log "Top memory processes:"
    ps aux | sort -nrk 4,4 | head -5 | tail -4 | while read line; do
      log "  $line"
    done
  fi
}

log "Resource monitoring started"
check_cpu
check_memory
log "Resource monitoring completed"
EOF

chmod +x "$SCRIPTS_DIR/monitor-resources.sh"
success "Resource monitoring created"

success "All monitoring scripts created successfully!"

echo ""
info "Summary of created monitoring scripts:"
echo "  1. metrics-exporter.sh     - Prometheus metrics exporter"
echo "  2. health-check-api.sh     - Health check REST API"
echo "  3. monitor-services.sh     - Service status monitoring"
echo "  4. monitor-disk-space.sh   - Disk usage monitoring"
echo "  5. monitor-connection-pools.sh - Database/Redis connection monitoring"
echo "  6. monitor-resources.sh    - CPU/Memory monitoring"

echo ""
info "Next steps:"
echo "  1. Create Prometheus configuration: /opt/l30/monitoring/prometheus.yml"
echo "  2. Create alerting rules: /opt/l30/monitoring/alerts.yaml"
echo "  3. Create logging configuration: /opt/l30/monitoring/logging.yaml"
echo "  4. Set up cron jobs for monitoring scripts"
echo ""
info "Test the metrics exporter: /opt/l30/scripts/metrics-exporter.sh"
info "View health status: /opt/l30/scripts/health-check-api.sh"

exit 0
