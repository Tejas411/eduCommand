import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('messages')
    .select('*, sender:user_profiles!messages_sender_id_fkey(full_name), recipient:user_profiles!messages_recipient_id_fkey(full_name)')
    .or(`sender_id.eq.${profile!.id},recipient_id.eq.${profile!.id}`)
    .order('sent_at', { ascending: false })
    .limit(50)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
