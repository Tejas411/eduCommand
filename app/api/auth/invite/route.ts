import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { sendInviteEmail } from '@/lib/email'

export async function POST(req: Request) {
  const { profile, error } = await requireAuth(['super_admin', 'school_admin'])
  if (error) return error

  const { email, full_name, role } = await req.json()

  if (!email || !role) {
    return NextResponse.json({ error: 'email and role are required' }, { status: 400 })
  }

  const supabase = createServiceClient()

  // Get school info for the email
  const { data: school } = await supabase
    .from('schools')
    .select('name')
    .eq('id', profile!.school_id)
    .single()

  // Invite via Supabase Admin API
  const { data, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(email, {
    data: {
      full_name: full_name ?? email,
      school_id: profile!.school_id,
      role,
    },
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/accept-invite`,
  })

  if (inviteErr) return NextResponse.json({ error: inviteErr.message }, { status: 500 })

  // Create user_profiles row manually (trigger removed — service role bypasses RLS)
  await supabase.from('user_profiles').insert({
    id: data.user.id,
    school_id: profile!.school_id,
    full_name: full_name ?? email,
    role,
  })

  // Send custom email (Resend) — optional, Supabase also sends one
  try {
    await sendInviteEmail({
      to: email,
      inviteUrl: `${process.env.NEXT_PUBLIC_APP_URL}/accept-invite`,
      schoolName: school?.name ?? 'Your School',
      role,
    })
  } catch {
    // Non-fatal
  }

  return NextResponse.json({ message: 'Invitation sent' }, { status: 200 })
}
