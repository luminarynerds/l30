## LibLearn (workspace overview)

This repo contains the main LibLearn Next.js app plus a small set of standalone demo projects that can be used as live sandboxes during AI literacy trainings.

### Projects integration

Three Vite-based projects live at the repo root:

- `custom-trading-card-creator`
- `video-to-learning-app`
- `gemini-95`

Each has a `metadata.json` file that makes it discoverable by the dashboard. Any folder at the repo root with a `metadata.json` shaped like this will show up automatically under `/projects`:

```json
{
  "name": "My Demo Project",
  "description": "One-sentence overview shown in the UI.",
  "audience": "Who this is for (optional).",
  "sessionLengthMinutes": 45,
  "learningGoals": [
    "What participants should practice or notice."
  ],
  "devPort": 5173,
  "frameUrl": "https://your-hosted-demo.example.com"
}
```

Fields:

- `devPort` – the port your local `npm run dev` uses. This is used as a fallback embed URL when `frameUrl` is not set.
- `frameUrl` – optional HTTPS URL for a hosted version of the app. When present, `/projects/[id]` embeds this in an iframe and uses it for the “Launch app” button.

### Running the main app

From the repo root:

```bash
npm install
NEXT_DEVTOOLS=0 npm run dev
```

Then open `http://localhost:3000` and use the sidebar to explore Courses, Sandbox, Learning Labs, and Projects.

### Database Migrations

This app uses Drizzle ORM with PostgreSQL. To apply schema changes:

```bash
# Run pending migrations
npx drizzle-kit migrate

# Or generate new migrations from schema changes
npx drizzle-kit generate
```

**Important: Feature Management**

The feature management system (v0.6+) requires a database migration to create the `organization_features` table. This allows librarians to toggle features on/off from the admin panel (`/admin/features`).

To deploy:
1. Run migrations: `npx drizzle-kit migrate`
2. No server restart needed - feature toggles auto-invalidate caches
3. Librarians can immediately access `/admin/features` to control:
   - Gamification (badges, achievements, streaks)
   - Notifications (email & push)
   - Training & Courses
   - Focus Modes
   - Accessibility Features

