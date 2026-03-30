import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') ?? '1')
  const perPage = parseInt(searchParams.get('per_page') ?? '20')
  const from = (page - 1) * perPage
  const to = from + perPage - 1

  const supabase = await createClient()
  const { data, count, error: dbErr } = await supabase
    .from('notices')
    .select('*, author:user_profiles!notices_created_by_fkey(full_name)', { count: 'exact' })
    .eq('school_id', profile!.school_id)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data, total: count, page, per_page: perPage })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'teacher'])
  if (error) return error

  const { title, body, audience, class_id, publish } = await req.json()
  if (!title || !body || !audience) {
    return NextResponse.json({ error: 'title, body, and audience are required' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('notices')
    .insert({
      school_id: profile!.school_id,
      title,
      body,
      audience,
      class_id: class_id || null,
      created_by: profile!.id,
      published_at: publish ? new Date().toISOString() : null,
    })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
