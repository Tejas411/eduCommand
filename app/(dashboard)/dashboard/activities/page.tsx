import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { Plus, Trophy, Users } from 'lucide-react'

export default async function ActivitiesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase.from('user_profiles').select('school_id, role').eq('id', user.id).single()
  if (!profile) return null

  const { data: activities } = await supabase
    .from('extracurricular_activities')
    .select(`*, coordinator:user_profiles(full_name), activity_enrollments(count)`)
    .eq('school_id', profile.school_id)
    .eq('is_active', true)
    .order('name')

  const isAdmin = ['super_admin', 'school_admin'].includes(profile.role)
  const categoryColor: Record<string, any> = {
    sports: 'success', arts: 'secondary', clubs: 'default', other: 'outline'
  }

  return (
    <div>
      <TopBar title="Extracurricular Activities" />
      <div className="p-6 space-y-4">
        <div className="flex justify-end">
          {isAdmin && (
            <Button size="sm" asChild>
              <Link href="/dashboard/activities/new"><Plus className="h-4 w-4 mr-1" />New Activity</Link>
            </Button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activities?.map((a: any) => (
            <Card key={a.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-base">{a.name}</CardTitle>
                  <Badge variant={categoryColor[a.category] ?? 'outline'} className="capitalize">{a.category}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {a.description && <p className="text-sm text-gray-500 line-clamp-2">{a.description}</p>}
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{a.activity_enrollments?.[0]?.count ?? 0} students</span>
                  {a.coordinator && <span>Coord: {a.coordinator.full_name}</span>}
                </div>
                {a.schedule && <p className="text-xs text-gray-400">{a.schedule}</p>}
                <Link href={`/dashboard/activities/${a.id}`} className="block text-center text-sm font-medium text-primary hover:underline">
                  View activity →
                </Link>
              </CardContent>
            </Card>
          ))}
          {!activities?.length && (
            <div className="col-span-3 text-center py-12 text-gray-400">
              No activities yet. {isAdmin && <Link href="/dashboard/activities/new" className="text-primary hover:underline">Create one</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
