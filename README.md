# Quizzard

Quizzard is an online quiz and exam platform: teachers build timed assessments, students attempt each quiz once, and Django grades saved answers and produces analytics. It includes the course optional features: email verification, charts, polling notifications, image uploads, CSV question import, an external Gemini question generator, and heuristic recommendations. Payments are outside scope.

**Repository:** https://github.com/AzmeerMuhammad/Quizzard

## Team

- Member 1: Muhammad Azmeer Farhan
- Member 2: Moadil Rehman

## Stack

| Layer | Technology |
| --- | --- |
| Client | React 18, Vite, React Router, hand-written CSS3 |
| API integration | Native Fetch API, DRF tokens |
| Charts and interaction | Recharts, Lucide React, canvas-confetti |
| Server | Python, Django 5, Django REST Framework |
| Database | SQLite (`backend/db.sqlite3`) |
| Version control | Git and GitHub |

## Run locally

Use Python 3.11+ and Node 22.12+ (or Node 20.19+). Open two terminals.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_demo_data
python manage.py runserver 127.0.0.1:8000
```

On Windows activate with `.venv\Scripts\Activate.ps1`. SQLite is configured in every environment; no database URL or database service is required. Changing the engine does **not** copy data from a previously hosted database. This checkout uses a newly migrated, seeded local database. Existing hosted records would require a separate export/import.

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173. Real API mode is the default (`VITE_USE_MOCK=false`). For an offline demo, set `VITE_USE_MOCK=true` and restart Vite; mock data lives in this browser's localStorage and is separate from SQLite. Mock authentication and grading are demonstrative only; security enforcement belongs to Django.

Verified demo accounts all use **`password123`**:

| Role | Email |
| --- | --- |
| Teacher | maya@quizzard.edu |
| Teacher | omar@quizzard.edu |
| Student | aisha@student.edu |
| Student | liam@student.edu |
| Student | sofia@student.edu |

The seed command is idempotent and creates four quizzes with questions and example results. It resets demo passwords. For administration run `python manage.py createsuperuser` and open http://127.0.0.1:8000/admin/.

New registrations require email verification. By default the **backend terminal prints the verification email and link**; open that link, then log in. Signed links expire after 24 hours. Resends have a 60-second cooldown. SMTP can be configured through `backend/.env` without code changes; follow the [real email delivery setup and diagnostic commands](backend/README.md#make-verification-email-reach-real-users). `python manage.py check_email` explains the current mode; add `--to your-own-email@example.com` to send a diagnostic message.

AI generation is optional. Set a server-only `GEMINI_API_KEY` and a supported `GEMINI_MODEL`, then restart Django. Without a key, `/api/features/` disables the generation button. The implementation calls Google's [generateContent REST API](https://ai.google.dev/api/generate-content); check [current model availability](https://ai.google.dev/gemini-api/docs/models) before choosing a model. Generated questions remain editable drafts until the teacher selects and saves them.

## Validate

```bash
cd backend
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test
# File-backed SQLite tests include concurrent requests across separate connections:
python manage.py test --settings=config.settings_test --noinput
python manage.py close_expired_attempts
```

```bash
cd frontend
npm run lint
npm run test
npm run build
```

See [VALIDATION.md](VALIDATION.md) for verified coverage and the outstanding manual checks. File-backed tests use `backend/test_db.sqlite3`; set `QUIZZARD_TEST_DB` to a disposable path when needed. The default in-memory test suite skips the file-lock concurrency test.

## Screenshots

Capture real output using the exact filenames in [screenshots/README.md](screenshots/README.md). Image slots below become visible once those captures are added. Screenshots and team names are intentionally left for the submitting students.

| Screen | Capture |
| --- | --- |
| Login | ![Login](screenshots/login.png) |
| Registration | ![Register](screenshots/register.png) |
| Inbox | ![Check inbox](screenshots/check-inbox.png) |
| Verification | ![Verified email](screenshots/verified.png) |
| Student home | ![Student dashboard](screenshots/student-dashboard.png) |
| Catalog | ![Browse quizzes](screenshots/browse-quizzes.png) |
| Attempt | ![Taking quiz](screenshots/take-quiz.png) |
| Review | ![Result](screenshots/result.png) |
| Teacher home | ![Teacher dashboard](screenshots/teacher-dashboard.png) |
| Editor | ![Quiz builder](screenshots/quiz-builder.png) |
| AI drafts | ![AI modal](screenshots/ai-modal.png) |
| CSV preview | ![CSV import](screenshots/csv-import.png) |
| Analytics | ![Analytics](screenshots/analytics.png) |
| Notifications | ![Notification panel](screenshots/notification-panel.png) |
| Profile | ![Profile](screenshots/profile.png) |

## Viva notes

### Architecture

```mermaid
flowchart LR
    React[React pages and hooks] --> Services[API service functions]
    Services --> Fetch[Fetch wrapper and DRF token]
    Services --> Mock[Optional localStorage demo]
    Fetch --> API[Django REST Framework]
    API --> ORM[Django ORM]
    ORM --> SQLite[(SQLite)]
    API --> Media[Validated local media]
    API --> Email[Console email or SMTP]
    API --> Gemini[Gemini REST API]
