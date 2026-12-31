# Vox

A free, original language-learning prototype with Echo the gecko. English, Spanish and French work in all six learning directions.

## Included

- A 26-lesson starter path per language direction, with word previews, translation choices and typed recall.
- Chapter checks: 12 mixed recognition and written-recall questions after completing a chapter, with a 10/12 pass threshold, separate skill scores and missed-expression review.
- Verb lessons: present-tense tables and saved practice rounds with targeted retries in English, Spanish and French.
- Mistake review: expressions missed in lessons and games return for short practice, clearing after a correct written answer. Review does not unlock lessons or award round XP.
- Listening practice: hear an expression, choose its meaning, or open the transcript when audio is unavailable.
- Word pairs: five translation matches without a timer.
- Sentence studio: three word-order puzzles with explanations.
- Quickfire: a 45-second vocabulary round; three correct answers completes the round.
- A daily five-answer challenge, XP, current and longest streaks, and seven-day activity.
- Guest progress stored in this browser, with optional managed accounts and cross-device sync once Supabase is connected. Course directions have separate lesson completion; daily activity is shared.
- Optional pronunciation through the browser's available text-to-speech voices.
- Responsive layouts, keyboard-accessible controls and reduced-motion support.

No paid dependencies, hearts, ads, external lesson API or account requirement. Instructions are currently in English. The curriculum contains 78 introductory words and expressions and 12 sentence examples, not a complete course or a fluency assessment. It needs review by qualified teachers before expanding. Vocabulary examples include masculine forms and polite French expressions; regional alternatives are not exhaustive. Beginner lessons and review tolerate missing accents and show a specific spelling correction. Written chapter and placement checks require correct accents; punctuation and case remain forgiving. Accepted taught alternatives keep their credit. Written exercises and conjugation practice offer an optional accent-character picker that supports keyboard activation and caret selection.

## Run

Requires Node 22 or later (CI uses Node 24). Install the locked dependencies first.

```sh
npm ci
npm start
```

Open http://localhost:4180. Set `PORT` to choose another port.

```sh
npm run check
npm test
npm run build
```

`dist/` is a standalone static website that can be hosted under a subdirectory. The build contains only the app files. Guest learning needs no backend. When configured, accounts use Supabase Auth and its row-protected progress API. The server is for local development, not an authenticated production service.

## Progress rules

A lesson needs five correct answers out of six to open the next lesson. Passing a new lesson earns 20 XP plus 10 for a perfect round; replay earns 5 XP. Word pairs and sentence rounds earn 10 XP. Quickfire earns 2 XP per correct answer, up to 20, if at least three are correct. Getting five answers right awards a separate 20 XP daily bonus once per local date. Correct answers remain useful toward the daily challenge even if a lesson is not passed. Passing a chapter check earns 20 XP once per chapter and language direction; replays can improve the recorded best score without another chapter bonus. These checks cover taught material and do not certify CEFR proficiency.

Streaks count completed lessons or game rounds on consecutive local calendar dates. Yesterday's streak is retained until today ends. A timed round reopened after its deadline counts on its original completion day, not the date of a later visit. There are no streak penalties or purchases. Progress is local, can be edited locally, and is not suitable for a competitive leaderboard. Validated backups let you move progress between browsers; optional account synchronization is implemented but requires a configured Supabase project and deployed app URL. If storage fails the app shows a warning. A second tab changing the save blocks stale writes and asks for a reload.

## Next development

Review lesson wording with native speakers, expand grammar and conversational units, add accessible listening exercises, and complete live account activation. No integration into other projects is part of this initial build.

## Attribution

Created for John Waggott. Original code, mascot artwork and starter lesson collection developed with AI assistance from Codex. Vox is an independent project and is not affiliated with Duolingo.

## Browser verification

With the local server running, install Python Playwright and Chromium, then run:

```sh
python tests/review_browser.py
python tests/retention_browser.py
python tests/verbs_browser.py
python tests/listening_browser.py
python tests/sentence_writing_browser.py
python tests/writing_browser.py
python tests/assessments_browser.py
python tests/placement_browser.py
python tests/browser.py
python tests/edge_browser.py
python tests/quickfire_date.py
python tests/accounts_browser.py
```

The scripts use `/usr/bin/chromium`. `VOX_URL` overrides the default local URL. Tests exercise every learning direction, lesson mastery, wrong-answer feedback, interrupted lessons, all game modes, Quickfire deadline persistence, daily bonus deduplication, local streaks, backup transfer and rejection, stale-tab protection, keyboard input, storage failure, and layouts from 320 to 1440 pixels.

## Accounts and GitHub deployment

