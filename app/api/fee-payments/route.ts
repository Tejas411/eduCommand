import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { nextReceiptNumber } from '@/lib/receipt'

export async function GET(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'staff'])
  if (error) return error

  const { searchParams } = new URL(req.url)
  const studentId = searchParams.get('student_id')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const supabase = await createClient()
  let query = supabase
    .from('fee_payments')
    .select('*, student:students(full_name), fee_structure:fee_structures(name)')
    .eq('school_id', profile!.school_id)
    .order('payment_date', { ascending: false })

  if (studentId) query = query.eq('student_id', studentId)
  if (from) query = query.gte('payment_date', from)
  if (to) query = query.lte('payment_date', to)

  const { data, error: dbErr } = await query
  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin', 'staff'])
  if (error) return error

  const { student_id, fee_structure_id, amount_paid, payment_date, payment_method, reference_number, remarks } = await req.json()
  if (!student_id || !amount_paid || !payment_date) {
    return NextResponse.json({ error: 'student_id, amount_paid, and payment_date are required' }, { status: 400 })
  }

  const supabase = await createClient()
  const receipt_number = await nextReceiptNumber(supabase as any)

  const { data, error: dbErr } = await supabase
    .from('fee_payments')
    .insert({
      school_id: profile!.school_id,
      student_id,
      fee_structure_id: fee_structure_id || null,
      amount_paid,
      payment_date,
      payment_method,
      reference_number,
      collected_by: profile!.id,
      receipt_number,
      remarks,
    })
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data }, { status: 201 })
}
