# Quizzard requirement audit and validation

Validated on 2026-12-08 against the supplied `Quizzard.md`. This is remediation of an existing repository, so the original frontend-first implementation history cannot be reconstructed; the current work is grouped into backend, frontend/integration and documentation commits.

## Automated evidence

- Django system check: passes.
- Migration consistency check: no pending model changes; clean SQLite migrations installed.
- File-backed SQLite suite: **18 tests pass**, including simultaneous start, autosave and submit on separate connections, one database attempt/answer, idempotent results and one submission notification.
- Frontend lint and production build: pass.
- Frontend adapter/mock and page-render suite: **39 checks pass** (18 page render smoke checks plus 21 API/mock assertions).
- Live local HTTP integration: **28 HTTP/CORS checks pass**, plus assertions for simultaneous start/submit, register → verify → login, image URLs and multipart uploads, CSV import, notifications, saved-answer restore, grading, one-attempt enforcement, lazy expiry, recommendations, analytics and role denial. Temporary validation accounts/quizzes were cleaned up.
- Dependency audit after updating React Router: zero reported vulnerabilities.
- Static inspection: runtime source contains no prohibited CSS frameworks/preprocessors, Axios, external database configuration, payment code, or UI gradients.

## Requirements implemented

| Brief area | Implementation and evidence |
| --- | --- |
| Authentication and roles | Token auth, verified registration, role guards, owner checks; backend tests and live HTTP flow |
| Server timer | Absolute deadline, server clock offset, 5-second grace, saved-answer-only expiry; attempt tests and live expiry |
| Re-attempt prevention | Unique database constraint and application check; concurrent SQLite and HTTP tests |
| Teacher CRUD | Nested quiz/question/options validation, reorder UI, publication validation, owner isolation, historical edit locks |
| Student flows | Catalog search/filter/sort, instructions, resume, answer queue, palette/flags, submit, result review/history |
| Analytics | ORM aggregate totals, score distribution, question difficulty and sortable results; numeric assertions and charts |
| Email verification | Signed 24-hour token, generic resend, database cooldown, unverified login blocked; expiry/tamper/cooldown tests |
| Notifications | Publish/submit/expiry events, owned read endpoints, bell/panel/page, 15-second visibility-aware polling |
| Uploads | Genuine image validation, UUID filenames, 2 MB limit, ownership, replacement/deletion cleanup, avatar/cover/question UI |
| CSV | BOM/CRLF/quoted-field parsing, preview and errors, 200-row/1 MB bounds, atomic import with rollback tests |
| AI generation | Server-only Gemini request, configurable model, 20-second timeout, strict draft serializer, ten/hour throttle, hidden without key |
| Recommendations | Rule-based weak-subject/novelty/recency ranking, open/unattempted filter, focus-area chart, aggregate difficulty thresholds |
| Stack and styling | React 18, Router, Fetch, hand-written mobile-first CSS, Django/DRF, SQLite only |
| Submission docs | Setup, verified demo credentials, env examples, architecture/ER diagrams, viva notes, screenshot checklist, team placeholders |

## Remaining manual/external validation

These are deliberately **not** claimed as completed:

- Real browser interaction and visual checks at **360, 768, 1024 and 1440 px**. The browser tool returned “The browser access host is unavailable.” Page-render tests cannot verify layout, keyboard interaction, focus trapping, polling visibility transitions or animations in a browser.
- Live Gemini generation needs the student's server-side API key and an available model. Success, malformed response, missing key, roles and throttling are covered with mocked HTTP calls; no live paid call was made.
- Real SMTP delivery needs SMTP configuration. Console email and verification behavior are tested; the live integration used signed verification tokens generated for its disposable accounts.
- Add the requested real screenshots and replace the two team-name placeholders before submission. The brief explicitly reserves screenshot capture for the student.
- Previous hosted database records have **not** been imported. The app now exclusively uses its local seeded SQLite database.

## Repeatable checks

```bash
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test --settings=config.test_settings --noinput
```

```bash
cd frontend
npm run lint
npm run test
npm run build
npm audit
```

The production build may report a chart vendor chunk above Vite's recommended size; it builds successfully. No deployment was requested or performed. Local media and SQLite data are ignored by Git.
