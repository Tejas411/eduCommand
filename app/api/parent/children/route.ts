import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth(['parent'])
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('parent_student_links')
    .select('*, student:students(*, student_class_enrollments(class:classes(name,section)))')
    .eq('parent_id', profile!.id)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
