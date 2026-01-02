-- Seed data for the Node backend schema (lp_*)
-- This is deterministic sample content; user accounts are better seeded via
-- the Node seed script (bcrypt hashing), but a default admin hash is included.

BEGIN;

-- Roles
INSERT INTO lp_roles (name, description)
VALUES
  ('LEARNER', 'Default learner role'),
  ('INSTRUCTOR', 'Content creator role'),
  ('ADMIN', 'Platform administrator role')
ON CONFLICT (name) DO NOTHING;

-- Tags
INSERT INTO lp_tags (name)
VALUES
  ('typescript'),
  ('sql'),
  ('lms'),
  ('backend'),
  ('frontend')
ON CONFLICT (name) DO NOTHING;

-- Default admin user
-- Password: Admin123! (bcrypt hash precomputed with cost 10)
-- You should rotate this in real environments.
WITH admin_role AS (
  SELECT id FROM lp_roles WHERE name = 'ADMIN'
)
INSERT INTO lp_users (role_id, email, username, password_hash, first_name, last_name)
SELECT
  admin_role.id,
  'admin@local.test',
  'admin',
  '$2a$10$EcpQXlQN.23UQVt.kjCCiu3qY.qhZqWUUGbwNos5ictT8DHj.GgJm',
  'Admin',
  'User'
FROM admin_role
ON CONFLICT (email) DO NOTHING;

-- Sample instructor
WITH instructor_role AS (
  SELECT id FROM lp_roles WHERE name = 'INSTRUCTOR'
)
INSERT INTO lp_users (role_id, email, username, password_hash, first_name, last_name)
SELECT
  instructor_role.id,
  'instructor@local.test',
  'instructor',
  '$2a$10$EcpQXlQN.23UQVt.kjCCiu3qY.qhZqWUUGbwNos5ictT8DHj.GgJm',
  'Taylor',
  'Instructor'
FROM instructor_role
ON CONFLICT (email) DO NOTHING;

-- Sample learner
WITH learner_role AS (
  SELECT id FROM lp_roles WHERE name = 'LEARNER'
)
INSERT INTO lp_users (role_id, email, username, password_hash, first_name, last_name)
SELECT
  learner_role.id,
  'learner@local.test',
  'learner',
  '$2a$10$EcpQXlQN.23UQVt.kjCCiu3qY.qhZqWUUGbwNos5ictT8DHj.GgJm',
  'Jordan',
  'Learner'
FROM learner_role
ON CONFLICT (email) DO NOTHING;

-- Sample course with modules/lessons/assessment/questions
WITH instructor AS (
  SELECT id FROM lp_users WHERE email = 'instructor@local.test'
),
course AS (
  INSERT INTO lp_courses (created_by_user_id, title, description, difficulty, status, published_at)
  SELECT
    instructor.id,
    'TypeScript + SQL Fundamentals for Learning Platforms',
    'Build a modular LMS backend: courses, lessons, assessments, progress, analytics.',
    'BEGINNER',
    'PUBLISHED',
    NOW()
  FROM instructor
  ON CONFLICT DO NOTHING
  RETURNING id
),
course_id AS (
  -- If already exists, reuse it by title
  SELECT id FROM course
  UNION ALL
  SELECT id FROM lp_courses WHERE title = 'TypeScript + SQL Fundamentals for Learning Platforms'
  LIMIT 1
),
module1 AS (
  INSERT INTO lp_modules (course_id, title, description, position)
  SELECT id, 'Module 1: Foundations', 'Core entities and progress tracking', 1 FROM course_id
  ON CONFLICT (course_id, position) DO UPDATE SET title = EXCLUDED.title
  RETURNING id
),
module1_id AS (
  SELECT id FROM module1
  UNION ALL
  SELECT id FROM lp_modules m
  JOIN course_id c ON m.course_id = c.id
  WHERE m.position = 1
  LIMIT 1
),
lesson1 AS (
  INSERT INTO lp_lessons (module_id, title, position, lesson_type, content_markdown, estimated_duration_seconds)
  SELECT
    id,
    'Lesson 1: Data modeling basics',
    1,
    'MARKDOWN',
    '# Modeling\n\nCourses → Modules → Lessons → Assessments.\n\nTrack progress per lesson.',
    600
  FROM module1_id
  ON CONFLICT (module_id, position) DO UPDATE SET title = EXCLUDED.title
  RETURNING id
),
lesson1_id AS (
  SELECT id FROM lesson1
  UNION ALL
  SELECT l.id FROM lp_lessons l
  JOIN module1_id m ON l.module_id = m.id
  WHERE l.position = 1
  LIMIT 1
),
assessment AS (
  INSERT INTO lp_assessments (module_id, lesson_id, title, description, pass_percentage, is_published)
  SELECT
    m.id,
    l.id,
    'Quick Check: Entities & Relationships',
    'Validate understanding of core LMS modeling concepts.',
    70.00,
    TRUE
  FROM module1_id m
  JOIN lesson1_id l ON TRUE
  ON CONFLICT DO NOTHING
  RETURNING id
),
assessment_id AS (
  SELECT id FROM assessment
  UNION ALL
  SELECT a.id FROM lp_assessments a
  JOIN module1_id m ON a.module_id = m.id
  WHERE a.title = 'Quick Check: Entities & Relationships'
  LIMIT 1
)
INSERT INTO lp_questions (
  assessment_id,
  question_type,
  prompt,
  options,
  correct_option_index,
  points,
  position
)
SELECT
  assessment_id.id,
  'MULTIPLE_CHOICE',
  'Which table best represents a learner enrolling in a course?',
  '["users","courses","user_course_enrollments","lesson_progress"]'::jsonb,
  2,
  1.0,
  1
FROM assessment_id
ON CONFLICT (assessment_id, position) DO NOTHING;

COMMIT;
