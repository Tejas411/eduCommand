import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { studentId: string; examId: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const supabase = await createClient()

  const [{ data: student }, { data: exam }, { data: grades }] = await Promise.all([
    supabase.from('students').select('*, student_class_enrollments(class:classes(name,section))').eq('id', params.studentId).single(),
    supabase.from('exams').select('*').eq('id', params.examId).single(),
    supabase.from('grades').select('*, subject:subjects(name, max_marks)').eq('student_id', params.studentId).eq('exam_id', params.examId),
  ])

  if (!student || !exam) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const totalMarks = grades?.reduce((s, g) => s + (g.marks_obtained ?? 0), 0) ?? 0
  const maxMarks = grades?.reduce((s, g) => s + (g.max_marks ?? 100), 0) ?? 0
  const percentage = maxMarks ? Math.round((totalMarks / maxMarks) * 100) : 0

  return NextResponse.json({
    student,
    exam,
    grades,
    summary: { total_marks: totalMarks, max_marks: maxMarks, percentage },
  })
}
