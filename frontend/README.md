# QuizForge Frontend

React 18 + Vite web client for **QuizForge**, styled with a custom neo-brutalist Bootstrap 5 theme, Recharts analytics, and a switchable mock/REST API layer.

## Quick Start

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `VITE_USE_MOCK` | `true` uses localStorage-backed mock API; `false` calls Django REST API | `true` |
| `VITE_API_URL` | Base URL for the Django backend (`/api`) | `http://localhost:8000/api` |

## Scripts

- `npm run dev` — start Vite dev server
- `npm run build` — build production bundle in `dist/`
- `npm run lint` — run ESLint checks

## Demo Accounts (Mock Mode)

- **Student:** `aisha@student.edu` / `password123`
- **Teacher:** `maya@quizforge.edu` / `password123`

