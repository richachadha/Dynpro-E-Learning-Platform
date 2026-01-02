-- DynPro Learning Platform (Node backend) - PostgreSQL schema
-- Requirements covered:
-- - users, roles, courses, modules, lessons, assessments, questions
-- - user_course_enrollments, lesson_progress, assessment_attempts (+ answers)
-- - primary keys, foreign keys, indexes, audit columns, updated_at triggers
--
-- NOTE: This schema is intentionally self-contained and can run alongside any
-- existing schema in the same Postgres database (table names are distinct).

BEGIN;

-- UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- CITEXT for case-insensitive emails
CREATE EXTENSION IF NOT EXISTS citext;

-- Generic updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'lp_user_role') THEN
    CREATE TYPE lp_user_role AS ENUM ('LEARNER', 'INSTRUCTOR', 'ADMIN');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'lp_course_status') THEN
    CREATE TYPE lp_course_status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'lp_lesson_type') THEN
    CREATE TYPE lp_lesson_type AS ENUM ('TEXT', 'MARKDOWN', 'VIDEO');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'lp_question_type') THEN
    CREATE TYPE lp_question_type AS ENUM ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER');
  END IF;
END$$;

-- Roles
CREATE TABLE IF NOT EXISTS lp_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name lp_user_role NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER lp_roles_set_updated_at
BEFORE UPDATE ON lp_roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Users
CREATE TABLE IF NOT EXISTS lp_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES lp_roles(id),
  email CITEXT NOT NULL UNIQUE,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lp_users_role_id ON lp_users(role_id);

