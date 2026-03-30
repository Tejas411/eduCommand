import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('students')
    .select('*, student_class_enrollments(*, class:classes(name, section))')
    .eq('id', params.id)
    .eq('school_id', profile!.school_id)
    .single()

  if (dbErr) return NextResponse.json({ error: 'Student not found' }, { status: 404 })
  return NextResponse.json({ data })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const body = await req.json()
  const allowed = ['full_name', 'date_of_birth', 'gender', 'address', 'blood_group', 'photo_url', 'admission_date', 'admission_number']
  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) updates[key] = body[key]
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('students')
    .update(updates)
    .eq('id', params.id)
    .eq('school_id', profile!.school_id)
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const supabase = await createClient()
  const { error: dbErr } = await supabase
    .from('students')
    .update({ is_active: false })
    .eq('id', params.id)
    .eq('school_id', profile!.school_id)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ message: 'Student deactivated' })
}
