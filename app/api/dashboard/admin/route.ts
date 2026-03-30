import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)

  const [
    { count: totalStudents },
    { count: totalStaff },
    { data: studentAtt },
    { data: staffAtt },
    { data: feePayments },
    { data: upcomingEvents },
    { data: recentNotices },
  ] = await Promise.all([
    supabase.from('students').select('*', { count: 'exact', head: true }).eq('school_id', profile!.school_id).eq('is_active', true),
    supabase.from('user_profiles').select('*', { count: 'exact', head: true }).eq('school_id', profile!.school_id).neq('role', 'parent').eq('is_active', true),
    supabase.from('attendance_students').select('status').eq('school_id', profile!.school_id).eq('date', today),
    supabase.from('attendance_staff').select('status').eq('school_id', profile!.school_id).eq('date', today),
    supabase.from('fee_payments').select('amount_paid').eq('school_id', profile!.school_id).gte('payment_date', firstOfMonth),
    supabase.from('events').select('id, title, event_date').eq('school_id', profile!.school_id).gte('event_date', today).order('event_date').limit(5),
    supabase.from('notices').select('id, title, published_at').eq('school_id', profile!.school_id).not('published_at', 'is', null).order('published_at', { ascending: false }).limit(5),
  ])

  const studentAttPct = studentAtt?.length
    ? Math.round((studentAtt.filter(r => r.status === 'present').length / studentAtt.length) * 100)
    : 0

  const staffAttPct = staffAtt?.length
    ? Math.round((staffAtt.filter(r => r.status === 'present').length / staffAtt.length) * 100)
    : 0

  const feeCollected = feePayments?.reduce((s, p) => s + (p.amount_paid ?? 0), 0) ?? 0

  return NextResponse.json({
    total_students: totalStudents ?? 0,
    total_staff: totalStaff ?? 0,
    today_student_attendance_pct: studentAttPct,
    today_staff_attendance_pct: staffAttPct,
    fee_collection_this_month: feeCollected,
    upcoming_events: upcomingEvents ?? [],
    recent_notices: recentNotices ?? [],
  })
}
