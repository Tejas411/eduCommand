import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const isAdmin = ['super_admin', 'school_admin'].includes(profile!.role)

  let query = supabase
    .from('leave_requests')
    .select('*, staff:user_profiles!leave_requests_staff_id_fkey(full_name), reviewer:user_profiles!leave_requests_reviewed_by_fkey(full_name)')
    .eq('school_id', profile!.school_id)
    .order('created_at', { ascending: false })

  if (!isAdmin) query = query.eq('staff_id', profile!.id)

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const { leave_type, from_date, to_date, reason } = await req.json()
  if (!from_date || !to_date) return NextResponse.json({ error: 'from_date and to_date are required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('leave_requests')
    .insert({ school_id: profile!.school_id, staff_id: profile!.id, leave_type, from_date, to_date, reason })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
