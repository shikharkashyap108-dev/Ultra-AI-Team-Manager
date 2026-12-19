# Ultra AI Team Manager

Mobile-first, offline-first workspace for coordinating AI-assisted tasks and manually handing work between separate AI chats.

## Current V5 features
- Multiple project workspaces with project switch, rename and archive/restore.
- Separate task boards, memory, local files and handover history per project.
- Handover history with reusable prompt snapshots and manual returned-status tracking.
- Task board: backlog, in progress, blocked, done.
- Four configurable AI worker profiles (default Claude Account 1–4), provider choice, HTTPS chat URL and Open chat action.
- Handover prompt builder with selectable project memory, due date and project-file name context.
- Hindi no-API workflow guide linked directly from the AI Workers screen.
- Save returned AI response summaries inside handover history.
- Task search, sorting by update/due date/priority, due dates and delete controls.
- Save-state indicator and browser storage diagnostics/persistent-storage request.
- Project memory notes.
- Local file cabinet using browser storage.
- JSON export/import backup with input validation.
- Supabase email/password account UI, password reset/update and sign-out.
- Manual cloud workspace sync with row-level ownership policies and revision conflict protection (requires owner setup).
- Responsive PWA with network-first updates and offline cache fallback.
- JavaScript and PWA manifest checks plus 7 Node tests in the Pages deployment workflow.
- No analytics. Supabase JS is loaded on demand only when account/cloud features are used.

## Account and Cloud Sync status
The account and manual cloud-sync client is implemented, but it is not connected to a backend by default. Each owner must create a Supabase project, run [the SQL migration](supabase/migrations/202612180001_user_workspaces.sql), configure Auth redirect URLs, then enter the Project URL and publishable key inside Account & backup. Follow [Supabase setup](docs/SUPABASE_SETUP.md). The app uses RLS and revision-checked writes. Sync includes projects, tasks, memory, workers and handover history; file attachment bytes remain device-local in this release. Background realtime sync and private file storage are not enabled.

## Important boundaries
This app does not sign into Claude, read AI chat histories, call AI models, switch accounts, share usage quotas, or bypass provider limits. File names may be included in a handover prompt, but file contents must still be attached manually in the receiving chat. Workers are labels for chats that the user operates manually. GitHub Pages hosts only the static app; it does not sync private data across devices.

## Run and deploy
Open `index.html` in a browser. For PWA features, use HTTPS or localhost. To deploy, open **Settings → Pages** and choose **GitHub Actions** as the source. The included workflow deploys the repository root on pushes to `main`.

Expected URL: https://shikharkashyap108-dev.github.io/Ultra-AI-Team-Manager/

## Privacy and storage
Projects, tasks, notes, worker settings, handover history and attached files are stored locally in the browser (IndexedDB, with a basic localStorage fallback). Attachments are not uploaded to GitHub. Export backups regularly and keep a copy outside the device. Do not save passwords, API keys, tokens or sensitive personal data.

## Structure
- `index.html` — app shell
- `styles.css` — responsive UI
- `app.js` — task, worker, memory and UI logic
- `db.js` — IndexedDB/localStorage persistence and V1 migration
- `cloud.js` — Supabase Auth and revision-safe cloud client
- `supabase/migrations/202612180001_user_workspaces.sql` — private per-user workspace table, RLS and sync RPC
- `docs/SUPABASE_SETUP.md` — account and cloud setup instructions
- `docs/FOUR_ACCOUNT_SETUP.md` — four separate AI chat sessions on one Android phone
- `docs/CLOUD_SYNC_ARCHITECTURE.md` — cloud sync architecture and rollout gates
- `docs/V1_TO_V2_MIGRATION.md` — local data migration notes
- `manifest.webmanifest` — install metadata
- `sw.js` — offline cache
- `.github/workflows/pages.yml` — Pages deployment


## V3 limitations
- Search and due dates are local task-board features; no reminders are sent in the background.
- Browser storage is device/browser-specific and may be cleared. Export backups regularly.
- Cloud Sync, sign-in, shared workspaces, direct AI provider API calls, and automatic chat/account switching are not enabled.
- Local attachments are still limited to 5 MB per file and stay in the browser. They are not sent with a handover prompt.


## Tests
Run `npm test` to check client-key validation, RLS migration invariants and account-flow wiring. The GitHub Pages workflow runs JavaScript syntax checks, manifest validation and this test suite before deployment.
