# QuizForge Backend

Django 5 + Django REST Framework API powering QuizForge.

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

## Getting Your Supabase Session Pooler URL

QuizForge uses Supabase strictly as a managed PostgreSQL database (no Supabase Auth or client SDKs).

1. Open your Supabase project dashboard.
2. Click **Connect** in the top bar.
3. Select **Session pooler** and copy the URI string:
   `postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`
4. Replace `<password>` with your database password and paste it into `DATABASE_URL` inside `backend/.env`.

> When `DEBUG=True` and `DATABASE_URL` is left blank locally, Django uses SQLite (`db.sqlite3`) for quick local tests. In production (`DEBUG=False`), `DATABASE_URL` is required.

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
| POST | `/api/auth/register/` | Public | Register user, return `{ token, user }` |
| POST | `/api/auth/login/` | Public | Login with email/password, return `{ token, user }` |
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

