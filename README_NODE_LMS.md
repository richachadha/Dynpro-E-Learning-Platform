## Learning Platform (Production-ready Design + Reference Implementation)

This repository already contains a full LMS implementation. To satisfy the request for a **Node.js + TypeScript + PostgreSQL** reference system, this change adds a **separate, production-style Node backend** plus an **isolated “labs” UI** in the Next.js frontend that talks to it.

Nothing in the existing FastAPI backend or existing frontend pages is modified/required to use these new files.

### High-level architecture

- **Frontend**: Next.js (TypeScript) + TanStack Query + RHF/Zod  
  - Main app: existing implementation
  - Node API examples: `frontend/app/labs/lms/*`
- **Backend (new)**: Express (TypeScript) REST API with layered architecture  
  - **Controller** → **Service** → **Repository** → PostgreSQL
  - JWT auth + middleware-based RBAC
- **Database**: PostgreSQL  
  - Dedicated schema tables prefixed with `lp_` (safe to run in same DB)

### Database schema (DDL)

- **DDL**: `backend-node/db/schema.sql`
- **Seed data**: `backend-node/db/seed.sql`

Core tables:
- `lp_roles`, `lp_users`
- `lp_courses`, `lp_modules`, `lp_lessons`
- `lp_assessments`, `lp_questions`
- `lp_user_course_enrollments`, `lp_lesson_progress`
- `lp_assessment_attempts`, `lp_assessment_attempt_answers`

Indexes are included on:
- Foreign keys (join-heavy paths)
- Uniques (`email`, `username`, `(user_id, course_id)`, `(user_id, lesson_id)`)
- Common filters (`courses.status`, `courses.published_at`, attempts timestamps)

### Backend API (Node.js)

Location: `backend-node/`

#### Setup

1. Start Postgres (the repo’s `docker-compose.yml` already provides it):

```bash
docker-compose up -d postgres
```

2. Configure env:

```bash
cp backend-node/.env.example backend-node/.env
```

3. Install deps + apply schema + seed:

```bash
cd backend-node
npm install
npm run db:schema
npm run db:seed
```

4. Run the API:

```bash
npm run dev
```

It will listen on `http://localhost:8080` and expose routes under `/api`.

Seeded credentials (for the Node backend schema):
- `admin@local.test` / `Admin123!` (ADMIN)
- `instructor@local.test` / `Admin123!` (INSTRUCTOR)
- `learner@local.test` / `Admin123!` (LEARNER)

#### Key endpoints

Auth:
- `POST /api/auth/register` (Learner self-register)
- `POST /api/auth/login`
- `GET /api/auth/me`

Courses:
- `GET /api/courses` (paginated; unauthenticated users see only published)
- `POST /api/courses` (Instructor/Admin)
- `GET /api/courses/:courseId`
- `PUT /api/courses/:courseId` (owner/Admin)
- `POST /api/courses/:courseId/publish` (owner/Admin)
- `GET /api/courses/:courseId/modules`
- `POST /api/courses/:courseId/modules` (owner/Admin)
- `POST /api/courses/:courseId/enroll` (Learner)
- `DELETE /api/courses/:courseId/enroll` (Learner)
- `GET /api/courses/:courseId/resume` (Learner)
- `GET /api/courses/:courseId/progress` (Learner)

Lessons & progress:
- `GET /api/lessons/:lessonId` (requires enrollment)
- `POST /api/lessons/:lessonId/progress` (time spent + mark completed)

Assessments:
- `GET /api/assessments/:assessmentId`
- `POST /api/assessments/:assessmentId/attempt` (auto-grades objective questions; stores attempt history)

Admin analytics:
- `GET /api/admin/analytics/overview` (Admin)

### Frontend (Node API lab screens)

Location: `frontend/app/labs/lms/*`

#### Setup

Add the Node API URL:

```bash
cp frontend/.env.local.example frontend/.env.local
```

Ensure `NEXT_PUBLIC_NODE_API_URL` is set:

```bash
NEXT_PUBLIC_NODE_API_URL=http://localhost:8080/api
```

Run the frontend (existing commands):

```bash
cd frontend
npm install
npm run dev
```

Open:
- `/labs/lms` (entry)
- `/labs/lms/login` (Node auth)
- `/labs/lms/courses` (course list)

The lab UI uses its own token key (`lp_node_access_token`) and a separate client (`frontend/lib/node-api-client.ts`) so it won’t interfere with the existing app’s auth/session.

### Future enhancements (recommended)

- **Auth**: refresh tokens + rotation; login throttling; password reset flows
- **Content**: proper markdown rendering + XSS-safe sanitization; richer lesson content blocks
- **Assessments**: question banks, randomized quizzes, partial credit, rubric-based short answers
- **Progress**: per-module rollups, “next action” recommendations, streaks, spaced repetition
- **Analytics**: event stream (e.g., Kafka), OLAP schema, cohort analyses, retention funnels
- **Infra**: OpenAPI generation, structured logging, tracing, background jobs (BullMQ), caching (Redis)

