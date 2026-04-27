#!/bin/bash
set -euo pipefail

# =============================================================================
# L30 Library System - Setup Script
# =============================================================================
# Generates secrets, collects library info, and creates .env + branding.json
# Usage: ./setup.sh [--domain example.org] [--email admin@example.org] [--name "My Library"]
# =============================================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[+]${NC} $1"; }
warn()  { echo -e "${YELLOW}[!]${NC} $1"; }
error() { echo -e "${RED}[x]${NC} $1" >&2; }

# --- Parse arguments ---
DOMAIN=""
EMAIL=""
LIB_NAME=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --domain)  DOMAIN="$2";   shift 2 ;;
    --email)   EMAIL="$2";    shift 2 ;;
    --name)    LIB_NAME="$2"; shift 2 ;;
    -h|--help)
      echo "Usage: ./setup.sh [--domain example.org] [--email admin@example.org] [--name \"My Library\"]"
      exit 0
      ;;
    *) error "Unknown option: $1"; exit 1 ;;
  esac
done

# --- Check prerequisites ---
if ! command -v docker &>/dev/null; then
  error "Docker is not installed. Install Docker first: https://docs.docker.com/get-docker/"
  exit 1
fi

if ! command -v openssl &>/dev/null; then
  error "openssl is not installed. Install it with: apt install openssl"
  exit 1
fi

# --- Collect library info ---
if [ -z "$DOMAIN" ]; then
  read -rp "Your library domain (e.g., mylibrary.org): " DOMAIN
fi

if [ -z "$EMAIL" ]; then
  read -rp "Contact email (e.g., admin@$DOMAIN): " EMAIL
fi

if [ -z "$LIB_NAME" ]; then
  read -rp "Library name (e.g., Springfield Public Library): " LIB_NAME
fi

# --- Generate secrets ---
info "Generating secrets..."

DB_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=')
REDIS_PASSWORD=$(openssl rand -base64 24 | tr -d '/+=')
SECRET_KEY=$(openssl rand -base64 48)
JWT_SECRET=$(openssl rand -base64 48)

# Generate Fernet key for PII encryption
if command -v python3 &>/dev/null; then
  PII_KEY=$(python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())" 2>/dev/null || echo "")
fi

if [ -z "${PII_KEY:-}" ]; then
  warn "Could not generate Fernet key (python3 + cryptography not installed)."
  warn "PII encryption will be disabled. Install python3-cryptography to enable."
  PII_ENABLED="false"
  PII_KEY=""
else
  PII_ENABLED="true"
fi

# --- Create .env ---
if [ -f .env ]; then
  warn ".env already exists. Backing up to .env.bak"
  cp .env .env.bak
fi

info "Creating .env..."
cp .env.dist .env

# Substitute values
if [[ "$(uname)" == "Darwin" ]]; then
  SED_I="sed -i ''"
else
  SED_I="sed -i"
fi

$SED_I "s|^DOMAIN=.*|DOMAIN=$DOMAIN|" .env
$SED_I "s|^LIBRARY_NAME=.*|LIBRARY_NAME=$LIB_NAME|" .env
$SED_I "s|^FROM_EMAIL=.*|FROM_EMAIL=$EMAIL|" .env
$SED_I "s|^FRONTEND_URL=.*|FRONTEND_URL=https://$DOMAIN|" .env
$SED_I "s|^CORS_ORIGINS=.*|CORS_ORIGINS=https://$DOMAIN,https://www.$DOMAIN|" .env
$SED_I "s|^DB_PASSWORD=.*|DB_PASSWORD=$DB_PASSWORD|" .env
$SED_I "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$REDIS_PASSWORD|" .env
$SED_I "s|^SECRET_KEY=.*|SECRET_KEY=$SECRET_KEY|" .env
$SED_I "s|^JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" .env
$SED_I "s|^PII_ENCRYPTION_ENABLED=.*|PII_ENCRYPTION_ENABLED=$PII_ENABLED|" .env
$SED_I "s|^PII_ENCRYPTION_KEY=.*|PII_ENCRYPTION_KEY=$PII_KEY|" .env
$SED_I "s|^WATERMARK_SECRET_SALT=.*|WATERMARK_SECRET_SALT=$(openssl rand -base64 32)|" .env
$SED_I "s|^DOWNLOAD_IP_HASH_SALT=.*|DOWNLOAD_IP_HASH_SALT=$(openssl rand -base64 32)|" .env

# --- Create branding.json ---
if [ -f branding.json ]; then
  warn "branding.json already exists. Skipping."
else
  info "Creating branding.json..."
  # Derive short name from first letters
  SHORT_NAME=$(echo "$LIB_NAME" | sed 's/[^A-Z]//g')
  [ -z "$SHORT_NAME" ] && SHORT_NAME=$(echo "$LIB_NAME" | cut -c1-3 | tr '[:lower:]' '[:upper:]')

  cat > branding.json << BRANDING
{
  "library_name": "$LIB_NAME",
  "library_short_name": "$SHORT_NAME",
  "domain": "https://$DOMAIN",
  "contact_email": "$EMAIL",
  "privacy_email": "privacy@$DOMAIN",
  "indie_email": "indie@$DOMAIN",
  "giving_email": "giving@$DOMAIN",
  "phone": "",
  "address_line1": "",
  "address_line2": "",
  "primary_color": "#E89B44",
  "accent_color": "#8B5E5E"
}
BRANDING
fi

# --- Create backups directory ---
mkdir -p backups

# --- Done ---
echo ""
info "Setup complete!"
echo ""
echo "  Domain:    $DOMAIN"
echo "  Email:     $EMAIL"
echo "  Library:   $LIB_NAME"
echo "  PII:       $PII_ENABLED"
echo ""
echo "Next steps:"
echo "  1. Review .env and branding.json"
echo "  2. docker compose -f docker-compose.dist.yml up -d"
echo "  3. docker compose -f docker-compose.dist.yml logs -f backend  (watch startup)"
echo "  4. Set up a reverse proxy (nginx/Caddy) with SSL for https://$DOMAIN"
echo ""
