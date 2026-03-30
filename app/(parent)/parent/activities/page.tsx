import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { Trophy } from 'lucide-react'

export default async function ParentActivitiesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: links } = await supabase
    .from('parent_student_links')
    .select('student_id, student:students(full_name)')
    .eq('parent_id', user.id)

  const studentId = links?.[0]?.student_id

  const [{ data: enrollments }, { data: achievements }] = await Promise.all([
    studentId
      ? supabase.from('activity_enrollments').select('*, activity:extracurricular_activities(name, category, schedule)').eq('student_id', studentId).eq('status', 'active')
      : Promise.resolve({ data: [] }),
    studentId
      ? supabase.from('activity_achievements').select('*, activity:extracurricular_activities(name)').eq('student_id', studentId).order('date', { ascending: false })
      : Promise.resolve({ data: [] }),
  ])

  const categoryColor: Record<string, any> = {
    sports: 'success', arts: 'secondary', clubs: 'default', other: 'outline'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Activities</h1>
        <p className="text-gray-500">{links?.[0]?.student?.full_name ?? ''}</p>
      </div>

      <div>
        <h2 className="font-semibold text-gray-800 mb-3">Enrolled Activities</h2>
        {enrollments?.length ? (
          <div className="space-y-3">
            {enrollments.map((e: any) => (
              <Card key={e.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium">{e.activity?.name}</p>
                    {e.activity?.schedule && <p className="text-sm text-gray-500">{e.activity.schedule}</p>}
                  </div>
                  <Badge variant={categoryColor[e.activity?.category] ?? 'outline'} className="capitalize">
                    {e.activity?.category}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">Not enrolled in any activities.</p>
        )}
      </div>

      {achievements && achievements.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <Trophy className="h-4 w-4 text-yellow-500" /> Achievements
          </h2>
          <div className="space-y-3">
            {achievements.map((a: any) => (
              <Card key={a.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="text-sm text-gray-500">{a.activity?.name}</p>
                      {a.description && <p className="text-xs text-gray-400 mt-1">{a.description}</p>}
                    </div>
                    <span className="text-xs text-gray-400">{formatDate(a.date)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
