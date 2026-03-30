import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const { school_name, full_name, email, password } = await req.json()

  if (!school_name || !full_name || !email || !password) {
    return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
  }

  const supabase = createServiceClient()

  // 1. Create school
  const { data: school, error: schoolErr } = await supabase
    .from('schools')
    .insert({ name: school_name })
    .select()
    .single()

  if (schoolErr) return NextResponse.json({ error: schoolErr.message }, { status: 500 })

  // 2. Create auth user with metadata so the trigger creates the profile
  const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name,
      school_id: school.id,
      role: 'super_admin',
    },
  })

  if (authErr) {
    // Rollback school creation
    await supabase.from('schools').delete().eq('id', school.id)
    return NextResponse.json({ error: authErr.message }, { status: 500 })
  }

  // 3. Sign in the new user to return a session
  const { data: session, error: signInErr } = await supabase.auth.signInWithPassword({ email, password })
  if (signInErr) return NextResponse.json({ error: signInErr.message }, { status: 500 })

  return NextResponse.json({ user: authData.user, school }, { status: 201 })
}
