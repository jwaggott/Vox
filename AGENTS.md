# Vox development

Vox is an independent, free introductory language-learning app. Keep the mascot and product distinct from other language apps. Never describe the starter collection as a complete course or a fluency assessment.

Preserve browser-local progress. When changing saves, maintain backward compatibility or provide migration. Completing a lesson or game round is required for a streak; the daily five-correct-answer challenge awards its bonus only once per local date. A changed save from another tab must not be overwritten silently.

Run `npm run check`, `npm test`, and `npm run build` for changes. Use the documented browser flows for interactions, persistence and layout changes. Do not require paid APIs, invent native-speaker audio, or silently add tracking.

Use meaningful milestone commits. The owner has requested author and committer `jwaggott <362047830+jwaggott@users.noreply.github.com>`. Include AI assistance in implementation commit bodies and keep README attribution accurate.

Accounts use Supabase Auth and a row-protected database, not simulated local accounts. Keep public configuration blank until the intended project, migration, email delivery and redirect URLs are configured. Do not claim live sign-up based only on simulated provider tests. Guest progress must remain separate from each signed-in account; never upload it without an explicit learner choice. Preserve offline changes and reject stale cloud revisions instead of silently replacing newer progress.

The owner requested technical account/sync and GitHub work first. Obtain their explicit approval before applying a visual redesign; necessary account controls should use the existing visual style.
