-- Row Level Security Policies for EduCommand
-- Apply AFTER running 001_initial_schema.sql

-- ─── Enable RLS on all tables ────────────────────────────────────────────────
ALTER TABLE schools                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE students                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_class_enrollments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE parent_student_links       ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_students        ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_staff           ENABLE ROW LEVEL SECURITY;
ALTER TABLE exams                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_schedule              ENABLE ROW LEVEL SECURITY;
ALTER TABLE grades                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable_slots            ENABLE ROW LEVEL SECURITY;
ALTER TABLE extracurricular_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_enrollments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_achievements      ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_structures             ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_payments               ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices                    ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests             ENABLE ROW LEVEL SECURITY;
ALTER TABLE events                     ENABLE ROW LEVEL SECURITY;

-- ─── Helper function: get authenticated user's school_id ─────────────────────
CREATE OR REPLACE FUNCTION get_my_school_id()
RETURNS UUID
LANGUAGE SQL STABLE SECURITY DEFINER
AS $$
  SELECT school_id FROM user_profiles WHERE id = auth.uid();
$$;

-- ─── Helper function: get authenticated user's role ──────────────────────────
CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT
LANGUAGE SQL STABLE SECURITY DEFINER
AS $$
  SELECT role FROM user_profiles WHERE id = auth.uid();
$$;

-- ─── SCHOOLS ─────────────────────────────────────────────────────────────────
-- Users can only see their own school
CREATE POLICY "school: read own" ON schools
  FOR SELECT USING (id = get_my_school_id());

