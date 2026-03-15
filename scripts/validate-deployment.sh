#!/bin/bash

# Production Deployment Validation Script
# Validates all prerequisites before deploying to production

set -e

echo "=========================================="
echo "LSC Library - Production Deployment Validator"
echo "=========================================="
echo ""

ERRORS=0
WARNINGS=0

# Color output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

error() {
  echo -e "${RED}[ERROR]${NC} $1"
  ((ERRORS++))
}

warning() {
  echo -e "${YELLOW}[WARNING]${NC} $1"
  ((WARNINGS++))
}

success() {
  echo -e "${GREEN}[OK]${NC} $1"
}

echo "1. Checking System Requirements..."
echo "---"

# Check Docker
if command -v docker &> /dev/null; then
  DOCKER_VERSION=$(docker --version)
  success "Docker installed: $DOCKER_VERSION"
else
  error "Docker not installed"
fi

# Check Docker Compose
if command -v docker-compose &> /dev/null; then
  COMPOSE_VERSION=$(docker-compose --version)
  success "Docker Compose installed: $COMPOSE_VERSION"
else
  error "Docker Compose not installed"
fi

# Check Python
if command -v python3 &> /dev/null; then
  PYTHON_VERSION=$(python3 --version)
  success "Python installed: $PYTHON_VERSION"
else
  error "Python 3 not installed"
fi

# Check curl
if command -v curl &> /dev/null; then
  success "curl installed"
else
  warning "curl not installed (needed for health checks)"
fi

echo ""
echo "2. Checking File Structure..."
echo "---"

# Check required directories
for dir in backend frontend nginx scripts tests alembic; do
  if [ -d "/opt/l30/$dir" ]; then
    success "Directory exists: /$dir"
  else
    error "Missing directory: /$dir"
  fi
done

echo ""
echo "3. Checking Configuration Files..."
echo "---"

# Check Dockerfiles
for file in backend/Dockerfile.prod frontend/Dockerfile.prod nginx/Dockerfile.prod; do
  if [ -f "/opt/l30/$file" ]; then
    success "Production Dockerfile: $file"
  else
    error "Missing production Dockerfile: $file"
  fi
done

# Check docker-compose files
if [ -f "/opt/l30/docker-compose.prod.yml" ]; then
  success "Production docker-compose file exists"
else
  error "Missing docker-compose.prod.yml"
fi

# Check environment templates
if [ -f "/opt/l30/.env.production" ]; then
  success "Production environment template exists"
else
  error "Missing .env.production template"
fi

if [ -f "/opt/l30/.env.staging" ]; then
  success "Staging environment template exists"
else
  error "Missing .env.staging template"
fi

# Check nginx config
if [ -f "/opt/l30/nginx/nginx.prod.conf" ]; then
  success "Production nginx config exists"
else
  error "Missing nginx.prod.conf"
fi

echo ""
echo "4. Checking Environment Variables..."
echo "---"

# Check if .env file exists
if [ -f "/opt/l30/.env.production" ]; then
  # Source the file to check for required variables
  source /opt/l30/.env.production 2>/dev/null || true

  # Check required variables
  if [ -z "$DATABASE_URL" ] || [ "$DATABASE_URL" = "postgresql+asyncpg://lsc:CHANGE_ME_TO_STRONG_RANDOM_PASSWORD@database:5432/lsc_library" ]; then
    error "DATABASE_URL not configured or using placeholder"
  else
    success "DATABASE_URL configured"
  fi

  if [ -z "$SECRET_KEY" ] || [ "$SECRET_KEY" = "CHANGE_ME_TO_LONG_RANDOM_SECRET_KEY_32_CHARS_MIN" ]; then
    error "SECRET_KEY not configured or using placeholder"
  else
    success "SECRET_KEY configured"
  fi

  if [ -z "$JWT_SECRET" ] || [ "$JWT_SECRET" = "CHANGE_ME_TO_DIFFERENT_JWT_SECRET_KEY_32_CHARS_MIN" ]; then
    error "JWT_SECRET not configured or using placeholder"
  else
    success "JWT_SECRET configured"
  fi

  if [ -z "$REDIS_URL" ] || [ "$REDIS_URL" = "redis://:CHANGE_ME_TO_STRONG_PASSWORD@redis:6379/0" ]; then
    error "REDIS_URL not configured or using placeholder"
  else
    success "REDIS_URL configured"
  fi

  if [ -z "$CORS_ORIGINS" ] || [ "$CORS_ORIGINS" = "https://yourdomain.com,https://www.yourdomain.com,https://api.yourdomain.com" ]; then
    error "CORS_ORIGINS not configured or using placeholder"
  else
    success "CORS_ORIGINS configured"
  fi
