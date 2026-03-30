import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['parent'])
  if (error) return error

  const supabase = await createClient()

  const { data: link } = await supabase
    .from('parent_student_links')
    .select('id')
    .eq('parent_id', profile!.id)
    .eq('student_id', params.id)
    .single()

  if (!link) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { data, error: dbErr } = await supabase
    .from('fee_payments')
    .select('*, fee_structure:fee_structures(name, amount)')
    .eq('student_id', params.id)
    .order('payment_date', { ascending: false })

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}