Account sign-up, sign-in, email recovery and private cross-device progress are integrated using the locally bundled Supabase SDK. The free project and database migration are provisioned and verified. Runtime configuration is deliberately blank until email delivery, redirect URLs and a permanent app address are ready. See [account activation and verification](docs/ACCOUNTS.md). No live accounts or delivery are claimed by the simulated browser tests.

Source and meaningful commits are connected to `jwaggott/Vox`. GitHub checks install dependencies, run syntax and unit/database tests, and build a static artifact. The Publish Vox workflow deploys main-branch changes to https://jwaggott.github.io/Vox/. Published scripts and styles use content-based filenames to keep releases consistent.

### Spaced written review

Correct target-language writing schedules another retrieval after 1, 3, 7, 14 and then 30 days. Early repeats do not extend the interval. A mistake resets its schedule and takes priority over due words; written mistake review is required to clear that queue. Review rounds preserve the existing zero round-XP rule and never unlock lessons. Schedules are per language direction, survive backups and use local calendar dates. This is a lightweight practice schedule, not a validated proficiency measure.

Conjugation practice uses the main revision-protected progress document, including backups and configured account sync. Existing per-account, per-language practice is migrated when the learner opens Verbs. Migration retains the old local copy; resetting a practice round is stored explicitly so it does not return on the next visit.

Listening Studio is an untimed Sentence Studio variation. It uses device speech for a target-language sentence and asks learners to rebuild it from tiles. Transcript fallback, saved tile selections and replay are supported; no audio service or subscription is required.

### Chapter placement

The first unfinished chapter offers an optional 12-question written placement check. Eleven correct answers opens the next chapter; placement is recorded separately from completed lessons and earns no round XP. Checks proceed in chapter order, and lessons remain available for practice. This samples the app’s taught material and does not certify a CEFR level. Failed answers enter the normal mistake-review queue.

### Release checks

On the public repository, GitHub Actions runs the unit checks and the full Chromium learner journeys against the built static release, including placement, listening, spaced review, conjugations, backups and simulated account sync. Publishing waits for a successful Check Vox run on this repository’s main branch and checks out that exact tested commit. To rerun publication, run Check Vox manually on main. Browser checks use only the app and simulated account responses, with no paid API or real user account. Local browser scripts accept CHROMIUM_PATH when Chromium is installed elsewhere.

Production JavaScript and CSS are minified while readable source files stay in the repository and release. The generated release.json records the checked-out source commit, dirty-worktree status and published asset filenames/sizes, making deployed versions verifiable without adding technical details to the learner interface.

The account SDK is a separate dynamic chunk. With the public account configuration blank, guest startup does not fetch it. The static-build loading check verifies this boundary, the release manifest and a 150 KB main-script budget; the separate account tests still exercise the configured SDK path. This controls download size without claiming a measured improvement in real-user load time.

The built app resolves account configuration relative to its page, including GitHub Pages subdirectories. Opening Sign in while the account service starts shows a loading state, then refreshes the account screen when ready. Finishing initialization does not redraw a guest lesson that is already in progress. The delayed-start regression runs against a simulated account configuration; it does not prove live signup.

### Whole-sentence writing

Play > Sentence studio > Write without tiles practises the same taught sentences without a word bank. Drafts save as you type and transfer through the normal progress backup. Enter checks the sentence, Shift + Enter adds a line, and the optional accent picker inserts at the cursor without submitting. Two correct sentences out of three complete the round and earn the existing 10 XP game reward; this does not unlock course lessons. Reloading a result does not award it again.

The checker compares the taught sentence, with forgiving punctuation/case and specific accent feedback. It does not grade arbitrary paraphrases or claim to assess general writing proficiency. Existing tile and listening rounds remain compatible. The browser regression checks six directions, saved drafts, backup transfer, keyboard controls, replay and phone layouts; malformed draft/response fields are rejected on restore.

Completed lessons, chapter checks and review rounds now offer **Practise missed words** from their recorded answers. The targeted round practises up to three expressions and retains the rest in mistake review. Written recall clears a mistake; recognition alone does not. These rounds do not unlock lessons or award repeat round XP, and older saved results without answer records stay compatible. Browser regression: `VOX_URL=http://localhost:4180/ python tests/round_review_browser.py`.

Written answers in lessons, chapter checks, placement and mistake review save as bounded drafts while typing, including accent-button edits. Reloading preserves unsubmitted text without grading it or adding activity.

Sentence and listening practice now includes all 42 complete expressions from the later taught units, bringing the collection to 54 examples without changing earlier saved indices. On Play, a chapter focus narrows sentence, writing and listening rounds to current/earlier material; it does not unlock lessons or claim broader proficiency.