CREATE TRIGGER lp_users_set_updated_at
BEFORE UPDATE ON lp_users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Tags (course metadata)
CREATE TABLE IF NOT EXISTS lp_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER lp_tags_set_updated_at
BEFORE UPDATE ON lp_tags
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Courses
CREATE TABLE IF NOT EXISTS lp_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by_user_id UUID NOT NULL REFERENCES lp_users(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED')),
  status lp_course_status NOT NULL DEFAULT 'DRAFT',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lp_courses_created_by ON lp_courses(created_by_user_id);
CREATE INDEX IF NOT EXISTS idx_lp_courses_status ON lp_courses(status);
CREATE INDEX IF NOT EXISTS idx_lp_courses_published_at ON lp_courses(published_at);

CREATE TRIGGER lp_courses_set_updated_at
BEFORE UPDATE ON lp_courses
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Course tags (many-to-many)
CREATE TABLE IF NOT EXISTS lp_course_tags (
  course_id UUID NOT NULL REFERENCES lp_courses(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES lp_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (course_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_lp_course_tags_tag_id ON lp_course_tags(tag_id);

-- Modules
CREATE TABLE IF NOT EXISTS lp_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES lp_courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  position INTEGER NOT NULL CHECK (position >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, position)
);

CREATE INDEX IF NOT EXISTS idx_lp_modules_course_id ON lp_modules(course_id);

CREATE TRIGGER lp_modules_set_updated_at
BEFORE UPDATE ON lp_modules
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Lessons
CREATE TABLE IF NOT EXISTS lp_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES lp_modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position >= 1),
  lesson_type lp_lesson_type NOT NULL,
  content_text TEXT,
  content_markdown TEXT,
  video_url TEXT,
  estimated_duration_seconds INTEGER CHECK (estimated_duration_seconds IS NULL OR estimated_duration_seconds >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (module_id, position)
);

CREATE INDEX IF NOT EXISTS idx_lp_lessons_module_id ON lp_lessons(module_id);

CREATE TRIGGER lp_lessons_set_updated_at
BEFORE UPDATE ON lp_lessons
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Assessments
CREATE TABLE IF NOT EXISTS lp_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id UUID NOT NULL REFERENCES lp_modules(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES lp_lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  pass_percentage NUMERIC(5,2) NOT NULL DEFAULT 70.00 CHECK (pass_percentage >= 0 AND pass_percentage <= 100),
  time_limit_seconds INTEGER CHECK (time_limit_seconds IS NULL OR time_limit_seconds > 0),
  attempts_allowed INTEGER NOT NULL DEFAULT 0 CHECK (attempts_allowed >= 0), -- 0 = unlimited
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lp_assessments_module_id ON lp_assessments(module_id);
CREATE INDEX IF NOT EXISTS idx_lp_assessments_lesson_id ON lp_assessments(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lp_assessments_is_published ON lp_assessments(is_published);

CREATE TRIGGER lp_assessments_set_updated_at
BEFORE UPDATE ON lp_assessments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Questions
CREATE TABLE IF NOT EXISTS lp_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES lp_assessments(id) ON DELETE CASCADE,
  question_type lp_question_type NOT NULL,
  prompt TEXT NOT NULL,
  -- MULTIPLE_CHOICE
  options JSONB, -- array of strings
  correct_option_index INTEGER,
  -- TRUE_FALSE
  correct_boolean BOOLEAN,
  -- SHORT_ANSWER
  accepted_answers JSONB, -- array of strings (case-insensitive exact match after normalization)
  points NUMERIC(8,2) NOT NULL DEFAULT 1.0 CHECK (points > 0),
  position INTEGER NOT NULL CHECK (position >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (assessment_id, position)
);

CREATE INDEX IF NOT EXISTS idx_lp_questions_assessment_id ON lp_questions(assessment_id);

CREATE TRIGGER lp_questions_set_updated_at
BEFORE UPDATE ON lp_questions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Enrollments
CREATE TABLE IF NOT EXISTS lp_user_course_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES lp_users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES lp_courses(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unenrolled_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_lp_enrollments_user_id ON lp_user_course_enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_lp_enrollments_course_id ON lp_user_course_enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_lp_enrollments_completed_at ON lp_user_course_enrollments(completed_at);

CREATE TRIGGER lp_user_course_enrollments_set_updated_at
BEFORE UPDATE ON lp_user_course_enrollments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Lesson progress
CREATE TABLE IF NOT EXISTS lp_lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES lp_users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lp_lessons(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  last_position_seconds INTEGER NOT NULL DEFAULT 0 CHECK (last_position_seconds >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lp_lesson_progress_user_id ON lp_lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_lp_lesson_progress_lesson_id ON lp_lesson_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_lp_lesson_progress_completed_at ON lp_lesson_progress(completed_at);

CREATE TRIGGER lp_lesson_progress_set_updated_at
BEFORE UPDATE ON lp_lesson_progress
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Assessment attempts
CREATE TABLE IF NOT EXISTS lp_assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES lp_users(id) ON DELETE CASCADE,
  assessment_id UUID NOT NULL REFERENCES lp_assessments(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  score_percentage NUMERIC(5,2) CHECK (score_percentage IS NULL OR (score_percentage >= 0 AND score_percentage <= 100)),
  passed BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lp_attempts_user_id ON lp_assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_lp_attempts_assessment_id ON lp_assessment_attempts(assessment_id);
CREATE INDEX IF NOT EXISTS idx_lp_attempts_started_at ON lp_assessment_attempts(started_at);

CREATE TRIGGER lp_assessment_attempts_set_updated_at
BEFORE UPDATE ON lp_assessment_attempts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Attempt answers (for history + audit)
CREATE TABLE IF NOT EXISTS lp_assessment_attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES lp_assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES lp_questions(id) ON DELETE CASCADE,
  -- user answer (one of the below depending on question_type)
  answer_text TEXT,
  answer_boolean BOOLEAN,
  answer_option_index INTEGER,
  is_correct BOOLEAN,
  awarded_points NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (awarded_points >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lp_attempt_answers_attempt_id ON lp_assessment_attempt_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_lp_attempt_answers_question_id ON lp_assessment_attempt_answers(question_id);

COMMIT;