else
  error ".env.production file not found"
fi

echo ""
echo "5. Checking Backend Dependencies..."
echo "---"

if [ -f "/opt/l30/backend/pyproject.toml" ]; then
  success "Backend pyproject.toml exists"

  # Check for required dependencies
  if grep -q "fastapi" /opt/l30/backend/pyproject.toml; then
    success "FastAPI dependency found"
  else
    error "FastAPI dependency not found"
  fi

  if grep -q "sqlalchemy" /opt/l30/backend/pyproject.toml; then
    success "SQLAlchemy dependency found"
  else
    error "SQLAlchemy dependency not found"
  fi

  if grep -q "gunicorn" /opt/l30/backend/pyproject.toml; then
    success "Gunicorn dependency found"
  else
    warning "Gunicorn not in dependencies (needed for production)"
  fi
else
  error "Backend pyproject.toml not found"
fi

echo ""
echo "6. Checking Frontend Build..."
echo "---"

if [ -f "/opt/l30/frontend/package.json" ]; then
  success "Frontend package.json exists"

  if [ -f "/opt/l30/frontend/package-lock.json" ]; then
    success "Frontend package-lock.json exists"
  else
    warning "No package-lock.json found (dependencies may vary)"
  fi
else
  error "Frontend package.json not found"
fi

echo ""
echo "7. Checking Documentation..."
echo "---"

if [ -f "/opt/l30/DEPLOYMENT_GUIDE.md" ]; then
  success "Deployment guide exists"
else
  warning "Deployment guide not found"
fi

if [ -f "/opt/l30/ARCHITECTURE.md" ]; then
  success "Architecture documentation exists"
else
  warning "Architecture documentation not found"
fi

if [ -f "/opt/l30/SECURITY.md" ]; then
  success "Security documentation exists"
else
  warning "Security documentation not found"
fi

echo ""
echo "8. Checking Tests..."
echo "---"

if [ -d "/opt/l30/backend/tests" ]; then
  success "Backend tests directory exists"
  TEST_COUNT=$(find /opt/l30/backend/tests -name "test_*.py" | wc -l)
  if [ "$TEST_COUNT" -gt 0 ]; then
    success "Found $TEST_COUNT test files"
  else
    warning "No test files found in backend/tests"
  fi
else
  warning "Backend tests directory not found"
fi

echo ""
echo "9. Checking SSL/TLS Setup..."
echo "---"

if [ -d "/etc/letsencrypt/live" ]; then
  success "Let's Encrypt directory exists"

  if [ -f "/etc/letsencrypt/live/littleschitt.com/fullchain.pem" ]; then
    success "SSL certificate found"

    # Check expiration date
    EXPIRY=$(openssl x509 -enddate -noout -in /etc/letsencrypt/live/littleschitt.com/fullchain.pem 2>/dev/null | cut -d= -f2)
    success "Certificate expires: $EXPIRY"
  else
    warning "SSL certificate not found at expected location"
  fi
else
  warning "Let's Encrypt directory not found (SSL setup may be incomplete)"
fi

echo ""
echo "10. Checking Firewall Rules..."
echo "---"

if command -v sudo &> /dev/null && sudo -n ufw status &> /dev/null; then
  if sudo ufw status | grep -q "Status: active"; then
    success "Firewall (UFW) is active"

    # Check if ports are allowed
    if sudo ufw show added | grep -q "80/tcp"; then
      success "Port 80 (HTTP) is allowed"
    else
      warning "Port 80 (HTTP) not explicitly allowed"
    fi

    if sudo ufw show added | grep -q "443/tcp"; then
      success "Port 443 (HTTPS) is allowed"
    else
      warning "Port 443 (HTTPS) not explicitly allowed"
    fi
  else
    warning "Firewall (UFW) is not active"
  fi
else
  warning "Could not check firewall status (requires sudo)"
fi

echo ""
echo "=========================================="
echo "Deployment Validation Summary"
echo "=========================================="
echo -e "Errors: ${RED}$ERRORS${NC}"
echo -e "Warnings: ${YELLOW}$WARNINGS${NC}"

if [ $ERRORS -eq 0 ]; then
  echo ""
  echo -e "${GREEN}All critical checks passed!${NC}"
  echo "Ready for production deployment."
  exit 0
else
  echo ""
  echo -e "${RED}Deployment validation failed!${NC}"
  echo "Please fix all errors before deploying to production."
  exit 1
fi
