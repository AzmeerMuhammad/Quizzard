# Quizzard Backend

Django 5 + Django REST Framework API powering Quizzard.

## Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

## Configuration

SQLite is the only database, stored in `db.sqlite3`. Run migrations before starting. No external database service is required. Default `DEBUG=True` serves uploaded media locally. Set a private `SECRET_KEY` in `.env` and configure allowed hosts/CORS origins there.

The default console email backend prints new users' verification links in this terminal; users must verify before login. SMTP settings and the optional server-only `GEMINI_API_KEY` / `GEMINI_MODEL` are documented in `.env.example`. Without a key the frontend hides generation. Recommendations remain available without any external service.

See the root README for demo credentials and viva notes. `seed_demo_data` creates verified demo users, quizzes, sample results and publication/submission notifications. For file-backed SQLite concurrency coverage run `python manage.py test --settings=config.settings_test --noinput`.

## Run, Migrate, Seed & Test

```bash
python manage.py check
python manage.py migrate
python manage.py seed_demo_data
python manage.py test
python manage.py runserver
```

Optional scheduled/manual expiry sweep:

```bash
python manage.py close_expired_attempts
```

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Quiz : "creates (teacher)"
    User ||--o{ Attempt : "takes (student)"
    Quiz ||--o{ Question : "contains"
    Question ||--o{ Option : "has"
    Quiz ||--o{ Attempt : "receives"
    Attempt ||--o{ Answer : "records"
    Question ||--o{ Answer : "answered by"
    Option ||--o{ Answer : "selected in"

    User {
        int id PK
        string email UK
        string name
        string role
    }
    Quiz {
        int id PK
        int teacher_id FK
        string title
        string subject
        int duration_minutes
        int pass_percentage
        datetime opens_at
        datetime closes_at
        bool is_published
    }
    Question {
        int id PK
        int quiz_id FK
        text text
        int marks
        int order
    }
    Option {
        int id PK
        int question_id FK
        string text
        bool is_correct
    }
    Attempt {
        int id PK
        int student_id FK
        int quiz_id FK
        datetime started_at
        datetime deadline
        datetime submitted_at
        int score
        int total_marks
        string status
        bool submitted_late
    }
    Answer {
        int id PK
        int attempt_id FK
        int question_id FK
        int selected_option_id FK
        bool is_correct
    }
```

## API Endpoints

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/register/` | Public | Register unverified user, send email, return `{ detail }` |
| POST | `/api/auth/login/` | Public | Verified login, return `{ token, user }` |
| POST | `/api/auth/logout/` | Auth | Revoke DRF token |
| GET | `/api/auth/me/` | Auth | Current user profile |
| GET / POST | `/api/teacher/quizzes/` | Teacher | List own quizzes / create quiz with nested questions & options |
| GET / PUT / DELETE | `/api/teacher/quizzes/<id>/` | Teacher (Owner) | Full quiz detail / update / delete |
| POST | `/api/teacher/quizzes/<id>/publish/` | Teacher (Owner) | Toggle publish status with validation |
| GET | `/api/teacher/quizzes/<id>/analytics/` | Teacher (Owner) | Aggregated stats, distribution, difficulty & student results |
| GET | `/api/quizzes/` | Student | List published quizzes with `?search=` & `?subject=` and student status |
| GET | `/api/quizzes/<id>/` | Student | Quiz instructions metadata (no questions/answers) |
| POST | `/api/quizzes/<id>/start/` | Student | Start or resume attempt (`409` on re-attempt) |
| GET | `/api/attempts/<id>/` | Student (Owner) | Resume attempt + saved answers + deadline |
| PUT | `/api/attempts/<id>/answers/` | Student (Owner) | Autosave an answer before deadline + 5s grace |
| POST | `/api/attempts/<id>/submit/` | Student (Owner) | Atomic idempotent submission & grading |
| GET | `/api/attempts/<id>/result/` | Student (Owner) | Score + per-question review after submission |
| GET | `/api/my/attempts/` | Student | Attempt history |
| GET | `/api/my/stats/` | Student | Quizzes taken, average %, best %, streak |


## Additional endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/auth/verify-email/` | Verify signed token (24h validity) |
| POST | `/api/auth/resend-verification/` | Generic response, 60-second cooldown |
| PATCH | `/api/auth/me/` | Change own display name |
| POST / DELETE | `/api/auth/avatar/` | Upload/remove own avatar |
| POST / DELETE | `/api/teacher/quizzes/<id>/cover/` | Owner cover upload/remove |
| POST / DELETE | `/api/teacher/questions/<id>/image/` | Owner image upload/remove before attempts |
| POST | `/api/teacher/quizzes/<id>/import-questions/` | Multipart `file`, atomic CSV import |
| GET | `/api/features/` | Public AI configuration flag |
| POST | `/api/teacher/ai/generate-questions/` | `{topic,difficulty,count}`, ten/hour/teacher |
| GET | `/api/my/recommendations/` | Student focus areas and unattempted open quizzes |
| GET | `/api/notifications/` | Own recent list, optional `?unread=true` |
| GET | `/api/notifications/unread-count/` | Own unread count |
| POST | `/api/notifications/<id>/read/` | Mark own notification read |
| POST | `/api/notifications/read-all/` | Mark all own notifications read |

Image endpoints accept multipart `file`. AI generation returns `{questions: [{question,options,correct_index,marks}]}` drafts without saving them. Recommendations are heuristic rules, not a trained model. Image files and SQLite records are local and ignored by Git.

## Make verification email reach real users

The supplied configuration uses Django's **console backend**. It prints a link in the backend terminal; it does not send a message to anyone's inbox. For a local demo, register, open the printed `/verify-email?token=...` link, then log in.

For real delivery, edit `backend/.env` using the SMTP credentials supplied by your email provider:

```dotenv
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.your-provider.example
EMAIL_PORT=587
EMAIL_HOST_USER=your-smtp-username
EMAIL_HOST_PASSWORD=your-smtp-password
EMAIL_USE_TLS=true
EMAIL_USE_SSL=false
EMAIL_TIMEOUT=15
DEFAULT_FROM_EMAIL=Quizzard <verified-sender@your-domain.example>
FRONTEND_URL=https://your-public-frontend.example
```

Replace the example values; no SMTP provider is configured automatically. Use the provider's SMTP password/API credential (or an app password if required), and authorize the sender/domain with that provider. If the provider specifies implicit TLS on port 465 instead, set `EMAIL_PORT=465`, `EMAIL_USE_TLS=false`, and `EMAIL_USE_SSL=true`. Never enable both TLS settings. Django documents these options in its [email backend guide](https://docs.djangoproject.com/en/5.2/topics/email/#smtp-backend).

Restart Django after editing `.env`, then run from `backend/`:

```bash
.venv/bin/python manage.py check_email
.venv/bin/python manage.py check_email --to your-own-email@example.com
```

The first command checks configuration without sending mail. The second sends one diagnostic message to the address you provide. Acceptance by SMTP does not guarantee inbox placement; also check spam and your provider's delivery logs. Keep these credentials on the backend and out of Git and frontend variables.

`FRONTEND_URL` must be the **frontend origin**, without `/verify-email`, a path or query string. `localhost` works only on the same computer. For other users, use a publicly reachable frontend with SPA fallback routing for `/verify-email`, point its `VITE_API_URL` at the reachable backend, set `VITE_USE_MOCK=false`, and allow that frontend origin in backend `CORS_ALLOWED_ORIGINS`. Build/restart Vite after changing its environment. Keep a stable private `SECRET_KEY`: changing it invalidates links already issued.

After fixing configuration, use **Resend verification email** on the login/inbox page for accounts that already exist; they do not need to register again. Links expire after 24 hours. A successful send has a 60-second cooldown. Failed delivery preserves the account and releases that send's cooldown, while unverified users still cannot log in. Resend responses remain generic to avoid exposing whether an address is registered. Delivery failures are recorded as a configuration error in the server logs without credentials or verification links.
