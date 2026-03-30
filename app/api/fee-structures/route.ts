import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'staff'])
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('fee_structures')
    .select('*, class:classes(name, section)')
    .eq('school_id', profile!.school_id)
    .order('name')

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { name, class_id, amount, frequency, due_day, academic_year } = await req.json()
  if (!name || amount == null) return NextResponse.json({ error: 'name and amount are required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('fee_structures')
    .insert({ school_id: profile!.school_id, name, class_id: class_id || null, amount, frequency, due_day, academic_year })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
