# Four AI Account Setup on One Android Phone

This feature organizes four AI chat sessions in one Manager. It does **not** sign in to provider accounts, change account sessions, read chats, or bypass usage limits.

## How the four slots work

The default slots are:
1. Claude Account 1 — Planner
2. Claude Account 2 — Developer
3. Claude Account 3 — Reviewer
4. Claude Account 4 — Finisher

You can change each provider, display name, role, HTTPS chat URL and a label showing which browser/app you normally use for that account.

## Important Android session rule

A chat link does not identify which account is signed in. It opens in the browser/app context Android chooses, and that context uses its existing login session. The saved “Sign-in context” label is only a reminder; it cannot force Android to open a specific app or select a specific account.

To keep four accounts signed in at once, use four separate supported login contexts, for example:
- Claude mobile app (if it supports the account you intend to use)
- Chrome
- Brave
- Firefox or another browser

The exact choices depend on what is installed and supports the provider. Sign in to one account separately in each chosen app/browser. Do not assume Chrome's normal tab and another Chrome tab have separate sessions: they normally share the same browser cookies. Incognito/private sessions may not preserve sign-in after they close.

## Configure the slots

1. Open Ultra AI Team Manager.
2. Open **AI Workers**.
3. Tap **Set up next account**.
4. Give the slot a clear label, such as “Claude Account 1”.
5. Select the provider and role.
6. Paste a normal HTTPS chat URL (or the provider's new-chat URL) for the account.
7. Choose the sign-in context label that tells you where you logged in.
8. Save the slot.
9. Repeat for each of the four slots.

A “Chat link saved” status only means the URL passed HTTPS validation. It does not verify that you are signed in or that the URL opens the intended account. Test each slot manually. If an account opens incorrectly, switch to the correct app/browser where that account is already signed in, or update the saved link/context.

## Handover between accounts

1. Create a task and assign it to the worker that should do the next part.
2. Press the handover arrow on the task.
3. Select only the project memory notes that the next worker needs.
4. Copy the generated prompt.
5. Open the receiving worker's chat and paste the prompt.
6. Attach the actual project files manually when needed. The Manager lists file names but does not send their bytes to the AI.
7. Paste the AI's returned summary into Handover History using **Save AI response**.

This creates a manual sequential handover. It does not run the four chats in parallel.

## Safe-use notes

- Do not store provider passwords or one-time codes in the Manager.
- Avoid pasting URLs containing access tokens or other secret query parameters.
- A provider chat link can identify a private conversation. Treat it as private.
- The Manager does not automate login, read private conversation history, switch accounts or bypass provider limits.
- Account and chat links can be included in your private cloud workspace when you enable Supabase sync. Keep your Supabase project private and do not share your Manager account.
