# Forking L30 for Your Library

L30 is a multi-tenant library management platform. This guide walks you through configuring it for your library.

## 1. Fork and Clone

```bash
# Fork on GitHub, then:
git clone git@github.com:YOUR_ORG/l30.git
cd l30
cp .env.example .env
```

## 2. Set Tenant Configuration

Edit `.env` and fill in the **TENANT CONFIGURATION** section:

```env
LIBRARY_FULL_NAME=Springfield Public Library
LIBRARY_SHORT_NAME=SPL
LIBRARY_CODE=SPL
LIBRARY_CITY=Springfield
LIBRARY_PHONE=(555) 123-4567
LIBRARY_EMAIL=info@springfieldlibrary.org
LIBRARY_DOMAIN=springfieldlibrary.org
LIBRARY_CARD_PREFIX=SPL
FROM_EMAIL=noreply@springfieldlibrary.org
FRONTEND_URL=https://springfieldlibrary.org
```

These values are used throughout the backend (emails, PDFs, MARC records, API docs) and frontend (contact pages, error messages, card validation).

## 3. Frontend Configuration

Create or edit `frontend/.env`:

```env
VITE_THEME=l30
VITE_APP_TITLE=Springfield Public Library
VITE_APP_URL=https://springfieldlibrary.org
VITE_LIBRARY_NAME=Springfield Public Library
VITE_LIBRARY_FULL_NAME=Springfield Public Library
VITE_LIBRARY_SHORT_NAME=SPL
VITE_LIBRARY_EMAIL=info@springfieldlibrary.org
VITE_LIBRARY_PHONE=(555) 123-4567
VITE_LIBRARY_DOMAIN=springfieldlibrary.org
VITE_LIBRARY_CITY=Springfield
VITE_LIBRARY_CARD_PREFIX=SPL
```

## 4. Customize Theme Colors

Edit `frontend/tailwind.config.js` — the `brand-*` color tokens:

```js
colors: {
  'brand-cream': '...',     // Light mode background
  'brand-dark': '...',      // Dark mode background
  'brand-surface': '...',   // Card/surface color
  'brand-accent': '...',    // Primary accent color
  'brand-accent-light': '...',  // Lighter accent
  'brand-white': '...',     // Card white
  'brand-border': '...',    // Border color
  'brand-foundation': '...', // Secondary accent
}
```

## 5. Configure Nginx

Edit `nginx/nginx.prod.conf` and replace the `server_name` with your domain:

```nginx
server_name springfieldlibrary.org www.springfieldlibrary.org;
```

## 6. Set Required Secrets

Generate strong values for production:

```bash
# SECRET_KEY (JWT signing)
python3 -c "import secrets; print(secrets.token_urlsafe(48))"

# DATABASE_URL
# postgresql+asyncpg://l30:YOUR_DB_PASSWORD@database:5432/l30_library

# PII_ENCRYPTION_KEY (if enabling PII encryption)
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

## 7. Seed Data

The default seed scripts create sample data. For your library:

- Seed scripts are in `backend/scripts/seed_*.py` and `backend/app/seeds/`
- Modify or replace seed data with your library's branches, staff, programs
- Library name and city in seed data are pulled from env vars

## 8. Deploy

```bash
docker compose up -d --build
```

For production, use the production compose file:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

## 9. Checklist

- [ ] `.env` filled with your library's tenant configuration
- [ ] `frontend/.env` filled with `VITE_LIBRARY_*` variables
- [ ] Theme colors customized in `tailwind.config.js`
- [ ] Nginx `server_name` set to your domain
- [ ] SSL certificates configured (Let's Encrypt recommended)
- [ ] Strong secrets generated for `SECRET_KEY`, `DATABASE_URL`
- [ ] `CORS_ORIGINS` set to your domain(s)
- [ ] Seed data reviewed/customized
- [ ] Sentry DSN configured (recommended for production)
- [ ] SendGrid API key configured (for email delivery)
