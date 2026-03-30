import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { classId: string } }) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('timetable_slots')
    .select('*, subject:subjects(name), teacher:user_profiles(full_name)')
    .eq('class_id', params.classId)
    .eq('school_id', profile!.school_id)
    .order('day_of_week')
    .order('start_time')

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
