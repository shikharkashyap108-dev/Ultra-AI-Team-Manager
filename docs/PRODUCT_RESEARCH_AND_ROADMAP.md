# Product Research and Feature Roadmap

Last reviewed: 18 December 2026

## Product direction

Ultra AI Team Manager should act as a reliable project workspace and handover cockpit for people who move work between separate AI chats. It should not pretend that labels for Claude chats are connected accounts. A provider integration must use an authorized API and must never attempt to rotate accounts or bypass usage limits.

## Current V5 release (December 18, 2026)

- Multiple local project workspaces with separate tasks, memory, files and handover history.
- Task status, priority, search, sorting, optional due dates and deletion.
- Four configurable AI worker profiles with provider selection, HTTPS chat URLs and an Open chat action.
- Supabase email/password account UI, sign-in, sign-up, sign-out, password reset and password update.
- Manual cloud sync client for projects, tasks, memory, workers and handover history, protected by user-scoped RLS and revision checks.
- Cloud account setup guide, SQL migration, publishable-key validation and a deliberate first-sync choice.
- Handover builder with selectable memory notes and a previewable prompt.
- Local file names included as context; files still need to be manually attached in the receiving AI chat.
- Save returned AI response summaries in handover history.
- JSON backup/restore, browser storage diagnostics and persistent-storage request.
- PWA offline shell with network-first refresh and cache fallback.
- CI checks for JavaScript, PWA manifest, 7 cloud/security invariants and worker defaults.
- Deployment validation for JavaScript modules and the PWA manifest.

## Recommended feature set

### P0 — reliability before more features
1. Browser-based end-to-end tests for project create/switch/archive, task CRUD/search/due date, memory selection, handover history, response capture and backup restore.
2. Validate every imported record and add versioned migrations; keep a pre-import backup before replacement.
3. Show storage write errors and quota warnings; test IndexedDB failure and private-browsing behavior.
4. Add install icons in PNG sizes and a first-run install/help guide for Android Chrome.
5. Test offline reload, service-worker update, stale-cache cleanup and app version display.
6. Improve accessibility: focus management in dialogs, labels for icon-only buttons, keyboard support and readable mobile tap targets.

### P1 — project workflow
1. Task detail view with checklists, acceptance criteria, attachments, comments and a change log.
2. Due-date views: overdue, today, next 7 days; browser notifications only after explicit permission.
3. Task dependencies, recurring templates and reusable project starter templates.
4. Worker capacity/availability, specialties, default instructions and per-task worker assignment.
5. Handover lifecycle: prepared, sent manually, response received, reviewed, accepted/rework; response notes and copyable next-step prompt.
6. Memory pinning, categories, tags, search and explicit inclusion controls.
7. File metadata, preview where safe, checksum, clearer size limits and export integrity checks.

### P2 — secure cloud sync (partially implemented)

Implemented: Supabase Auth client, SQL migration for one RLS-protected JSON workspace row per user, revision-checked RPC, manual sync/restore/upload actions, and a setup guide. This is not live until the owner creates a Supabase project, runs the SQL migration, configures redirect URLs, and enters the Project URL plus publishable key in Account & backup.

Remaining before production:
1. Run live two-account isolation tests in a real Supabase project (User A must not read/write User B's row).
2. Test signup/email confirmation, sign-in, reset password and sign-out in an Android browser.
3. Add private object storage and signed file URLs; current attachment bytes stay local.
4. Add automatic/background sync only after reliable queue, retry and conflict UX tests.
5. Consider a normalized relational model and per-entity revisions as data grows.
6. Add account deletion/export lifecycle and recovery support.

The static Pages client uses only a publishable key with RLS. No service-role key is allowed in the browser.

Supabase free-tier details displayed during research: $0/month, 500 MB database, 1 GB file storage, 50,000 monthly active users and 5 GB egress; free projects may pause after one week of inactivity, with two active free projects. These quotas are for prototype/testing, not a promise of production uptime or a permanent entitlement. Confirm current terms in the provider dashboard before configuring it.

### P3 — authorized AI integrations (not connected yet)

Current: manual AI worker profiles support Claude, ChatGPT, Gemini, Microsoft Copilot or Other, with a saved HTTPS chat URL and a button to open that chat. They do not sign in or exchange messages automatically.

Next steps:
1. Start with a provider-neutral API adapter interface and no provider enabled by default.
2. Any API key must be entered via an explicit secure setup flow; never commit it to GitHub or bundle a secret in the browser.
3. For production, proxy provider calls through a trusted backend and enforce per-user quotas, logging minimization and cancellation.
4. Provide explicit model/provider selection, cost estimates where known, consent and provider-specific data disclosure.
5. Keep manual copy/paste handover available even if an integration fails.

Automatic sign-in to multiple consumer chat accounts, reading private chat histories without provider support, sharing quotas, and bypassing usage limits are out of scope.

### P4 — optional collaboration and reporting

1. Invite members with owner/editor/viewer roles and project-level permissions.
2. Append-only audit history for edits, assignments, handovers and exports.
3. Project health reports: task aging, blocked tasks, overdue tasks and completed work.
4. Team handover queues and review assignment.
5. Optional calendar export and notification integrations after user authorization.

## Security and quality gates

- No service-role/secret keys in HTML, JavaScript, source maps, repository files or browser storage.
- RLS enabled for all exposed user data; private file bucket policies verified separately.
- Do not log prompts, document content, credentials or signed URLs.
- Backup export/import tests must pass before production cloud sync rollout.
- Before enabling account login publicly, finish real Supabase signup/sign-in and cross-user RLS tests.
- Offline changes must not be discarded on network failure; conflicts must be visible, not silently overwritten.
- Every visible button must have a documented, tested action or be clearly disabled as not yet available.

## Research references

- GitHub Pages publishing source and Actions workflow: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Browser storage quota estimates and persistent storage: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API
- Browser storage eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Service-worker caching strategies: https://web.dev/learn/pwa/serving
- Service-worker deployment and stale asset pitfalls: https://developer.chrome.com/docs/workbox/service-worker-deployment
- Supabase plan details: https://supabase.com/pricing
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase frontend key security: https://supabase.com/docs/guides/database/secure-data
- Supabase private storage access control: https://supabase.com/docs/guides/storage/security/access-control


## Current test result

GitHub Actions Run #55 passed the JavaScript syntax checks, PWA manifest validation and all 7 Node tests (including publishable-key rejection, cloud sync RLS/revision migration assertions and worker profile defaults). This is not the same as a live Supabase integration test or a full Android end-to-end test; those require the owner's Supabase project and real device/browser testing.


## Four-account session test boundary

The app can test profile persistence, HTTPS URL validation and handover prompt composition in automated tests. It cannot verify which provider account is signed in to an external mobile browser/app, force Android to select a particular app, or read a provider's private chat history. Those checks require the owner to test each of the four configured sign-in contexts manually on the phone. See `docs/FOUR_ACCOUNT_SETUP.md`.
