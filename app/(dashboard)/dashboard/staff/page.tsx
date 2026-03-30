import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { UserCog, Mail } from 'lucide-react'

export default async function StaffPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const { data: staff } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('school_id', profile.school_id)
    .neq('role', 'parent')
    .eq('is_active', true)
    .order('full_name')

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)
  const roleColor: Record<string, any> = {
    super_admin: 'destructive', school_admin: 'default', teacher: 'success', staff: 'secondary'
  }

  return (
    <div>
      <TopBar title="Staff Directory" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          {isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/staff/invite">Invite Staff</Link>
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {staff?.map((s) => (
            <Card key={s.id} className="hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
                  {s.full_name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 justify-between">
                    <p className="font-semibold truncate">{s.full_name}</p>
                    <Badge variant={roleColor[s.role] ?? 'outline'} className="capitalize shrink-0 text-xs">
                      {s.role.replace('_', ' ')}
                    </Badge>
                  </div>
                  {s.phone && <p className="text-sm text-gray-500">{s.phone}</p>}
                  <div className="flex gap-2 mt-2">
                    <Link href={`/dashboard/staff/${s.id}`} className="text-xs text-primary hover:underline">View profile</Link>
                    {isAdmin && (
                      <Link href={`/dashboard/messages?to=${s.id}`} className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-0.5">
                        <Mail className="h-3 w-3" /> Message
                      </Link>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {!staff?.length && (
            <div className="col-span-3 text-center py-12 text-gray-400">No staff members found.</div>
          )}
        </div>
      </div>
    </div>
  )
}
