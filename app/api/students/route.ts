import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const { searchParams } = new URL(req.url)
  const classId = searchParams.get('class_id')
  const q = searchParams.get('q')

  const supabase = await createClient()
  let query = supabase
    .from('students')
    .select('*')
    .eq('school_id', profile!.school_id)
    .eq('is_active', true)
    .order('full_name')

  if (q) query = query.or(`full_name.ilike.%${q}%,admission_number.ilike.%${q}%`)

  if (classId) {
    const { data: enrollments } = await supabase
      .from('student_class_enrollments')
      .select('student_id')
      .eq('class_id', classId)
    const ids = enrollments?.map(e => e.student_id) ?? []
    if (ids.length === 0) return NextResponse.json({ data: [] })
    query = query.in('id', ids)
  }

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const body = await req.json()
  const { admission_number, full_name, date_of_birth, gender, address, blood_group, admission_date } = body

  if (!admission_number || !full_name) {
    return NextResponse.json({ error: 'admission_number and full_name are required' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('students')
    .insert({
      school_id: profile!.school_id,
      admission_number,
      full_name,
      date_of_birth,
      gender,
      address,
      blood_group,
      admission_date,
    })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
