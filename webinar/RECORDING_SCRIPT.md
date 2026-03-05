# Webinar Demo Recording Script

Use this script to record a professional GIF walkthrough of the webinar demo on your local machine.

---

## Setup (Before Recording)

1. **Start the LSC Library locally:**
   ```bash
   cd /path/to/lsc
   docker compose up -d
   # Wait for services to be healthy (30-60 seconds)
   ```

2. **Open Chrome and navigate to:**
   ```
   http://localhost:8080
   ```

3. **Open the files you'll need:**
   - `webinar/.env.webinar` in your editor
   - `backend/app/api/v1/registry.py` in another editor tab
   - Keep Firefox/Chrome with localhost:8080 ready

---

## Recording Steps (3-4 minutes total)

### Step 1: Show Pre-filled Environment (30 seconds)
- Open `webinar/.env.webinar` in editor
- Scroll to show:
  - PRODUCT_NAME=Anytown Public Library
  - ORG_NAME=Anytown Public Library
  - API_TITLE=Anytown Library API
  - CARD_PREFIX=APL
  - LOAN_PERIOD_DAYS=21
  - HOLD_EXPIRY_DAYS=7
  - FINE_BASE_DAILY_RATE=0.25

**Narration:** "This is the pre-filled environment file for attendees. All the key settings are here - branding, circulation policies, feature flags. Attendees copy this file, edit it with their library name, and they're ready to go."

---

### Step 2: Show Registry Configuration (30 seconds)
- Open `backend/app/api/v1/registry.py`
- Scroll to show various `register_*_routers(app)` calls
- Point out: "Here we have auth, catalog, circulation, admin routers..."
- Scroll down: "...and 110 more feature modules below"

**Narration:** "This file controls which features are active. Each line enables a group of API endpoints. Want to disable something? Just comment it out and restart. For a small library, you might only need the core modules."

---

### Step 3: Show Running Library (60 seconds)
- Click on Chrome/browser tab with localhost:8080
- Show the homepage
- Click around to show:
  - Catalog page (books/materials)
  - Events page
  - User account area
  - Admin section (if logged in)

**Narration:** "This is your library, running locally. Every feature you see here is already built and ready to use. You can customize the name, colors, and policies just by editing environment variables."

---

### Step 4: Show Branding Customization (60 seconds)
- Open editor with `.env.webinar` again
- Edit one line:
  ```
  PRODUCT_NAME=Anytown Public Library
  ↓ Change to:
  PRODUCT_NAME=Your Library Name
  ```
- Save the file
- Show terminal:
  ```bash
  docker compose restart backend
  ```
- Refresh browser at localhost:8080
- Show library name has changed

**Narration:** "Change the PRODUCT_NAME in the environment file, restart the backend, and boom - your library is rebranded. No code changes needed. Environment variables control everything."

---

### Step 5: Show Docker Deployment (30 seconds)
- Show terminal with:
  ```bash
  docker compose ps
  ```
- Point out containers:
  - lsc-frontend
  - lsc-backend
  - lsc-database
  - lsc-redis
  - lsc-nginx

**Narration:** "One docker-compose up command and you've got PostgreSQL, Redis, FastAPI backend, React frontend, and Nginx all running. That's your complete ILS."

---

### Step 6: Final Summary (30 seconds)
- Show browser back at localhost:8080
- Show `webinar/` directory in file explorer with all 4 files

**Narration:** "Everything you need is in the webinar directory. Pre-filled environment, reference configs, seed scripts, and complete documentation. Fork the repo, copy the env file, customize it, and deploy. That's all it takes to have your own ILS running."

---

## Recording Tips

1. **Use Chrome's native recording** or **OBS Studio** for best quality
2. **Keep window size consistent** (1280x720 is good for GIFs)
3. **Move slowly** so GIF viewers can follow along
4. **Use clear voice** if recording narration
5. **Pause for 1-2 seconds** between major steps

---

## GIF Creation (After Recording)

If you recorded as MP4 using OBS:

```bash
# Convert MP4 to GIF
ffmpeg -i webinar_demo.mp4 -vf "fps=10,scale=1280:-1:flags=lanczos" webinar_demo.gif

# Optimize GIF size
gifsicle -O3 webinar_demo.gif -o webinar_demo_optimized.gif
```

---

## Expected Final GIF

- **Duration:** 3-4 minutes
- **Resolution:** 1280x720 or similar
- **File size:** 20-50 MB (optimized)
- **Coverage:** All 6 demo steps

---

## What the GIF Shows

✅ Pre-filled environment variables
✅ Feature module system (114 routers)
✅ Running library at localhost:8080
✅ Branding customization (edit → restart → change)
✅ Docker services running
✅ Complete webinar package

This GIF can be:
- Embedded in WEBINAR_GUIDE.md
- Posted on GitHub/project site
- Shared in email to attendees
- Included in webinar recording
