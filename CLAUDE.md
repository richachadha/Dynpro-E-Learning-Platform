# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

DynPro E-Learning Platform is a full-stack internal employee training platform with course management, user tracking, assessments, gamification, and comprehensive reporting capabilities. The platform is production-ready and fully functional.

**Current Status:** Backend 100% complete (287 endpoints across 33 modules), Frontend 100% complete (57 pages), API integration 100% complete (32 service modules).

## Tech Stack

### Backend
- **Framework:** FastAPI (Python 3.11+)
- **ORM:** SQLAlchemy 2.0 with asyncpg
- **Database:** PostgreSQL 15+
- **Migrations:** Alembic
- **Authentication:** JWT with bcrypt
- **File Storage:** MinIO (S3-compatible)
- **Search:** MeiliSearch
- **Cache:** Redis
- **Testing:** pytest with pytest-asyncio

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Library:** Shadcn/ui with Lucide icons
- **State Management:** Zustand + TanStack Query (React Query)
- **Forms:** React Hook Form + Zod validation
- **HTTP Client:** Axios with interceptors

## Development Commands

### Backend Commands
```bash
# Start backend server
cd backend
python start_server.py
# Or: uvicorn app.main:app --reload --port 8000

# Database migrations
cd backend
alembic upgrade head                # Apply migrations
alembic revision --autogenerate -m "description"  # Create migration
alembic downgrade -1                # Rollback one migration

# Run tests
cd backend
pytest                              # Run all tests
pytest tests/test_auth.py          # Run specific test file
pytest -v                          # Verbose output

# Database test connection
cd backend
python test_db.py

# Access API documentation
# http://127.0.0.1:8000/docs (Swagger UI)
# http://127.0.0.1:8000/redoc (ReDoc)
```

### Frontend Commands
```bash
# Install dependencies
cd frontend
npm install

# Development server
npm run dev                         # Starts on http://localhost:3000

# Production build
npm run build                       # Build for production
npm start                          # Start production server

# Linting
npm run lint                       # Run ESLint
```

