# Ultra AI Team Manager

Mobile-first, offline-first workspace for coordinating AI-assisted tasks and manually handing work between separate AI chats.

## Current V3 features
- Multiple project workspaces with project switch, rename and archive/restore.
- Separate task boards, memory, local files and handover history per project.
- Handover history with reusable prompt snapshots and manual returned-status tracking.
- Task board: backlog, in progress, blocked, done.
- Four configurable AI worker profiles (default Claude Account 1–4).
- Handover prompt builder with selectable project memory, due date and project-file name context.
- Save returned AI response summaries inside handover history.
- Task search, sorting by update/due date/priority, due dates and delete controls.
- Save-state indicator and browser storage diagnostics/persistent-storage request.
- Project memory notes.
- Local file cabinet using browser storage.
- JSON export/import backup.
- Responsive PWA with network-first updates and offline cache fallback.
- JavaScript and PWA manifest checks in the Pages deployment workflow.
- No analytics or third-party runtime dependencies.

## Cloud Sync status
Cloud Sync is a design only and is not enabled. Read [Cloud Sync Architecture](docs/CLOUD_SYNC_ARCHITECTURE.md) for the proposed backend, data model, security rules and rollout gates. V2 remains local-first; GitHub Pages does not synchronize private app data across devices.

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
- `docs/CLOUD_SYNC_ARCHITECTURE.md` — future secure sync design
- `docs/V1_TO_V2_MIGRATION.md` — local data migration notes
- `manifest.webmanifest` — install metadata
- `sw.js` — offline cache
- `.github/workflows/pages.yml` — Pages deployment


## V3 limitations
- Search and due dates are local task-board features; no reminders are sent in the background.
- Browser storage is device/browser-specific and may be cleared. Export backups regularly.
- Cloud Sync, sign-in, shared workspaces, direct AI provider API calls, and automatic chat/account switching are not enabled.
- Local attachments are still limited to 5 MB per file and stay in the browser. They are not sent with a handover prompt.
