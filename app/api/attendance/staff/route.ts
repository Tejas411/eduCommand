import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const supabase = await createClient()
  let query = supabase
    .from('attendance_staff')
    .select('*, staff:user_profiles!attendance_staff_staff_id_fkey(full_name, role)')
    .eq('school_id', profile!.school_id)
    .order('date', { ascending: false })

  if (date) query = query.eq('date', date)
  if (from) query = query.gte('date', from)
  if (to) query = query.lte('date', to)

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { date, records } = await req.json()
  if (!date || !Array.isArray(records)) {
    return NextResponse.json({ error: 'date and records are required' }, { status: 400 })
  }

  const supabase = await createClient()
  const rows = records.map((r: any) => ({
    school_id: profile!.school_id,
    date,
    staff_id: r.staff_id,
    status: r.status,
    check_in_time: r.check_in_time || null,
    check_out_time: r.check_out_time || null,
    marked_by: profile!.id,
  }))

  const { error: dbErr } = await supabase
    .from('attendance_staff')
    .upsert(rows, { onConflict: 'school_id,staff_id,date' })

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ saved: rows.length, date }, { status: 201 })
}
