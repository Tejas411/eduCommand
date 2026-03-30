import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  // Support both JSON body and form POST (from HTML forms)
  let status: string
  const contentType = req.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    const body = await req.json()
    status = body.status
  } else {
    const form = await req.formData()
    status = form.get('status') as string
  }

  if (!['approved', 'rejected'].includes(status)) {
    return NextResponse.json({ error: 'status must be approved or rejected' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error: dbErr } = await supabase
    .from('leave_requests')
    .update({ status, reviewed_by: profile!.id })
    .eq('id', params.id)
    .eq('school_id', profile!.school_id)
    .select()
    .single()

  if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })
  return NextResponse.json({ data })
}

// Allow form POST (from HTML form with method="post")
export async function POST(req: Request, { params }: { params: { id: string } }) {
  return PATCH(req, { params })
}
