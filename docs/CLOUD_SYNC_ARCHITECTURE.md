# Cloud Sync Architecture (Design Only)

**Status: planned, not implemented.** The current application stores project data in the browser's IndexedDB with a localStorage fallback. It does not send tasks, notes, files or handover history to a server. This document defines a safe route to multi-device sync without placing privileged secrets in the mobile web app.

## Goals
- Sync projects, tasks, memory notes, worker profiles and handover records across a user's devices.
- Keep a usable local cache when offline.
- Prevent one account from reading another account's private workspace.
- Avoid committing user data or credentials to this public GitHub repository.

## Proposed components
1. **Static PWA frontend**: the current GitHub Pages app. It holds only public configuration and short-lived user session state.
2. **Authentication provider**: email/password or passkey sign-in; server verifies identity and issues short-lived sessions.
3. **Database API**: authenticated API for project metadata and structured records. PostgreSQL is a suitable relational store.
4. **Object storage**: private bucket for attachments. Files are uploaded using short-lived, scoped signed URLs; GitHub is not used as private user storage.
5. **Sync engine**: local outbox of pending changes, server revisions, conflict detection and retry after reconnect.

A managed backend such as Supabase can be evaluated for Auth, Postgres, object storage and row-level security, but the provider, plan, quotas and cost must be checked before deployment. No provider has been configured in V1.

## Suggested data model
- `users(id, created_at)`
- `projects(id, owner_id, name, description, archived_at, revision, updated_at)`
- `project_members(project_id, user_id, role)` — optional team sharing in a later release.
- `tasks(id, project_id, title, description, status, priority, worker_id, revision, updated_at)`
- `memory_notes(id, project_id, title, category, body, revision, updated_at)`
- `worker_profiles(id, user_id, name, role, instructions, updated_at)`
- `handover_history(id, project_id, task_id, worker_id, prompt, returned_at, created_at)`
- `file_objects(id, project_id, storage_key, file_name, mime_type, byte_size, checksum, created_at)`
- `sync_events(id, user_id, entity_type, entity_id, operation, client_revision, created_at)`

Use server-generated UUIDs and timestamps. Store file metadata in the database and file bytes in private object storage.

## Authorization requirements
- Every project-owned row must be scoped through its project membership.
- Enforce authorization on the server and with database row-level security; hiding UI controls is not security.
- Default to private projects. A user must not be able to guess another project's ID and fetch its records.
- Never embed a service-role key, database password, private signing key or unrestricted API token in `app.js`, `index.html`, GitHub Pages configuration or a public repository.
- Do not log full handover prompts, file contents, access tokens or other private workspace data in server logs.

## Offline and conflict strategy
1. Each local change receives a client-generated operation ID and is stored in an IndexedDB outbox.
2. When online, send operations with the last server revision observed for that entity.
3. Server accepts the change if the revision matches; otherwise return a conflict containing the latest server version.
4. For task status and ordinary fields, show a compare-and-choose conflict UI rather than silently overwriting another device's edits.
5. Keep handover history append-only. Marking a response returned creates an update with a server timestamp.
6. File uploads use checksums, size limits, MIME validation and signed upload URLs.
7. Retry transient network failures with bounded exponential backoff; retain the local copy until server acknowledgement.

## API sketch
- `POST /v1/projects`
- `GET /v1/projects?updated_after=<cursor>`
- `PATCH /v1/projects/{project_id}`
- `POST /v1/projects/{project_id}/sync` — submit batched local operations and receive accepted revisions/conflicts.
- `POST /v1/projects/{project_id}/files/upload-url`
- `GET /v1/projects/{project_id}/files/{file_id}/download-url`

The backend must validate every payload, enforce ownership, cap request and upload sizes, rate-limit abusive clients and use TLS.

## Rollout plan
- **Cloud 0**: choose provider, verify current free-tier limits, configure a private test project and security rules.
- **Cloud 1**: authentication and project CRUD; no file sync yet.
- **Cloud 2**: task, memory and handover-history sync with revision-based conflicts.
- **Cloud 3**: private file storage and signed URLs.
- **Cloud 4**: multi-user sharing, roles, audit events and recovery tooling.

## Acceptance tests before enabling sync
- User A cannot read, update or delete User B's project by changing a project ID.
- Unauthenticated requests cannot access private records or files.
- Service credentials never appear in browser bundles, source maps, logs or Git history.
- Offline edits survive reload and are synchronized exactly once after reconnect.
- Concurrent edits trigger a visible conflict instead of silent data loss.
- Backup export/import works before and after sync, including attachments within configured limits.

Until these tests pass, the feature must be labeled **not enabled**.