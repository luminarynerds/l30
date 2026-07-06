<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Install L30 on a Sunday Afternoon

A practical guide for librarians who want to run their own library system.
No programming required. You need a computer, an internet connection, and
about 2 hours.

## What you are setting up

L30 is a complete library management system: catalog, circulation, patron
accounts, events, reading programs, and more. It runs on a server (a
computer that stays on) and your patrons access it through a web browser.

## What you need

- A server running Ubuntu 22.04 or 24.04 (a $20/month VPS from DigitalOcean,
  Hetzner, or Linode works fine. 2 CPU, 4 GB RAM minimum.)
- A domain name pointing to your server (like yourlibrary.org)
- SSH access to your server (your VPS provider will give you this)
- About 2 hours on a quiet Sunday

## Path A: Install from Pre-Built Images (Recommended)

This is the fastest path. No source code, no building. You download three
files, run a setup script, and start the system.

### Download the distribution files

After connecting to your server (see "What you need" above), run:

```
mkdir -p /opt/l30 && cd /opt/l30
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/docker-compose.dist.yml
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/.env.dist
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/setup.sh
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/branding.json.example
chmod +x setup.sh
```

### Run the setup script

```
./setup.sh
```

The script will:
- Generate all required secrets automatically
- Ask for your library name, domain, and contact email
- Create your `.env` and `branding.json` files

You can also pass values directly:

```
./setup.sh --domain yourlibrary.org --email admin@yourlibrary.org --name "Your Library Name"
```

### Start the system

```
docker compose -f docker-compose.dist.yml up -d
```

This pulls pre-built images from GitHub Container Registry. No compilation,
no build step. Check that everything is running:

```
docker compose -f docker-compose.dist.yml ps
```

You should see 5 services: database, redis, l30-backend, frontend, nginx.
Wait until all show "healthy" (2-3 minutes after startup).

