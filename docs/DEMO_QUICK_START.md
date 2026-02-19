# LSC Demo - Quick Start Card

## Setup

```bash
# 1. Seed database
cd backend
export DATABASE_URL='postgresql+asyncpg://lsc:password@localhost:5432/lsc_library'
python scripts/seed_demo_master.py

# 2. Start backend
uvicorn app.main:app --reload    # runs on :8000

# 3. Start frontend (separate terminal)
cd frontend
npm run dev                       # runs on :5173
```

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| **Patron** (power reader) | margaret.chen@library.test | DemoPatron1! |
| **Patron** (casual/parent) | david.jackson@library.test | DemoPatron2! |
| **Patron** (Spanish) | elena.garcia@library.test | DemoPatron3! |
| **Staff** | staff@library.test | Staff123! |
| **Admin** | admin@library.test | Admin123! |

## Key URLs

| Page | URL | Login Required? |
|------|-----|-----------------|
| Homepage | `/` | No |
| Catalog | `/catalog` | No |
| Events | `/events` | No |
| Learning | `/learn` | No |
| Board | `/board` | No |
| Patron Account | `/account` | Yes (patron) |
| Staff Dashboard | `/staff` | Yes (staff/admin) |
| Admin Dashboard | `/admin` | Yes (admin) |
| Strategic Plan | `/strategic-plan` | No |
| Indie Authors | `/indie` | No |
| Accessibility | `/accessibility` | No |

## Demo Flow (4 Acts)

1. **Patron Experience** -- Homepage, catalog search, patron account, learning platform
2. **Staff Operations** -- Dashboard, circulation, analytics, makerspace
3. **Board & Admin** -- Public board pages, admin dashboard, strategic plan, financial
4. **Advanced Features** -- Indie authors, multi-language, accessibility, AI tools

Full script: [DEMO_WALKTHROUGH.md](./DEMO_WALKTHROUGH.md)
