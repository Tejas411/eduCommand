import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth(['parent'])
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('notices')
    .select('*')
    .eq('school_id', profile!.school_id)
    .not('published_at', 'is', null)
    .in('audience', ['all', 'parents'])
    .order('published_at', { ascending: false })
    .limit(50)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