Now skip to [Step 7: Set up SSL](#step-7-set-up-ssl-https) to configure
HTTPS, then [Step 8: Create your admin account](#step-8-create-your-admin-account).

---

## Path B: Build from Source

Use this path if you want to modify the code or contribute to development.
Most libraries should use Path A above.

## Step 1: Connect to your server

Open Terminal (Mac) or PowerShell (Windows) and connect:

```
ssh root@your-server-ip
```

Your VPS provider gave you the IP address when you created the server.

## Step 2: Install Docker

Copy and paste these commands one at a time:

```
apt update && apt upgrade -y
apt install -y ca-certificates curl gnupg
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
apt update
apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
```

Verify it worked:

```
docker --version
```

You should see something like "Docker version 27.x.x".

## Step 3: Set up a firewall

```
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

Type "y" when it asks to confirm. This allows SSH, web traffic, and
nothing else.

## Step 4: Download L30 source code

```
cd /opt
git clone https://github.com/luminarynerds/l30.git
cd l30
```

## Step 5: Configure your library

Copy the example files:

```
cp .env.example .env.prod
cp branding.json.example branding.json
```

Generate your secure values. Run each command, copy the output, and paste
it into .env.prod in the next step:

```
# Generate a database credential
openssl rand -base64 32

# Generate a cache credential
openssl rand -base64 32

# Generate a secret key
openssl rand -base64 48

# Generate a JWT secret
openssl rand -base64 48

# Generate an encryption key (requires python3)
python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

If the last command fails, install the dependency first:
```
pip3 install cryptography
```

Now edit the config file:

```
nano .env.prod
```

Find and update these lines (use Ctrl+W to search in nano):

| Find this line | Replace with |
|----------------|-------------|
| `DATABASE_URL=postgresql+asyncpg://lsc:GENERATE_STRONG_DB_...` | Use your generated database credential in the URL |
| `REDIS_PASSWORD=GENERATE_STRONG...` | Paste your generated cache credential |
| `REDIS_URL=redis://:GENERATE_STRONG...` | Same cache credential after the colon |
| `SECRET_KEY=GENERATE_SECRET...` | Paste your generated secret key |
| `JWT_SECRET=GENERATE_JWT...` | Paste your generated JWT secret |
| `PII_ENCRYPTION_KEY=GENERATE_FERNET...` | Paste your generated encryption key |
| `FRONTEND_URL=https://...` | `https://yourlibrary.org` |
| `CORS_ORIGINS=https://yourdomain...` | `https://yourlibrary.org` |
| `FROM_EMAIL=noreply@l30.org` | `noreply@yourlibrary.org` |
| `EMAIL_DOMAIN=...` | `yourlibrary.org` |

Save with Ctrl+O, Enter, Ctrl+X.

Now edit your library branding:

```
nano branding.json
```

Change the library name, contact info, address, and colors to match your
library. Save and exit.

## Step 6: Start the system

```
docker compose -f docker-compose.prod.yml up -d --build
```

This takes 5-10 minutes the first time. It downloads and builds everything.

Check that all containers are running:

```
docker compose -f docker-compose.prod.yml ps
```

You should see 5 services: database, redis, l30-backend, frontend, nginx.
Wait until all show "healthy" (this can take 2-3 minutes after startup).

## Step 7: Set up SSL (HTTPS)

Install Certbot for free SSL certificates:

```
apt install -y certbot
certbot certonly --standalone -d yourlibrary.org
```

Follow the prompts. It will ask for your email (for renewal notices).

Then set up your host nginx to proxy to L30:

```
apt install -y nginx
```

Create the site config:

```
nano /etc/nginx/sites-available/l30
```

Paste this (replace yourlibrary.org with your domain):

```
server {
    listen 80;
    server_name yourlibrary.org;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourlibrary.org;

    ssl_certificate /etc/letsencrypt/live/yourlibrary.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourlibrary.org/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Enable the site and restart nginx:

```
ln -s /etc/nginx/sites-available/l30 /etc/nginx/sites-enabled/
rm /etc/nginx/sites-enabled/default
nginx -t
systemctl restart nginx
```

## Step 8: Create your admin account

Visit https://yourlibrary.org in your browser. You should see the L30
homepage.

Click "Get a Library Card" to create a patron account first. Then promote
yourself to admin by running this on the server (replace the email with
yours):

```
docker exec -it l30-backend python -c "
from app.core.database import get_sync_session
from app.models.user import User
session = next(get_sync_session())
user = session.query(User).filter_by(email='your@email.com').first()
if user:
    user.role = 'superadmin'
    session.commit()
    print(f'Done. {user.email} is now superadmin.')
else:
    print('User not found. Check the email address.')
"
```

## Feature presets

Partway through the setup wizard you'll be asked to pick a feature preset.
This turns whole feature areas on or off at once so you aren't starting from
a blank, everything-disabled system (or an overwhelming one with every
module lit up). You can change individual features later from the admin
dashboard — the preset is just a starting point.

| Preset | What it turns on | Best for |
|--------|-------------------|----------|
| `barebones` | The minimum to run circulation: front desk, print hold slips, hold trap cards, email notifications. Everything else (events, community features, gamification, processing queue, etc.) stays off. | Testing a fork, or a very small operation that only needs check-in/checkout. |
| `small_library` | Front desk, collection management, community features, events, email + in-app notifications, processing queue, print hold slips, hold trap cards. | Most single-branch public libraries — circulation plus the day-to-day extras, without the full admin surface area. |
| `full` | Every feature flag in the system. | Libraries that want everything available immediately and will disable what they don't use. |

The exact field-by-field definitions live in
`backend/app/api/v1/organization_features.py` (`PRESETS`).

## Step 9: Set up automatic SSL renewal

```
crontab -e
```

Add this line at the bottom:

```
0 3 * * * certbot renew --quiet --post-hook "systemctl restart nginx"
```

Save and exit.

## You are done

Your library system is live at https://yourlibrary.org.

### What to do next

- Log in as admin and explore the admin dashboard
- Add your catalog items (or import from another system)
- Set up your library hours and branch information
- Invite staff members
- Tell your patrons about the new system

### If something goes wrong

Check the logs:

```
# Backend logs
docker compose -f docker-compose.prod.yml logs l30-backend --tail 50

# All logs
docker compose -f docker-compose.prod.yml logs --tail 50
```

Restart everything:

```
docker compose -f docker-compose.prod.yml restart
```

### Getting help

- Technical docs: see SELF_HOSTING.md in this directory
- API documentation: visit https://yourlibrary.org/docs (disabled by
  default in production -- set API_DOCS_ENABLED=true in .env.prod)
