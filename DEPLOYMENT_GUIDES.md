# LSC Signage System - Deployment Guides

Complete deployment guides for different hardware types and deployment scenarios.

## Table of Contents
1. [Quick Start](#quick-start)
2. [Hardware-Specific Guides](#hardware-specific-guides)
3. [Software Setup](#software-setup)
4. [Network Configuration](#network-configuration)
5. [Security & Hardening](#security--hardening)
6. [Troubleshooting](#troubleshooting)
7. [Scaling & Performance](#scaling--performance)

---

## Quick Start

### Minimal Setup (5 minutes)

1. **Install Browser**
   ```
   Chrome, Firefox, or Edge (any modern browser)
   ```

2. **Navigate to Display Client**
   ```
   http://your-lsc-url/display?displayId=1&apiUrl=http://api-server:8000/api/v1
   ```

3. **Display Starts Running**
   - Polls API for content
   - Renders scheduled content
   - Shows offline indicator if disconnected

4. **Manage from Dashboard**
   - `/staff/signage` - Create content and schedules
   - Watch display update in real-time

---

## Hardware-Specific Guides

### 1. **Google Chromebook (Recommended)**

**Advantages:**
- Auto-updates
- Built-in security
- Lightweight
- No Windows licensing costs
- Perfect for kiosk mode

**Setup:**

**Step 1: Enable Developer Mode**
```
Press: Esc + Refresh + Power (all at once)
Press Ctrl+D when prompted
```

**Step 2: Set Kiosk Configuration**
```bash
# SSH into Chromebook
ssh root@chromebook-ip

# Edit kiosk configuration
cat > /etc/chrome_dev_mode_attributes.json << 'EOF'
{
  "content_protection_enabled": false,
  "extensions_enabled": false
}
EOF

# Reboot
reboot
```

**Step 3: Configure Display Client URL**

Create `display-config.json`:
```json
{
  "url": "http://lsc-server/display?displayId=1&apiUrl=http://api:8000/api/v1",
  "fullscreen": true,
  "autoreload": true,
  "reload_interval_minutes": 30
}
```

**Step 4: Start Kiosk**
```bash
#!/bin/bash
while true; do
  google-chrome \
    --start-fullscreen \
    --kiosk \
    --no-first-run \
    --disable-translate \
    --disable-extensions \
    "http://lsc-server/display?displayId=1&apiUrl=http://api:8000/api/v1"
done
```

**Step 5: Lock Down Chromebook**
- Settings → Apps → Pinned Apps (hide all non-essential)
- Settings → Kiosk Mode → Enable and configure

---

### 2. **Windows 10/11 (Professional)**

**Prerequisites:**
- Windows 10/11 Pro or Enterprise
- 4GB RAM minimum
- 100GB disk space
- Network connectivity

**Setup:**

**Option A: Windows Kiosk Mode (Recommended)**

1. **Create Dedicated User**
   ```powershell
   # Run as Administrator
   net user DisplayKiosk P@ssw0rd /add
   net localgroup users DisplayKiosk /add
   ```

2. **Configure Kiosk**
   ```powershell
   # Settings → Accounts → Sign-in options
   # Set "Display Kiosk" account as kiosk account
   # Configure to auto-login
   ```

3. **Create Startup Script**
   ```powershell
   # Save as C:\kiosk-start.ps1
   Add-Type @"
   using System;
   using System.Diagnostics;

   public class Kiosk {
       public static void Start() {
           Process.Start("chrome",
               "--start-fullscreen --kiosk " +
               "http://lsc-server/display?displayId=1");
       }
   }
   "@

   [Kiosk]::Start()
   ```

4. **Add to Startup**
   - Task Scheduler → Create Task
   - Trigger: At startup
   - Action: `PowerShell -NoProfile -ExecutionPolicy Bypass -File C:\kiosk-start.ps1`
   - Run with highest privileges

5. **Disable System Actions**
   ```powershell
   # gpedit.msc → User Configuration → Administrative Templates
   # System → Ctrl+Alt+Delete Options
   # Disable: Lock, Switch User, Sign Out, Task Manager, Change Password
   ```

**Option B: Third-Party Kiosk Software**

Recommended tools:
- **SurePoint Kiosk** (Professional, $)
- **PKIX** (Open source, free)
- **Bromium** (Enterprise security)

---

### 3. **Ubuntu Linux Display PC**

**Advantages:**
- Free
- Lightweight
- Full control
- Easy automation

**Setup:**

**Step 1: Install Ubuntu Server**
```bash
# Standard installation, minimal packages
# Select only: OpenSSH Server
# No desktop environment needed
```

**Step 2: Install Display Environment**
```bash
sudo apt update
sudo apt install xserver-xorg x11-xserver-utils xvfb chromium-browser

# For testing
sudo apt install xdotool
```

**Step 3: Create Display User**
```bash
sudo adduser --disabled-password --gecos "" display
sudo usermod -a -G video display
```

**Step 4: Create Startup Script**
```bash
sudo nano /home/display/start-display.sh
```

```bash
#!/bin/bash
export DISPLAY=:0

while true; do
    chromium-browser \
        --start-fullscreen \
        --kiosk \
        --disable-dev-shm-usage \
        --disable-software-rasterizer \
        --disable-gpu \
        "http://lsc-server/display?displayId=1&apiUrl=http://api:8000/api/v1" &

    wait $!
    sleep 5
done
```

**Step 5: Configure Auto-login**
```bash
sudo mkdir -p /etc/systemd/system/getty@tty1.service.d/
sudo nano /etc/systemd/system/getty@tty1.service.d/override.conf
```

```
[Service]
ExecStart=
ExecStart=-/sbin/agetty --noissue --autologin display %I $TERM
```

**Step 6: Enable X Server**
```bash
# Create .xinitrc
echo "exec startx" >> ~/.xinitrc

# Auto-start X on login
echo "startx" >> ~/.bashrc
```

**Step 7: Install Service**
```bash
sudo nano /etc/systemd/system/display.service
```

```
[Unit]
Description=LSC Signage Display Client
After=network-online.target

[Service]
Type=simple
User=display
WorkingDirectory=/home/display
ExecStart=/bin/bash /home/display/start-display.sh
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable display.service
sudo systemctl start display.service
```

---

### 4. **Raspberry Pi 4 (Budget-friendly)**

**Advantages:**
- $35-80 hardware cost
- Low power consumption
- Small form factor
- Perfect for small displays

**Prerequisites:**
- Raspberry Pi 4 (2GB+ RAM recommended)
- MicroSD card (16GB+)
- Power supply
- HDMI cable

**Setup:**

**Step 1: Flash OS**
```bash
# Download Raspberry Pi Imager
# Write: Raspberry Pi OS Lite (32-bit)
# Enable SSH in advanced options
```

**Step 2: Initial Setup**
```bash
# SSH into Pi
ssh pi@raspberrypi.local

# Update system
sudo apt update
sudo apt upgrade -y

# Install dependencies
sudo apt install xserver-xorg x11-xserver-utils xvfb \
    chromium-browser alsa-utils lightdm

# Install Raspberry Pi specifics
sudo apt install raspi-config
sudo raspi-config
# → Display Options → Resolution (set to native)
# → Advanced Options → Expand Filesystem
```

**Step 3: Configure Chromium**
```bash
mkdir -p ~/.config/chromium/Default
cat > ~/.config/chromium/Default/Preferences << 'EOF'
{
  "browser": {
    "show_home_button": false,
    "show_custom_home_url": false
  },
  "homepage": "http://lsc-server/display?displayId=1",
  "homepage_is_newtabpage": false,
  "session": {
    "restore_on_startup": 1
  }
}
EOF
```

**Step 4: Create Display Service**
```bash
sudo nano /etc/systemd/system/display.service
```

```
[Unit]
Description=LSC Signage Display
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pi
Environment=DISPLAY=:0
ExecStart=/usr/bin/chromium-browser \
    --no-sandbox \
    --start-fullscreen \
    --kiosk \
    --disable-dev-shm-usage \
    http://lsc-server/display?displayId=1
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable display.service
```

**Step 5: Hardware Configuration**
```bash
# Disable power saving
echo "XSERVERRC=/etc/X11/xinit/xserverrc" | sudo tee /etc/environment

# Disable screen blanking
sudo nano /etc/lightdm/lightdm.conf
# Add: xserver-command=X -s 0 dpms
```

---

## Software Setup

### Browser Configuration

#### Chrome/Chromium
```bash
google-chrome \
  --start-fullscreen \
  --kiosk \
  --disable-session-crashed-bubble \
  --disable-infobars \
  --disable-prompt-on-repost \
  --no-first-run \
  --no-default-browser-check \
  --disable-background-networking \
  --disable-breakpad \
  --disable-client-side-phishing-detection \
  --disable-component-extensions-with-background-pages \
  --disable-default-apps \
  --disable-device-discovery-notifications \
  --disable-extensions \
  --disable-sync \
  "http://lsc-server/display?displayId=1"
```

#### Firefox
```bash
firefox -fullscreen -private-window "http://lsc-server/display?displayId=1"
```

#### Safari (macOS)
```bash
open -a Safari -g "file:///Applications/Safari.app/Contents/Resources/Automator/Open%20a%20Specific%20URL.action/Contents/document.wflow"
# Then configure in preferences
```

### API Configuration

**Backend API Setup:**
```
API_URL: http://lsc-api-server:8000/api/v1
Display client automatically uses this endpoint
```

**Firewall Rules:**
```bash
# Allow display clients to reach API
sudo ufw allow from 192.168.1.0/24 to any port 8000
```

---

## Network Configuration

### WiFi Setup

**Best Practices:**
- Use 5GHz if available (less interference)
- Dedicated network for displays (separate from staff)
- Static IP configuration for displays

**WPA2 Enterprise (Recommended)**
```
Network: LSC-Displays
Security: WPA2-Enterprise
Username: displayXX
Password: [Strong random password]
```

**Simple WPA2-PSK**
```
Network: LSC-Displays
Security: WPA2
Password: [16+ character strong password]
```

### Ethernet Setup

**Recommended:** Always use Ethernet if possible

```bash
# Ubuntu/Linux static IP
sudo nano /etc/netplan/01-netcfg.yaml
```

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    eth0:
      dhcp4: no
      addresses: [192.168.1.100/24]
      gateway4: 192.168.1.1
      nameservers:
        addresses: [8.8.8.8, 8.8.4.4]
```

```bash
sudo netplan apply
```

### HDMI/Display Connection

**Optimal Display Settings:**
- Resolution: Native/1080p minimum
- Refresh Rate: 60Hz
- Scaling: 100% (no scaling)
- Color Depth: 8-bit minimum

**Troubleshooting HDMI:**
```bash
# Linux - force HDMI output
xrandr --output HDMI-1 --auto
```

---

## Security & Hardening

### System Security

**Disable Unnecessary Services**
```bash
sudo systemctl disable bluetooth
sudo systemctl disable avahi-daemon
sudo systemctl disable cups
```

**Network Security**
```bash
# Enable firewall
sudo ufw enable
sudo ufw default deny incoming
sudo ufw allow 8000  # API access only
sudo ufw allow 22    # SSH (disable in production)
```

**File System Security**
```bash
# Read-only root filesystem (advanced)
# Use overlayfs for persistent changes
```

### Browser Security

**Block Malicious Sites**
```json
{
  "URLBlacklist": ["http://*", "https://*"],
  "URLWhitelist": ["http://lsc-server/*"],
  "ManagedCookies": {
    "blocked": ["*"]
  }
}
```

**HTTPS Only**
```bash
# Configure display client to use HTTPS
http://lsc-server/display?displayId=1&useHttps=true
```

### Data Protection

**Content Encryption**
- All API communication should use HTTPS
- API should require authentication tokens
- Displays should not store sensitive data

---

## Troubleshooting

### Display Won't Start

1. **Check network connectivity**
   ```bash
   ping lsc-api-server
   ```

2. **Check API availability**
   ```bash
   curl http://lsc-api-server:8000/api/v1/signage/status
   ```

3. **Check display configuration**
   - Verify Display ID exists in database
   - Verify API URL is correct
   - Check firewall rules

4. **Browser issues**
   ```bash
   # Clear browser cache
   rm -rf ~/.config/chromium

   # Check browser logs
   dmesg | tail
   ```

### Network Connectivity Issues

**Test connection:**
```bash
# Test DNS
nslookup lsc-server

# Test connectivity
ping -c 5 lsc-api-server

# Test specific port
nc -zv lsc-api-server 8000
```

**Fix DNS:**
```bash
sudo nano /etc/resolv.conf
nameserver 8.8.8.8
nameserver 1.1.1.1
```

### Display Stays Offline

1. **Check API connection**
   ```bash
   curl -i http://lsc-api-server:8000/api/v1/signage/status
   ```

2. **Check firewall**
   ```bash
   sudo iptables -L -n
   ```

3. **Restart display**
   ```bash
   # Linux/Pi
   sudo systemctl restart display

   # Browser - Ctrl+F5 (hard refresh)
   ```

---

## Scaling & Performance

### Single Display
- Minimal setup (see Quick Start)
- Monitor via dashboard
- Manage content centrally

### 5-10 Displays
- Use static IPs for each display
- Separate network segment for displays
- Monitor online status in dashboard
- Use deployment scripts

**Batch Deployment Script:**
```bash
#!/bin/bash
# deploy-displays.sh

DISPLAYS=(1 2 3 4 5)
API_SERVER="http://192.168.1.50:8000/api/v1"

for id in "${DISPLAYS[@]}"; do
  echo "Deploying display $id..."
  ssh root@display-$id << SCRIPT
    # Set kiosk URL
    echo "Display $id" > /etc/hostname

    # Start display client
    systemctl restart display
  SCRIPT
done
```

### 20-50 Displays
- Use image-based deployment
- Create master image with all configs
- Clone image to each unit
- Use monitoring dashboard

**Master Image Creation:**
```bash
# Create Raspberry Pi image with all configs
dd if=/dev/zero of=display-master.img bs=1M count=5000
# ... configure display client ...
# Clone to SD cards
dd if=display-master.img of=/dev/sdb bs=1M
```

### 100+ Displays (Enterprise)

**Requirements:**
- Load balancing for API server
- Database replication
- Geographic distribution
- Monitoring and alerting

**Architecture:**
```
Load Balancer
├── API Server 1
├── API Server 2
└── API Server 3
    └── Database Cluster
        ├── Primary
        ├── Replica 1
        └── Replica 2

Displays
├── Display Group 1 (25 units)
├── Display Group 2 (25 units)
├── Display Group 3 (25 units)
└── Display Group 4 (25 units)
```

---

## Monitoring & Maintenance

### Health Checks

**Dashboard Monitoring**
- Check "System Status" in `/staff/signage`
- Monitor online/offline displays
- Review heartbeat data

**Command Line Monitoring**
```bash
# Check display heartbeat
curl http://api:8000/api/v1/signage/status

# Check specific display
curl http://api:8000/api/v1/signage/displays/1

# Check recent analytics
curl http://api:8000/api/v1/signage/analytics/display/1?days=7
```

### Regular Maintenance

**Daily:**
- Check dashboard for offline displays
- Verify content is updating

**Weekly:**
- Review analytics reports
- Check system logs
- Update content as needed

**Monthly:**
- Update browser software
- Check for security patches
- Review performance metrics
- Backup configurations

**Quarterly:**
- Deep security audit
- Hardware inspection
- Performance optimization
- Disaster recovery drill

---

## Support & Resources

- **Signage System Docs**: `/SIGNAGE_SYSTEM.md`
- **Display Client Docs**: `/DISPLAY_CLIENT.md`
- **API Documentation**: `/api/v1/docs`
- **Status Dashboard**: `/staff/signage`
- **System Status**: `GET /api/v1/signage/status`

---

**Last Updated:** 2026-02-05
**Version:** 1.0
**Status:** Production Ready
