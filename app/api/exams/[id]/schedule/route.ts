import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('exam_schedule')
    .select('*, subject:subjects(name), class:classes(name, section)')
    .eq('exam_id', params.id)
    .eq('school_id', profile!.school_id)
    .order('exam_date')

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const entries = await req.json() // array or single entry
  const rows = Array.isArray(entries) ? entries : [entries]

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('exam_schedule')
    .insert(rows.map((r: any) => ({
      school_id: profile!.school_id,
      exam_id: params.id,
      class_id: r.class_id,
      subject_id: r.subject_id,
      exam_date: r.exam_date,
      start_time: r.start_time,
      duration_minutes: r.duration_minutes,
      room: r.room,
    })))
    .select()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
