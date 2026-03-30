import { createClient } from '@/lib/supabase/server'
import { UserProfile, Role } from '@/types'
import { NextResponse } from 'next/server'

/** Returns the current user's profile, or null if not authenticated. */
export async function getProfile(): Promise<UserProfile | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return data ?? null
}

/** Guards an API route — returns the profile or a 401/403 JSON response. */
export async function requireAuth(allowedRoles?: Role[]) {
  const profile = await getProfile()

  if (!profile) {
    return { profile: null, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return { profile: null, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }

  return { profile, error: null }
}

/** True if the role has school_admin or higher privileges. */
export function isAdmin(role: Role) {
  return role === 'super_admin' || role === 'school_admin'
}

/** True if the role can manage academic records (teachers and above). */
export function isTeacherOrAbove(role: Role) {
  return ['super_admin', 'school_admin', 'teacher'].includes(role)
}
