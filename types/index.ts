// ─── Shared TypeScript types for EduCommand ───────────────────────────────────

export type Role = 'super_admin' | 'school_admin' | 'teacher' | 'staff' | 'parent'

export interface School {
  id: string
  name: string
  short_name?: string
  address?: string
  phone?: string
  email?: string
  logo_url?: string
  academic_year_start?: string
  academic_year_end?: string
  created_at: string
}

export interface UserProfile {
  id: string
  school_id: string
  full_name: string
  role: Role
  phone?: string
  photo_url?: string
  is_active: boolean
  created_at: string
}

export interface Student {
  id: string
  school_id: string
  admission_number: string
  full_name: string
  date_of_birth?: string
  gender?: 'male' | 'female' | 'other'
  photo_url?: string
  address?: string
  blood_group?: string
  is_active: boolean
  admission_date?: string
  created_at: string
}

export interface Class {
  id: string
  school_id: string
  name: string
  section?: string
  academic_year?: string
  class_teacher_id?: string
  class_teacher?: UserProfile
}

export interface StudentClassEnrollment {
  id: string
  school_id: string
  student_id: string
  class_id: string
  academic_year?: string
  roll_number?: string
  enrolled_at: string
  student?: Student
  class?: Class
}

export interface Subject {
  id: string
  school_id: string
  class_id: string
  name: string
  code?: string
  teacher_id?: string
  max_marks: number
  teacher?: UserProfile
}

export interface ParentStudentLink {
  id: string
  school_id: string
  parent_id: string
  student_id: string
  relation?: 'father' | 'mother' | 'guardian'
  student?: Student
  parent?: UserProfile
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type StaffAttendanceStatus = 'present' | 'absent' | 'late' | 'on_leave'

export interface AttendanceStudent {
  id: string
  school_id: string
  student_id: string
  class_id: string
  date: string
  status: AttendanceStatus
  marked_by?: string
  remarks?: string
  created_at: string
  student?: Student
}

export interface AttendanceStaff {
  id: string
  school_id: string
  staff_id: string
  date: string
  status: StaffAttendanceStatus
  check_in_time?: string
  check_out_time?: string
  marked_by?: string
  staff?: UserProfile
}

export interface Exam {
  id: string
  school_id: string
  name: string
  academic_year?: string
  start_date?: string
  end_date?: string
  created_at: string
}

export interface ExamSchedule {
  id: string
  school_id: string
  exam_id: string
  class_id: string
  subject_id: string
  exam_date?: string
  start_time?: string
  duration_minutes?: number
  room?: string
  subject?: Subject
  class?: Class
}

export interface Grade {
  id: string
  school_id: string
  exam_id: string
  student_id: string
  subject_id: string
  marks_obtained?: number
  max_marks?: number
  grade_letter?: string
  remarks?: string
  entered_by?: string
  created_at: string
  subject?: Subject
  student?: Student
}

export interface TimetableSlot {
  id: string
  school_id: string
  class_id: string
  subject_id: string
  teacher_id?: string
  day_of_week: number
  start_time: string
  end_time: string
  subject?: Subject
  teacher?: UserProfile
}

export type ActivityCategory = 'sports' | 'arts' | 'clubs' | 'other'

export interface ExtracurricularActivity {
  id: string
  school_id: string
  name: string
  category?: ActivityCategory
  coordinator_id?: string
  description?: string
  schedule?: string
  is_active: boolean
  coordinator?: UserProfile
  _count?: { enrollments: number }
}

export interface ActivityEnrollment {
  id: string
  school_id: string
  activity_id: string
  student_id: string
  enrolled_at: string
  status: 'active' | 'withdrawn'
  student?: Student
  activity?: ExtracurricularActivity
}

export interface ActivityAchievement {
  id: string
  school_id: string
  student_id: string
  activity_id?: string
  title: string
  date?: string
  description?: string
  student?: Student
  activity?: ExtracurricularActivity
}

export type FeeFrequency = 'monthly' | 'quarterly' | 'annual' | 'one_time'
export type PaymentMethod = 'cash' | 'bank_transfer' | 'cheque' | 'upi'

export interface FeeStructure {
  id: string
  school_id: string
  name: string
  class_id?: string
  amount: number
  frequency?: FeeFrequency
  due_day?: number
  academic_year?: string
  class?: Class
}

export interface FeePayment {
  id: string
  school_id: string
  student_id: string
  fee_structure_id?: string
  amount_paid: number
  payment_date: string
  payment_method?: PaymentMethod
  reference_number?: string
  collected_by?: string
  receipt_number?: string
  remarks?: string
  created_at: string
  student?: Student
  fee_structure?: FeeStructure
}

export type NoticeAudience = 'all' | 'parents' | 'staff' | 'class'

export interface Notice {
  id: string
  school_id: string
  title: string
  body: string
  audience: NoticeAudience
  class_id?: string
  attachment_url?: string
  published_at?: string
  created_by?: string
  created_at: string
  class?: Class
  author?: UserProfile
}

export interface Message {
  id: string
  school_id: string
  sender_id: string
  recipient_id: string
  subject?: string
  body: string
  is_read: boolean
  sent_at: string
  sender?: UserProfile
  recipient?: UserProfile
}

export type LeaveType = 'sick' | 'casual' | 'earned' | 'other'
export type LeaveStatus = 'pending' | 'approved' | 'rejected'

export interface LeaveRequest {
  id: string
  school_id: string
  staff_id: string
  leave_type?: LeaveType
  from_date: string
  to_date: string
  reason?: string
  status: LeaveStatus
  reviewed_by?: string
  created_at: string
  staff?: UserProfile
  reviewer?: UserProfile
}

export type EventCategory = 'academic' | 'sports' | 'cultural' | 'holiday' | 'other'

export interface Event {
  id: string
  school_id: string
  title: string
  description?: string
  event_date: string
  start_time?: string
  end_time?: string
  location?: string
  category?: EventCategory
  created_by?: string
}

// ─── Dashboard types ──────────────────────────────────────────────────────────

export interface AdminDashboard {
  total_students: number
  total_staff: number
  today_student_attendance_pct: number
  today_staff_attendance_pct: number
  fee_collection_this_month: number
  outstanding_fees_total: number
  upcoming_events: Pick<Event, 'id' | 'title' | 'event_date'>[]
  recent_notices: Pick<Notice, 'id' | 'title' | 'published_at'>[]
}

export interface TeacherDashboard {
  today_slots: TimetableSlot[]
  my_classes: Class[]
  pending_attendance_classes: Class[]
}

// ─── API response helpers ─────────────────────────────────────────────────────

export interface ApiError {
  error: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  per_page: number
}
