# Supabase Account and Cloud Sync Setup

This release adds the account and sync client, but each owner must create and configure their own Supabase project. No database credentials are bundled with the public GitHub Pages app.

## What this enables

- Email/password sign-up, sign-in, sign-out and password reset.
- One private cloud workspace per signed-in user.
- Revision-checked manual sync to prevent a stale phone from silently overwriting newer cloud data.
- Project, task, memory, worker and handover-history sync.

Local file attachment bytes are deliberately excluded from cloud sync in this release. They remain in the browser on the device where they were added. Attach the real files manually in the receiving AI chat.

## Step 1 — Create a Supabase project

1. Open https://supabase.com/dashboard and create an account/project.
2. Choose the Free plan for initial testing if suitable.
3. Save the database password somewhere private; it is not used in the browser app.
4. Wait for the project to finish provisioning.

Free-plan projects can pause after a week of low activity. The Free tier is suitable for testing, not a guarantee of production uptime. Check current quotas and billing before relying on it for important work.

## Step 2 — Create the database table and security rules

1. Open the Supabase project.
2. Open SQL Editor and create a new query.
3. Copy the complete SQL from supabase/migrations/202612180001_user_workspaces.sql in this repository.
4. Run it.
5. Confirm the query completed successfully.

The migration creates public.user_workspaces, enables Row Level Security (RLS), and creates policies restricting all rows to the authenticated user's own UUID. It also creates the sync_my_workspace RPC, which uses a revision check. It does not grant anonymous access or delete permission.

## Step 3 — Add the app URL to Auth redirects

In Supabase, open Authentication → URL Configuration:
- Site URL: https://shikharkashyap108-dev.github.io/Ultra-AI-Team-Manager/
- Add the same URL to the allowed redirect URLs.

Email/password provider should be enabled. Keep email confirmation enabled for normal use.

## Step 4 — Copy only safe client values

Open Project Settings → API (or the API Keys page in the current dashboard):
- Copy the Project URL.
- Copy the Publishable key (new format starts with sb_publishable_). A legacy anon key is also a client key when paired with RLS.
- Never copy service_role, sb_secret_, a database password or any secret into the app.

The publishable key identifies the project; RLS is what protects the rows. A service-role/secret key bypasses RLS and must never be put in frontend code, local browser storage, GitHub Pages or a prompt.

## Step 5 — Connect from the mobile app

1. Open https://shikharkashyap108-dev.github.io/Ultra-AI-Team-Manager/
2. Tap the gear icon in the top bar (Account & backup).
3. Paste the Project URL and publishable key; save the connection.
4. Enter your email and choose a password of at least 8 characters.
5. Tap Create account and confirm the email if Supabase asks.
6. Return to the app and sign in.

The project URL and publishable key are stored locally in that browser so the app can connect again. They are public client configuration, not private server secrets.

## Step 6 — First cloud sync

- If this account has no cloud workspace yet, tap Sync now to upload this device's structured workspace.
- If a cloud workspace already exists, the app will stop and ask you to choose Restore cloud to this device or Upload this device to cloud.
- Restore replaces this device's structured projects/tasks/memory/history with cloud data. Export a JSON backup first.
- Upload replaces the cloud workspace with the data on this device after an explicit confirmation.
- Later, tap Sync now. A revision mismatch stops the write and shows a conflict instead of overwriting silently.

## Step 7 — Use a second phone

On the second device, enter the same Project URL and publishable key, sign in with the same app account, and choose Restore cloud to this device on the first sync. After that, use Sync now to push or pull changes. In this version, sync is manual; it is not background realtime sync.

## Troubleshooting

- Invalid API key: make sure the key is a publishable/anon key, not service-role/secret.
- Email not confirmed: open the verification email and use the configured redirect URL.
- Missing table/function: rerun the SQL migration in the correct Supabase project.
- Permission denied: do not disable RLS. Confirm the migration ran and that the user is signed in.
- No sync button response: confirm internet access; Cloud Sync requires the Supabase JS SDK to load from the CDN.
- Different phone has no files: expected for this release; attachment-byte sync is not implemented.

## Security model and limitations

- Supabase Auth manages account passwords; this app never stores the user's email password.
- The browser stores only the Supabase URL, publishable key and Auth SDK session.
- All workspace rows are scoped by auth.uid() via RLS.
- The sync RPC runs as the caller (SECURITY INVOKER) and rejects stale revisions.
- Attachments are local-only. Private object storage and signed upload/download URLs are a later phase.
- Claude/Anthropic API keys are not entered in this UI. Provider secrets must be held by a trusted backend/Edge Function; browser code cannot safely hide them.
