import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('subjects')
    .select('*, teacher:user_profiles(full_name)')
    .eq('class_id', params.id)
    .eq('school_id', profile!.school_id)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { name, code, teacher_id, max_marks } = await req.json()
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('subjects')
    .insert({ school_id: profile!.school_id, class_id: params.id, name, code, teacher_id, max_marks: max_marks ?? 100 })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