CREATE POLICY "school: update own (admin)" ON schools
  FOR UPDATE USING (id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── USER PROFILES ───────────────────────────────────────────────────────────
CREATE POLICY "profiles: read same school" ON user_profiles
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "profiles: update own" ON user_profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "profiles: admin manage" ON user_profiles
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── STUDENTS ────────────────────────────────────────────────────────────────
CREATE POLICY "students: read same school (staff)" ON students
  FOR SELECT USING (
    school_id = get_my_school_id()
    AND get_my_role() IN ('super_admin','school_admin','teacher','staff')
  );

CREATE POLICY "students: parent reads linked children" ON students
  FOR SELECT USING (
    school_id = get_my_school_id()
    AND get_my_role() = 'parent'
    AND id IN (SELECT student_id FROM parent_student_links WHERE parent_id = auth.uid())
  );

CREATE POLICY "students: admin write" ON students
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── CLASSES ─────────────────────────────────────────────────────────────────
CREATE POLICY "classes: read same school" ON classes
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "classes: admin write" ON classes
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── ENROLLMENTS ─────────────────────────────────────────────────────────────
CREATE POLICY "enrollments: read same school" ON student_class_enrollments
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "enrollments: admin write" ON student_class_enrollments
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── SUBJECTS ────────────────────────────────────────────────────────────────
CREATE POLICY "subjects: read same school" ON subjects
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "subjects: admin write" ON subjects
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── PARENT STUDENT LINKS ────────────────────────────────────────────────────
CREATE POLICY "links: read own school" ON parent_student_links
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "links: admin write" ON parent_student_links
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── STUDENT ATTENDANCE ──────────────────────────────────────────────────────
CREATE POLICY "attendance_students: staff read" ON attendance_students
  FOR SELECT USING (school_id = get_my_school_id() AND get_my_role() != 'parent');

CREATE POLICY "attendance_students: parent read own child" ON attendance_students
  FOR SELECT USING (
    school_id = get_my_school_id()
    AND get_my_role() = 'parent'
    AND student_id IN (SELECT student_id FROM parent_student_links WHERE parent_id = auth.uid())
  );

CREATE POLICY "attendance_students: teacher write" ON attendance_students
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','teacher'));

-- ─── STAFF ATTENDANCE ────────────────────────────────────────────────────────
CREATE POLICY "attendance_staff: admin read" ON attendance_staff
  FOR SELECT USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

CREATE POLICY "attendance_staff: admin write" ON attendance_staff
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── EXAMS ───────────────────────────────────────────────────────────────────
CREATE POLICY "exams: staff read" ON exams
  FOR SELECT USING (school_id = get_my_school_id() AND get_my_role() != 'parent');

CREATE POLICY "exams: admin write" ON exams
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── EXAM SCHEDULE ───────────────────────────────────────────────────────────
CREATE POLICY "exam_schedule: read same school" ON exam_schedule
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "exam_schedule: admin write" ON exam_schedule
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── GRADES ──────────────────────────────────────────────────────────────────
CREATE POLICY "grades: staff read" ON grades
  FOR SELECT USING (school_id = get_my_school_id() AND get_my_role() != 'parent');

CREATE POLICY "grades: parent read own child" ON grades
  FOR SELECT USING (
    school_id = get_my_school_id()
    AND get_my_role() = 'parent'
    AND student_id IN (SELECT student_id FROM parent_student_links WHERE parent_id = auth.uid())
  );

CREATE POLICY "grades: teacher write" ON grades
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','teacher'));

-- ─── TIMETABLE ───────────────────────────────────────────────────────────────
CREATE POLICY "timetable: read same school" ON timetable_slots
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "timetable: admin write" ON timetable_slots
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── ACTIVITIES ──────────────────────────────────────────────────────────────
CREATE POLICY "activities: read same school" ON extracurricular_activities
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "activities: admin write" ON extracurricular_activities
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

CREATE POLICY "activity_enrollments: read same school" ON activity_enrollments
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "activity_enrollments: staff write" ON activity_enrollments
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','teacher'));

CREATE POLICY "achievements: read same school" ON activity_achievements
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "achievements: staff write" ON activity_achievements
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','teacher'));

-- ─── FEES ────────────────────────────────────────────────────────────────────
CREATE POLICY "fee_structures: admin read" ON fee_structures
  FOR SELECT USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','staff'));

CREATE POLICY "fee_structures: admin write" ON fee_structures
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

CREATE POLICY "fee_payments: staff read" ON fee_payments
  FOR SELECT USING (school_id = get_my_school_id() AND get_my_role() != 'parent');

CREATE POLICY "fee_payments: parent read own" ON fee_payments
  FOR SELECT USING (
    school_id = get_my_school_id()
    AND get_my_role() = 'parent'
    AND student_id IN (SELECT student_id FROM parent_student_links WHERE parent_id = auth.uid())
  );

CREATE POLICY "fee_payments: admin write" ON fee_payments
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','staff'));

-- ─── NOTICES ─────────────────────────────────────────────────────────────────
CREATE POLICY "notices: read same school" ON notices
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "notices: staff write" ON notices
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin','teacher'));

-- ─── MESSAGES ────────────────────────────────────────────────────────────────
CREATE POLICY "messages: read own" ON messages
  FOR SELECT USING (
    school_id = get_my_school_id()
    AND (sender_id = auth.uid() OR recipient_id = auth.uid())
  );

CREATE POLICY "messages: send" ON messages
  FOR INSERT WITH CHECK (school_id = get_my_school_id() AND sender_id = auth.uid());

CREATE POLICY "messages: mark read" ON messages
  FOR UPDATE USING (school_id = get_my_school_id() AND recipient_id = auth.uid());

-- ─── LEAVE REQUESTS ──────────────────────────────────────────────────────────
CREATE POLICY "leave: staff read own" ON leave_requests
  FOR SELECT USING (school_id = get_my_school_id() AND (staff_id = auth.uid() OR get_my_role() IN ('super_admin','school_admin')));

CREATE POLICY "leave: staff submit" ON leave_requests
  FOR INSERT WITH CHECK (school_id = get_my_school_id() AND staff_id = auth.uid());

CREATE POLICY "leave: admin approve" ON leave_requests
  FOR UPDATE USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── EVENTS ──────────────────────────────────────────────────────────────────
CREATE POLICY "events: read same school" ON events
  FOR SELECT USING (school_id = get_my_school_id());

CREATE POLICY "events: admin write" ON events
  FOR ALL USING (school_id = get_my_school_id() AND get_my_role() IN ('super_admin','school_admin'));

-- ─── Auto-create user_profile on signup ──────────────────────────────────────
-- NOTE: school_id and role must be passed as user metadata during signup.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO user_profiles (id, school_id, full_name, role)
  VALUES (
    NEW.id,
    (NEW.raw_user_meta_data->>'school_id')::UUID,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'staff')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();
