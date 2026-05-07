<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Server Security Guide for L30

## Why This Matters

When you put a server on the internet, bots find it within minutes. Not hours — minutes. They will try thousands of passwords against your SSH login. They will probe every port looking for databases, admin panels, and configuration files. This is not personal. It is automated. It happens to every server on earth.

The good news: a small checklist on day one stops virtually all of it. Once you run through this, you can stop worrying about it.

## The Checklist

After you provision a fresh Ubuntu server (22.04 or 24.04) and before you install L30, run through these steps. Each one is explained below if you want to understand why.

### Quick version (run this)

A script is provided at `scripts/secure-server.sh` that does all of this automatically. You can run it with:

```bash
sudo bash scripts/secure-server.sh
```

Or do it step by step:

### 1. Update everything

```bash
sudo apt update && sudo apt upgrade -y
```

**Why:** Patches known vulnerabilities. Skipping this is like leaving your front door unlocked.

### 2. SSH: keys only, no passwords

Your hosting provider (DigitalOcean, Linode, Hetzner, etc.) will let you add an SSH key when you create the server. Do that. Then lock out password login:

```bash
sudo sed -i 's/^#*PermitRootLogin.*/PermitRootLogin prohibit-password/' /etc/ssh/sshd_config
sudo sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo sed -i 's/^#*X11Forwarding.*/X11Forwarding no/' /etc/ssh/sshd_config
echo "MaxAuthTries 3" | sudo tee -a /etc/ssh/sshd_config
sudo systemctl restart ssh
```

Also check for override files that some cloud providers create:

```bash
# Make sure these all say "no"
sudo sed -i 's/^PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config.d/*.conf 2>/dev/null
sudo systemctl restart ssh
```

**Why:** Bots try common passwords (root/admin, root/password, postgres/postgres) thousands of times per day. With key-only auth, every single one of those attempts fails instantly. This is the single most important step.

### 3. Firewall: only allow what you need

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH - so you can log in
sudo ufw allow 80/tcp    # HTTP - for web traffic
sudo ufw allow 443/tcp   # HTTPS - for secure web traffic
sudo ufw enable
```

**Why:** If only three doors exist, attackers can only try three doors. Everything else is a wall.

**Important:** Do NOT open extra ports "just in case." If you don't know why a port needs to be open, it doesn't.

### 4. fail2ban: auto-ban repeat offenders

```bash
sudo apt install -y fail2ban

sudo tee /etc/fail2ban/jail.local << 'EOF'
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 3
banaction = ufw

[sshd]
enabled = true
port = ssh
logpath = /var/log/auth.log
backend = pyinotify
maxretry = 3
EOF

sudo systemctl enable --now fail2ban
```

**Why:** Even with key-only SSH, bots still try. fail2ban watches the login log and blocks any IP that fails 3 times in 10 minutes. Think of it as an automatic bouncer.

### 5. Automatic security updates

```bash
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

**Why:** You don't want to remember to run updates every week. This handles critical security patches automatically.

### 6. Disable services you don't need

```bash
sudo snap disable cups 2>/dev/null          # Print service - you don't have printers
sudo systemctl disable --now avahi-daemon 2>/dev/null  # Network discovery - not needed
```

**Why:** Every running service is a potential entry point. If you're not using it, turn it off.

### 7. Kernel network hardening

```bash
sudo tee /etc/sysctl.d/99-hardening.conf << 'EOF'
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.all.accept_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv4.conf.all.rp_filter = 1
net.ipv4.tcp_syncookies = 1
EOF
sudo sysctl --system
```

**Why:** Prevents certain network-level attacks. You don't need to understand the details — just know these are industry-standard settings.

## When Installing L30

### Docker ports: always use 127.0.0.1

In your `docker-compose.yml`, every port mapping should start with `127.0.0.1`:

```yaml
# CORRECT - only accessible from this server
ports:
  - "127.0.0.1:8081:80"

# WRONG - accessible from the entire internet
ports:
  - "8081:80"
  - "0.0.0.0:8081:80"
```

**Why:** Docker bypasses your firewall. Even if UFW blocks port 8081, Docker will happily expose it to the world if you don't specify `127.0.0.1`. This is the most common mistake.

### Nginx: block scanners

Your system Nginx (the reverse proxy) should have a default server that drops unknown requests:

```nginx
# /etc/nginx/conf.d/default.conf
server {
    listen 80 default_server;
    server_name _;

    # Block dotfile requests (.env, .git, etc.)
    location ~ /\. {
        return 404;
    }

    # Drop everything else
    location / {
        return 444;
    }
}
```

**Why:** Bots constantly request `/.env`, `/.git/config`, `/wp-admin`, etc. looking for misconfigurations. This gives them nothing back — not even an error page.

### Protect your .env files

```bash
chmod 600 .env .env.prod
```

**Why:** These contain your database passwords, API keys, and secrets. `600` means only the file owner (root) can read them. The default `644` means any user on the system can.

## How to Tell If Someone Is Poking Around

You don't need fancy monitoring tools. These commands tell you what's happening:

```bash
# How many failed SSH attempts?
sudo lastb | wc -l

# Who's trying?
sudo lastb | awk '{print $3}' | sort | uniq -c | sort -rn | head -5

# Is fail2ban catching them?
sudo fail2ban-client status sshd

# What are bots requesting on your website?
grep -iE '(\.env|wp-login|phpmyadmin|\.git)' /var/log/nginx/access.log | tail -10

# What ports are exposed right now?
ss -tlnp | grep -v 127.0.0.1
```

Seeing failed attempts is **normal**. It means the defenses are working. Worry if you see:
- Successful logins from IPs you don't recognize (`last` command)
- Processes or cron jobs you didn't create
- Outbound connections to unknown servers

## The Peace-of-Mind Check

Run this anytime you want reassurance:

```bash
echo "=== SSH: keys only? ==="
grep -r "PasswordAuthentication" /etc/ssh/sshd_config /etc/ssh/sshd_config.d/ 2>/dev/null

echo "=== Firewall ==="
sudo ufw status

echo "=== fail2ban ==="
sudo fail2ban-client status sshd

echo "=== Open ports (should only be 22, 80, 443) ==="
ss -tlnp | grep -v '127.0.0.1\|127.0.0.53\|\[::1\]' | grep '0.0.0.0\|\[::\]'

echo "=== .env file permissions (should be 600 / -rw-------) ==="
ls -la /opt/l30/.env* 2>/dev/null

echo "=== Recent failed SSH attempts ==="
sudo lastb | wc -l
```

If all of that looks right, you're good. Your server is more secure than the vast majority of servers on the internet.