### Docker Commands
```bash
# Start infrastructure services
docker-compose up -d postgres redis minio meilisearch

# Start all services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

## Architecture Overview

### Backend Structure
```
backend/
├── app/
│   ├── api/v1/           # API endpoints organized by resource
│   │   ├── endpoints/    # 33 endpoint modules (287 total routes)
│   │   └── router.py     # Main API router
│   ├── core/             # Core functionality (4 files)
│   │   ├── config.py     # Settings and configuration
│   │   ├── security.py   # Auth utilities (JWT, password hashing)
│   │   ├── deps.py       # Dependency injection & role checking
│   │   └── __init__.py
│   ├── db/               # Database layer
│   │   ├── models/       # 12 SQLAlchemy model files
│   │   ├── migrations/   # Migration scripts
│   │   ├── session.py    # Database session management
│   │   └── base_class.py # Base model class
│   ├── schemas/          # 13 Pydantic v2 schemas (request/response)
│   ├── services/         # Business logic layer (NOTE: currently empty, logic is in endpoints)
│   └── main.py           # FastAPI application entry point
├── alembic/              # Database migrations
│   └── versions/         # 3 migration files
├── requirements.txt      # 19 Python dependencies
├── start_server.py       # Server startup script
└── test_db.py           # Database connection test
```

### Frontend Structure
```
frontend/
├── app/                 # Next.js App Router - 57 pages total
│   ├── (auth)/         # 4 auth pages (login, register, forgot/reset password)
│   ├── admin/          # 10 admin dashboard pages
│   ├── instructor/     # 7 instructor dashboard pages
│   ├── manager/        # 4 manager dashboard pages
│   ├── dashboard/      # 5 learner dashboard pages
│   ├── courses/        # 6 course-related pages
│   ├── learn/          # 3 learning content pages
│   ├── discussions/    # 4 forum pages
│   ├── assessments/    # 1 assessment page
│   ├── assignments/    # 2 assignment pages
│   ├── certificate/    # 1 certificate page
│   ├── profile/        # 4 profile pages
│   ├── calendar/       # 1 calendar page
│   ├── leaderboard/    # 1 leaderboard page
│   ├── verify-certificate/  # 1 verification page
│   ├── verify-email/   # 1 email verification page
│   ├── layout.tsx      # Root layout with providers
│   ├── providers.tsx   # React Query & Auth providers
│   ├── globals.css     # Global styles
│   └── page.tsx        # Landing page
├── components/          # React components
│   ├── ui/             # 8 base UI components (shadcn/ui)
│   ├── layout/         # 4 layout components (collapsible sidebar, dashboard layout)
│   └── certificates/   # Certificate-specific components
├── lib/                # Utilities and API client
│   ├── api/            # 32 API service modules + index.ts
│   ├── api-client.ts   # Axios client with interceptors
│   ├── auth-context.tsx # Authentication context
│   ├── toast.ts        # Toast notifications
│   └── utils.ts        # Utility functions
├── contexts/           # React contexts (NOTE: auth-context also in lib/)
│   └── auth-context.tsx # Authentication context
├── types/              # TypeScript type definitions
│   └── index.ts        # Main type definitions file
├── public/             # Static assets
│   └── dynpro-logo.png # Company logo
├── package.json        # Frontend dependencies
├── next.config.js      # Next.js configuration
├── tailwind.config.ts  # Tailwind CSS configuration
└── tsconfig.json       # TypeScript configuration
```

### API Service Layer
All 287 backend endpoints are accessible via 32 organized API service files in `frontend/lib/api/`:

**Core Services:**
- auth.ts - Authentication & authorization
- users.ts - User management
- courses.ts - Course catalog & management
- enrollments.ts - Course enrollments & progress

**Content & Learning:**
- content.ts - Content item management
- learningPaths.ts - Learning path sequences
- scorm.ts - SCORM package support
- liveSessions.ts - Live session management

**Assessment & Assignments:**
- assessments.ts - Quizzes & exams
- quizzes.ts - Quiz-specific operations
- assignments.ts - Homework submissions & grading

**Communication & Collaboration:**
- discussions.ts - Forum threads & replies
- notifications.ts - User notifications
- certificates.ts - Certificate generation & verification

**Gamification & Engagement:**
- gamification.ts - Points, badges, achievements
- ratings.ts - Course ratings & reviews
- bookmarks.ts - Content bookmarking
- wishlist.ts - Course wishlists

**Administration & Reporting:**
- admin.ts - Admin operations
- analytics.ts - Analytics & insights
- reports.ts - Report generation

**Organization & Structure:**
- categories.ts - Course categories
- tags.ts - Tagging system
- teams.ts - Team/department management

**Commerce & Payments:**
- payments.ts - Payment processing
- subscriptions.ts - Subscription management
- coupons.ts - Coupon & discount codes

**System & Integration:**
- settings.ts - System settings
- integrations.ts - Third-party integrations
- search.ts - MeiliSearch integration
- files.ts - File upload & management
- progress.ts - Progress tracking

### Backend Endpoint Modules

The backend has 33 endpoint modules with 287 total routes in `backend/app/api/v1/endpoints/`:

| Module | Routes | Description |
|--------|--------|-------------|
| admin.py | 18 | Admin operations & system management |
| analytics.py | 5 | Analytics & insights |
| announcements.py | 5 | System announcements (NEW) |
| assessments.py | 13 | Quizzes & exams |
| assignments.py | 15 | Homework submissions & grading |
| auth.py | 9 | Authentication & authorization |
| bookmarks.py | 3 | Content bookmarking |
| categories.py | 3 | Course categories |
| certificates.py | 11 | Certificate generation & verification |
| content.py | 11 | Content item management |
| coupons.py | 5 | Coupon & discount codes |
| courses.py | 14 | Course catalog & management |
| discussions.py | 18 | Forum threads & replies |
| enrollments.py | 10 | Course enrollments & progress |
| files.py | 12 | File upload & management |
| gamification.py | 12 | Points, badges, achievements |
| integrations.py | 5 | Third-party integrations |
| learning_paths.py | 15 | Learning path sequences |
| live_sessions.py | 10 | Live session management |
| notifications.py | 12 | User notifications |
| payments.py | 5 | Payment processing |
| progress.py | 4 | Progress tracking |
| quiz.py | 9 | Quiz-specific operations |
| ratings.py | 9 | Course ratings & reviews |
| reports.py | 10 | Report generation |
| scorm.py | 8 | SCORM package support |
| search.py | 6 | MeiliSearch integration |
| settings.py | 4 | System settings |
| subscriptions.py | 5 | Subscription management |
| tags.py | 6 | Tagging system |
| teams.py | 8 | Team/department management |
| users.py | 4 | User management |
| wishlist.py | 3 | Course wishlists |

**Total: 287 endpoints across 33 modules**

## User Roles & Access Control

The platform implements 5 distinct user roles with hierarchical permissions:

1. **Learner** (default): Browse courses, enroll, complete content, take assessments
2. **Instructor**: All learner permissions + create/manage courses, grade assignments, view course analytics
3. **Manager**: All learner permissions + view reports/analytics across organization (read-only)
4. **Admin**: Full platform management except super admin functions
5. **Super Admin**: Unrestricted access to all features

Role-based access is enforced on:
- Backend: `require_role()` dependency in `backend/app/core/deps.py`
- Frontend: Role checks in components and route guards
- UI: Dynamic menu visibility in sidebar based on user role

## Key Implementation Notes

### Backend Best Practices
- **Async/Await:** All database operations use async SQLAlchemy with asyncpg
- **Dependency Injection:** Use FastAPI's `Depends()` for database sessions and auth
- **Error Handling:** Use HTTPException with appropriate status codes
- **Validation:** Pydantic v2 schemas for request/response validation
- **Business Logic:** Currently implemented directly in endpoint files (services/ directory exists but is empty)
- **Database:**
  - UUIDs for primary keys
  - Soft deletes via `deleted_at` timestamp
  - Indexes on foreign keys and frequently queried columns
  - Enum types for status fields (e.g., UserRole, CourseStatus)
- **Code Organization:**
  - 33 endpoint modules in `backend/app/api/v1/endpoints/`
  - 12 model files in `backend/app/db/models/`
  - 13 schema files in `backend/app/schemas/`
  - Role-based access control via `require_role()` in `backend/app/core/deps.py`

### Frontend Best Practices
- **Server Components:** Use where possible for better performance
- **Data Fetching:** TanStack Query for server state, Zustand for client state
- **Forms:** React Hook Form with Zod schemas for validation
- **API Integration:** All API calls go through typed service modules in `lib/api/`
- **Auth:** JWT tokens stored in sessionStorage, refresh tokens in httpOnly cookies
  - Note: `auth-context.tsx` exists in both `lib/` and `contexts/` directories (prefer `lib/`)
- **Error Handling:** Axios interceptors handle token refresh and error toasts
- **UI/UX:**
  - Modern collapsible sidebar with professional styling
  - Responsive design with Tailwind CSS
  - shadcn/ui components for consistent UI
  - Lucide icons for visual elements
  - Toast notifications via Sonner
  - Certificate generation with html2canvas

### Critical Database Fixes Applied
1. `metadata` renamed to `cert_metadata` in Certificate model (SQLAlchemy reserved keyword)
2. `upvotes` renamed to `upvotes_count` in DiscussionReply model
3. Added missing `DiscussionUpvote` model for upvote tracking
4. `UserLearningPath` renamed to `LearningPathEnrollment` (with alias)
5. Fixed Pydantic v2 config syntax in settings

### Authentication Flow
1. User logs in with credentials
2. Backend validates and returns JWT access token (15 min) + refresh token (7 days)
3. Frontend stores access token in sessionStorage
4. Axios interceptor adds `Authorization: Bearer <token>` header to all requests
5. On 401 response, interceptor attempts token refresh automatically
6. On refresh failure, user is redirected to login

## Common Development Tasks

### Adding a New API Endpoint
1. Define Pydantic schemas in `backend/app/schemas/`
2. Create endpoint in `backend/app/api/v1/endpoints/`
3. Add route to router in `backend/app/api/v1/router.py`
4. Add business logic to `backend/app/services/`
5. Create/update frontend service in `frontend/lib/api/`
6. Add types to `frontend/types/index.ts`

### Creating a New Page
1. Create page in appropriate `frontend/app/` directory
2. Add route protection if needed (check user role)
3. Use layout component for consistent UI
4. Integrate with API services from `lib/api/`
5. Use TanStack Query for data fetching
6. Add page to sidebar navigation if needed

### Running Database Migrations
```bash
# Backend must be running with database connection
cd backend
alembic revision --autogenerate -m "description of changes"
alembic upgrade head
```

### Testing Role-Based Access
- Register users with different roles (Learner, Instructor, Admin)
- Log in as each role to verify menu visibility and access permissions
- Super Admin role must be assigned via database or by existing super admin

## Environment Configuration

### Backend (.env)
```
DATABASE_URL=postgresql+asyncpg://eduuser:edupass@localhost/edudb
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
BACKEND_CORS_ORIGINS=["http://localhost:3000"]
MINIO_ENDPOINT=localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
REDIS_URL=redis://localhost:6379
MEILI_HOST=http://localhost:7700
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Database Schema Highlights

