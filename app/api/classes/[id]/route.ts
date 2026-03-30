import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('classes')
    .select(`
      *,
      class_teacher:user_profiles!classes_class_teacher_id_fkey(full_name, phone),
      subjects(*),
      student_class_enrollments(*, student:students(full_name, admission_number))
    `)
    .eq('id', params.id)
    .eq('school_id', profile!.school_id)
    .single()

  if (dbErr) return NextResponse.json({ error: 'Class not found' }, { status: 404 })
  return NextResponse.json({ data })
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const body = await req.json()
  const allowed = ['name', 'section', 'academic_year', 'class_teacher_id']
  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) updates[key] = body[key]
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('classes')
    .update(updates)
    .eq('id', params.id)
    .eq('school_id', profile!.school_id)
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
