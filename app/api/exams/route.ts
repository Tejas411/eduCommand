import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher', 'staff'])
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('exams')
    .select('*')
    .eq('school_id', profile!.school_id)
    .order('start_date', { ascending: false })

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { name, academic_year, start_date, end_date } = await req.json()
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('exams')
    .insert({ school_id: profile!.school_id, name, academic_year, start_date, end_date })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
