import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { gradeFromPercent } from '@/lib/utils'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const { searchParams } = new URL(req.url)
  const examId = searchParams.get('exam_id')
  const studentId = searchParams.get('student_id')
  const classId = searchParams.get('class_id')

  const supabase = await createClient()
  let query = supabase
    .from('grades')
    .select('*, student:students(full_name, admission_number), subject:subjects(name)')
    .eq('school_id', profile!.school_id)

  if (examId) query = query.eq('exam_id', examId)
  if (studentId) query = query.eq('student_id', studentId)

  if (classId && !studentId) {
    const { data: enrollments } = await supabase
      .from('student_class_enrollments')
      .select('student_id')
      .eq('class_id', classId)
    const ids = enrollments?.map(e => e.student_id) ?? []
    if (ids.length > 0) query = query.in('student_id', ids)
  }

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher'])
  if (error) return error

  const entries = await req.json()
  const rows = Array.isArray(entries) ? entries : [entries]

  const supabase = await createClient()
  const enriched = rows.map((r: any) => {
    const pct = r.max_marks ? Math.round((r.marks_obtained / r.max_marks) * 100) : 0
    return {
      school_id: profile!.school_id,
      exam_id: r.exam_id,
      student_id: r.student_id,
      subject_id: r.subject_id,
      marks_obtained: r.marks_obtained,
      max_marks: r.max_marks ?? 100,
      grade_letter: r.grade_letter ?? gradeFromPercent(pct),
      remarks: r.remarks ?? null,
      entered_by: profile!.id,
    }
  })

  const { data, error: dbErr } = await supabase
    .from('grades')
    .upsert(enriched, { onConflict: 'exam_id,student_id,subject_id' })
    .select()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