```

### Entity relationships

```mermaid
erDiagram
    User ||--o{ Quiz : creates
    User ||--o{ Attempt : takes
    User ||--o{ Notification : receives
    Quiz ||--o{ Question : contains
    Question ||--o{ Option : offers
    Quiz ||--o{ Attempt : receives
    Attempt ||--o{ Answer : records
    Question ||--o{ Answer : answered
    Option o|--o{ Answer : selected
```

- **Timer:** Django records `started_at` and `deadline = min(start + duration, closes_at)`. The client uses the absolute deadline plus server clock offset. Save/submit permits a five-second network grace window. After that, lazy expiry or `close_expired_attempts` grades already saved answers; no late answer can be saved. Refresh reloads the same attempt, answers and deadline.
- **One attempt:** both the start endpoint and the unique `(student, quiz)` database constraint prevent duplicates. An active attempt resumes; a completed attempt returns HTTP 409.
- **SQLite concurrency:** `select_for_update()` is not a SQLite lock. Atomic writer transactions use `IMMEDIATE` mode and a 20-second busy timeout. A conditional update from `in_progress` claims submission; only its winning request grades and creates notifications. Losing submissions return the stored result. Autosave is in the same serialized transaction scheme. File-backed tests send concurrent start/save/submit requests through separate connections.
- **Grading:** the backend checks saved option ownership and correctness, totals marks and stores the result. Student instruction payloads omit questions entirely; active question/option serializers omit correctness. Results are available only after closing. Teacher queries and uploads enforce quiz ownership; students and teachers have separate permissions and routes. After attempts, only quiz title, description and cover can change; question edits would invalidate historical grading.
- **Verification:** Django signs a user ID with the `email-verify` salt and validates it with a 24-hour maximum age. Registration issues no auth token, unverified login returns 403, and resend responses do not disclose account existence.
- **Notifications:** a bell polls every 15 seconds, pauses when hidden and refreshes on visibility. Publish notifies students, submit notifies the teacher, and expiry also notifies the student once. Queries expose only the most recent 200 records owned by the caller. Short polling keeps the course stack simple; WebSockets/SSE could be future improvements.
- **Uploads:** Pillow checks genuine JPEG/PNG/WebP images up to 2 MB, names use UUIDs, and permissions restrict changes. Replaced/deleted files are cleaned up after successful transactions. Cover changes remain allowed after attempts; question images do not. CSV import checks every row, permits up to 200 rows/1 MB, supports UTF-8 BOM/CRLF and uses an atomic transaction: invalid input saves nothing. The editor previews CSV locally before adding questions; the dedicated multipart import endpoint provides the same server-side validation.
- **AI honesty:** recommendations use deterministic rules over subject averages, novelty and recency; there is no trained ML model. Difficulty labels use historical aggregate percentages and require three completed attempts. Question generation calls an external LLM, strictly validates its JSON, times out after 20 seconds and limits each teacher to ten requests/hour. The key stays on Django. Mock AI returns explicitly labeled sample drafts.

Important implementation files: [settings](backend/config/settings.py), [attempt services](backend/attempts/services.py), [quiz serializers](backend/quizzes/serializers.py), [upload validation](backend/core/validators.py), [recommendations and AI](backend/ai_features/views.py), [Fetch client](frontend/src/api/client.js), and [countdown hook](frontend/src/hooks/useCountdown.js).
