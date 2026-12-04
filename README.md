# QuizForge — Online Quiz & Exam Platform

A full-stack timed quiz and exam platform with server-enforced timers, database + application-level re-attempt prevention, instant auto-grading, and teacher analytics.

## Repository Structure

```
quizforge/
├── README.md
├── .gitignore
├── frontend/     # React 18 + Vite + Bootstrap 5 (SCSS) + Recharts + Axios
└── backend/      # Django 5 + DRF + PostgreSQL (Phase 2)
```

## Setup

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

See [frontend/README.md](frontend/README.md) for details.

