import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const { recipient_id, subject, body } = await req.json()
  if (!recipient_id || !body) return NextResponse.json({ error: 'recipient_id and body are required' }, { status: 400 })

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('messages')
    .insert({ school_id: profile!.school_id, sender_id: profile!.id, recipient_id, subject, body })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