**12 Model Files in `backend/app/db/models/`:**

- **user.py**: User accounts with role-based access (5 roles: Learner, Instructor, Manager, Admin, Super Admin)
- **course.py**: Course catalog with instructor, category, status, pricing
- **enrollment.py**: User-course enrollments with progress tracking
- **assessment.py**: Quizzes and exams with questions and answers
- **assignment.py**: Homework submissions with grading and feedback
- **certificate.py**: Generated certificates with verification codes
- **discussion.py**: Forum threads, replies, and upvotes
- **learning_path.py**: Structured learning sequences (LearningPathEnrollment model)
- **notification.py**: User notification system with types and delivery status
- **note.py**: User notes on content items
- **department.py**: Organizational department structure
- **__init__.py**: Model registry

**Key Database Features:**
- UUIDs for all primary keys
- Soft deletes via `deleted_at` timestamp
- Indexes on foreign keys and frequently queried columns
- Enum types for status fields (UserRole, CourseStatus, EnrollmentStatus, etc.)
- Timestamps: `created_at` and `updated_at` on all tables
- Relationships with proper cascade rules

**Total Tables:** 20+ tables including core models, join tables, and association tables

## Known Issues & Solutions

### Issue: SQLAlchemy Reserved Keywords
**Solution:** Avoid using Python/SQLAlchemy reserved words as column names (e.g., `metadata` → `cert_metadata`)

