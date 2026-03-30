-- EduCommand Initial Schema
-- Run this in your Supabase SQL editor

-- ─── Enable UUID extension ───────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── SCHOOLS ─────────────────────────────────────────────────────────────────
CREATE TABLE schools (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT NOT NULL,
  short_name          TEXT,
  address             TEXT,
  phone               TEXT,
  email               TEXT,
  logo_url            TEXT,
  academic_year_start DATE,
  academic_year_end   DATE,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ─── USER PROFILES ───────────────────────────────────────────────────────────
CREATE TABLE user_profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL,
  role        TEXT NOT NULL CHECK (role IN ('super_admin','school_admin','teacher','staff','parent')),
  phone       TEXT,
  photo_url   TEXT,
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── STUDENTS ────────────────────────────────────────────────────────────────
CREATE TABLE students (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id        UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  admission_number TEXT NOT NULL,
  full_name        TEXT NOT NULL,
  date_of_birth    DATE,
  gender           TEXT CHECK (gender IN ('male','female','other')),
  photo_url        TEXT,
  address          TEXT,
  blood_group      TEXT,
  is_active        BOOLEAN DEFAULT TRUE,
  admission_date   DATE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, admission_number)
);

-- ─── CLASSES ─────────────────────────────────────────────────────────────────
CREATE TABLE classes (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id        UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  section          TEXT,
  academic_year    TEXT,
  class_teacher_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

-- ─── STUDENT CLASS ENROLLMENTS ───────────────────────────────────────────────
CREATE TABLE student_class_enrollments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id    UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id      UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  academic_year TEXT,
  roll_number   TEXT,
  enrolled_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (student_id, class_id, academic_year)
);

-- ─── SUBJECTS ────────────────────────────────────────────────────────────────
CREATE TABLE subjects (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id  UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id   UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  code       TEXT,
  teacher_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  max_marks  INTEGER DEFAULT 100
);

-- ─── PARENT STUDENT LINKS ────────────────────────────────────────────────────
CREATE TABLE parent_student_links (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id  UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  parent_id  UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  relation   TEXT CHECK (relation IN ('father','mother','guardian')),
  UNIQUE (parent_id, student_id)
);

-- ─── ATTENDANCE — STUDENTS ───────────────────────────────────────────────────
CREATE TABLE attendance_students (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id  UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  class_id   UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')),
  marked_by  UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  remarks    TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, student_id, date)
);

-- ─── ATTENDANCE — STAFF ──────────────────────────────────────────────────────
CREATE TABLE attendance_staff (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  staff_id       UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  date           DATE NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('present','absent','late','on_leave')),
  check_in_time  TIME,
  check_out_time TIME,
  marked_by      UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  UNIQUE (school_id, staff_id, date)
);

-- ─── EXAMS ───────────────────────────────────────────────────────────────────
CREATE TABLE exams (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  academic_year TEXT,
  start_date    DATE,
  end_date      DATE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EXAM SCHEDULE ───────────────────────────────────────────────────────────
CREATE TABLE exam_schedule (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id        UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  exam_id          UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  class_id         UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id       UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  exam_date        DATE,
  start_time       TIME,
  duration_minutes INTEGER,
  room             TEXT
);

-- ─── GRADES ──────────────────────────────────────────────────────────────────
CREATE TABLE grades (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id       UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  exam_id         UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id      UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  marks_obtained  NUMERIC,
  max_marks       INTEGER,
  grade_letter    TEXT,
  remarks         TEXT,
  entered_by      UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (exam_id, student_id, subject_id)
);

-- ─── TIMETABLE SLOTS ─────────────────────────────────────────────────────────
CREATE TABLE timetable_slots (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  class_id    UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_id  UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  teacher_id  UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL
);

-- ─── EXTRACURRICULAR ACTIVITIES ──────────────────────────────────────────────
CREATE TABLE extracurricular_activities (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  category       TEXT CHECK (category IN ('sports','arts','clubs','other')),
  coordinator_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  description    TEXT,
  schedule       TEXT,
  is_active      BOOLEAN DEFAULT TRUE
);

-- ─── ACTIVITY ENROLLMENTS ────────────────────────────────────────────────────
CREATE TABLE activity_enrollments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES extracurricular_activities(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  status      TEXT DEFAULT 'active' CHECK (status IN ('active','withdrawn')),
  UNIQUE (activity_id, student_id)
);

-- ─── ACTIVITY ACHIEVEMENTS ───────────────────────────────────────────────────
CREATE TABLE activity_achievements (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id  UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  activity_id UUID REFERENCES extracurricular_activities(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  date        DATE,
  description TEXT
);

-- ─── FEE STRUCTURES ──────────────────────────────────────────────────────────
CREATE TABLE fee_structures (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id     UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  class_id      UUID REFERENCES classes(id) ON DELETE SET NULL,
  amount        NUMERIC NOT NULL,
  frequency     TEXT CHECK (frequency IN ('monthly','quarterly','annual','one_time')),
  due_day       INTEGER CHECK (due_day BETWEEN 1 AND 31),
  academic_year TEXT
);

-- ─── FEE PAYMENTS ────────────────────────────────────────────────────────────
CREATE TABLE fee_payments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id        UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fee_structure_id  UUID REFERENCES fee_structures(id) ON DELETE SET NULL,
  amount_paid       NUMERIC NOT NULL,
  payment_date      DATE NOT NULL,
  payment_method    TEXT CHECK (payment_method IN ('cash','bank_transfer','cheque','upi')),
  reference_number  TEXT,
  collected_by      UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  receipt_number    TEXT UNIQUE,
  remarks           TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ─── NOTICES ─────────────────────────────────────────────────────────────────
CREATE TABLE notices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  audience       TEXT NOT NULL CHECK (audience IN ('all','parents','staff','class')),
  class_id       UUID REFERENCES classes(id) ON DELETE SET NULL,
  attachment_url TEXT,
  published_at   TIMESTAMPTZ,
  created_by     UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─── MESSAGES ────────────────────────────────────────────────────────────────
CREATE TABLE messages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id    UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  sender_id    UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  subject      TEXT,
  body         TEXT NOT NULL,
  is_read      BOOLEAN DEFAULT FALSE,
  sent_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── LEAVE REQUESTS ──────────────────────────────────────────────────────────
CREATE TABLE leave_requests (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  staff_id    UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  leave_type  TEXT CHECK (leave_type IN ('sick','casual','earned','other')),
  from_date   DATE NOT NULL,
  to_date     DATE NOT NULL,
  reason      TEXT,
  status      TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EVENTS ──────────────────────────────────────────────────────────────────
CREATE TABLE events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id   UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  event_date  DATE NOT NULL,
  start_time  TIME,
  end_time    TIME,
  location    TEXT,
  category    TEXT CHECK (category IN ('academic','sports','cultural','holiday','other')),
  created_by  UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);
