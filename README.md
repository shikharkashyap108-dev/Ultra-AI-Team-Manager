# Ultra AI Team Manager

Mobile-first, offline-first workspace for coordinating AI-assisted tasks and manually handing work between separate AI chats.

## V1 features
- Task board: backlog, in progress, blocked, done.
- Four configurable AI worker profiles (default Claude Account 1–4).
- Handover prompt generator with task details and selected project memory.
- Project memory notes.
- Local file cabinet using browser storage.
- JSON export/import backup.
- Responsive PWA with offline app shell.
- No analytics or third-party runtime dependencies.

## Important boundaries
This app does not sign into Claude, read AI chat histories, call AI models, switch accounts, share usage quotas, or bypass provider limits. Workers are labels for chats that the user operates manually. GitHub Pages hosts only the static app; it does not sync private data across devices.

## Run and deploy
Open `index.html` in a browser. For PWA features, use HTTPS or localhost. To deploy, open **Settings → Pages** and choose **GitHub Actions** as the source. The included workflow deploys the repository root on pushes to `main`.

Expected URL: https://shikharkashyap108-dev.github.io/Ultra-AI-Team-Manager/

## Privacy and storage
Tasks, notes, worker settings and attached files are stored locally in the browser (IndexedDB, with a basic localStorage fallback). Attachments are not uploaded to GitHub. Export backups regularly and keep a copy outside the device. Do not save passwords, API keys, tokens or sensitive personal data.

## Structure
- `index.html` — app shell
- `styles.css` — responsive UI
- `app.js` — task, worker, memory and UI logic
- `db.js` — IndexedDB/localStorage persistence
- `manifest.webmanifest` — install metadata
- `sw.js` — offline cache
- `.github/workflows/pages.yml` — Pages deployment