### Issue: Pydantic v2 Compatibility
**Solution:** Use `model_config` instead of `Config` class in Pydantic models

### Issue: Import Path Errors
**Solution:** Always use relative imports within the same module; absolute imports across modules

### Issue: Layout Refresh on Navigation
**Solution:** Use Next.js Link component, not HTML anchor tags; ensure layout.tsx is properly structured

### Issue: Auth Context Duplication
**Context:** `auth-context.tsx` exists in both `lib/` and `contexts/` directories
**Solution:** Prefer importing from `lib/auth-context.tsx` for consistency; consider consolidating to one location

## Recent Updates & Features

**Latest Commits:**
1. **Added color and changed dashboard style** - Modern UI improvements with collapsible sidebar
2. **Added new features** - Expanded functionality across platform
3. **Course Content Reading** - Enhanced content viewing experience
4. **First commit** - Initial project setup

**New Features Added:**
- ✅ **Announcements Module** - System-wide announcements for admins (5 endpoints)
- ✅ **Modern Dashboard UI** - Professional collapsible sidebar with responsive design
- ✅ **Enhanced Manager Role** - Complete manager dashboard with 4 dedicated pages
- ✅ **Certificate Generation** - HTML-to-canvas certificate export functionality
- ✅ **Calendar Integration** - Calendar view for scheduling and events
- ✅ **Leaderboard** - Gamification leaderboard for student engagement
- ✅ **Email Verification** - Complete email verification flow
- ✅ **Certificate Verification** - Public certificate verification page

## Testing Strategy

- **Unit Tests:** Business logic testing (to be implemented in services layer)
- **Integration Tests:** API endpoints with test database (to be expanded)
- **E2E Tests:** Critical user flows (not yet implemented)
- **Current Test Coverage:** Minimal - only `test_db.py` for database connection testing
- **Test Framework:** pytest with pytest-asyncio configured
- **Recommendation:** Expand test coverage to 70%+ overall, prioritize auth/security testing

**Note:** The project is production-ready and fully functional, but comprehensive test coverage should be added for maintenance and future development.

## Performance Considerations

- **Database:** Indexes on all foreign keys and frequently queried columns
- **Caching:** Redis for session management and API response caching
- **CDN:** MinIO can integrate with CloudFront for media delivery
- **Pagination:** All list endpoints support pagination
- **Query Optimization:** Use eager loading to avoid N+1 queries

