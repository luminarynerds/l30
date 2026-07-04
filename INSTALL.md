<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Install L30 on a Sunday Afternoon

A practical guide for librarians who want to run their own library system.
No programming required. You need a computer, an internet connection, and
about 2 hours.

> **Which guide do I want?** This one, if you want the simplest path:
> pre-built images, a setup script, and step-by-step commands you can copy
> and paste. If you are a sysadmin who wants to build from source, customize
> the stack, or set up backups and upgrades, see
> [SELF_HOSTING.md](SELF_HOSTING.md).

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

This guide uses pre-built images. You download a few files, run a setup
script, and start the system -- no source code, no building, no compiling.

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

## Step 4: Download the distribution files

```
mkdir -p /opt/l30 && cd /opt/l30
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/docker-compose.dist.yml
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/.env.dist
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/setup.sh
curl -LO https://raw.githubusercontent.com/luminarynerds/l30/main/branding.json.example
chmod +x setup.sh
```

## Step 5: Run the setup script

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

If you want to fine-tune your branding (colors, address, contact info)
later, edit `branding.json` -- it starts as a copy of
`branding.json.example` with your answers filled in.

## Step 6: Start the system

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
docker compose -f docker-compose.dist.yml logs l30-backend --tail 50

# All logs
docker compose -f docker-compose.dist.yml logs --tail 50
```

Restart everything:

```
docker compose -f docker-compose.dist.yml restart
```

### Getting help

- Building from source, backups, upgrades, custom frontends:
  see [SELF_HOSTING.md](SELF_HOSTING.md)
- API documentation: visit https://yourlibrary.org/docs (disabled by
  default in production -- set API_DOCS_ENABLED=true in your .env)
