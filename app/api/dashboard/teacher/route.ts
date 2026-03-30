import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher'])
  if (error) return error

  const supabase = await createClient()
  const today = new Date()
  const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay() // 1=Mon, 7=Sun

  const [{ data: todaySlots }, { data: myClasses }] = await Promise.all([
    supabase
      .from('timetable_slots')
      .select('*, subject:subjects(name), class:classes(name,section)')
      .eq('teacher_id', profile!.id)
      .eq('school_id', profile!.school_id)
      .eq('day_of_week', dayOfWeek)
      .order('start_time'),
    supabase
      .from('classes')
      .select('*')
      .eq('school_id', profile!.school_id)
      .eq('class_teacher_id', profile!.id),
  ])

  return NextResponse.json({
    today_slots: todaySlots ?? [],
    my_classes: myClasses ?? [],
  })
}
