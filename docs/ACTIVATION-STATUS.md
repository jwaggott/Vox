# Vox technical activation status

## Completed

- GitHub source and meaningful milestone commits are connected to `jwaggott/Vox` on `main`.
- GitHub checks run syntax, curriculum, reward, sync and real-Postgres database tests, then build the app.
- GitHub Pages is enabled. Deployment run 51168471196 succeeded, and https://jwaggott.github.io/Vox/ serves curriculum bytes matching commit 6e326d2. Future main pushes deploy automatically.
- A Supabase project named Vox is created in **Jwaggott.org**, in **ca-central-1**, at the quoted **$0/month** project price. Free-tier usage limits still apply; no paid resources were enabled.
- Project reference: `wwewewqbiyhfiikdhqey`. Its API URL and migration version are recorded in `supabase/project.json`; no credentials are stored there.
- Migration `20261222203942_vox_private_account_progress` is applied to the hosted database. The repository filename matches the recorded remote migration version.
- `public.vox_progress` has row-level security and an owner-only SELECT policy. Direct browser writes are denied.
- The public save entry point is unprivileged. Its private helper checks the authenticated owner and server revision before changing that owner's row.
- Live API checks confirmed that anonymous reads and anonymous save calls are denied. Hosted security and performance advisors returned no findings.
- Browser integration tests exercise the real Supabase SDK with simulated provider responses. Those tests cover private account caches, explicit guest import/fresh choices, cross-device continuation, offline reload/retry, stale-device conflicts, login failures, confirmation/reset messaging and sign-out.
- The original learning path, games, backup, keyboard, mobile and guest-save regressions pass.

## Intentionally inactive

`account-config.json` remains blank, so the current guest preview does not pretend public accounts are usable yet. Live service settings show email sign-up enabled and email confirmation required; confirmation and recovery delivery have not been verified.

The owner said they will grant or complete the remaining setup later. No further access is being requested as part of this code milestone.

Remaining activation work:

1. Permanent hosting is complete at https://jwaggott.github.io/Vox/.
2. Set Supabase's Site URL and redirect allowlist to that verified address.
3. Configure and verify production email delivery for account confirmations and password resets. Supabase's development mail service is not a general public email service.
4. Put the project's HTTPS URL and modern publishable key into runtime configuration. Never use a secret or service-role key in the frontend.
5. Verify live sign-up, email confirmation, password recovery and two-account isolation on separate devices. The simulated provider tests do not substitute for that check.

## Queued work

- Permanent URL is published at https://jwaggott.github.io/Vox/.
- The approved Echo design is published. Further visual changes follow owner review.
- Strengthen and review the language content and curriculum before school use.
- [Classroom mode](https://github.com/jwaggott/Vox/issues/2), after the core learning experience and layout are strong. Classroom competition requires server-validated learning events and fair scoring; current personal XP is not a trusted leaderboard score.
