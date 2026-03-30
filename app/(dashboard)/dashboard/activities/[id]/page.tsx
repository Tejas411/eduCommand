import { createClient } from '@/lib/supabase/server'
import { TopBar } from '@/components/layout/TopBar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { notFound } from 'next/navigation'

export default async function ActivityDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: activity } = await supabase
    .from('extracurricular_activities')
    .select('*, coordinator:user_profiles(full_name)')
    .eq('id', params.id)
    .single()

  if (!activity) notFound()

  const [{ data: enrollments }, { data: achievements }] = await Promise.all([
    supabase
      .from('activity_enrollments')
      .select('*, student:students(full_name, admission_number)')
      .eq('activity_id', params.id)
      .eq('status', 'active'),
    supabase
      .from('activity_achievements')
      .select('*, student:students(full_name)')
      .eq('activity_id', params.id)
      .order('date', { ascending: false }),
  ])

  return (
    <div>
      <TopBar title={activity.name} />
      <div className="p-6 space-y-6">
        <Link href="/dashboard/activities" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back to Activities
        </Link>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-500">Category</span>
                <Badge variant="secondary" className="capitalize">{activity.category}</Badge>
              </div>
              {activity.coordinator && <div><span className="text-gray-500">Coordinator: </span>{(activity as any).coordinator.full_name}</div>}
              {activity.schedule && <div><span className="text-gray-500">Schedule: </span>{activity.schedule}</div>}
              {activity.description && <p className="text-gray-600 pt-2 border-t">{activity.description}</p>}
            </CardContent>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Enrolled Students ({enrollments?.length ?? 0})</CardTitle></CardHeader>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead className="border-b bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Name</th>
                      <th className="px-4 py-3 text-left text-gray-500 font-medium">Admission No.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {enrollments?.map((e: any) => (
                      <tr key={e.id}>
                        <td className="px-4 py-3">
                          <Link href={`/dashboard/students/${e.student_id}`} className="font-medium hover:text-primary">{e.student?.full_name}</Link>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{e.student?.admission_number}</td>
                      </tr>
                    ))}
                    {!enrollments?.length && <tr><td colSpan={2} className="px-4 py-6 text-center text-gray-400">No students enrolled.</td></tr>}
                  </tbody>
                </table>
              </CardContent>
            </Card>

            {achievements && achievements.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Achievements</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {achievements.map((a: any) => (
                    <div key={a.id} className="border-b last:border-0 pb-3 last:pb-0">
                      <div className="flex items-start justify-between">
                        <p className="font-medium">{a.title}</p>
                        <span className="text-xs text-gray-400">{formatDate(a.date)}</span>
                      </div>
                      <p className="text-sm text-gray-500">{a.student?.full_name}</p>
                      {a.description && <p className="text-xs text-gray-400 mt-1">{a.description}</p>}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
