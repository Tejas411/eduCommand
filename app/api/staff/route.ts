import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('user_profiles')
    .select('id, full_name, role, phone, photo_url, is_active, created_at')
    .eq('school_id', profile!.school_id)
    .neq('role', 'parent')
    .eq('is_active', true)
    .order('full_name')

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
