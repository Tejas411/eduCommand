import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth()
  if (error) return error

  const supabase = await createClient()
  const { error: dbErr } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('id', params.id)
    .eq('recipient_id', profile!.id)

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ message: 'Marked as read' })
}
