import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft, Mail, Phone, User } from 'lucide-react'
import { notFound } from 'next/navigation'

export default async function StaffProfilePage({ params }: { params: { id: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('school_id, role')
    .eq('id', user.id)
    .single()
  if (!profile) return null

  const { data: staff } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', params.id)
    .eq('school_id', profile.school_id)
    .single()

  if (!staff) notFound()

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)
  const roleColor: Record<string, any> = {
    super_admin: 'destructive', school_admin: 'default', teacher: 'success', staff: 'secondary'
  }

  return (
    <div>
      <TopBar title="Staff Profile" />
      <div className="p-6 max-w-2xl space-y-6">
        <Link href="/dashboard/staff" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Staff
        </Link>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white">
                  {staff.full_name?.[0]?.toUpperCase() ?? 'S'}
                </div>
                <div>
                  <CardTitle className="text-xl">{staff.full_name}</CardTitle>
                  <Badge variant={roleColor[staff.role] ?? 'secondary'} className="capitalize mt-1">
                    {staff.role?.replace(/_/g, ' ')}
                  </Badge>
                </div>
              </div>
              {isAdmin && staff.is_active && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/dashboard/messages?to=${staff.id}`}>
                    <Mail className="h-4 w-4 mr-1" /> Message
                  </Link>
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</p>
                <p className="text-sm flex items-center gap-1.5 text-gray-800">
                  <Mail className="h-4 w-4 text-gray-400" />
                  {staff.email ?? <span className="text-gray-400">—</span>}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Phone</p>
                <p className="text-sm flex items-center gap-1.5 text-gray-800">
                  <Phone className="h-4 w-4 text-gray-400" />
                  {staff.phone ?? <span className="text-gray-400">—</span>}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Status</p>
                <Badge variant={staff.is_active ? 'success' : 'secondary'}>
                  {staff.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Member Since</p>
                <p className="text-sm text-gray-800">
                  {staff.created_at ? new Date(staff.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
