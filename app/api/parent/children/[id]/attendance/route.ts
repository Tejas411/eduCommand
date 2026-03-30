import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['parent'])
  if (error) return error

  const supabase = await createClient()

  // Verify parent-child link
  const { data: link } = await supabase
    .from('parent_student_links')
    .select('id')
    .eq('parent_id', profile!.id)
    .eq('student_id', params.id)
    .single()

  if (!link) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { data, error: dbErr } = await supabase
    .from('attendance_students')
    .select('date, status, remarks')
    .eq('student_id', params.id)
    .order('date', { ascending: false })
    .limit(90)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })

  const total = data?.length ?? 0
  const present = data?.filter(r => r.status === 'present').length ?? 0
  const pct = total ? Math.round((present / total) * 100) : 0

  return NextResponse.json({ data, summary: { total, present, percentage: pct } })
}
