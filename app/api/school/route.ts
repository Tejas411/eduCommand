import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('schools')
    .select('*')
    .eq('id', profile!.school_id)
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function PATCH(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const body = await req.json()
  const allowed = ['name', 'short_name', 'address', 'phone', 'email', 'logo_url', 'academic_year_start', 'academic_year_end']
  const updates: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) updates[key] = body[key]
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('schools')
    .update(updates)
    .eq('id', profile!.school_id)
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
