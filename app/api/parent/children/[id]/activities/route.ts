import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['parent'])
  if (error) return error

  const supabase = await createClient()

  const { data: link } = await supabase
    .from('parent_student_links')
    .select('id')
    .eq('parent_id', profile!.id)
    .eq('student_id', params.id)
    .single()

  if (!link) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const [{ data: enrollments }, { data: achievements }] = await Promise.all([
    supabase
      .from('activity_enrollments')
      .select('*, activity:extracurricular_activities(name, category, schedule)')
      .eq('student_id', params.id)
      .eq('status', 'active'),
    supabase
      .from('activity_achievements')
      .select('*, activity:extracurricular_activities(name)')
      .eq('student_id', params.id)
      .order('date', { ascending: false }),
  ])

  return NextResponse.json({ enrollments, achievements })
}
