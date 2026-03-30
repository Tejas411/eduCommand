import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { student_id, academic_year, roll_number } = await req.json()
  if (!student_id) return NextResponse.json({ error: 'student_id is required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('student_class_enrollments')
    .upsert({
      school_id: profile!.school_id,
      class_id: params.id,
      student_id,
      academic_year,
      roll_number,
    }, { onConflict: 'student_id,class_id,academic_year' })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
