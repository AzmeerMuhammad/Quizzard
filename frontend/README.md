# Quizzard frontend

React 18 + Vite, React Router, hand-written CSS3, native Fetch, Recharts, Lucide and canvas-confetti. No CSS framework or preprocessor is used.

```bash
npm install
cp .env.example .env
npm run dev
npm run lint
npm run test
npm run build
```

Use Node 22.12+ or Node 20.19+. The frontend runs on port 5173. `VITE_API_URL` points to Django's `/api`; real API mode is the default. Set `VITE_USE_MOCK=true` for the separate localStorage demo. Demo passwords are `password123`; teacher `maya@quizzard.edu`, student `aisha@student.edu`. Newly registered mock users verify through the development-only link on Check Inbox.

`src/api/client.js` centralizes JSON/FormData Fetch, token headers, normalized `ApiError` and 401 logout. Pages use API adapters, which select real/mock implementations. `src/styles/layout.css` contains hand-written responsive layout/form primitives; `tokens.css` defines the solid palette and `global.css` the interactive components. Routes guard authentication and role access. New feature components are grouped under `upload`, `notifications` and `ai`.

`npm run test` runs the actual mock/API adapters through Vite's module loader, including registration/verification, quiz creation, notifications, resume/save/grading, re-attempt blocking, recommendations, CSV parsing, multipart headers and 401 logout. It does not substitute for real browser responsive/accessibility inspection. See the root validation checklist.