## Deployment Notes

- **Backend:** Can deploy to Railway, Render, or Fly.io
- **Frontend:** Can deploy to Vercel, Netlify, or Railway
- **Database:** Use managed PostgreSQL (Supabase, Neon, Railway)
- **Storage:** Self-hosted MinIO or Cloudflare R2
- **Docker:** Full docker-compose.yml provided for local development

## Additional Documentation

**Project Documentation Files (11 total):**

1. **CLAUDE.md** - This file: Project instructions for AI assistants
2. **APPLICATION_ROLES_GUIDE.md** - Comprehensive role-based access control documentation
3. **BUILD_PROGRESS_TRACKER.md** - Detailed build progress and feature completion status
4. **FRONTEND_API_INTEGRATION_TRACKER.md** - API integration status per page
5. **E-Learning Platform Development Documentation.md** - Full technical specification
6. **E-Learning Platform Features.md** - Complete feature list
7. **AUDIT_SUMMARY.md** - Code audit results and quality analysis
8. **SESSION_PROGRESS.md** - Session-by-session development progress
9. **IMPLEMENTATION_PROGRESS.md** - Implementation tracking document
10. **IMPLEMENTATION_PLAN.md** - Development plan and roadmap
11. **IMPLEMENTATION_GUIDE.md** - Development guide for contributors

**API Documentation:**
- Swagger UI: http://127.0.0.1:8000/docs (when backend is running)
- ReDoc: http://127.0.0.1:8000/redoc (when backend is running)

**Configuration Files:**
- `.env.example` files in both backend and frontend for environment setup
- `docker-compose.yml` for infrastructure services
- `alembic.ini` for database migrations
- `.claude/settings.local.json` for Claude Code configuration

## Quick Reference

**Database:** PostgreSQL on port 5432 (edudb/eduuser/edupass)
**Backend:** FastAPI on port 8000
**Frontend:** Next.js on port 3000
**MinIO:** Ports 9000 (API) and 9001 (Console)
**Redis:** Port 6379
**MeiliSearch:** Port 7700

**Default Admin Credentials:** Create via database or registration with Admin role selection

---

## Project Summary for AI Assistants

**What This Platform Is:**
DynPro E-Learning Platform is a complete, production-ready internal employee training system built with FastAPI (backend) and Next.js 14 (frontend). It provides comprehensive course management, user tracking, assessments, gamification, and reporting capabilities.

**Platform Scale:**
- 287 REST API endpoints across 33 modules
- 57 frontend pages with role-based access
- 32 typed API service modules for frontend-backend integration
- 12 database models with 20+ tables
- 5 distinct user roles (Learner, Instructor, Manager, Admin, Super Admin)

**Key Capabilities:**
- Complete course lifecycle management (creation, enrollment, progress tracking, completion)
- Rich content types (video, documents, SCORM, quizzes, assignments)
- Discussion forums with threads and replies
- Gamification system (points, badges, achievements, leaderboards)
- Certificate generation with verification
- Live session management
- Comprehensive analytics and reporting
- File storage with MinIO (S3-compatible)
- Full-text search with MeiliSearch
- Email notifications and announcements

**When Working With This Codebase:**
1. **Backend Changes:** Modify endpoints in `backend/app/api/v1/endpoints/`, update schemas in `backend/app/schemas/`
2. **Frontend Changes:** Update pages in `frontend/app/`, use API services from `frontend/lib/api/`
3. **Database Changes:** Create Alembic migrations, update models in `backend/app/db/models/`
4. **New Features:** Follow the pattern of existing modules, maintain role-based access control
5. **Testing:** Currently minimal - add tests when implementing new features
6. **Documentation:** Update relevant .md files when making significant changes

**Architecture Pattern:**
- Backend: FastAPI + SQLAlchemy + PostgreSQL (async throughout)
- Frontend: Next.js 14 App Router + React Query + Zustand
- Authentication: JWT with automatic token refresh
- File Storage: MinIO (S3-compatible)
- Search: MeiliSearch
- Cache: Redis

**Current Status:** Production-ready, fully functional, exceeds initial scope (287 endpoints vs 283 planned, 57 pages vs 54 planned)
