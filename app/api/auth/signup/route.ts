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

  // 2. Create auth user
  const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, school_id: school.id, role: 'super_admin' },
  })

  if (authErr) {
    await supabase.from('schools').delete().eq('id', school.id)
    return NextResponse.json({ error: authErr.message }, { status: 500 })
  }

  // 3. Create user_profiles row manually (service role bypasses RLS — more reliable than the trigger)
  const { error: profileErr } = await supabase
    .from('user_profiles')
    .insert({
      id: authData.user.id,
      school_id: school.id,
      full_name,
      role: 'super_admin',
    })

  if (profileErr) {
    await supabase.auth.admin.deleteUser(authData.user.id)
    await supabase.from('schools').delete().eq('id', school.id)
    return NextResponse.json({ error: profileErr.message }, { status: 500 })
  }

  return NextResponse.json({ user: authData.user, school }, { status: 201 })
}
