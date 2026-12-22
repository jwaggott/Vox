# Vox accounts: deployment and verification

The app uses Supabase Auth for email/password accounts and a Supabase PostgreSQL table for private progress. No passwords or server credentials are handled by the Vox development server or stored in this repository. Guest learning works without a configured account service.

The free Vox project has now been created in Jwaggott.org, and its migration has been applied and verified. See [activation status](ACTIVATION-STATUS.md) for what is complete and what remains intentionally inactive.

## Activation

1. Connect the Supabase integration so the app owner can select or create the intended project. Choose a free project if available and do not approve paid resources unless intended.
2. Apply `supabase/migrations/20261222203942_vox_private_account_progress.sql` to that project. This creates only the Vox progress table, its read policy and its revision-checked write function.
3. Set `account-config.json` to the project's HTTPS URL and **publishable** key (`sb_publishable_…`). These values are public browser configuration. Never use a secret or service-role key. Keep configuration blank until this project and migration are ready.
4. Set the Supabase Auth Site URL and redirect allowlist to the actual deployed Vox URL. Add the exact development/preview origin only when needed. Enable email confirmation and set the minimum password length to at least 10 characters.
5. Configure working production email delivery for confirmation and password resets. Supabase's built-in development email service has recipient restrictions and limits; it is not a general production SMTP service. Verify delivery to a second person's email before declaring public sign-ups ready.
6. In GitHub **Settings → Pages → Build and deployment → Source**, select **GitHub Actions** once. The connection used in this workspace can push code but cannot enable Pages (GitHub returns HTTP 403). Run the **Publish Vox** workflow after enabling it. Future pushes to `main` build and publish automatically.
7. Verify the deployed address and account configuration before sharing it. Phone and desktop must use the same deployed origin; a local `127.0.0.1` preview is not a multi-device address.

Do not describe accounts as live until these steps and live verification are complete. The existing guest preview intentionally says accounts are unavailable when configuration is blank. The visual redesign is separate and awaits the owner's approval.

## Save and account boundaries

- Supabase owns authentication, session refresh, confirmation and password recovery. Browser session storage is managed by the established SDK, bundled locally during the build.
- Guest progress keeps its original `vox-progress-v1` key.
- Signed-in browser caches use a separate key per account. A new account explicitly chooses whether to import guest progress; nothing uploads automatically from a shared guest browser.
- Sign-out returns to the unchanged guest copy. It does not write one person's progress into the guest save or into another account.
- Only the authenticated account can read its row. Anonymous users cannot read the table or call the save function. The public function runs with the caller’s permissions and delegates to a helper in the non-exposed `vox_private` schema. The helper takes no user ID and checks the authenticated identity supplied by Supabase before any write.
- Saves compare the server revision atomically. An old phone/computer gets a conflict instead of overwriting newer work. The local copy remains downloadable; the learner can explicitly load the cloud copy.
- Offline account saves stay local and pending. Reconnection or Retry sync uploads them if the server revision still matches. A conflicting revision pauses synchronization for an explicit choice. There is no retry loop.
- Account progress is personal learning data, not a trusted competitive score or leaderboard. The JSON payload is limited to 512 KiB.

## Automated verification

`npm test` includes real PostgreSQL behavior through PGlite: row policies, anonymous denial, owner-only reads, forbidden direct writes, RPC ownership, stale revisions and invalid/oversized payloads. Unit tests cover serialized saves, offline retries and account-switch races.

With `npm start` running:

```sh
python tests/browser.py
python tests/edge_browser.py
python tests/quickfire_date.py
python tests/accounts_browser.py
```

`accounts_browser.py` uses the real Supabase browser SDK against simulated provider responses. It exercises login, private per-account caches, guest import choices, cross-device continuation, stale-device conflict recovery, offline reload/retry and sign-out. It is not a live email or provider-configuration test.

## Live acceptance check

Use two real test accounts and two separate browser profiles/devices on the deployed URL:

1. Confirm both emails, sign in and complete different lessons.
2. Sign into account A from the other device; verify its lesson and streak. Account B must still have only its own progress.
3. Leave the first device open, save a change on the second, then try saving stale work on the first. Verify conflict recovery and the downloadable local copy.
4. Disconnect, make progress, reload, reconnect and retry. Verify the pending data survives and uploads without overwriting a newer cloud revision.
5. Sign out on a shared browser and verify its guest progress is unchanged. Sign in as the other person and verify the previous account's course is not shown.
6. Send and complete a password reset. Verify that recovery updates the password and preserves the existing course.

The owner must confirm the hosted project and email delivery before this acceptance check can be completed.
