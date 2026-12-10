# Quizzard requirement audit and validation

Validated on **2026-12-10** against `Quizzard.md`, with the user's current minimalist design request taking precedence over the brief's earlier chunky borders, offset shadows and colorful panels. This is maintenance of the completed project; no original build phases or Git history were recreated.

## Current automated evidence

| Check | Result |
| --- | --- |
| Django system checks | Pass |
| Migration consistency | No pending model changes |
| File-backed SQLite tests | **27 tests pass**, including concurrent start/save/submit, grading, timer expiry, role/owner permissions and optional features |
| Email regressions | Both roles register, use the token from the captured email, verify and log in; failed SMTP/timeout/zero-message sends preserve the account and release cooldown; malformed tokens return 400; configuration diagnostics tested |
| Frontend | Lint, **50 adapter/mock/render checks**, and production build pass |
| Frontend regressions | All 18 pages render; card padding precedence and all five quiz status action routes checked; recommendation reason belongs inside an intrinsic-height card |
| Running local app | **28 HTTP smoke checks pass**: demo login for both roles, own profile, notifications, catalog, recommendations, statistics, teacher analytics, role denial, anonymous denial, CORS and SPA fallback routes |
| Styling inspection | No CSS gradients or prohibited framework imports; Fetch stays inside the shared API client |
| Palette contrast | Primary button 7.81:1, body text 13.32:1, secondary text 5.14:1, error badge 5.33:1 (the checked pairs exceed WCAG AA for normal text) |
| Git patch hygiene | No whitespace errors; no credentials added |

The HTTP smoke run used existing demo accounts and did not create/change quizzes or attempts. The production build still reports Vite's advisory about the existing 538 kB Recharts vendor chunk; it builds successfully.

## Corrections made

- Recommendation cards previously combined a separate reason paragraph with a card at `height: 100%`, extending the card below its column. Reasons now live inside the card, with flexible columns and intrinsic card height.
- `Card` previously emitted competing default/caller padding classes; the CSS source order could defeat `p-0` or `p-3`. Explicit caller padding now wins.
- Added the missing equal-width `col-xl` layout for the five analytics summaries. Aligned dashboard stat labels, wrapped action rows and long subjects, and made desktop result tables horizontally scroll when needed.
- Simplified the visual system: natural off-white `#f8f7f3`, white surfaces, solid green actions, muted semantic badges, fine borders and consistent typography. Removed offset shadows, decorative card rotations/lifts, and duplicate sidebar navigation from workspace pages. Mobile tabs remain available.
- The quiz toolbar now uses the actual responsive header height. Page entrance transforms were removed, so fixed dialogs are not positioned inside transformed page containers.
- Registration now reports whether mail was accepted, failed or printed to the console. SMTP failure no longer crashes registration after saving the account. Failed sends release their cooldown, and existing accounts can recover through resend. Unverified users still cannot log in; generic resend responses preserve account privacy.
- Added SSL support, a bounded SMTP timeout, and `manage.py check_email` with an opt-in `--to` delivery test. Verification links normalize the configured frontend URL. Inbox/verification pages show sending, cooldown, missing-token, delivery-failure and success states clearly.

## Brief coverage

| Brief area | Current evidence |
| --- | --- |
| Auth, roles, protected routing | Backend permission tests, frontend route structure, live login and role denial |
| Teacher CRUD and validation | Nested quiz/question serializers and existing CRUD/owner/historical-lock tests |
| One attempt, server timer, grading | Database unique constraint, transactional services, file-backed concurrency and timer tests |
| Student catalog, resume, review/history | Mock adapter workflow checks, page renders, existing attempt tests and live read endpoints |
| Analytics | Numeric backend tests, chart components and live teacher endpoints |
| Email verification | Signed 24-hour links, idempotent verify, cooldown/expiry/tampering and delivery-recovery tests |
| Notifications | Publication/submission/expiry tests, owner isolation, short polling, live list/count |
| Image uploads and CSV | Existing real-image/size/ownership/cleanup and atomic CSV validation tests |
| AI and recommendations | Mocked Gemini responses/errors/throttle; rule-based recommendation and difficulty tests; live recommendation endpoint |
| Stack | React 18, Router, native Fetch, hand-written CSS, Django/DRF and SQLite retained |
| Submission materials | Existing READMEs, ER/architecture notes and screenshot checklist retained; SMTP instructions expanded |

## External checks that remain

- **Browser rendering at 360, 768, 1024 and 1440 px is unverified.** The CUA browser tool returned “The browser access host is unavailable.” Source fixes and render tests cannot establish actual visual appearance, lack of every possible overlap, keyboard interaction, focus behavior or mobile scrolling. No screenshots were fabricated.
- **Real inbox delivery is unverified.** `manage.py check_email` confirms the current setup is console mode with a local frontend URL. Configure SMTP credentials, an authorized sender and the public frontend URL, restart Django, and send a diagnostic message. Instructions: [backend email setup](backend/README.md#make-verification-email-reach-real-users).
- Live Gemini generation still requires a configured server key and an available model. Automated tests mock its HTTP responses; no live paid call was made.
- Team names and the requested submission screenshots remain the student's placeholders. No public deployment or Git push was performed.

## Repeatable checks

```bash
cd backend
.venv/bin/python manage.py check
.venv/bin/python manage.py makemigrations --check --dry-run
.venv/bin/python manage.py test --settings=config.test_settings --noinput
.venv/bin/python manage.py check_email
```

The file-backed test database defaults to `/tmp/quizzard-test.sqlite3`; `QUIZZARD_TEST_DB` can select another disposable path. Tests use captured email, not real recipients.

```bash
cd frontend
npm run lint
npm run test
npm run build
```

For a real email test after configuring `.env`, run `python manage.py check_email --to your-own-email@example.com` from an activated backend environment. Provider acceptance still requires checking the actual inbox/spam folder and provider delivery logs.
