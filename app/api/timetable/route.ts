import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { class_id, subject_id, teacher_id, day_of_week, start_time, end_time } = await req.json()
  if (!class_id || !subject_id || !day_of_week || !start_time || !end_time) {
    return NextResponse.json({ error: 'class_id, subject_id, day_of_week, start_time, end_time are required' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('timetable_slots')
    .insert({ school_id: profile!.school_id, class_id, subject_id, teacher_id, day_of_week, start_time, end_time })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}

export async function DELETE(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { id } = await req.json()
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  const supabase = await createClient()
  const { error: dbErr } = await supabase
    .from('timetable_slots')
    .delete()
    .eq('id', id)
    .eq('school_id', profile!.school_id)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ message: 'Slot removed' })
}
