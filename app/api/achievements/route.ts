import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const { searchParams } = new URL(req.url)
  const studentId = searchParams.get('student_id')

  const supabase = await createClient()
  let query = supabase
    .from('activity_achievements')
    .select('*, student:students(full_name), activity:extracurricular_activities(name)')
    .eq('school_id', profile!.school_id)
    .order('date', { ascending: false })

  if (studentId) query = query.eq('student_id', studentId)

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher'])
  if (error) return error

  const { student_id, activity_id, title, date, description } = await req.json()
  if (!student_id || !title) return NextResponse.json({ error: 'student_id and title are required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('activity_achievements')
    .insert({ school_id: profile!.school_id, student_id, activity_id, title, date, description })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
