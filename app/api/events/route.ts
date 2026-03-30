import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const { searchParams } = new URL(req.url)
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const supabase = await createClient()
  let query = supabase
    .from('events')
    .select('*')
    .eq('school_id', profile!.school_id)
    .order('event_date')

  if (from) query = query.gte('event_date', from)
  if (to) query = query.lte('event_date', to)

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { title, description, event_date, start_time, end_time, location, category } = await req.json()
  if (!title || !event_date) return NextResponse.json({ error: 'title and event_date are required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('events')
    .insert({ school_id: profile!.school_id, title, description, event_date, start_time, end_time, location, category, created_by: profile!.id })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
