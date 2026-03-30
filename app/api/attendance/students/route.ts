import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const { searchParams } = new URL(req.url)
  const classId = searchParams.get('class_id')
  const date = searchParams.get('date')
  const studentId = searchParams.get('student_id')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const supabase = await createClient()
  let query = supabase
    .from('attendance_students')
    .select('*, student:students(full_name)')
    .eq('school_id', profile!.school_id)
    .order('date', { ascending: false })

  if (classId) query = query.eq('class_id', classId)
  if (date) query = query.eq('date', date)
  if (studentId) query = query.eq('student_id', studentId)
  if (from) query = query.gte('date', from)
  if (to) query = query.lte('date', to)

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher'])
  if (error) return error

  const { class_id, date, records } = await req.json()
  if (!class_id || !date || !Array.isArray(records)) {
    return NextResponse.json({ error: 'class_id, date and records are required' }, { status: 400 })
  }

  const supabase = await createClient()
  const rows = records.map((r: any) => ({
    school_id: profile!.school_id,
    class_id,
    date,
    student_id: r.student_id,
    status: r.status,
    remarks: r.remarks ?? null,
    marked_by: profile!.id,
  }))

  const { error: dbErr } = await supabase
    .from('attendance_students')
    .upsert(rows, { onConflict: 'school_id,student_id,date' })

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ saved: rows.length, date, class_id }, { status: 201 })
}
