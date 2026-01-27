#!/bin/bash

# Production Deployment Script for LSC Library
# Automates the deployment process with safety checks

set -e

echo "=========================================="
echo "LSC Library - Production Deployment"
echo "=========================================="
echo ""

# Configuration
ENV_FILE="${1:-.env.production}"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
PROJECT_DIR="/opt/lsc"

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

error() {
  echo -e "${RED}[ERROR]${NC} $1" >&2
  exit 1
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

# Check if running as appropriate user
if [ "$USER" != "root" ] && ! groups | grep -q docker; then
  error "Must be root or in docker group to run this script"
fi

echo "1. Pre-Deployment Validation"
echo "---"

# Check environment file
if [ ! -f "$PROJECT_DIR/$ENV_FILE" ]; then
  error "Environment file not found: $ENV_FILE"
fi
success "Environment file found: $ENV_FILE"

# Check for unsafe default values
if grep -q "CHANGE_ME" "$PROJECT_DIR/$ENV_FILE"; then
  error "Environment file contains placeholder values. Please update all CHANGE_ME entries."
fi
success "No placeholder values found in environment file"

# Validate environment variables
source "$PROJECT_DIR/$ENV_FILE"

if [ -z "$DATABASE_URL" ]; then
  error "DATABASE_URL not set in environment file"
fi
success "DATABASE_URL is configured"

if [ -z "$SECRET_KEY" ] || [ ${#SECRET_KEY} -lt 32 ]; then
  error "SECRET_KEY must be at least 32 characters"
fi
success "SECRET_KEY is sufficient length"

if [ -z "$JWT_SECRET" ] || [ ${#JWT_SECRET} -lt 32 ]; then
  error "JWT_SECRET must be at least 32 characters"
fi
success "JWT_SECRET is sufficient length"

if [ -z "$REDIS_URL" ]; then
  error "REDIS_URL not set in environment file"
fi
success "REDIS_URL is configured"

echo ""
echo "2. Stopping Current Services"
echo "---"

if docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" ps | grep -q "Up"; then
  info "Stopping running services..."
  docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" down
  success "Services stopped"
else
  info "No running services found"
fi

echo ""
echo "3. Building Docker Images"
echo "---"

info "Building Docker images (this may take several minutes)..."
docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" build --no-cache

# Verify images built
if docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" images | grep -q lsc; then
  success "Docker images built successfully"
else
  error "Failed to build Docker images"
fi

echo ""
echo "4. Starting Services"
echo "---"

info "Starting containers in detached mode..."
docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" up -d

# Wait for services to start
info "Waiting for services to start (30 seconds)..."
sleep 30

echo ""
echo "5. Verifying Services"
echo "---"

# Check service status
STATUS=$(docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" ps)
echo "$STATUS"

# Verify database service
if docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" exec -T database pg_isready -U lsc -d lsc_library &> /dev/null; then
  success "Database is ready"
else
  warning "Database may not be ready yet"
  sleep 10
fi

# Verify redis service
if docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" exec -T redis redis-cli -a "$REDIS_PASSWORD" ping &> /dev/null | grep -q "PONG"; then
  success "Redis is ready"
else
  warning "Redis may not be ready yet"
fi

echo ""
echo "6. Running Database Migrations"
echo "---"

info "Running Alembic migrations..."
docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" exec -T backend \
  alembic upgrade head

success "Database migrations completed"

# Show current migration version
MIGRATION_VERSION=$(docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" exec -T backend \
  alembic current 2>/dev/null || echo "Unable to determine")
success "Current migration version: $MIGRATION_VERSION"

echo ""
echo "7. Health Checks"
echo "---"

# Wait a bit for services to be fully ready
sleep 10

# Check backend health
info "Checking backend health..."
for i in {1..10}; do
  if curl -f http://localhost:8000/api/health &> /dev/null; then
    success "Backend is healthy"
    break
  fi
  if [ $i -eq 10 ]; then
    warning "Backend health check failed after 10 attempts"
  fi
  sleep 3
done

# Check frontend health
info "Checking frontend health..."
if curl -f http://localhost:80/ &> /dev/null; then
  success "Frontend is responding"
else
  warning "Frontend health check failed"
fi

# Check nginx health
info "Checking nginx health..."
if curl -f http://localhost/health &> /dev/null; then
  success "Nginx is healthy"
else
  warning "Nginx health check failed"
fi

echo ""
echo "8. Log Summary"
echo "---"

# Show recent errors
ERRORS=$(docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" logs backend 2>/dev/null | grep -i error | tail -5 || true)
if [ -n "$ERRORS" ]; then
  warning "Found potential errors in backend logs:"
  echo "$ERRORS"
else
  success "No critical errors found in logs"
fi

echo ""
echo "=========================================="
echo "Deployment Status"
echo "=========================================="

# Final status check
if docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" ps | grep -q "Up.*healthy" || \
   docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" ps | grep -q "Up"; then
  echo ""
  echo -e "${GREEN}Deployment completed successfully!${NC}"
  echo ""
  echo "Services Status:"
  docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" ps
  echo ""
  echo "Next steps:"
  echo "1. Verify application at https://littleschitt.com"
  echo "2. Check health endpoints:"
  echo "   - https://littleschitt.com/health"
  echo "   - https://littleschitt.com/api/health"
  echo "3. Review logs: docker-compose logs -f [service_name]"
  echo "4. Monitor: docker stats"
  exit 0
else
  echo ""
  echo -e "${RED}Deployment may have failed!${NC}"
  echo ""
  echo "Services Status:"
  docker-compose -f "$PROJECT_DIR/$DOCKER_COMPOSE_FILE" ps
  echo ""
  echo "Troubleshooting:"
  echo "1. Check service logs: docker-compose logs [service_name]"
  echo "2. Verify environment variables: docker-compose exec backend env"
  echo "3. Check database connectivity: docker-compose exec backend psql \$DATABASE_URL"
  exit 1
fi
